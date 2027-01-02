// @ts-check

// @ts-expect-error ComfyUI provides this host module at runtime.
import { app } from "../../../scripts/app.js";
// @ts-expect-error ComfyUI provides this host module at runtime.
import { api } from "../../../scripts/api.js";
import { easyuseAnimaFetchJson, easyuseAnimaFetchText } from "./easyuse_anima_api.js";
import { easyuseAnimaText, easyuseAnimaWatchLocale } from "./easyuse_anima_i18n.js";
import {
  aioCreateCheckboxInput as checkbox,
  aioCreateNumberInput as numberInput,
  aioCreateSelectInput as selectInput,
  aioReconcileSelectInput as reconcileSelectInput,
  aioCreateTextareaInput as textareaInput,
  aioCreateTextInput as textInput,
  aioNodeInputControlForSpec as nodeInputControlForSpec,
  aioValueFromNodeInputControl as valueFromNodeInputControl,
} from "./aio/dom_controls.js";
import { aioCreateDialogPrimitives } from "./aio/dialog_primitives.js";
import { aioCreateInputSettingsDialog } from "./aio/input_settings_dialog.js";
import { aioCreatePostprocessSettingsDialog } from "./aio/postprocess_settings_dialog.js";
import { aioCreatePreviewSettingsDialog } from "./aio/preview_settings_dialog.js";
import { createAioProfileApiClient } from "./aio/profile_api_client.js";
import { aioCreateProfileDialogs } from "./aio/profile_dialogs.js";
import { aioCreateProfileSettingsRuntime } from "./aio/profile_settings_runtime.js";
import { aioCreateGeneratorPanelRuntime } from "./aio/generator_panel_runtime.js";
import {
  AIO_GENERATOR_MODEL_PROFILES, AIO_MODEL_CAPABILITY_SPECS,
  aioGeneratorModelProfile, aioModelProfile, aioUpdateModelCapabilities, aioImageInputIssue, aioConditioningLocks,
} from "./aio/model_profiles.js";
import { createAioSeedTransaction } from "./aio/executed_seed_runtime.js";
import { aioCreateStageSettingsDialogs } from "./aio/stage_settings_dialogs.js";
import { aioCreateDetailerSettingsDialog } from "./aio/detailer_settings_dialog.js";
import { aioCreateSamplerSettingsDialog } from "./aio/sampler_settings_dialog.js";
import { aioBindDcwWarmup } from "./aio/dcw_warmup.js";
import { aioCreateSaveSettingsDialog } from "./aio/save_settings_dialog.js";
import { aioCreateAdvancedSettingsDialog } from "./aio/advanced_settings_dialog.js";
import { aioCreateMossSettingsSection } from "./aio/moss_settings_section.js";
import {
  aioTorchCompileRecommendationDiff,
  createAioTorchCompileRecommendationClient,
} from "./aio/torch_compile_recommendation.js";
import { aioMarkMissingDependencyControl } from "./aio/dependency_controls.js";
import { installAvailabilityHints } from "./ui/availability.js";
import { aioCreateNativePreviewRuntime } from "./aio/native_preview_runtime.js";
import { aioInstallJpegWorkflowImport } from "./aio/jpeg_workflow_import.js";
import {
  aioCreateExtensionRuntime,
  aioListAttachedGeneratorNodes,
} from "./aio/extension_runtime.js";
import {
  createExecutedEventContext,
} from "./lifecycle/executed_event_context.js";
import {
  createHostHookRuntimeLifecycle,
  registerHostHookCallbacks,
} from "./lifecycle/host_hook_registry.js";
import {
  createQueueUiTransactionOwner,
} from "./lifecycle/queue_ui_transaction.js";
import {
  AIO_BACKEND_DEPENDENCIES,
  AIO_OPTIONAL_DEPENDENCY_SPECS,
  aioChoiceOptionsWithCurrent,
  aioChoiceSpecValues,
  aioNodeInputMap,
  aioNodeInputSpec,
  aioNodeInputSupported,
  aioNodeInputTooltip,
  aioOptionalDependencyAvailable,
  aioOptionalDependencyPack,
  aioOptionalDependencyStatus,
  aioQueryOptionalDependencies,
  aioUpscaleBackendMissingPacks,
  aioUpscaleBackendDependencyKeys,
} from "./aio/dependencies.js";
import {
  aioAppendPreviewFeed,
  aioCreatePreviewProgressTracker,
  aioDefaultPreviewIndex,
  aioDeletePreviewStoreEntry,
  aioMainPreviewImage,
  aioMergePreviewImages,
  aioPreviewEventDetail,
  aioPreviewFileSize,
  aioPreviewImageLabel,
  aioPreviewImageName,
  aioPreviewImages,
  aioPreviewNodeIdsFromDetail,
  aioPreviewResolution,
  aioPreviewRunId,
  aioRemovePreviewRun,
  aioResolveTerminalPreviewState,
  aioSelectedPreviewIndex,
  aioSuppressDefaultPreview,
  aioTagPreviewRun,
} from "./aio/preview.js";
import { aioPanelFromWheelEvent, consumeAioPanelWheel } from "./aio/wheel.js";
import {
  aioBuiltinProfileIds,
  aioBuiltinProfileSettings,
  aioFindUserProfileByName,
  aioProfileSettingsFingerprint,
  aioResolvedProfileValue,
  aioUserProfileName,
  aioUserProfileValue,
} from "./aio/presets.js";
import {
  AIO_DEFAULT_GENERATION_SETTINGS as DEFAULT_GENERATION_SETTINGS,
  AIO_DEFAULT_INPUT_SETTINGS as DEFAULT_INPUT_SETTINGS,
  AIO_GENERATOR_MAX_SEED as GENERATOR_MAX_SEED,
  AIO_GENERATOR_UINT64_MAX_SEED,
  AIO_GENERATOR_SEED_CONTROLS as GENERATOR_SEED_CONTROLS,
  AIO_GENERATOR_SPECIAL_SEED_DECREMENT as GENERATOR_SPECIAL_SEED_DECREMENT,
  AIO_GENERATOR_SPECIAL_SEED_INCREMENT as GENERATOR_SPECIAL_SEED_INCREMENT,
  AIO_GENERATOR_SPECIAL_SEED_RANDOM as GENERATOR_SPECIAL_SEED_RANDOM,
  aioAsBool as asBool,
  aioCloneJson as clone,
  aioMergeDefaults as mergeDefaults,
  aioMigrateGeneratorPostprocessSettings as migrateGeneratorPostprocessSettings,
  aioNormalizeGeneratorPreviewSettings as normalizeGeneratorPreviewSettings,
  aioNormalizeSeedControl as normalizeSeedControl,
  aioNormalizeSeedValue as normalizeSeedValue,
  aioParseSettingsValue,
  aioGenerationDefaultsForFamily,
  aioSettingsToCompactJson as settingsToCompactJson,
} from "./aio/settings.js";

const INPUT_NODE_TYPE = "EasyUseAnimaInput";
const GENERATOR_NODE_TYPES = Object.keys(AIO_GENERATOR_MODEL_PROFILES);
const INPUT_SETTINGS_WIDGET = "input_settings";
const GENERATOR_SETTINGS_WIDGET = "generation_settings";
const GENERATOR_PROFILE_CUSTOM_VALUE = "custom";
const GENERATOR_PREVIEW_EVENT = "easyuse-anima-aio-preview";
const AIO_SEED_TRANSACTION_OWNER = Symbol.for(
  "easyuse-anima.aio.seed-transaction",
);
const GENERATOR_PANEL_MIN_HEIGHT = 430;
const GENERATOR_SPECIAL_SEEDS = [
  GENERATOR_SPECIAL_SEED_RANDOM,
  GENERATOR_SPECIAL_SEED_INCREMENT,
  GENERATOR_SPECIAL_SEED_DECREMENT,
];
const GENERATOR_NUMERIC_LIMITS = Object.freeze({
  samplerSteps: Object.freeze({ min: 1, max: 10000 }),
  samplerCfg: Object.freeze({ min: 0, max: 100 }),
  auraFlowShift: Object.freeze({ min: 0, max: 100 }),
  highresScaleBy: Object.freeze({ min: 0.01, max: 8 }),
  upscaleScaleBy: Object.freeze({ min: 0.05, max: 4 }),
  resolution: Object.freeze({ min: 64, max: 16384 }),
});
const GENERATOR_VUE_NODE_CLASS = "easyuse-anima-aio-hide-native-live-preview";
const GENERATOR_FALLBACK_SAMPLER_NAMES = [
  "er_sde",
  "euler",
  "euler_ancestral",
  "heun",
  "dpm_2",
  "dpm_2_ancestral",
  "dpmpp_2m",
  "dpmpp_sde",
  "ddim",
];
const GENERATOR_FALLBACK_SCHEDULER_NAMES = [
  "simple",
  "sgm_uniform",
  "karras",
  "exponential",
  "ddim_uniform",
  "beta",
  "normal",
  "linear_quadratic",
  "kl_optimal",
  "AYS SDXL",
  "AYS SD1",
  "AYS SVD",
  "GITS[coeff=1.2]",
  "LTXV[default]",
  "OSS FLUX",
  "OSS Wan",
  "OSS Chroma",
];



const AIO_TEXT = {
  en: {
    "field.ddAmount": "Detail amount",
    "field.ddMore": "Timing and stages",
    "field.ddStart": "Start (0–1)",
    "field.ddEnd": "End (0–1)",
    "field.ddPeak": "Peak within interval",
    "field.ddCfg": "Detail CFG",
    "tip.detailDaemon": "Positive values can add texture and ornaments. Negative values can simplify shapes. Try 0.10 for Anima or MOSS, 0.25 for Krea2 Turbo.",
    "tip.ddCfg": "0 follows the sampler CFG. Override it to tune the detail effect independently.",
    "warning.ddRange": "Select a stage and set the start before the end.",
    "title.sampler": "SAMPLER",
    "title.preview": "PREVIEW",
    "title.highres": "HIGHRES",
    "title.detailer": "DETAILER",
    "title.upscale": "UPSCALE",
    "title.postprocess": "POSTPROCESS",
    "label.mode": "Mode",
    "label.seed": "Seed",
    "label.steps": "Steps",
    "label.cfg": "CFG",
    "label.shift": "Shift",
    "label.denoise": "Denoise",
    "label.sampler": "Sampler",
    "label.modelFamily": "Model family",
    "text.modelUnsupported": "{model}: unavailable controls are disabled according to model and installed provider support. Saved values are preserved.",
    "text.modelTorchCompileUnsupported": "Block compile is unavailable for {model} with the installed providers.",
    "text.modelSpectrumUnsupported": "Spectrum / SPD is currently unavailable for {model}. Use the core ComfyUI KSampler backend.",
    "text.modelSpectrumMissing": "Spectrum Model Patch ({model}) requires a compatible ComfyUI-Spectrum-KSampler installation.",
    "text.modelSpectrumIncompatible": "The installed Spectrum Model Patch ({model}) is incompatible. Update ComfyUI-Spectrum-KSampler to a compatible version.",
    "text.modelSpectrumStageUnsupported": "Spectrum for {model} is unavailable in this sampling stage.",
    "text.modelSpectrumDisableOnly": "You can turn off the saved Spectrum switch here. The other settings will be kept.",
    "text.modelCorrectionsUnsupported": "DiT corrections are unavailable for {model}.",
    "text.mossRequirements": "MOSS Image: select CLIP type moss_image, Qwen3.5-9B text encoder and FLUX.2 VAE on the Input node. Advanced Settings contains MOSS SLG, prompt and optimization controls. Compile compatibility depends on the checkpoint and runtime. NegPip requires ComfyUI-ppm with MOSS support.",
    "text.kreaRequirements": "Krea2: select CLIP type krea2, Qwen3-VL-4B and the qwen_image_vae.safetensors (Wan 2.1 VAE) on the Input node. Defaults are a Turbo starting point: 8 steps, CFG 1, Euler / Simple, shift 1.15. Use the steps, CFG and shift recommended for your RAW/custom checkpoint. Spectrum follows the actual sampling schedule. NegPip is unavailable for Krea2.",
    "text.modelMismatch": "Saved settings belong to {saved}. Use AiO Generator ({saved}); this {model} node cannot run them. Settings are preserved.",
    "label.scheduler": "Scheduler",
    "label.enabled": "Enabled",
    "label.info": "More information",
    "label.inputHelp": "Input guide",
    "label.optionalStages": "Optional stages",
    "label.activeStages": "Optional stages · {count} enabled",
    "label.followMainSampler": "Follow main sampler",
    "label.scaleBy": "Scale",
    "label.maxLongEdge": "Max edge",
    "label.face": "Face",
    "label.eye": "Eye",
    "profile.groupBuiltIn": "Built-in profiles",
    "profile.groupUser": "User profiles",
    "profile.normal": "Normal",
    "profile.turbo": "Turbo",
    "profile.optimized": "Optimized",
    "profile.custom": "Custom",
    "profile.selectTip": "Choose a generation profile. Applying a profile replaces the node's complete generation settings.",
    "dialog.profile.title": "Generation Profiles",
    "dialog.profile.subtitle": "Choose a built-in profile or manage complete user setting snapshots.",
    "profile.savePrompt": "Save the current AiO settings as a user profile:",
    "profile.renamePrompt": "Rename the selected user profile:",
    "profile.overwriteConfirm": "A user profile named {name} already exists. Overwrite it?",
    "profile.deleteConfirm": "Delete the user profile {name}?",
    "profile.nameRequired": "Enter a profile name.",
    "profile.requestFailed": "Profile operation failed: {message}",
    "dialog.input.title": "Easy Use Anima Input Settings",
    "dialog.input.subtitle": "Advanced resource options are saved internally with the workflow.",
    "dialog.sampler.title": "Sampler Details",
    "dialog.sampler.subtitle": "Choose a sampler for this model. Unavailable modes show the required node pack.",
    "dialog.highres.title": "Highres Settings",
    "dialog.highres.subtitle": "Image scaling and Highres resampling settings are saved with the node.",
    "dialog.detailer.title": "Detailer Settings",
    "dialog.detailer.subtitle": "SAM3 detection and Impact detailer settings are saved with the node.",
    "dialog.upscale.title": "Upscale Settings",
    "dialog.upscale.subtitle": "Choose USDU, ResShift, or RTX Video Super Resolution for the final upscale after Detailer.",
    "dialog.postprocess.title": "Postprocess Settings",
    "dialog.postprocess.subtitle": "Final size fit runs after Detailer and Upscale, before Save. Cap by long edge or megapixels.",
    "dialog.preview.title": "Preview Options",
    "dialog.save.title": "Save Options",
    "dialog.save.subtitle": "EasyUse native output saves A1111 metadata and ComfyUI workflows in PNG, JPEG, and WebP.",
    "dialog.advanced.title": "Advanced Options",
    "dialog.advanced.subtitle": "Adjust prompt encoding, detail and acceleration. Open a section to tune it.",
    "section.loaderOptions": "Loader Options",
    "section.baseParameters": "Base Parameters",
    "section.samplerBackend": "Sampler Backend",
    "section.modGuidance": "Mod Guidance",
    "section.spectrumPatchAdvancedSampler": "Spectrum Patch / Advanced Sampler",
    "section.spectrumAdvancedCorrections": "Spectrum Advanced Corrections",
    "section.spectrumDcwCorrections": "Spectrum DCW / Corrections",
    "section.spdSpeed": "Spectrum + SPD / SPEED",
    "section.imageScale": "Image Scale",
    "section.highresSampler": "Highres Sampler",
    "section.highresOptimization": "Highres Optimization",
    "section.usduUpscale": "USDU Upscale",
    "section.usduSampler": "USDU Sampler",
    "section.usduOptimization": "USDU Spectrum/DCW",
    "section.resshiftUpscale": "ResShift Upscale",
    "section.finalFit": "Final Size Fit",
    "section.detailer": "Detailer",
    "section.detailerBlocks": "Detailer Blocks",
    "section.sam3Detect": "SAM3 Detect",
    "section.maskToSegs": "MaskToSEGS",
    "section.impactDetailer": "Impact Detailer",
    "section.nodePreview": "Node Preview",
    "section.saveBackend": "Save Backend",
    "section.imageSaverFiles": "Native Image Files",
    "section.imageSaverMetadata": "Native Image Metadata",
    "section.modelPatchOptimization": "Model Patch / Optimization",
    "section.animaDave": "Anima DAVE",
    "section.safePag": "Anima Safe PAG",
    "section.kjNodesOptimization": "KJNodes Optimization",
    "section.optimization": "Optimization",
    "section.sageAttention": "SageAttention (KJNodes)",
    "section.torchCompile": "Block Compile",
    "section.torchCompileParameters": "Torch Compile Parameters",
    "section.artistMix": "Artist Mix",
    "section.conditioning": "Conditioning",
    "field.unetWeightDtype": "UNET weight dtype",
    "field.clipDevice": "CLIP device",
    "field.seedMode": "Seed mode",
    "field.auraFlowShift": "AuraFlow shift",
    "field.profile": "Profile",
    "field.adapter": "Adapter",
    "field.modW": "Mod W",
    "field.startLayer": "Start layer",
    "field.endLayer": "End layer",
    "field.taper": "Taper",
    "field.taperScale": "Taper scale",
    "field.finalW": "Final W",
    "field.useSpectrumPatch": "Use Spectrum patch",
    "field.spectrumPatch": "Spectrum patch",
    "field.windowSize": "Window size",
    "field.flexWindow": "Flex window",
    "field.warmupSteps": "Warmup steps",
    "field.warmup": "Warmup",
    "field.tailActual": "Tail actual",
    "field.blendW": "Blend W",
    "field.chebyDegree": "Cheby degree",
    "field.cheby": "Cheby",
    "field.ridgeLambda": "Ridge lambda",
    "field.compatPolicy": "Compat policy",
    "field.compat": "Compat",
    "field.useCorrections": "Use corrections",
    "field.dcwMode": "DCW mode",
    "field.dcwLambda": "DCW lambda",
    "field.dcwBand": "DCW band",
    "field.smcCfg": "SMC-CFG",
    "field.smcAlpha": "SMC alpha",
    "field.smcLambda": "SMC lambda",
    "field.cfgppLambda": "CFG++ lambda",
    "field.sigma": "Sigma",
    "field.enableHighres": "Enable highres",
    "field.enableUpscale": "Enable upscale",
    "field.enablePostprocess": "Enable postprocess",
    "field.scaleBy": "Scale by",
    "field.upscaleBackend": "Upscale backend",
    "field.upscaleModel": "Upscale model",
    "field.autoTileSize": "Auto tile size",
    "field.autoTileTarget": "Auto tile target",
    "field.autoTileMin": "Auto tile min",
    "field.autoTileMax": "Auto tile max",
    "field.usduPrompt": "USDU prompt",
    "field.fitFinalSize": "Fit final size",
    "field.fitMode": "Fit by",
    "field.maxMegapixels": "Max megapixels",
    "field.fitMethod": "Fit method",
    "field.tileWidth": "Tile width",
    "field.tileHeight": "Tile height",
    "field.maskBlur": "Mask blur",
    "field.tilePadding": "Tile padding",
    "field.seamFix": "Seam fix",
    "field.seamDenoise": "Seam denoise",
    "field.seamWidth": "Seam width",
    "field.seamMaskBlur": "Seam mask blur",
    "field.seamPadding": "Seam padding",
    "field.forceUniformTiles": "Force uniform tiles",
    "field.tiledDecode": "Tiled decode",
    "field.tileBatch": "Tile batch",
    "field.student": "Student",
    "field.dtype": "Dtype",
    "field.chop": "Chop",
    "field.overlap": "Overlap",
    "field.method": "Method",
    "field.multiple": "Multiple",
    "field.maxLongEdge": "Max long edge",
    "field.blockName": "Block name",
    "field.prompt": "Prompt",
    "field.count": "Count",
    "field.threshold": "Threshold",
    "field.wildcard": "Wildcard",
    "field.guideSizeBasis": "Guide size basis",
    "field.inpaintModel": "Inpaint model",
    "field.tiledEncode": "Tiled encode",
    "field.refine": "Refine",
    "field.individual": "Individual",
    "field.combined": "Combined",
    "field.cropFactor": "Crop factor",
    "field.bboxFill": "BBox fill",
    "field.dropSize": "Drop size",
    "field.contourFill": "Contour fill",
    "field.guideSize": "Guide size",
    "field.maxSize": "Max size",
    "field.feather": "Feather",
    "field.noiseMask": "Noise mask",
    "field.forceInpaint": "Force inpaint",
    "field.maskFeather": "Mask feather",
    "field.cycle": "Cycle",
    "field.alignment": "Alignment",
    "field.enableDetailer": "Enable detailer",
    "field.sam3Checkpoint": "SAM3 checkpoint",
    "field.intermediateImages": "Intermediate images",
    "field.comparePrevious": "Compare previous",
    "field.imageFeed": "Image feed",
    "field.feedCount": "Feed count",
    "field.saveImage": "Save image",
    "field.backend": "Backend",
    "field.filename": "Filename",
    "field.path": "Path",
    "field.extension": "Extension",
    "field.quality": "JPEG/WebP quality",
    "field.losslessWebp": "Lossless WebP",
    "field.optimizePng": "Optimize PNG",
    "field.counter": "Counter",
    "field.timeFormat": "Time format",
    "field.clipSkip": "Clip skip",
    "field.embedWorkflow": "Embed workflow",
    "field.workflowJson": "Workflow JSON",
    "field.savePromptMetadata": "Save prompt metadata",
    "field.additionalHashes": "Additional hashes",
    "field.manualHashBundles": "Manual hash bundles",
    "field.civitaiHashFetchers": "Civitai Hash Fetchers",
    "field.civitaiData": "Civitai data",
    "field.easyRemix": "Easy remix",
    "field.customMetadata": "Custom metadata",
    "field.useDave": "Use DAVE",
    "field.negpip": "NegPip",
    "field.mossWeight": "MOSS prompt weights",
    "field.mossStrength": "Weight strength",
    "tip.mossLayer": "Adjust only positive Qwen3.5 9B encoding. L32 is close to native MOSS. α scales the last block’s contribution before normalization.",
    "tip.mossWeight": "Use (red coat:1.3), (fog:0.5) or [rain|snow:-1]. Each alternative adds one text encoding.",
    "tip.mossStrength": "0–4. At 0 phrase multipliers are neutral. Blend offsets still apply.",
    "info.mossConflict": "NegPip and MOSS Prompt Weight both interpret phrase weights. Choose one.",
    "lock.negpip": "Turn off NegPip to use MOSS Prompt Weight.",
    "lock.encoding": "Turn off MOSS Prompt Weight to use NegPip. L32 can stay on.",
    "lock.artist": "This Artist Mix mode blends tokens. Choose Off, Prompt, Exact, Composite Exact or Late Exact for phrase weights.",
    "lock.weight": "Blending artist embeddings loses phrase weight positions. Exact branches keep each prompt separate.",
    "lock.strength": "Enable MOSS Prompt Weight to adjust its strength.",
    "lock.inherit": "Turn off Follow main sampler to edit these settings.",
    "lock.manualTile": "Turn off Auto tile size to set tile dimensions.",
    "lock.autoTile": "Enable Auto tile size to adjust the automatic range.",
    "lock.mossRouting": "Enhancement and Layout use one complete prompt. Set Artist Mix to Off or Prompt.",
    "lock.studio": "MOSS Studio controls prompt routing. Edit PE and boxes in Studio.",
    "lock.studioTurbo": "Turbo would append negative text to the layout JSON. Choose On or Off, or clear the negative prompt.",
    "tip.snapPagOverlap": "SnapRef skips Safe PAG only on shared stages. Other Safe PAG stages still run.",
    "tip.staticHighres": "With Dynamic set to false, a different Highres size can trigger a second compilation and slow the first run.",
    "tip.slgCfgOne": "At CFG 1 the sampler usually skips the negative branch used by Uncond SLG. This stage may show no change.",
    "lock.model": "{model} does not support this feature with the current provider.",
    "lock.offOnly": "The saved option can only be turned off.",
    "lock.optional": "This setting requires the parent option to be enabled.",
    "image.oneControl": "Connect either line art or a region map to MOSS. Disconnect the other input.",
    "image.separate": "Run SnapRef and drawing controls in separate MOSS passes. Disconnect one input.",
    "image.needBase": "Select MOSS-Image Base in Input and connect SnapRef to MOSS AiO.",
    "image.needSft": "Choose MOSS-Image SFT in Input for line art.",
    "image.needAnima": "Connect this hook to Anima AiO.",
    "image.noFirstPass": "External inpaint skips the first pass. Disconnect the first-pass hook or use model_patch on Inpaint.",
    "image.lineConflict": "Line art uses image tokens. Turn off L32, Prompt Weight and NegPip. Use Artist Mix Off or Prompt.",
    "image.kreaConflict": "Use Artist Mix Off or Prompt for a Krea2 image reference.",
    "image.advanced": "Advanced",
    "image.review": "Check AiO connections",
    "field.daveStages": "DAVE stages",
    "field.daveFirstPass": "First pass",
    "field.daveHighres": "Highres",
    "field.daveDetailer": "Detailer",
    "field.daveUpscale": "Upscale (USDU)",
    "option.daveScopeFirstPassOnly": "First pass only",
    "option.daveScopeAllSamplingStages": "All sampling stages",
    "option.daveScopeCustom": "Custom",
    "field.safePagStages": "Safe PAG stages",
    "option.safePagScopeFirstPassOnly": "First pass only",
    "option.safePagScopeAllSamplingStages": "All sampling stages",
    "option.safePagScopeCustom": "Custom",
    "option.sageScopeFirstPassOnly": "First pass only",
    "option.sageScopeAllSamplingStages": "All sampling stages",
    "option.sageScopeCustom": "Custom",
    "option.negpipOff": "Off",
    "option.negpipOn": "On (standard)",
    "option.negpipTurbo": "Turbo (CFG 1 + negative prompt × -1)",
    "info.negpipTurboCfg": "Turbo keeps the saved CFG values but uses effective CFG 1 for first pass, Highres, Detailer, and USDU.",
    "section.customDaveStages": "Custom DAVE stages",
    "section.customSafePagStages": "Custom Safe PAG stages",
    "field.mask": "Mask",
    "field.daveStrength": "DAVE strength",
    "field.daveTau": "DAVE tau",
    "field.useSafePag": "Use Safe PAG",
    "field.pagScale": "Safe PAG scale",
    "field.blockIndices": "Safe PAG blocks",
    "field.perturbationStrength": "PAG perturbation",
    "field.headIndices": "PAG heads",
    "field.startPercent": "PAG start percent",
    "field.endPercent": "PAG end percent",
    "field.rescale": "PAG rescale",
    "field.rescaleMode": "PAG rescale mode",
    "field.kjFp16Accum": "KJNodes FP16 accum",
    "field.allowCompile": "Allow compile",
    "field.useTorchCompile": "Use Torch compile",
    "field.fullgraph": "Fullgraph",
    "field.dynamic": "Dynamic",
    "field.transformerBlocksOnly": "Transformer blocks only",
    "field.dynamoCacheLimit": "Dynamo cache limit",
    "field.debugKeys": "Debug keys",
    "field.disableDynamicVram": "Disable dynamic VRAM",
    "field.start": "Start",
    "field.strength": "Strength",
    "button.randomEach": "Randomize Each Time",
    "button.newFixed": "New Fixed Random",
    "button.useLast": "Use Last Executed: {seed}",
    "button.useLastNone": "Use Last Executed: -",
    "button.saveOn": "Save Options: ON",
    "button.saveOff": "Save Options: OFF",
    "button.addDetailerBlock": "+ Add Detailer Block",
    "button.addHashBundle": "+ Add Hash Fetcher Bundle",
    "button.addCivitaiFetcher": "+ Add Civitai Hash Fetcher",
    "button.remove": "Remove",
    "button.profileApply": "Apply",
    "button.profileSave": "Save",
    "button.profileRename": "Rename",
    "button.profileDelete": "Delete",
    "text.previewTitle": "Generated Image Preview",
    "text.previewSubtitle": "Preview slot is reserved for this node output.",
    "text.previewOptionsSubtitle": "Preview settings control only this node UI. They do not change saved image metadata.",
    "text.previewPrevious": "Previous",
    "text.previewCurrent": "Current",
    "text.previewDenoise": "Denoising preview",
    "text.previewGenerating": "Generating",
    "text.inputLoaderMode": "Loader mode: split diffusion model + VAE + CLIP",
    "text.highresSpdManualRequired": "Spectrum SPD / SPEED is not reused by Highres. Highres uses the general KSampler path.",
    "text.civitaiHashPreview": "Adds as {model}:AutoV3",
    "tip.fieldGeneric": "{label} setting. This value is saved with the node workflow.",
    "tip.additionalHashes": "Manual Civitai-compatible hashes. Supports Name:HASH, HASH:Weight, and Name:HASH:Weight.",
    "tip.hashBundles": "Reusable manual hash groups appended to native output metadata.",
    "tip.civitaiHashFetchers": "Queries the fixed Civitai API at queue time and appends model_name:AutoV3 to the native metadata.",
    "tip.civitaiUsername": "Civitai username used by Civitai Hash Fetcher.",
    "tip.civitaiModelName": "Civitai model name. This is also used as the Name in Name:Hash.",
    "tip.civitaiVersion": "Optional version keyword passed to Civitai Hash Fetcher.",
    "tip.mode": "Shows the selected sampler backend and active special sampling patches.",
    "tip.seed": "The seed selection sent to the backend. -1 requests a new random seed for each execution.",
    "tip.randomEach": "Set seed to -1 so each backend execution uses a new random seed.",
    "tip.newFixed": "Generate a concrete random seed now and keep it fixed.",
    "tip.useLast": "Reuse the last seed accepted by a completed backend execution.",
    "tip.steps": "Main sampler steps. The compact slider stays at 1 to 75; manual entry accepts 1 to 10000.",
    "tip.cfg": "Main classifier-free guidance scale. The compact slider stays at 1.0 to 10.0; manual entry accepts 0 to 100.",
    "tip.shift": "Model sampling shift. Always applied. Defaults: Anima 3.0, MOSS 5.0, Krea2 1.15.",
    "tip.denoise": "Main denoise strength for the first sampling pass.",
    "tip.sampler": "Main ComfyUI sampler name used by the first pass.",
    "tip.scheduler": "Main ComfyUI scheduler used by the first pass.",
    "tip.highresEnabled": "Run a second pass after upscaling the first-pass image.",
    "tip.highresDisabled": "Enable Highres to expose resize and second-pass controls.",
    "tip.highresFollow": "When enabled, Highres reuses the main CFG, sampler, and scheduler. Highres steps, denoise, Spectrum, and DCW remain stage-specific.",
    "tip.stageSamplerOverride": "Uses the stage CFG, sampler, scheduler, Spectrum, and DCW settings.",
    "tip.highresBackend": "Highres manual mode uses the general KSampler path to avoid second-pass model-patch conflicts.",
    "tip.highresScale": "Upscale ratio before the Highres second pass.",
    "tip.highresMaxEdge": "Maximum long edge after upscaling. Use 0 to disable this cap.",
    "tip.highresSteps": "Highres second-pass steps. This remains Highres-specific even when the main sampler is reused.",
    "tip.highresDenoise": "Highres second-pass denoise strength.",
    "tip.upscaleEnabled": "Runs one final upscale stage after Detailer and before Save.",
    "tip.upscaleDisabled": "Enable Upscale to run USDU, ResShift, or RTX Video Super Resolution before saving.",
    "tip.upscaleSettings": "Choose a final upscaler and adjust its settings.",
    "field.rtxVsrQuality": "VSR quality",
    "field.rtxVsrStrength": "Effect strength",
    "field.rtxVsrEncoding": "Image encoding",
    "text.rtxVsrRequirements": "Requires ComfyUI Nvidia VFX Nodes, an NVIDIA RTX GPU and PyTorch cu130 or later.",
    "warning.rtxVsrMissing": "RTX Video Super Resolution is unavailable. Install or enable {pack} in Manager and restart ComfyUI. {url}",
    "warning.rtxVsrLookup": "Could not check the RTX VSR node. Reopen Upscale Settings to retry.",
    "tip.rtxVsrScale": "Scale both dimensions by 1–4×. RTX VSR rounds the output dimensions to multiples of 8.",
    "tip.rtxVsrQuality": "Use HIGHBITRATE modes for clean or lossless sources. LOW prioritizes speed and ULTRA preserves more detail.",
    "tip.rtxVsrStrength": "Adjust the effect from 0 to 1. Scaling still applies at 0.",
    "tip.rtxVsrEncoding": "The SDK uses this RGB precision internally. 10-bit preserves more precision and keeps SDR content in SDR.",
    "tip.upscaleBackend": "Selects the final upscale backend. Only one backend is used for each run.",
    "tip.upscaleScale": "USDU upscale ratio used by Ultimate SD Upscale.",
    "tip.usduUpscaleModel": "Upscale model loaded through ComfyUI UpscaleModelLoader for USDU.",
    "tip.usduPrompt": "Full uses the current positive/negative conditioning. No-general rebuilds the USDU prompt from quality, artist, and trigger fields only; if Mod Guidance already applies quality tags, they are not duplicated in the USDU prompt.",
    "tip.usduMode": "USDU tile redraw order.",
    "tip.usduTile": "USDU manual tile, padding, and seam controls.",
    "tip.usduAutoTile": "When enabled, tile width/height are calculated from the expected upscaled size. Target is the preferred tile size, min and max clamp the automatic result, and values align to 64 pixels.",
    "tip.usduSeam": "USDU seam-fix controls.",
    "tip.postprocessEnabled": "Runs after Upscale and before Save. Use it for final size capping only.",
    "tip.postprocessDisabled": "Enable Postprocess to cap the final image size before saving.",
    "tip.postprocessSettings": "Open final size fit options for the Postprocess stage.",
    "tip.finalFit": "In Postprocess, downscale only when the final image exceeds the selected max long edge or megapixel limit.",
    "tip.resshiftScale": "ResShift super-resolution factor. The loader scale must match the selected student.",
    "tip.resshiftStudent": "Select a local ResShift student. Installed default uses the matching x2/x4 file in models/resshift. Also install autoencoder_vq_f4.pth there. AiO does not download models.",
    "label.resshiftInstalledDefault": "Installed default student",
    "tip.resshiftDtype": "ResShift loader precision.",
    "tip.resshiftTiling": "ResShift tiling controls for large images.",
    "tip.detailerEnabled": "Run SAM3 and Impact Detailer stages after generation.",
    "tip.detailerDisabled": "Enable Detailer to configure ordered processing blocks.",
    "tip.detailerBlock": "Each block can be enabled, reordered, and tuned independently.",
    "tip.detailerFollow": "When enabled, this detailer block uses the main CFG, sampler, and scheduler. Spectrum/DCW remain block-specific.",
    "tip.detailerSteps": "Impact Detailer sampling steps for this block.",
    "tip.detailerDenoise": "Impact Detailer denoise strength for this block.",
    "tip.detailerOrder": "Move this image-processing block earlier or later.",
    "tip.detailerName": "Display name for this detailer tab. It is saved with the workflow for UI organization.",
    "tip.addDetailerBlock": "Add a custom detailer block using the face detailer defaults.",
    "tip.samplerDetails": "Open sampler backend, Mod Guidance, and Spectrum options.",
    "tip.highresSettings": "Open all Highres scaling and optimization options.",
    "tip.detailerSettings": "Open all SAM3 and Impact Detailer options.",
    "tip.advancedOptions": "Open model patch, optimization, and prompt-data driven advanced options.",
    "tip.saveOptions": "Open image saver and metadata options.",
    "tip.previewOptions": "Open node preview, comparison, and image feed options.",
    "tip.previewIntermediate": "Save temp previews for first pass, Highres, and Detailer stages.",
    "tip.previewComparePrevious": "When intermediate previews are enabled, compare the selected preview with the previous item in this run.",
    "tip.previewImageFeed": "Show the current run's preview images as a compact feed at the bottom of the preview panel.",
    "tip.previewFeedCount": "Maximum number of preview images kept in this node's feed history.",
    "tip.size": "Size of the latest generated image for this node.",
  },
  ko: {
    "field.ddAmount": "묘사 강도",
    "field.ddMore": "적용 구간과 단계",
    "field.ddStart": "시작 비율 (0~1)",
    "field.ddEnd": "종료 비율 (0~1)",
    "field.ddPeak": "구간 내 최대 강도 위치",
    "field.ddCfg": "묘사 보정용 CFG",
    "tip.detailDaemon": "양수는 질감과 장식을 늘리고 음수는 형태를 단순화할 수 있습니다. Anima·MOSS는 0.10, Krea2 Turbo는 0.25부터 비교하세요.",
    "tip.ddCfg": "0이면 샘플러 CFG를 따릅니다. 별도 값을 입력하면 묘사 강도에만 사용합니다.",
    "warning.ddRange": "시작 비율을 종료 비율보다 낮게 설정하고 적용 단계를 하나 이상 선택하세요.",
    "title.sampler": "SAMPLER",
    "title.preview": "PREVIEW",
    "title.highres": "HIGHRES",
    "title.detailer": "DETAILER",
    "title.upscale": "UPSCALE",
    "title.postprocess": "후보정",
    "label.mode": "모드",
    "label.seed": "시드",
    "label.steps": "스텝",
    "label.cfg": "CFG",
    "label.shift": "시프트",
    "label.denoise": "디노이즈",
    "label.sampler": "샘플러",
    "label.modelFamily": "모델 계열",
    "text.modelUnsupported": "{model}: 모델과 설치된 제공 노드의 지원 범위에 따라 사용할 수 없는 항목을 잠급니다. 저장된 값은 보존합니다.",
    "text.modelTorchCompileUnsupported": "현재 설치된 제공 노드로는 {model} 블록 컴파일을 사용할 수 없습니다.",
    "text.modelSpectrumUnsupported": "{model}에서는 현재 Spectrum / SPD를 지원하지 않습니다. ComfyUI 기본 KSampler를 사용하세요.",
    "text.modelSpectrumMissing": "Spectrum Model Patch ({model})를 사용하려면 호환되는 ComfyUI-Spectrum-KSampler가 필요합니다.",
    "text.modelSpectrumIncompatible": "설치된 Spectrum Model Patch ({model})가 호환되지 않습니다. ComfyUI-Spectrum-KSampler를 호환 버전으로 업데이트하세요.",
    "text.modelSpectrumStageUnsupported": "{model}의 이 샘플링 단계에서는 Spectrum을 지원하지 않습니다.",
    "text.modelSpectrumDisableOnly": "여기서 저장된 Spectrum 사용을 해제할 수 있습니다. 다른 설정값은 유지됩니다.",
    "text.modelCorrectionsUnsupported": "{model}에서는 DiT 보정을 지원하지 않습니다.",
    "text.mossRequirements": "MOSS Image: Input 노드에서 CLIP 유형 moss_image, Qwen3.5-9B 텍스트 인코더, FLUX.2 VAE를 선택하세요. 고급 설정에서 MOSS SLG, 프롬프트와 최적화 기능을 설정할 수 있습니다. 컴파일 호환성은 체크포인트와 실행 환경에 따라 다릅니다. NegPip은 MOSS를 지원하는 ComfyUI-ppm이 필요합니다.",
    "text.kreaRequirements": "Krea2: Input 노드에서 CLIP 유형 krea2, Qwen3-VL-4B, qwen_image_vae.safetensors (Wan 2.1 VAE)를 선택하세요. 기본값은 Turbo의 시작 설정인 8 steps, CFG 1, Euler / Simple, shift 1.15입니다. RAW·커스텀 체크포인트는 해당 모델이 권장하는 steps·CFG·shift를 사용하세요. Spectrum은 실제 샘플링 스케줄을 따릅니다. Krea2에서는 NegPip을 지원하지 않습니다.",
    "text.modelMismatch": "저장된 설정은 {saved}용입니다. AiO Generator ({saved})를 사용하세요. 이 {model} 노드에서는 실행할 수 없으며 설정은 보존됩니다.",
    "label.scheduler": "스케줄러",
    "label.enabled": "활성화",
    "label.info": "추가 정보",
    "label.inputHelp": "입력 파일 안내",
    "label.optionalStages": "추가 단계",
    "label.activeStages": "추가 단계 · {count}개 사용 중",
    "label.followMainSampler": "메인 샘플러 따름",
    "label.scaleBy": "확대",
    "label.maxLongEdge": "최대 긴 변",
    "label.face": "얼굴",
    "label.eye": "눈",
    "profile.groupBuiltIn": "기본 프로필",
    "profile.groupUser": "사용자 프로필",
    "profile.normal": "일반",
    "profile.turbo": "터보",
    "profile.optimized": "최적화",
    "profile.custom": "커스텀",
    "profile.selectTip": "생성 프로필을 선택합니다. 프로필 적용 시 노드의 전체 생성 설정이 교체됩니다.",
    "dialog.profile.title": "생성 프로필",
    "dialog.profile.subtitle": "기본 프로필을 선택하거나 전체 설정을 저장한 사용자 프로필을 관리합니다.",
    "profile.savePrompt": "현재 AiO 설정을 사용자 프로필로 저장합니다:",
    "profile.renamePrompt": "선택한 사용자 프로필의 새 이름을 입력합니다:",
    "profile.overwriteConfirm": "{name} 사용자 프로필이 이미 있습니다. 덮어쓸까요?",
    "profile.deleteConfirm": "{name} 사용자 프로필을 삭제할까요?",
    "profile.nameRequired": "프로필 이름을 입력하세요.",
    "profile.requestFailed": "프로필 작업 실패: {message}",
    "dialog.input.title": "Easy Use Anima Input 설정",
    "dialog.input.subtitle": "고급 리소스 옵션은 워크플로우 내부 설정으로 저장됩니다.",
    "dialog.sampler.title": "샘플러 상세 설정",
    "dialog.sampler.subtitle": "모델에 맞는 샘플러를 고르세요. 사용할 수 없는 모드에는 필요한 노드 팩이 표시됩니다.",
    "dialog.highres.title": "Highres 설정",
    "dialog.highres.subtitle": "이미지 확대와 Highres 재샘플링 설정이 노드에 저장됩니다.",
    "dialog.detailer.title": "디테일러 설정",
    "dialog.detailer.subtitle": "SAM3 감지와 Impact Detailer 설정이 노드에 저장됩니다.",
    "dialog.upscale.title": "업스케일 설정",
    "dialog.upscale.subtitle": "Detailer 이후 최종 업스케일에 사용할 USDU, ResShift, RTX Video Super Resolution 중 하나를 선택합니다.",
    "dialog.postprocess.title": "후보정 설정",
    "dialog.postprocess.subtitle": "최종 해상도 맞춤은 Detailer와 Upscale 이후, Save 전에 실행됩니다. 긴 변 또는 메가픽셀 기준으로 제한합니다.",
    "dialog.preview.title": "프리뷰 옵션",
    "dialog.save.title": "저장 옵션",
    "dialog.save.subtitle": "EasyUse 네이티브 출력은 PNG, JPEG, WebP에 A1111 메타데이터와 ComfyUI 워크플로우를 저장합니다.",
    "dialog.advanced.title": "고급 옵션",
    "dialog.advanced.subtitle": "프롬프트 해석, 디테일, 가속 옵션을 조절합니다. 필요한 항목만 펼쳐 보세요.",
    "section.loaderOptions": "로드 옵션",
    "section.baseParameters": "기본 파라미터",
    "section.samplerBackend": "샘플러 백엔드",
    "section.modGuidance": "Mod Guidance",
    "section.spectrumPatchAdvancedSampler": "Spectrum Patch / 고급 샘플러",
    "section.spectrumAdvancedCorrections": "Spectrum 고급 보정",
    "section.spectrumDcwCorrections": "Spectrum DCW / 보정",
    "section.spdSpeed": "Spectrum + SPD / SPEED",
    "section.imageScale": "이미지 확대",
    "section.highresSampler": "Highres 샘플러",
    "section.highresOptimization": "Highres 최적화",
    "section.usduUpscale": "USDU 업스케일",
    "section.usduSampler": "USDU 샘플러",
    "section.usduOptimization": "USDU Spectrum/DCW",
    "section.resshiftUpscale": "ResShift 업스케일",
    "section.finalFit": "최종 해상도 맞춤",
    "section.detailer": "디테일러",
    "section.detailerBlocks": "디테일러 블럭",
    "section.sam3Detect": "SAM3 감지",
    "section.maskToSegs": "MaskToSEGS",
    "section.impactDetailer": "Impact Detailer",
    "section.nodePreview": "노드 프리뷰",
    "section.saveBackend": "저장 백엔드",
    "section.imageSaverFiles": "네이티브 이미지 파일",
    "section.imageSaverMetadata": "네이티브 이미지 메타데이터",
    "section.modelPatchOptimization": "모델 패치 / 최적화",
    "section.animaDave": "Anima DAVE",
    "section.safePag": "Anima Safe PAG",
    "section.kjNodesOptimization": "KJNodes 최적화",
    "section.optimization": "최적화",
    "section.sageAttention": "SageAttention (KJNodes)",
    "section.torchCompile": "블록 컴파일",
    "section.torchCompileParameters": "Torch Compile 파라미터",
    "section.artistMix": "작가 태그 혼합",
    "section.conditioning": "컨디셔닝",
    "field.unetWeightDtype": "UNET weight dtype",
    "field.clipDevice": "CLIP 장치",
    "field.seedMode": "시드 제어",
    "field.auraFlowShift": "AuraFlow 시프트",
    "field.profile": "프로필",
    "field.adapter": "어댑터",
    "field.modW": "Mod W",
    "field.startLayer": "시작 레이어",
    "field.endLayer": "끝 레이어",
    "field.taper": "테이퍼",
    "field.taperScale": "테이퍼 배율",
    "field.finalW": "Final W",
    "field.useSpectrumPatch": "Spectrum 패치 사용",
    "field.spectrumPatch": "Spectrum 패치",
    "field.windowSize": "윈도우 크기",
    "field.flexWindow": "Flex 윈도우",
    "field.warmupSteps": "웜업 스텝",
    "field.warmup": "웜업",
    "field.tailActual": "Tail 실제 스텝",
    "field.blendW": "Blend W",
    "field.chebyDegree": "Cheby 차수",
    "field.cheby": "Cheby",
    "field.ridgeLambda": "Ridge lambda",
    "field.compatPolicy": "호환 정책",
    "field.compat": "호환",
    "field.useCorrections": "보정 사용",
    "field.dcwMode": "DCW 모드",
    "field.dcwLambda": "DCW lambda",
    "field.dcwBand": "DCW 밴드",
    "field.smcCfg": "SMC-CFG",
    "field.smcAlpha": "SMC alpha",
    "field.smcLambda": "SMC lambda",
    "field.cfgppLambda": "CFG++ lambda",
    "field.sigma": "Sigma",
    "field.enableHighres": "Highres 활성화",
    "field.enableUpscale": "업스케일 활성화",
    "field.enablePostprocess": "후보정 활성화",
    "field.scaleBy": "확대 배율",
    "field.upscaleBackend": "업스케일 백엔드",
    "field.upscaleModel": "업스케일 모델",
    "field.autoTileSize": "타일 크기 자동지정",
    "field.autoTileTarget": "자동 타일 목표",
    "field.autoTileMin": "자동 타일 최소",
    "field.autoTileMax": "자동 타일 최대",
    "field.usduPrompt": "USDU 프롬프트",
    "field.fitFinalSize": "최종 해상도 맞춤",
    "field.fitMode": "맞춤 기준",
    "field.maxMegapixels": "최대 메가픽셀",
    "field.fitMethod": "맞춤 방식",
    "field.tileWidth": "타일 너비",
    "field.tileHeight": "타일 높이",
    "field.maskBlur": "마스크 블러",
    "field.tilePadding": "타일 패딩",
    "field.seamFix": "Seam fix",
    "field.seamDenoise": "Seam 디노이즈",
    "field.seamWidth": "Seam 너비",
    "field.seamMaskBlur": "Seam 마스크 블러",
    "field.seamPadding": "Seam 패딩",
    "field.forceUniformTiles": "균일 타일 강제",
    "field.tiledDecode": "타일 디코드",
    "field.tileBatch": "타일 배치",
    "field.student": "Student",
    "field.dtype": "Dtype",
    "field.chop": "Chop",
    "field.overlap": "Overlap",
    "field.method": "방식",
    "field.multiple": "배수 정렬",
    "field.maxLongEdge": "최대 긴 변",
    "field.blockName": "블럭 이름",
    "field.prompt": "프롬프트",
    "field.count": "개수",
    "field.threshold": "임계값",
    "field.wildcard": "와일드카드",
    "field.guideSizeBasis": "가이드 크기 기준",
    "field.inpaintModel": "인페인트 모델",
    "field.tiledEncode": "타일 인코드",
    "field.refine": "정제",
    "field.individual": "개별 마스크",
    "field.combined": "통합 마스크",
    "field.cropFactor": "Crop factor",
    "field.bboxFill": "BBox 채우기",
    "field.dropSize": "Drop size",
    "field.contourFill": "Contour 채우기",
    "field.guideSize": "Guide size",
    "field.maxSize": "최대 크기",
    "field.feather": "Feather",
    "field.noiseMask": "노이즈 마스크",
    "field.forceInpaint": "인페인트 강제",
    "field.maskFeather": "마스크 Feather",
    "field.cycle": "반복",
    "field.alignment": "정렬",
    "field.enableDetailer": "디테일러 활성화",
    "field.sam3Checkpoint": "SAM3 체크포인트",
    "field.intermediateImages": "중간 이미지",
    "field.comparePrevious": "이전 이미지와 비교",
    "field.imageFeed": "이미지 피드",
    "field.feedCount": "피드 개수",
    "field.saveImage": "이미지 저장",
    "field.backend": "백엔드",
    "field.filename": "파일명",
    "field.path": "경로",
    "field.extension": "확장자",
    "field.quality": "JPEG/WebP 품질",
    "field.losslessWebp": "무손실 WebP",
    "field.optimizePng": "PNG 최적화",
    "field.counter": "카운터",
    "field.timeFormat": "시간 형식",
    "field.clipSkip": "Clip skip",
    "field.embedWorkflow": "워크플로우 임베드",
    "field.workflowJson": "워크플로우 JSON",
    "field.savePromptMetadata": "프롬프트 메타데이터 저장",
    "field.additionalHashes": "추가 해시",
    "field.manualHashBundles": "수동 해시 묶음",
    "field.civitaiHashFetchers": "Civitai Hash Fetcher",
    "field.civitaiData": "Civitai 데이터",
    "field.easyRemix": "Easy remix",
    "field.customMetadata": "사용자 메타데이터",
    "field.useDave": "DAVE 사용",
    "field.negpip": "NegPip",
    "field.mossWeight": "MOSS 문구 가중치",
    "field.mossStrength": "가중치 강도",
    "tip.mossLayer": "Qwen3.5 9B의 긍정 프롬프트에만 적용합니다. L32는 기본 MOSS와 거의 같고, α는 정규화 전에 마지막 블록의 변화량을 조절합니다.",
    "tip.mossWeight": "(빨간 코트:1.3), (안개:0.5), [비|눈:-1]처럼 작성합니다. 혼합할 문장마다 인코딩합니다.",
    "tip.mossStrength": "0~4 범위입니다. 0이면 문구 가중치가 중립이 되며 대괄호 혼합 편향은 유지됩니다.",
    "info.mossConflict": "NegPip과 MOSS 문구 가중치는 같은 문법을 처리합니다. 둘 중 하나를 선택하세요.",
    "lock.negpip": "MOSS 문구 가중치를 쓰려면 NegPip을 끄세요.",
    "lock.encoding": "NegPip을 쓰려면 MOSS 문구 가중치를 끄세요. L32는 켜 둬도 됩니다.",
    "lock.artist": "현재 Artist Mix는 토큰을 합칩니다. 문구 가중치를 쓰려면 off, prompt, exact, composite_exact, late_exact 중 하나를 선택하세요.",
    "lock.weight": "여러 조건을 합치면 문구 가중치의 위치가 어긋납니다. exact, composite_exact, late_exact는 문장별로 유지합니다.",
    "lock.strength": "MOSS 문구 가중치를 켜면 강도를 조절할 수 있습니다.",
    "lock.inherit": "메인 샘플러 따르기를 끄면 이 값을 직접 설정할 수 있습니다.",
    "lock.manualTile": "자동 타일 크기를 끄면 너비와 높이를 직접 설정할 수 있습니다.",
    "lock.autoTile": "자동 타일 크기를 켜면 목표 크기와 범위를 조절할 수 있습니다.",
    "lock.mossRouting": "MOSS 확장과 Layout은 완성된 한 문장을 사용합니다. Artist Mix를 off 또는 prompt로 설정하세요.",
    "lock.studio": "MOSS Studio가 연결되어 있습니다. PE와 박스는 Studio에서 설정하세요.",
    "lock.studioTurbo": "Turbo가 Layout JSON 뒤에 네거티브 문장을 붙입니다. NegPip을 켜기나 끄기로 바꾸거나 네거티브를 비우세요.",
    "tip.snapPagOverlap": "SnapRef와 겹치는 단계에서만 Safe PAG를 건너뜁니다. 다른 단계에는 그대로 적용됩니다.",
    "tip.staticHighres": "Dynamic이 false일 때 Highres로 해상도가 바뀌면 다시 컴파일해 첫 실행이 느려질 수 있습니다.",
    "tip.slgCfgOne": "CFG가 1인 단계에서는 보통 네거티브 분기를 생략해 Uncond SLG 효과가 나타나지 않을 수 있습니다.",
    "lock.model": "현재 {model} 모델과 제공 노드 조합에서는 이 기능을 지원하지 않습니다.",
    "lock.offOnly": "저장된 설정은 끄기만 가능합니다.",
    "lock.optional": "상위 기능을 먼저 켜야 사용할 수 있습니다.",
    "image.oneControl": "MOSS 선화와 영역 맵 중 하나만 연결하세요.",
    "image.separate": "MOSS SnapRef와 선화·영역 맵은 따로 실행하세요. 한쪽 연결을 해제하세요.",
    "image.needBase": "Input에서 MOSS-Image Base를 선택하고 SnapRef를 MOSS AiO에 연결하세요.",
    "image.needSft": "선화는 Input에서 MOSS-Image SFT를 선택하세요.",
    "image.needAnima": "이 훅은 Anima AiO에 연결하세요.",
    "image.noFirstPass": "외부 이미지 인페인트는 첫 생성을 건너뜁니다. 첫 생성 전용 훅을 빼거나 인페인트의 model_patch를 사용하세요.",
    "image.lineConflict": "선화는 이미지 토큰을 사용합니다. L32, 문구 가중치, NegPip을 끄고 Artist Mix는 off 또는 prompt로 설정하세요.",
    "image.kreaConflict": "Krea2 참조 이미지를 쓰려면 Artist Mix를 off 또는 prompt로 설정하세요.",
    "image.advanced": "심화",
    "image.review": "AiO 연결 확인",
    "field.daveStages": "DAVE 적용 단계",
    "field.daveFirstPass": "1차 생성",
    "field.daveHighres": "Highres",
    "field.daveDetailer": "Detailer",
    "field.daveUpscale": "Upscale (USDU)",
    "option.daveScopeFirstPassOnly": "1차 생성만",
    "option.daveScopeAllSamplingStages": "모든 샘플링 단계",
    "option.daveScopeCustom": "사용자 지정",
    "field.safePagStages": "Safe PAG 적용 단계",
    "option.safePagScopeFirstPassOnly": "1차 생성만",
    "option.safePagScopeAllSamplingStages": "모든 샘플링 단계",
    "option.safePagScopeCustom": "사용자 지정",
    "option.sageScopeFirstPassOnly": "1차 생성만",
    "option.sageScopeAllSamplingStages": "모든 샘플링 단계",
    "option.sageScopeCustom": "사용자 지정",
    "option.negpipOff": "끄기",
    "option.negpipOn": "켜기 (표준)",
    "option.negpipTurbo": "Turbo (CFG 1 + negative prompt × -1)",
    "info.negpipTurboCfg": "Turbo는 저장된 CFG 값을 유지하지만 1차 생성, Highres, Detailer, USDU 실행에는 effective CFG 1을 사용합니다.",
    "section.customDaveStages": "DAVE 단계 사용자 지정",
    "section.customSafePagStages": "Safe PAG 단계 사용자 지정",
    "field.mask": "마스크",
    "field.daveStrength": "DAVE 강도",
    "field.daveTau": "DAVE tau",
    "field.useSafePag": "Safe PAG 사용",
    "field.pagScale": "Safe PAG scale",
    "field.blockIndices": "Safe PAG 블럭",
    "field.perturbationStrength": "PAG perturbation",
    "field.headIndices": "PAG 헤드",
    "field.startPercent": "PAG 시작 percent",
    "field.endPercent": "PAG 끝 percent",
    "field.rescale": "PAG rescale",
    "field.rescaleMode": "PAG rescale 모드",
    "field.kjFp16Accum": "KJNodes FP16 accumulation",
    "field.allowCompile": "컴파일 허용",
    "field.useTorchCompile": "Torch compile 사용",
    "field.fullgraph": "Fullgraph",
    "field.dynamic": "Dynamic",
    "field.transformerBlocksOnly": "Transformer block만",
    "field.dynamoCacheLimit": "Dynamo cache limit",
    "field.debugKeys": "Debug keys",
    "field.disableDynamicVram": "Dynamic VRAM 비활성화",
    "field.start": "시작",
    "field.strength": "강도",
    "button.randomEach": "매번 랜덤",
    "button.newFixed": "새 랜덤 고정",
    "button.useLast": "마지막 실행: {seed}",
    "button.useLastNone": "마지막 실행: -",
    "button.saveOn": "저장 옵션: ON",
    "button.saveOff": "저장 옵션: OFF",
    "button.addDetailerBlock": "+ 디테일러 블럭 추가",
    "button.addHashBundle": "+ Hash Fetcher 묶음 추가",
    "button.addCivitaiFetcher": "+ Civitai Hash Fetcher 추가",
    "button.remove": "삭제",
    "button.profileApply": "적용",
    "button.profileSave": "저장",
    "button.profileRename": "이름 변경",
    "button.profileDelete": "삭제",
    "text.previewTitle": "생성 이미지 미리보기",
    "text.previewSubtitle": "이 노드 출력 전용 미리보기 영역입니다.",
    "text.previewOptionsSubtitle": "프리뷰 설정은 이 노드 UI에만 적용됩니다. 저장 이미지 메타데이터는 바꾸지 않습니다.",
    "text.previewPrevious": "이전",
    "text.previewCurrent": "현재",
    "text.previewDenoise": "노이즈 제거 미리보기",
    "text.previewGenerating": "생성 중",
    "text.inputLoaderMode": "로드 방식: 디퓨전 모델 + VAE + CLIP 분리 로드",
    "text.highresSpdManualRequired": "Spectrum SPD / SPEED는 Highres에서 재사용하지 않습니다. Highres는 일반 KSampler 경로를 사용합니다.",
    "text.civitaiHashPreview": "{model}:AutoV3 형식으로 추가됩니다.",
    "tip.fieldGeneric": "{label} 설정입니다. 이 값은 노드 워크플로우에 저장됩니다.",
    "tip.additionalHashes": "Civitai 호환 수동 해시입니다. Name:HASH, HASH:Weight, Name:HASH:Weight를 지원합니다.",
    "tip.hashBundles": "네이티브 출력 메타데이터에 추가할 재사용 가능한 수동 해시 묶음입니다.",
    "tip.civitaiHashFetchers": "큐 실행 시 고정된 Civitai API를 조회하고 model_name:AutoV3를 네이티브 메타데이터에 추가합니다.",
    "tip.civitaiUsername": "Civitai Hash Fetcher에 전달할 Civitai 유저네임입니다.",
    "tip.civitaiModelName": "Civitai 모델명입니다. Name:Hash의 Name으로도 사용됩니다.",
    "tip.civitaiVersion": "Civitai Hash Fetcher에 전달할 선택 버전 키워드입니다.",
    "tip.mode": "선택된 샘플러 백엔드와 적용 중인 특수 샘플링 패치를 표시합니다.",
    "tip.seed": "백엔드에 전달되는 시드 선택값입니다. -1은 실행할 때마다 새 랜덤 시드를 요청합니다.",
    "tip.randomEach": "시드를 -1로 설정해 실행할 때마다 새 랜덤 시드를 사용합니다.",
    "tip.newFixed": "지금 랜덤 시드를 하나 생성하고 고정값으로 사용합니다.",
    "tip.useLast": "이 노드에서 마지막으로 완료된 백엔드 실행의 실제 시드를 다시 사용합니다.",
    "tip.steps": "1차 샘플러 스텝입니다. 슬라이더는 1~75를 유지하며 수동 입력은 1~10000을 허용합니다.",
    "tip.cfg": "1차 CFG 값입니다. 슬라이더는 1.0~10.0을 유지하며 수동 입력은 0~100을 허용합니다.",
    "tip.shift": "모델 샘플링 시프트입니다. 항상 적용됩니다. 기본값: Anima 3.0, MOSS 5.0, Krea2 1.15.",
    "tip.denoise": "1차 샘플링 디노이즈 강도입니다.",
    "tip.sampler": "1차 패스에 사용할 ComfyUI 샘플러 이름입니다.",
    "tip.scheduler": "1차 패스에 사용할 ComfyUI 스케줄러입니다.",
    "tip.highresEnabled": "1차 이미지 확대 후 2차 샘플링을 실행합니다.",
    "tip.highresDisabled": "Highres를 켜면 확대와 2차 샘플링 기본 설정이 표시됩니다.",
    "tip.highresFollow": "켜져 있으면 Highres가 메인 CFG, 샘플러, 스케줄러를 따릅니다. Highres 스텝, 디노이즈, Spectrum, DCW는 stage별로 적용됩니다.",
    "tip.stageSamplerOverride": "이 stage의 CFG, 샘플러, 스케줄러와 Spectrum/DCW를 사용합니다.",
    "tip.highresBackend": "Highres 수동 모드는 2차 모델패치 충돌을 피하기 위해 일반 KSampler 경로를 사용합니다.",
    "tip.highresScale": "Highres 2차 패스 전에 적용할 확대 배율입니다.",
    "tip.highresMaxEdge": "확대 후 긴 변 제한입니다. 0이면 제한하지 않습니다.",
    "tip.highresSteps": "Highres 2차 패스 스텝입니다. 메인 샘플러를 재사용해도 이 값은 Highres 전용으로 적용됩니다.",
    "tip.highresDenoise": "Highres 2차 패스 디노이즈 강도입니다.",
    "tip.upscaleEnabled": "Detailer 이후 Save 전에 최종 업스케일 단계를 한 번 실행합니다.",
    "tip.upscaleDisabled": "업스케일을 켜면 저장 전에 USDU, ResShift, RTX Video Super Resolution 중 하나를 실행합니다.",
    "tip.upscaleSettings": "최종 업스케일 방식과 세부 설정을 선택합니다.",
    "field.rtxVsrQuality": "VSR 품질",
    "field.rtxVsrStrength": "효과 강도",
    "field.rtxVsrEncoding": "이미지 인코딩",
    "text.rtxVsrRequirements": "ComfyUI Nvidia VFX Nodes, NVIDIA RTX GPU, PyTorch cu130 이상이 필요합니다.",
    "warning.rtxVsrMissing": "RTX Video Super Resolution 노드를 찾을 수 없습니다. Manager에서 {pack}를 설치하거나 활성화한 뒤 ComfyUI를 다시 시작하세요. {url}",
    "warning.rtxVsrLookup": "RTX VSR 노드를 조회하지 못했습니다. 업스케일 설정을 다시 열어 재시도하세요.",
    "tip.rtxVsrScale": "너비와 높이를 1~4배로 확대합니다. RTX VSR은 출력 크기를 8의 배수로 반올림합니다.",
    "tip.rtxVsrQuality": "깨끗한 원본이나 무손실 이미지에는 HIGHBITRATE 계열을 권장합니다. LOW는 속도, ULTRA는 세부 묘사 보존에 유리합니다.",
    "tip.rtxVsrStrength": "효과 강도를 0~1로 조절합니다. 0에서도 확대 배율은 적용됩니다.",
    "tip.rtxVsrEncoding": "SDK가 내부에서 사용할 RGB 정밀도입니다. 10비트는 더 많은 계조를 보존하며 SDR 입력은 그대로 SDR로 유지됩니다.",
    "tip.upscaleBackend": "최종 업스케일 백엔드입니다. 한 번 실행할 때 하나만 사용합니다.",
    "tip.upscaleScale": "Ultimate SD Upscale에 전달할 USDU 확대 배율입니다.",
    "tip.usduUpscaleModel": "USDU에서 ComfyUI UpscaleModelLoader로 로드할 업스케일 모델입니다.",
    "tip.usduPrompt": "full은 현재 positive/negative conditioning을 그대로 사용합니다. no_general은 USDU 프롬프트를 quality, artist, trigger 필드만으로 다시 만들며, Mod Guidance가 quality 태그를 이미 적용 중이면 USDU 프롬프트에 중복으로 넣지 않습니다.",
    "tip.usduMode": "USDU 타일 redraw 순서입니다.",
    "tip.usduTile": "USDU 수동 타일, padding, seam 설정입니다.",
    "tip.usduAutoTile": "활성화하면 최종 업스케일 예상 크기에서 타일 너비/높이를 계산합니다. 목표값은 선호 타일 크기, 최소/최대는 자동 결과의 하한/상한이며 64px 단위로 정렬합니다.",
    "tip.usduSeam": "USDU seam-fix 설정입니다.",
    "tip.postprocessEnabled": "Upscale 이후 Save 전에 실행됩니다. 최종 크기 제한만 담당합니다.",
    "tip.postprocessDisabled": "후보정을 켜면 저장 전 최종 이미지 크기를 제한합니다.",
    "tip.postprocessSettings": "후보정 단계의 최종 해상도 맞춤 옵션을 엽니다.",
    "tip.finalFit": "후보정 단계에서 최종 이미지가 선택한 최대 긴 변 또는 메가픽셀 수를 넘을 때만 다운스케일합니다.",
    "tip.resshiftScale": "ResShift 초해상도 배율입니다. Loader scale은 선택한 student와 일치해야 합니다.",
    "tip.resshiftStudent": "로컬 ResShift student를 선택합니다. 설치된 기본 모델은 models/resshift의 x2/x4 대응 파일을 사용합니다. 같은 폴더에 autoencoder_vq_f4.pth도 필요합니다. AiO는 모델을 다운로드하지 않습니다.",
    "label.resshiftInstalledDefault": "설치된 기본 student",
    "tip.resshiftDtype": "ResShift loader precision입니다.",
    "tip.resshiftTiling": "큰 이미지용 ResShift 타일링 설정입니다.",
    "tip.detailerEnabled": "생성 후 SAM3와 Impact Detailer 단계를 실행합니다.",
    "tip.detailerDisabled": "디테일러를 켜면 순서 조정 가능한 처리 블럭이 표시됩니다.",
    "tip.detailerBlock": "각 블럭은 개별 활성화, 순서 변경, 기본 설정 조정이 가능합니다.",
    "tip.detailerFollow": "켜져 있으면 이 디테일러 블럭이 메인 CFG, 샘플러, 스케줄러를 따릅니다. Spectrum/DCW는 블럭별 설정을 사용합니다.",
    "tip.detailerSteps": "이 블럭의 Impact Detailer 샘플링 스텝입니다.",
    "tip.detailerDenoise": "이 블럭의 Impact Detailer 디노이즈 강도입니다.",
    "tip.detailerOrder": "이 이미지 처리 블럭의 실행 순서를 앞뒤로 이동합니다.",
    "tip.detailerName": "이 디테일러 탭의 표시 이름입니다. UI 정리를 위해 워크플로우에 저장됩니다.",
    "tip.addDetailerBlock": "얼굴 디테일러 기본값으로 커스텀 디테일러 블럭을 추가합니다.",
    "tip.samplerDetails": "샘플러 백엔드, Mod Guidance, Spectrum 옵션을 엽니다.",
    "tip.highresSettings": "Highres 확대와 최적화 전체 옵션을 엽니다.",
    "tip.detailerSettings": "SAM3와 Impact Detailer 전체 옵션을 엽니다.",
    "tip.advancedOptions": "모델 패치, 최적화, Prompt Data 기반 고급 옵션을 엽니다.",
    "tip.saveOptions": "이미지 저장과 메타데이터 옵션을 엽니다.",
    "tip.previewOptions": "노드 프리뷰, 비교, 이미지 피드 옵션을 엽니다.",
    "tip.previewIntermediate": "1차, Highres, Detailer 단계의 temp 미리보기를 저장합니다.",
    "tip.previewComparePrevious": "중간 이미지 미리보기가 켜져 있을 때 선택한 프리뷰와 현재 실행의 직전 항목을 비교합니다.",
    "tip.previewImageFeed": "현재 실행의 프리뷰 이미지들을 프리뷰 패널 하단에 작은 피드로 표시합니다.",
    "tip.previewFeedCount": "이 노드의 프리뷰 피드에 유지할 최대 이미지 개수입니다.",
    "tip.size": "이 노드가 마지막으로 생성한 이미지 크기입니다.",
  },
  ja: {
    "field.ddAmount": "描き込みの強さ",
    "field.ddMore": "適用区間と対象",
    "field.ddStart": "開始比率 (0～1)",
    "field.ddEnd": "終了比率 (0～1)",
    "field.ddPeak": "区間内のピーク位置",
    "field.ddCfg": "描き込み用 CFG",
    "tip.detailDaemon": "正の値で質感や装飾が増え、負の値で形が単純になることがあります。Anima・MOSS は 0.10、Krea2 Turbo は 0.25 が目安です。",
    "tip.ddCfg": "0 でサンプラーの CFG を使用します。指定した値は描き込みだけに影響します。",
    "warning.ddRange": "開始を終了より前に設定し、適用対象を選んでください。",
    "title.sampler": "SAMPLER",
    "title.preview": "PREVIEW",
    "title.highres": "HIGHRES",
    "title.detailer": "DETAILER",
    "label.mode": "モード",
    "section.conditioning": "コンディショニング",
    "field.negpip": "NegPip",
    "field.mossWeight": "MOSS フレーズの重み",
    "field.mossStrength": "重みの強度",
    "tip.mossLayer": "Qwen3.5 9B のポジティブ側のみ。L32 は標準の MOSS に近く、α は正規化前に最終ブロックの変化量を調整します。",
    "tip.mossWeight": "(赤いコート:1.3)、(霧:0.5)、[雨|雪:-1] のように記述します。混合する文ごとにエンコードします。",
    "tip.mossStrength": "0～4。0 でも角括弧の混合バイアスは適用されます。",
    "info.mossConflict": "NegPip と MOSS のフレーズ重みは同じ記法を使います。片方のみ選択してください。",
    "lock.negpip": "MOSS のフレーズ重みを使うには NegPip をオフにしてください。",
    "lock.encoding": "NegPip を使うには MOSS の重みをオフにしてください。L32 は併用できます。",
    "lock.artist": "フレーズ重みには off、prompt、exact、composite_exact、late_exact を使用してください。",
    "lock.weight": "埋め込みの混合で重みの位置がずれます。exact、composite_exact、late_exact は個別に保持します。",
    "lock.strength": "MOSS の重みをオンにすると強度を調整できます。",
    "lock.inherit": "メインサンプラーの継承をオフにすると変更できます。",
    "lock.manualTile": "自動タイルサイズをオフにすると幅と高さを指定できます。",
    "lock.autoTile": "自動タイルサイズをオンにすると範囲を調整できます。",
    "lock.mossRouting": "拡張と Layout はプロンプト全体を使います。Artist Mix は off または prompt にしてください。",
    "lock.studio": "MOSS Studio で PE と枠を設定してください。",
    "lock.studioTurbo": "Turbo は JSON の末尾にネガティブ文を追加します。オンかオフを選ぶか、ネガティブ文を空にしてください。",
    "tip.snapPagOverlap": "SnapRef と重なる段階だけ Safe PAG がスキップされます。",
    "tip.staticHighres": "Dynamic が false の場合、Highres の解像度変更で再コンパイルが発生し、初回処理が遅くなることがあります。",
    "tip.slgCfgOne": "CFG 1 では通常ネガティブ側が省略され、Uncond SLG が効かない場合があります。",
    "lock.model": "現在の {model} とプロバイダーの組み合わせでは使用できません。",
    "lock.offOnly": "保存した設定はオフにのみ変更できます。",
    "lock.optional": "上位の設定を有効にしてください。",
    "image.oneControl": "MOSS の線画か領域マップの片方を外してください。",
    "image.separate": "MOSS SnapRef と線画・領域マップは別々に実行してください。",
    "image.needBase": "Input で MOSS-Image Base を選び、MOSS AiO に接続してください。",
    "image.needSft": "線画には MOSS-Image SFT を選択してください。",
    "image.needAnima": "このフックは Anima AiO に接続してください。",
    "image.noFirstPass": "外部画像では初回生成が省略されます。フックを外すか Inpaint の model_patch を使ってください。",
    "image.lineConflict": "線画では L32、重み、NegPip をオフにし、Artist Mix を off または prompt にしてください。",
    "image.kreaConflict": "Krea2 の参照画像には Artist Mix の off または prompt を使ってください。",
    "image.advanced": "詳細",
    "image.review": "AiO の接続を確認",
    "label.seed": "シード",
    "label.steps": "ステップ",
    "label.cfg": "CFG",
    "label.shift": "シフト",
    "label.denoise": "デノイズ",
    "label.sampler": "サンプラー",
    "label.modelFamily": "モデル系統",
    "text.modelUnsupported": "{model}: モデルとインストール済みノードの対応範囲に応じて利用できない項目を無効にします。保存値は保持されます。",
    "text.modelTorchCompileUnsupported": "現在のインストール済みノードでは {model} のブロックコンパイルを利用できません。",
    "text.modelSpectrumUnsupported": "{model} は現在 Spectrum / SPD に未対応です。ComfyUI 標準 KSampler を使用してください。",
    "text.modelSpectrumMissing": "Spectrum Model Patch ({model}) には互換性のある ComfyUI-Spectrum-KSampler が必要です。",
    "text.modelSpectrumIncompatible": "インストール済みの Spectrum Model Patch ({model}) に互換性がありません。ComfyUI-Spectrum-KSampler を互換バージョンに更新してください。",
    "text.modelSpectrumStageUnsupported": "{model} のこのサンプリングステージでは Spectrum は未対応です。",
    "text.modelSpectrumDisableOnly": "ここで保存済みの Spectrum をオフにできます。他の設定は保持されます。",
    "text.modelCorrectionsUnsupported": "{model} は DiT corrections に未対応です。",
    "text.mossRequirements": "MOSS Image: Input で CLIP type moss_image、Qwen3.5-9B text encoder、FLUX.2 VAE を選択してください。詳細設定で MOSS SLG、プロンプト、最適化を設定できます。コンパイルの互換性はチェックポイントと実行環境に依存します。NegPip は MOSS 対応の ComfyUI-ppm が必要です。",
    "text.kreaRequirements": "Krea2: Input で CLIP type krea2、Qwen3-VL-4B、qwen_image_vae.safetensors (Wan 2.1 VAE) を選択。初期値は Turbo の開始設定: 8 steps、CFG 1、Euler / Simple、shift 1.15。RAW・カスタムチェックポイントには各モデル推奨の steps・CFG・shift を使用してください。Spectrum は実際のサンプリングスケジュールに従います。Krea2 は NegPip 未対応です。",
    "text.modelMismatch": "設定は {saved} 用です。AiO Generator ({saved}) を使ってください。{model} ノードでは実行できません。設定は保持されます。",
    "label.scheduler": "スケジューラー",
    "label.enabled": "有効",
    "label.info": "詳細情報",
    "label.inputHelp": "入力ファイルの案内",
    "label.optionalStages": "追加ステージ",
    "label.activeStages": "追加ステージ · {count} 件有効",
    "field.daveStages": "DAVE 適用 stage",
    "field.daveFirstPass": "First pass",
    "field.daveHighres": "Highres",
    "field.daveDetailer": "Detailer",
    "field.daveUpscale": "Upscale (USDU)",
    "option.daveScopeFirstPassOnly": "First pass のみ",
    "option.daveScopeAllSamplingStages": "すべての sampling stage",
    "option.daveScopeCustom": "カスタム",
    "field.safePagStages": "Safe PAG 適用 stage",
    "option.safePagScopeFirstPassOnly": "First pass のみ",
    "option.safePagScopeAllSamplingStages": "すべての sampling stage",
    "option.safePagScopeCustom": "カスタム",
    "option.sageScopeFirstPassOnly": "First pass のみ",
    "option.sageScopeAllSamplingStages": "すべての sampling stage",
    "option.sageScopeCustom": "カスタム",
    "option.negpipOff": "オフ",
    "option.negpipOn": "オン (標準)",
    "option.negpipTurbo": "Turbo (CFG 1 + negative prompt × -1)",
    "info.negpipTurboCfg": "Turbo は保存済み CFG を維持し、First pass、Highres、Detailer、USDU の実行時 CFG を 1 にします。",
    "section.customDaveStages": "DAVE stage のカスタム設定",
    "section.customSafePagStages": "Safe PAG stage のカスタム設定",
    "label.followMainSampler": "メインサンプラーに追従",
    "label.scaleBy": "拡大",
    "label.maxLongEdge": "最大長辺",
    "label.face": "顔",
    "label.eye": "目",
    "button.randomEach": "毎回ランダム",
    "button.newFixed": "新規固定ランダム",
    "button.useLast": "最後の実行: {seed}",
    "button.useLastNone": "最後の実行: -",
    "button.saveOn": "保存オプション: ON",
    "button.saveOff": "保存オプション: OFF",
    "button.addDetailerBlock": "+ Detailer ブロックを追加",
    "button.addCivitaiFetcher": "+ Civitai Hash Fetcher を追加",
    "button.remove": "削除",
    "text.previewTitle": "生成画像プレビュー",
    "text.previewSubtitle": "このノード出力専用のプレビュー領域です。",
    "text.previewDenoise": "デノイズプレビュー",
    "text.previewGenerating": "生成中",
    "text.highresSpdManualRequired": "Spectrum SPD / SPEED は Highres では再利用しません。Highres は通常 KSampler 経路を使います。",
    "text.civitaiHashPreview": "{model}:AutoV3 として追加されます。",
    "tip.fieldGeneric": "{label} の設定です。この値はノードのワークフローに保存されます。",
    "tip.additionalHashes": "Civitai 互換の手動ハッシュです。Name:HASH、HASH:Weight、Name:HASH:Weight を使用できます。",
    "tip.hashBundles": "ネイティブ出力メタデータに追加する再利用可能な手動ハッシュ群です。",
    "tip.civitaiHashFetchers": "キュー実行時に固定 Civitai API を照会し、model_name:AutoV3 をネイティブメタデータに追加します。",
    "tip.civitaiUsername": "Civitai Hash Fetcher に渡す Civitai ユーザー名です。",
    "tip.civitaiModelName": "Civitai モデル名です。Name:Hash の Name としても使われます。",
    "tip.civitaiVersion": "Civitai Hash Fetcher に渡す任意のバージョンキーワードです。",
    "tip.mode": "選択中のサンプラーバックエンドと有効な特殊パッチを表示します。",
    "tip.seed": "バックエンドへ送るシード選択です。-1 は実行ごとに新しいランダムシードを要求します。",
    "tip.randomEach": "シードを -1 にして、バックエンド実行ごとに新しいランダムシードを使います。",
    "tip.newFixed": "今ランダムシードを生成し、固定値として使います。",
    "tip.useLast": "このノードで最後に完了した実行の実シードを再利用します。",
    "tip.steps": "一回目サンプラーのステップです。スライダーは 1～75 のまま、手動入力は 1～10000 を受け付けます。",
    "tip.cfg": "一回目の CFG 値です。スライダーは 1.0～10.0 のまま、手動入力は 0～100 を受け付けます。",
    "tip.shift": "モデルサンプリングシフトです。常に適用されます。既定値: Anima 3.0、MOSS 5.0、Krea2 1.15。",
    "tip.denoise": "一回目サンプリングのデノイズ強度です。",
    "tip.sampler": "一回目に使う ComfyUI サンプラー名です。",
    "tip.scheduler": "一回目に使う ComfyUI スケジューラーです。",
    "tip.highresEnabled": "一回目画像を拡大して二回目サンプリングを実行します。",
    "tip.highresDisabled": "Highres を有効にすると拡大と二回目サンプリングの基本設定を表示します。",
    "tip.highresFollow": "有効時、Highres はメイン CFG、サンプラー、スケジューラーに追従します。Highres ステップ、デノイズ、Spectrum、DCW は stage 別に適用されます。",
    "tip.stageSamplerOverride": "この stage の CFG、サンプラー、スケジューラーと Spectrum/DCW を使います。",
    "tip.highresBackend": "Highres 手動モードは二回目の model patch 衝突を避けるため通常 KSampler 経路を使います。",
    "tip.highresScale": "Highres 二回目パス前の拡大倍率です。",
    "tip.highresMaxEdge": "拡大後の長辺上限です。0 で上限なしです。",
    "tip.highresSteps": "Highres 二回目パスのステップです。メインサンプラーを再利用してもこの値は Highres 専用です。",
    "tip.highresDenoise": "Highres 二回目パスのデノイズ強度です。",
    "tip.upscaleEnabled": "Detailer の後、保存前に最終 Upscale stage を一回実行します。",
    "dialog.upscale.title": "アップスケール設定",
    "dialog.upscale.subtitle": "Detailer の後に使う最終アップスケーラーを USDU、ResShift、RTX Video Super Resolution から選びます。",
    "field.enableUpscale": "アップスケールを有効にする",
    "field.upscaleBackend": "アップスケール方式",
    "field.scaleBy": "拡大倍率",
    "tip.upscaleDisabled": "有効にすると保存前に USDU、ResShift、RTX Video Super Resolution のいずれかを実行します。",
    "tip.upscaleSettings": "最終アップスケールの方式と詳細設定を選びます。",
    "tip.upscaleBackend": "最終アップスケールに使う方式を一つ選びます。",
    "field.rtxVsrQuality": "VSR 品質",
    "field.rtxVsrStrength": "効果の強さ",
    "field.rtxVsrEncoding": "画像エンコード",
    "text.rtxVsrRequirements": "ComfyUI Nvidia VFX Nodes、NVIDIA RTX GPU、PyTorch cu130 以降が必要です。",
    "warning.rtxVsrMissing": "RTX Video Super Resolution が見つかりません。Manager で {pack} をインストールまたは有効化し、ComfyUI を再起動してください。{url}",
    "warning.rtxVsrLookup": "RTX VSR ノードを確認できませんでした。アップスケール設定を開き直すと再試行します。",
    "tip.rtxVsrScale": "幅と高さを 1～4 倍に拡大します。RTX VSR は出力サイズを 8 の倍数に丸めます。",
    "tip.rtxVsrQuality": "きれいな原画や可逆圧縮画像には HIGHBITRATE が適しています。LOW は速度、ULTRA は細部の保持を優先します。",
    "tip.rtxVsrStrength": "効果の強さを 0～1 で調整します。0 でも拡大倍率は適用されます。",
    "tip.rtxVsrEncoding": "SDK 内部で使う RGB 精度です。10 ビットはより多くの階調を保持し、SDR 入力は SDR のままです。",
    "tip.usduTile": "USDU の手動 tile、padding、seam 設定です。",
    "tip.usduAutoTile": "有効にすると最終 Upscale の予想サイズから tile の幅と高さを計算します。目標値は推奨 tile サイズ、最小値と最大値は自動計算結果の下限と上限で、64px 単位に揃えます。",
    "tip.postprocessEnabled": "Upscale の後、保存前に実行し、最終サイズの制限だけを行います。",
    "tip.postprocessDisabled": "Postprocess を有効にすると保存前に最終画像サイズを制限します。",
    "tip.detailerEnabled": "生成後に SAM3 と Impact Detailer を実行します。",
    "tip.detailerDisabled": "Detailer を有効にすると順序変更できる処理ブロックを表示します。",
    "tip.detailerBlock": "各ブロックは個別に有効化、並べ替え、調整できます。",
    "tip.detailerFollow": "有効時、この Detailer ブロックはメイン CFG、サンプラー、スケジューラーに追従します。Spectrum/DCW はブロック別設定を使います。",
    "tip.detailerSteps": "このブロックの Impact Detailer ステップです。",
    "tip.detailerDenoise": "このブロックの Impact Detailer デノイズ強度です。",
    "tip.detailerOrder": "この画像処理ブロックの実行順を移動します。",
    "tip.detailerName": "この detailer tab の表示名です。UI 整理用に workflow へ保存されます。",
    "tip.addDetailerBlock": "顔 Detailer の既定値でカスタム Detailer ブロックを追加します。",
    "tip.samplerDetails": "サンプラーバックエンド、Mod Guidance、Spectrum オプションを開きます。",
    "tip.highresSettings": "Highres の拡大と最適化オプションを開きます。",
    "tip.detailerSettings": "SAM3 と Impact Detailer の全オプションを開きます。",
    "tip.advancedOptions": "モデルパッチ、最適化、Prompt Data ベースの詳細オプションを開きます。",
    "tip.saveOptions": "画像保存とメタデータオプションを開きます。",
    "tip.size": "このノードが最後に生成した画像サイズです。",
  },
  zh: {
    "field.ddAmount": "细节强度",
    "field.ddMore": "生效区间与阶段",
    "field.ddStart": "开始比例 (0–1)",
    "field.ddEnd": "结束比例 (0–1)",
    "field.ddPeak": "区间内的峰值位置",
    "field.ddCfg": "细节 CFG",
    "tip.detailDaemon": "正值可能增加纹理和装饰，负值可能简化形状。Anima 和 MOSS 可从 0.10 开始，Krea2 Turbo 可从 0.25 开始。",
    "tip.ddCfg": "设为 0 时沿用采样器的 CFG。指定数值仅影响细节强度。",
    "warning.ddRange": "开始比例必须小于结束比例，请至少选择一个阶段。",
    "title.sampler": "SAMPLER",
    "title.preview": "PREVIEW",
    "title.highres": "HIGHRES",
    "title.detailer": "DETAILER",
    "label.mode": "模式",
    "section.conditioning": "条件控制",
    "field.negpip": "NegPip",
    "field.mossWeight": "MOSS 短语权重",
    "field.mossStrength": "权重强度",
    "tip.mossLayer": "仅用于 Qwen3.5 9B 正向提示词。L32 接近原生 MOSS。α 在归一化前调整最后一层的变化量。",
    "tip.mossWeight": "例如 (红色外套:1.3)、(雾:0.5) 或 [雨|雪:-1]。混合时分别编码每个句子。",
    "tip.mossStrength": "范围为 0–4。设为 0 时短语权重无效，方括号混合偏置仍生效。",
    "info.mossConflict": "NegPip 和 MOSS 短语权重使用相同语法，请只选一个。",
    "lock.negpip": "使用 MOSS 短语权重前请关闭 NegPip。",
    "lock.encoding": "使用 NegPip 前请关闭 MOSS 短语权重，可保留 L32。",
    "lock.artist": "短语权重可选 off、prompt、exact、composite_exact 或 late_exact。",
    "lock.weight": "合并向量会使权重位置错位。exact、composite_exact 和 late_exact 可保留每条提示词的权重。",
    "lock.strength": "开启 MOSS 提示词权重后可调整强度。",
    "lock.inherit": "关闭跟随主采样器后可自行设置。",
    "lock.manualTile": "关闭自动分块大小后可设置宽度和高度。",
    "lock.autoTile": "开启自动分块大小后可设置范围。",
    "lock.mossRouting": "增强和 Layout 使用完整提示词。请将 Artist Mix 设为 off 或 prompt。",
    "lock.studio": "请在已连接的 MOSS Studio 中设置 PE 和框。",
    "lock.studioTurbo": "Turbo 会在布局 JSON 后追加负面提示词。请选择开启、关闭或清空负面提示词。",
    "tip.snapPagOverlap": "仅与 SnapRef 重叠的阶段会跳过 Safe PAG。",
    "tip.staticHighres": "Dynamic 为 false 时，Highres 分辨率变化可能触发重新编译，导致首次运行较慢。",
    "tip.slgCfgOne": "CFG 为 1 时通常跳过负面分支，Uncond SLG 可能不生效。",
    "lock.model": "当前 {model} 和提供节点的组合不支持此功能。",
    "lock.offOnly": "已保存的设置只能关闭。",
    "lock.optional": "请先开启上级功能。",
    "image.oneControl": "MOSS 线稿和区域图只能连接一项。",
    "image.separate": "请分开运行 MOSS SnapRef 和线稿或区域图。",
    "image.needBase": "请在 Input 中选择 MOSS-Image Base，并连接 MOSS AiO。",
    "image.needSft": "线稿请在 Input 中选择 MOSS-Image SFT。",
    "image.needAnima": "请将此挂钩连接到 Anima AiO。",
    "image.noFirstPass": "外部重绘跳过首轮生成。请断开首轮挂钩或使用重绘节点的 model_patch。",
    "image.lineConflict": "线稿使用图像令牌。关闭 L32、短语权重和 NegPip，将 Artist Mix 设为 off 或 prompt。",
    "image.kreaConflict": "Krea2 参考图请使用 Artist Mix 的 off 或 prompt。",
    "image.advanced": "高级",
    "image.review": "检查 AiO 连接",
    "label.seed": "种子",
    "label.steps": "步数",
    "label.cfg": "CFG",
    "label.shift": "Shift",
    "label.denoise": "降噪",
    "label.sampler": "采样器",
    "label.modelFamily": "模型系列",
    "text.modelUnsupported": "{model}：根据模型及已安装节点的支持范围禁用不可用选项，并保留已保存的值。",
    "text.modelTorchCompileUnsupported": "当前已安装的节点无法为 {model} 提供分块编译。",
    "text.modelSpectrumUnsupported": "{model} 目前不支持 Spectrum / SPD。请使用 ComfyUI 原生 KSampler。",
    "text.modelSpectrumMissing": "Spectrum Model Patch ({model}) 需要兼容的 ComfyUI-Spectrum-KSampler。",
    "text.modelSpectrumIncompatible": "已安装的 Spectrum Model Patch ({model}) 不兼容。请将 ComfyUI-Spectrum-KSampler 更新为兼容版本。",
    "text.modelSpectrumStageUnsupported": "{model} 的此采样阶段不支持 Spectrum。",
    "text.modelSpectrumDisableOnly": "可以在此关闭已保存的 Spectrum 开关。其他设置将保留。",
    "text.modelCorrectionsUnsupported": "{model} 不支持 DiT corrections。",
    "text.mossRequirements": "MOSS Image：请在 Input 节点选择 CLIP type moss_image、Qwen3.5-9B 文本编码器和 FLUX.2 VAE。高级设置中可配置 MOSS SLG、提示词和优化功能。编译兼容性取决于模型和运行环境。NegPip 需要支持 MOSS 的 ComfyUI-ppm。",
    "text.kreaRequirements": "Krea2：在 Input 节点选择 CLIP type krea2、Qwen3-VL-4B 和 qwen_image_vae.safetensors (Wan 2.1 VAE)。默认值是 Turbo 的起始设置：8 steps、CFG 1、Euler / Simple、shift 1.15。RAW 或自定义检查点请使用该模型推荐的 steps、CFG 和 shift。Spectrum 遵循实际采样调度。Krea2 不支持 NegPip。",
    "text.modelMismatch": "保存的设置属于 {saved}。请使用 AiO Generator ({saved})；此 {model} 节点无法运行这些设置，设置将保留。",
    "label.scheduler": "调度器",
    "label.enabled": "启用",
    "label.info": "更多信息",
    "label.inputHelp": "输入文件说明",
    "label.optionalStages": "可选阶段",
    "label.activeStages": "可选阶段 · 已启用 {count} 项",
    "field.daveStages": "DAVE 应用阶段",
    "field.daveFirstPass": "第一次生成",
    "field.daveHighres": "Highres",
    "field.daveDetailer": "Detailer",
    "field.daveUpscale": "Upscale (USDU)",
    "option.daveScopeFirstPassOnly": "仅第一次生成",
    "option.daveScopeAllSamplingStages": "所有采样阶段",
    "option.daveScopeCustom": "自定义",
    "field.safePagStages": "Safe PAG 应用阶段",
    "option.safePagScopeFirstPassOnly": "仅第一次生成",
    "option.safePagScopeAllSamplingStages": "所有采样阶段",
    "option.safePagScopeCustom": "自定义",
    "option.sageScopeFirstPassOnly": "仅第一次生成",
    "option.sageScopeAllSamplingStages": "所有采样阶段",
    "option.sageScopeCustom": "自定义",
    "option.negpipOff": "关闭",
    "option.negpipOn": "开启（标准）",
    "option.negpipTurbo": "Turbo（CFG 1 + negative prompt × -1）",
    "info.negpipTurboCfg": "Turbo 保留已保存的 CFG，并在第一次生成、Highres、Detailer 和 USDU 执行时使用 effective CFG 1。",
    "section.customDaveStages": "自定义 DAVE 阶段",
    "section.customSafePagStages": "自定义 Safe PAG 阶段",
    "label.followMainSampler": "跟随主采样器",
    "label.scaleBy": "放大",
    "label.maxLongEdge": "最长边",
    "label.face": "面部",
    "label.eye": "眼睛",
    "button.randomEach": "每次随机",
    "button.newFixed": "新固定随机",
    "button.useLast": "上次执行: {seed}",
    "button.useLastNone": "上次执行: -",
    "button.saveOn": "保存选项: ON",
    "button.saveOff": "保存选项: OFF",
    "button.addDetailerBlock": "+ 添加 Detailer 块",
    "button.addCivitaiFetcher": "+ 添加 Civitai Hash Fetcher",
    "button.remove": "删除",
    "text.previewTitle": "生成图像预览",
    "text.previewSubtitle": "此区域专用于该节点输出预览。",
    "text.previewDenoise": "降噪预览",
    "text.previewGenerating": "生成中",
    "text.highresSpdManualRequired": "Spectrum SPD / SPEED 不会被 Highres 复用。Highres 使用普通 KSampler 路径。",
    "text.civitaiHashPreview": "将以 {model}:AutoV3 形式追加。",
    "tip.fieldGeneric": "{label} 设置。该值会随节点工作流保存。",
    "tip.additionalHashes": "Civitai 兼容的手动哈希。支持 Name:HASH、HASH:Weight、Name:HASH:Weight。",
    "tip.hashBundles": "追加到原生输出元数据的可复用手动哈希组。",
    "tip.civitaiHashFetchers": "排队时查询固定的 Civitai API，并将 model_name:AutoV3 追加到原生元数据。",
    "tip.civitaiUsername": "传给 Civitai Hash Fetcher 的 Civitai 用户名。",
    "tip.civitaiModelName": "Civitai 模型名，也会用作 Name:Hash 的 Name。",
    "tip.civitaiVersion": "传给 Civitai Hash Fetcher 的可选版本关键词。",
    "tip.mode": "显示当前采样后端和启用的特殊采样补丁。",
    "tip.seed": "发送到后端的种子选择。-1 会在每次执行时请求新的随机种子。",
    "tip.randomEach": "将种子设为 -1，让每次后端执行使用新的随机种子。",
    "tip.newFixed": "立即生成一个随机种子并固定使用。",
    "tip.useLast": "复用此节点上次完成执行时后端接受的真实种子。",
    "tip.steps": "第一次采样步数。滑条保持 1 到 75，手动输入可使用 1 到 10000。",
    "tip.cfg": "第一次 CFG 值。滑条保持 1.0 到 10.0，手动输入可使用 0 到 100。",
    "tip.shift": "模型采样 Shift。始终应用。默认值：Anima 3.0，MOSS 5.0、Krea2 1.15。",
    "tip.denoise": "第一次采样的降噪强度。",
    "tip.sampler": "第一次使用的 ComfyUI 采样器名称。",
    "tip.scheduler": "第一次使用的 ComfyUI 调度器。",
    "tip.highresEnabled": "放大第一次图像后执行第二次采样。",
    "tip.highresDisabled": "启用 Highres 后显示放大和第二次采样基础设置。",
    "tip.highresFollow": "启用时，Highres 跟随主 CFG、采样器和调度器。Highres 步数、降噪、Spectrum 和 DCW 按 stage 独立应用。",
    "tip.stageSamplerOverride": "使用此 stage 的 CFG、采样器、调度器和 Spectrum/DCW。",
    "tip.highresBackend": "Highres 手动模式使用普通 KSampler 路径，以避免第二次模型补丁冲突。",
    "tip.highresScale": "Highres 第二次采样前的放大倍率。",
    "tip.highresMaxEdge": "放大后的最长边上限。0 表示不限制。",
    "tip.highresSteps": "Highres 第二次采样步数。即使复用主采样器，此值也只用于 Highres。",
    "tip.highresDenoise": "Highres 第二次采样的降噪强度。",
    "tip.upscaleEnabled": "在 Detailer 后、保存前运行一次最终 Upscale stage。",
    "dialog.upscale.title": "放大设置",
    "dialog.upscale.subtitle": "从 USDU、ResShift 和 RTX Video Super Resolution 中选择一种方式，在 Detailer 之后进行最终放大。",
    "field.enableUpscale": "启用放大",
    "field.upscaleBackend": "放大方式",
    "field.scaleBy": "放大倍率",
    "tip.upscaleDisabled": "启用后，在保存前运行 USDU、ResShift 或 RTX Video Super Resolution。",
    "tip.upscaleSettings": "选择最终放大方式并调整详细设置。",
    "tip.upscaleBackend": "每次只使用一种最终放大方式。",
    "field.rtxVsrQuality": "VSR 质量",
    "field.rtxVsrStrength": "效果强度",
    "field.rtxVsrEncoding": "图像编码",
    "text.rtxVsrRequirements": "需要 ComfyUI Nvidia VFX Nodes、NVIDIA RTX GPU 和 PyTorch cu130 或更高版本。",
    "warning.rtxVsrMissing": "找不到 RTX Video Super Resolution 节点。请在 Manager 中安装或启用 {pack}，然后重启 ComfyUI。{url}",
    "warning.rtxVsrLookup": "无法查询 RTX VSR 节点。请重新打开放大设置以重试。",
    "tip.rtxVsrScale": "将宽度和高度放大 1 到 4 倍。RTX VSR 会将输出尺寸四舍五入到 8 的倍数。",
    "tip.rtxVsrQuality": "清晰或无损图像适合 HIGHBITRATE 模式。LOW 优先考虑速度，ULTRA 保留更多细节。",
    "tip.rtxVsrStrength": "在 0 到 1 之间调整效果强度。设为 0 时仍会应用放大倍率。",
    "tip.rtxVsrEncoding": "SDK 内部使用的 RGB 精度。10 位可保留更多色阶，SDR 输入仍为 SDR。",
    "tip.usduTile": "USDU 手动 tile、padding 和 seam 设置。",
    "tip.usduAutoTile": "启用后根据预计的最终 Upscale 尺寸计算 tile 宽高。目标值是首选 tile 尺寸，最小值和最大值限制自动结果，并对齐到 64px。",
    "tip.postprocessEnabled": "在 Upscale 后、保存前运行，仅用于限制最终尺寸。",
    "tip.postprocessDisabled": "启用 Postprocess 后在保存前限制最终图像尺寸。",
    "tip.detailerEnabled": "生成后运行 SAM3 和 Impact Detailer 阶段。",
    "tip.detailerDisabled": "启用 Detailer 后显示可排序的处理块。",
    "tip.detailerBlock": "每个块都可单独启用、排序和调整。",
    "tip.detailerFollow": "启用时，此 Detailer 块跟随主 CFG、采样器和调度器。Spectrum/DCW 使用块级设置。",
    "tip.detailerSteps": "此块的 Impact Detailer 采样步数。",
    "tip.detailerDenoise": "此块的 Impact Detailer 降噪强度。",
    "tip.detailerOrder": "移动此图像处理块的执行顺序。",
    "tip.detailerName": "此 detailer tab 的显示名称，会随 workflow 保存用于 UI 管理。",
    "tip.addDetailerBlock": "使用面部 Detailer 默认值添加自定义 Detailer 块。",
    "tip.samplerDetails": "打开采样后端、Mod Guidance 和 Spectrum 选项。",
    "tip.highresSettings": "打开 Highres 放大和优化选项。",
    "tip.detailerSettings": "打开 SAM3 和 Impact Detailer 全部选项。",
    "tip.advancedOptions": "打开模型补丁、优化和基于 Prompt Data 的高级选项。",
    "tip.saveOptions": "打开图像保存和元数据选项。",
    "tip.size": "此节点最近生成图像的尺寸。",
  },
};

const AIO_TOOLTIP_TEXT = {
  en: {
    "button.close": "Close",
    "button.cancel": "Cancel",
    "button.apply": "Apply",
    "button.torchCompileRecommend": "Auto-configure for current environment",
    "status.torchCompileLoading": "Checking the current environment…",
    "status.torchCompileUnsupported": "Automatic Torch Compile settings are unavailable.",
    "status.torchCompileDraftApplied": "Recommendation applied to this dialog draft. Use Apply to save it.",
    "status.torchCompileProfile": "Profile: {profile}",
    "status.torchCompileEnvironment": "Environment: {accelerator}, VRAM {vram}",
    "status.torchCompileChange": "{field}: {current} → {recommended}",
    "status.torchCompileNoChanges": "Recommended values already match this dialog.",
    "status.torchCompileReason": "Reason: {code}",
    "status.torchCompileWarning": "Warning: {code}",
    "status.torchCompileRequestFailed": "Recommendation request failed: {message}",
    "tip.inputUnetDtype": "Weight dtype used when Easy Use Anima Input loads the diffusion model. Keep default unless VRAM or speed tuning requires another dtype.",
    "tip.inputClipDevice": "Device preference for loading CLIP. CPU can reduce VRAM use at the cost of slower prompt encoding.",
    "tip.seedMode": "After-execution behavior for the seed value. This mirrors rgthree Seed controls.",
    "tip.kjFp16Accum": "Applies KJNodes FP16 accumulation patch to the model before sampling.",
    "tip.kjSageMode": "Selects the KJNodes SageAttention patch implementation. Disabled leaves attention unchanged.",
    "tip.kjSageCompile": "Allows SageAttention to participate in compile-related optimization when the selected KJNodes patch supports it.",
    "tip.torchCompileEnabled": "Apply one selected compile provider before sampling. The first run can be slower while graphs compile.",
    "field.compileProvider": "Compile provider",
    "tip.torchCompileProvider": "Choose KJNodes for advanced settings or Anima Block Compile for its fixed per-block defaults. Only one compiler is used.",
    "info.animaBlockCompile": "Uses Anima Block Compile defaults. Its provider controls dynamic VRAM and compiler availability.",
    "info.mossCompileRuntime": "In ComfyUI v0.42.1 tests, MOSS INT8/ConvRot attention and fused-linear kernels failed Inductor even with Spectrum disabled. An installed compile provider does not guarantee compatibility with your checkpoint and runtime.",
    "moss.section": "MOSS settings",
    "moss.slg.mode": "Skip Layer Guidance (SLG)",
    "moss.slg.off": "Off",
    "moss.slg.uncond": "Uncond (negative branch)",
    "moss.slg.standard": "Standard (extra forward pass)",
    "moss.slg.hint": "Uncond modifies only the negative branch. Standard adds a forward pass; its official recommended range is 0.01–1. Select the sampling stages in advanced settings.",
    "moss.slg.advanced": "Advanced SLG settings",
    "moss.slg.layers": "Block indices (0-based, comma-separated)",
    "moss.slg.scale": "SLG scale",
    "moss.slg.start": "Start fraction",
    "moss.slg.end": "End fraction",
    "moss.stage.first_pass": "First pass",
    "moss.stage.highres": "Highres",
    "moss.stage.detailer": "Detailer",
    "moss.stage.upscale": "Upscale",
    "moss.prompt.routing": "For plain input only. MOSS Studio always uses its own layout and per-field PE selections.",
    "moss.prompt.mode": "Prompt mode",
    "moss.prompt.original": "Original prompt",
    "moss.prompt.enhance": "Enhance text prompt",
    "moss.prompt.layout": "Layout JSON",
    "moss.prompt.cost": "Enhancement runs extra text inference using the loaded MOSS CLIP and records the resulting prompt in metadata. MOSS text conditioning supports up to 4096 tokens; the generated-token limit is a separate setting.",
    "moss.prompt.advanced": "Advanced text generation settings",
    "moss.prompt.max_length": "Maximum generated tokens",
    "moss.prompt.temperature": "Temperature",
    "moss.prompt.top_k": "Top K",
    "moss.prompt.top_p": "Top P",
    "moss.prompt.min_p": "Min P",
    "moss.prompt.repetition_penalty": "Repetition penalty",
    "moss.prompt.seed": "Text generation seed (uint64)",
    "moss.prompt.layoutHint": "Use summary.caption and items with label, caption and bbox [y1,x1,y2,x2]. The example uses absolute coordinates centered on a 1024×1024 canvas; coordinates are not rescaled. Leave blank to use the input prompt JSON. Original mode also accepts raw Layout JSON.",
    "moss.prompt.layoutJson": "Layout JSON",
    "status.compileProviderUnavailable": "Compile provider {provider} is unavailable ({status}); saved settings are retained.",
    "tip.torchCompileBackend": "Backend passed to torch.compile through KJNodes.",
    "tip.torchCompileFullgraph": "Requests full-graph compilation. Use only when the model path is stable enough to compile fully.",
    "tip.torchCompileMode": "torch.compile tuning profile. Max-autotune can improve later runs but increases compile time.",
    "tip.torchCompileDynamic": "Dynamic-shape setting passed to torch.compile.",
    "tip.torchCompileBlocks": "Compile only transformer blocks instead of the whole model wrapper.",
    "tip.torchCompileCache": "Torch Dynamo cache size limit used by the compile node.",
    "tip.torchCompileDebug": "Enables debug compile keys in KJNodes for troubleshooting compile cache behavior.",
    "tip.torchCompileVram": "Disables ComfyUI dynamic VRAM handling around compiled model execution when enabled.",
    "tip.samplerBackend": "Selects the actual first-pass execution path. Model patches selected in Advanced Options are applied before this backend runs. SPD/SPEED is Euler-only, so its sampler is normalized to euler.",
    "warning.optionalDependencyMissing": "{backend} requires {pack}, which is not installed.",
    "info.optionalDependency.title": "EasyUseAnima AiO dependency required",
    "tip.modMode": "Controls whether Mod Guidance follows prompt_data, is forced on, or is disabled.",
    "tip.modProfile": "Preset layer profile for Anima Mod Guidance. Off disables Mod Guidance even when prompt_data asks for it.",
    "tip.modAdapter": "Adapter name passed to Spectrum Mod Guidance. Auto-download default uses the node pack default adapter.",
    "tip.modW": "Main Mod Guidance strength sent to the integrated Spectrum sampler.",
    "tip.modStartLayer": "First transformer layer affected by Mod Guidance.",
    "tip.modEndLayer": "Last transformer layer affected by Mod Guidance.",
    "tip.modTaper": "Number of taper layers used to fade Mod Guidance.",
    "tip.modTaperScale": "Strength scale applied during the taper portion.",
    "tip.modFinalW": "Final-layer Mod Guidance strength override.",
    "tip.spectrumEnabled": "For Comfy KSampler mode, applies DiT Spectrum Patch before sampling. Integrated Spectrum sampler modes use their own Spectrum controls.",
    "tip.spectrumWindow": "Spectrum window size used by DiTSpectrumPatchAdvanced or SpectrumKSamplerAdvanced.",
    "tip.spectrumFlex": "Flexible window ratio for Spectrum forecast sampling.",
    "tip.spectrumWarmup": "Number of early steps before Spectrum forecast correction starts.",
    "tip.spectrumTail": "Number of actual sampler steps kept near the end of the schedule.",
    "tip.spectrumBlend": "Blend weight between forecast and actual sampling behavior.",
    "tip.spectrumCheby": "Chebyshev polynomial degree used by the Spectrum forecast path.",
    "tip.spectrumRidge": "Ridge regularization lambda for Spectrum forecast fitting.",
    "tip.spectrumCompat": "Compatibility policy for Spectrum patch behavior. Conservative is safest for mixed sampler setups.",
    "tip.correctionsEnabled": "Enables Spectrum advanced corrections such as DCW, SMC-CFG, CFG++, and FSG.",
    "tip.dcwMode": "Auto requires a calibrator. Spectrum may use manual DCW if it is unavailable.",
    "text.xattnGain": "Strength",
    "text.xattnBand": "Minimum σ",
    "text.xattnNorm": "Normalization",
    "text.xattnAmount": "Normalization strength",
    "text.xattnNeutral": "1× (off)",
    "text.xattnHint": "Try 1.5 for missing details. Higher values can also change framing. Set strength to 1 to turn it off.",
    "text.spectrumAdapter": "Advanced can load its adapter even at zero weight.",
    "text.spectrumAuto": "Auto DCW needs calibration weights.",
    "warning.dcwAutoWarmup": "Spectrum Advanced needs at least 7 warmup steps for Auto DCW. Applying or running will raise this value to 7.",
    "tip.dcwLambda": "DCW correction strength.",
    "tip.dcwBand": "Frequency band mask used by DCW correction.",
    "tip.smcCfg": "Enables adaptive SMC-CFG correction.",
    "tip.smcAlpha": "Adaptive SMC alpha value for Spectrum correction.",
    "tip.smcLambda": "SMC-CFG lambda strength.",
    "tip.cfgpp": "Enables CFG++ correction in Spectrum correction nodes.",
    "tip.cfgppLambda": "CFG++ lambda strength.",
    "tip.fsg": "Enables FSG correction in Spectrum correction nodes.",
    "tip.spdScale": "SPD/SPEED scale value sent to SpectrumSPDKSampler.",
    "tip.spdSigma": "SPD/SPEED sigma value sent to SpectrumSPDKSampler.",
    "tip.negpipMode": "Off preserves current conditioning. On applies CLIPNegPip while keeping positive/negative conditioning and saved CFG. Turbo combines the negative prompt at × -1 and uses effective CFG 1.",
    "tip.daveEnabled": "Apply the optional DAVE patch for this model. DAVE changes diversity; it is not a speed optimization.",
    "tip.daveMask": "auto selects the installed DAVE node's model-specific mask: dave_alpha.npz for Anima, moss_dave_alpha.npz for MOSS.",
    "tip.daveStrength": "DAVE DC-removal dose. Start near 0.30, or sweep lower values for layout diversity.",
    "tip.daveTau": "Early denoising fraction where DAVE is active. Keep at or below 0.10 for legibility.",
    "tip.daveStagePreset": "Choose whether DAVE runs only on the first pass, on every sampling stage, or on a custom set of stages.",
    "tip.daveStageFirstPass": "Apply DAVE to the first sampling pass.",
    "tip.daveStageHighres": "Apply DAVE to the Highres sampling pass when Highres is enabled.",
    "tip.daveStageDetailer": "Apply DAVE to enabled Detailer sampling blocks.",
    "tip.daveStageUpscale": "Apply DAVE to the final USDU sampling pass. ResShift and RTX VSR skip sampler patches.",
    "tip.safePagStagePreset": "Choose whether Safe PAG runs only on the first pass, on every sampling stage, or on a custom set of stages.",
    "tip.safePagStageFirstPass": "Apply Safe PAG to the first sampling pass.",
    "tip.safePagStageHighres": "Apply Safe PAG to the Highres sampling pass when Highres is enabled.",
    "tip.safePagStageDetailer": "Apply Safe PAG to enabled Detailer sampling blocks.",
    "tip.safePagStageUpscale": "Apply Safe PAG to the final USDU sampling pass. ResShift and RTX VSR skip sampler patches.",
    "tip.sageStagePreset": "Choose whether SageAttention runs only on the first pass, on every sampling stage, or on a custom set of stages.",
    "tip.sageStageFirstPass": "Apply SageAttention to the first sampling pass.",
    "tip.sageStageHighres": "Apply SageAttention to the Highres sampling pass when Highres is enabled.",
    "tip.sageStageDetailer": "Apply SageAttention to enabled Detailer sampling blocks.",
    "tip.sageStageUpscale": "Apply SageAttention to the final USDU sampling pass. ResShift and RTX VSR skip sampler patches.",
    "tip.safePagEnabled": "Applies built-in Easy Anima Safe PAG. No external Safe PAG pack or extra weights are required.",
    "tip.safePagScale": "Safe PAG guidance scale. 0 disables the guidance contribution.",
    "tip.safePagBlocks": "Comma-separated transformer block indices passed to AnimaSafePAG.",
    "tip.safePagPerturbation": "Attention perturbation blend strength. 1.0 is closest to hard PAG.",
    "tip.safePagHeads": "Optional comma-separated attention head indices. Empty targets all heads.",
    "tip.safePagStart": "Sampling percent where Safe PAG starts.",
    "tip.safePagEnd": "Sampling percent where Safe PAG ends.",
    "tip.safePagRescale": "Guidance rescale amount after Safe PAG correction.",
    "tip.safePagRescaleMode": "Rescale mode passed to AnimaSafePAG.",
    "tip.highresMethod": "Upscale method used before the Highres second pass.",
    "tip.highresMultiple": "Snaps Highres dimensions to this multiple before resampling.",
    "tip.detailerPrompt": "SAM3 text prompt used to detect the target region for this block.",
    "tip.detailerCount": "Maximum number of detected regions to process.",
    "tip.detailerThreshold": "SAM3 detection threshold. Higher values keep only stronger detections.",
    "tip.detailerWildcard": "Impact Detailer wildcard text shared with the detailed settings dialog.",
    "tip.detailerRefine": "SAM3 mask refinement iterations before MaskToSEGS conversion.",
    "tip.detailerIndividual": "Processes detected masks independently instead of only as one combined mask.",
    "tip.detailerCombined": "Adds a combined SEGS entry from all detected masks.",
    "tip.detailerCropFactor": "Impact MaskToSEGS crop factor around the detected region.",
    "tip.detailerBboxFill": "Fills the bounding box area during MaskToSEGS conversion.",
    "tip.detailerDropSize": "Drops detected regions smaller than this size.",
    "tip.detailerContourFill": "Fills mask contours before detailer sampling.",
    "tip.detailerGuideSize": "Impact Detailer guide size for the inpaint crop.",
    "tip.detailerMaxSize": "Maximum Impact Detailer processing size.",
    "tip.detailerFeather": "Feather amount around the inpaint mask.",
    "tip.detailerNoiseMask": "Use a noise mask for detailer sampling.",
    "tip.detailerForceInpaint": "Forces inpaint behavior for the detailer crop.",
    "tip.detailerMaskFeather": "Extra feather applied to the noise mask.",
    "tip.detailerCycle": "Number of Impact Detailer cycles for this target.",
    "tip.detailerAlignment": "Aligns detailer crop sizes. 32 is the Anima default to avoid odd crop dimensions.",
    "tip.detailerCheckpoint": "SAM3 checkpoint loaded by the AiO detailer stage.",
    "tip.saveEnabled": "Controls whether this output node saves the final image during queue execution.",
    "tip.saveBackend": "EasyUse native output writes A1111, workflow, and Civitai metadata. Comfy SaveImage uses ComfyUI's built-in PNG saver.",
    "tip.saveFilename": "Filename pattern for native output. Legacy tokens such as %time and %basemodelname remain supported.",
    "tip.savePath": "Output subfolder below the active ComfyUI output directory.",
    "tip.saveExtension": "Native output image format: PNG, JPEG, or WebP.",
    "tip.saveQuality": "Lossy JPEG/WebP quality from 1 to 100.",
    "tip.saveLosslessWebp": "Writes lossless WebP when WebP output is selected.",
    "tip.saveOptimizePng": "Runs PNG optimization when PNG output is selected.",
    "tip.saveCounter": "Counter value available to the native filename template.",
    "tip.saveTimeFormat": "strftime-style time format used by native filename tokens.",
    "tip.saveClipSkip": "Clip skip value written to A1111 metadata.",
    "tip.saveEmbedWorkflow": "Embeds the ComfyUI workflow in the saved image so it can be reloaded.",
    "tip.saveWorkflowJson": "Also writes a sidecar workflow JSON file.",
    "tip.savePromptMetadata": "Writes positive and negative text to A1111 metadata. Disable to omit prompt text.",
    "tip.saveCivitaiData": "Off by default. Enable to use the fixed Civitai HTTPS API for resource identifiers; local hashes are saved without it.",
    "tip.saveEasyRemix": "Removes LoRA tags and shortens embedding paths in the visible A1111 prompt while retaining hashes.",
    "tip.saveCustom": "Custom text appended to the A1111 parameter line.",
    "tip.artistMixMode": "Controls how artist tags from prompt_data are mixed into conditioning.",
    "tip.artistMixStart": "Start percent for late or scheduled artist-mix modes.",
    "tip.artistMixStrength": "Strength multiplier for artist-mix conditioning.",
  },
  ko: {
    "button.close": "닫기",
    "button.cancel": "취소",
    "button.apply": "적용",
    "button.torchCompileRecommend": "현재 환경에 맞게 자동 설정",
    "status.torchCompileLoading": "현재 환경을 확인하는 중…",
    "status.torchCompileUnsupported": "Torch Compile 자동 설정을 사용할 수 없습니다.",
    "status.torchCompileDraftApplied": "추천값을 이 대화상자 초안에 적용했습니다. 저장하려면 적용을 누르세요.",
    "status.torchCompileProfile": "프로필: {profile}",
    "status.torchCompileEnvironment": "환경: {accelerator}, VRAM {vram}",
    "status.torchCompileChange": "{field}: {current} → {recommended}",
    "status.torchCompileNoChanges": "추천값이 현재 대화상자와 같습니다.",
    "status.torchCompileReason": "이유: {code}",
    "status.torchCompileWarning": "주의: {code}",
    "status.torchCompileRequestFailed": "추천 요청 실패: {message}",
    "tip.inputUnetDtype": "Easy Use Anima Input이 디퓨전 모델을 로드할 때 사용할 weight dtype입니다. VRAM/속도 튜닝이 필요 없으면 default를 유지합니다.",
    "tip.inputClipDevice": "CLIP 로드 장치 설정입니다. CPU는 VRAM을 줄일 수 있지만 프롬프트 인코딩이 느려질 수 있습니다.",
    "tip.seedMode": "백엔드 실행 완료 후 시드 처리 방식입니다. rgthree Seed 컨트롤과 같은 의미로 동작합니다.",
    "tip.kjFp16Accum": "샘플링 전에 KJNodes FP16 accumulation 모델 패치를 적용합니다.",
    "tip.kjSageMode": "KJNodes SageAttention 패치 구현을 선택합니다. disabled는 attention을 변경하지 않습니다.",
    "tip.kjSageCompile": "선택한 SageAttention 패치가 지원할 때 compile 최적화에 포함되도록 허용합니다.",
    "tip.torchCompileEnabled": "선택한 컴파일 제공 노드 하나를 샘플링 전에 적용합니다. 첫 실행은 컴파일 때문에 느릴 수 있습니다.",
    "field.compileProvider": "컴파일 제공 노드",
    "tip.torchCompileProvider": "고급 설정은 KJNodes, 고정 블록별 기본값은 Anima Block Compile을 선택합니다. 컴파일러는 하나만 적용됩니다.",
    "info.animaBlockCompile": "Anima Block Compile의 기본값을 사용합니다. 해당 노드가 동적 VRAM 처리와 컴파일러 준비 상태를 결정합니다.",
    "info.mossCompileRuntime": "ComfyUI v0.42.1에서 테스트한 MOSS INT8/ConvRot의 attention과 fused-linear 커널은 Spectrum을 꺼도 Inductor에서 실패했습니다. 컴파일 제공 노드 설치 여부와 체크포인트·런타임의 호환성은 별개입니다.",
    "moss.section": "MOSS 전용 설정",
    "moss.slg.mode": "Skip Layer Guidance (SLG)",
    "moss.slg.off": "사용 안 함",
    "moss.slg.uncond": "Uncond (네거티브 분기)",
    "moss.slg.standard": "Standard (추가 forward)",
    "moss.slg.hint": "Uncond는 네거티브 분기만 변경합니다. Standard는 forward가 추가되며 공식 권장 구간은 0.01–1입니다. 적용할 샘플링 단계는 고급 설정에서 선택하세요.",
    "moss.slg.advanced": "SLG 고급 설정",
    "moss.slg.layers": "블록 인덱스 (0부터, 쉼표 구분)",
    "moss.slg.scale": "SLG 강도",
    "moss.slg.start": "시작 비율",
    "moss.slg.end": "종료 비율",
    "moss.stage.first_pass": "1차 생성",
    "moss.stage.highres": "Highres",
    "moss.stage.detailer": "디테일러",
    "moss.stage.upscale": "업스케일",
    "moss.prompt.routing": "MOSS Studio를 연결하면 그곳에서 선택한 박스와 PE 설정을 사용합니다.",
    "moss.prompt.mode": "프롬프트 모드",
    "moss.prompt.original": "원본 프롬프트",
    "moss.prompt.enhance": "텍스트 프롬프트 확장",
    "moss.prompt.layout": "Layout JSON",
    "moss.prompt.cost": "확장은 로드한 MOSS CLIP으로 추가 텍스트 추론을 실행하고 결과 프롬프트를 메타데이터에 기록합니다. MOSS의 텍스트 조건은 최대 4096토큰이며, 생성 토큰 상한과는 별개입니다.",
    "moss.prompt.advanced": "텍스트 생성 고급 설정",
    "moss.prompt.max_length": "최대 생성 토큰",
    "moss.prompt.temperature": "Temperature",
    "moss.prompt.top_k": "Top K",
    "moss.prompt.top_p": "Top P",
    "moss.prompt.min_p": "Min P",
    "moss.prompt.repetition_penalty": "반복 페널티",
    "moss.prompt.seed": "텍스트 생성 시드 (uint64)",
    "moss.prompt.layoutHint": "summary.caption과 items의 label, caption, bbox [y1,x1,y2,x2]를 사용합니다. 예시는 1024×1024 화면 중심 기준 절대좌표이며 자동 크기 변환하지 않습니다. 비워 두면 입력 프롬프트의 JSON을 사용합니다. 원본 모드에서도 Layout JSON을 직접 입력할 수 있습니다.",
    "moss.prompt.layoutJson": "Layout JSON",
    "status.compileProviderUnavailable": "컴파일 제공 노드 {provider}를 사용할 수 없습니다({status}). 저장된 설정은 보존합니다.",
    "tip.torchCompileBackend": "KJNodes를 통해 torch.compile에 전달할 backend입니다.",
    "tip.torchCompileFullgraph": "fullgraph 컴파일을 요청합니다. 모델 경로가 안정적일 때만 사용합니다.",
    "tip.torchCompileMode": "torch.compile 튜닝 프로필입니다. max-autotune은 이후 실행을 빠르게 할 수 있지만 컴파일 시간이 늘어납니다.",
    "tip.torchCompileDynamic": "torch.compile에 전달할 dynamic shape 설정입니다.",
    "tip.torchCompileBlocks": "모델 전체 대신 transformer block만 컴파일합니다.",
    "tip.torchCompileCache": "compile 노드가 사용할 Torch Dynamo cache size limit입니다.",
    "tip.torchCompileDebug": "컴파일 캐시 문제를 추적하기 위한 KJNodes debug compile keys를 켭니다.",
    "tip.torchCompileVram": "켜면 compiled model 실행 중 ComfyUI dynamic VRAM 처리를 끕니다.",
    "tip.samplerBackend": "실제 1차 샘플링 경로를 선택합니다. Advanced Options에서 선택한 모델 패치는 이 백엔드 실행 전에 적용됩니다. SPD/SPEED는 Euler 전용이라 내부 sampler는 euler로 정규화됩니다.",
    "warning.optionalDependencyMissing": "{backend} 기능을 사용하려면 설치되지 않은 {pack}이 필요합니다.",
    "info.optionalDependency.title": "EasyUseAnima AiO 의존성 필요",
    "tip.modMode": "Mod Guidance를 prompt_data에 따르게 할지, 강제로 켤지, 끌지 정합니다.",
    "tip.modProfile": "Anima Mod Guidance 레이어 프리셋입니다. off는 prompt_data가 켜져 있어도 Mod Guidance를 비활성화합니다.",
    "tip.modAdapter": "Spectrum Mod Guidance에 전달할 adapter입니다. auto-download default는 노드팩 기본 adapter를 사용합니다.",
    "tip.modW": "통합 Spectrum 샘플러에 전달할 Mod Guidance 주 강도입니다.",
    "tip.modStartLayer": "Mod Guidance를 적용할 첫 transformer layer입니다.",
    "tip.modEndLayer": "Mod Guidance를 적용할 마지막 transformer layer입니다.",
    "tip.modTaper": "Mod Guidance를 서서히 줄일 taper layer 수입니다.",
    "tip.modTaperScale": "taper 구간에 적용할 강도 배율입니다.",
    "tip.modFinalW": "마지막 layer의 Mod Guidance 강도 override입니다.",
    "tip.spectrumEnabled": "Comfy KSampler 모드에서 샘플링 전에 DiT Spectrum Patch를 적용합니다. 통합 Spectrum 모드는 자체 Spectrum 설정을 사용합니다.",
    "tip.spectrumWindow": "DiTSpectrumPatchAdvanced 또는 SpectrumKSamplerAdvanced의 window size입니다.",
    "tip.spectrumFlex": "Spectrum forecast sampling의 flexible window 비율입니다.",
    "tip.spectrumWarmup": "Spectrum forecast 보정이 시작되기 전 warmup step 수입니다.",
    "tip.spectrumTail": "스케줄 마지막에 실제 sampler step으로 유지할 step 수입니다.",
    "tip.spectrumBlend": "forecast와 실제 sampling 동작의 blend weight입니다.",
    "tip.spectrumCheby": "Spectrum forecast 경로에서 사용하는 Chebyshev polynomial degree입니다.",
    "tip.spectrumRidge": "Spectrum forecast fitting의 ridge regularization lambda입니다.",
    "tip.spectrumCompat": "Spectrum patch 호환성 정책입니다. conservative가 혼합 샘플러 구성에서 가장 안전합니다.",
    "tip.correctionsEnabled": "DCW, SMC-CFG, CFG++, FSG 같은 Spectrum 고급 보정을 켭니다.",
    "tip.dcwMode": "Auto에는 자동 보정기가 필요합니다. 없으면 Spectrum이 수동 보정을 사용할 수 있습니다.",
    "text.xattnGain": "강도",
    "text.xattnBand": "최소 σ",
    "text.xattnNorm": "정규화",
    "text.xattnAmount": "정규화 강도",
    "text.xattnNeutral": "1× (꺼짐)",
    "text.xattnHint": "소품이 빠질 때 1.5부터 시도하세요. 값을 높이면 구도도 바뀔 수 있습니다. 1로 돌리면 꺼집니다.",
    "text.spectrumAdapter": "Advanced는 강도 0에서도 어댑터를 불러올 수 있습니다.",
    "text.spectrumAuto": "DCW 자동 보정에는 보정 파일이 필요합니다.",
    "warning.dcwAutoWarmup": "Spectrum 고급 샘플러의 DCW auto에는 웜업이 최소 7단계 필요합니다. 적용하거나 실행하면 7로 조정합니다.",
    "tip.dcwLambda": "DCW correction 강도입니다.",
    "tip.dcwBand": "DCW correction에 사용할 frequency band mask입니다.",
    "tip.smcCfg": "adaptive SMC-CFG 보정을 켭니다.",
    "tip.smcAlpha": "Spectrum correction의 adaptive SMC alpha 값입니다.",
    "tip.smcLambda": "SMC-CFG lambda 강도입니다.",
    "tip.cfgpp": "Spectrum correction 노드의 CFG++ 보정을 켭니다.",
    "tip.cfgppLambda": "CFG++ lambda 강도입니다.",
    "tip.fsg": "Spectrum correction 노드의 FSG 보정을 켭니다.",
    "tip.spdScale": "SpectrumSPDKSampler에 전달할 SPD/SPEED scale 값입니다.",
    "tip.spdSigma": "SpectrumSPDKSampler에 전달할 SPD/SPEED sigma 값입니다.",
    "tip.negpipMode": "끄기는 기존 컨디셔닝을 유지합니다. 켜기는 positive/negative 컨디셔닝과 저장 CFG를 유지하며 CLIPNegPip을 적용합니다. Turbo는 negative prompt를 × -1로 결합하고 effective CFG 1을 사용합니다.",
    "tip.daveEnabled": "현재 모델용 DAVE 패치를 적용합니다. DAVE는 다양성을 조절하며 속도 최적화 기능은 아닙니다.",
    "tip.daveMask": "auto는 설치된 DAVE 노드에서 모델에 맞는 마스크를 선택합니다. Anima는 dave_alpha.npz, MOSS는 moss_dave_alpha.npz입니다.",
    "tip.daveStrength": "DAVE DC 제거 강도입니다. 기본은 0.30이며, 레이아웃 다양성 비교는 더 낮은 값부터 스윕합니다.",
    "tip.daveTau": "DAVE가 활성화되는 초기 denoising 비율입니다. 가독성을 위해 0.10 이하를 권장합니다.",
    "tip.daveStagePreset": "DAVE를 1차 생성만, 모든 샘플링 단계, 또는 사용자 지정 단계에 적용할지 선택합니다.",
    "tip.daveStageFirstPass": "DAVE를 1차 샘플링에 적용합니다.",
    "tip.daveStageHighres": "Highres가 활성화된 경우 DAVE를 Highres 샘플링에 적용합니다.",
    "tip.daveStageDetailer": "DAVE를 활성화된 Detailer 샘플링 블럭에 적용합니다.",
    "tip.daveStageUpscale": "DAVE를 최종 USDU 샘플링에 적용합니다. ResShift와 RTX VSR에서는 샘플러 패치를 사용하지 않습니다.",
    "tip.safePagStagePreset": "Safe PAG를 1차 생성만, 모든 샘플링 단계, 또는 사용자 지정 단계에 적용할지 선택합니다.",
    "tip.safePagStageFirstPass": "Safe PAG를 1차 샘플링에 적용합니다.",
    "tip.safePagStageHighres": "Highres가 활성화된 경우 Safe PAG를 Highres 샘플링에 적용합니다.",
    "tip.safePagStageDetailer": "Safe PAG를 활성화된 Detailer 샘플링 블럭에 적용합니다.",
    "tip.safePagStageUpscale": "Safe PAG를 최종 USDU 샘플링에 적용합니다. ResShift와 RTX VSR에서는 샘플러 패치를 사용하지 않습니다.",
    "tip.sageStagePreset": "SageAttention을 1차 생성만, 모든 샘플링 단계, 또는 사용자 지정 단계에 적용할지 선택합니다.",
    "tip.sageStageFirstPass": "SageAttention을 1차 샘플링에 적용합니다.",
    "tip.sageStageHighres": "Highres가 활성화된 경우 SageAttention을 Highres 샘플링에 적용합니다.",
    "tip.sageStageDetailer": "SageAttention을 활성화된 Detailer 샘플링 블럭에 적용합니다.",
    "tip.sageStageUpscale": "SageAttention을 최종 USDU 샘플링에 적용합니다. ResShift와 RTX VSR에서는 샘플러 패치를 사용하지 않습니다.",
    "tip.safePagEnabled": "내장 Easy Anima Safe PAG를 적용합니다. 외부 Safe PAG 팩이나 추가 모델 파일이 필요하지 않습니다.",
    "tip.safePagScale": "Safe PAG guidance scale입니다. 0이면 guidance 기여를 비활성화합니다.",
    "tip.safePagBlocks": "AnimaSafePAG에 전달할 transformer block 인덱스입니다. 쉼표로 여러 개를 지정합니다.",
    "tip.safePagPerturbation": "attention perturbation 혼합 강도입니다. 1.0은 hard PAG에 가장 가깝습니다.",
    "tip.safePagHeads": "선택 attention head 인덱스입니다. 비우면 모든 head를 대상으로 합니다.",
    "tip.safePagStart": "Safe PAG가 시작되는 샘플링 percent입니다.",
    "tip.safePagEnd": "Safe PAG가 끝나는 샘플링 percent입니다.",
    "tip.safePagRescale": "Safe PAG 보정 뒤 guidance를 rescale하는 양입니다.",
    "tip.safePagRescaleMode": "AnimaSafePAG에 전달할 rescale 모드입니다.",
    "tip.highresMethod": "Highres 2차 패스 전에 사용할 업스케일 방법입니다.",
    "tip.highresMultiple": "Highres 크기를 이 배수에 맞춰 보정합니다.",
    "tip.detailerPrompt": "이 블럭의 대상 영역을 찾기 위해 SAM3에 전달할 텍스트 프롬프트입니다.",
    "tip.detailerCount": "처리할 최대 감지 영역 개수입니다.",
    "tip.detailerThreshold": "SAM3 감지 threshold입니다. 높을수록 강한 감지만 남습니다.",
    "tip.detailerWildcard": "상세 설정 dialog와 공유하는 Impact Detailer wildcard 텍스트입니다.",
    "tip.detailerRefine": "MaskToSEGS 변환 전 SAM3 mask refinement 반복 수입니다.",
    "tip.detailerIndividual": "감지된 mask를 하나씩 독립 처리합니다.",
    "tip.detailerCombined": "감지된 모든 mask를 합친 SEGS 항목을 추가합니다.",
    "tip.detailerCropFactor": "감지 영역 주변 Impact MaskToSEGS crop factor입니다.",
    "tip.detailerBboxFill": "MaskToSEGS 변환 중 bounding box 영역을 채웁니다.",
    "tip.detailerDropSize": "이 크기보다 작은 감지 영역을 버립니다.",
    "tip.detailerContourFill": "detailer 샘플링 전 mask contour를 채웁니다.",
    "tip.detailerGuideSize": "inpaint crop에 사용할 Impact Detailer guide size입니다.",
    "tip.detailerMaxSize": "Impact Detailer 처리 최대 크기입니다.",
    "tip.detailerFeather": "inpaint mask 경계 feather 값입니다.",
    "tip.detailerNoiseMask": "detailer 샘플링에 noise mask를 사용합니다.",
    "tip.detailerForceInpaint": "detailer crop을 inpaint 방식으로 강제 처리합니다.",
    "tip.detailerMaskFeather": "noise mask에 추가 feather를 적용합니다.",
    "tip.detailerCycle": "이 대상에 실행할 Impact Detailer cycle 수입니다.",
    "tip.detailerAlignment": "detailer crop 크기를 정렬합니다. Anima 기본값은 홀수 crop을 피하는 32입니다.",
    "tip.detailerCheckpoint": "AiO 디테일러 단계에서 로드할 SAM3 checkpoint입니다.",
    "tip.saveEnabled": "큐 실행 중 이 출력 노드가 최종 이미지를 저장할지 정합니다.",
    "tip.saveBackend": "EasyUse 네이티브 출력은 A1111, workflow, Civitai 메타데이터를 기록합니다. Comfy SaveImage는 ComfyUI 기본 PNG 저장을 사용합니다.",
    "tip.saveFilename": "네이티브 출력 파일명 패턴입니다. %time, %basemodelname 같은 기존 토큰도 계속 지원합니다.",
    "tip.savePath": "현재 ComfyUI output 디렉터리 아래의 출력 하위 폴더입니다.",
    "tip.saveExtension": "네이티브 출력 이미지 형식입니다: PNG, JPEG, WebP.",
    "tip.saveQuality": "손실 JPEG/WebP 품질 값입니다(1~100).",
    "tip.saveLosslessWebp": "WebP 출력 선택 시 lossless WebP로 저장합니다.",
    "tip.saveOptimizePng": "PNG 출력 선택 시 PNG 최적화를 실행합니다.",
    "tip.saveCounter": "네이티브 파일명 템플릿에서 사용할 counter 값입니다.",
    "tip.saveTimeFormat": "네이티브 파일명 토큰에 사용할 strftime 형식입니다.",
    "tip.saveClipSkip": "A1111 메타데이터에 기록할 clip skip 값입니다.",
    "tip.saveEmbedWorkflow": "저장 이미지에 ComfyUI workflow를 임베드해 다시 불러올 수 있게 합니다.",
    "tip.saveWorkflowJson": "workflow JSON sidecar 파일도 같이 저장합니다.",
    "tip.savePromptMetadata": "A1111 메타데이터에 positive/negative 프롬프트를 기록합니다. 끄면 프롬프트 텍스트를 제외합니다.",
    "tip.saveCivitaiData": "기본값은 꺼짐입니다. 켜면 고정된 Civitai HTTPS API로 리소스 식별자를 추가하며, 로컬 해시는 이 옵션 없이도 저장됩니다.",
    "tip.saveEasyRemix": "해시는 유지하면서 보이는 A1111 프롬프트의 LoRA 태그를 제거하고 embedding 경로를 줄입니다.",
    "tip.saveCustom": "A1111 파라미터 줄에 추가할 사용자 메타데이터입니다.",
    "tip.artistMixMode": "prompt_data의 작가 태그를 conditioning에 혼합하는 방식을 정합니다.",
    "tip.artistMixStart": "late/scheduled artist mix 모드의 시작 percent입니다.",
    "tip.artistMixStrength": "artist mix conditioning 강도 배율입니다.",
  },
  ja: {
    "button.close": "閉じる",
    "button.cancel": "キャンセル",
    "button.apply": "適用",
    "button.torchCompileRecommend": "現在の環境に合わせて自動設定",
    "status.torchCompileLoading": "現在の環境を確認しています…",
    "status.torchCompileUnsupported": "Torch Compile の自動設定は利用できません。",
    "status.torchCompileDraftApplied": "推奨値をこのダイアログの下書きに適用しました。保存するには適用を押してください。",
    "status.torchCompileProfile": "プロファイル: {profile}",
    "status.torchCompileEnvironment": "環境: {accelerator}, VRAM {vram}",
    "status.torchCompileChange": "{field}: {current} → {recommended}",
    "status.torchCompileNoChanges": "推奨値は現在のダイアログと一致しています。",
    "status.torchCompileReason": "理由: {code}",
    "status.torchCompileWarning": "注意: {code}",
    "status.torchCompileRequestFailed": "推奨設定の取得に失敗しました: {message}",
    "tip.inputUnetDtype": "Easy Use Anima Input が diffusion model を読み込むときの weight dtype です。VRAM や速度調整が不要なら default を使います。",
    "tip.inputClipDevice": "CLIP の読み込みデバイスです。CPU は VRAM を抑えますが、プロンプトエンコードが遅くなります。",
    "tip.seedMode": "バックエンド実行完了後のシード制御です。rgthree Seed と同じ考え方で動作します。",
    "tip.kjFp16Accum": "サンプリング前に KJNodes FP16 accumulation パッチをモデルへ適用します。",
    "tip.kjSageMode": "KJNodes SageAttention の実装を選択します。disabled は attention を変更しません。",
    "tip.kjSageCompile": "選択した SageAttention パッチが対応する場合、compile 最適化への参加を許可します。",
    "tip.torchCompileEnabled": "選択したコンパイルノードを一つ適用します。初回はコンパイルにより時間がかかる場合があります。",
    "field.compileProvider": "コンパイルノード",
    "tip.torchCompileProvider": "詳細設定は KJNodes、固定のブロック別設定は Anima Block Compile を選びます。コンパイラは一つだけ適用します。",
    "info.animaBlockCompile": "Anima Block Compile の既定値を使います。動的 VRAM とコンパイラの可用性はそのノードが管理します。",
    "info.mossCompileRuntime": "ComfyUI v0.42.1 のテストでは、MOSS INT8/ConvRot の attention と fused-linear カーネルは Spectrum 無効時も Inductor で失敗しました。コンパイルノードの導入だけでは、チェックポイントと実行環境の互換性は保証されません。",
    "moss.section": "MOSS 専用設定",
    "moss.slg.mode": "Skip Layer Guidance (SLG)",
    "moss.slg.off": "無効",
    "moss.slg.uncond": "Uncond（ネガティブ分岐）",
    "moss.slg.standard": "Standard（追加 forward）",
    "moss.slg.hint": "Uncond はネガティブ分岐だけを変更します。Standard は forward を追加し、公式推奨区間は 0.01–1 です。適用ステージは詳細設定で選択してください。",
    "moss.slg.advanced": "SLG 詳細設定",
    "moss.slg.layers": "ブロック番号（0 始まり、カンマ区切り）",
    "moss.slg.scale": "SLG 強度",
    "moss.slg.start": "開始割合",
    "moss.slg.end": "終了割合",
    "moss.stage.first_pass": "初回生成",
    "moss.stage.highres": "Highres",
    "moss.stage.detailer": "Detailer",
    "moss.stage.upscale": "アップスケール",
    "moss.prompt.routing": "通常入力用です。MOSS Studio 接続時は Studio の配置と各欄の PE が優先されます。",
    "moss.prompt.mode": "プロンプトモード",
    "moss.prompt.original": "元のプロンプト",
    "moss.prompt.enhance": "テキストプロンプト拡張",
    "moss.prompt.layout": "Layout JSON",
    "moss.prompt.cost": "拡張は読み込んだ MOSS CLIP で追加のテキスト推論を実行し、結果をメタデータに記録します。MOSS のテキスト条件は最大4096トークンで、生成トークン上限とは別の設定です。",
    "moss.prompt.advanced": "テキスト生成の詳細設定",
    "moss.prompt.max_length": "最大生成トークン数",
    "moss.prompt.temperature": "Temperature",
    "moss.prompt.top_k": "Top K",
    "moss.prompt.top_p": "Top P",
    "moss.prompt.min_p": "Min P",
    "moss.prompt.repetition_penalty": "繰り返しペナルティ",
    "moss.prompt.seed": "テキスト生成シード（uint64）",
    "moss.prompt.layoutHint": "summary.caption と items の label、caption、bbox [y1,x1,y2,x2] を使います。例は 1024×1024 の中心を原点とする絶対座標で、自動拡縮しません。空欄なら入力プロンプトの JSON を使います。元のプロンプトモードでも Layout JSON を直接入力できます。",
    "moss.prompt.layoutJson": "Layout JSON",
    "status.compileProviderUnavailable": "コンパイルノード {provider} は利用できません ({status})。保存設定は保持されます。",
    "section.torchCompile": "ブロックコンパイル",
    "section.optimization": "最適化",
    "tip.torchCompileBackend": "KJNodes 経由で torch.compile に渡す backend です。",
    "tip.torchCompileFullgraph": "fullgraph compile を要求します。モデル経路が安定している場合のみ使用してください。",
    "tip.torchCompileMode": "torch.compile の調整プロファイルです。max-autotune は後続実行を速くできますが compile 時間が増えます。",
    "tip.torchCompileDynamic": "torch.compile に渡す dynamic shape 設定です。",
    "tip.torchCompileBlocks": "モデル全体ではなく transformer block のみを compile します。",
    "tip.torchCompileCache": "compile ノードが使う Torch Dynamo cache size limit です。",
    "tip.torchCompileDebug": "compile cache の確認用に KJNodes debug compile keys を有効化します。",
    "tip.torchCompileVram": "有効時、compiled model 実行中の ComfyUI dynamic VRAM 処理を無効化します。",
    "tip.samplerBackend": "一回目の実行経路を選択します。Advanced Options で選んだ model patch は、この backend 実行前に適用されます。SPD/SPEED は Euler 専用のため、sampler は内部で euler に正規化されます。",
    "warning.optionalDependencyMissing": "{backend} を使用するには、未インストールの {pack} が必要です。",
    "info.optionalDependency.title": "EasyUseAnima AiO 依存関係が必要です",
    "tip.modMode": "Mod Guidance を prompt_data に従わせるか、強制有効または無効にするかを選択します。",
    "tip.modProfile": "Anima Mod Guidance の layer profile です。off は prompt_data が有効でも Mod Guidance を無効化します。",
    "tip.modAdapter": "Spectrum Mod Guidance に渡す adapter です。auto-download default は node pack の既定 adapter を使います。",
    "tip.modW": "統合 Spectrum sampler に渡す Mod Guidance の主強度です。",
    "tip.modStartLayer": "Mod Guidance を適用する最初の transformer layer です。",
    "tip.modEndLayer": "Mod Guidance を適用する最後の transformer layer です。",
    "tip.modTaper": "Mod Guidance をフェードする taper layer 数です。",
    "tip.modTaperScale": "taper 区間に適用する強度スケールです。",
    "tip.modFinalW": "最終 layer の Mod Guidance 強度 override です。",
    "tip.spectrumEnabled": "Comfy KSampler mode でサンプリング前に DiT Spectrum Patch を適用します。統合 Spectrum mode は専用の Spectrum 設定を使います。",
    "tip.spectrumWindow": "DiTSpectrumPatchAdvanced または SpectrumKSamplerAdvanced の window size です。",
    "tip.spectrumFlex": "Spectrum forecast sampling の flexible window 比率です。",
    "tip.spectrumWarmup": "Spectrum forecast 補正を開始する前の warmup step 数です。",
    "tip.spectrumTail": "スケジュール末尾で実 sampler step として残す step 数です。",
    "tip.spectrumBlend": "forecast と実 sampling 動作の blend weight です。",
    "tip.spectrumCheby": "Spectrum forecast 経路で使う Chebyshev polynomial degree です。",
    "tip.spectrumRidge": "Spectrum forecast fitting の ridge regularization lambda です。",
    "tip.spectrumCompat": "Spectrum patch の互換性ポリシーです。混在構成では conservative が最も安全です。",
    "tip.correctionsEnabled": "DCW、SMC-CFG、CFG++、FSG などの Spectrum 高度補正を有効化します。",
    "tip.dcwMode": "Auto には自動補正器が必要です。利用できない場合、Spectrum は手動補正を使用することがあります。",
    "text.xattnGain": "強度",
    "text.xattnBand": "最小 σ",
    "text.xattnNorm": "正規化",
    "text.xattnAmount": "正規化の強さ",
    "text.xattnNeutral": "1× (オフ)",
    "text.xattnHint": "小物が抜けるときは 1.5 を試してください。構図も変わることがあります。1 でオフになります。",
    "text.spectrumAdapter": "Advanced は強度 0 でもアダプターを読み込む場合があります。",
    "text.spectrumAuto": "自動 DCW には補正ファイルが必要です。",
    "warning.dcwAutoWarmup": "Spectrum Advanced の DCW auto ではウォームアップが最低 7 ステップ必要です。適用または実行時に 7 に調整します。",
    "tip.dcwLambda": "DCW correction の強度です。",
    "tip.dcwBand": "DCW correction で使う frequency band mask です。",
    "tip.smcCfg": "adaptive SMC-CFG 補正を有効化します。",
    "tip.smcAlpha": "Spectrum correction の adaptive SMC alpha 値です。",
    "tip.smcLambda": "SMC-CFG lambda 強度です。",
    "tip.cfgpp": "Spectrum correction node の CFG++ 補正を有効化します。",
    "tip.cfgppLambda": "CFG++ lambda 強度です。",
    "tip.fsg": "Spectrum correction node の FSG 補正を有効化します。",
    "tip.spdScale": "SpectrumSPDKSampler に渡す SPD/SPEED scale 値です。",
    "tip.spdSigma": "SpectrumSPDKSampler に渡す SPD/SPEED sigma 値です。",
    "tip.negpipMode": "オフは既存の conditioning を維持します。オンは positive/negative conditioning と保存 CFG を保ったまま CLIPNegPip を適用します。Turbo は negative prompt を × -1 で結合し、実行時 CFG 1 を使用します。",
    "tip.daveEnabled": "モデルに対応する DAVE を適用します。多様性を調整する機能で、速度最適化ではありません。",
    "tip.daveMask": "auto はモデル対応マスクを選択します。Anima は dave_alpha.npz、MOSS は moss_dave_alpha.npz です。",
    "tip.daveStrength": "DAVE の DC 除去量です。既定は 0.30、レイアウト多様性の比較は低めの値から始めます。",
    "tip.daveTau": "DAVE が有効になる初期 denoising 比率です。可読性のため 0.10 以下を推奨します。",
    "tip.daveStagePreset": "DAVE を first pass のみ、すべての sampling stage、またはカスタム stage に適用します。",
    "tip.daveStageFirstPass": "DAVE を最初の sampling pass に適用します。",
    "tip.daveStageHighres": "Highres が有効な場合、DAVE を Highres sampling に適用します。",
    "tip.daveStageDetailer": "DAVE を有効な Detailer sampling block に適用します。",
    "tip.daveStageUpscale": "DAVE を最終 USDU sampling に適用します。ResShift と RTX VSR ではサンプラーのパッチを使いません。",
    "tip.safePagStagePreset": "Safe PAG を first pass のみ、すべての sampling stage、またはカスタム stage に適用します。",
    "tip.safePagStageFirstPass": "Safe PAG を最初の sampling pass に適用します。",
    "tip.safePagStageHighres": "Highres が有効な場合、Safe PAG を Highres sampling に適用します。",
    "tip.safePagStageDetailer": "Safe PAG を有効な Detailer sampling block に適用します。",
    "tip.safePagStageUpscale": "Safe PAG を最終 USDU sampling に適用します。ResShift と RTX VSR ではサンプラーのパッチを使いません。",
    "tip.sageStagePreset": "SageAttention を first pass のみ、すべての sampling stage、またはカスタム stage に適用します。",
    "tip.sageStageFirstPass": "SageAttention を最初の sampling pass に適用します。",
    "tip.sageStageHighres": "Highres が有効な場合、SageAttention を Highres sampling に適用します。",
    "tip.sageStageDetailer": "SageAttention を有効な Detailer sampling block に適用します。",
    "tip.sageStageUpscale": "SageAttention を最終 USDU sampling に適用します。ResShift と RTX VSR ではサンプラーのパッチを使いません。",
    "tip.highresMethod": "Highres 二回目パス前に使う upscaler 方式です。",
    "tip.highresMultiple": "Highres の寸法をこの倍数に揃えます。",
    "tip.detailerPrompt": "この block の対象領域を検出するため SAM3 に渡す text prompt です。",
    "tip.detailerCount": "処理する検出領域の最大数です。",
    "tip.detailerThreshold": "SAM3 検出 threshold です。高いほど強い検出だけを残します。",
    "tip.detailerRefine": "MaskToSEGS 変換前の SAM3 mask refinement 回数です。",
    "tip.detailerIndividual": "検出 mask を個別に処理します。",
    "tip.detailerCombined": "検出 mask 全体を結合した SEGS を追加します。",
    "tip.detailerCropFactor": "検出領域周辺の Impact MaskToSEGS crop factor です。",
    "tip.detailerBboxFill": "MaskToSEGS 変換時に bounding box 領域を塗りつぶします。",
    "tip.detailerDropSize": "このサイズ未満の検出領域を破棄します。",
    "tip.detailerContourFill": "detailer sampling 前に mask contour を塗りつぶします。",
    "tip.detailerGuideSize": "inpaint crop に使う Impact Detailer guide size です。",
    "tip.detailerMaxSize": "Impact Detailer の最大処理サイズです。",
    "tip.detailerFeather": "inpaint mask 境界の feather 量です。",
    "tip.detailerNoiseMask": "detailer sampling に noise mask を使用します。",
    "tip.detailerForceInpaint": "detailer crop を inpaint 処理に強制します。",
    "tip.detailerMaskFeather": "noise mask に追加 feather を適用します。",
    "tip.detailerCycle": "この対象で実行する Impact Detailer cycle 数です。",
    "tip.detailerAlignment": "detailer crop size を整列します。Anima 既定は奇数 crop を避ける 32 です。",
    "tip.detailerCheckpoint": "AiO detailer stage で読み込む SAM3 checkpoint です。",
    "tip.saveEnabled": "キュー実行中、この出力 node が最終画像を保存するかを制御します。",
    "tip.saveBackend": "EasyUse ネイティブ出力は A1111、workflow、Civitai metadata を保存します。Comfy SaveImage は標準 PNG 保存を使います。",
    "tip.saveFilename": "ネイティブ出力の filename pattern です。%time や %basemodelname など従来の token も使えます。",
    "tip.savePath": "現在の ComfyUI output directory 配下の出力 subfolder です。",
    "tip.saveExtension": "ネイティブ出力形式です: PNG、JPEG、WebP。",
    "tip.saveQuality": "lossy JPEG/WebP の quality 値です（1〜100）。",
    "tip.saveLosslessWebp": "WebP 出力時に lossless WebP で保存します。",
    "tip.saveOptimizePng": "PNG 出力時に PNG optimization を実行します。",
    "tip.saveCounter": "ネイティブ filename template で使う counter 値です。",
    "tip.saveTimeFormat": "ネイティブ filename token に使う strftime 形式です。",
    "tip.saveClipSkip": "A1111 metadata に記録する clip skip 値です。",
    "tip.saveEmbedWorkflow": "保存画像に ComfyUI workflow を埋め込み、再読み込み可能にします。",
    "tip.saveWorkflowJson": "workflow JSON sidecar も保存します。",
    "tip.savePromptMetadata": "A1111 metadata に positive/negative prompt を記録します。無効にすると prompt text を除外します。",
    "tip.saveCivitaiData": "初期値はオフです。有効にすると固定 Civitai HTTPS API から resource identifier を追加します。local hash はこの設定なしでも保存されます。",
    "tip.saveEasyRemix": "hash を保持したまま、表示用 A1111 prompt から LoRA tag を除き embedding path を短縮します。",
    "tip.saveCustom": "A1111 parameter 行に追加する custom metadata です。",
    "tip.artistMixMode": "prompt_data の artist tags を conditioning に混合する方式です。",
    "tip.artistMixStart": "late/scheduled artist mix mode の開始 percent です。",
    "tip.artistMixStrength": "artist mix conditioning の強度倍率です。",
  },
  zh: {
    "button.close": "关闭",
    "button.cancel": "取消",
    "button.apply": "应用",
    "button.torchCompileRecommend": "根据当前环境自动设置",
    "status.torchCompileLoading": "正在检查当前环境…",
    "status.torchCompileUnsupported": "无法使用 Torch Compile 自动设置。",
    "status.torchCompileDraftApplied": "推荐值已应用到此对话框草稿。请点击应用以保存。",
    "status.torchCompileProfile": "配置: {profile}",
    "status.torchCompileEnvironment": "环境: {accelerator}, VRAM {vram}",
    "status.torchCompileChange": "{field}: {current} → {recommended}",
    "status.torchCompileNoChanges": "推荐值已与当前对话框一致。",
    "status.torchCompileReason": "原因: {code}",
    "status.torchCompileWarning": "注意: {code}",
    "status.torchCompileRequestFailed": "推荐请求失败: {message}",
    "tip.inputUnetDtype": "Easy Use Anima Input 加载 diffusion model 时使用的 weight dtype。除非需要显存或速度调优，否则保持 default。",
    "tip.inputClipDevice": "CLIP 加载设备。CPU 可减少显存占用，但会降低提示词编码速度。",
    "tip.seedMode": "后端执行完成后的种子控制方式，行为与 rgthree Seed 控件一致。",
    "tip.kjFp16Accum": "采样前对模型应用 KJNodes FP16 accumulation patch。",
    "tip.kjSageMode": "选择 KJNodes SageAttention patch 实现。disabled 不改变 attention。",
    "tip.kjSageCompile": "所选 SageAttention patch 支持时，允许参与 compile 优化。",
    "tip.torchCompileEnabled": "采样前应用所选的一种编译节点。首次运行可能因编译而较慢。",
    "field.compileProvider": "编译节点",
    "tip.torchCompileProvider": "选择 KJNodes 使用高级设置，或选择 Anima Block Compile 使用固定的分块默认值。只应用一种编译器。",
    "info.animaBlockCompile": "使用 Anima Block Compile 的默认值，动态 VRAM 及编译器可用性由该节点管理。",
    "info.mossCompileRuntime": "在 ComfyUI v0.42.1 测试中，MOSS INT8/ConvRot 的 attention 和 fused-linear 内核即使关闭 Spectrum 也会在 Inductor 中失败。已安装编译节点不代表它与所用检查点和运行环境兼容。",
    "moss.section": "MOSS 专用设置",
    "moss.slg.mode": "Skip Layer Guidance (SLG)",
    "moss.slg.off": "关闭",
    "moss.slg.uncond": "Uncond（负面分支）",
    "moss.slg.standard": "Standard（额外 forward）",
    "moss.slg.hint": "Uncond 仅修改负面分支。Standard 会增加一次 forward，官方推荐区间为 0.01–1。请在高级设置中选择应用的采样阶段。",
    "moss.slg.advanced": "SLG 高级设置",
    "moss.slg.layers": "模块索引（从 0 开始，逗号分隔）",
    "moss.slg.scale": "SLG 强度",
    "moss.slg.start": "开始比例",
    "moss.slg.end": "结束比例",
    "moss.stage.first_pass": "首次生成",
    "moss.stage.highres": "Highres",
    "moss.stage.detailer": "细节修复",
    "moss.stage.upscale": "放大",
    "moss.prompt.routing": "仅适用于普通输入。连接 MOSS Studio 时优先使用其布局和各栏的 PE 选择。",
    "moss.prompt.mode": "提示词模式",
    "moss.prompt.original": "原始提示词",
    "moss.prompt.enhance": "扩展文本提示词",
    "moss.prompt.layout": "Layout JSON",
    "moss.prompt.cost": "扩展会使用已加载的 MOSS CLIP 进行额外文本推理，并将结果记录在元数据中。MOSS 文本条件最多支持4096个 token，与生成 token 上限是不同的设置。",
    "moss.prompt.advanced": "文本生成高级设置",
    "moss.prompt.max_length": "最大生成 token 数",
    "moss.prompt.temperature": "Temperature",
    "moss.prompt.top_k": "Top K",
    "moss.prompt.top_p": "Top P",
    "moss.prompt.min_p": "Min P",
    "moss.prompt.repetition_penalty": "重复惩罚",
    "moss.prompt.seed": "文本生成种子（uint64）",
    "moss.prompt.layoutHint": "使用 summary.caption 及 items 中的 label、caption、bbox [y1,x1,y2,x2]。示例使用以 1024×1024 画布中心为原点的绝对坐标，不会自动缩放。留空则使用输入提示词中的 JSON。原始模式也可直接输入 Layout JSON。",
    "moss.prompt.layoutJson": "Layout JSON",
    "status.compileProviderUnavailable": "编译节点 {provider} 不可用（{status}），已保存设置会保留。",
    "section.torchCompile": "分块编译",
    "section.optimization": "优化",
    "tip.torchCompileBackend": "通过 KJNodes 传给 torch.compile 的 backend。",
    "tip.torchCompileFullgraph": "请求 fullgraph compile。仅在模型路径足够稳定时使用。",
    "tip.torchCompileMode": "torch.compile 调优配置。max-autotune 可加速后续运行，但会增加编译时间。",
    "tip.torchCompileDynamic": "传给 torch.compile 的 dynamic shape 设置。",
    "tip.torchCompileBlocks": "只编译 transformer blocks，而不是整个模型包装。",
    "tip.torchCompileCache": "compile 节点使用的 Torch Dynamo cache size limit。",
    "tip.torchCompileDebug": "启用 KJNodes debug compile keys，用于排查 compile cache 行为。",
    "tip.torchCompileVram": "启用后，在 compiled model 执行期间关闭 ComfyUI dynamic VRAM 处理。",
    "tip.samplerBackend": "选择第一次采样的实际执行路径。Advanced Options 中选择的 model patch 会在此 backend 执行前应用。SPD/SPEED 仅支持 Euler，因此内部 sampler 会规范化为 euler。",
    "warning.optionalDependencyMissing": "使用 {backend} 需要尚未安装的 {pack}。",
    "info.optionalDependency.title": "EasyUseAnima AiO 需要依赖项",
    "tip.modMode": "选择 Mod Guidance 跟随 prompt_data、强制开启或关闭。",
    "tip.modProfile": "Anima Mod Guidance layer profile。off 会禁用 Mod Guidance，即使 prompt_data 要求启用。",
    "tip.modAdapter": "传给 Spectrum Mod Guidance 的 adapter。auto-download default 使用节点包默认 adapter。",
    "tip.modW": "传给集成 Spectrum sampler 的 Mod Guidance 主强度。",
    "tip.modStartLayer": "Mod Guidance 影响的第一个 transformer layer。",
    "tip.modEndLayer": "Mod Guidance 影响的最后一个 transformer layer。",
    "tip.modTaper": "Mod Guidance 渐隐使用的 taper layer 数。",
    "tip.modTaperScale": "taper 区间的强度倍率。",
    "tip.modFinalW": "最终 layer 的 Mod Guidance 强度 override。",
    "tip.spectrumEnabled": "在 Comfy KSampler mode 中，采样前应用 DiT Spectrum Patch。集成 Spectrum mode 使用自己的 Spectrum 设置。",
    "tip.spectrumWindow": "DiTSpectrumPatchAdvanced 或 SpectrumKSamplerAdvanced 的 window size。",
    "tip.spectrumFlex": "Spectrum forecast sampling 的 flexible window 比例。",
    "tip.spectrumWarmup": "Spectrum forecast correction 开始前的 warmup step 数。",
    "tip.spectrumTail": "调度末尾保留为实际 sampler step 的步数。",
    "tip.spectrumBlend": "forecast 与实际 sampling 行为的 blend weight。",
    "tip.spectrumCheby": "Spectrum forecast 路径使用的 Chebyshev polynomial degree。",
    "tip.spectrumRidge": "Spectrum forecast fitting 的 ridge regularization lambda。",
    "tip.spectrumCompat": "Spectrum patch 兼容策略。混合采样器配置中 conservative 最安全。",
    "tip.correctionsEnabled": "启用 DCW、SMC-CFG、CFG++、FSG 等 Spectrum 高级校正。",
    "tip.dcwMode": "Auto 需要自动校准器。不可用时，Spectrum 可能改用手动校正。",
    "text.xattnGain": "强度",
    "text.xattnBand": "最低 σ",
    "text.xattnNorm": "归一化",
    "text.xattnAmount": "归一化强度",
    "text.xattnNeutral": "1× (关闭)",
    "text.xattnHint": "遗漏物品时可尝试 1.5。更高的值也可能改变构图。设为 1 即可关闭。",
    "text.spectrumAdapter": "即使强度为 0，Advanced 也可能加载适配器。",
    "text.spectrumAuto": "自动 DCW 需要校准文件。",
    "warning.dcwAutoWarmup": "Spectrum 高级采样器的 DCW auto 至少需要 7 步预热。应用或运行时将调至 7 步。",
    "tip.dcwLambda": "DCW correction 强度。",
    "tip.dcwBand": "DCW correction 使用的 frequency band mask。",
    "tip.smcCfg": "启用 adaptive SMC-CFG correction。",
    "tip.smcAlpha": "Spectrum correction 的 adaptive SMC alpha 值。",
    "tip.smcLambda": "SMC-CFG lambda 强度。",
    "tip.cfgpp": "启用 Spectrum correction node 的 CFG++ correction。",
    "tip.cfgppLambda": "CFG++ lambda 强度。",
    "tip.fsg": "启用 Spectrum correction node 的 FSG correction。",
    "tip.spdScale": "传给 SpectrumSPDKSampler 的 SPD/SPEED scale 值。",
    "tip.spdSigma": "传给 SpectrumSPDKSampler 的 SPD/SPEED sigma 值。",
    "tip.negpipMode": "关闭时保持现有 conditioning。开启时应用 CLIPNegPip，并保留 positive/negative conditioning 和已保存 CFG。Turbo 将 negative prompt 按 × -1 合并，并使用 effective CFG 1。",
    "tip.daveEnabled": "应用适合当前模型的 DAVE。它用于调整多样性，并非速度优化。",
    "tip.daveMask": "auto 自动选择对应模型的蒙版：Anima 使用 dave_alpha.npz，MOSS 使用 moss_dave_alpha.npz。",
    "tip.daveStrength": "DAVE DC removal 强度。默认 0.30；比较布局多样性时先从较低值扫起。",
    "tip.daveTau": "DAVE 生效的早期 denoising 比例。为保持可读性，建议不超过 0.10。",
    "tip.daveStagePreset": "选择 DAVE 仅用于第一次生成、所有采样阶段或自定义阶段。",
    "tip.daveStageFirstPass": "将 DAVE 应用于第一次采样。",
    "tip.daveStageHighres": "启用 Highres 时，将 DAVE 应用于 Highres 采样。",
    "tip.daveStageDetailer": "将 DAVE 应用于已启用的 Detailer 采样块。",
    "tip.daveStageUpscale": "将 DAVE 应用于最终 USDU 采样。ResShift 和 RTX VSR 不使用采样器补丁。",
    "tip.safePagStagePreset": "选择 Safe PAG 仅用于第一次生成、所有采样阶段或自定义阶段。",
    "tip.safePagStageFirstPass": "将 Safe PAG 应用于第一次采样。",
    "tip.safePagStageHighres": "启用 Highres 时，将 Safe PAG 应用于 Highres 采样。",
    "tip.safePagStageDetailer": "将 Safe PAG 应用于已启用的 Detailer 采样块。",
    "tip.safePagStageUpscale": "将 Safe PAG 应用于最终 USDU 采样。ResShift 和 RTX VSR 不使用采样器补丁。",
    "tip.sageStagePreset": "选择 SageAttention 仅用于第一次生成、所有采样阶段或自定义阶段。",
    "tip.sageStageFirstPass": "将 SageAttention 应用于第一次采样。",
    "tip.sageStageHighres": "启用 Highres 时，将 SageAttention 应用于 Highres 采样。",
    "tip.sageStageDetailer": "将 SageAttention 应用于已启用的 Detailer 采样块。",
    "tip.sageStageUpscale": "将 SageAttention 应用于最终 USDU 采样。ResShift 和 RTX VSR 不使用采样器补丁。",
    "tip.highresMethod": "Highres 第二次采样前使用的放大方法。",
    "tip.highresMultiple": "将 Highres 尺寸对齐到该倍数。",
    "tip.detailerPrompt": "传给 SAM3 的文本提示词，用于检测此 block 的目标区域。",
    "tip.detailerCount": "要处理的最大检测区域数。",
    "tip.detailerThreshold": "SAM3 检测 threshold。越高只保留越强的检测。",
    "tip.detailerRefine": "MaskToSEGS 转换前的 SAM3 mask refinement 次数。",
    "tip.detailerIndividual": "单独处理检测到的每个 mask。",
    "tip.detailerCombined": "添加由所有检测 mask 合并得到的 SEGS。",
    "tip.detailerCropFactor": "检测区域周围的 Impact MaskToSEGS crop factor。",
    "tip.detailerBboxFill": "MaskToSEGS 转换时填充 bounding box 区域。",
    "tip.detailerDropSize": "丢弃小于此尺寸的检测区域。",
    "tip.detailerContourFill": "detailer sampling 前填充 mask contour。",
    "tip.detailerGuideSize": "inpaint crop 使用的 Impact Detailer guide size。",
    "tip.detailerMaxSize": "Impact Detailer 最大处理尺寸。",
    "tip.detailerFeather": "inpaint mask 边缘 feather 值。",
    "tip.detailerNoiseMask": "detailer sampling 使用 noise mask。",
    "tip.detailerForceInpaint": "强制 detailer crop 使用 inpaint 行为。",
    "tip.detailerMaskFeather": "对 noise mask 应用额外 feather。",
    "tip.detailerCycle": "此目标运行的 Impact Detailer cycle 数。",
    "tip.detailerAlignment": "对齐 detailer crop size。Anima 默认 32，用于避免异常 crop 尺寸。",
    "tip.detailerCheckpoint": "AiO detailer stage 加载的 SAM3 checkpoint。",
    "tip.saveEnabled": "控制此输出节点在排队执行时是否保存最终图像。",
    "tip.saveBackend": "EasyUse 原生输出保存 A1111、workflow 和 Civitai 元数据。Comfy SaveImage 使用内置 PNG 保存。",
    "tip.saveFilename": "原生输出文件名 pattern。继续支持 %time、%basemodelname 等旧 token。",
    "tip.savePath": "当前 ComfyUI output 目录下的输出子文件夹。",
    "tip.saveExtension": "原生输出格式：PNG、JPEG、WebP。",
    "tip.saveQuality": "有损 JPEG/WebP 的 quality 值（1~100）。",
    "tip.saveLosslessWebp": "选择 WebP 输出时保存为 lossless WebP。",
    "tip.saveOptimizePng": "选择 PNG 输出时运行 PNG optimization。",
    "tip.saveCounter": "原生文件名模板使用的 counter 值。",
    "tip.saveTimeFormat": "原生文件名 token 使用的 strftime 格式。",
    "tip.saveClipSkip": "写入 A1111 元数据的 clip skip 值。",
    "tip.saveEmbedWorkflow": "将 ComfyUI workflow 嵌入保存图像，便于重新加载。",
    "tip.saveWorkflowJson": "同时保存 workflow JSON sidecar 文件。",
    "tip.savePromptMetadata": "将 positive/negative prompt 写入 A1111 元数据。关闭后不写入 prompt text。",
    "tip.saveCivitaiData": "默认关闭。启用后通过固定的 Civitai HTTPS API 添加资源标识；本地哈希无需启用此选项也会保存。",
    "tip.saveEasyRemix": "保留哈希，同时从可见的 A1111 prompt 中移除 LoRA tag 并缩短 embedding path。",
    "tip.saveCustom": "追加到 A1111 parameter 行的自定义元数据。",
    "tip.artistMixMode": "控制如何将 prompt_data 的 artist tags 混入 conditioning。",
    "tip.artistMixStart": "late/scheduled artist mix mode 的 start percent。",
    "tip.artistMixStrength": "artist mix conditioning 强度倍率。",
  },
};

for (const [language, entries] of Object.entries(AIO_TOOLTIP_TEXT)) {
  AIO_TEXT[language] = {
    ...AIO_TEXT.en,
    ...(AIO_TEXT[language] || {}),
    ...entries,
  };
}

const AIO_FIELD_TOOLTIP_KEYS = {
  "UNET weight dtype": "tip.inputUnetDtype",
  "CLIP device": "tip.inputClipDevice",
  "Seed": "tip.seed",
  "Seed mode": "tip.seedMode",
  "Steps": "tip.steps",
  "CFG": "tip.cfg",
  "AuraFlow shift": "tip.shift",
  "Denoise": "tip.denoise",
  "KJNodes FP16 accum": "tip.kjFp16Accum",
  "Mode": "tip.samplerBackend",
  "Allow compile": "tip.kjSageCompile",
  "Use Torch compile": "tip.torchCompileEnabled",
  "Backend": "tip.saveBackend",
  "Fullgraph": "tip.torchCompileFullgraph",
  "Dynamic": "tip.torchCompileDynamic",
  "Transformer blocks only": "tip.torchCompileBlocks",
  "Dynamo cache limit": "tip.torchCompileCache",
  "Debug keys": "tip.torchCompileDebug",
  "Disable dynamic VRAM": "tip.torchCompileVram",
  "Sampler": "tip.sampler",
  "Scheduler": "tip.scheduler",
  "Profile": "tip.modProfile",
  "Adapter": "tip.modAdapter",
  "Mod W": "tip.modW",
  "Start layer": "tip.modStartLayer",
  "End layer": "tip.modEndLayer",
  "Taper": "tip.modTaper",
  "Taper scale": "tip.modTaperScale",
  "Final W": "tip.modFinalW",
  "Block name": "tip.detailerName",
  "Use Spectrum patch": "tip.spectrumEnabled",
  "Spectrum patch": "tip.spectrumEnabled",
  "Window size": "tip.spectrumWindow",
  "Flex window": "tip.spectrumFlex",
  "Warmup steps": "tip.spectrumWarmup",
  "Warmup": "tip.spectrumWarmup",
  "Tail actual": "tip.spectrumTail",
  "Blend W": "tip.spectrumBlend",
  "Cheby degree": "tip.spectrumCheby",
  "Cheby": "tip.spectrumCheby",
  "Ridge lambda": "tip.spectrumRidge",
  "Compat policy": "tip.spectrumCompat",
  "Compat": "tip.spectrumCompat",
  "Use corrections": "tip.correctionsEnabled",
  "DCW mode": "tip.dcwMode",
  "DCW lambda": "tip.dcwLambda",
  "DCW band": "tip.dcwBand",
  "SMC-CFG": "tip.smcCfg",
  "SMC alpha": "tip.smcAlpha",
  "SMC lambda": "tip.smcLambda",
  "CFG++": "tip.cfgpp",
  "CFG++ lambda": "tip.cfgppLambda",
  "FSG": "tip.fsg",
  "Scale": "tip.spdScale",
  "Sigma": "tip.spdSigma",
  "NegPip": "tip.negpipMode",
  "Use DAVE": "tip.daveEnabled",
  "Mask": "tip.daveMask",
  "DAVE strength": "tip.daveStrength",
  "DAVE tau": "tip.daveTau",
  "Use Safe PAG": "tip.safePagEnabled",
  "Safe PAG scale": "tip.safePagScale",
  "Safe PAG blocks": "tip.safePagBlocks",
  "PAG perturbation": "tip.safePagPerturbation",
  "PAG heads": "tip.safePagHeads",
  "PAG start percent": "tip.safePagStart",
  "PAG end percent": "tip.safePagEnd",
  "PAG rescale": "tip.safePagRescale",
  "PAG rescale mode": "tip.safePagRescaleMode",
  "Enable highres": "tip.highresEnabled",
  "Enable upscale": "tip.upscaleEnabled",
  "Enable postprocess": "tip.postprocessEnabled",
  "Scale by": "tip.highresScale",
  "Upscale backend": "tip.upscaleBackend",
  "Upscale model": "tip.usduUpscaleModel",
  "Auto tile size": "tip.usduAutoTile",
  "Auto tile target": "tip.usduAutoTile",
  "Auto tile min": "tip.usduAutoTile",
  "Auto tile max": "tip.usduAutoTile",
  "USDU prompt": "tip.usduPrompt",
  "Fit final size": "tip.finalFit",
  "Fit by": "tip.finalFit",
  "Max megapixels": "tip.finalFit",
  "Fit method": "tip.finalFit",
  "Tile width": "tip.usduTile",
  "Tile height": "tip.usduTile",
  "Mask blur": "tip.usduTile",
  "Tile padding": "tip.usduTile",
  "Seam fix": "tip.usduSeam",
  "Seam denoise": "tip.usduSeam",
  "Seam width": "tip.usduSeam",
  "Seam mask blur": "tip.usduSeam",
  "Seam padding": "tip.usduSeam",
  "Force uniform tiles": "tip.usduTile",
  "Tiled decode": "tip.usduTile",
  "Tile batch": "tip.resshiftTiling",
  "Student": "tip.resshiftStudent",
  "Dtype": "tip.resshiftDtype",
  "Chop": "tip.resshiftTiling",
  "Overlap": "tip.resshiftTiling",
  "Method": "tip.highresMethod",
  "Multiple": "tip.highresMultiple",
  "Max long edge": "tip.highresMaxEdge",
  "Follow main sampler": "tip.highresFollow",
  "Enable": "tip.detailerBlock",
  "Prompt": "tip.detailerPrompt",
  "Count": "tip.detailerCount",
  "Threshold": "tip.detailerThreshold",
  "Refine": "tip.detailerRefine",
  "Individual": "tip.detailerIndividual",
  "Combined": "tip.detailerCombined",
  "Crop factor": "tip.detailerCropFactor",
  "BBox fill": "tip.detailerBboxFill",
  "Drop size": "tip.detailerDropSize",
  "Contour fill": "tip.detailerContourFill",
  "Guide size": "tip.detailerGuideSize",
  "Max size": "tip.detailerMaxSize",
  "Feather": "tip.detailerFeather",
  "Noise mask": "tip.detailerNoiseMask",
  "Force inpaint": "tip.detailerForceInpaint",
  "Mask feather": "tip.detailerMaskFeather",
  "Cycle": "tip.detailerCycle",
  "Alignment": "tip.detailerAlignment",
  "Enable detailer": "tip.detailerEnabled",
  "SAM3 checkpoint": "tip.detailerCheckpoint",
  "Save image": "tip.saveEnabled",
  "Filename": "tip.saveFilename",
  "Path": "tip.savePath",
  "Extension": "tip.saveExtension",
  "JPEG/WebP quality": "tip.saveQuality",
  "Lossless WebP": "tip.saveLosslessWebp",
  "Optimize PNG": "tip.saveOptimizePng",
  "Counter": "tip.saveCounter",
  "Time format": "tip.saveTimeFormat",
  "Clip skip": "tip.saveClipSkip",
  "Embed workflow": "tip.saveEmbedWorkflow",
  "Workflow JSON": "tip.saveWorkflowJson",
  "Save prompt metadata": "tip.savePromptMetadata",
  "Civitai data": "tip.saveCivitaiData",
  "Easy remix": "tip.saveEasyRemix",
  "Custom metadata": "tip.saveCustom",
  "Start": "tip.artistMixStart",
  "Strength": "tip.artistMixStrength",
};

const AIO_STATIC_TEXT_KEYS = {
  "Easy Use Anima Input Settings": "dialog.input.title",
  "Advanced resource options are saved internally with the workflow.": "dialog.input.subtitle",
  "Sampler Details": "dialog.sampler.title",
  "Choose a sampler path for the selected model family. Unavailable paths show their required node pack.": "dialog.sampler.subtitle",
  "Highres Settings": "dialog.highres.title",
  "Image scaling, highres resampling, and Spectrum optimization are saved with the node.": "dialog.highres.subtitle",
  "Image scaling and Highres resampling settings are saved with the node.": "dialog.highres.subtitle",
  "Upscale Settings": "dialog.upscale.title",
  "Choose USDU, ResShift, or RTX Video Super Resolution for the final upscale after Detailer.": "dialog.upscale.subtitle",
  "Postprocess Settings": "dialog.postprocess.title",
  "Final size fit runs after Detailer and Upscale, before Save. Cap by long edge or megapixels.": "dialog.postprocess.subtitle",
  "Detailer Settings": "dialog.detailer.title",
  "SAM3 detection and Impact detailer settings are saved with the node.": "dialog.detailer.subtitle",
  "Preview Options": "dialog.preview.title",
  "Save Options": "dialog.save.title",
  "EasyUse native output saves A1111 metadata and ComfyUI workflows in PNG, JPEG, and WebP.": "dialog.save.subtitle",
  "Advanced Options": "dialog.advanced.title",
  "Advanced generation options stay in a popup and are serialized as versioned settings.": "dialog.advanced.subtitle",
  "Conditioning": "section.conditioning",
  "Loader Options": "section.loaderOptions",
  "Base Parameters": "section.baseParameters",
  "Sampler Backend": "section.samplerBackend",
  "Mod Guidance": "section.modGuidance",
  "Spectrum Patch / Advanced Sampler": "section.spectrumPatchAdvancedSampler",
  "Spectrum Advanced Corrections": "section.spectrumAdvancedCorrections",
  "Spectrum DCW / Corrections": "section.spectrumDcwCorrections",
  "Spectrum + SPD / SPEED": "section.spdSpeed",
  "Image Scale": "section.imageScale",
  "Highres Sampler": "section.highresSampler",
  "Highres Optimization": "section.highresOptimization",
  "USDU Upscale": "section.usduUpscale",
  "USDU Sampler": "section.usduSampler",
  "USDU Spectrum/DCW": "section.usduOptimization",
  "ResShift Upscale": "section.resshiftUpscale",
  "Installed default student": "label.resshiftInstalledDefault",
  "Final Size Fit": "section.finalFit",
  "Detailer": "section.detailer",
  "Detailer Blocks": "section.detailerBlocks",
  "SAM3 Detect": "section.sam3Detect",
  "MaskToSEGS": "section.maskToSegs",
  "Impact Detailer": "section.impactDetailer",
  "Node Preview": "section.nodePreview",
  "Save Backend": "section.saveBackend",
  "Native Image Files": "section.imageSaverFiles",
  "Native Image Metadata": "section.imageSaverMetadata",
  "Model Patch / Optimization": "section.modelPatchOptimization",
  "Anima DAVE": "section.animaDave",
  "Custom DAVE stages": "section.customDaveStages",
  "Anima Safe PAG": "section.safePag",
  "Custom Safe PAG stages": "section.customSafePagStages",
  "KJNodes Optimization": "section.kjNodesOptimization",
  "Optimization": "section.optimization",
  "SageAttention (KJNodes)": "section.sageAttention",
  "Torch Compile (KJNodes)": "section.torchCompile",
  "Block Compile": "section.torchCompile",
  "Torch Compile Parameters": "section.torchCompileParameters",
  "Artist Mix": "section.artistMix",
};

const AIO_FIELD_LABEL_KEYS = {
  "UNET weight dtype": "field.unetWeightDtype",
  "CLIP device": "field.clipDevice",
  "Seed": "label.seed",
  "Seed mode": "field.seedMode",
  "Steps": "label.steps",
  "CFG": "label.cfg",
  "AuraFlow shift": "field.auraFlowShift",
  "Denoise": "label.denoise",
  "Mode": "label.mode",
  "Sampler": "label.sampler",
  "Scheduler": "label.scheduler",
  "Profile": "field.profile",
  "Adapter": "field.adapter",
  "Mod W": "field.modW",
  "Start layer": "field.startLayer",
  "End layer": "field.endLayer",
  "Taper": "field.taper",
  "Taper scale": "field.taperScale",
  "Final W": "field.finalW",
  "Use Spectrum patch": "field.useSpectrumPatch",
  "Spectrum patch": "field.spectrumPatch",
  "Window size": "field.windowSize",
  "Flex window": "field.flexWindow",
  "Warmup steps": "field.warmupSteps",
  "Warmup": "field.warmup",
  "Tail actual": "field.tailActual",
  "Blend W": "field.blendW",
  "Cheby degree": "field.chebyDegree",
  "Cheby": "field.cheby",
  "Ridge lambda": "field.ridgeLambda",
  "Compat policy": "field.compatPolicy",
  "Compat": "field.compat",
  "Use corrections": "field.useCorrections",
  "DCW mode": "field.dcwMode",
  "DCW lambda": "field.dcwLambda",
  "DCW band": "field.dcwBand",
  "SMC-CFG": "field.smcCfg",
  "SMC alpha": "field.smcAlpha",
  "SMC lambda": "field.smcLambda",
  "CFG++ lambda": "field.cfgppLambda",
  "Scale": "label.scaleBy",
  "Sigma": "field.sigma",
  "Enable highres": "field.enableHighres",
  "Enable upscale": "field.enableUpscale",
  "Enable postprocess": "field.enablePostprocess",
  "Scale by": "field.scaleBy",
  "Upscale backend": "field.upscaleBackend",
  "VSR quality": "field.rtxVsrQuality",
  "Effect strength": "field.rtxVsrStrength",
  "Image encoding": "field.rtxVsrEncoding",
  "Upscale model": "field.upscaleModel",
  "Auto tile size": "field.autoTileSize",
  "Auto tile target": "field.autoTileTarget",
  "Auto tile min": "field.autoTileMin",
  "Auto tile max": "field.autoTileMax",
  "USDU prompt": "field.usduPrompt",
  "Fit final size": "field.fitFinalSize",
  "Fit by": "field.fitMode",
  "Max megapixels": "field.maxMegapixels",
  "Fit method": "field.fitMethod",
  "Tile width": "field.tileWidth",
  "Tile height": "field.tileHeight",
  "Mask blur": "field.maskBlur",
  "Tile padding": "field.tilePadding",
  "Seam fix": "field.seamFix",
  "Seam denoise": "field.seamDenoise",
  "Seam width": "field.seamWidth",
  "Seam mask blur": "field.seamMaskBlur",
  "Seam padding": "field.seamPadding",
  "Force uniform tiles": "field.forceUniformTiles",
  "Tiled decode": "field.tiledDecode",
  "Tile batch": "field.tileBatch",
  "Student": "field.student",
  "Dtype": "field.dtype",
  "Chop": "field.chop",
  "Overlap": "field.overlap",
  "Method": "field.method",
  "Multiple": "field.multiple",
  "Max long edge": "field.maxLongEdge",
  "Follow main sampler": "label.followMainSampler",
  "Block name": "field.blockName",
  "Enable": "label.enabled",
  "Prompt": "field.prompt",
  "Count": "field.count",
  "Threshold": "field.threshold",
  "Wildcard": "field.wildcard",
  "Guide size basis": "field.guideSizeBasis",
  "Inpaint model": "field.inpaintModel",
  "Tiled encode": "field.tiledEncode",
  "Refine": "field.refine",
  "Individual": "field.individual",
  "Combined": "field.combined",
  "Crop factor": "field.cropFactor",
  "BBox fill": "field.bboxFill",
  "Drop size": "field.dropSize",
  "Contour fill": "field.contourFill",
  "Guide size": "field.guideSize",
  "Max size": "field.maxSize",
  "Feather": "field.feather",
  "Noise mask": "field.noiseMask",
  "Force inpaint": "field.forceInpaint",
  "Mask feather": "field.maskFeather",
  "Cycle": "field.cycle",
  "Alignment": "field.alignment",
  "Enable detailer": "field.enableDetailer",
  "SAM3 checkpoint": "field.sam3Checkpoint",
  "Intermediate images": "field.intermediateImages",
  "Compare previous": "field.comparePrevious",
  "Image feed": "field.imageFeed",
  "Feed count": "field.feedCount",
  "Save image": "field.saveImage",
  "Backend": "field.backend",
  "Compile provider": "field.compileProvider",
  "Filename": "field.filename",
  "Path": "field.path",
  "Extension": "field.extension",
  "JPEG/WebP quality": "field.quality",
  "Lossless WebP": "field.losslessWebp",
  "Optimize PNG": "field.optimizePng",
  "Counter": "field.counter",
  "Time format": "field.timeFormat",
  "Clip skip": "field.clipSkip",
  "Embed workflow": "field.embedWorkflow",
  "Workflow JSON": "field.workflowJson",
  "Save prompt metadata": "field.savePromptMetadata",
  "Additional hashes": "field.additionalHashes",
  "Manual hash bundles": "field.manualHashBundles",
  "Civitai Hash Fetchers": "field.civitaiHashFetchers",
  "Civitai data": "field.civitaiData",
  "Easy remix": "field.easyRemix",
  "Custom metadata": "field.customMetadata",
  "Use DAVE": "field.useDave",
  "NegPip": "field.negpip",
  "MOSS Prompt Weight": "field.mossWeight",
  "MOSS Weight Strength": "field.mossStrength",
  "DAVE stages": "field.daveStages",
  "Safe PAG stages": "field.safePagStages",
  "First pass": "field.daveFirstPass",
  "Highres": "field.daveHighres",
  "Detailer": "field.daveDetailer",
  "Upscale (USDU)": "field.daveUpscale",
  "Mask": "field.mask",
  "DAVE strength": "field.daveStrength",
  "DAVE tau": "field.daveTau",
  "Use Safe PAG": "field.useSafePag",
  "Safe PAG scale": "field.pagScale",
  "Safe PAG blocks": "field.blockIndices",
  "PAG perturbation": "field.perturbationStrength",
  "PAG heads": "field.headIndices",
  "PAG start percent": "field.startPercent",
  "PAG end percent": "field.endPercent",
  "PAG rescale": "field.rescale",
  "PAG rescale mode": "field.rescaleMode",
  "KJNodes FP16 accum": "field.kjFp16Accum",
  "Allow compile": "field.allowCompile",
  "Use Torch compile": "field.useTorchCompile",
  "Fullgraph": "field.fullgraph",
  "Dynamic": "field.dynamic",
  "Transformer blocks only": "field.transformerBlocksOnly",
  "Dynamo cache limit": "field.dynamoCacheLimit",
  "Debug keys": "field.debugKeys",
  "Disable dynamic VRAM": "field.disableDynamicVram",
  "Start": "field.start",
  "Strength": "field.strength",
};

function aioText(key) {
  return easyuseAnimaText(AIO_TEXT, key);
}

function aioTextOr(key, fallback) {
  const text = key ? aioText(key) : "";
  return text && text !== key ? text : fallback;
}

function aioStaticText(text) {
  return aioTextOr(AIO_STATIC_TEXT_KEYS[text], text);
}

function aioFieldLabel(label) {
  return aioTextOr(AIO_FIELD_LABEL_KEYS[label], label);
}

function aioFormat(key, values = {}) {
  let text = aioText(key);
  for (const [name, value] of Object.entries(values)) {
    text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

function aioFieldPresentation(label, tooltipKey = "") {
  const displayLabel = aioFieldLabel(label);
  const resolvedTooltipKey = tooltipKey || AIO_FIELD_TOOLTIP_KEYS[label] || "";
  const tooltipText = resolvedTooltipKey
    ? aioText(resolvedTooltipKey)
    : aioFormat("tip.fieldGeneric", { label: displayLabel });
  return { displayLabel, tooltipText };
}

function applyTooltip(element, key) {
  if (!element || !key) {
    return element;
  }
  const text = aioText(key);
  if (text && text !== key) {
    element.title = text;
  }
  return element;
}

function applyTooltipText(element, text) {
  if (!element || !text) {
    return element;
  }
  element.title = text;
  return element;
}


const generatorSamplerOptionState = {
  loaded: false,
  loading: null,
  samplerNames: [...GENERATOR_FALLBACK_SAMPLER_NAMES],
  schedulerNames: [...GENERATOR_FALLBACK_SCHEDULER_NAMES],
};
const generatorOptionalDependencyState = {
  loaded: false,
  loading: null,
  available: {},
  status: {},
  nodeInfo: {},
  errors: {},
};

async function fetchGeneratorSamplerOptions() {
  const data = await easyuseAnimaFetchJson("/object_info/KSampler");
  const ksamplerInfo = data?.KSampler || data;
  const required = ksamplerInfo?.input?.required || {};
  const samplerNames = aioChoiceSpecValues(required.sampler_name);
  const schedulerNames = aioChoiceSpecValues(required.scheduler);
  if (samplerNames.length) {
    generatorSamplerOptionState.samplerNames = samplerNames;
  }
  if (schedulerNames.length) {
    generatorSamplerOptionState.schedulerNames = schedulerNames;
  }
}

function loadGeneratorSamplerOptions() {
  if (generatorSamplerOptionState.loaded) {
    return Promise.resolve(generatorSamplerOptionState);
  }
  if (!generatorSamplerOptionState.loading) {
    generatorSamplerOptionState.loading = fetchGeneratorSamplerOptions()
      .catch((error) => {
        console.warn("[EasyUseAnima] Failed to load KSampler sampler/scheduler options.", error);
      })
      .finally(() => {
        generatorSamplerOptionState.loaded = true;
      })
      .then(() => generatorSamplerOptionState);
  }
  return generatorSamplerOptionState.loading;
}

async function fetchGeneratorOptionalDependencies() {
  aioUpdateModelCapabilities({});
  const next = await aioQueryOptionalDependencies(
    { ...AIO_OPTIONAL_DEPENDENCY_SPECS, ...AIO_MODEL_CAPABILITY_SPECS },
    async (spec) => {
      const data = await easyuseAnimaFetchJson(`/object_info/${encodeURIComponent(spec.nodeId)}`);
      return data?.[spec.nodeId] || null;
    },
  );
  generatorOptionalDependencyState.available = next.available;
  generatorOptionalDependencyState.status = next.status;
  generatorOptionalDependencyState.nodeInfo = next.nodeInfo;
  generatorOptionalDependencyState.errors = next.errors;
  aioUpdateModelCapabilities(next.nodeInfo);
}

function notifyGeneratorMissingDependencies(backend, dependencyKeys) {
  const missingKeys = [...new Set(Array.isArray(dependencyKeys) ? dependencyKeys : [dependencyKeys])]
    .filter((key) => optionalDependencyStatus(key) === "missing");
  if (!missingKeys.length) {
    return false;
  }
  const detail = missingKeys.includes("rtxVsr")
    ? aioFormat("warning.rtxVsrMissing", AIO_OPTIONAL_DEPENDENCY_SPECS.rtxVsr)
    : aioFormat("warning.optionalDependencyMissing", {
        backend,
        pack: [...new Set(missingKeys.map((key) => optionalDependencyPack(key)))].join(", "),
      });
  void generatorProfileDialogs.alert(
    detail,
    "warn",
    aioText("info.optionalDependency.title"),
  );
  return true;
}

function loadGeneratorOptionalDependencies({ retryErrors = false } = {}) {
  const hasQueryErrors = Object.values(generatorOptionalDependencyState.status).includes("error");
  if (generatorOptionalDependencyState.loaded && (!retryErrors || !hasQueryErrors)) {
    return Promise.resolve(generatorOptionalDependencyState);
  }
  if (!generatorOptionalDependencyState.loading) {
    generatorOptionalDependencyState.loading = fetchGeneratorOptionalDependencies()
      .catch((error) => {
        console.warn("[EasyUseAnima] Failed to load optional dependency status.", error);
        const message = error instanceof Error ? error.message : String(error || "Unknown error");
        generatorOptionalDependencyState.status = Object.fromEntries(
          Object.keys(AIO_OPTIONAL_DEPENDENCY_SPECS).map((key) => [key, "error"]),
        );
        generatorOptionalDependencyState.errors = Object.fromEntries(
          Object.keys(AIO_OPTIONAL_DEPENDENCY_SPECS).map((key) => [key, message]),
        );
      })
      .then(() => {
        generatorOptionalDependencyState.loaded = true;
        return generatorOptionalDependencyState;
      })
      .finally(() => {
        generatorOptionalDependencyState.loading = null;
      });
  }
  return generatorOptionalDependencyState.loading;
}

function optionalDependencyStatus(key) {
  return aioOptionalDependencyStatus(generatorOptionalDependencyState, key);
}

function optionalDependencyAvailable(key) {
  return aioOptionalDependencyAvailable(generatorOptionalDependencyState, key);
}

function optionalDependencyPack(key) {
  return aioOptionalDependencyPack(key);
}

function upscaleBackendMissingPacks(backend) {
  return aioUpscaleBackendMissingPacks(generatorOptionalDependencyState, backend);
}

function nodeInputMap(dependencyKey) {
  return aioNodeInputMap(generatorOptionalDependencyState, dependencyKey);
}

function nodeInputSpec(dependencyKey, inputName) {
  return aioNodeInputSpec(generatorOptionalDependencyState, dependencyKey, inputName);
}

function nodeInputTooltip(dependencyKey, inputName) {
  return aioNodeInputTooltip(generatorOptionalDependencyState, dependencyKey, inputName);
}

function nodeInputChoiceOptions(dependencyKey, inputName, current, fallback = []) {
  const values = aioChoiceSpecValues(nodeInputSpec(dependencyKey, inputName));
  return aioChoiceOptionsWithCurrent(values.length ? values : fallback, current);
}

function nodeInputSupported(dependencyKey, inputName) {
  return aioNodeInputSupported(generatorOptionalDependencyState, dependencyKey, inputName);
}


function samplerNameOptions(current) {
  return aioChoiceOptionsWithCurrent(generatorSamplerOptionState.samplerNames, current);
}

function schedulerNameOptions(current) {
  return aioChoiceOptionsWithCurrent(generatorSamplerOptionState.schedulerNames, current);
}

function refreshGeneratorPanels() {
  for (const node of aioListAttachedGeneratorNodes(app.graph, isGeneratorGraphNode)) {
    renderGeneratorPanel(node);
  }
}

function findWidget(node, name) {
  return node.widgets?.find((widget) => widget.name === name);
}

function hideWidget(widget) {
  if (!widget) {
    return;
  }
  widget.hidden = true;
  widget.serialize = true;
  widget.options ||= {};
  widget.options.hidden = true;
  widget.computeSize = () => [0, 0];
  widget.draw = () => {};
  if (widget.inputEl) {
    widget.inputEl.style.display = "none";
    widget.inputEl.style.pointerEvents = "none";
    widget.inputEl.tabIndex = -1;
  }
}

function parseSettings(widget, defaults, node = null) {
  return aioParseSettingsValue(widget?.value, defaults, aioGeneratorModelProfile(node)?.family);
}

function writeSettings(node, widget, value, markDirty = true) {
  if (!widget) {
    return;
  }
  widget.value = JSON.stringify(value);
  widget.callback?.(widget.value);
  if (markDirty) {
    node.setDirtyCanvas?.(true, true);
    app.graph?.setDirtyCanvas?.(true, true);
  }
}

function ensureStyle() {
  installAvailabilityHints();
  if (document.getElementById("easyuse-anima-aio-style")) {
    return;
  }
  const style = document.createElement("style");
  style.id = "easyuse-anima-aio-style";
  style.textContent = `
    .easyuse-anima-aio-backdrop {
      position: fixed;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 100000;
      background: rgba(5, 7, 10, 0.55);
    }
    .easyuse-anima-aio-dialog {
      width: min(760px, calc(100vw - 48px));
      height: min(720px, calc(100vh - 48px));
      max-height: calc(100vh - 48px);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      color: #f3f0e8;
      background: #171b20;
      border: 1px solid #4b5661;
      box-shadow: 0 18px 56px rgba(0, 0, 0, 0.45);
      border-radius: 8px;
      font: 13px "Segoe UI", sans-serif;
    }
    .easyuse-anima-aio-dialog:has(.easyuse-anima-aio-fold) {
      height: auto;
      max-height: min(940px, calc(100vh - 48px));
    }
    .easyuse-anima-aio-dialog:has(.easyuse-anima-aio-fold) .easyuse-anima-aio-body {
      align-content: start;
    }
    .easyuse-anima-aio-dialog .easyuse-anima-aio-actions {
      border-top: 1px solid #334049;
      align-items: center;
      padding-top: 12px;
    }
    .easyuse-anima-aio-dialog .easyuse-anima-aio-actions .easyuse-anima-aio-warning {
      margin: 0 auto 0 0;
    }
    .easyuse-anima-aio-dialog .easyuse-anima-aio-actions button:disabled {
      opacity: .48;
      cursor: not-allowed;
    }
    .easyuse-anima-aio-dialog .easyuse-anima-aio-actions button,
    .easyuse-anima-aio-dialog .easyuse-anima-aio-close {
      flex: none;
      white-space: nowrap;
    }
    .easyuse-anima-aio-dialog-alert .easyuse-anima-aio-body:empty,
    .easyuse-anima-aio-dialog-alert .easyuse-anima-aio-close,
    .easyuse-anima-aio-field[hidden] { display: none; }
    .easyuse-anima-aio-dialog-alert header p {
      color: #d3e1e9;
      line-height: 1.5;
      word-break: keep-all;
    }
    .easyuse-anima-aio-dialog p.easyuse-anima-aio-hint {
      color: #aebfce;
      line-height: 1.45;
      margin: 12px 0;
    }
    .easyuse-anima-aio-dialog.easyuse-anima-aio-dialog-compact {
      width: min(480px, calc(100vw - 48px));
      height: auto;
      max-height: min(360px, calc(100vh - 48px));
    }
    .easyuse-anima-aio-dialog-compact .easyuse-anima-aio-body {
      grid-template-columns: minmax(0, 1fr);
      flex: 0 1 auto;
    }
    .easyuse-anima-aio-dialog-text-input {
      width: 100%;
      box-sizing: border-box;
      padding: 9px 10px;
      color: #f3f0e8;
      background: #0f1419;
      border: 1px solid #4b5661;
      border-radius: 5px;
      font: inherit;
    }
    .easyuse-anima-aio-dialog-text-input:focus {
      border-color: #7ea0c4;
      outline: 1px solid #7ea0c4;
    }
    .easyuse-anima-aio-dialog header {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 18px 20px 12px;
      border-bottom: 1px solid #303943;
    }
    .easyuse-anima-aio-dialog h2 {
      margin: 0 0 6px;
      font-size: 20px;
    }
    .easyuse-anima-aio-dialog p {
      margin: 0;
      color: #98a3aa;
    }
    .easyuse-anima-aio-body {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      padding: 16px 20px 20px;
      overflow: auto;
      flex: 1 1 auto;
      min-height: 0;
    }
    .easyuse-anima-aio-body.easyuse-anima-aio-save-body {
      grid-template-columns: minmax(0, 1fr);
      overflow-x: hidden;
    }
    .easyuse-anima-aio-body.easyuse-anima-aio-one-column {
      grid-template-columns: minmax(0, 1fr);
      overflow-x: hidden;
    }
    .easyuse-anima-aio-section {
      min-width: 0;
      padding: 14px;
      background: #11161b;
      border: 1px solid #34404a;
      border-radius: 7px;
    }
    .easyuse-anima-aio-save-body .easyuse-anima-aio-section {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-section.full {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-section h3 {
      margin: 0 0 12px;
      font-size: 15px;
    }
    .easyuse-anima-aio-subsection {
      margin-top: 12px;
      padding: 12px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid #2f3b44;
      border-radius: 6px;
    }
    .easyuse-anima-aio-subsection h4 {
      margin: 0 0 10px;
      color: #e8e2d7;
      font-size: 13px;
      font-weight: 700;
    }
    .easyuse-anima-aio-section .easyuse-anima-aio-node-stage-mini-header h3 {
      margin: 0;
    }
    details.easyuse-anima-aio-fold > summary {
      cursor: pointer;
      padding: 8px 2px;
      color: var(--input-text, #dfedfa);
      font-weight: 600;
    }
    details.easyuse-anima-aio-fold > summary::marker {
      color: #83c9c1;
    }
    details.easyuse-anima-aio-fold[open] > summary {
      margin-bottom: 6px;
    }
    .easyuse-anima-aio-subsection.hidden {
      display: none;
    }
    .easyuse-anima-aio-tabs {
      display: flex;
      gap: 6px;
      align-items: flex-end;
      min-width: 0;
      overflow-x: auto;
      padding: 0 0 8px;
      margin: 0 0 12px;
      border-bottom: 1px solid #34404a;
    }
    .easyuse-anima-aio-tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-width: 118px;
      max-width: 220px;
      padding: 7px 8px;
      color: #d7dde0;
      background: #151b21;
      border: 1px solid #34404a;
      border-bottom-color: #4b5661;
      border-radius: 7px 7px 0 0;
      font: inherit;
      cursor: pointer;
    }
    .easyuse-anima-aio-tab.active {
      color: #f3f0e8;
      background: #24313a;
      border-color: #5b6b78;
      border-bottom-color: #24313a;
    }
    .easyuse-anima-aio-tab-label {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1 1 auto;
      text-align: left;
    }
    .easyuse-anima-aio-tab-tools {
      display: inline-flex;
      gap: 3px;
      flex: 0 0 auto;
    }
    .easyuse-anima-aio-tab-tools button {
      width: 20px;
      height: 20px;
      padding: 0;
      color: #f3f0e8;
      background: #26313a;
      border: 1px solid #526170;
      border-radius: 4px;
      font: 11px "Segoe UI", sans-serif;
      cursor: pointer;
    }
    .easyuse-anima-aio-tab-tools button:disabled {
      opacity: 0.45;
      cursor: default;
    }
    .easyuse-anima-aio-tab-panel {
      min-width: 0;
    }
    .easyuse-anima-aio-detailer-target-panel {
      min-width: 0;
    }
    .easyuse-anima-aio-detailer-target-panel > .easyuse-anima-aio-node-stage-mini-header {
      margin-top: 0;
    }
    .easyuse-anima-aio-warning {
      grid-column: 1 / -1;
      margin: 8px 0 0;
      padding: 8px 10px;
      color: #f3d39a;
      background: rgba(163, 111, 37, 0.16);
      border: 1px solid rgba(221, 164, 82, 0.45);
      border-radius: 6px;
      line-height: 1.35;
    }
    .easyuse-anima-aio-field {
      display: grid;
      grid-template-columns: 130px 1fr;
      align-items: center;
      gap: 10px;
      margin: 8px 0;
      min-width: 0;
    }
    .easyuse-anima-aio-save-body .easyuse-anima-aio-field {
      grid-template-columns: minmax(150px, 220px) minmax(0, 1fr);
    }
    .easyuse-anima-aio-field label {
      color: #c7ced0;
    }
    .easyuse-anima-aio-field.checkbox {
      grid-template-columns: minmax(0, 1fr);
      justify-items: start;
    }
    .easyuse-anima-aio-field.checkbox label {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      line-height: 1.35;
      cursor: pointer;
    }
    .easyuse-anima-aio-field.checkbox input[type="checkbox"] {
      width: 16px;
      height: 16px;
      flex: 0 0 auto;
      margin: 0;
      padding: 0;
    }
    .easyuse-anima-aio-field.easyuse-anima-aio-unsupported {
      opacity: 0.48;
    }
    .easyuse-anima-aio-field option.easyuse-anima-aio-missing-option {
      color: #7f898f;
    }
    .easyuse-anima-aio-field input,
    .easyuse-anima-aio-field select,
    .easyuse-anima-aio-field textarea {
      width: 100%;
      box-sizing: border-box;
      color: #f0eee8;
      background: #0d1216;
      border: 1px solid #3a4650;
      border-radius: 5px;
      padding: 7px 9px;
      font: inherit;
    }
    .easyuse-anima-aio-field textarea {
      min-height: 58px;
      resize: vertical;
    }
    .easyuse-anima-aio-hash-bundle-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 8px;
      min-width: 0;
    }
    .easyuse-anima-aio-hash-bundle-row {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 8px;
      align-items: start;
      max-width: 100%;
      min-width: 0;
    }
    .easyuse-anima-aio-hash-bundle-row textarea {
      min-height: 42px;
      resize: vertical;
    }
    .easyuse-anima-aio-hash-bundle-row button {
      color: #f3f0e8;
      background: #26313a;
      border: 1px solid #526170;
      border-radius: 6px;
      padding: 7px 10px;
      font: inherit;
      cursor: pointer;
    }
    .easyuse-anima-aio-civitai-fetcher-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .easyuse-anima-aio-civitai-fetcher-row {
      max-width: 100%;
      min-width: 0;
      overflow: hidden;
      padding: 9px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid #2f3b44;
      border-radius: 6px;
    }
    .easyuse-anima-aio-civitai-fetcher-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
    }
    .easyuse-anima-aio-civitai-fetcher-enabled {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: #c7ced0;
      white-space: nowrap;
    }
    .easyuse-anima-aio-civitai-fetcher-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 8px;
      min-width: 0;
    }
    .easyuse-anima-aio-mini-field {
      min-width: 0;
    }
    .easyuse-anima-aio-mini-field input {
      min-width: 0;
    }
    .easyuse-anima-aio-mini-field label {
      display: block;
      margin: 0 0 4px;
      color: #aab3b7;
      font-size: 11px;
    }
    .easyuse-anima-aio-civitai-fetcher-preview {
      margin-top: 8px;
      padding: 6px 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      color: #b8c6cb;
      background: rgba(123, 194, 153, 0.08);
      border: 1px solid rgba(123, 194, 153, 0.16);
      border-radius: 5px;
      white-space: nowrap;
    }
    .easyuse-anima-aio-add-row {
      margin-top: 8px;
      color: #f3f0e8;
      background: #26313a;
      border: 1px solid #526170;
      border-radius: 6px;
      padding: 6px 10px;
      font: inherit;
      cursor: pointer;
    }
    @media (max-width: 760px) {
      .easyuse-anima-aio-field,
      .easyuse-anima-aio-save-body .easyuse-anima-aio-field {
        grid-template-columns: minmax(0, 1fr);
      }
      .easyuse-anima-aio-hash-bundle-row {
        grid-template-columns: minmax(0, 1fr);
      }
      .easyuse-anima-aio-civitai-fetcher-grid {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .easyuse-anima-aio-actions {
      display: flex;
      flex: 0 0 auto;
      justify-content: flex-end;
      gap: 10px;
      padding: 0 20px 18px;
    }
    .easyuse-anima-aio-actions button,
    .easyuse-anima-aio-profile-manager-actions button,
    .easyuse-anima-aio-close {
      color: #f3f0e8;
      background: #26313a;
      border: 1px solid #526170;
      border-radius: 6px;
      padding: 8px 14px;
      font: inherit;
      cursor: pointer;
    }
    .easyuse-anima-aio-actions button.primary {
      background: #2b6655;
      border-color: #78c8aa;
    }
    .easyuse-anima-aio-profile-manager-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 12px;
    }
    .easyuse-anima-aio-node-panel {
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      min-height: ${GENERATOR_PANEL_MIN_HEIGHT}px;
      padding: 9px;
      color: #ece7dc;
      font: 12px "Segoe UI", sans-serif;
      display: flex;
      flex-direction: column;
      flex: 1 1 0%;
      contain: size;
      overflow: hidden;
      user-select: none;
    }
    .easyuse-anima-aio-node-panel * {
      box-sizing: border-box;
    }
    @keyframes easyuse-anima-aio-spin {
      to {
        transform: rotate(360deg);
      }
    }
    .easyuse-anima-aio-node-card-actions .easyuse-anima-aio-node-profile-button {
      max-width: 76px;
      min-width: 52px;
      flex: 0 1 auto;
      overflow: hidden;
      padding-left: 7px;
      padding-right: 7px;
      text-overflow: ellipsis;
    }
    .easyuse-anima-aio-node-main {
      display: grid;
      grid-template-columns: 278px minmax(0, 1fr);
      gap: 8px;
      flex: 1 1 0%;
      min-width: 0;
      min-height: 0;
      overflow: hidden;
    }
    .easyuse-anima-aio-node-card {
      min-width: 0;
      padding: 9px;
      background: #11171c;
      border: 1px solid #34424a;
      border-radius: 7px;
    }
    .easyuse-anima-aio-node-settings {
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }
    .easyuse-anima-aio-node-settings-scroll {
      flex: 1 1 0%;
      min-height: 0;
      overflow-y: auto;
      overflow-x: hidden;
      overscroll-behavior: contain;
      padding-right: 4px;
    }
    .easyuse-anima-aio-node-settings-scroll::-webkit-scrollbar {
      width: 8px;
    }
    .easyuse-anima-aio-node-settings-scroll::-webkit-scrollbar-thumb {
      background: #3b4852;
      border-radius: 999px;
    }
    .easyuse-anima-aio-node-card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin: 0 0 8px;
    }
    .easyuse-anima-aio-node-card-actions .easyuse-anima-aio-advanced-button {
      flex: none;
      padding: 2px 6px;
      color: #b7e4de;
      border-color: #496363;
    }
    .easyuse-anima-aio-node-card-title {
      min-width: 0;
      color: #f4efe5;
      font-size: 12px;
      font-weight: 700;
      line-height: 1;
    }
    .easyuse-anima-aio-node-card-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      flex: 0 0 auto;
    }
    .easyuse-anima-aio-node-sampler-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
    }
    .easyuse-anima-aio-node-sampler-grid .easyuse-anima-aio-model-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px 7px;
    }
    .easyuse-anima-aio-node-field.easyuse-anima-aio-model-row label {
      margin: 0;
    }
    .easyuse-anima-aio-input-help {
      grid-column: 1 / -1;
      font-size: 11px;
      line-height: 1.45;
      color: #bccad4;
      overflow-wrap: anywhere;
    }
    .easyuse-anima-aio-node-sampler-grid .easyuse-anima-aio-stage-summary {
      grid-column: 1 / -1;
      flex: none;
      margin-top: 3px;
      padding: 7px 8px;
      height: auto;
      text-align: left;
      white-space: normal;
      line-height: 1.35;
    }
    .easyuse-anima-aio-model-row .easyuse-anima-aio-disclosure {
      flex: none;
      margin: 0 0 0 auto;
      padding: 3px 5px;
      color: #b9d4e6;
      font-size: 11px;
      background: transparent;
      border-color: transparent;
    }
    .easyuse-anima-aio-disclosure::before {
      content: "";
      display: inline-block;
      width: 6px;
      height: 6px;
      margin: 0 8px 2px 0;
      border: solid currentColor;
      border-width: 0 1.5px 1.5px 0;
      transform: rotate(-45deg);
    }
    .easyuse-anima-aio-disclosure[aria-expanded="true"]::before {
      transform: rotate(45deg);
    }
    .easyuse-anima-aio-stage-summary span {
      display: block;
      margin-top: 3px;
      color: #c1cfda;
      font-size: 10px;
      overflow-wrap: anywhere;
    }
    .easyuse-anima-aio-disclosure:focus-visible {
      outline: 2px solid #91d4fc;
      outline-offset: -2px;
    }
    .easyuse-anima-aio-node-stage-block {
      margin-top: 8px;
      padding: 8px;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid #2e3a42;
      border-radius: 6px;
    }
    .easyuse-anima-aio-node-stage-header,
    .easyuse-anima-aio-node-stage-mini-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 7px;
    }
    .easyuse-anima-aio-node-stage-title,
    .easyuse-anima-aio-node-stage-mini-title {
      min-width: 0;
      color: #f2eee5;
      font-weight: 700;
      line-height: 1.1;
    }
    .easyuse-anima-aio-node-stage-title {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 11px;
    }
    .easyuse-anima-aio-node-stage-mini-title {
      font-size: 10.5px;
    }
    .easyuse-anima-aio-node-stage-toggle {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      flex: 0 0 auto;
      color: #b7c2c7;
      font-size: 10px;
      white-space: nowrap;
    }
    .easyuse-anima-aio-node-stage-body {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 6px;
    }
    .easyuse-anima-aio-node-stage-note {
      grid-column: 1 / -1;
      padding: 5px 7px;
      color: #aebbc0;
      background: rgba(123, 194, 153, 0.08);
      border: 1px solid rgba(123, 194, 153, 0.18);
      border-radius: 5px;
      font-size: 10px;
      line-height: 1.35;
    }
    .easyuse-anima-aio-node-stage-note.warning {
      color: #f2d5a4;
      background: rgba(224, 157, 68, 0.1);
      border-color: rgba(224, 157, 68, 0.32);
    }
    .easyuse-anima-aio-node-stage-mini {
      grid-column: 1 / -1;
      padding: 7px;
      background: rgba(0, 0, 0, 0.13);
      border: 1px solid #2f3a42;
      border-radius: 5px;
    }
    .easyuse-anima-aio-node-stage-tools {
      display: flex;
      gap: 4px;
      flex: 0 0 auto;
    }
    .easyuse-anima-aio-node-stage-tools .easyuse-anima-aio-node-icon-button {
      width: 22px;
      height: 20px;
      font-size: 10px;
    }
    .easyuse-anima-aio-node-info-field {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
    }
    .easyuse-anima-aio-node-info-field.wide {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-node-info-field > .easyuse-anima-aio-node-field {
      flex: 1 1 auto;
    }
    .easyuse-anima-aio-node-field {
      min-width: 0;
    }
    .easyuse-anima-aio-node-field.seed {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-node-field.mode,
    .easyuse-anima-aio-node-field.wide {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-node-field.full {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-node-field label {
      display: block;
      margin: 0 0 3px;
      color: #aab3b7;
      font-size: 10px;
      line-height: 1;
    }
    .easyuse-anima-aio-node-field.checkbox label {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      width: auto;
      margin: 0;
      cursor: pointer;
    }
    .easyuse-anima-aio-node-field.checkbox label span {
      min-width: 0;
    }
    .easyuse-anima-aio-node-field input,
    .easyuse-anima-aio-node-field select,
    .easyuse-anima-aio-node-field textarea {
      width: 100%;
      height: 24px;
      min-width: 0;
      padding: 3px 7px;
      color: #f2eee5;
      background: #10151a;
      border: 1px solid #394651;
      border-radius: 5px;
      font: 12px "Segoe UI", sans-serif;
      outline: none;
    }
    .easyuse-anima-aio-node-field textarea {
      height: 48px;
      min-height: 48px;
      resize: vertical;
    }
    .easyuse-anima-aio-node-mode-badge {
      width: 100%;
      min-width: 0;
      min-height: 28px;
      padding: 5px 8px;
      overflow: hidden;
      text-overflow: ellipsis;
      color: #daf0df;
      background: linear-gradient(135deg, rgba(65, 129, 99, 0.32), rgba(39, 64, 79, 0.78));
      border: 1px solid rgba(123, 194, 153, 0.55);
      border-radius: 999px;
      font: 700 11px "Segoe UI", sans-serif;
      line-height: 16px;
      text-align: center;
    }
    .easyuse-anima-aio-node-field input[type="checkbox"] {
      width: 16px;
      height: 16px;
      padding: 0;
      vertical-align: middle;
    }
    .easyuse-anima-aio-node-inline {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .easyuse-anima-aio-node-inline input[type="text"] {
      flex: 1 1 auto;
    }
    .easyuse-anima-aio-node-seed-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 5px;
      margin-top: 6px;
    }
    .easyuse-anima-aio-node-seed-actions .easyuse-anima-aio-node-button {
      width: 100%;
      min-width: 0;
      padding: 3px 5px;
      font-size: 10.5px;
      text-align: center;
    }
    .easyuse-anima-aio-node-seed-actions [data-aio-seed-last] {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-node-slider-control {
      display: grid;
      grid-template-columns: 72px minmax(0, 1fr);
      gap: 6px;
      align-items: center;
    }
    .easyuse-anima-aio-node-slider-track {
      position: relative;
      height: 20px;
      min-width: 0;
      cursor: ew-resize;
      touch-action: none;
    }
    .easyuse-anima-aio-node-slider-rail {
      position: absolute;
      left: 0;
      right: 0;
      top: 8px;
      height: 4px;
      border-radius: 999px;
      background: #22303a;
      border: 1px solid #3c4c56;
    }
    .easyuse-anima-aio-node-slider-fill {
      position: absolute;
      left: 0;
      top: 8px;
      height: 4px;
      border-radius: 999px;
      background: #7bc299;
    }
    .easyuse-anima-aio-node-slider-thumb {
      position: absolute;
      top: 3px;
      width: 12px;
      height: 12px;
      margin-left: -6px;
      border-radius: 999px;
      background: #f0eadf;
      border: 1px solid #8bb99d;
      box-shadow: 0 1px 4px rgba(0,0,0,0.35);
    }
    .easyuse-anima-aio-node-button,
    .easyuse-anima-aio-node-icon-button {
      height: 24px;
      color: #f2eee5;
      background: #26323b;
      border: 1px solid #53616c;
      border-radius: 5px;
      font: 12px "Segoe UI", sans-serif;
      cursor: pointer;
    }
    .easyuse-anima-aio-node-button {
      padding: 3px 9px;
      white-space: nowrap;
      flex: 1 1 0;
    }
    .easyuse-anima-aio-node-icon-button {
      width: 28px;
      padding: 0;
      flex: 0 0 auto;
    }
    .easyuse-anima-aio-node-info-button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      min-width: 22px;
      padding: 0;
      color: #bcd7ca;
      background: rgba(34, 53, 61, 0.88);
      border: 1px solid #5f8274;
      border-radius: 999px;
      font: 700 10px/1 "Segoe UI", sans-serif;
      cursor: pointer;
    }
    .easyuse-anima-aio-node-info-button:hover,
    .easyuse-anima-aio-node-info-button[aria-expanded="true"] {
      color: #f2eee5;
      background: #315d50;
      border-color: #82c9ad;
    }
    .easyuse-anima-aio-node-info-button:focus-visible {
      outline: 2px solid #9de0c1;
      outline-offset: 2px;
    }
    .easyuse-anima-aio-node-info-tooltip {
      position: fixed;
      z-index: 12000;
      max-width: min(280px, calc(100vw - 16px));
      padding: 7px 9px;
      color: #f2eee5;
      background: #172129;
      border: 1px solid #638273;
      border-radius: 6px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.42);
      font: 11px/1.4 "Segoe UI", sans-serif;
      pointer-events: none;
    }
    .easyuse-anima-aio-node-info-tooltip[hidden] {
      display: none;
    }
    .easyuse-anima-aio-node-icon-button.active {
      border-color: #78c8aa;
      background: #2b6655;
    }
    .easyuse-anima-aio-node-button:hover,
    .easyuse-anima-aio-node-icon-button:hover {
      border-color: #7d929f;
      background: #303d46;
    }
    .easyuse-anima-aio-node-preview {
      display: flex;
      flex-direction: column;
      min-height: 0;
      overflow: hidden;
    }
    .easyuse-anima-aio-node-sampler-actions {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px;
      margin-top: 8px;
      flex: 0 0 auto;
    }
    .easyuse-anima-aio-node-sampler-actions .full {
      grid-column: 1 / -1;
    }
    .easyuse-anima-aio-node-sampler-actions .easyuse-anima-aio-node-button {
      width: 100%;
      min-width: 0;
      padding-left: 5px;
      padding-right: 5px;
      text-align: center;
    }
    .easyuse-anima-aio-node-preview-box {
      position: relative;
      flex: 1 1 0%;
      height: auto;
      min-height: 0;
      overflow: hidden;
      border: 1px solid #3c4952;
      border-radius: 6px;
      background:
        linear-gradient(135deg, rgba(255,255,255,0.035) 25%, transparent 25%) 0 0 / 18px 18px,
        linear-gradient(135deg, transparent 75%, rgba(255,255,255,0.035) 75%) 0 0 / 18px 18px,
        #151a1f;
    }
    .easyuse-anima-aio-node-preview-box img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: contain;
      background: #10151a;
    }
    .easyuse-anima-aio-node-denoise-preview {
      position: relative;
      width: 100%;
      height: 100%;
      background: #10151a;
    }
    .easyuse-anima-aio-node-denoise-preview img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: contain;
      background: #10151a;
    }
    .easyuse-anima-aio-node-denoise-preview-label {
      position: absolute;
      left: 8px;
      bottom: 8px;
      max-width: calc(100% - 16px);
      padding: 3px 7px;
      overflow: hidden;
      color: #f4efe5;
      background: rgba(8, 12, 16, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.13);
      border-radius: 4px;
      font-size: 10px;
      line-height: 1.25;
      text-overflow: ellipsis;
      white-space: nowrap;
      pointer-events: none;
    }
    .${GENERATOR_VUE_NODE_CLASS} img.pointer-events-none.object-contain.contain-size,
    .${GENERATOR_VUE_NODE_CLASS} img.pointer-events-none.object-contain + .text-node-component-header-text,
    .${GENERATOR_VUE_NODE_CLASS} .text-node-component-header-text,
    .${GENERATOR_VUE_NODE_CLASS} .text-node-component-header-text.mt-1.text-center.text-xs,
    .lg-node:has(.easyuse-anima-aio-node-panel) .text-node-component-header-text,
    .lg-node:has(.easyuse-anima-aio-node-panel) .pt-2.text-center.text-xs.text-base-foreground,
    [data-node-id]:has(.easyuse-anima-aio-node-panel) .text-node-component-header-text,
    [data-node-id]:has(.easyuse-anima-aio-node-panel) .pt-2.text-center.text-xs.text-base-foreground,
    .${GENERATOR_VUE_NODE_CLASS} [data-testid="main-image"],
    .${GENERATOR_VUE_NODE_CLASS} .easyuse-anima-aio-native-live-preview-hidden {
      display: none !important;
    }
    .${GENERATOR_VUE_NODE_CLASS} .lg-node-content,
    .${GENERATOR_VUE_NODE_CLASS}.lg-node .lg-node-content {
      display: none !important;
    }
    .easyuse-anima-aio-node-preview-compare {
      position: relative;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background: #10151a;
      cursor: ew-resize;
      touch-action: none;
    }
    .easyuse-anima-aio-node-preview-layer {
      position: absolute;
      inset: 0;
      overflow: hidden;
    }
    .easyuse-anima-aio-node-preview-layer.after {
      clip-path: inset(0 0 0 var(--aio-compare-x, 50%));
    }
    .easyuse-anima-aio-node-preview-layer img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    .easyuse-anima-aio-node-preview-compare-labels {
      position: absolute;
      inset: 6px 6px auto 6px;
      z-index: 2;
      display: flex;
      justify-content: space-between;
      gap: 8px;
      pointer-events: none;
    }
    .easyuse-anima-aio-node-preview-divider {
      position: absolute;
      top: 0;
      bottom: 0;
      left: var(--aio-compare-x, 50%);
      width: 2px;
      transform: translateX(-1px);
      background: rgba(245, 241, 232, 0.92);
      box-shadow: 0 0 8px rgba(0,0,0,0.45);
      pointer-events: none;
    }
    .easyuse-anima-aio-node-preview-pane-label {
      max-width: min(44%, 260px);
      padding: 3px 6px;
      overflow: hidden;
      color: #f4efe5;
      background: rgba(10, 14, 18, 0.78);
      border: 1px solid rgba(255, 255, 255, 0.13);
      border-radius: 4px;
      font-size: 10px;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .easyuse-anima-aio-node-preview-pane-label.previous {
      text-align: right;
    }
    .easyuse-anima-aio-node-preview-placeholder {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
      color: #d9d2c7;
      text-align: center;
      padding: 12px;
    }
    .easyuse-anima-aio-node-preview-placeholder strong {
      font-size: 12px;
      font-weight: 700;
    }
    .easyuse-anima-aio-node-preview-placeholder span {
      max-width: 240px;
      color: #93a0a6;
      font-size: 10px;
      line-height: 1.35;
    }
    .easyuse-anima-aio-node-preview-meta {
      min-height: 16px;
      margin: 6px 0 7px;
      overflow: hidden;
      color: #aebbc0;
      font-size: 10px;
      line-height: 1.35;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .easyuse-anima-aio-node-preview-feed {
      display: flex;
      flex: 0 0 auto;
      gap: 6px;
      max-width: 100%;
      min-height: 0;
      margin: 0 0 7px;
      padding: 6px;
      overflow-x: auto;
      overflow-y: hidden;
      overscroll-behavior-x: contain;
      scrollbar-gutter: stable;
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 5px;
    }
    .easyuse-anima-aio-node-preview-feed[hidden] {
      display: none;
    }
    .easyuse-anima-aio-node-preview-thumb {
      position: relative;
      flex: 0 0 66px;
      width: 66px;
      height: 62px;
      padding: 0;
      overflow: hidden;
      background: #11161b;
      border: 1px solid #43515c;
      border-radius: 5px;
      cursor: pointer;
    }
    .easyuse-anima-aio-node-preview-thumb.active {
      border-color: #87c8eb;
      box-shadow: 0 0 0 1px rgba(135, 200, 235, 0.38);
    }
    .easyuse-anima-aio-node-preview-thumb img {
      width: 100%;
      height: 100%;
      display: block;
      object-fit: cover;
    }
    .easyuse-anima-aio-node-preview-thumb.pending {
      display: flex;
      align-items: center;
      justify-content: center;
      background:
        linear-gradient(135deg, rgba(135, 200, 235, 0.08), rgba(255, 255, 255, 0.02)),
        #11161b;
      border-style: dashed;
      cursor: default;
    }
    .easyuse-anima-aio-node-preview-thumb.pending::before {
      content: "";
      width: 18px;
      height: 18px;
      border: 2px solid rgba(174, 187, 192, 0.38);
      border-top-color: rgba(135, 200, 235, 0.88);
      border-radius: 50%;
      animation: easyuse-anima-aio-spin 0.9s linear infinite;
    }
    .easyuse-anima-aio-node-preview-thumb span {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      padding: 2px 4px;
      overflow: hidden;
      color: #f4efe5;
      background: rgba(8, 12, 16, 0.76);
      font-size: 9px;
      line-height: 1.2;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `;
  document.head.append(style);
}

const {
  createDialog,
  createNodeField,
  field,
} = aioCreateDialogPrimitives({
  document,
  ensureStyle,
  staticText: aioStaticText,
  text: aioText,
  resolveFieldPresentation: aioFieldPresentation,
  applyTooltip,
  applyTooltipText,
});

function widgetValue(node, name, fallback) {
  if (Object.prototype.hasOwnProperty.call(node?.__easyuseAnimaGeneratorUiValues || {}, name)) {
    return node.__easyuseAnimaGeneratorUiValues[name];
  }
  const widget = findWidget(node, name);
  return widget ? widget.value : fallback;
}

function setWidgetValue(node, name, value) {
  const widget = findWidget(node, name);
  if (widget) {
    widget.value = value;
    widget.callback?.(value);
  }
  node.__easyuseAnimaGeneratorUiValues ||= {};
  node.__easyuseAnimaGeneratorUiValues[name] = value;
}

/**
 * @param {unknown} value
 * @param {unknown} [fallback]
 * @returns {unknown}
 */
function firstValue(value, fallback = "") {
  if (Array.isArray(value)) {
    return value.length > 0 ? value[0] : fallback;
  }
  return value ?? fallback;
}

const {
  remember: rememberGeneratorProgress,
  rememberState: rememberGeneratorProgressState,
  find: generatorProgressForPreviewDetail,
  clear: clearGeneratorPreviewProgress,
} = aioCreatePreviewProgressTracker();


function clearGeneratorDenoisePreview(node, update = false) {
  const preview = node?.__easyuseAnimaGeneratorDenoisePreview;
  if (
    preview?.url
    && typeof URL !== "undefined"
    && typeof URL.revokeObjectURL === "function"
  ) {
    URL.revokeObjectURL(preview.url);
  }
  if (node) {
    delete node.__easyuseAnimaGeneratorDenoisePreview;
  }
  if (update && node?.__easyuseAnimaGeneratorPanelEl) {
    updateGeneratorDomSummary(node);
    scheduleGeneratorLayout(node);
  }
}

function setGeneratorDenoisePreview(node, blob, detail = {}) {
  if (
    !node
    || !blob
    || typeof URL === "undefined"
    || typeof URL.createObjectURL !== "function"
  ) {
    return;
  }
  const progress = generatorProgressForPreviewDetail(detail);
  clearGeneratorDenoisePreview(node);
  node.__easyuseAnimaGeneratorDenoisePreview = {
    url: URL.createObjectURL(blob),
    value: progress?.value ?? null,
    max: progress?.max ?? null,
  };
  updateGeneratorDomSummary(node);
  scheduleGeneratorLayout(node);
  markNodeDirty(node);
}

function generatorImageUrl(image) {
  if (!image || typeof image !== "object") {
    return "";
  }
  const params = new URLSearchParams();
  for (const key of ["filename", "subfolder", "type"]) {
    if (image[key] != null && image[key] !== "") {
      params.set(key, image[key]);
    }
  }
  if (!params.has("filename")) {
    return "";
  }
  // Browser image save/open must retain final-image workflow metadata.
  if (image.type !== "output" && image.stage !== "final") {
    params.set("preview", "webp;90");
  }
  const path = `/view?${params.toString()}`;
  return typeof api?.apiURL === "function" ? api.apiURL(path) : path;
}

function isSpecialSeed(value) {
  return GENERATOR_SPECIAL_SEEDS.includes(Number(value));
}

function clampGeneratorNumber(value, fallback, min, max) {
  const parsed = Number(value);
  const next = Number.isFinite(parsed) ? parsed : fallback;
  return Math.max(min, Math.min(max, next));
}

function normalizeGeneratorUsduAutoTileRange(usdu) {
  const defaults = DEFAULT_GENERATION_SETTINGS.upscale.usdu;
  const target = Math.trunc(clampGeneratorNumber(usdu.auto_tile_target, defaults.auto_tile_target, 64, 16384));
  let min = Math.trunc(clampGeneratorNumber(usdu.auto_tile_min, defaults.auto_tile_min, 64, 16384));
  let max = Math.trunc(clampGeneratorNumber(usdu.auto_tile_max, defaults.auto_tile_max, 64, 16384));
  max = Math.max(min, max);
  if (target < min) {
    min = target;
  }
  if (target > max) {
    max = target;
  }
  usdu.auto_tile_target = target;
  usdu.auto_tile_min = min;
  usdu.auto_tile_max = Math.max(min, max);
  return usdu;
}

function setGeneratorUsduAutoTileTarget(settings, value) {
  settings.upscale ||= {};
  settings.upscale.usdu ||= {};
  settings.upscale.usdu.auto_tile_target = Math.trunc(clampGeneratorNumber(value, 1024, 64, 16384));
  normalizeGeneratorUsduAutoTileRange(settings.upscale.usdu);
}

function isDetailerTargetName(name) {
  return name === "face" || name === "eye" || /^custom_\d+$/.test(name);
}

function isCustomDetailerTargetName(name) {
  return /^custom_\d+$/.test(String(name || ""));
}

function detailerTargetDefaults(targetName, family = "anima") {
  const detailerDefaults = aioGenerationDefaultsForFamily(family).detailer;
  const defaults = targetName === "eye" ? detailerDefaults.eye : detailerDefaults.face;
  const output = clone(defaults);
  if (isCustomDetailerTargetName(targetName)) {
    const suffix = String(targetName).split("_").pop();
    output.label = `Detailer Block ${suffix}`;
  }
  return output;
}

function detailerTargetTitle(targetName, target, index = 0) {
  if (target?.label) {
    return String(target.label);
  }
  if (targetName === "face") {
    return aioText("label.face");
  }
  if (targetName === "eye") {
    return aioText("label.eye");
  }
  const suffix = String(targetName || "").split("_").pop();
  return `Detailer Block ${suffix || index + 1}`;
}

function normalizeDetailerOrder(order, detailer = null) {
  const output = [];
  const appendTarget = (name) => {
    const normalized = String(name || "").trim();
    if (isDetailerTargetName(normalized) && !output.includes(normalized)) {
      output.push(normalized);
    }
  };
  for (const name of Array.isArray(order) ? order : DEFAULT_GENERATION_SETTINGS.detailer.order) {
    appendTarget(name);
  }
  if (detailer && typeof detailer === "object") {
    for (const [name, value] of Object.entries(detailer)) {
      if (["enabled", "order", "sam3"].includes(name) || !value || typeof value !== "object" || Array.isArray(value)) {
        continue;
      }
      appendTarget(name);
    }
  }
  for (const name of DEFAULT_GENERATION_SETTINGS.detailer.order) {
    appendTarget(name);
  }
  return output;
}

function nextDetailerTargetName(order, detailer = null) {
  const used = new Set(normalizeDetailerOrder(order, detailer));
  if (detailer && typeof detailer === "object") {
    for (const key of Object.keys(detailer)) {
      used.add(key);
    }
  }
  for (let index = 1; index < 1000; index += 1) {
    const candidate = `custom_${index}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
  return `custom_${Date.now()}`;
}

function normalizeGeneratorInputValues(node, settings = DEFAULT_GENERATION_SETTINGS) {
  const merged = mergeDefaults(DEFAULT_GENERATION_SETTINGS, settings);
  return {
    seed: normalizeSeedValue(widgetValue(node, "seed", merged.sampler.seed)),
    steps: Math.trunc(clampGeneratorNumber(
      widgetValue(node, "steps", merged.sampler.steps),
      DEFAULT_GENERATION_SETTINGS.sampler.steps,
      GENERATOR_NUMERIC_LIMITS.samplerSteps.min,
      GENERATOR_NUMERIC_LIMITS.samplerSteps.max,
    )),
    cfg: clampGeneratorNumber(
      widgetValue(node, "cfg", merged.sampler.cfg),
      DEFAULT_GENERATION_SETTINGS.sampler.cfg,
      GENERATOR_NUMERIC_LIMITS.samplerCfg.min,
      GENERATOR_NUMERIC_LIMITS.samplerCfg.max,
    ),
    sampler_name: String(widgetValue(node, "sampler_name", merged.sampler.sampler_name) || merged.sampler.sampler_name),
    scheduler: String(widgetValue(node, "scheduler", merged.sampler.scheduler) || merged.sampler.scheduler),
    denoise: clampGeneratorNumber(widgetValue(node, "denoise", merged.sampler.denoise), DEFAULT_GENERATION_SETTINGS.sampler.denoise, 0.0, 1.0),
    save_image: asBool(widgetValue(node, "save_image", merged.save.enabled), merged.save.enabled),
  };
}

function mergeVisibleGeneratorSettings(node, settings) {
  const next = migrateGeneratorPostprocessSettings(mergeDefaults(DEFAULT_GENERATION_SETTINGS, settings));
  const inputs = normalizeGeneratorInputValues(node, next);
  next.sampler.seed = inputs.seed;
  next.sampler.seed_after_generate = normalizeSeedControl(next.sampler.seed_after_generate);
  next.sampler.steps = inputs.steps;
  next.sampler.cfg = inputs.cfg;
  next.sampler.sampler_name = inputs.sampler_name;
  next.sampler.scheduler = inputs.scheduler;
  next.sampler.denoise = inputs.denoise;
  delete next.sampler.dave;
  delete next.highres?.backend;
  next.model_patches.aura_flow ||= {};
  delete next.model_patches.aura_flow.enabled;
  next.model_patches.aura_flow.shift = clampGeneratorNumber(
    next.model_patches.aura_flow.shift,
    DEFAULT_GENERATION_SETTINGS.model_patches.aura_flow.shift,
    GENERATOR_NUMERIC_LIMITS.auraFlowShift.min,
    GENERATOR_NUMERIC_LIMITS.auraFlowShift.max,
  );
  next.save.enabled = inputs.save_image;
  next.save.backend = ["image_saver", "comfy_save_image"].includes(next.save.backend)
    ? next.save.backend
    : "image_saver";
  delete next.save.filename_prefix;
  normalizeGeneratorPreviewSettings(next);
  return next;
}

function applyVisibleGeneratorSettings(node, settings) {
  setWidgetValue(node, "seed", settings.sampler.seed);
  setWidgetValue(node, "steps", settings.sampler.steps);
  setWidgetValue(node, "cfg", settings.sampler.cfg);
  setWidgetValue(node, "sampler_name", settings.sampler.sampler_name);
  setWidgetValue(node, "scheduler", settings.sampler.scheduler);
  setWidgetValue(node, "denoise", settings.sampler.denoise);
  setWidgetValue(node, "save_image", !!settings.save.enabled);
}

function syncGeneratorSettingsFromVisible(node) {
  const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
  if (!widget) {
    return;
  }
  writeSettings(
    node,
    widget,
    mergeVisibleGeneratorSettings(node, parseSettings(widget, DEFAULT_GENERATION_SETTINGS, node)),
    false
  );
}

function widgetOptions(node, name, fallback = []) {
  const current = widgetValue(node, name, null);
  if (name === "sampler_name") {
    return samplerNameOptions(current);
  }
  if (name === "scheduler") {
    return schedulerNameOptions(current);
  }
  const widget = findWidget(node, name);
  const values = widget?.options?.values;
  const options = Array.isArray(values) ? values : fallback;
  return aioChoiceOptionsWithCurrent(options, current);
}

function setWidgetValueIfChanged(node, name, value) {
  const widget = findWidget(node, name);
  const uiValues = node.__easyuseAnimaGeneratorUiValues || {};
  if (!widget && uiValues[name] === value) {
    return;
  }
  if (widget && widget.value === value && uiValues[name] === value) {
    return;
  }
  setWidgetValue(node, name, value);
}

function commitGeneratorSeedValue(node, seed, afterGenerate = null) {
  const seedWidget = findWidget(node, "seed");
  const settingsWidget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
  const settings = generatorSettings(node);
  settings.sampler.seed = seed;
  if (afterGenerate != null) {
    settings.sampler.seed_after_generate = normalizeSeedControl(afterGenerate);
  }
  const serializedSettings = JSON.stringify(settings);

  if (seedWidget) {
    seedWidget.value = seed;
  }
  node.__easyuseAnimaGeneratorUiValues ||= {};
  node.__easyuseAnimaGeneratorUiValues.seed = seed;
  if (settingsWidget) {
    settingsWidget.value = serializedSettings;
  }
  try {
    seedWidget?.callback?.(seed);
  } catch {
    // Widget callbacks are notifications after the durable state write.
  }
  try {
    settingsWidget?.callback?.(serializedSettings);
  } catch {
    // Hidden-widget callbacks are also best-effort notifications.
  }
}

function syncGeneratorSerializedWidgets(node, serialized = null) {
  const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
  const settings = generatorSettings(node);
  const value = settingsToCompactJson(settings);
  if (widget) {
    widget.value = value;
    widget.callback?.(value);
  }
  if (!serialized || !Array.isArray(serialized.widgets_values)) {
    return settings;
  }
  serialized.widgets_values.length = 0;
  serialized.widgets_values.push(value);
  return settings;
}

function markNodeDirty(node) {
  node.setDirtyCanvas?.(true, true);
  app.graph?.setDirtyCanvas?.(true, true);
}


function dispatchGeneratorCanvasWheelEvent(sourceEvent) {
  const canvas = app?.canvas?.canvas;
  if (!canvas) {
    return;
  }
  const event = new WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    view: window,
    deltaX: sourceEvent.deltaX,
    deltaY: sourceEvent.deltaY,
    deltaZ: sourceEvent.deltaZ,
    deltaMode: sourceEvent.deltaMode,
    clientX: sourceEvent.clientX,
    clientY: sourceEvent.clientY,
    screenX: sourceEvent.screenX,
    screenY: sourceEvent.screenY,
    ctrlKey: sourceEvent.ctrlKey,
    shiftKey: sourceEvent.shiftKey,
    altKey: sourceEvent.altKey,
    metaKey: sourceEvent.metaKey,
  });
  Object.defineProperty(event, "__easyuseAnimaForwarded", { value: true });
  canvas.dispatchEvent(event);
}

function forwardGeneratorPanelWheel(event) {
  if (event.__easyuseAnimaForwarded) {
    return false;
  }
  const panel = aioPanelFromWheelEvent(event);
  if (!panel) {
    return false;
  }
  if (consumeAioPanelWheel(event, panel)) {
    return true;
  }
  event.preventDefault();
  event.stopPropagation();
  event.stopImmediatePropagation?.();
  dispatchGeneratorCanvasWheelEvent(event);
  return true;
}

function installGeneratorWheelForwarder() {
  const runtimeWindow = /** @type {Window & typeof globalThis & {
   *   __easyuseAnimaAioWheelForwarderInstalled?: boolean
   * }} */ (window);
  if (runtimeWindow.__easyuseAnimaAioWheelForwarderInstalled) {
    return;
  }
  runtimeWindow.__easyuseAnimaAioWheelForwarderInstalled = true;
  // Node 2.0 handles wheel on an ancestor of the DOM widget, so ownership must
  // be decided during window capture before that ancestor can zoom the canvas.
  window.addEventListener("wheel", forwardGeneratorPanelWheel, {
    capture: true,
    passive: false,
  });
}

function generatorSettings(node) {
  const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
  return mergeVisibleGeneratorSettings(node, parseSettings(widget, DEFAULT_GENERATION_SETTINGS, node));
}

function writeGeneratorSettingsFromState(node, settings, markDirty = true) {
  const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
  writeSettings(node, widget, settings, markDirty);
}

function activateGeneratorPanel(node) {
  return generatorPanelRuntime.activatePanel(node);
}

function disposeGeneratorPanel(node) {
  return generatorPanelRuntime.disposePanel(node);
}

function renderGeneratorPanel(node, expectedLifecycle = null) {
  return generatorPanelRuntime.renderPanel(node, expectedLifecycle);
}

function ensureGeneratorPanel(node) {
  return generatorPanelRuntime.ensurePanel(node);
}

function updateGeneratorDomSummary(node) {
  return generatorPanelRuntime.updateSummary(node);
}

function scheduleGeneratorLayout(node) {
  return generatorPanelRuntime.scheduleLayout(node);
}

function scheduleGeneratorSummary(node) {
  return generatorPanelRuntime.scheduleSummary(node);
}

function refreshGeneratorSeedButtons(node) {
  return generatorPanelRuntime.refreshSeedButtons(node);
}

function syncGeneratorStateFromDom(node) {
  const settings = generatorSettings(node);
  writeGeneratorSettingsFromState(node, settings, false);
}

function randomSeed() {
  const limit = GENERATOR_MAX_SEED;
  let seed;
  if (globalThis.crypto?.getRandomValues) {
    const values = new Uint32Array(2);
    globalThis.crypto.getRandomValues(values);
    seed = Number((BigInt(values[0]) << 21n) + BigInt(values[1] & 0x1fffff)) % limit;
  } else {
    seed = Math.floor(Math.random() * limit);
  }
  return isSpecialSeed(seed) ? 0 : seed;
}



function isGeneratorGraphNode(node) {
  return !!aioGeneratorModelProfile(node);
}

function generatorGraphNodes() {
  if (Array.isArray(app.graph?._nodes)) {
    return app.graph._nodes.filter(isGeneratorGraphNode);
  }
  return Object.values(app.graph?._nodes_by_id || {}).filter(isGeneratorGraphNode);
}

function ensureButton(node, key, label, callback) {
  if (node.widgets?.some((widget) => widget.__easyuseAnimaAioButtonKey === key)) {
    return;
  }
  const widget = node.addWidget?.("button", label, null, callback, { serialize: false });
  if (widget) {
    widget.__easyuseAnimaAioButtonKey = key;
    widget.serialize = false;
  }
}

const generatorProfileApi = createAioProfileApiClient({
  fetchJson: easyuseAnimaFetchJson,
  encodeURIComponent,
});

const torchCompileRecommendationClient = createAioTorchCompileRecommendationClient({
  fetchJson: easyuseAnimaFetchJson,
});

const generatorProfileDialogs = aioCreateProfileDialogs({
  document,
  createDialog,
  text: aioText,
});

const generatorProfileRuntime = aioCreateProfileSettingsRuntime({
  document,
  createDialog,
  field,
  text: aioText,
  format: aioFormat,
  dialogs: generatorProfileDialogs,
  profileApi: generatorProfileApi,
  profileCore: {
    customValue: GENERATOR_PROFILE_CUSTOM_VALUE,
    builtinIds: aioBuiltinProfileIds,
    builtinSettings: aioBuiltinProfileSettings,
    fingerprint: aioProfileSettingsFingerprint,
    userValue: aioUserProfileValue,
    userName: aioUserProfileName,
    findUser: aioFindUserProfileByName,
    resolveValue: aioResolvedProfileValue,
  },
  settingsCore: {
    defaultSettings: DEFAULT_GENERATION_SETTINGS,
    defaultsForFamily: aioGenerationDefaultsForFamily,
    mergeDefaults,
    migratePostprocess: migrateGeneratorPostprocessSettings,
  },
  nodeAdapter: {
    getSettings: generatorSettings,
    applyVisibleSettings: applyVisibleGeneratorSettings,
    writeSettings: writeGeneratorSettingsFromState,
    renderPanel: renderGeneratorPanel,
    refreshPanels: refreshGeneratorPanels,
    markDirty: markNodeDirty,
  },
});

const {
  loadProfiles: loadGeneratorUserProfiles,
  syncValue: syncGeneratorProfileValue,
  displayLabel: generatorProfileDisplayLabel,
  open: openGeneratorProfileSettings,
} = generatorProfileRuntime;

const openInputSettings = aioCreateInputSettingsDialog({
  document,
  createDialog,
  field,
  selectInput,
  staticText: aioStaticText,
  text: aioText,
  defaultInputSettings: DEFAULT_INPUT_SETTINGS,
  inputSettingsWidget: INPUT_SETTINGS_WIDGET,
  findWidget,
  parseSettings,
  mergeDefaults,
  writeSettings,
});

const openPostprocessSettings = aioCreatePostprocessSettingsDialog({
  document,
  createDialog,
  field,
  checkbox,
  selectInput,
  numberInput,
  staticText: aioStaticText,
  text: aioText,
  defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
  generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
  findWidget,
  generatorSettings,
  mergeDefaults,
  clampNumber: clampGeneratorNumber,
  writeSettings,
  renderGeneratorPanel,
});

const openPreviewSettings = aioCreatePreviewSettingsDialog({
  document,
  createDialog,
  field,
  checkbox,
  numberInput,
  staticText: aioStaticText,
  text: aioText,
  defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
  generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
  findWidget,
  generatorSettings,
  mergeDefaults,
  clampNumber: clampGeneratorNumber,
  defaultPreviewIndex: aioDefaultPreviewIndex,
  applyVisibleSettings: applyVisibleGeneratorSettings,
  writeSettings,
  renderGeneratorPanel,
});

const {
  createStageOptimizationEditor,
  openHighresSettings,
  openUpscaleSettings,
} = aioCreateStageSettingsDialogs({
  document,
  rtxVsr: AIO_OPTIONAL_DEPENDENCY_SPECS.rtxVsr,
  controls: {
    bindDcwWarmup: aioBindDcwWarmup,
    createDialog,
    field,
    numberInput,
    checkbox,
    selectInput,
    reconcileSelectInput,
  },
  text: {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
  },
  settingsCore: {
    modelProfile: aioModelProfile,
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    fallbackSamplerNames: GENERATOR_FALLBACK_SAMPLER_NAMES,
    fallbackSchedulerNames: GENERATOR_FALLBACK_SCHEDULER_NAMES,
    numericLimits: GENERATOR_NUMERIC_LIMITS,
    mergeDefaults,
    clampNumber: clampGeneratorNumber,
    normalizeUsduAutoTileRange: normalizeGeneratorUsduAutoTileRange,
  },
  nodeAdapter: {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    getSettings: generatorSettings,
    widgetOptions,
    nodeInputChoiceOptions,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  },
  dependencyAdapter: {
    available: optionalDependencyAvailable,
    pack: optionalDependencyPack,
    status: optionalDependencyStatus,
    upscaleBackendMissingPacks,
    upscaleBackendMissingKeys: (backend) => aioUpscaleBackendDependencyKeys(backend)
      .filter((key) => optionalDependencyStatus(key) === "missing"),
    markMissingControl: aioMarkMissingDependencyControl,
    notifyMissing: notifyGeneratorMissingDependencies,
    load: loadGeneratorOptionalDependencies,
  },
});

const openDetailerSettings = aioCreateDetailerSettingsDialog({
  document,
  controls: {
    createDialog,
    field,
    checkbox,
    textInput,
    textareaInput,
    numberInput,
    selectInput,
    reconcileSelectInput,
  },
  text: {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
    applyTooltip,
  },
  settingsCore: {
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    fallbackSamplerNames: GENERATOR_FALLBACK_SAMPLER_NAMES,
    fallbackSchedulerNames: GENERATOR_FALLBACK_SCHEDULER_NAMES,
    numericLimits: GENERATOR_NUMERIC_LIMITS,
    mergeDefaults,
    clampNumber: clampGeneratorNumber,
    normalizeDetailerOrder,
    isCustomDetailerTargetName,
    nextDetailerTargetName,
    detailerTargetDefaults,
    detailerTargetTitle,
  },
  stageOptimizationEditor: createStageOptimizationEditor,
  nodeAdapter: {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    getSettings: generatorSettings,
    widgetOptions,
    nodeInputChoiceOptions,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  },
  dependencyAdapter: {
    available: optionalDependencyAvailable,
    pack: optionalDependencyPack,
    markMissingControl: aioMarkMissingDependencyControl,
    notifyMissing: notifyGeneratorMissingDependencies,
    load: loadGeneratorOptionalDependencies,
  },
});

const openSamplerSettings = aioCreateSamplerSettingsDialog({
  document,
  controls: {
    bindDcwWarmup: aioBindDcwWarmup,
    createDialog,
    field,
    numberInput,
    selectInput,
    checkbox,
    textInput,
    nodeInputControlForSpec,
    valueFromNodeInputControl,
  },
  text: {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
    applyTooltipText,
  },
  settingsCore: {
    modelProfile: aioModelProfile,
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    seedControls: GENERATOR_SEED_CONTROLS,
    specialSeedRandom: GENERATOR_SPECIAL_SEED_RANDOM,
    fallbackSamplerNames: GENERATOR_FALLBACK_SAMPLER_NAMES,
    fallbackSchedulerNames: GENERATOR_FALLBACK_SCHEDULER_NAMES,
    numericLimits: GENERATOR_NUMERIC_LIMITS,
    mergeDefaults,
    normalizeSeedControl,
    normalizeSeedValue,
    clampNumber: clampGeneratorNumber,
  },
  nodeAdapter: {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    parseSettings,
    mergeVisibleSettings: mergeVisibleGeneratorSettings,
    widgetOptions,
    applyVisibleSettings: applyVisibleGeneratorSettings,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  },
  dependencyAdapter: {
    backendDependencies: AIO_BACKEND_DEPENDENCIES,
    isLoaded: () => generatorOptionalDependencyState.loaded,
    available: optionalDependencyAvailable,
    pack: optionalDependencyPack,
    nodeInputMap,
    nodeInputTooltip,
    nodeInputSupported,
    markMissingControl: aioMarkMissingDependencyControl,
    notifyMissing: notifyGeneratorMissingDependencies,
    load: loadGeneratorOptionalDependencies,
  },
});

const openSaveSettings = aioCreateSaveSettingsDialog({
  document,
  controls: {
    createDialog,
    field,
    checkbox,
    selectInput,
    textInput,
    numberInput,
    textareaInput,
  },
  text: {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
    applyTooltip,
    applyTooltipText,
  },
  settingsCore: {
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    asBool,
    mergeDefaults,
  },
  nodeAdapter: {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    getSettings: generatorSettings,
    applyVisibleSettings: applyVisibleGeneratorSettings,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  },
});

const openAdvancedSettings = aioCreateAdvancedSettingsDialog({
  document,
  conditioningLocks: aioConditioningLocks,
  modelSettingsEditor: {
    create: (settings) => aioCreateMossSettingsSection({
      document,
      controls: { field, numberInput, checkbox, textInput, selectInput },
      text: aioText,
      defaults: aioGenerationDefaultsForFamily("moss_image").model_settings.moss_image,
      mergeDefaults,
      normalizeSeed: normalizeSeedValue,
    }, settings),
  },
  controls: {
    createDialog,
    field,
    numberInput,
    checkbox,
    textInput,
    selectInput,
  },
  text: {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
  },
  settingsCore: {
    modelProfile: aioModelProfile,
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    numericLimits: GENERATOR_NUMERIC_LIMITS,
    mergeDefaults,
    clampNumber: clampGeneratorNumber,
  },
  nodeAdapter: {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    getSettings: generatorSettings,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  },
  dependencyAdapter: {
    available: optionalDependencyAvailable,
    pack: optionalDependencyPack,
    markMissingControl: aioMarkMissingDependencyControl,
    notifyMissing: notifyGeneratorMissingDependencies,
    load: loadGeneratorOptionalDependencies,
  },
  recommendationAdapter: {
    recommend: (settings, context) => (
      torchCompileRecommendationClient.recommend(settings, context)
    ),
    diff: aioTorchCompileRecommendationDiff,
  },
});

const {
  activateGeneratorNativePreviewLifecycle,
  disposeGeneratorNativePreviewLifecycle,
  markGeneratorNativeLivePreviewHidden,
  suppressGeneratorDefaultPreview,
  scheduleGeneratorDefaultPreviewSuppression,
  handleGeneratorPreviewEvent,
  handleGeneratorProgressEvent,
  handleGeneratorProgressStateEvent,
  handleGeneratorDenoisePreviewEvent,
  handleGeneratorExecutingEvent,
  clearGeneratorDenoisePreviews,
} = aioCreateNativePreviewRuntime({
  environment: {
    document,
    window,
    MutationObserver: globalThis.MutationObserver,
    requestAnimationFrame: (callback) => requestAnimationFrame(callback),
    cancelAnimationFrame: (frame) => cancelAnimationFrame(frame),
    setTimeout: (callback, delay) => setTimeout(callback, delay),
    clearTimeout: (timer) => clearTimeout(timer),
  },
  constants: {
    generatorNodeType: GENERATOR_NODE_TYPES,
    generatorVueNodeClass: GENERATOR_VUE_NODE_CLASS,
  },
  storeAdapter: {
    getLegacyPreviewImages: () => app.nodePreviewImages,
    loadDirectStoreModules: () => Promise.all([
      // @ts-expect-error ComfyUI provides this host module at runtime.
      import("../../../stores/nodeOutputStore.js").catch(() => null),
      // @ts-expect-error ComfyUI provides this host module at runtime.
      import("../../../platform/workflow/management/stores/workflowStore.js").catch(() => null),
    ]),
    fetchFrontendHtml: () => easyuseAnimaFetchText("/"),
    importAssetModule: (url) => import(url),
  },
  previewCore: {
    deleteStoreEntry: aioDeletePreviewStoreEntry,
    eventDetail: aioPreviewEventDetail,
    images: aioPreviewImages,
    nodeIdsFromDetail: aioPreviewNodeIdsFromDetail,
    suppressDefaultPreview: aioSuppressDefaultPreview,
  },
  nodeAdapter: {
    getGraph: () => app.graph,
    listGeneratorNodes: generatorGraphNodes,
    addPreviewImages: addGeneratorPreviewImagesToNode,
    clearDenoisePreview: clearGeneratorDenoisePreview,
    setDenoisePreview: setGeneratorDenoisePreview,
    markDirty: markNodeDirty,
  },
  progressAdapter: {
    remember: rememberGeneratorProgress,
    rememberState: rememberGeneratorProgressState,
    clear: clearGeneratorPreviewProgress,
  },
});

const generatorPanelRuntime = aioCreateGeneratorPanelRuntime({
  document,
  window,
  rtxVsr: AIO_OPTIONAL_DEPENDENCY_SPECS.rtxVsr,
  dependencyAdapter: {
    status: optionalDependencyStatus,
    pack: optionalDependencyPack,
    upscaleBackendMissingPacks,
    notifyMissing: notifyGeneratorMissingDependencies,
    load: loadGeneratorOptionalDependencies,
  },
  requestAnimationFrame: (callback) => requestAnimationFrame(callback),
  cancelAnimationFrame: (frame) => cancelAnimationFrame(frame),
  panelMinHeight: GENERATOR_PANEL_MIN_HEIGHT,
  controls: {
    numberInput,
    checkbox,
    textareaInput,
    selectInput,
    createNodeField,
  },
  text: {
    get: aioText,
    format: aioFormat,
    applyTooltip,
  },
  settingsCore: {
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    specialSeedRandom: GENERATOR_SPECIAL_SEED_RANDOM,
    fallbackSamplerNames: GENERATOR_FALLBACK_SAMPLER_NAMES,
    fallbackSchedulerNames: GENERATOR_FALLBACK_SCHEDULER_NAMES,
    numericLimits: GENERATOR_NUMERIC_LIMITS,
    mergeDefaults,
    normalizeSeedControl,
    normalizeSeedValue,
    clampNumber: clampGeneratorNumber,
    normalizeUsduAutoTileRange: normalizeGeneratorUsduAutoTileRange,
    setUsduAutoTileTarget: setGeneratorUsduAutoTileTarget,
    normalizeDetailerOrder,
    detailerTargetDefaults,
    detailerTargetTitle,
  },
  nodeAdapter: {
    getSettings: generatorSettings,
    applyVisibleSettings: applyVisibleGeneratorSettings,
    writeSettings: writeGeneratorSettingsFromState,
    getModelProfile: aioGeneratorModelProfile,
    syncSettingsFromVisible: syncGeneratorSettingsFromVisible,
    widgetValue,
    widgetOptions,
    setWidgetValueIfChanged,
    commitSeedValue: commitGeneratorSeedValue,
    markDirty: markNodeDirty,
    ensureStyle,
    suppressDefaultPreview: suppressGeneratorDefaultPreview,
    markNativePreviewHidden: markGeneratorNativeLivePreviewHidden,
    imageUrl: generatorImageUrl,
    randomSeed,
    forwardPanelWheel: forwardGeneratorPanelWheel,
  },
  profileAdapter: {
    syncValue: syncGeneratorProfileValue,
    displayLabel: generatorProfileDisplayLabel,
  },
  previewAdapter: {
    mainImage: aioMainPreviewImage,
    selectedIndex: aioSelectedPreviewIndex,
    imageLabel: aioPreviewImageLabel,
    imageName: aioPreviewImageName,
    imageResolution: aioPreviewResolution,
    imageFileSize: aioPreviewFileSize,
  },
  actions: {
    openProfileSettings: openGeneratorProfileSettings,
    openSaveSettings,
    openSamplerSettings,
    openAdvancedSettings,
    openHighresSettings,
    openDetailerSettings,
    openUpscaleSettings,
    openPostprocessSettings,
    openPreviewSettings,
  },
});

function hookInputNode(node) {
  node.serialize_widgets = true;
  hideWidget(findWidget(node, INPUT_SETTINGS_WIDGET));
  ensureButton(node, "easyuse_anima_input_settings", "Settings...", () => openInputSettings(node));
}

function hookGeneratorNode(node) {
  activateGeneratorPanel(node);
  activateGeneratorNativePreviewLifecycle(node);
  node.serialize_widgets = true;
  suppressGeneratorDefaultPreview(node, { markDirty: false });
  hideWidget(findWidget(node, GENERATOR_SETTINGS_WIDGET));
  ensureGeneratorPanel(node);
  syncGeneratorStateFromDom(node);
  scheduleGeneratorDefaultPreviewSuppression(node);
}

function addGeneratorPreviewImagesToNode(node, nextImages, runId = "", options = {}) {
  if (!node || !Array.isArray(nextImages)) {
    return;
  }
  const replaceCurrentRun = !!options.replaceCurrentRun;
  if (!nextImages.length) {
    if (!replaceCurrentRun) {
      return;
    }
    clearGeneratorDenoisePreview(node);
    const settings = generatorSettings(node);
    const terminalState = aioResolveTerminalPreviewState(
      node.__easyuseAnimaGeneratorPreviewFeedImages,
      settings,
      runId,
    );
    node.__easyuseAnimaGeneratorCurrentRunImages = terminalState.currentRunImages;
    node.__easyuseAnimaGeneratorPreviewFeedImages = terminalState.previewFeedImages;
    node.__easyuseAnimaGeneratorPreviewImages = terminalState.previewImages;
    if (terminalState.selectedIndex >= 0) {
      node.__easyuseAnimaSelectedPreviewIndex = terminalState.selectedIndex;
    } else {
      delete node.__easyuseAnimaSelectedPreviewIndex;
    }
    updateGeneratorDomSummary(node);
    scheduleGeneratorSummary(node);
    scheduleGeneratorLayout(node);
    markNodeDirty(node);
    return;
  }
  clearGeneratorDenoisePreview(node);
  const settings = generatorSettings(node);
  const currentImages = Array.isArray(node.__easyuseAnimaGeneratorCurrentRunImages)
    ? node.__easyuseAnimaGeneratorCurrentRunImages
    : [];
  const currentRunId = String(currentImages[0]?.__aio_run_id || "");
  const currentBase = replaceCurrentRun || (runId && currentRunId && currentRunId !== runId)
    ? []
    : currentImages;
  const taggedNextImages = aioTagPreviewRun(nextImages, runId, currentBase.length);
  node.__easyuseAnimaGeneratorCurrentRunImages = aioMergePreviewImages(currentBase, taggedNextImages, runId);
  if (settings.preview.image_feed) {
    const feedBase = replaceCurrentRun
      ? aioRemovePreviewRun(node.__easyuseAnimaGeneratorPreviewFeedImages, runId)
      : node.__easyuseAnimaGeneratorPreviewFeedImages;
    node.__easyuseAnimaGeneratorPreviewFeedImages = aioAppendPreviewFeed(
      feedBase,
      taggedNextImages,
      settings,
      runId,
      DEFAULT_GENERATION_SETTINGS.preview.feed_count,
    );
    node.__easyuseAnimaGeneratorPreviewImages = node.__easyuseAnimaGeneratorPreviewFeedImages;
  } else {
    node.__easyuseAnimaGeneratorPreviewImages = node.__easyuseAnimaGeneratorCurrentRunImages;
  }
  node.__easyuseAnimaSelectedPreviewIndex = aioDefaultPreviewIndex(node.__easyuseAnimaGeneratorPreviewImages);
  updateGeneratorDomSummary(node);
  scheduleGeneratorSummary(node);
  scheduleGeneratorLayout(node);
  markNodeDirty(node);
}

function updateGeneratorExecutedStatus(node, message) {
  if (!node) {
    return;
  }
  void aioSeedTransaction.consumeExecution(node, message);
  const nextImages = aioPreviewImages(message);
  const runId = aioPreviewRunId(message);
  addGeneratorPreviewImagesToNode(node, nextImages, runId, { replaceCurrentRun: true });
  node.__easyuseAnimaGeneratorStatus = {
    status: String(firstValue(message?.status, "generated") || "generated"),
    width: Number(firstValue(message?.width, 0)),
    height: Number(firstValue(message?.height, 0)),
    unet_name: String(firstValue(message?.unet_name, "")),
    sampler_backend: String(firstValue(message?.sampler_backend, "")),
  };
  updateGeneratorDomSummary(node);
}

const aioSeedQueueOwner = createQueueUiTransactionOwner();
let aioSeedTransaction;
const aioExecutedEventContext = createExecutedEventContext(api, {
  finishPrompt: (promptId) => aioSeedTransaction.finishPrompt(promptId),
});
aioSeedTransaction = createAioSeedTransaction({
  owner: aioSeedQueueOwner,
  executedContext: aioExecutedEventContext,
  maximum: AIO_GENERATOR_UINT64_MAX_SEED,
  findWidget,
  readSelection: (node) => {
    const settings = generatorSettings(node);
    return {
      requestedSeed: settings.sampler.seed,
      storedAfterGenerate: settings.sampler.seed_after_generate,
    };
  },
  publishLastSeed: (node, seed) => {
    node.__easyuseAnimaLastExecutedSeed = seed;
    refreshGeneratorSeedButtons(node);
    return true;
  },
  publishConcreteNextSeed: (node, seed) => (
    generatorPanelRuntime.updateSeed(node, seed, { markDirty: false })
  ),
});
const aioSeedHookLifecycle = createHostHookRuntimeLifecycle(
  app,
  AIO_SEED_TRANSACTION_OWNER,
);
let aioSeedTransactionGraphHost;

function installAioSeedRuntime() {
  aioExecutedEventContext.install();
  const graphHost = app?.graph || null;
  const replace = aioSeedTransactionGraphHost !== undefined
    && graphHost != null
    && graphHost !== aioSeedTransactionGraphHost;
  const installed = aioSeedHookLifecycle.install(
    "aio-seed-transaction",
    () => registerHostHookCallbacks({
      owner: AIO_SEED_TRANSACTION_OWNER,
      queueHost: api,
      graphHost,
      beforeQueue: ({ args }) => {
        const issue = aioImageInputIssue(args?.[1]?.output);
        if (issue) {
          const message = aioText(issue);
          void generatorProfileDialogs.alert(message, "warn", aioText("image.review"));
          throw new Error(message);
        }
        return aioSeedTransaction.captureQueue(
          aioListAttachedGeneratorNodes(app.graph, isGeneratorGraphNode),
        );
      },
      afterQueue: (context) => aioSeedTransaction.acceptQueue(
        context.callbackState,
        context,
      ),
      onGraphClear: () => aioSeedTransaction.clear(),
    }),
    { replace },
  );
  if (installed) {
    aioSeedTransactionGraphHost = graphHost;
  }
  return installed;
}

function disposeAioSeedRuntime() {
  aioSeedTransactionGraphHost = undefined;
  let changed = aioSeedHookLifecycle.dispose();
  changed = aioExecutedEventContext.dispose() || changed;
  changed = aioSeedTransaction.dispose() || changed;
  return changed;
}

const aioExtensionRuntime = aioCreateExtensionRuntime({
  api,
  constants: {
    inputNodeType: INPUT_NODE_TYPE,
    generatorNodeType: GENERATOR_NODE_TYPES,
    generatorPreviewEvent: GENERATOR_PREVIEW_EVENT,
  },
  setup: {
    ensureStyle,
    installWheelForwarder: installGeneratorWheelForwarder,
    watchLocale: easyuseAnimaWatchLocale,
    refreshPanels: refreshGeneratorPanels,
    handlePreviewEvent: handleGeneratorPreviewEvent,
    handleProgressEvent: handleGeneratorProgressEvent,
    handleProgressStateEvent: handleGeneratorProgressStateEvent,
    handleDenoisePreviewEvent: handleGeneratorDenoisePreviewEvent,
    handleExecutingEvent: handleGeneratorExecutingEvent,
    clearDenoisePreviews: clearGeneratorDenoisePreviews,
    loadSamplerOptions: loadGeneratorSamplerOptions,
    loadUserProfiles: loadGeneratorUserProfiles,
    installSeedRuntime: installAioSeedRuntime,
    disposeSeedRuntime: disposeAioSeedRuntime,
    warnUserProfiles(error) {
      console.warn("[EasyUseAnima] Failed to load AiO user profiles.", error);
    },
    installJpegWorkflowImport() {
      aioInstallJpegWorkflowImport(app);
    },
  },
  nodes: {
    suppressDefaultPreview: suppressGeneratorDefaultPreview,
    hookInputNode,
    hookGeneratorNode,
    syncSerializedWidgets: syncGeneratorSerializedWidgets,
    scheduleDefaultPreviewSuppression: scheduleGeneratorDefaultPreviewSuppression,
    updateExecutedStatus: updateGeneratorExecutedStatus,
    scheduleLayout: scheduleGeneratorLayout,
    disposePanel: disposeGeneratorPanel,
    disposeNativePreviewLifecycle: disposeGeneratorNativePreviewLifecycle,
    hookSeedNode: aioSeedTransaction.hookNode,
    disposeSeedNode: aioSeedTransaction.disposeNode,
  },
});

app.registerExtension({
  name: "easyuse-anima.aio",
  ...aioExtensionRuntime,
});
