"""Optional input for the Anima generator. No tensors go in generator settings."""

from __future__ import annotations

from .anima_inpaint_nodes import edit_area_input, inpaint_inputs

ANIMA_EDIT = "EASYUSE_ANIMA_EDIT"


class EasyUseAnimaAIOInpaint:
    DESCRIPTION = (
        "Connect to Anima AiO inpaint. Use external for IMAGE + MASK. Capture a first pass "
        "or Highres preview, paint on it, then run again to edit or continue without edits."
    )
    CATEGORY = "EasyUse Anima/AiO/Extensions"
    RETURN_TYPES = (ANIMA_EDIT,)
    RETURN_NAMES = ("inpaint",)
    FUNCTION = "build"

    @classmethod
    def INPUT_TYPES(cls):
        fields = inpaint_inputs()
        return {
            "required": {
                "mode": (["external", "capture_first_pass", "capture_highres", "inpaint", "continue"], {
                    "tooltip": "Capture ends this run. Inpaint and continue reuse the selected preview until it expires."
                }),
                "edit_prompt": ("STRING", {
                    "default": "", "multiline": True,
                    "tooltip": "Optional replacement positive prompt just for the edit. Leave blank to reuse Studio."
                }),
                **{k: fields[k] for k in (
                    "denoise", "grow", "feather", "invert_mask", "seed", "steps", "cfg",
                    "sampler_name", "scheduler", "strength", "start_percent", "end_percent",
                )},
                "snapshot": ("STRING", {"default": "", "multiline": True, "hidden": True}),
            },
            "optional": {
                "edit_area": edit_area_input(),
                "image": ("IMAGE", {"tooltip": "Original image for external mode."}),
                "mask": ("MASK", {"tooltip": "White marks the area to redraw. Use this or the built-in brush."}),
                "model_patch": ("MODEL_PATCH", {"tooltip": "Optional four-channel Anima LLLite inpaint patch."}),
            },
            "hidden": {"unique_id": "UNIQUE_ID"},
        }

    def build(self, mode, edit_prompt="", snapshot="", image=None, mask=None, unique_id=None, **settings):
        from ..aio.anima_edit import EditPlan

        return (EditPlan(str(unique_id or ""), mode, edit_prompt, snapshot, image, mask, settings),)
