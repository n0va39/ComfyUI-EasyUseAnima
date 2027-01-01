"""Pure ComfyUI node mapping composition for EasyUse Anima."""

from .nodes.aio_hook_nodes import EasyUseAnimaAIOHookCombine
from .nodes.aio_nodes import (
    EasyUseAnimaAIOGenerator,
    EasyUseAnimaInput,
    EasyUseKrea2AIOGenerator,
    EasyUseMossAIOGenerator,
)
from .nodes.anima_29b_nodes import EasyUseAnima29BLoraStackLoader
from .nodes.anima_control_nodes import EasyAnimaControlApply, EasyAnimaControlHook
from .nodes.anima_edit_nodes import EasyUseAnimaAIOInpaint
from .nodes.anima_inpaint_nodes import EasyUseAnimaInpaint
from .nodes.cfg_cutoff_nodes import EasyUseCfgCutoff, EasyUseCfgCutoffHook
from .nodes.civitai_nodes import EasyUseAnimaCivitaiLookup
from .nodes.detail_daemon_nodes import EasyUseDetailDaemon
from .nodes.image_nodes import (
    EasyUseAnimaDetailerAlignHook,
    EasyUseAnimaImageScaleByMultiple,
)
from .nodes.image_output_nodes import EasyUseAnimaImageMetadata, EasyUseAnimaSaveImage
from .nodes.ipadapter_nodes import EasyAnimaIPAdapterHook
from .nodes.lora_nodes import EasyUseAnimaLoraPreset
from .nodes.moss_encoding_nodes import EasyUseMossL32TextEncode, EasyUseMossPromptWeight
from .nodes.moss_prompt_nodes import (
    EasyUseKrea2PromptStudio,
    EasyUseKrea2ReferenceEncode,
    EasyUseMossLineartEncode,
    EasyUseMossPromptStudio,
    EasyUseMossPromptStudioAdvanced,
    EasyUsePromptEnhancerSettings,
)
from .nodes.naia_nodes import EasyUseAnimaNAIARandomPrompt
from .nodes.prompt_advanced_nodes import (
    EasyUseAnimaPromptStudioAdvanced,
    EasyUseAnimaPromptStudioAdvancedV2,
)
from .nodes.prompt_data_nodes import (
    EasyUseAnimaArtistMixConditioning,
    EasyUseAnimaPromptDataConditioning,
    EasyUseAnimaPromptDataUnpack,
)
from .nodes.prompt_lora_nodes import EasyUseAnimaPromptStudioAdvancedLora
from .nodes.prompt_nodes import (
    EasyUseAnimaPromptBuilder,
    EasyUseAnimaPromptCorrector,
    EasyUseAnimaPromptCorrectorSimple,
    EasyUseAnimaPromptStudio,
)
from .nodes.regional_map import EasyUseAnimaRegionalMap
from .nodes.regional_nodes import (
    EasyUseAnimaPromptStudioRegional,
    EasyUseAnimaRegionalConditioning,
)
from .nodes.safe_pag_nodes import EasyAnimaSafePAG
from .nodes.snapref_nodes import EasyAnimaSnapRefHook, EasyMossSnapRefHook
from .nodes.wildcard_nodes import EasyUseAnimaWildcard, EasyUseAnimaWildcardLora

NODE_CLASS_MAPPINGS = {
    "EasyAnimaIPAdapterHook": EasyAnimaIPAdapterHook,
    "EasyAnimaSafePAG": EasyAnimaSafePAG,
    "EasyUseCfgCutoff": EasyUseCfgCutoff,
    "EasyUseCfgCutoffHook": EasyUseCfgCutoffHook,
    "EasyUseDetailDaemon": EasyUseDetailDaemon,
    "EasyAnimaControlApply": EasyAnimaControlApply,
    "EasyAnimaControlHook": EasyAnimaControlHook,
    "EasyUseAnimaAIOInpaint": EasyUseAnimaAIOInpaint,
    "EasyUseAnimaInpaint": EasyUseAnimaInpaint,
    "EasyAnimaSnapRefHook": EasyAnimaSnapRefHook,
    "EasyMossSnapRefHook": EasyMossSnapRefHook,
    "EasyUseAnima29BLoraStackLoader": EasyUseAnima29BLoraStackLoader,
    "EasyUseAnimaAIOGenerator": EasyUseAnimaAIOGenerator,
    "EasyUseMossAIOGenerator": EasyUseMossAIOGenerator,
    "EasyUseMossL32TextEncode": EasyUseMossL32TextEncode,
    "EasyUseMossPromptWeight": EasyUseMossPromptWeight,
    "EasyUseMossPromptStudio": EasyUseMossPromptStudio,
    "EasyUseMossPromptStudioAdvanced": EasyUseMossPromptStudioAdvanced,
    "EasyUseKrea2PromptStudio": EasyUseKrea2PromptStudio,
    "EasyUseKrea2ReferenceEncode": EasyUseKrea2ReferenceEncode,
    "EasyUseMossLineartEncode": EasyUseMossLineartEncode,
    "EasyUsePromptEnhancerSettings": EasyUsePromptEnhancerSettings,
    "EasyUseKrea2AIOGenerator": EasyUseKrea2AIOGenerator,
    "EasyUseAnimaAIOHookCombine": EasyUseAnimaAIOHookCombine,
    "EasyUseAnimaDetailerAlignHook": EasyUseAnimaDetailerAlignHook,
    "EasyUseAnimaArtistMixConditioning": EasyUseAnimaArtistMixConditioning,
    "EasyUseAnimaInput": EasyUseAnimaInput,
    "EasyUseAnimaImageScaleByMultiple": EasyUseAnimaImageScaleByMultiple,
    "EasyUseAnimaImageMetadata": EasyUseAnimaImageMetadata,
    "EasyUseAnimaCivitaiLookup": EasyUseAnimaCivitaiLookup,
    "EasyUseAnimaSaveImage": EasyUseAnimaSaveImage,
    "EasyUseAnimaLoraPreset": EasyUseAnimaLoraPreset,
    "EasyUseAnimaNAIARandomPrompt": EasyUseAnimaNAIARandomPrompt,
    "EasyUseAnimaPromptDataConditioning": EasyUseAnimaPromptDataConditioning,
    "EasyUseAnimaPromptDataUnpack": EasyUseAnimaPromptDataUnpack,
    "EasyUseAnimaPromptBuilder": EasyUseAnimaPromptBuilder,
    "EasyUseAnimaPromptCorrector": EasyUseAnimaPromptCorrector,
    "EasyUseAnimaPromptCorrectorSimple": EasyUseAnimaPromptCorrectorSimple,
    "EasyUseAnimaPromptStudio": EasyUseAnimaPromptStudio,
    "EasyUseAnimaPromptStudioAdvanced": EasyUseAnimaPromptStudioAdvanced,
    "EasyUseAnimaPromptStudioAdvancedLora": EasyUseAnimaPromptStudioAdvancedLora,
    "EasyUseAnimaPromptStudioAdvancedV2": EasyUseAnimaPromptStudioAdvancedV2,
    "EasyUseAnimaPromptStudioRegional": EasyUseAnimaPromptStudioRegional,
    "EasyUseAnimaRegionalConditioning": EasyUseAnimaRegionalConditioning,
    "EasyUseAnimaRegionalMap": EasyUseAnimaRegionalMap,
    "EasyUseAnimaWildcard": EasyUseAnimaWildcard,
    "EasyUseAnimaWildcardLora": EasyUseAnimaWildcardLora,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "EasyAnimaIPAdapterHook": "Easy Anima IP-Adapter Hook",
    "EasyAnimaSafePAG": "Easy Anima Safe PAG",
    "EasyUseCfgCutoff": "Easy Use CFG Cutoff",
    "EasyUseCfgCutoffHook": "Easy Use CFG Cutoff Hook",
    "EasyUseDetailDaemon": "Easy Use Detail Daemon",
    "EasyAnimaControlApply": "Easy Anima ControlNet (LLLite)",
    "EasyAnimaControlHook": "Easy Anima ControlNet Hook (LLLite)",
    "EasyUseAnimaAIOInpaint": "Anima AiO Inpaint",
    "EasyUseAnimaInpaint": "Easy Use Anima Inpaint",
    "EasyAnimaSnapRefHook": "Easy Anima SnapRef",
    "EasyMossSnapRefHook": "Easy MOSS SnapRef Hook",
    "EasyUseAnima29BLoraStackLoader": "Anima 2.9B LoRA Stack Loader",
    "EasyUseAnimaAIOGenerator": "AiO Generator (Anima)",
    "EasyUseMossAIOGenerator": "AiO Generator (MOSS)",
    "EasyUseMossL32TextEncode": "Easy Use MOSS L32 Text Encode",
    "EasyUseMossPromptWeight": "Easy Use MOSS Prompt Weight + L32",
    "EasyUseMossPromptStudio": "MOSS Prompt Studio",
    "EasyUseMossPromptStudioAdvanced": "MOSS Prompt Studio Advanced",
    "EasyUseKrea2PromptStudio": "Krea2 Prompt Studio",
    "EasyUseKrea2ReferenceEncode": "Easy Use Krea2 Reference Text Encode (Experimental)",
    "EasyUseMossLineartEncode": "Easy Use MOSS Line Art Encode (Experimental)",
    "EasyUsePromptEnhancerSettings": "Prompt Enhancer Settings (PE)",
    "EasyUseKrea2AIOGenerator": "AiO Generator (Krea2)",
    "EasyUseAnimaAIOHookCombine": "Anima AiO Hook Combine",
    "EasyUseAnimaDetailerAlignHook": "Anima Detailer Align Hook",
    "EasyUseAnimaArtistMixConditioning": "Anima Artist Mix Conditioning",
    "EasyUseAnimaInput": "Easy Use Anima Input",
    "EasyUseAnimaImageScaleByMultiple": "Anima Image Scale By Multiple",
    "EasyUseAnimaImageMetadata": "Easy Image Metadata",
    "EasyUseAnimaCivitaiLookup": "Easy Civitai Lookup",
    "EasyUseAnimaSaveImage": "Easy Save Image",
    "EasyUseAnimaLoraPreset": "Anima LoRA Preset",
    "EasyUseAnimaNAIARandomPrompt": "Anima NAIA Random Prompt",
    "EasyUseAnimaPromptDataConditioning": "Anima Prompt Data Conditioning",
    "EasyUseAnimaPromptDataUnpack": "EASYUSE_ANIMA_PROMPT_DATA",
    "EasyUseAnimaPromptBuilder": "Anima Prompt Builder",
    "EasyUseAnimaPromptCorrector": "Anima Prompt Corrector",
    "EasyUseAnimaPromptCorrectorSimple": "Anima Prompt Corrector Simple",
    "EasyUseAnimaPromptStudio": "Anima Prompt Studio",
    "EasyUseAnimaPromptStudioAdvanced": "Anima Prompt Studio Advanced",
    "EasyUseAnimaPromptStudioAdvancedLora": "Anima Prompt Studio Advanced LoRA",
    "EasyUseAnimaPromptStudioAdvancedV2": "Anima Prompt Studio Advanced v2",
    "EasyUseAnimaPromptStudioRegional": "Anima Prompt Studio Regional",
    "EasyUseAnimaRegionalConditioning": "Anima Regional Conditioning",
    "EasyUseAnimaRegionalMap": "Anima Regional Map",
    "EasyUseAnimaWildcard": "Anima Wildcard",
    "EasyUseAnimaWildcardLora": "Anima Wildcard LoRA",
}

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS"]
