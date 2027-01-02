"""AiO conditioning preparation helpers."""

from __future__ import annotations

from typing import Any, cast

from ..common.values import _as_bool
from ..infrastructure.comfy.wiring import resolve_comfy_host_helper
from ..prompt.advanced import (
    _advanced_artist_field_prompt,
    _advanced_enabled_pane_fields,
    _correct_advanced_field_sequence,
    _normalize_advanced_fields,
)
from ..prompt.artist_mix_config import _inline_artist_prompt, effective_artist_mode
from ..prompt.contracts import AdvancedField
from ..prompt.data import _normalize_prompt_data
from .generation_defaults import AIO_USDU_PROMPT_FULL, AIO_USDU_PROMPT_NO_GENERAL
from .moss_encoding import MossPositiveCLIP
from .negpip import _aio_negpip_execution_prompts


def _missing_host_helper(name: str):
    raise RuntimeError(
        f"[EasyUseAnima] AiO conditioning Comfy host helper is unavailable: {name}"
    )


def _encode_with_comfy_clip(clip, text: str):
    helper = resolve_comfy_host_helper(
        "_encode_with_comfy_clip",
        _missing_host_helper,
    )
    return helper(clip, text)


def visual_sockets(family):
    if family == "krea2":
        return {"reference_image": ("IMAGE", {
            "tooltip": "Experimental. One visual reference for the Krea2 caption.",
        })}
    if family == "moss_image":
        return {
            "line_art": ("IMAGE", {
                "tooltip": "Experimental. White lines on black, with the SFT line art control LoRA.",
            }),
            "color_map": ("IMAGE", {
                "tooltip": "Experimental. Flat region IDs with the MOSS color/depth control adapter.",
            }),
        }
    return {}


def visual_input(reference_image, line_art, color_map):
    if sum(item is not None for item in (reference_image, line_art, color_map)) > 1:
        raise ValueError("Connect either a line drawing or a color map for one MOSS pass.")
    if color_map is not None:
        return ("moss_regions", color_map)
    if line_art is not None:
        return ("moss_lineart", line_art)
    if reference_image is not None:
        return ("krea2_context", reference_image)
    return None


def _reference_rgb(image):
    if image is None or image.ndim != 4 or image.shape[0] != 1 or image.shape[-1] not in (3, 4):
        raise ValueError("Choose a single RGB reference with Image From Batch.")
    if min(image.shape[1:3]) < 32:
        raise ValueError("Use an image at least 32 pixels wide and high.")
    return image[..., :3]


def krea_reference_context(clip, text, image):
    """Keep only the caption states after one reference in the Krea2 user turn."""
    import torch.nn.functional as F  # pyright: ignore[reportMissingImports]
    from comfy.text_encoders.krea2 import KREA2_TEMPLATE  # type: ignore
    from comfy.text_encoders.qwen_vl import smart_resize  # type: ignore

    if not text.strip() or "<|" in text:
        raise ValueError("Enter a nonempty Krea2 caption without chat control tokens.")
    image = _reference_rgb(image)
    height, width = image.shape[1:3]
    if max(height, width) > 512:
        ratio = 512 / max(height, width)
        size = (round(height * ratio), round(width * ratio))
        if min(size) < 32:
            raise ValueError("Crop the reference to a less extreme aspect ratio.")
        image = F.interpolate(image.movedim(-1, 1), size=size, mode="area").movedim(1, -1)
    template = KREA2_TEMPLATE.replace("{}", "<|vision_start|><|image_pad|><|vision_end|>{}")
    tokens = clip.tokenize(text, images=[image], llama_template=template)
    rows = tokens.get("qwen3vl_4b", ())
    if len(rows) != 1:
        raise ValueError("Connect a Krea2 Qwen3-VL 4B text encoder.")
    ids = [pair[0] for pair in rows[0]]
    blocks = [i for i, token in enumerate(ids) if isinstance(token, dict) and token.get("type") == "image"]
    if len(blocks) != 1:
        raise ValueError("Krea2 did not encode a single reference.")
    index = blocks[0]
    if ids[index - 4:index] != [151644, 872, 198, 151652] or ids[index + 1:index + 2] != [151653]:
        raise ValueError("Unsupported Krea2 image template.")
    tail = len(ids) - index - 2
    grid_h, grid_w = smart_resize(*image.shape[1:3], 32, 3136, 12845056)
    expected = grid_h * grid_w // 1024 + 2 + tail
    frames = []
    for tensor, info in clip.encode_from_tokens_scheduled(tokens):
        if tail <= 0 or tuple(tensor.shape) != (1, expected, 30720):
            raise ValueError("Unexpected Krea2 reference token count. Check the encoder and checkpoint.")
        meta = info.copy()
        mask = meta.get("attention_mask")
        if mask is not None:
            if mask.shape != tensor.shape[:2]:
                raise ValueError("Krea2 reference attention mask does not match the token count.")
            meta["attention_mask"] = mask[:, -tail:].clone()
        frames.append([tensor[:, -tail:].clone(), meta])
    if not frames:
        raise ValueError("The Krea2 encoder returned no conditioning.")
    return frames


def moss_lineart_pair(clip, vae, positive, negative, image):
    """Send the same drawing and VAE through both native MOSS edit encoders."""
    from comfy_extras.nodes_moss_image import TextEncodeMOSSImageEdit  # type: ignore

    image = _reference_rgb(image)
    if any(dim % 16 for dim in image.shape[1:3]):
        raise ValueError("Resize MOSS line art to multiples of 16 pixels.")
    return tuple(
        TextEncodeMOSSImageEdit.execute(
            clip=clip, vae=vae, prompt=prompt, images={"image_1": image},
            edit_format="ai-toolkit", image_strength=1.0,
        )[0]
        for prompt in (positive, negative)
    )


def validate_visual_connections(settings, context, hooks, visual, edit):
    """Reject incompatible branches before prompt enhancement or resource loading."""
    family = settings.get("model_family", "anima")
    ids = [hook.hook_id for hook in hooks]
    snap = ids.count("easyuse_anima.moss_snapref")
    if snap > 1:
        raise ValueError("Use one MOSS SnapRef hook. A second reader would replace the first.")
    if snap and family != "moss_image":
        raise ValueError("Connect MOSS SnapRef to AiO Generator (MOSS) with MOSS-Image Base.")
    anima_hooks = {"easyuse_anima.snapref", "easyuse_anima.control", "easyuse_anima.ipadapter"}
    if family != "anima" and anima_hooks.intersection(ids):
        raise ValueError("Connect the Anima reference or ControlNet hook to AiO Generator (Anima).")
    if edit is not None and edit.plan.mode == "external":
        for hook in hooks:
            if hook.hook_id in anima_hooks and all(p.stage.value == "first_pass" for p in hook.points):
                if hook.hook_id == "easyuse_anima.snapref":
                    raise ValueError("External edits skip the first pass. Select Inpaint on Easy Anima SnapRef.")
                raise ValueError("External inpaint skips first-pass hooks. Disconnect the hook or use the editor's model_patch.")
    if not snap and visual is None:
        return
    name = str(context.get("resource_info", {}).get("unet_name", "")).replace("\\", "/").split("/")[-1].lower()
    if snap and name.startswith("moss_image_sft_"):
        raise ValueError("MOSS SnapRef v4 needs MOSS-Image Base. Switch the Input checkpoint or disconnect SnapRef.")
    if visual is None:
        return
    kind = visual[0]
    if snap:
        raise ValueError("Use MOSS SnapRef and drawing controls in separate passes. Disconnect one image source.")
    if kind == "moss_lineart" and name.startswith("moss_image_base_"):
        raise ValueError("Choose MOSS-Image SFT for the line art control LoRA.")
    if kind != "moss_regions":
        artist = effective_artist_mode(settings["artist_mix"]["mode"], _normalize_prompt_data(context.get("prompt_data")))
        if artist not in ("off", "prompt") or settings["negpip"]["mode"] != "off":
            raise ValueError("Use Artist Mix Off or Prompt and disable NegPip for caption references or line art.")


def validate_visual_input(visual, settings, moss, width, height, loras):
    from ..lora.prompt_syntax import _lora_stack_signature

    kind, image = visual
    _reference_rgb(image)
    family = settings["model_family"]
    if (family, kind) not in (("krea2", "krea2_context"), ("moss_image", "moss_lineart"), ("moss_image", "moss_regions")):
        raise ValueError("The reference type and generator do not match.")
    if kind == "moss_lineart" and moss:
        raise ValueError("Disable MOSS L32 and prompt weighting for line art. They require plain text tokens.")
    if family == "moss_image":
        if tuple(image.shape[1:3]) != (height, width):
            raise ValueError("Match the MOSS control image to the Studio width and height.")
        active = {row["name"].replace("\\", "/").split("/")[-1].lower()
                  for row in _lora_stack_signature(loras, active_only=True) if row["strength_model"]}
        wrong = ("moss_image_color_depth_control.safetensors" if kind == "moss_lineart"
                 else "moss_image_sft_lineart_control_lora.safetensors")
        if wrong in active:
            raise ValueError(f"Remove {wrong} from the stack. It belongs to the other MOSS control input.")
        if not active:
            raise ValueError("Connect the matching MOSS control LoRA to lora_stack at nonzero model strength.")


def artist_encoding_options(settings):
    return {f"artist_mix_{key}": settings["artist_mix"][key] for key in (
        "mode", "start_percent", "strength_scale", "style_gain", "rms_scale_cap",
        "exact_top_k", "cluster_count", "dominant_isolation", "dominant_threshold",
    )}


def encode_generation_pair(
    clip, vae, prompt_data, positive_prompt, execution_prompts, settings, moss, visual,
    encode_text, encode_positive,
):
    positive_text, negative_text, suffix = execution_prompts
    if visual is not None and visual[0] != "moss_regions":
        kind, image = visual
        if not prompt_data.get("moss_layout"):
            positive_text = _inline_artist_prompt(prompt_data, positive_text, "", literal=True)
        if kind == "moss_lineart":
            return moss_lineart_pair(clip, vae, positive_text, negative_text, image)
        return krea_reference_context(clip, positive_text, image), encode_text(clip, negative_text)

    positive_clip = MossPositiveCLIP(clip, moss) if moss else clip
    # A layout or enhanced caption is already complete. Keep whitespace,
    # commas and quotes intact even when the inherited mix resolves to inline.
    if settings.get("model_family") == "moss_image" and (
        settings["artist_mix"]["mode"] == "off" or prompt_data.get("moss_layout")
        or settings.get("model_settings", {}).get("moss_image", {}).get("prompt", {}).get("mode") == "enhance"
    ):
        if not prompt_data.get("moss_layout") and not prompt_data.get("prompt_enhancement"):
            positive_text = _inline_artist_prompt(prompt_data, positive_prompt, suffix, literal=True)
        positive = encode_text(positive_clip, positive_text)
    else:
        positive = encode_positive(
            positive_clip, prompt_data, positive_prompt, positive_execution_suffix=suffix,
            **artist_encoding_options(settings),
        )
    negative = encode_text(clip, negative_text)
    if visual is not None:
        # Region conditioning augments the finished text pair, including L32 and weights.
        from comfy_extras.nodes_moss_image import MOSSImageControl  # type: ignore

        pair = MOSSImageControl.execute(
            positive=positive, negative=negative, vae=vae, color_map=_reference_rgb(visual[1]),
        )
        return pair[0], pair[1]
    return positive, negative


def _aio_prompt_data_fields_for_usdu(
    prompt_data: str | dict | None,
) -> list[AdvancedField]:
    data = _normalize_prompt_data(prompt_data)
    fields = data.get("fields")
    if not isinstance(fields, list):
        fields = data.get("saved_fields")
    return _normalize_advanced_fields(cast(str | list | None, fields))


def _aio_usdu_prompt_without_general(
    prompt_data: str | dict | None,
    pane: str,
    include_quality: bool,
) -> tuple[str, bool]:
    fields = _aio_prompt_data_fields_for_usdu(prompt_data)
    if not fields:
        return "", False
    allowed_types = {"artist", "trigger"}
    if include_quality:
        allowed_types.add("quality")
    selected = [
        field
        for field in _advanced_enabled_pane_fields(fields, pane)
        if field.get("type") in allowed_types
    ]
    if not selected:
        return "", True
    artist_prompt = _advanced_artist_field_prompt(selected, pane)
    force_pin_triggers = _as_bool(
        _normalize_prompt_data(prompt_data).get("pin_trigger_tags_to_front"),
        False,
    )
    return (
        _correct_advanced_field_sequence(
            selected,
            include_quality=include_quality,
            artist_overrides=artist_prompt,
            force_pin_triggers=force_pin_triggers,
        ),
        True,
    )


def _aio_usdu_conditioning(
    clip,
    positive,
    negative,
    usdu_settings: dict[str, Any],
    quality_tags: str,
    quality_neg: str,
    prompt_data: str | dict | None = None,
    exclude_positive_quality: bool = False,
    exclude_negative_quality: bool = False,
    negpip_mode: str = "off",
    *,
    moss_encoding=None,
):
    prompt_full = AIO_USDU_PROMPT_FULL
    prompt_no_general = AIO_USDU_PROMPT_NO_GENERAL
    prompt_mode = str(usdu_settings.get("prompt_mode") or prompt_full)
    if prompt_mode == "quality_tags_only":
        prompt_mode = prompt_no_general
    if prompt_mode != prompt_no_general:
        return positive, negative
    prompt, has_fields = _aio_usdu_prompt_without_general(
        prompt_data,
        "positive",
        include_quality=not _as_bool(exclude_positive_quality, False),
    )
    negative_prompt, has_negative_fields = _aio_usdu_prompt_without_general(
        prompt_data,
        "negative",
        include_quality=not _as_bool(exclude_negative_quality, False),
    )
    if not has_fields and not prompt:
        prompt = (
            ""
            if _as_bool(exclude_positive_quality, False)
            else str(quality_tags or "highres, best quality")
        )
    if not has_negative_fields and not negative_prompt:
        negative_prompt = (
            ""
            if _as_bool(exclude_negative_quality, False)
            else str(quality_neg or "")
        )
    prompt, negative_prompt, _derived = _aio_negpip_execution_prompts(
        prompt,
        negative_prompt,
        negpip_mode,
    )
    positive_clip = MossPositiveCLIP(clip, moss_encoding) if moss_encoding else clip
    positive_conditioning = _encode_with_comfy_clip(positive_clip, prompt)
    negative_conditioning = _encode_with_comfy_clip(clip, negative_prompt)
    return positive_conditioning, negative_conditioning


__all__ = ()
