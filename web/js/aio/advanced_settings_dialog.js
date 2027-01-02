// @ts-check

/**
 * @typedef {object} AioAdvancedDialogControls
 * @property {(title: any, subtitle: any) => {backdrop: any, body: any, actions: any}} createDialog
 * @property {(section: any, label: any, control: any, tooltipKey?: string) => any} field
 * @property {(value: any, step?: string) => any} numberInput
 * @property {(value: any) => any} checkbox
 * @property {(value: any) => any} textInput
 * @property {(options: any[], value: any) => any} selectInput
 */

/**
 * @typedef {object} AioAdvancedDialogText
 * @property {(value: any) => string} staticText
 * @property {(key: string) => string} get
 * @property {(key: string, values?: Record<string, any>) => string} format
 */

/**
 * @typedef {object} AioAdvancedDialogSettingsCore
 * @property {(family?: string) => any} modelProfile
 * @property {any} defaultGenerationSettings
 * @property {any} numericLimits
 * @property {(defaults: any, current: any) => any} mergeDefaults
 * @property {(value: any, fallback: number, min: number, max: number) => number} clampNumber
 */

/**
 * @typedef {object} AioAdvancedDialogNodeAdapter
 * @property {string} generatorSettingsWidget
 * @property {(node: any, name: string) => any} findWidget
 * @property {(node: any) => any} getSettings
 * @property {(node: any, widget: any, settings: any) => void} writeSettings
 * @property {(node: any) => void} renderPanel
 */

/**
 * @typedef {object} AioAdvancedDialogDependencyAdapter
 * @property {(key: string) => boolean} available
 * @property {(key: string) => string} pack
 * @property {(control: any, missing: boolean, message?: string) => void} markMissingControl
 * @property {(backend: string, keys: string[]) => boolean} notifyMissing
 * @property {(options?: Record<string, any>) => Promise<any>} load
 */

/**
 * @typedef {object} AioAdvancedDialogRecommendationAdapter
 * @property {(settings: any, context?: Record<string, any>) => Promise<any>} recommend
 * @property {(current: any, values: any) => Array<{name: string, current: any, recommended: any}>} diff
 */

/**
 * @typedef {object} AioAdvancedSettingsDialogDependencies
 * @property {any} document
 * @property {AioAdvancedDialogControls} controls
 * @property {AioAdvancedDialogText} text
 * @property {AioAdvancedDialogSettingsCore} settingsCore
 * @property {AioAdvancedDialogNodeAdapter} nodeAdapter
 * @property {AioAdvancedDialogDependencyAdapter} dependencyAdapter
 * @property {AioAdvancedDialogRecommendationAdapter} recommendationAdapter
 * @property {{create: (settings: any) => any}} [modelSettingsEditor]
 * @property {(values:any) => any} conditioningLocks
 */

const DAVE_STAGE_IDS = Object.freeze([
  "first_pass",
  "highres",
  "detailer",
  "upscale",
]);

/** @type {Readonly<Record<string, Readonly<Record<string, boolean>>>>} */
const DAVE_STAGE_SCOPE_PRESETS = Object.freeze({
  first_pass_only: Object.freeze({
    first_pass: true,
    highres: false,
    detailer: false,
    upscale: false,
  }),
  all_sampling_stages: Object.freeze({
    first_pass: true,
    highres: true,
    detailer: true,
    upscale: true,
  }),
});

const SAFE_PAG_STAGE_IDS = Object.freeze([
  "first_pass",
  "highres",
  "detailer",
  "upscale",
]);

/** @type {Readonly<Record<string, Readonly<Record<string, boolean>>>>} */
const SAFE_PAG_STAGE_SCOPE_PRESETS = Object.freeze({
  first_pass_only: Object.freeze({
    first_pass: true,
    highres: false,
    detailer: false,
    upscale: false,
  }),
  all_sampling_stages: Object.freeze({
    first_pass: true,
    highres: true,
    detailer: true,
    upscale: true,
  }),
});

const SAGE_STAGE_IDS = Object.freeze([
  "first_pass",
  "highres",
  "detailer",
  "upscale",
]);

/** @type {Readonly<Record<string, Readonly<Record<string, boolean>>>>} */
const SAGE_STAGE_SCOPE_PRESETS = Object.freeze({
  first_pass_only: Object.freeze({
    first_pass: true,
    highres: false,
    detailer: false,
    upscale: false,
  }),
  all_sampling_stages: Object.freeze({
    first_pass: true,
    highres: true,
    detailer: true,
    upscale: true,
  }),
});

function daveStageScopePreset(scope) {
  for (const [preset, expected] of Object.entries(DAVE_STAGE_SCOPE_PRESETS)) {
    if (DAVE_STAGE_IDS.every((stageId) => !!scope?.[stageId] === expected[stageId])) {
      return preset;
    }
  }
  return "custom";
}

function safePagStageScopePreset(scope) {
  for (const [preset, expected] of Object.entries(SAFE_PAG_STAGE_SCOPE_PRESETS)) {
    if (SAFE_PAG_STAGE_IDS.every((stageId) => !!scope?.[stageId] === expected[stageId])) {
      return preset;
    }
  }
  return "custom";
}

function sageStageScopePreset(scope) {
  for (const [preset, expected] of Object.entries(SAGE_STAGE_SCOPE_PRESETS)) {
    if (SAGE_STAGE_IDS.every((stageId) => !!scope?.[stageId] === expected[stageId])) {
      return preset;
    }
  }
  return "custom";
}

/**
 * Own the Advanced settings dialog, model-patch dependency locks, visibility,
 * and Apply/Cancel lifecycle. Extension registration, dependency discovery,
 * generator-panel rendering, and durable storage remain adapters.
 *
 * @param {AioAdvancedSettingsDialogDependencies} dependencies
 * @returns {(node: any) => void}
 */
export function aioCreateAdvancedSettingsDialog(dependencies) {
  const {
    document,
    controls,
    text,
    settingsCore,
    nodeAdapter,
    dependencyAdapter,
    recommendationAdapter,
    modelSettingsEditor,
    conditioningLocks,
  } = dependencies;
  const {
    createDialog,
    field,
    numberInput,
    checkbox,
    textInput,
    selectInput,
  } = controls;
  const {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
  } = text;
  const {
    modelProfile,
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    numericLimits: GENERATOR_NUMERIC_LIMITS,
    mergeDefaults,
    clampNumber: clampGeneratorNumber,
  } = settingsCore;
  const {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    getSettings: generatorSettings,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  } = nodeAdapter;
  const {
    available: optionalDependencyAvailable,
    pack: optionalDependencyPack,
    markMissingControl: aioMarkMissingDependencyControl,
    notifyMissing: notifyMissingDependency,
    load: loadGeneratorOptionalDependencies,
  } = dependencyAdapter;
  const {
    recommend: recommendTorchCompile,
    diff: torchCompileRecommendationDiff,
  } = recommendationAdapter;

  function openAdvancedSettings(node) {
    const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
    const settings = generatorSettings(node);
    let profile = modelProfile(settings.model_family);
    let capabilities = profile.capabilities;
    const { backdrop, body, actions } = createDialog(
      "Advanced Options",
      "Advanced generation options stay in a popup and are serialized as versioned settings."
    );

    /** @param {string} title @param {boolean} [expanded] */
    const makeSubsection = (title, expanded = undefined) => {
      const folded = expanded !== undefined;
      const section = folded ? document.createElement("details") : document.createElement("div");
      section.className = "easyuse-anima-aio-subsection" + (folded ? " easyuse-anima-aio-fold" : "");
      if (folded) Object.assign(section, { open: !!expanded });
      section.append(Object.assign(document.createElement(folded ? "summary" : "h4"), {
        textContent: aioStaticText(title),
      }));
      return section;
    };
    const modelSettings = modelSettingsEditor?.create(settings);
    if (modelSettings) body.append(modelSettings.element);

    const conditioning = document.createElement("section");
    conditioning.className = "easyuse-anima-aio-section full";
    conditioning.append(Object.assign(document.createElement("h3"), {
      textContent: aioStaticText("Conditioning"),
    }));
    const negpipSettings = settings.negpip || DEFAULT_GENERATION_SETTINGS.negpip;
    const negpipMode = field(
      conditioning,
      "NegPip",
      selectInput([
        { value: "off", label: aioText("option.negpipOff") },
        { value: "on", label: aioText("option.negpipOn") },
        { value: "turbo", label: aioText("option.negpipTurbo") },
      ], negpipSettings.mode || "off"),
      "tip.negpipMode",
    );
    const negpipWarning = document.createElement("div");
    negpipWarning.className = "easyuse-anima-aio-warning";
    negpipWarning.setAttribute("aria-live", "polite");
    negpipWarning.hidden = true;
    conditioning.append(negpipWarning);
    const moss = profile.family === "moss_image" ? (() => {
      const saved = mergeDefaults(DEFAULT_GENERATION_SETTINGS.moss_encoding, settings.moss_encoding);
      const layer = field(conditioning, "MossYume L32", selectInput([
        { value: "off", label: aioText("option.negpipOff") },
        { value: "l32", label: "L32" },
        { value: "l32_1_23", label: "L32 + α = 1.23" },
      ], saved.layer), "tip.mossLayer");
      const weight = field(conditioning, "MOSS Prompt Weight", checkbox(saved.prompt_weight), "tip.mossWeight");
      const strength = field(conditioning, "MOSS Weight Strength", numberInput(saved.strength, "0.05"), "tip.mossStrength");
      strength.min = "0";
      strength.max = "4";
      return { layer, weight, strength };
    })() : null;
    body.append(conditioning);

    const modelPatches = document.createElement("section");
    modelPatches.className = "easyuse-anima-aio-section full";
    modelPatches.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText("Model Patch / Optimization") }));

    const auraShift = field(
      modelPatches,
      settings.model_family === "krea2" ? "FLUX shift (mu)" : "AuraFlow shift",
      numberInput(settings.model_patches.aura_flow.shift, settings.model_family === "krea2" ? "0.01" : "0.5"),
      "tip.shift",
    );
    auraShift.min = String(GENERATOR_NUMERIC_LIMITS.auraFlowShift.min);
    auraShift.max = String(GENERATOR_NUMERIC_LIMITS.auraFlowShift.max);

    const daveLabel = `DAVE (${profile.label})`;
    const dave = makeSubsection(daveLabel, !!settings.model_patches.dave.enabled);
    const daveEnabled = field(dave, "Use DAVE", checkbox(settings.model_patches.dave.enabled), "tip.daveEnabled");
    const daveMask = field(dave, "Mask", textInput(settings.model_patches.dave.mask || "auto"), "tip.daveMask");
    const daveStrength = field(dave, "DAVE strength", numberInput(settings.model_patches.dave.strength ?? 0.30, "0.01"), "tip.daveStrength");
    const daveTau = field(dave, "DAVE tau", numberInput(settings.model_patches.dave.tau ?? 0.06, "0.01"), "tip.daveTau");
    const daveStageScope = settings.model_patches.dave.stage_scope
      || DEFAULT_GENERATION_SETTINGS.model_patches.dave.stage_scope;
    const daveStagePreset = field(
      dave,
      "DAVE stages",
      selectInput([
        {
          value: "first_pass_only",
          label: aioText("option.daveScopeFirstPassOnly"),
        },
        {
          value: "all_sampling_stages",
          label: aioText("option.daveScopeAllSamplingStages"),
        },
        {
          value: "custom",
          label: aioText("option.daveScopeCustom"),
        },
      ], daveStageScopePreset(daveStageScope)),
      "tip.daveStagePreset",
    );
    const daveCustomStages = makeSubsection("Custom DAVE stages");
    const daveFirstPass = field(
      daveCustomStages,
      "First pass",
      checkbox(daveStageScope.first_pass),
      "tip.daveStageFirstPass",
    );
    const daveHighres = field(
      daveCustomStages,
      "Highres",
      checkbox(daveStageScope.highres),
      "tip.daveStageHighres",
    );
    const daveDetailer = field(
      daveCustomStages,
      "Detailer",
      checkbox(daveStageScope.detailer),
      "tip.daveStageDetailer",
    );
    const daveUpscale = field(
      daveCustomStages,
      "Upscale (USDU)",
      checkbox(daveStageScope.upscale),
      "tip.daveStageUpscale",
    );
    dave.append(daveCustomStages);
    daveStrength.min = "0";
    daveTau.min = "0";
    daveTau.max = "1";

    const detail = document.createElement("div");
    detail.className = "easyuse-anima-aio-subsection";
    const dd = settings.model_patches.detail_daemon ?? DEFAULT_GENERATION_SETTINGS.model_patches.detail_daemon;
    const detailEnabled = field(detail, "Detail Daemon", checkbox(dd.enabled), "tip.detailDaemon");
    const detailOptions = document.createElement("div");
    detail.append(detailOptions);
    const detailMore = document.createElement("details");
    detailMore.append(Object.assign(document.createElement("summary"), {
      textContent: aioText("field.ddMore"),
    }));
    /** @param {string} key @param {string} label @param {number} min @param {number} max */
    function detailNumber(key, label, min, max) {
      const control = field(key === "detail_amount" ? detailOptions : detailMore,
        aioText(label), numberInput(dd[key], "0.01"), key === "cfg_scale_override" ? "tip.ddCfg" : "tip.detailDaemon");
      control.min = String(min);
      control.max = String(max);
      control.setAttribute("aria-label", aioText(label));
      return { key, control, min, max };
    }
    const detailAmount = detailNumber("detail_amount", "field.ddAmount", -1, 1);
    const detailStart = detailNumber("start_percent", "field.ddStart", 0, 1);
    const detailEnd = detailNumber("end_percent", "field.ddEnd", 0, 1);
    const detailNumbers = [
      detailAmount, detailStart, detailEnd,
      detailNumber("bias", "field.ddPeak", 0, 1),
      detailNumber("cfg_scale_override", "field.ddCfg", 0, 30),
    ];
    const detailStages = Object.entries({
      first_pass: "First pass", highres: "Highres", detailer: "Detailer", upscale: "Upscale (USDU)",
    }).map(([key, label]) => ({ key, control: field(detailMore, label, checkbox(dd.stage_scope[key])) }));
    const detailWarning = document.createElement("div");
    detailWarning.className = "easyuse-anima-aio-warning";
    detailWarning.setAttribute("aria-live", "polite");
    detailWarning.textContent = aioText("warning.ddRange");
    detailOptions.append(detailMore, detailWarning);
    const refreshDetail = () => {
      detailOptions.hidden = !detailEnabled.checked;
      const start = Number.parseFloat(detailStart.control.value);
      const end = Number.parseFloat(detailEnd.control.value);
      detailWarning.hidden = !detailEnabled.checked || (
        start >= 0 && start < end && end <= 1
        && detailStages.some(({ control }) => control.checked)
      );
    };
    detail.addEventListener("input", refreshDetail);
    detailEnabled.addEventListener("change", refreshDetail);
    refreshDetail();

    const safePagSettings = settings.model_patches.safe_pag || DEFAULT_GENERATION_SETTINGS.model_patches.safe_pag;
    const safePag = makeSubsection("Anima Safe PAG", !!safePagSettings.enabled);
    const safePagEnabled = field(safePag, "Use Safe PAG", checkbox(safePagSettings.enabled), "tip.safePagEnabled");
    const safePagStageScope = (
      safePagSettings.stage_scope
      && typeof safePagSettings.stage_scope === "object"
      && !Array.isArray(safePagSettings.stage_scope)
    )
      ? safePagSettings.stage_scope
      : Object.fromEntries(SAFE_PAG_STAGE_IDS.map((stageId) => [stageId, false]));
    const safePagStagePreset = field(
      safePag,
      "Safe PAG stages",
      selectInput([
        {
          value: "first_pass_only",
          label: aioText("option.safePagScopeFirstPassOnly"),
        },
        {
          value: "all_sampling_stages",
          label: aioText("option.safePagScopeAllSamplingStages"),
        },
        {
          value: "custom",
          label: aioText("option.safePagScopeCustom"),
        },
      ], safePagStageScopePreset(safePagStageScope)),
      "tip.safePagStagePreset",
    );
    const safePagCustomStages = makeSubsection("Custom Safe PAG stages");
    const safePagFirstPass = field(
      safePagCustomStages,
      "First pass",
      checkbox(safePagStageScope.first_pass),
      "tip.safePagStageFirstPass",
    );
    const safePagHighres = field(
      safePagCustomStages,
      "Highres",
      checkbox(safePagStageScope.highres),
      "tip.safePagStageHighres",
    );
    const safePagDetailer = field(
      safePagCustomStages,
      "Detailer",
      checkbox(safePagStageScope.detailer),
      "tip.safePagStageDetailer",
    );
    const safePagUpscale = field(
      safePagCustomStages,
      "Upscale (USDU)",
      checkbox(safePagStageScope.upscale),
      "tip.safePagStageUpscale",
    );
    safePag.append(safePagCustomStages);
    const safePagScale = field(safePag, "Safe PAG scale", numberInput(safePagSettings.scale ?? 4.0, "0.1"), "tip.safePagScale");
    const safePagBlocks = field(safePag, "Safe PAG blocks", textInput(safePagSettings.block_indices || "18"), "tip.safePagBlocks");
    const safePagPerturbation = field(
      safePag,
      "PAG perturbation",
      numberInput(safePagSettings.perturbation_strength ?? 0.75, "0.01"),
      "tip.safePagPerturbation",
    );
    const safePagHeads = field(safePag, "PAG heads", textInput(safePagSettings.head_indices || ""), "tip.safePagHeads");
    const safePagStart = field(
      safePag,
      "PAG start percent",
      numberInput(safePagSettings.start_percent ?? 0.0, "0.001"),
      "tip.safePagStart",
    );
    const safePagEnd = field(
      safePag,
      "PAG end percent",
      numberInput(safePagSettings.end_percent ?? 0.7, "0.001"),
      "tip.safePagEnd",
    );
    const safePagRescale = field(safePag, "PAG rescale", numberInput(safePagSettings.rescale ?? 0.2, "0.01"), "tip.safePagRescale");
    const safePagRescaleMode = field(
      safePag,
      "PAG rescale mode",
      selectInput(["full", "partial"], safePagSettings.rescale_mode || "full"),
      "tip.safePagRescaleMode",
    );
    safePagScale.min = "0";
    safePagScale.max = "100";
    safePagPerturbation.min = "0";
    safePagPerturbation.max = "1";
    safePagStart.min = "0";
    safePagStart.max = "1";
    safePagEnd.min = "0";
    safePagEnd.max = "1";
    safePagRescale.min = "0";
    safePagRescale.max = "1";

    const kj = makeSubsection("Optimization", !!(
      settings.model_patches.kj.fp16_accumulation || settings.model_patches.kj.torch_compile.enabled
      || settings.model_patches.kj.sage_attention !== "disabled"
    ));
    const kjPatches = document.createElement("div");
    kj.append(kjPatches);
    const fp16Accum = field(kjPatches, "KJNodes FP16 accum", checkbox(settings.model_patches.kj.fp16_accumulation), "tip.kjFp16Accum");

    const sage = makeSubsection("SageAttention (KJNodes)");
    const sageAttention = field(
      sage,
      "Mode",
      selectInput([
        "disabled",
        "auto",
        "sageattn_qk_int8_pv_fp16_cuda",
        "sageattn_qk_int8_pv_fp16_triton",
        "sageattn_qk_int8_pv_fp8_cuda",
        "sageattn_qk_int8_pv_fp8_cuda++",
        "sageattn3",
        "sageattn3_per_block_mean",
      ], settings.model_patches.kj.sage_attention),
      "tip.kjSageMode",
    );
    const sageStageScope = (
      settings.model_patches.kj.sage_stage_scope
      && typeof settings.model_patches.kj.sage_stage_scope === "object"
      && !Array.isArray(settings.model_patches.kj.sage_stage_scope)
    )
      ? settings.model_patches.kj.sage_stage_scope
      : Object.fromEntries(SAGE_STAGE_IDS.map((stageId) => [stageId, false]));
    const sageStagePreset = field(
      sage,
      "SageAttention stages",
      selectInput([
        {
          value: "first_pass_only",
          label: aioText("option.sageScopeFirstPassOnly"),
        },
        {
          value: "all_sampling_stages",
          label: aioText("option.sageScopeAllSamplingStages"),
        },
        {
          value: "custom",
          label: aioText("option.sageScopeCustom"),
        },
      ], sageStageScopePreset(sageStageScope)),
      "tip.sageStagePreset",
    );
    const sageCustomStages = makeSubsection("Custom SageAttention stages");
    const sageFirstPass = field(
      sageCustomStages,
      "First pass",
      checkbox(sageStageScope.first_pass),
      "tip.sageStageFirstPass",
    );
    const sageHighres = field(
      sageCustomStages,
      "Highres",
      checkbox(sageStageScope.highres),
      "tip.sageStageHighres",
    );
    const sageDetailer = field(
      sageCustomStages,
      "Detailer",
      checkbox(sageStageScope.detailer),
      "tip.sageStageDetailer",
    );
    const sageUpscale = field(
      sageCustomStages,
      "Upscale (USDU)",
      checkbox(sageStageScope.upscale),
      "tip.sageStageUpscale",
    );
    sage.append(sageCustomStages);
    const sageAllowCompile = field(sage, "Allow compile", checkbox(settings.model_patches.kj.sage_allow_compile), "tip.kjSageCompile");
    kjPatches.append(sage);

    const torch = makeSubsection("Block Compile");
    const savedCompileProvider = settings.model_patches.kj.torch_compile.provider || "kj";
    const compileProviderOptions = [
      { value: "kj", label: "KJNodes" },
      ...(settings.model_family === "anima"
        ? [{ value: "anima_block_compile", label: "Anima Block Compile" }]
        : []),
    ];
    if (!compileProviderOptions.some(({ value }) => value === savedCompileProvider)) {
      compileProviderOptions.push({ value: savedCompileProvider, label: savedCompileProvider });
    }
    const torchCompileProvider = field(
      torch, "Compile provider", selectInput(compileProviderOptions, savedCompileProvider), "tip.torchCompileProvider",
    );
    const compileProviderSpec = () => profile.optimizationProviders?.("torch_compile")
      .find((provider) => provider.id === torchCompileProvider.value);
    const compileDependencyKey = () => torchCompileProvider.value === "anima_block_compile"
      ? "animaBlockCompile" : "kjTorchCompile";
    const compileProviderAvailable = () => (
      compileProviderSpec()?.status === "available"
      && optionalDependencyAvailable(compileDependencyKey())
    );
    const compileProviderStatus = document.createElement("div");
    compileProviderStatus.className = "easyuse-anima-aio-warning";
    compileProviderStatus.setAttribute("aria-live", "polite");
    torch.append(compileProviderStatus);
    const torchCompileEnabled = field(
      torch,
      "Use Torch compile",
      checkbox(settings.model_patches.kj.torch_compile.enabled),
      "tip.torchCompileEnabled",
    );
    const torchDetails = document.createElement("div");
    torchDetails.className = "easyuse-anima-aio-subsection";
    torchDetails.append(Object.assign(document.createElement("h4"), { textContent: aioStaticText("Torch Compile Parameters") }));
    const torchCompileBackend = field(torchDetails, "Backend", textInput(settings.model_patches.kj.torch_compile.backend), "tip.torchCompileBackend");
    const torchCompileFullgraph = field(torchDetails, "Fullgraph", checkbox(settings.model_patches.kj.torch_compile.fullgraph), "tip.torchCompileFullgraph");
    const torchCompileMode = field(
      torchDetails,
      "Mode",
      selectInput([
        "default",
        "reduce-overhead",
        "max-autotune",
        "max-autotune-no-cudagraphs",
      ], settings.model_patches.kj.torch_compile.mode),
      "tip.torchCompileMode",
    );
    const torchCompileDynamic = field(
      torchDetails,
      "Dynamic",
      selectInput(["auto", "false", "true", "default"], settings.model_patches.kj.torch_compile.dynamic),
      "tip.torchCompileDynamic",
    );
    const torchCompileBlocksOnly = field(
      torchDetails,
      "Transformer blocks only",
      checkbox(settings.model_patches.kj.torch_compile.compile_transformer_blocks_only),
      "tip.torchCompileBlocks",
    );
    const torchCompileCache = field(
      torchDetails,
      "Dynamo cache limit",
      numberInput(settings.model_patches.kj.torch_compile.dynamo_cache_size_limit, "1"),
      "tip.torchCompileCache",
    );
    const torchCompileDebug = field(
      torchDetails,
      "Debug keys",
      checkbox(settings.model_patches.kj.torch_compile.debug_compile_keys),
      "tip.torchCompileDebug",
    );
    const torchCompileDisableVram = field(
      torchDetails,
      "Disable dynamic VRAM",
      checkbox(settings.model_patches.kj.torch_compile.disable_dynamic_vram),
      "tip.torchCompileVram",
    );
    const torchRecommendationActions = document.createElement("div");
    torchRecommendationActions.className = "easyuse-anima-aio-dialog-actions";
    const torchRecommendButton = document.createElement("button");
    torchRecommendButton.type = "button";
    torchRecommendButton.textContent = aioText("button.torchCompileRecommend");
    torchRecommendationActions.append(torchRecommendButton);
    const torchRecommendationStatus = document.createElement("div");
    torchRecommendationStatus.className = "easyuse-anima-aio-warning";
    torchRecommendationStatus.hidden = true;
    torchRecommendationStatus.style.whiteSpace = "pre-line";
    torchRecommendationStatus.setAttribute("aria-live", "polite");
    torchRecommendationStatus.setAttribute("data-torch-compile-recommendation", "true");
    torch.append(torchRecommendationActions, torchRecommendationStatus, torchDetails);
    kj.append(torch);

    const modelWarning = document.createElement("div");
    modelWarning.className = "easyuse-anima-aio-warning";
    modelWarning.hidden = true;
    modelPatches.append(detail, dave, safePag, kj, modelWarning);
    body.append(modelPatches);

    const artistMix = document.createElement("details");
    artistMix.className = "easyuse-anima-aio-section full easyuse-anima-aio-fold";
    artistMix.open = !["off", "prompt_data"].includes(settings.artist_mix.mode);
    artistMix.append(Object.assign(document.createElement("summary"), { textContent: aioStaticText("Artist Mix") }));
    const artistMode = field(
      artistMix,
      "Mode",
      selectInput([
        "prompt_data",
        "off",
        "prompt",
        "average",
        "delta_rms",
        "hybrid",
        "clustered",
        "exact",
        "composite_exact",
        "late_exact",
        "average_late_exact",
        "scheduled_average",
      ], settings.artist_mix.mode),
      "tip.artistMixMode",
    );
    const artistStart = field(artistMix, "Start", numberInput(settings.artist_mix.start_percent, "0.01"));
    const artistStrength = field(artistMix, "Strength", numberInput(settings.artist_mix.strength_scale, "0.01"));
    body.append(artistMix);

    const refreshSageDetails = () => {
      const enabled = sageAttention.value !== "disabled";
      sageAllowCompile.parentElement.style.display = enabled ? "" : "none";
      sageStagePreset.parentElement.style.display = enabled ? "" : "none";
      sageCustomStages.style.display = enabled && sageStagePreset.value === "custom"
        ? ""
        : "none";
    };
    const refreshTorchDetails = () => {
      const useKj = torchCompileProvider.value === "kj";
      torchDetails.style.display = useKj && torchCompileEnabled.checked ? "" : "none";
      torchRecommendationActions.style.display = useKj ? "" : "none";
      torchRecommendationStatus.hidden = !useKj || !torchRecommendationStatus.textContent;
    };
    const torchControlValues = () => ({
      enabled: torchCompileEnabled.checked,
      backend: torchCompileBackend.value,
      fullgraph: torchCompileFullgraph.checked,
      mode: torchCompileMode.value,
      dynamic: torchCompileDynamic.value,
      compile_transformer_blocks_only: torchCompileBlocksOnly.checked,
      dynamo_cache_size_limit: Number(torchCompileCache.value),
      debug_compile_keys: torchCompileDebug.checked,
      disable_dynamic_vram: torchCompileDisableVram.checked,
    });
    const applyTorchRecommendationDraft = (values) => {
      torchCompileEnabled.checked = values.enabled;
      torchCompileBackend.value = values.backend;
      torchCompileFullgraph.checked = values.fullgraph;
      torchCompileMode.value = values.mode;
      torchCompileDynamic.value = values.dynamic;
      torchCompileBlocksOnly.checked = values.compile_transformer_blocks_only;
      torchCompileCache.value = String(values.dynamo_cache_size_limit);
      torchCompileDebug.checked = values.debug_compile_keys;
      torchCompileDisableVram.checked = values.disable_dynamic_vram;
      refreshTorchDetails();
      refreshConflicts();
    };
    const displayRecommendationValue = (value) => (
      value === undefined || value === null || value === "" ? "—" : String(value)
    );
    const recommendationLines = (result, changes = null) => {
      const vram = result.environment.totalVramMb == null
        ? "unknown"
        : `${result.environment.totalVramMb} MiB`;
      return [
        aioFormat("status.torchCompileProfile", { profile: result.profile }),
        aioFormat("status.torchCompileEnvironment", {
          accelerator: result.environment.accelerator,
          vram,
        }),
        ...(Array.isArray(changes) && changes.length
          ? changes.map((change) => aioFormat("status.torchCompileChange", {
              field: change.name,
              current: displayRecommendationValue(change.current),
              recommended: displayRecommendationValue(change.recommended),
            }))
          : (changes === null ? [] : [aioText("status.torchCompileNoChanges")])),
        ...result.reasonCodes.map((code) => aioFormat("status.torchCompileReason", { code })),
        ...result.warnings.map((code) => aioFormat("status.torchCompileWarning", { code })),
      ];
    };
    let torchCapabilityWarning = false;
    const showTorchRecommendationStatus = (state, lines) => {
      torchCapabilityWarning = false;
      torchRecommendationStatus.hidden = false;
      torchRecommendationStatus.setAttribute("data-state", state);
      torchRecommendationStatus.textContent = lines.join("\n");
    };
    let recommendationClosed = false;
    let recommendationPending = false;
    let recommendationRevision = 0;
    torchRecommendButton.addEventListener("click", () => {
      if (!capabilities.torchCompile || torchCompileProvider.value !== "kj"
        || recommendationClosed || recommendationPending) {
        return;
      }
      recommendationPending = true;
      const revision = recommendationRevision;
      torchRecommendButton.disabled = true;
      showTorchRecommendationStatus("loading", [aioText("status.torchCompileLoading")]);
      Promise.resolve()
        .then(() => recommendTorchCompile({
          ...settings,
          model_patches: { ...settings.model_patches, kj: {
            ...settings.model_patches.kj,
            torch_compile: { ...settings.model_patches.kj.torch_compile, provider: "kj" },
          } },
        }, {}))
        .then((result) => {
          if (recommendationClosed || revision !== recommendationRevision
            || torchCompileProvider.value !== "kj") {
            return;
          }
          if (!result.supported || !result.values) {
            showTorchRecommendationStatus("unsupported", [
              aioText("status.torchCompileUnsupported"),
              ...recommendationLines(result),
            ]);
            return;
          }
          const changes = torchCompileRecommendationDiff(
            torchControlValues(),
            result.values,
          );
          applyTorchRecommendationDraft(result.values);
          showTorchRecommendationStatus("supported", [
            aioText("status.torchCompileDraftApplied"),
            ...recommendationLines(result, changes),
          ]);
        })
        .catch((error) => {
          if (!recommendationClosed && revision === recommendationRevision
            && torchCompileProvider.value === "kj") {
            showTorchRecommendationStatus("error", [
              aioFormat("status.torchCompileRequestFailed", {
                message: error?.message || "unknown error",
              }),
            ]);
          }
        })
        .finally(() => {
          recommendationPending = false;
          if (!recommendationClosed) {
            torchRecommendButton.disabled = false;
          }
        });
    });
    const refreshDaveStageScope = () => {
      const preset = DAVE_STAGE_SCOPE_PRESETS[daveStagePreset.value];
      if (preset) {
        daveFirstPass.checked = preset.first_pass;
        daveHighres.checked = preset.highres;
        daveDetailer.checked = preset.detailer;
        daveUpscale.checked = preset.upscale;
      }
      daveCustomStages.style.display = daveStagePreset.value === "custom" ? "" : "none";
    };
    const refreshSafePagStageScope = () => {
      const preset = SAFE_PAG_STAGE_SCOPE_PRESETS[safePagStagePreset.value];
      if (preset) {
        safePagFirstPass.checked = preset.first_pass;
        safePagHighres.checked = preset.highres;
        safePagDetailer.checked = preset.detailer;
        safePagUpscale.checked = preset.upscale;
      }
      safePagCustomStages.style.display = safePagStagePreset.value === "custom" ? "" : "none";
    };
    const refreshSageStageScope = () => {
      const preset = SAGE_STAGE_SCOPE_PRESETS[sageStagePreset.value];
      if (preset) {
        sageFirstPass.checked = preset.first_pass;
        sageHighres.checked = preset.highres;
        sageDetailer.checked = preset.detailer;
        sageUpscale.checked = preset.upscale;
      }
      refreshSageDetails();
    };
    const originalTitles = new WeakMap();
    const setLock = (control, reason, allowOff = false) => {
      if (!originalTitles.has(control)) originalTitles.set(control, control.title || "");
      control.disabled = !!reason && !allowOff;
      const text = allowOff && reason ? reason + " " + aioText("lock.offOnly") : reason;
      control.title = text || originalTitles.get(control);
      control.setAttribute("aria-disabled", String(control.disabled));
      if (text) control.setAttribute("data-eua-reason", text);
      else control.removeAttribute?.("data-eua-reason");
    };
    const setControlsDisabled = (controls, disabled, reason) => {
      for (const control of controls) {
        if (control) {
          setLock(control, disabled ? reason : "");
        }
      }
    };
    const refreshNegPipDependency = () => {
      const mode = ["off", "on", "turbo"].includes(negpipMode.value)
        ? negpipMode.value
        : "off";
      const active = mode !== "off";
      const missing = active && !optionalDependencyAvailable("ppmNegPip");
      const missingMessage = aioFormat("warning.optionalDependencyMissing", {
        backend: `NegPip ${mode}`,
        pack: optionalDependencyPack("ppmNegPip"),
      });
      negpipWarning.hidden = !missing && mode !== "turbo";
      negpipWarning.textContent = missing
        ? missingMessage
        : (mode === "turbo" ? aioText("info.negpipTurboCfg") : "");
    };

    const modelControlTitles = new Map(
      [torch, dave].flatMap((section) => Array.from(section.querySelectorAll("input, select, textarea, button"))
        .map((control) => [control, control.title])),
    );
    const refreshAdvancedDependencyLocks = () => {
      profile = modelProfile(settings.model_family);
      capabilities = profile.capabilities;
      // Restore ordinary tooltips before applying current dependency warnings.
      for (const [supported, section] of [[capabilities.torchCompile, torch], [capabilities.dave, dave]]) {
        if (supported) {
          for (const control of section.querySelectorAll("input, select, textarea, button")) {
            control.title = modelControlTitles.get(control) || "";
          }
        }
      }
      if (capabilities.torchCompile && torchCapabilityWarning) {
        torchRecommendationStatus.textContent = "";
        torchRecommendationStatus.setAttribute("data-state", "");
        torchCapabilityWarning = false;
      }
      const messages = [];

      const daveMissing = !optionalDependencyAvailable("dave");
      setControlsDisabled([
        daveMask,
        daveStrength,
        daveTau,
        daveStagePreset,
        daveFirstPass,
        daveHighres,
        daveDetailer,
        daveUpscale,
      ], daveMissing, aioFormat("warning.optionalDependencyMissing", { backend: daveLabel, pack: optionalDependencyPack("dave") }));
      const daveMessage = aioFormat("warning.optionalDependencyMissing", {
        backend: daveLabel,
        pack: optionalDependencyPack("dave"),
      });
      setLock(daveEnabled, daveMissing ? daveMessage : "", daveEnabled.checked);
      // Dependency discovery must not change a saved DAVE selection.
      if (daveMissing) {
        messages.push(aioFormat("warning.optionalDependencyMissing", {
          backend: daveLabel,
          pack: optionalDependencyPack("dave"),
        }));
      }

      const safePagMissing = !optionalDependencyAvailable("safePag");
      setControlsDisabled([
        safePagStagePreset,
        safePagFirstPass,
        safePagHighres,
        safePagDetailer,
        safePagUpscale,
        safePagScale,
        safePagBlocks,
        safePagPerturbation,
        safePagHeads,
        safePagStart,
        safePagEnd,
        safePagRescale,
        safePagRescaleMode,
      ], safePagMissing, aioFormat("warning.optionalDependencyMissing", { backend: "Anima Safe PAG", pack: optionalDependencyPack("safePag") }));
      const safePagMessage = aioFormat("warning.optionalDependencyMissing", {
        backend: "Anima Safe PAG",
        pack: optionalDependencyPack("safePag"),
      });
      aioMarkMissingDependencyControl(safePagEnabled, safePagMissing, safePagMessage);
      if (safePagMissing && safePagEnabled.checked) {
        safePagEnabled.checked = false;
      }
      if (safePagMissing) {
        messages.push(aioFormat("warning.optionalDependencyMissing", {
          backend: "Anima Safe PAG",
          pack: optionalDependencyPack("safePag"),
        }));
      }

      const kjFp16Missing = !optionalDependencyAvailable("kjFp16");
      const kjFp16Message = aioFormat("warning.optionalDependencyMissing", {
        backend: "KJNodes FP16 accum",
        pack: optionalDependencyPack("kjFp16"),
      });
      aioMarkMissingDependencyControl(fp16Accum, kjFp16Missing, kjFp16Message);
      if (kjFp16Missing && fp16Accum.checked) {
        fp16Accum.checked = false;
      }
      if (kjFp16Missing) {
        messages.push(aioFormat("warning.optionalDependencyMissing", {
          backend: "KJNodes FP16 accum",
          pack: optionalDependencyPack("kjFp16"),
        }));
      }

      const kjSageMissing = !optionalDependencyAvailable("kjSage");
      setControlsDisabled([
        sageAllowCompile,
        sageStagePreset,
        sageFirstPass,
        sageHighres,
        sageDetailer,
        sageUpscale,
      ], kjSageMissing, aioFormat("warning.optionalDependencyMissing", { backend: "SageAttention", pack: optionalDependencyPack("kjSage") }));
      const kjSageMessage = aioFormat("warning.optionalDependencyMissing", {
        backend: "SageAttention",
        pack: optionalDependencyPack("kjSage"),
      });
      aioMarkMissingDependencyControl(sageAttention, kjSageMissing, kjSageMessage);
      if (kjSageMissing && sageAttention.value !== "disabled") {
        sageAttention.value = "disabled";
        sageAllowCompile.checked = false;
      }
      if (kjSageMissing) {
        messages.push(aioFormat("warning.optionalDependencyMissing", {
          backend: "SageAttention",
          pack: optionalDependencyPack("kjSage"),
        }));
      }

      const kjCompileMissing = !compileProviderAvailable();
      const useKj = torchCompileProvider.value === "kj";
      torchCompileProvider.disabled = false;
      torchRecommendButton.disabled = recommendationPending;
      for (const option of torchCompileProvider.querySelectorAll("option")) {
        const provider = profile.optimizationProviders?.("torch_compile")
          .find((candidate) => candidate.id === option.value);
        option.disabled = !provider || provider.status === "incompatible";
      }
      setControlsDisabled([
        torchCompileBackend,
        torchCompileFullgraph,
        torchCompileMode,
        torchCompileDynamic,
        torchCompileBlocksOnly,
        torchCompileCache,
        torchCompileDebug,
        torchCompileDisableVram,
      ], kjCompileMissing || !useKj, kjCompileMissing
        ? aioFormat("warning.optionalDependencyMissing", { backend: "Torch Compile", pack: optionalDependencyPack(compileDependencyKey()) })
        : aioText("info.animaBlockCompile"));
      const kjCompileMessage = aioFormat("warning.optionalDependencyMissing", {
        backend: "Torch Compile",
        pack: optionalDependencyPack(compileDependencyKey()),
      });
      setLock(torchCompileEnabled, kjCompileMissing ? kjCompileMessage : "", torchCompileEnabled.checked);
      if (!compileProviderSpec() || compileProviderSpec().status === "incompatible") {
        torchCompileEnabled.disabled = true;
      }
      // Missing/older providers must not erase saved choices or enabled state.
      compileProviderStatus.hidden = !kjCompileMissing && useKj;
      compileProviderStatus.textContent = kjCompileMissing
        ? aioFormat("status.compileProviderUnavailable", {
          provider: torchCompileProvider.value,
          status: compileProviderSpec()?.status === "available"
            ? "missing_dependency" : (compileProviderSpec()?.status || "unsupported"),
        })
        : aioText("info.animaBlockCompile");
      if (kjCompileMissing) {
        messages.push(aioFormat("warning.optionalDependencyMissing", {
          backend: "Torch Compile",
          pack: optionalDependencyPack(compileDependencyKey()),
        }));
      }

      modelWarning.hidden = messages.length === 0;
      modelWarning.textContent = messages.join(" ");
      refreshDaveStageScope();
      refreshSafePagStageScope();
      refreshSageStageScope();
      refreshSageDetails();
      refreshTorchDetails();
      if (!capabilities.torchCompile) {
        torchCompileEnabled.checked = !!settings.model_patches.kj.torch_compile.enabled;
        refreshTorchDetails();
        const message = aioFormat("text.modelTorchCompileUnsupported", { model: profile.label });
        for (const control of torch.querySelectorAll("input, select, textarea, button")) {
          setLock(control, message);
        }
        showTorchRecommendationStatus("unsupported", [message]);
        torchCapabilityWarning = true;
      }
      if (!capabilities.dave) daveEnabled.checked = !!settings.model_patches.dave.enabled;
      if (!capabilities.safePag) safePagEnabled.checked = !!settings.model_patches.safe_pag.enabled;
      for (const [capability, section] of [["dave", dave], ["safePag", safePag], ["kj", kjPatches], ["artistMix", artistMix]]) {
        if (!capabilities[capability]) {
          for (const control of section.querySelectorAll("input, select, textarea, button")) {
            setLock(control, aioFormat("lock.model", { model: profile.label }));
          }
        }
      }
      refreshConflicts();
    };
    const guardToggle = (control, dependencyKey, backend) => {
      if (control.checked && !optionalDependencyAvailable(dependencyKey)) {
        notifyMissingDependency(backend, [dependencyKey]);
        control.checked = false;
      }
      refreshAdvancedDependencyLocks();
    };
    daveEnabled.addEventListener("change", () => guardToggle(daveEnabled, "dave", daveLabel));
    daveStagePreset.addEventListener("change", refreshDaveStageScope);
    safePagEnabled.addEventListener("change", () => guardToggle(safePagEnabled, "safePag", "Anima Safe PAG"));
    safePagStagePreset.addEventListener("change", refreshSafePagStageScope);
    fp16Accum.addEventListener("change", () => guardToggle(fp16Accum, "kjFp16", "KJNodes FP16 accum"));
    sageAttention.addEventListener("change", () => {
      if (sageAttention.value !== "disabled" && !optionalDependencyAvailable("kjSage")) {
        notifyMissingDependency("SageAttention", ["kjSage"]);
        sageAttention.value = "disabled";
        sageAllowCompile.checked = false;
      }
      refreshAdvancedDependencyLocks();
    });
    sageStagePreset.addEventListener("change", refreshSageStageScope);
    torchCompileEnabled.addEventListener("change", () => guardToggle(
      torchCompileEnabled,
      compileDependencyKey(),
      "Torch Compile",
    ));
    torchCompileProvider.addEventListener("change", () => {
      recommendationRevision += 1;
      torchRecommendationStatus.textContent = "";
      refreshAdvancedDependencyLocks();
    });
    negpipMode.addEventListener("change", () => {
      if (negpipMode.value !== "off" && !optionalDependencyAvailable("ppmNegPip")) {
        notifyMissingDependency(`NegPip ${negpipMode.value}`, ["ppmNegPip"]);
      }
      refreshNegPipDependency();
    });
    refreshDaveStageScope();
    refreshSafePagStageScope();
    refreshSageStageScope();
    refreshSageDetails();
    refreshTorchDetails();
    refreshNegPipDependency();
    const cancel = document.createElement("button");
    cancel.textContent = aioText("button.cancel");
    const apply = document.createElement("button");
    apply.className = "primary";
    apply.textContent = aioText("button.apply");
    const imageWarning = document.createElement("div");
    imageWarning.className = "easyuse-anima-aio-warning";
    imageWarning.setAttribute("aria-live", "polite");
    actions.append(imageWarning, cancel, apply);
    const originalOptions = new WeakMap();
    const restrictOptions = (control, block) => {
      for (const option of Array.from(control.options || [])) {
        if (!originalOptions.has(option)) originalOptions.set(option, option.title || "");
        const reason = block(option.value);
        option.disabled = !!reason;
        option.title = reason || originalOptions.get(option);
      }
    };
    const linked = name => node.inputs?.some(input => input.name === name && input.link != null);
    const source = (owner, name) => {
      const slot = owner?.inputs?.findIndex(input => input.name?.toLowerCase() === name);
      let upstream = slot >= 0 ? owner.getInputNode?.(slot) : null;
      const visited = new Set();
      while (upstream && !visited.has(upstream)) {
        visited.add(upstream);
        const type = upstream.comfyClass || upstream.type;
        if (type === "Reroute") upstream = upstream.getInputNode?.(0);
        else if (type === "EasyUsePromptEnhancerSettings") {
          const index = upstream.inputs.findIndex(input => input.name?.toLowerCase() === name);
          upstream = index >= 0 ? upstream.getInputNode?.(index) : null;
        } else return upstream.mode === 2 || upstream.mode === 4 ? null : upstream;
      }
      return null;
    };
    // Turbo appends negative text to the positive prompt. That would leave
    // trailing text after the native MOSS layout JSON. Empty advanced boxes
    // without captions or lettering do not create layout items.
    const widgetValue = (owner, key) => owner?.widgets?.find(w => w.name === key)?.value;
    const isLayout = text => {
      if (typeof text !== "string" || !text.trimStart().startsWith("{")) return false;
      try {
        const layout = JSON.parse(text);
        return typeof layout?.summary?.caption === "string" && Array.isArray(layout.items);
      } catch { return false; }
    };
    function promptLinks(studio, type) {
      const value = key => widgetValue(studio, key);
      const hasTerms = text => typeof text === "string" && !!text.replace(/^[ \t]*#.*$/gm, "").replaceAll(",", "").trim();
      try {
        if (type !== "EasyUseMossPromptStudioAdvanced") {
          const wired = name => studio?.inputs?.some(i => i.name === name && i.link != null);
          const negative = !wired("negative_prompt") && value("negative_prompt");
          return {
            studioLayout: type === "EasyUseMossPromptStudio" && (!!JSON.parse(value("regions") || "[]").length
              || (!wired("prompt") && isLayout(value("prompt"))) || isLayout(negative)),
            hasNegative: hasTerms(negative),
          };
        }
        const boxes = JSON.parse(value("regions") || "[]");
        const ids = new Set(boxes.map(b => b.id));
        const fields = JSON.parse(value("advanced_fields") || "[]").filter(f =>
          f.enabled !== false && f.text?.trim() && f.targets?.some(id => id === "scene" || ids.has(id)));
        const literalLayout = ["positive", "negative"].some(pane => {
          const scene = fields.filter(f => (f.pane || "positive") === pane && f.targets.includes("scene"));
          return scene.length === 1 && isLayout(scene[0].text);
        });
        return {
          studioLayout: literalLayout || boxes.some(b => b.type === "text" && b.text)
            || fields.some(f => f.targets.some(id => ids.has(id))),
          hasNegative: fields.some(f => f.pane === "negative"
            && (hasTerms(f.text) || f.targets.some(id => ids.has(id)))),
        };
      } catch {
        return {}; // Runtime validates dynamic inputs and malformed data.
      }
    }
    function snapStages(hook) {
      if ((hook?.comfyClass || hook?.type) !== "EasyAnimaSnapRefHook") return [];
      try {
        const snap = JSON.parse(widgetValue(hook, "settings_json") || "{}");
        if (snap.enabled === false) return [];
        return ["first_pass", "highres", "detailer", "upscale"].filter(stage =>
          snap.stage_scope?.[stage] ?? (!snap.stage_scope || ["first_pass", "highres"].includes(stage)));
      } catch { return []; }
    }
    function readLinks() {
      const input = source(node, "easy_use_anima_input");
      const studio = source(input, "easyuse_anima_prompt_data");
      const type = studio?.comfyClass || studio?.type;
      const routed = !!moss && ["EasyUseMossPromptStudio", "EasyUseMossPromptStudioAdvanced"].includes(type);
      return {
        line: !!linked("line_art"),
        reference: !!linked("reference_image"),
        studio: routed,
        ...(moss ? promptLinks(studio, type) : {}),
        int8: !!moss && /int8.*convrot/i.test(widgetValue(input, "unet_name") || ""),
        snap: snapStages(source(node, "aio_hook")),
      };
    }
    const samplingStages = [
      ["first_pass", settings.sampler],
      ...(settings.highres.enabled ? [["highres", settings.highres]] : []),
      ...(settings.upscale.enabled && settings.upscale.backend === "usdu" ? [["upscale", settings.upscale]] : []),
      ...(settings.detailer.enabled ? settings.detailer.order.filter(id => settings.detailer[id]?.enabled)
        .map(id => ["detailer", settings.detailer[id]]) : []),
    ];
    let lastLinks = "";
    function refreshConflicts() {
      const links = readLinks();
      lastLinks = JSON.stringify(links);
      const mode = modelSettings?.promptMode;
      const layer = moss?.layer.value || "off";
      const weight = !!moss?.weight.checked;
      const neg = negpipMode.value !== "off";
      const mix = artistMode.value !== "off";
      const rules = conditioningLocks({
        ...links, family: profile.family, layer, weight,
        negpip: negpipMode.value, artist: artistMode.value,
        promptMode: links.studio ? "original" : mode?.value,
      });
      const reason = key => key ? aioText(key) : "";
      const unsupported = aioFormat("lock.model", { model: profile.label });
      const negReason = !capabilities.negpip ? unsupported : reason(rules.negpip)
        || (!optionalDependencyAvailable("ppmNegPip")
          ? aioFormat("warning.optionalDependencyMissing", { backend: "NegPip", pack: optionalDependencyPack("ppmNegPip") })
          : "");
      // A conflicting saved value must still offer a path to Off. Rebuild
      // from current values, never from the previous disabled state.
      setLock(negpipMode, negReason, capabilities.negpip && neg);
      const turboReason = reason(rules.turbo);
      restrictOptions(negpipMode, value => value !== "off" && (negReason || (value === "turbo" && turboReason)));
      if (moss) {
        setLock(moss.layer, reason(rules.layer), layer !== "off");
        restrictOptions(moss.layer, value => value !== "off" && reason(rules.layer));
        setLock(moss.weight, reason(rules.weight), weight);
        setLock(moss.strength, reason(rules.strength || rules.weight));
      }
      const artistReason = capabilities.artistMix ? "" : unsupported;
      setLock(artistMode, artistReason);
      restrictOptions(artistMode, value => artistReason || reason(rules.artistReason(value)));
      for (const control of [artistStart, artistStrength]) setLock(control, artistReason || reason(rules.artistReason(artistMode.value)));
      if (mode) {
        const promptReason = reason(links.studio ? "lock.studio" : rules.prompt);
        setLock(mode, promptReason, !links.studio && mode.value !== "original");
        restrictOptions(mode, value => value !== "original" &&
          (promptReason || (value === "layout" && reason(rules.layout))));
        for (const group of [modelSettings.enhance, modelSettings.layout]) {
          for (const c of group.querySelectorAll("input,select,textarea")) setLock(c, promptReason);
        }
      }
      const issue = reason(rules.issue);
      setLock(apply, issue);
      imageWarning.hidden = !issue;
      imageWarning.textContent = issue;
      if (issue && mix) artistMix.open = true;
      // Advisory text never changes a control's disabled state or the saved draft.
      const advise = (control, key) => {
        if (key && !control.disabled) control.setAttribute("data-eua-advice", aioText(key));
        else control.removeAttribute?.("data-eua-advice");
      };
      const pagStages = { first_pass: safePagFirstPass, highres: safePagHighres, detailer: safePagDetailer, upscale: safePagUpscale };
      const overlap = samplingStages.some(([stage]) => pagStages[stage].checked && links.snap.includes(stage));
      advise(safePagEnabled, overlap && "tip.snapPagOverlap");
      const staticHighres = settings.highres.enabled && settings.highres.scale_by > 1
        && torchCompileDynamic.value === "false" && torchCompileProvider.value === "kj";
      const compileHint = links.int8 && torchCompileBackend.value === "inductor"
        ? "info.mossCompileRuntime" : staticHighres && "tip.staticHighres";
      advise(torchCompileEnabled, compileHint);
      advise(torchCompileDynamic, torchCompileEnabled.checked && staticHighres && "tip.staticHighres");
      if (modelSettings) {
        const slg = modelSettings.slgMode;
        const selected = samplingStages.filter(([stage]) => modelSettings.slgStages[stage].checked);
        const noUncond = selected.some(([, stage]) => negpipMode.value === "turbo"
          || Number(stage.inherit_sampler_settings ? settings.sampler.cfg : stage.cfg) === 1);
        advise(slg, slg.value === "standard" && selected.length ? "moss.slg.hint"
          : slg.value === "uncond" && noUncond && "tip.slgCfgOne");
        advise(mode, !links.studio && mode.value === "enhance" && "moss.prompt.cost");
      }
    }
    for (const control of [moss?.layer, moss?.weight, negpipMode, artistMode, modelSettings?.promptMode,
      modelSettings?.slgMode, ...Object.values(modelSettings?.slgStages || {}), safePagStagePreset, safePagFirstPass, safePagHighres,
      safePagDetailer, safePagUpscale, torchCompileDynamic, torchCompileBackend]) {
      control?.addEventListener("change", refreshConflicts);
    }
    refreshAdvancedDependencyLocks();
    loadGeneratorOptionalDependencies().then(() => {
      if (backdrop.isConnected === false) return;
      refreshNegPipDependency();
      refreshAdvancedDependencyLocks();
    });
    // Connections may also change via graph history or another view.
    if (backdrop.isConnected) {
      const linksTimer = setInterval(() => {
        if (!backdrop.isConnected) return clearInterval(linksTimer);
        if (lastLinks !== JSON.stringify(readLinks())) refreshConflicts();
      }, 300);
    }
    cancel.addEventListener("click", () => {
      recommendationClosed = true;
      backdrop.remove();
    });
    apply.addEventListener("click", () => {
      refreshConflicts();
      if (apply.disabled) return;
      refreshDetail();
      if (!detailWarning.hidden) {
        detailMore.open = true;
        detailWarning.scrollIntoView({ block: "nearest" });
        return;
      }
      recommendationClosed = true;
      const next = mergeDefaults(DEFAULT_GENERATION_SETTINGS, settings);
      const detailPatch = next.model_patches.detail_daemon;
      detailPatch.enabled = detailEnabled.checked;
      for (const { key, control, min, max } of detailNumbers) {
        detailPatch[key] = clampGeneratorNumber(control.value, dd[key], min, max);
      }
      for (const { key, control } of detailStages) {
        detailPatch.stage_scope[key] = control.checked;
      }
      if (moss) {
        next.moss_encoding.layer = moss.layer.value;
        next.moss_encoding.prompt_weight = moss.weight.checked;
        next.moss_encoding.strength = clampGeneratorNumber(moss.strength.value, 1, 0, 4);
      }
      delete next.sampler.dave;
      next.negpip ||= {};
      next.negpip.mode = ["off", "on", "turbo"].includes(negpipMode.value)
        ? negpipMode.value
        : "off";
      delete next.model_patches.aura_flow.enabled;
      next.model_patches.aura_flow.shift = clampGeneratorNumber(
        auraShift.value,
        DEFAULT_GENERATION_SETTINGS.model_patches.aura_flow.shift,
        GENERATOR_NUMERIC_LIMITS.auraFlowShift.min,
        GENERATOR_NUMERIC_LIMITS.auraFlowShift.max,
      );
      next.model_patches.dave.enabled = daveEnabled.checked;
      next.model_patches.dave.mask = daveMask.value || "auto";
      next.model_patches.dave.strength = Number(daveStrength.value || 0.30);
      next.model_patches.dave.tau = Number(daveTau.value || 0.06);
      const davePresetScope = DAVE_STAGE_SCOPE_PRESETS[daveStagePreset.value];
      next.model_patches.dave.stage_scope = davePresetScope
        ? { ...davePresetScope }
        : {
            first_pass: daveFirstPass.checked,
            highres: daveHighres.checked,
            detailer: daveDetailer.checked,
            upscale: daveUpscale.checked,
          };
      next.model_patches.safe_pag ||= {};
      next.model_patches.safe_pag.enabled = safePagEnabled.checked && optionalDependencyAvailable("safePag");
      const safePagPresetScope = SAFE_PAG_STAGE_SCOPE_PRESETS[safePagStagePreset.value];
      next.model_patches.safe_pag.stage_scope = safePagPresetScope
        ? { ...safePagPresetScope }
        : {
            first_pass: safePagFirstPass.checked,
            highres: safePagHighres.checked,
            detailer: safePagDetailer.checked,
            upscale: safePagUpscale.checked,
          };
      next.model_patches.safe_pag.scale = clampGeneratorNumber(safePagScale.value, 4.0, 0, 100);
      next.model_patches.safe_pag.block_indices = safePagBlocks.value || "18";
      next.model_patches.safe_pag.perturbation_strength = clampGeneratorNumber(
        safePagPerturbation.value,
        0.75,
        0,
        1,
      );
      next.model_patches.safe_pag.head_indices = safePagHeads.value || "";
      next.model_patches.safe_pag.start_percent = clampGeneratorNumber(safePagStart.value, 0.0, 0, 1);
      next.model_patches.safe_pag.end_percent = clampGeneratorNumber(safePagEnd.value, 0.7, 0, 1);
      next.model_patches.safe_pag.rescale = clampGeneratorNumber(safePagRescale.value, 0.2, 0, 1);
      next.model_patches.safe_pag.rescale_mode = safePagRescaleMode.value || "full";
      next.model_patches.kj.fp16_accumulation = fp16Accum.checked && optionalDependencyAvailable("kjFp16");
      next.model_patches.kj.sage_attention = optionalDependencyAvailable("kjSage")
        ? (sageAttention.value || "disabled")
        : "disabled";
      next.model_patches.kj.sage_allow_compile = sageAllowCompile.checked
        && optionalDependencyAvailable("kjSage");
      const sagePresetScope = SAGE_STAGE_SCOPE_PRESETS[sageStagePreset.value];
      next.model_patches.kj.sage_stage_scope = sagePresetScope
        ? { ...sagePresetScope }
        : {
            first_pass: sageFirstPass.checked,
            highres: sageHighres.checked,
            detailer: sageDetailer.checked,
            upscale: sageUpscale.checked,
          };
      next.model_patches.kj.torch_compile.provider = torchCompileProvider.value;
      next.model_patches.kj.torch_compile.enabled = torchCompileEnabled.checked;
      next.model_patches.kj.torch_compile.backend = torchCompileBackend.value || "inductor";
      next.model_patches.kj.torch_compile.fullgraph = torchCompileFullgraph.checked;
      next.model_patches.kj.torch_compile.mode = torchCompileMode.value || "default";
      next.model_patches.kj.torch_compile.dynamic = torchCompileDynamic.value || "auto";
      next.model_patches.kj.torch_compile.compile_transformer_blocks_only = torchCompileBlocksOnly.checked;
      next.model_patches.kj.torch_compile.dynamo_cache_size_limit = Number(torchCompileCache.value || 64);
      next.model_patches.kj.torch_compile.debug_compile_keys = torchCompileDebug.checked;
      next.model_patches.kj.torch_compile.disable_dynamic_vram = torchCompileDisableVram.checked;
      next.artist_mix.mode = artistMode.value || "prompt_data";
      next.artist_mix.start_percent = Number(artistStart.value || 0.5);
      next.artist_mix.strength_scale = Number(artistStrength.value || 1.0);
      // Locked model-specific data remains intact for explicit correction or migration.
      if (!capabilities.negpip) next.negpip = settings.negpip;
      if (!capabilities.dave) next.model_patches.dave = settings.model_patches.dave;
      if (!capabilities.safePag) next.model_patches.safe_pag = settings.model_patches.safe_pag;
      if (!capabilities.artistMix) next.artist_mix = settings.artist_mix;
      if (!capabilities.torchCompile) next.model_patches.kj.torch_compile = settings.model_patches.kj.torch_compile;
      modelSettings?.apply(next);
      writeSettings(node, widget, next);
      renderGeneratorPanel(node);
      backdrop.remove();
    });
  }

  return openAdvancedSettings;
}

