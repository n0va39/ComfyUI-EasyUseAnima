"""Optional layout image and inpaint mask from the same Regional Studio layers."""

from __future__ import annotations

from ..prompt.regional import REGIONAL_PROMPT_DATA_TYPE, _parse_json_object
from ..prompt.regional_canvas import render_ids


class EasyUseAnimaRegionalMap:
    CATEGORY = "EasyUse Anima/Prompt"
    FUNCTION = "render"
    RETURN_TYPES = ("IMAGE", "MASK")
    RETURN_NAMES = ("image", "mask")
    DESCRIPTION = "Render the visible regions for Anima LLLite and select a mask for editing."
    OUTPUT_TOOLTIPS = (
        "Solid RGB layout for a three-channel Regional LLLite patch.",
        "Visible pixels of the selected layer, or all painted layers for ID 0.",
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "regional_prompt_data": (REGIONAL_PROMPT_DATA_TYPE, {
                    "forceInput": True, "tooltip": "Numbered layers from Anima Prompt Studio Regional.",
                }),
                "background": (["white", "black"], {
                    "tooltip": "White for Sen-sou exp v3, black for toyxyz 4335.",
                }),
                "mask_id": ("INT", {
                    "default": 0, "min": 0, "max": 2**53 - 1,
                    "tooltip": "0 selects all visible layers. The layout image always includes all layers.",
                }),
            },
        }

    def render(self, regional_prompt_data, background="white", mask_id=0):
        import numpy as np
        import torch  # type: ignore[import-not-found]
        from PIL import ImageColor

        data = _parse_json_object(regional_prompt_data)
        if not isinstance(data.get("masks"), list) or data.get("version", 1) not in (1, 2):
            raise ValueError("Connect the regional_prompt_data output of Anima Prompt Studio Regional.")
        if background not in ("white", "black"):
            raise ValueError("Choose a white or black background.")
        plane = render_ids(data)
        colors: list[tuple[int, ...]] = [ImageColor.getrgb(background)]
        selection = 0
        for i, layer in enumerate(data["masks"], start=1):
            if layer["mask_id"] == mask_id:
                selection = i
            color = ImageColor.getrgb(layer["color"])
            # Borrow another hue for duplicate swatches and background collisions.
            while color in colors:
                color = tuple((a + b) % 256 for a, b in zip(color, (67, 137, 211)))
            colors.append(color)
        if mask_id and not selection:
            raise ValueError(f"Regional mask ID {mask_id} does not exist. Choose an existing ID or 0.")
        rgb = np.asarray(colors, dtype=np.float32) / 255.0
        mask = plane == selection if selection else plane != 0
        return torch.from_numpy(rgb[plane]).unsqueeze(0), torch.from_numpy(mask).float().unsqueeze(0)
