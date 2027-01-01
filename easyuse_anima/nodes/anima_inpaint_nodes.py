"""Standard ComfyUI sockets and widgets for Anima inpainting."""

from ..aio import generation_normalization


def model_patch_input():
    return ("MODEL_PATCH", {"tooltip": (
        "For character edits, connect ModelPatchLoader with kohya Inpainting v2 or Kawai Inpaint "
        "(4-channel Anima LLLite)."
    )})


def edit_area_input():
    return (["full", "crop", "crop_detail"], {
        "default": "full",
        "tooltip": "Process the whole image, the mask with context, or a detailed crop enlarged up to 2×. "
                   "All modes return the original size.",
    })


def inpaint_inputs():
    """Build fresh widgets for both the standalone and AiO nodes."""
    return {
        "seed": ("INT", {"default": 0, "min": 0, "max": (1 << 53) - 1}),
        "steps": ("INT", {"default": 24, "min": 1, "max": 10000}),
        "cfg": ("FLOAT", {"default": 4.0, "min": 0.0, "max": 100.0, "step": 0.1}),
        "sampler_name": (generation_normalization._comfy_sampler_names(), {"default": "euler"}),
        "scheduler": (generation_normalization._comfy_scheduler_names(), {"default": "simple"}),
        "denoise": ("FLOAT", {"default": 0.8, "min": 0.01, "max": 1.0, "step": 0.01}),
        "grow": ("INT", {"default": 0, "min": 0, "max": 256,
                         "tooltip": "Expand the edit region in source pixels."}),
        "feather": ("INT", {"default": 0, "min": 0, "max": 256,
                            "tooltip": "Soften the blend inside the expanded region in source pixels."}),
        "invert_mask": ("BOOLEAN", {"default": False}),
        "strength": ("FLOAT", {"default": 1.0, "min": -10.0, "max": 10.0, "step": 0.01,
                               "tooltip": "Influence of the optional four-channel Anima LLLite patch."}),
        "start_percent": ("FLOAT", {"default": 0.0, "min": 0.0, "max": 1.0, "step": 0.01}),
        "end_percent": ("FLOAT", {"default": 1.0, "min": 0.0, "max": 1.0, "step": 0.01}),
    }


class EasyUseAnimaInpaint:
    DESCRIPTION = (
        "Edit one source image with masked Anima sampling. Paint white to edit and black to preserve. "
        "Optionally connect a four-channel Anima LLLite inpaint patch."
    )
    RETURN_TYPES = ("IMAGE", "MASK")
    RETURN_NAMES = ("image", "applied_mask")
    OUTPUT_TOOLTIPS = (
        "Edited image at the original size with unchanged pixels outside the applied mask.",
        "Final blending mask after inversion, growth and feathering.",
    )
    CATEGORY = "EasyUse Anima/Image"
    FUNCTION = "inpaint"

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "model": ("MODEL",),
                "vae": ("VAE",),
                "positive": ("CONDITIONING",),
                "negative": ("CONDITIONING",),
                "image": ("IMAGE",),
                "mask": ("MASK",),
                **inpaint_inputs(),
            },
            "optional": {"model_patch": model_patch_input(), "edit_area": edit_area_input()},
        }

    def inpaint(self, model, vae, positive, negative, image, mask, **settings):
        from ..aio.anima_inpaint import inpaint_anima

        return inpaint_anima(model, vae, positive, negative, image, mask, **settings)
