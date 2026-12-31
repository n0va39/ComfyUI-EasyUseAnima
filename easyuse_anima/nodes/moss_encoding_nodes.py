"""Use AiO's MOSS positive encoder with ordinary ComfyUI samplers."""

from types import MappingProxyType

from ..aio.generation_settings import MossEncodingConfig
from ..aio.moss_encoding import MossPositiveCLIP, moss_weight_model

_DEFAULT_LAYER = "L32 + α = 1.23"
_LAYERS = MappingProxyType({"Off": "off", "L32": "l32", _DEFAULT_LAYER: "l32_1_23"})


def _inputs(default):
    return {
        "clip": ("CLIP", {"tooltip": "Qwen3.5 9B loaded with CLIP type moss_image."}),
        "text": ("STRING", {
            "default": "", "multiline": True, "dynamicPrompts": False,
            "tooltip": "Positive text or the positive_prompt string from MOSS Prompt Studio.",
        }),
        "layer": (list(_LAYERS), {
            "default": default,
            "tooltip": "Off uses the native layers. L32 normalizes the last block. α scales only its change.",
        }),
    }


def _options(layer, weighted, strength=1.0):
    if layer not in _LAYERS:
        raise ValueError("Select a supported MossYume L32 mode.")
    if type(strength) not in (float, int) or not 0 <= strength <= 4:
        raise ValueError("MOSS weight strength must be a finite number from 0 to 4.")
    return MossEncodingConfig.from_value({
        "layer": _LAYERS[layer], "prompt_weight": weighted, "strength": strength,
    })


def _positive(clip, text, options):
    if options.prompt_weight or options.layer != "off":
        clip = MossPositiveCLIP(clip, options)
    return clip.encode_from_tokens_scheduled(clip.tokenize(text))


class EasyUseMossL32TextEncode:
    CATEGORY = "EasyUse Anima/Prompt"
    FUNCTION = "encode"
    RETURN_TYPES = ("CONDITIONING",)
    RETURN_NAMES = ("positive",)
    DESCRIPTION = (
        "Replace positive CLIP Text Encode for MOSS-Image. Connect your MODEL directly to the sampler. "
        "Use MOSS Prompt Weight + L32 for weighted phrases."
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": _inputs(_DEFAULT_LAYER)}

    def encode(self, clip, text, layer=_DEFAULT_LAYER):
        return (_positive(clip, text, _options(layer, False)),)


class EasyUseMossPromptWeight:
    CATEGORY = "EasyUse Anima/Prompt"
    FUNCTION = "encode"
    RETURN_TYPES = ("MODEL", "CONDITIONING")
    RETURN_NAMES = ("model", "positive")
    DESCRIPTION = (
        "Weight phrases such as (pink bouquet:1.3) or (fog:0.5) with optional MossYume L32. "
        "Connect both outputs to the sampler. Encode the negative prompt separately."
    )

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {
            "model": ("MODEL", {"tooltip": "MOSS-Image MODEL after any LoRAs."}),
            **_inputs("Off"),
            "strength": ("FLOAT", {
                "default": 1.0, "min": 0.0, "max": 4.0, "step": 0.05,
                "tooltip": "Scales phrase weights. At 0, weight syntax is stripped and [a|b] blends still run.",
            }),
        }}

    def encode(self, model, clip, text, layer="Off", strength=1.0):
        config = getattr(getattr(getattr(model, "model", None), "model_config", None), "unet_config", None)
        if not isinstance(config, dict) or config.get("image_model") != "moss_image":
            raise ValueError("MOSS Prompt Weight + L32 requires a MOSS-Image MODEL.")
        options = _options(layer, True, strength)
        return moss_weight_model(model, options), _positive(clip, text, options)
