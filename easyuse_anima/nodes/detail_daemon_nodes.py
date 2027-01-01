"""Standalone MODEL interface for the same adjustment used by AiO."""


class EasyUseDetailDaemon:
    CATEGORY = "EasyUse Anima/Model Patches"
    RETURN_TYPES = ("MODEL",)
    RETURN_NAMES = ("model",)
    FUNCTION = "patch"
    DESCRIPTION = (
        "Adjust detail during denoising. Connect MODEL before the sampler. "
        "Try 0.10 for Anima or MOSS, 0.25 for Krea2 Turbo. "
        "Strong settings can change accessories and scenery."
    )
    OUTPUT_TOOLTIPS = ("Patched MODEL for a standard ComfyUI guider.",)

    @classmethod
    def INPUT_TYPES(cls):
        percent = {"min": 0.0, "max": 1.0, "step": 0.01}
        return {"required": {
            "model": ("MODEL",),
            "detail_amount": ("FLOAT", {"default": 0.10, "min": -1.0, "max": 1.0, "step": 0.01,
                                        "tooltip": "Positive adds texture, negative can simplify it. Zero bypasses the patch."}),
            "start_percent": ("FLOAT", {**percent, "default": 0.2}),
            "end_percent": ("FLOAT", {**percent, "default": 0.8}),
            "bias": ("FLOAT", {**percent, "default": 0.5, "advanced": True,
                               "tooltip": "Position of the peak within the selected interval."}),
            "cfg_scale_override": ("FLOAT", {"default": 0.0, "min": 0.0, "max": 30.0, "step": 0.1,
                                              "advanced": True, "tooltip": "Zero follows sampler CFG. Only affects detail strength."}),
        }}

    def patch(self, model, detail_amount=0.10, start_percent=0.2, end_percent=0.8, bias=0.5, cfg_scale_override=0.0):
        from ..aio.detail_daemon import patch_detail_daemon

        return (patch_detail_daemon(
            model, detail_amount=detail_amount, start_percent=start_percent,
            end_percent=end_percent, bias=bias, cfg_scale_override=cfg_scale_override,
        ),)
