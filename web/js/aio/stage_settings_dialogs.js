// @ts-check

/**
 * @typedef {object} AioStageDialogControls
 * @property {typeof import("./dcw_warmup.js").aioBindDcwWarmup} bindDcwWarmup
 * @property {(title: any, subtitle: any) => {backdrop: any, body: any, actions: any}} createDialog
 * @property {(section: any, label: any, control: any, tooltipKey?: string) => any} field
 * @property {(value: any, step?: string) => any} numberInput
 * @property {(value: any) => any} checkbox
 * @property {(options: any[], value: any) => any} selectInput
 * @property {(select: any, options: any[]) => any} reconcileSelectInput
 */

/**
 * @typedef {object} AioStageDialogText
 * @property {(value: any) => string} staticText
 * @property {(key: string) => string} get
 * @property {(key: string, values?: Record<string, any>) => string} format
 */

/**
 * @typedef {object} AioStageDialogSettingsCore
 * @property {(family?: string) => any} modelProfile
 * @property {any} defaultGenerationSettings
 * @property {any[]} fallbackSamplerNames
 * @property {any[]} fallbackSchedulerNames
 * @property {any} numericLimits
 * @property {(defaults: any, current: any) => any} mergeDefaults
 * @property {(value: any, fallback: number, min: number, max: number) => number} clampNumber
 * @property {(value: any) => any} normalizeUsduAutoTileRange
 */

/**
 * @typedef {object} AioStageDialogNodeAdapter
 * @property {string} generatorSettingsWidget
 * @property {(node: any, name: string) => any} findWidget
 * @property {(node: any) => any} getSettings
 * @property {(node: any, name: string, fallback: any[]) => any[]} widgetOptions
 * @property {(dependencyKey: string, inputName: string, current: any, fallback?: any[]) => any[]} nodeInputChoiceOptions
 * @property {(node: any, widget: any, settings: any) => void} writeSettings
 * @property {(node: any) => void} renderPanel
 */

/**
 * @typedef {object} AioStageDialogDependencyAdapter
 * @property {(key: string) => string} status
 * @property {(key: string) => boolean} available
 * @property {(key: string) => string} pack
 * @property {(backend: string) => string[]} upscaleBackendMissingPacks
 * @property {(backend: string) => string[]} upscaleBackendMissingKeys
 * @property {(control: any, missing: boolean, message?: string) => void} markMissingControl
 * @property {(backend: string, keys: string[]) => boolean} notifyMissing
 * @property {(options?: Record<string, any>) => Promise<any>} load
 */

/**
 * @typedef {object} AioStageSettingsDialogDependencies
 * @property {any} document
 * @property {any} rtxVsr
 * @property {AioStageDialogControls} controls
 * @property {AioStageDialogText} text
 * @property {AioStageDialogSettingsCore} settingsCore
 * @property {AioStageDialogNodeAdapter} nodeAdapter
 * @property {AioStageDialogDependencyAdapter} dependencyAdapter
 */

/**
 * Own the Highres and Upscale settings dialog lifecycles plus their shared
 * stage-optimization editor. Extension registration, panel rendering,
 * optional-dependency discovery, and durable settings storage remain adapters.
 *
 * @param {AioStageSettingsDialogDependencies} dependencies
 * @returns {{
 *   createStageOptimizationEditor: (title: any, values: any, defaults: any, family?: string, stage?: string) => any,
 *   openHighresSettings: (node: any) => void,
 *   openUpscaleSettings: (node: any) => void,
 * }}
 */
export function aioCreateStageSettingsDialogs(dependencies) {
  const {
    document,
    rtxVsr,
    controls,
    text,
    settingsCore,
    nodeAdapter,
    dependencyAdapter,
  } = dependencies;
  const {
    createDialog,
    field,
    numberInput,
    checkbox,
    selectInput,
    reconcileSelectInput,
  } = controls;
  const {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
  } = text;
  const {
    modelProfile,
    defaultGenerationSettings: DEFAULT_GENERATION_SETTINGS,
    fallbackSamplerNames: GENERATOR_FALLBACK_SAMPLER_NAMES,
    fallbackSchedulerNames: GENERATOR_FALLBACK_SCHEDULER_NAMES,
    numericLimits: GENERATOR_NUMERIC_LIMITS,
    mergeDefaults,
    clampNumber: clampGeneratorNumber,
    normalizeUsduAutoTileRange: normalizeGeneratorUsduAutoTileRange,
  } = settingsCore;
  const {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    getSettings: generatorSettings,
    widgetOptions,
    nodeInputChoiceOptions,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  } = nodeAdapter;
  const {
    available: optionalDependencyAvailable,
    pack: optionalDependencyPack,
    upscaleBackendMissingPacks,
    upscaleBackendMissingKeys,
    markMissingControl: aioMarkMissingDependencyControl,
    notifyMissing: notifyMissingDependency,
    load: loadGeneratorOptionalDependencies,
  } = dependencyAdapter;

  function createStageOptimizationEditor(title, values, defaults, family = "anima", stage = "highres") {
    let profile = modelProfile(family);
    let spectrumCapability = profile.feature("spectrum", stage);
    let correctionCapability = profile.feature("dit_corrections", stage);
    const nativeMoss = family === "moss_image";
    const spectrumKey = nativeMoss ? "spectrumNativeMoss" : "spectrumPatch";
    const spectrumAvailable = () => spectrumCapability.supported && optionalDependencyAvailable(spectrumKey);
    const spectrumLocked = () => !spectrumCapability.supported || (nativeMoss && !spectrumAvailable());
    let awaitingProvider = nativeMoss;
    const section = document.createElement("section");
    section.className = "easyuse-anima-aio-section";
    section.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText(title) }));
    const spectrumValues = mergeDefaults(defaults.spectrum || {}, values.spectrum || {});
    const correctionValues = mergeDefaults(defaults.dit_corrections || {}, values.dit_corrections || {});

    const spectrumEnabled = field(section, "Spectrum patch", checkbox(spectrumValues.enabled));
    const windowSize = field(section, "Window size", numberInput(spectrumValues.window_size, "0.25"));
    const flexWindow = field(section, "Flex window", numberInput(spectrumValues.flex_window, "0.05"));
    const warmupSteps = field(section, "Warmup", numberInput(spectrumValues.warmup_steps, "1"));
    const tailSteps = field(section, "Tail actual", numberInput(spectrumValues.tail_actual_steps, "1"));
    const blendW = field(section, "Blend W", numberInput(spectrumValues.blend_w, "0.05"));
    const chebyDegree = field(section, "Cheby", numberInput(spectrumValues.cheby_degree, "1"));
    const ridgeLambda = field(section, "Ridge lambda", numberInput(spectrumValues.ridge_lambda, "0.01"));
    const compatPolicy = field(
      section,
      "Compat",
      selectInput(["conservative", "legacy", "strict"], spectrumValues.compat_policy || "conservative")
    );

    const corrections = document.createElement("div");
    corrections.className = "easyuse-anima-aio-subsection";
    corrections.append(Object.assign(document.createElement("h4"), { textContent: aioStaticText("Spectrum DCW / Corrections") }));
    const correctionsEnabled = field(corrections, "Use corrections", checkbox(correctionValues.enabled));
    const dcwMode = field(corrections, "DCW mode", selectInput(["off", "manual", "auto"], correctionValues.dcw_mode || "off"));
    let integrated = false;
    const dcwWarmup = controls.bindDcwWarmup({
      section: corrections, input: warmupSteps, corrections: correctionsEnabled, mode: dcwMode,
      advanced: () => integrated && stage === "highres" && family === "anima" && correctionCapability.supported,
      message: aioText("warning.dcwAutoWarmup"), defaultSteps: defaults.spectrum?.warmup_steps ?? 6,
    });
    const dcwLambda = field(corrections, "DCW lambda", numberInput(correctionValues.dcw_lambda, "0.001"));
    const dcwBand = field(corrections, "DCW band", selectInput(["LL", "all", "HH", "LH+HL+HH"], correctionValues.dcw_band_mask || "LL"));
    const smcCfg = field(corrections, "SMC-CFG", checkbox(correctionValues.smc_cfg));
    const smcAlpha = field(corrections, "SMC alpha", numberInput(correctionValues.adaptive_smc_alpha, "0.01"));
    const smcLambda = field(corrections, "SMC lambda", numberInput(correctionValues.smc_cfg_lambda, "0.1"));
    const cfgpp = field(corrections, "CFG++", checkbox(correctionValues.cfgpp));
    const cfgppLambda = field(corrections, "CFG++ lambda", numberInput(correctionValues.cfgpp_lambda, "0.1"));
    const fsg = field(corrections, "FSG", checkbox(correctionValues.fsg));
    section.append(corrections);
    const dependencyWarning = document.createElement("div");
    dependencyWarning.className = "easyuse-anima-aio-warning";
    dependencyWarning.hidden = true;
    section.append(dependencyWarning);
    const spectrumControls = [spectrumEnabled, windowSize, flexWindow, warmupSteps, tailSteps, blendW, chebyDegree, ridgeLambda, compatPolicy];
    const correctionControls = [correctionsEnabled, dcwMode, dcwLambda, dcwBand, smcCfg, smcAlpha, smcLambda, cfgpp, cfgppLambda, fsg];
    const refreshDependencyLocks = () => {
      profile = modelProfile(family);
      spectrumCapability = profile.feature("spectrum", stage);
      correctionCapability = profile.feature("dit_corrections", stage);
      const spectrumMissing = !optionalDependencyAvailable(spectrumKey);
      const correctionMissing = !optionalDependencyAvailable("spectrumPatch");
      const status = spectrumCapability.supported && spectrumMissing ? "missing_dependency" : spectrumCapability.status;
      const spectrumReason = status === "missing_dependency" ? "text.modelSpectrumMissing"
        : status === "incompatible" ? "text.modelSpectrumIncompatible"
          : spectrumCapability.reason_code === "stage_not_supported" ? "text.modelSpectrumStageUnsupported"
            : "text.modelSpectrumUnsupported";
      const spectrumMessage = !spectrumCapability.supported || nativeMoss
        ? aioFormat(spectrumReason, { model: profile.label })
        : aioFormat("warning.optionalDependencyMissing", { backend: title, pack: optionalDependencyPack(spectrumKey) });
      const correctionMessage = !correctionCapability.supported
        ? aioFormat("text.modelCorrectionsUnsupported", { model: profile.label })
        : aioFormat("warning.optionalDependencyMissing", { backend: title, pack: optionalDependencyPack("spectrumPatch") });
      const locked = spectrumLocked();
      // Only a previously saved, still checked patch can be switched off here.
      if (locked && !spectrumValues.enabled) spectrumEnabled.checked = false;
      const canDisable = locked && !awaitingProvider && spectrumEnabled.checked;
      const spectrumWarning = canDisable
        ? `${spectrumMessage} ${aioText("text.modelSpectrumDisableOnly")}` : spectrumMessage;
      const correctionsLocked = !correctionCapability.supported;
      aioMarkMissingDependencyControl(spectrumEnabled, (spectrumMissing || locked) && !canDisable, spectrumWarning);
      aioMarkMissingDependencyControl(correctionsEnabled, correctionMissing || correctionsLocked, correctionMessage);
      for (const control of spectrumControls) {
        control.disabled = locked && !(control === spectrumEnabled && canDisable);
        control.title = locked || spectrumMissing ? spectrumWarning : "";
      }
      for (const control of correctionControls) {
        control.disabled = correctionsLocked;
        control.title = correctionsLocked || correctionMissing ? correctionMessage : "";
      }
      // Retain Anima's existing missing-dependency behavior.
      if (!nativeMoss && spectrumCapability.supported && spectrumMissing) spectrumEnabled.checked = false;
      if (correctionCapability.supported && correctionMissing) correctionsEnabled.checked = false;
      dcwWarmup.refresh();
      const messages = [];
      if (!spectrumAvailable()) messages.push(spectrumWarning);
      if (correctionsLocked || correctionMissing) messages.push(correctionMessage);
      dependencyWarning.hidden = messages.length === 0;
      dependencyWarning.textContent = messages.join(" ");
    };
    const guardSpectrumToggle = (control, key) => {
      if (control === spectrumEnabled && control.disabled) {
        control.checked = false;
      } else if (control.checked && !optionalDependencyAvailable(key)) {
        notifyMissingDependency(title, [key]);
        control.checked = false;
      }
      refreshDependencyLocks();
    };
    spectrumEnabled.addEventListener("change", () => guardSpectrumToggle(spectrumEnabled, spectrumKey));
    correctionsEnabled.addEventListener("change", () => guardSpectrumToggle(correctionsEnabled, "spectrumPatch"));
    refreshDependencyLocks();
    loadGeneratorOptionalDependencies().then(() => {
      awaitingProvider = false;
      refreshDependencyLocks();
    });

    return {
      section,
      setIntegratedMode(isIntegrated) {
        integrated = family === "anima" && isIntegrated;
        dcwWarmup.refresh();
        if (spectrumEnabled?.parentElement) {
          spectrumEnabled.parentElement.style.display = integrated ? "none" : "";
        }
        if (compatPolicy?.parentElement) {
          compatPolicy.parentElement.style.display = integrated ? "none" : "";
        }
      },
      values() {
        refreshDependencyLocks();
        const savedSpectrum = spectrumValues.enabled && !spectrumEnabled.checked
          ? { ...spectrumValues, enabled: false } : spectrumValues;
        return {
          spectrum: spectrumLocked() ? savedSpectrum : {
            ...spectrumValues,
            enabled: spectrumEnabled.checked && optionalDependencyAvailable(spectrumKey),
            window_size: Number(windowSize.value || defaults.spectrum.window_size || 2),
            flex_window: Number(flexWindow.value || defaults.spectrum.flex_window || 0.25),
            warmup_steps: dcwWarmup.value(),
            tail_actual_steps: Number(tailSteps.value || defaults.spectrum.tail_actual_steps || 3),
            blend_w: Number(blendW.value || defaults.spectrum.blend_w || 0.3),
            cheby_degree: Number(chebyDegree.value || defaults.spectrum.cheby_degree || 3),
            ridge_lambda: Number(ridgeLambda.value || defaults.spectrum.ridge_lambda || 0.1),
            history_size: Number(spectrumValues.history_size || defaults.spectrum.history_size || 100),
            one_sampler_only: !!spectrumValues.one_sampler_only,
            verbose: !!spectrumValues.verbose,
            compat_policy: compatPolicy.value || "conservative",
          },
          dit_corrections: !correctionCapability.supported ? correctionValues : {
            ...correctionValues,
            enabled: correctionsEnabled.checked && optionalDependencyAvailable("spectrumPatch"),
            dcw_mode: dcwMode.value || "off",
            dcw_lambda: Number(dcwLambda.value || defaults.dit_corrections.dcw_lambda || 0.01),
            dcw_band_mask: dcwBand.value || "LL",
            dcw_calibrator: correctionValues.dcw_calibrator || "(auto-download default)",
            smc_cfg: smcCfg.checked,
            adaptive_smc_alpha: Number(smcAlpha.value || defaults.dit_corrections.adaptive_smc_alpha || 0),
            smc_cfg_lambda: Number(smcLambda.value || defaults.dit_corrections.smc_cfg_lambda || 6),
            cfgpp: cfgpp.checked,
            cfgpp_lambda: Number(cfgppLambda.value || defaults.dit_corrections.cfgpp_lambda || 0),
            fsg: fsg.checked,
            fsg_band_lo: Number(correctionValues.fsg_band_lo || defaults.dit_corrections.fsg_band_lo || 0.59),
            fsg_band_hi: Number(correctionValues.fsg_band_hi || defaults.dit_corrections.fsg_band_hi || 0.75),
            fsg_k: Number(correctionValues.fsg_k || defaults.dit_corrections.fsg_k || 3),
            fsg_d_sigma: Number(correctionValues.fsg_d_sigma || defaults.dit_corrections.fsg_d_sigma || 0.1),
            fsg_gamma: Number(correctionValues.fsg_gamma || defaults.dit_corrections.fsg_gamma || 0),
            replace_existing_cfg: !!correctionValues.replace_existing_cfg,
          },
        };
      },
    };
  }

  function openHighresSettings(node) {
    const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
    const settings = generatorSettings(node);
    const highres = mergeDefaults(DEFAULT_GENERATION_SETTINGS.highres, settings.highres || {});
    const mainBackendIsSpd = settings.sampler?.backend === "spectrum_spd_speed";
    const { backdrop, body, actions } = createDialog(
      "Highres Settings",
      "Image scaling and Highres resampling settings are saved with the node."
    );
    body.classList.add("easyuse-anima-aio-one-column");

    const image = document.createElement("section");
    image.className = "easyuse-anima-aio-section";
    image.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText("Image Scale") }));
    const enabled = field(image, "Enable highres", checkbox(highres.enabled));
    const scaleBy = field(image, "Scale by", numberInput(highres.scale_by, "0.01"));
    scaleBy.min = String(GENERATOR_NUMERIC_LIMITS.highresScaleBy.min);
    scaleBy.max = String(GENERATOR_NUMERIC_LIMITS.highresScaleBy.max);
    const upscaleMethod = field(image, "Method", selectInput(["bicubic", "nearest-exact", "bilinear", "area", "lanczos"], highres.upscale_method));
    const multiple = field(image, "Multiple", selectInput(["8", "16", "32", "64"], highres.multiple));
    const maxLongEdge = field(image, "Max long edge", numberInput(highres.max_long_edge, "32"));

    const sampler = document.createElement("section");
    sampler.className = "easyuse-anima-aio-section";
    sampler.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText("Highres Sampler") }));
    const steps = field(sampler, "Steps", numberInput(highres.steps, "1"));
    steps.min = String(GENERATOR_NUMERIC_LIMITS.samplerSteps.min);
    steps.max = String(GENERATOR_NUMERIC_LIMITS.samplerSteps.max);
    const effectiveInherit = !!highres.inherit_sampler_settings;
    const inheritSampler = field(
      sampler,
      "Follow main sampler",
      checkbox(effectiveInherit),
      "tip.highresFollow",
    );
    const dependencyWarning = document.createElement("div");
    dependencyWarning.className = "easyuse-anima-aio-warning";
    dependencyWarning.hidden = true;
    sampler.append(dependencyWarning);
    const cfg = field(sampler, "CFG", numberInput(highres.cfg, "0.1"));
    cfg.min = String(GENERATOR_NUMERIC_LIMITS.samplerCfg.min);
    cfg.max = String(GENERATOR_NUMERIC_LIMITS.samplerCfg.max);
    const samplerName = field(
      sampler,
      "Sampler",
      selectInput(widgetOptions(node, "sampler_name", GENERATOR_FALLBACK_SAMPLER_NAMES), highres.sampler_name)
    );
    const scheduler = field(
      sampler,
      "Scheduler",
      selectInput(widgetOptions(node, "scheduler", GENERATOR_FALLBACK_SCHEDULER_NAMES), highres.scheduler)
    );
    const denoise = field(sampler, "Denoise", numberInput(highres.denoise, "0.01"));
    const optimization = createStageOptimizationEditor("Highres Optimization", highres, DEFAULT_GENERATION_SETTINGS.highres, settings.model_family, "highres");
    const updateInheritedRows = () => {
      const usesMain = inheritSampler.checked;
      const display = usesMain ? "none" : "";
      for (const control of [cfg, samplerName, scheduler]) {
        if (control?.parentElement) {
          control.parentElement.style.display = display;
        }
      }
    };
    const refreshDependencyLocks = () => {
      const messages = [];
      if (mainBackendIsSpd && inheritSampler.checked) {
        messages.push(aioText("text.highresSpdManualRequired"));
      }
      optimization.setIntegratedMode(enabled.checked && inheritSampler.checked
        && settings.sampler?.backend === "spectrum_mod_guidance_advanced");
      dependencyWarning.hidden = messages.length === 0;
      dependencyWarning.textContent = messages.join(" ");
      updateInheritedRows();
    };
    inheritSampler.addEventListener("change", refreshDependencyLocks);
    enabled.addEventListener("change", refreshDependencyLocks);
    refreshDependencyLocks();
    body.append(image, sampler, optimization.section);

    const cancel = document.createElement("button");
    cancel.textContent = aioText("button.cancel");
    const apply = document.createElement("button");
    apply.className = "primary";
    apply.textContent = aioText("button.apply");
    actions.append(cancel, apply);
    cancel.addEventListener("click", () => backdrop.remove());
    apply.addEventListener("click", () => {
      const next = mergeDefaults(DEFAULT_GENERATION_SETTINGS, settings);
      const optimized = optimization.values();
      next.highres = {
        ...next.highres,
        enabled: enabled.checked,
        scale_by: clampGeneratorNumber(
          scaleBy.value,
          DEFAULT_GENERATION_SETTINGS.highres.scale_by,
          GENERATOR_NUMERIC_LIMITS.highresScaleBy.min,
          GENERATOR_NUMERIC_LIMITS.highresScaleBy.max,
        ),
        upscale_method: upscaleMethod.value || "bicubic",
        multiple: multiple.value || "32",
        max_long_edge: Math.trunc(clampGeneratorNumber(maxLongEdge.value, 2560, 0, 16384)),
        steps: Math.trunc(clampGeneratorNumber(
          steps.value,
          20,
          GENERATOR_NUMERIC_LIMITS.samplerSteps.min,
          GENERATOR_NUMERIC_LIMITS.samplerSteps.max,
        )),
        inherit_sampler_settings: inheritSampler.checked,
        cfg: clampGeneratorNumber(
          cfg.value,
          8,
          GENERATOR_NUMERIC_LIMITS.samplerCfg.min,
          GENERATOR_NUMERIC_LIMITS.samplerCfg.max,
        ),
        sampler_name: samplerName.value || "euler",
        scheduler: scheduler.value || "simple",
        denoise: clampGeneratorNumber(denoise.value, DEFAULT_GENERATION_SETTINGS.highres.denoise, 0, 1),
        ...optimized,
      };
      writeSettings(node, widget, next);
      renderGeneratorPanel(node);
      backdrop.remove();
    });
  }

  function openUpscaleSettings(node) {
    const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
    const settings = generatorSettings(node);
    const upscale = mergeDefaults(DEFAULT_GENERATION_SETTINGS.upscale, settings.upscale || {});
    const usdu = mergeDefaults(DEFAULT_GENERATION_SETTINGS.upscale.usdu, upscale.usdu || {});
    const resshift = mergeDefaults(DEFAULT_GENERATION_SETTINGS.upscale.resshift, upscale.resshift || {});
    const vsr = mergeDefaults(DEFAULT_GENERATION_SETTINGS.upscale.rtx_vsr, upscale.rtx_vsr || {});
    const { backdrop, body, actions } = createDialog(
      "Upscale Settings",
      "Choose USDU, ResShift, or RTX Video Super Resolution for the final upscale after Detailer."
    );
    body.classList.add("easyuse-anima-aio-one-column");
    let closed = false;

    const main = document.createElement("section");
    main.className = "easyuse-anima-aio-section";
    main.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText("Image Scale") }));
    const enabled = field(main, "Enable upscale", checkbox(upscale.enabled), "tip.upscaleEnabled");
    const backend = field(
      main,
      "Upscale backend",
      selectInput(["usdu", "resshift", "rtx_vsr"], upscale.backend || "usdu"),
      "tip.upscaleBackend",
    );
    const dependencyWarning = document.createElement("div");
    dependencyWarning.className = "easyuse-anima-aio-warning";
    dependencyWarning.hidden = true;
    main.append(dependencyWarning);

    const usduSection = document.createElement("section");
    usduSection.className = "easyuse-anima-aio-section";
    usduSection.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText("USDU Upscale") }));
    const scaleBy = field(usduSection, "Scale by", numberInput(upscale.scale_by, "0.05"), "tip.upscaleScale");
    scaleBy.min = String(GENERATOR_NUMERIC_LIMITS.upscaleScaleBy.min);
    scaleBy.max = String(GENERATOR_NUMERIC_LIMITS.upscaleScaleBy.max);
    const upscaleModel = field(
      usduSection,
      "Upscale model",
      selectInput(
        nodeInputChoiceOptions("upscaleModelLoader", "model_name", usdu.upscale_model_name, [usdu.upscale_model_name]),
        usdu.upscale_model_name,
      ),
      "tip.usduUpscaleModel",
    );
    const promptMode = field(
      usduSection,
      "USDU prompt",
      selectInput(["full", "no_general"], usdu.prompt_mode === "quality_tags_only" ? "no_general" : usdu.prompt_mode || "full"),
      "tip.usduPrompt",
    );
    const autoTile = field(usduSection, "Auto tile size", checkbox(usdu.auto_tile_size), "tip.usduAutoTile");
    const autoTileTarget = field(usduSection, "Auto tile target", numberInput(usdu.auto_tile_target, "64"), "tip.usduAutoTile");
    const autoTileMin = field(usduSection, "Auto tile min", numberInput(usdu.auto_tile_min, "64"), "tip.usduAutoTile");
    const autoTileMax = field(usduSection, "Auto tile max", numberInput(usdu.auto_tile_max, "64"), "tip.usduAutoTile");
    const modeType = field(usduSection, "Mode", selectInput(["Linear", "Chess", "None"], usdu.mode_type || "Linear"), "tip.usduMode");
    const tileWidth = field(usduSection, "Tile width", numberInput(usdu.tile_width, "8"), "tip.usduTile");
    const tileHeight = field(usduSection, "Tile height", numberInput(usdu.tile_height, "8"), "tip.usduTile");
    const maskBlur = field(usduSection, "Mask blur", numberInput(usdu.mask_blur, "1"), "tip.usduTile");
    const tilePadding = field(usduSection, "Tile padding", numberInput(usdu.tile_padding, "8"), "tip.usduTile");
    const forceUniformTiles = field(usduSection, "Force uniform tiles", checkbox(usdu.force_uniform_tiles), "tip.usduTile");
    const tiledDecode = field(usduSection, "Tiled decode", checkbox(usdu.tiled_decode), "tip.usduTile");
    const batchSize = field(usduSection, "Tile batch", numberInput(usdu.batch_size, "1"), "tip.usduTile");
    const seamFix = field(
      usduSection,
      "Seam fix",
      selectInput(["None", "Band Pass", "Half Tile", "Half Tile + Intersections"], usdu.seam_fix_mode || "None"),
      "tip.usduSeam",
    );
    const seamDenoise = field(usduSection, "Seam denoise", numberInput(usdu.seam_fix_denoise, "0.01"), "tip.usduSeam");
    const seamWidth = field(usduSection, "Seam width", numberInput(usdu.seam_fix_width, "8"), "tip.usduSeam");
    const seamMaskBlur = field(usduSection, "Seam mask blur", numberInput(usdu.seam_fix_mask_blur, "1"), "tip.usduSeam");
    const seamPadding = field(usduSection, "Seam padding", numberInput(usdu.seam_fix_padding, "8"), "tip.usduSeam");

    const usduSampler = document.createElement("section");
    usduSampler.className = "easyuse-anima-aio-section";
    usduSampler.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText("USDU Sampler") }));
    const inheritSampler = field(usduSampler, "Follow main sampler", checkbox(upscale.inherit_sampler_settings), "tip.highresFollow");
    const steps = field(usduSampler, "Steps", numberInput(upscale.steps, "1"), "tip.steps");
    const cfg = field(usduSampler, "CFG", numberInput(upscale.cfg, "0.1"), "tip.cfg");
    steps.min = String(GENERATOR_NUMERIC_LIMITS.samplerSteps.min);
    steps.max = String(GENERATOR_NUMERIC_LIMITS.samplerSteps.max);
    cfg.min = String(GENERATOR_NUMERIC_LIMITS.samplerCfg.min);
    cfg.max = String(GENERATOR_NUMERIC_LIMITS.samplerCfg.max);
    const samplerName = field(
      usduSampler,
      "Sampler",
      selectInput(widgetOptions(node, "sampler_name", GENERATOR_FALLBACK_SAMPLER_NAMES), upscale.sampler_name),
      "tip.sampler",
    );
    const scheduler = field(
      usduSampler,
      "Scheduler",
      selectInput(widgetOptions(node, "scheduler", GENERATOR_FALLBACK_SCHEDULER_NAMES), upscale.scheduler),
      "tip.scheduler",
    );
    const denoise = field(usduSampler, "Denoise", numberInput(upscale.denoise, "0.01"), "tip.denoise");
    const optimization = createStageOptimizationEditor("USDU Spectrum/DCW", upscale, DEFAULT_GENERATION_SETTINGS.upscale, settings.model_family, "upscale");

    const resshiftSection = document.createElement("section");
    resshiftSection.className = "easyuse-anima-aio-section";
    resshiftSection.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText("ResShift Upscale") }));
    const resshiftScale = field(resshiftSection, "Scale", selectInput(["x2", "x4"], resshift.scale || "x2"), "tip.resshiftScale");
    const student = field(
      resshiftSection,
      "Student",
      selectInput(
        nodeInputChoiceOptions("resShiftLoader", "student_name", resshift.student_name, ["(auto-download)"]),
        resshift.student_name || "(auto-download)",
      ),
      "tip.resshiftStudent",
    );
    const labelInstalledDefault = () => {
      for (const option of Array.from(student.options)) {
        if (option.value === "(auto-download)") {
          option.textContent = aioStaticText("Installed default student");
        }
      }
    };
    labelInstalledDefault();
    const dtype = field(resshiftSection, "Dtype", selectInput(["bf16", "fp32"], resshift.dtype || "bf16"), "tip.resshiftDtype");
    const chop = field(resshiftSection, "Chop", numberInput(resshift.chop, "256"), "tip.resshiftTiling");
    const overlap = field(resshiftSection, "Overlap", numberInput(resshift.overlap, "16"), "tip.resshiftTiling");
    const tileBatch = field(resshiftSection, "Tile batch", numberInput(resshift.tile_batch, "1"), "tip.resshiftTiling");

    const vsrSection = document.createElement("section");
    vsrSection.className = "easyuse-anima-aio-section";
    vsrSection.append(
      Object.assign(document.createElement("h3"), { textContent: rtxVsr.label }),
      Object.assign(document.createElement("p"), { textContent: aioText("text.rtxVsrRequirements") }),
    );
    const vsrScale = field(vsrSection, "Scale by", numberInput(
      clampGeneratorNumber(upscale.scale_by, DEFAULT_GENERATION_SETTINGS.upscale.scale_by, rtxVsr.scale.min, rtxVsr.scale.max),
      String(rtxVsr.scale.step),
    ), "tip.rtxVsrScale");
    vsrScale.min = String(rtxVsr.scale.min);
    vsrScale.max = String(rtxVsr.scale.max);
    const vsrQuality = field(vsrSection, "VSR quality", selectInput(rtxVsr.quality, vsr.quality), "tip.rtxVsrQuality");
    const vsrStrength = field(vsrSection, "Effect strength", numberInput(vsr.strength, String(rtxVsr.strength.step)), "tip.rtxVsrStrength");
    vsrStrength.min = String(rtxVsr.strength.min);
    vsrStrength.max = String(rtxVsr.strength.max);
    const vsrEncoding = field(vsrSection, "Image encoding", selectInput(rtxVsr.encoding, vsr.image_encoding), "tip.rtxVsrEncoding");

    const updateVisibility = () => {
      const isUsdu = backend.value === "usdu";
      usduSection.classList.toggle("hidden", !isUsdu);
      usduSampler.classList.toggle("hidden", !isUsdu);
      optimization.section.classList.toggle("hidden", !isUsdu);
      resshiftSection.classList.toggle("hidden", backend.value !== "resshift");
      vsrSection.classList.toggle("hidden", backend.value !== "rtx_vsr");
      const autoTileDisplay = autoTile.checked ? "" : "none";
      for (const control of [autoTileTarget, autoTileMin, autoTileMax]) {
        if (control?.parentElement) {
          control.parentElement.style.display = autoTileDisplay;
        }
      }
      const manualTileDisplay = autoTile.checked ? "none" : "";
      for (const control of [tileWidth, tileHeight]) {
        if (control?.parentElement) {
          control.parentElement.style.display = manualTileDisplay;
        }
      }
      const samplerOverrideDisplay = inheritSampler.checked ? "none" : "";
      for (const control of [cfg, samplerName, scheduler]) {
        if (control?.parentElement) {
          control.parentElement.style.display = samplerOverrideDisplay;
        }
      }
    };
    const refreshDependencyLocks = () => {
      const messages = [];
      for (const option of Array.from(backend.options)) {
        const missingPacks = upscaleBackendMissingPacks(option.value);
        const label = option.value === "rtx_vsr" ? rtxVsr.label : option.value;
        option.disabled = false;
        option.textContent = missingPacks.length
          ? `${label} (${missingPacks.join(", ")})`
          : label;
        option.classList?.toggle("easyuse-anima-aio-missing-option", missingPacks.length > 0);
        option.title = missingPacks.length
          ? option.value === "rtx_vsr"
            ? aioFormat("warning.rtxVsrMissing", rtxVsr)
            : aioFormat("warning.optionalDependencyMissing", { backend: label, pack: missingPacks.join(", ") })
          : "";
        if (option.value === backend.value && missingPacks.length) {
          messages.push(option.title);
          enabled.checked = false;
        }
      }
      if (backend.value === "rtx_vsr" && dependencyAdapter.status("rtxVsr") === "error") {
        messages.push(aioText("warning.rtxVsrLookup"));
      }
      dependencyWarning.hidden = messages.length === 0;
      dependencyWarning.textContent = messages.join(" ");
      updateVisibility();
    };
    backend.addEventListener("change", () => {
      const missingKeys = upscaleBackendMissingKeys(backend.value);
      if (missingKeys.length) {
        const attemptedBackend = backend.value;
        notifyMissingDependency(attemptedBackend, missingKeys);
        if (attemptedBackend !== "rtx_vsr") {
          const fallback = Array.from(backend.options)
            .find((option) => option.value !== "rtx_vsr" && upscaleBackendMissingPacks(option.value).length === 0);
          if (fallback) backend.value = fallback.value;
        }
        enabled.checked = false;
      }
      refreshDependencyLocks();
    });
    enabled.addEventListener("change", () => {
      if (enabled.checked && backend.value === "rtx_vsr") {
        const missingKeys = upscaleBackendMissingKeys(backend.value);
        if (missingKeys.length) notifyMissingDependency(backend.value, missingKeys);
        refreshDependencyLocks();
      }
    });
    autoTile.addEventListener("change", updateVisibility);
    inheritSampler.addEventListener("change", updateVisibility);
    body.append(main, usduSection, usduSampler, optimization.section, resshiftSection, vsrSection);
    updateVisibility();
    refreshDependencyLocks();
    loadGeneratorOptionalDependencies({ retryErrors: true }).then(() => {
      if (closed || backdrop.isConnected === false) {
        return;
      }
      reconcileSelectInput(
        upscaleModel,
        nodeInputChoiceOptions(
          "upscaleModelLoader",
          "model_name",
          upscaleModel.value,
          [upscaleModel.value],
        ),
      );
      reconcileSelectInput(
        student,
        nodeInputChoiceOptions(
          "resShiftLoader",
          "student_name",
          student.value,
          ["(auto-download)"],
        ),
      );
      labelInstalledDefault();
      refreshDependencyLocks();
    });

    const cancel = document.createElement("button");
    cancel.textContent = aioText("button.cancel");
    const apply = document.createElement("button");
    apply.className = "primary";
    apply.textContent = aioText("button.apply");
    actions.append(cancel, apply);
    cancel.addEventListener("click", () => {
      closed = true;
      backdrop.remove();
    });
    // Hidden controls may have been locked by dependency discovery. Commit
    // only the active backend so those transient locks never erase saved values.
    const readBackendSettings = () => {
      if (backend.value === "rtx_vsr") {
        return {
          scale_by: clampGeneratorNumber(
            vsrScale.value, DEFAULT_GENERATION_SETTINGS.upscale.scale_by, rtxVsr.scale.min, rtxVsr.scale.max,
          ),
          rtx_vsr: {
            ...vsr,
            quality: vsrQuality.value,
            strength: clampGeneratorNumber(
              vsrStrength.value, DEFAULT_GENERATION_SETTINGS.upscale.rtx_vsr.strength, rtxVsr.strength.min, rtxVsr.strength.max,
            ),
            image_encoding: vsrEncoding.value,
          },
        };
      }
      if (backend.value === "resshift") {
        return {
          resshift: {
            ...resshift,
            scale: resshiftScale.value || "x2",
            student_name: student.value || "(auto-download)",
            dtype: dtype.value || "bf16",
            chop: Math.trunc(clampGeneratorNumber(chop.value, 512, 256, 4096)),
            overlap: Math.trunc(clampGeneratorNumber(overlap.value, 64, 0, 512)),
            tile_batch: Math.trunc(clampGeneratorNumber(tileBatch.value, 4, 1, 32)),
          },
        };
      }
      return {
        scale_by: clampGeneratorNumber(
          scaleBy.value,
          DEFAULT_GENERATION_SETTINGS.upscale.scale_by,
          GENERATOR_NUMERIC_LIMITS.upscaleScaleBy.min,
          GENERATOR_NUMERIC_LIMITS.upscaleScaleBy.max,
        ),
        steps: Math.trunc(clampGeneratorNumber(
          steps.value,
          DEFAULT_GENERATION_SETTINGS.upscale.steps,
          GENERATOR_NUMERIC_LIMITS.samplerSteps.min,
          GENERATOR_NUMERIC_LIMITS.samplerSteps.max,
        )),
        inherit_sampler_settings: inheritSampler.checked,
        cfg: clampGeneratorNumber(
          cfg.value,
          DEFAULT_GENERATION_SETTINGS.upscale.cfg,
          GENERATOR_NUMERIC_LIMITS.samplerCfg.min,
          GENERATOR_NUMERIC_LIMITS.samplerCfg.max,
        ),
        sampler_name: samplerName.value || "euler",
        scheduler: scheduler.value || "simple",
        denoise: clampGeneratorNumber(denoise.value, DEFAULT_GENERATION_SETTINGS.upscale.denoise, 0, 1),
        ...optimization.values(),
        usdu: normalizeGeneratorUsduAutoTileRange({
          ...usdu,
          upscale_model_name: upscaleModel.value || DEFAULT_GENERATION_SETTINGS.upscale.usdu.upscale_model_name,
          auto_tile_size: autoTile.checked,
          prompt_mode: promptMode.value || "full",
          mode_type: modeType.value || "Linear",
          auto_tile_target: Math.trunc(clampGeneratorNumber(
            autoTileTarget.value,
            1024,
            GENERATOR_NUMERIC_LIMITS.resolution.min,
            GENERATOR_NUMERIC_LIMITS.resolution.max,
          )),
          auto_tile_min: Math.trunc(clampGeneratorNumber(
            autoTileMin.value,
            512,
            GENERATOR_NUMERIC_LIMITS.resolution.min,
            GENERATOR_NUMERIC_LIMITS.resolution.max,
          )),
          auto_tile_max: Math.trunc(clampGeneratorNumber(
            autoTileMax.value,
            2048,
            GENERATOR_NUMERIC_LIMITS.resolution.min,
            GENERATOR_NUMERIC_LIMITS.resolution.max,
          )),
          tile_width: Math.trunc(clampGeneratorNumber(
            tileWidth.value,
            512,
            GENERATOR_NUMERIC_LIMITS.resolution.min,
            GENERATOR_NUMERIC_LIMITS.resolution.max,
          )),
          tile_height: Math.trunc(clampGeneratorNumber(
            tileHeight.value,
            512,
            GENERATOR_NUMERIC_LIMITS.resolution.min,
            GENERATOR_NUMERIC_LIMITS.resolution.max,
          )),
          mask_blur: Math.trunc(clampGeneratorNumber(maskBlur.value, 8, 0, 64)),
          tile_padding: Math.trunc(clampGeneratorNumber(tilePadding.value, 32, 0, 16384)),
          seam_fix_mode: seamFix.value || "None",
          seam_fix_denoise: clampGeneratorNumber(seamDenoise.value, 1, 0, 1),
          seam_fix_width: Math.trunc(clampGeneratorNumber(seamWidth.value, 64, 0, 16384)),
          seam_fix_mask_blur: Math.trunc(clampGeneratorNumber(seamMaskBlur.value, 8, 0, 64)),
          seam_fix_padding: Math.trunc(clampGeneratorNumber(seamPadding.value, 16, 0, 16384)),
          force_uniform_tiles: forceUniformTiles.checked,
          tiled_decode: tiledDecode.checked,
          batch_size: Math.trunc(clampGeneratorNumber(batchSize.value, 1, 1, 4096)),
        }),
      };
    };
    apply.addEventListener("click", () => {
      const next = mergeDefaults(DEFAULT_GENERATION_SETTINGS, settings);
      const missingPacks = upscaleBackendMissingPacks(backend.value);
      next.upscale = {
        ...next.upscale,
        ...readBackendSettings(),
        enabled: enabled.checked && missingPacks.length === 0,
        backend: backend.value || "usdu",
      };
      writeSettings(node, widget, next);
      renderGeneratorPanel(node);
      closed = true;
      backdrop.remove();
    });
  }

  return {
    createStageOptimizationEditor,
    openHighresSettings,
    openUpscaleSettings,
  };
}
