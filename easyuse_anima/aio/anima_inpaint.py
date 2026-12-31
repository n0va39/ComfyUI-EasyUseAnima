"""Single-image masked sampling shared by standalone and AiO Anima edits."""

from __future__ import annotations

import torch  # pyright: ignore[reportMissingImports]
import torch.nn.functional as F  # pyright: ignore[reportMissingImports]

from .sampling import (
    _decode_latent_with_comfy,
    _encode_image_with_comfy_vae,
    _sample_latent_with_comfy,
)


def _prepare_mask(image, mask, grow, feather, invert_mask):
    if (not isinstance(image, torch.Tensor) or image.ndim != 4 or image.shape[0] != 1
            or image.shape[-1] not in (3, 4) or min(image.shape) < 1):
        raise ValueError("Select one RGB or RGBA image with Image From Batch before inpainting.")
    if not isinstance(mask, torch.Tensor):
        raise ValueError("Connect a MASK or paint the area to edit in Mask Editor.")
    if mask.ndim == 2:
        mask = mask.unsqueeze(0)
    if mask.ndim != 3 or mask.shape[0] != 1:
        raise ValueError("Select one MASK for the chosen image.")
    if not 0 <= grow <= 256 or not 0 <= feather <= 256:
        raise ValueError("Set grow and feather between 0 and 256 pixels.")
    if not torch.all((mask >= 0) & (mask <= 1)):
        raise ValueError("Use a MASK with finite values between 0 and 1.")
    if not mask.any():
        raise ValueError("Empty MASK. Paint the area to edit in Mask Editor or connect a nonempty MASK.")
    if mask.shape != image.shape[:3]:
        raise ValueError("Resize the MASK to match the source image width and height before inpainting.")

    alpha = mask.to(device=image.device, dtype=torch.float32)
    if invert_mask:
        alpha = 1.0 - alpha
        if not alpha.any():
            raise ValueError("Empty selection after inversion. Disable invert_mask or change the MASK.")
    if grow:
        # Two 1-D passes avoid a quadratic kernel for large pixel radii.
        size = grow * 2 + 1
        alpha = F.max_pool2d(alpha, (1, size), stride=1, padding=(0, grow))
        alpha = F.max_pool2d(alpha, (size, 1), stride=1, padding=(grow, 0))

    noise = alpha
    if feather and (alpha == 0).any():
        from scipy.ndimage import distance_transform_cdt  # pyright: ignore[reportMissingImports]

        # Match the square grow kernel. Only soften inside the edited area.
        distance = distance_transform_cdt((alpha[0] > 0).cpu().numpy(), metric="chessboard")
        alpha = alpha * (torch.as_tensor(distance, device=image.device) / (feather + 1)).clamp_max(1)
    elif alpha is mask:
        alpha = alpha.clone()
    return noise, alpha


def _edit_window(noise, area):
    """Keep context around the entire expanded mask, including disjoint strokes."""
    if area == "full":
        return slice(None), slice(None)
    if area not in ("crop", "crop_detail"):
        raise ValueError("Choose full, crop or crop_detail for the Anima edit area.")

    def bounds(occupied):
        indices = occupied.nonzero().flatten()
        start, stop = int(indices[0]), int(indices[-1]) + 1
        span = stop - start
        extent = min(len(occupied), max(512, span + 2 * max(64, span // 4)))
        origin = min(max(0, (start + stop - extent) // 2), len(occupied) - extent)
        return slice(origin, origin + extent)

    return bounds(noise[0].any(dim=1)), bounds(noise[0].any(dim=0))


def inpaint_anima(
    model, vae, positive, negative, image, mask, *,
    seed=0, steps=24, cfg=4.0, sampler_name="euler", scheduler="simple",
    denoise=0.8, grow=0, feather=0, invert_mask=False, edit_area="full",
    model_patch=None, strength=1.0, start_percent=0.0, end_percent=1.0,
):
    """Return the original-size composite and the exact alpha used for it."""
    if not 0.01 <= denoise <= 1.0:
        raise ValueError("Set inpaint denoise between 0.01 and 1.")
    noise, alpha = _prepare_mask(image, mask, grow, feather, invert_mask)
    rows, cols = _edit_window(noise, edit_area)
    source = image[:, rows, cols, :3].movedim(-1, 1)
    noise = noise[:, rows, cols]
    original_size = source.shape[-2:]
    if edit_area == "crop_detail" and max(original_size) < 1024:
        scale = min(2.0, 1024 / max(original_size))
        size = tuple(round(side * scale) for side in original_size)
        source = F.interpolate(source, size=size, mode="bilinear", align_corners=False)
        noise = F.interpolate(noise.unsqueeze(1), size=size, mode="nearest-exact").squeeze(1)
    height, width = source.shape[-2:]
    padding = (0, -width % 32, 0, -height % 32)
    pixels = F.pad(source, padding, mode="replicate").movedim(1, -1)
    noise = F.pad(noise, padding, mode="replicate")

    if model_patch is not None:
        from .anima_control import apply_anima_control

        control_mask = (noise >= 0.5).float()
        if not control_mask.any():
            raise ValueError("For LLLite, paint at least one MASK pixel at 0.5 or higher.")
        model = apply_anima_control(
            model, model_patch, pixels, strength=strength, start_percent=start_percent,
            end_percent=end_percent, mask=control_mask,
        )

    latent = _encode_image_with_comfy_vae(vae, pixels)
    # Preserve narrow strokes that bilinear resizing to latent resolution can miss.
    noise_mask = F.adaptive_max_pool2d(noise, latent["samples"].shape[-2:])
    sampled = _sample_latent_with_comfy(
        model, seed, steps, cfg, sampler_name, scheduler, positive, negative,
        {**latent, "noise_mask": noise_mask}, denoise,
    )
    decoded = _decode_latent_with_comfy(vae, sampled)
    if decoded.shape != pixels.shape:
        raise ValueError("Decoded size differs from the input. Connect the matching Anima VAE.")
    edited = decoded[:, :height, :width].to(image)
    if edited.shape[1:3] != original_size:
        edited = F.interpolate(
            edited.movedim(-1, 1).float(), size=original_size, mode="bilinear", align_corners=False, antialias=True,
        ).movedim(1, -1).to(image)
    weight = alpha[:, rows, cols].unsqueeze(-1).to(image)
    rgb = image[:, rows, cols, :3]
    result = image.clone()
    result[:, rows, cols, :3] = torch.where(weight > 0, torch.lerp(rgb, edited, weight), rgb)
    return result, alpha
