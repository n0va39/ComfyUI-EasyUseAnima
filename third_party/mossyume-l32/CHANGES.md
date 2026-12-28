# MossYume L32 Text Encode

The layer selection in `easyuse_anima/aio/moss_encoding.py` adapts
[ComfyUI-MossYume-L32 1.0.0](https://huggingface.co/hanzogak/Moss-Comradeship/tree/3677e129113bfb4eebd68b37fa08ea3d723ec4d8/Comfy_custom_nodes)
from hanzogak/Moss-Comradeship. The original LICENSE and NOTICE accompany this file.

On 2026-12-28 EasyUse Anima contributors integrated the two layer selections
into AiO positive conditioning, kept the native default and separated the
layer calculation from prompt parsing, validation and schedule assembly.

The weighting controls follow the documented behavior of MossYume Prompt
Weight 1.0.0 and [KJNodes](https://github.com/kijai/ComfyUI-KJNodes) by
kijai and contributors. This implementation uses Qwen character offsets,
native MOSS attention bias and a per-forward value adjustment. It does not
bundle either weight extension or its source. Weighting targets the marked
occurrence even if the phrase appears elsewhere.
