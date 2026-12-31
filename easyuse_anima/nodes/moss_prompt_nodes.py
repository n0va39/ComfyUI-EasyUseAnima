"""MOSS and Krea2 studios route selected captions to the AiO prompt enhancer."""
from __future__ import annotations

import json

from ..aio.model_profiles import validate_aio_model_dimensions
from ..aio.prompt_enhancement import PE_DEFAULTS, FieldPlan
from ..prompt.anima import correct_prompt
from ..prompt.anima.ordering import MOSS_TAGS
from ..prompt.correction import _load_prompt_knowledge_base
from ..prompt.data import PROMPT_DATA_TYPE, _set_prompt_data_output


def _layout_prompt(scene, regions, width, height):
    # Import only for layouts. Reuse the native transforms without allocating
    # CreateBoundingBoxes' unused PIL preview and image tensor.
    try:
        from comfy_extras.nodes_bounding_boxes import (  # pyright: ignore[reportMissingImports]
            build_elements,
        )
        from comfy_extras.nodes_moss_image import (  # pyright: ignore[reportMissingImports]
            MOSSImageLayoutPrompt,
        )
    except ImportError as exc:
        raise RuntimeError(
            "[EasyUseAnima] Update ComfyUI to use Create Bounding Boxes and MOSS-Image Layout Prompt."
        ) from exc
    # The editor keeps relative edges so resizing the image preserves the layout.
    elements = build_elements([
        {**box, "w": box["width"], "h": box["height"]} for box in regions
    ])
    character_boxes = ",".join(
        str(i) for i, box in enumerate(regions, 1) if box["type"] == "character"
    )
    return MOSSImageLayoutPrompt.execute(scene, elements, width, height, character_boxes).result[0]


class EasyUseMossPromptStudio:
    DESCRIPTION = (
        "Write a MOSS-Image scene and draw regions at the generation resolution. "
        "Set a description, text and palette per box. Leave the canvas empty for a plain prompt."
    )
    CATEGORY = "EasyUse Anima/Prompt"
    FUNCTION = "build"
    RETURN_TYPES = (PROMPT_DATA_TYPE, "STRING", "STRING", "INT", "INT")
    RETURN_NAMES = (PROMPT_DATA_TYPE, "positive_prompt", "negative_prompt", "width", "height")
    OUTPUT_TOOLTIPS = (
        "Connect to Easy Use Anima Input, then AiO Generator (MOSS).",
        "Scene or native layout JSON for CLIP Text Encode.",
        "Unmodified negative prompt.", "Generation width.", "Generation height.",
    )

    @classmethod
    def INPUT_TYPES(cls):
        text = {"default": "", "multiline": True, "dynamicPrompts": False}
        size = {"default": 1024, "min": 64, "max": 16384, "step": 16}
        return {"required": {
            "prompt": ("STRING", {**text, "tooltip": "Describe the whole scene and style."}),
            "negative_prompt": ("STRING", {**text, "tooltip": "Optional negative prompt."}),
            "prompt_format": (["caption", "tags"], {
                "tooltip": "Preserve the caption or order the scene tags for MOSS. Box text stays literal.",
            }),
            "width": ("INT", {**size, "tooltip": "Canvas and generation width in pixels."}),
            "height": ("INT", {**size, "tooltip": "Canvas and generation height in pixels."}),
            "regions": ("STRING", {
                "default": "[]", "dynamicPrompts": False, "socketless": True,
                "tooltip": "Draw regions, then edit each description, text or palette.",
            }),
        }, "optional": {
            "pe_prompt": ("BOOLEAN", {"default": False, "socketless": True,
                                     "tooltip": "Enhance the scene at MOSS AiO generation time."}),
            "pe_negative": ("BOOLEAN", {"default": False, "socketless": True,
                                       "tooltip": "Enhance only the negative prompt as exclusions."}),
        }}

    def build(self, prompt, negative_prompt, prompt_format, width, height, regions,
              pe_prompt=False, pe_negative=False):
        validate_aio_model_dimensions("moss_image", width, height)
        if prompt_format == "tags":
            prompt = correct_prompt(
                prompt, model=MOSS_TAGS, knowledge_base=_load_prompt_knowledge_base(),
            ).text
        boxes = json.loads(regions)
        plan = FieldPlan("moss_image")
        plan.caption([plan.field(prompt, pe_prompt, "positive", "scene")], "positive")
        plan.caption([plan.field(negative_prompt, pe_negative, "negative", "negative")], "negative")
        for index, box in enumerate(boxes, 1):
            if box.get("pe"):
                field = plan.field(box.get("desc", ""), True, "positive", f"box_{index}", region=True)
                plan.caption([field], "positive", index)
        if boxes:
            prompt = _layout_prompt(prompt, boxes, width, height)
        return self._outputs(prompt, negative_prompt, width, height, plan, bool(boxes))

    def _outputs(self, prompt, negative_prompt, width, height, plan, pos_layout=False, neg_layout=False):
        data: dict[str, object] = {"source": type(self).__name__}
        if plan.family == "moss_image":
            data["moss_layout"] = pos_layout or neg_layout
        plan.attach(data, pos_layout, neg_layout)
        for name, value in (
            ("positive_prompt", prompt), ("negative_prompt", negative_prompt),
            ("metadata_prompt", prompt), ("metadata_negative_prompt", negative_prompt),
            ("width", width), ("height", height),
        ):
            _set_prompt_data_output(data, name, value)
        return data, prompt, negative_prompt, width, height


def _target_prompts(fields, boxes, plan):
    """Route each enabled field once in display order, independently of its label."""
    panes = {"positive": {}, "negative": {}}
    knowledge = None
    available = {"scene", *(box["id"] for box in boxes)}
    for index, field in enumerate(fields):
        text = field["text"]
        targets = [t for t in dict.fromkeys(field["targets"]) if t in available]
        if not field.get("enabled", True) or not text.strip() or not targets:
            continue
        pane = field["pane"]
        if plan.family == "moss_image" and pane == "positive" and field.get("format") == "tags":
            if knowledge is None:
                knowledge = _load_prompt_knowledge_base()
            text = correct_prompt(text, model=MOSS_TAGS, knowledge_base=knowledge).text
        part = plan.field(text, field.get("pe", False), pane, field.get("id", str(index)),
                          region="scene" not in targets)
        for target in targets:
            panes[pane].setdefault(target, []).append(part)
    return panes


def _compose_pane(prompts, boxes, width, height, plan, pane):
    negative = pane == "negative"
    scene = plan.caption(prompts.get("scene", ()), pane)
    regions = []
    for box in boxes:
        caption = plan.caption(prompts.get(box["id"], ()), pane, len(regions) + 1)
        # Positive lettering and colors must never enter negative conditioning.
        lettering = not negative and box["type"] == "text" and box.get("text")
        if not caption and not lettering:
            continue
        region = {**box, "desc": caption}
        if negative:
            region.pop("text", None)
            region.pop("palette", None)
        regions.append(region)
    if not regions:
        return scene, False
    return _layout_prompt(scene, regions, width, height), True


class EasyUseMossPromptStudioAdvanced(EasyUseMossPromptStudio):
    FAMILY = "moss_image"
    DESCRIPTION = (
        "Choose a resolution, draw BBoxes and assign each named prompt to the scene "
        "or one or more boxes. Fields are combined in display order."
    )

    @classmethod
    def INPUT_TYPES(cls):
        size = {"default": 1024, "min": 64, "max": 16384, "step": 16, "socketless": True}
        internal = {"dynamicPrompts": False, "socketless": True}
        fields = [
            {"id": pane, "pane": pane, "type": "general", "label": "", "text": "",
             "format": "caption", "enabled": True, "targets": ["scene"]}
            for pane in ("positive", "negative")
        ]
        return {"required": {
            "width": ("INT", size),
            "height": ("INT", size),
            "regions": ("STRING", {**internal, "default": "[]", "tooltip": "Named BBoxes and their positions."}),
            "advanced_fields": ("STRING", {
                **internal, "default": json.dumps(fields),
                "tooltip": "Positive and negative fields with their scene and BBox selections.",
            }),
        }}

    def build(self, width, height, regions, advanced_fields):
        validate_aio_model_dimensions(self.FAMILY, width, height)
        boxes = json.loads(regions)
        plan = FieldPlan(self.FAMILY)
        panes = _target_prompts(json.loads(advanced_fields), boxes, plan)
        positive, pos_layout = _compose_pane(panes["positive"], boxes, width, height, plan, "positive")
        negative, neg_layout = _compose_pane(panes["negative"], boxes, width, height, plan, "negative")
        return self._outputs(positive, negative, width, height, plan, pos_layout, neg_layout)


class EasyUseKrea2PromptStudio(EasyUseMossPromptStudioAdvanced):
    FAMILY = "krea2"
    DESCRIPTION = (
        "Combine named caption fields in order. Select PE separately for each field. "
        "Connect directly or via PE Settings to Easy Use Anima Input and AiO Generator (Krea2)."
    )
    OUTPUT_TOOLTIPS = (
        "Prompt data with original captions and PE selections for Krea2 AiO.",
        "Positive captions before PE.", "Negative captions before PE.",
        "Generation width.", "Generation height.",
    )

    @classmethod
    def INPUT_TYPES(cls):
        inputs = super().INPUT_TYPES()["required"]
        del inputs["regions"]
        inputs["advanced_fields"][1]["tooltip"] = "Positive and negative captions with per-field PE selections."
        return {"required": inputs}

    def build(self, width, height, advanced_fields):
        return super().build(width, height, "[]", advanced_fields)


class EasyUseKrea2ReferenceEncode:
    DESCRIPTION = "Experimental. Read one picture with Qwen3-VL, then condition Krea2 on the caption states."
    CATEGORY = "EasyUse Anima/Prompt"
    FUNCTION = "encode"
    RETURN_TYPES = ("CONDITIONING",)
    RETURN_NAMES = ("positive",)

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {
            "clip": ("CLIP",), "image": ("IMAGE",),
            "text": ("STRING", {"multiline": True, "dynamicPrompts": False}),
        }}

    def encode(self, clip, image, text):
        from ..aio.conditioning import krea_reference_context

        return (krea_reference_context(clip, text, image),)


class EasyUseMossLineartEncode:
    DESCRIPTION = (
        "Experimental. Encode both prompts with one SFT control drawing. "
        "Load the line art control LoRA on MODEL separately. Use white lines on black."
    )
    CATEGORY = "EasyUse Anima/Prompt"
    FUNCTION = "encode"
    RETURN_TYPES = ("CONDITIONING", "CONDITIONING")
    RETURN_NAMES = ("positive", "negative")

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {
            "clip": ("CLIP",), "vae": ("VAE",), "image": ("IMAGE",),
            "prompt": ("STRING", {"multiline": True, "dynamicPrompts": False}),
            "negative_prompt": ("STRING", {"multiline": True, "dynamicPrompts": False}),
        }}

    def encode(self, clip, vae, image, prompt, negative_prompt):
        from ..aio.conditioning import moss_lineart_pair

        return moss_lineart_pair(clip, vae, prompt, negative_prompt, image)


class EasyUsePromptEnhancerSettings:
    DESCRIPTION = (
        "Place between MOSS or Krea2 Prompt Studio and Easy Use Anima Input. "
        "AiO combines checked fields for each scene or box. Unchecked text stays in the prompt unchanged. "
        "Disable to use originals without clearing the field selections."
    )
    CATEGORY = "EasyUse Anima/Prompt"
    FUNCTION = "configure"
    RETURN_TYPES = (PROMPT_DATA_TYPE,)
    RETURN_NAMES = (PROMPT_DATA_TYPE,)
    OUTPUT_TOOLTIPS = ("Prompt data and instructions for AiO. No inference runs here.",)

    @classmethod
    def INPUT_TYPES(cls):
        return {"required": {
            PROMPT_DATA_TYPE: (PROMPT_DATA_TYPE, {"forceInput": True, "tooltip": "MOSS or Krea2 Studio output."}),
            "enabled": ("BOOLEAN", {"default": True, "tooltip": "Rewrite checked fields together per scene or box."}),
            "system_prompt": ("STRING", {
                "default": PE_DEFAULTS["system_prompt"], "multiline": True, "dynamicPrompts": False,
                "tooltip": "Right-click the node title for PE instruction samples. Edit the text here or leave it blank to use the default.",
            }),
            "pe_seed": ("INT", {"default": PE_DEFAULTS["seed"], "min": 0, "max": 4294967295,
                                "control_after_generate": False, "tooltip": "Independent of image sampling."}),
            "max_tokens": ("INT", {"default": PE_DEFAULTS["max_tokens"], "min": 32, "max": 2048,
                                   "tooltip": "Maximum new tokens per combined scene or box description."}),
            "temperature": ("FLOAT", {"default": PE_DEFAULTS["temperature"], "min": 0.0, "max": 2.0,
                                       "step": 0.05, "tooltip": "Zero uses greedy decoding."}),
        }}

    def configure(self, EASYUSE_ANIMA_PROMPT_DATA, enabled, system_prompt, pe_seed, max_tokens, temperature):
        data = EASYUSE_ANIMA_PROMPT_DATA
        if not data.get("pe_request"):
            return (data,)
        settings = dict(enabled=enabled, system_prompt=system_prompt, seed=pe_seed,
                        max_tokens=max_tokens, temperature=temperature)
        return ({**data, "pe_settings": settings},)
