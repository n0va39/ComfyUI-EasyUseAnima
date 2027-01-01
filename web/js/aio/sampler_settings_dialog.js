// @ts-check

/**
 * @typedef {object} AioSamplerDialogControls
 * @property {typeof import("./dcw_warmup.js").aioBindDcwWarmup} bindDcwWarmup
 * @property {(title: any, subtitle: any) => {backdrop: any, body: any, actions: any}} createDialog
 * @property {(section: any, label: any, control: any, tooltipKey?: string) => any} field
 * @property {(value: any, step?: string) => any} numberInput
 * @property {(options: any[], value: any) => any} selectInput
 * @property {(value: any) => any} checkbox
 * @property {(value: any) => any} textInput
 * @property {(spec: any, current: any) => any} nodeInputControlForSpec
 * @property {(control: any) => any} valueFromNodeInputControl
 */

/**
 * @typedef {object} AioSamplerDialogText
 * @property {(value: any) => string} staticText
 * @property {(key: string) => string} get
 * @property {(key: string, values?: Record<string, any>) => string} format
 * @property {(element: any, value: any) => any} applyTooltipText
 */

/**
 * @typedef {object} AioSamplerDialogSettingsCore
 * @property {(family?: string) => any} modelProfile
 * @property {any} defaultGenerationSettings
 * @property {any[]} seedControls
 * @property {number} specialSeedRandom
 * @property {any[]} fallbackSamplerNames
 * @property {any[]} fallbackSchedulerNames
 * @property {any} numericLimits
 * @property {(defaults: any, current: any) => any} mergeDefaults
 * @property {(value: any) => string} normalizeSeedControl
 * @property {(value: any, fallback: number) => number | string} normalizeSeedValue
 * @property {(value: any, fallback: number, min: number, max: number) => number} clampNumber
 */

/**
 * @typedef {object} AioSamplerDialogNodeAdapter
 * @property {string} generatorSettingsWidget
 * @property {(node: any, name: string) => any} findWidget
 * @property {(widget: any, defaults: any, node?: any) => any} parseSettings
 * @property {(node: any, settings: any) => any} mergeVisibleSettings
 * @property {(node: any, name: string, fallback: any[]) => any[]} widgetOptions
 * @property {(node: any, settings: any) => void} applyVisibleSettings
 * @property {(node: any, widget: any, settings: any) => void} writeSettings
 * @property {(node: any) => void} renderPanel
 */

/**
 * @typedef {object} AioSamplerDialogDependencyAdapter
 * @property {Record<string, string>} backendDependencies
 * @property {() => boolean} isLoaded
 * @property {(key: string) => boolean} available
 * @property {(key: string) => string} pack
 * @property {(key: string) => Record<string, any>} nodeInputMap
 * @property {(key: string, inputName: string) => string} nodeInputTooltip
 * @property {(key: string, inputName: string) => boolean} nodeInputSupported
 * @property {(control: any, missing: boolean, message?: string) => void} markMissingControl
 * @property {(backend: string, keys: string[]) => boolean} notifyMissing
 * @property {(options?: Record<string, any>) => Promise<any>} load
 */

/**
 * @typedef {object} AioSamplerSettingsDialogDependencies
 * @property {any} document
 * @property {AioSamplerDialogControls} controls
 * @property {AioSamplerDialogText} text
 * @property {AioSamplerDialogSettingsCore} settingsCore
 * @property {AioSamplerDialogNodeAdapter} nodeAdapter
 * @property {AioSamplerDialogDependencyAdapter} dependencyAdapter
 */

const XATTN_FIELDS = new Map([
  ["xattn_boost", "text.xattnGain"],
  ["xattn_boost_band", "text.xattnBand"],
  ["xattn_boost_renorm", "text.xattnNorm"],
  ["xattn_boost_renorm_frac", "text.xattnAmount"],
]);

const SPECTRUM_ADVANCED_KNOWN_INPUTS = new Set([
  "model",
  "clip",
  "seed",
  "steps",
  "cfg",
  "sampler_name",
  "scheduler",
  "positive",
  "negative",
  "latent_image",
  "adapter",
  "quality_tags",
  "mod_w",
  "quality_neg",
  "mod_start_layer",
  "mod_end_layer",
  "mod_taper",
  "mod_taper_scale",
  "mod_final_w",
  "denoise",
  "window_size",
  "flex_window",
  "warmup_steps",
  "blend_w",
  "cheby_degree",
  "ridge_lambda",
  "dcw_mode",
  "dcw_lambda",
  "dcw_band_mask",
  "dcw_calibrator",
  "cfgpp_lambda",
  "fsg",
  "fsg_band_lo",
  "fsg_band_hi",
  "fsg_k",
  "fsg_d_sigma",
  "fsg_gamma",
  "adaptive_smc_alpha",
  "smc_cfg_lambda",
]);
const SPECTRUM_SPD_KNOWN_INPUTS = new Set([
  "model",
  "seed",
  "steps",
  "cfg",
  "sampler_name",
  "scheduler",
  "positive",
  "negative",
  "latent_image",
  "split_mode",
  "spd_scale",
  "spd_sigma",
  "denoise",
  "adaptive_smc_alpha",
]);

/**
 * Own the Sampler settings dialog, dynamic optional-node inputs, dependency
 * locks, and Apply/Cancel lifecycle. Extension registration, dependency
 * discovery, generator-panel rendering, and durable storage remain adapters.
 *
 * @param {AioSamplerSettingsDialogDependencies} dependencies
 * @returns {(node: any) => void}
 */
export function aioCreateSamplerSettingsDialog(dependencies) {
  const {
    document,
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
    selectInput,
    checkbox,
    textInput,
    nodeInputControlForSpec,
    valueFromNodeInputControl,
  } = controls;
  const {
    staticText: aioStaticText,
    get: aioText,
    format: aioFormat,
    applyTooltipText,
  } = text;
  const {
    modelProfile,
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
  } = settingsCore;
  const {
    generatorSettingsWidget: GENERATOR_SETTINGS_WIDGET,
    findWidget,
    parseSettings,
    mergeVisibleSettings: mergeVisibleGeneratorSettings,
    widgetOptions,
    applyVisibleSettings: applyVisibleGeneratorSettings,
    writeSettings,
    renderPanel: renderGeneratorPanel,
  } = nodeAdapter;
  const {
    backendDependencies: AIO_BACKEND_DEPENDENCIES,
    isLoaded: optionalDependenciesLoaded,
    available: optionalDependencyAvailable,
    pack: optionalDependencyPack,
    nodeInputMap,
    nodeInputTooltip,
    nodeInputSupported,
    markMissingControl: aioMarkMissingDependencyControl,
    notifyMissing: notifyMissingDependency,
    load: loadGeneratorOptionalDependencies,
  } = dependencyAdapter;

  function applyNodeInputInfo(control, dependencyKey, inputName, fallbackTooltipKey = "") {
    if (!control) {
      return control;
    }
    const objectTooltip = nodeInputTooltip(dependencyKey, inputName);
    const fallback = fallbackTooltipKey ? aioText(fallbackTooltipKey) : "";
    const supported = nodeInputSupported(dependencyKey, inputName);
    control.disabled = !supported;
    control.title = supported
      ? (objectTooltip || fallback || control.title || "")
      : aioFormat("warning.optionalDependencyMissing", {
        backend: inputName,
        pack: optionalDependencyPack(dependencyKey),
      });
    const row = control.parentElement?.classList?.contains("easyuse-anima-aio-field")
      ? control.parentElement
      : null;
    if (row) {
      row.title = control.title;
      row.classList.toggle("easyuse-anima-aio-unsupported", !supported);
    }
    return control;
  }

  function createDynamicNodeInputEditor(title, dependencyKey, knownInputs, values = {}) {
    const section = document.createElement("div");
    section.className = "easyuse-anima-aio-subsection";
    section.append(Object.assign(document.createElement("h4"), { textContent: aioStaticText(title) }));
    const controls = new Map();
    const boost = document.createElement("details");
    boost.className = "easyuse-anima-aio-subsection easyuse-anima-aio-fold";
    boost.hidden = true;
    const summary = document.createElement("summary");
    summary.style.cursor = "pointer";
    function refreshBoost() {
      const gain = controls.get("xattn_boost");
      if (!gain) return;
      const enabled = Number(gain.value) > 1;
      summary.textContent = "XAttn Boost · " + (enabled ? gain.value + "×" : aioText("text.xattnNeutral"));
      for (const [name, control] of controls) {
        if (name === "xattn_boost" || !XATTN_FIELDS.has(name)) continue;
        const raw = name === "xattn_boost_renorm_frac" && controls.get("xattn_boost_renorm")?.value === "off";
        control.parentElement.hidden = !enabled || raw;
        control.parentElement.style.display = !enabled || raw ? "none" : "";
      }
    }
    const currentValues = new Map(
      values && typeof values === "object" && !Array.isArray(values)
        ? Object.entries(values)
        : [],
    );
    const render = () => {
      for (const [name, control] of controls.entries()) {
        currentValues.set(name, valueFromNodeInputControl(control));
      }
      controls.clear();
      boost.hidden = true;
      boost.replaceChildren(summary);
      section.replaceChildren(Object.assign(document.createElement("h4"), { textContent: aioStaticText(title) }));
      if (!optionalDependenciesLoaded() || !optionalDependencyAvailable(dependencyKey)) {
        section.classList.add("hidden");
        return;
      }
      const inputMap = nodeInputMap(dependencyKey);
      const dynamicNames = Object.keys(inputMap).filter((name) => !knownInputs.has(name));
      if (!dynamicNames.length) {
        section.classList.add("hidden");
        return;
      }
      section.classList.remove("hidden");
      const supportsBoost = dependencyKey === "spectrumAdvanced" && !!inputMap.xattn_boost;
      if (supportsBoost) {
        const tip = document.createElement("p");
        tip.textContent = aioText("text.xattnHint");
        boost.append(tip);
      }
      for (const name of dynamicNames) {
        const spec = inputMap[name];
        const control = nodeInputControlForSpec(spec, currentValues.get(name));
        if (!control) {
          continue;
        }
        controls.set(name, control);
        if (supportsBoost && XATTN_FIELDS.has(name)) {
          field(boost, aioText(XATTN_FIELDS.get(name)), control);
          const options = spec[1] || {};
          for (const key of ["min", "max", "step"]) {
            if (Number.isFinite(options[key])) control[key] = String(options[key]);
          }
          control.addEventListener("change", () => {
            if (control.type === "number") {
              const value = control.value === "" ? options.default : Number(control.value);
              control.value = String(Math.max(options.min ?? -Infinity, Math.min(options.max ?? Infinity, value)));
            }
            refreshBoost();
          });
          control.addEventListener("input", refreshBoost);
        } else field(section, name, control);
        applyTooltipText(control, nodeInputTooltip(dependencyKey, name));
      }
      if (supportsBoost && controls.has("xattn_boost")) {
        boost.hidden = false;
        refreshBoost();
      }
      if (section.children.length === 1) {
        section.classList.add("hidden");
      }
    };
    render();
    loadGeneratorOptionalDependencies().then(render);
    return {
      section, boost,
      values() {
        const output = new Map(currentValues);
        for (const [name, control] of controls.entries()) {
          output.set(name, valueFromNodeInputControl(control));
        }
        return Object.fromEntries(output);
      },
    };
  }


  function openSamplerSettings(node) {
    const widget = findWidget(node, GENERATOR_SETTINGS_WIDGET);
    const settings = mergeVisibleGeneratorSettings(node, parseSettings(widget, DEFAULT_GENERATION_SETTINGS, node));
    let profile = modelProfile(settings.model_family);
    let capabilities = profile.capabilities;
    let spectrumCapability = profile.feature("spectrum", "sampler");
    const modelPatchOnly = profile.family !== "anima";
    const spectrumPatchKey = profile.spectrumDependencyKey || "spectrumPatch";
    const spectrumAvailable = () => spectrumCapability.supported
      && (!modelPatchOnly || settings.sampler.backend === "comfy_ksampler")
      && optionalDependencyAvailable(spectrumPatchKey);
    const spectrumLocked = () => !spectrumCapability.supported || (modelPatchOnly && !spectrumAvailable());
    let awaitingProvider = modelPatchOnly;
    const spectrumUnavailableText = () => {
      const status = spectrumCapability.supported && !optionalDependencyAvailable(spectrumPatchKey)
        ? "missing_dependency" : spectrumCapability.status;
      const key = status === "missing_dependency"
        ? "text.modelSpectrumMissing"
        : status === "incompatible" ? "text.modelSpectrumIncompatible"
          : spectrumCapability.reason_code === "stage_not_supported"
            ? "text.modelSpectrumStageUnsupported"
            : "text.modelSpectrumUnsupported";
      return aioFormat(key, { model: profile.label });
    };

    const { backdrop, body, actions } = createDialog(
      "Sampler Details",
      "Choose a sampler path for the selected model family. Unavailable paths show their required node pack."
    );

    const makeSection = (title, className = "easyuse-anima-aio-section full") => {
      const section = document.createElement("section");
      section.className = className;
      section.append(Object.assign(document.createElement("h3"), { textContent: aioStaticText(title) }));
      return section;
    };
    const makeSubsection = (title) => {
      const section = document.createElement("div");
      section.className = "easyuse-anima-aio-subsection";
      section.append(Object.assign(document.createElement("h4"), { textContent: aioStaticText(title) }));
      return section;
    };

    const base = makeSection("Base Parameters");
    const seed = field(base, "Seed", textInput(settings.sampler.seed));
    seed.inputMode = "numeric";
    seed.addEventListener("input", () => seed.setCustomValidity(""));
    const seedControl = field(
      base,
      "Seed mode",
      selectInput(GENERATOR_SEED_CONTROLS, normalizeSeedControl(settings.sampler.seed_after_generate))
    );
    const steps = field(base, "Steps", numberInput(settings.sampler.steps));
    steps.min = String(GENERATOR_NUMERIC_LIMITS.samplerSteps.min);
    steps.max = String(GENERATOR_NUMERIC_LIMITS.samplerSteps.max);
    const cfg = field(base, "CFG", numberInput(settings.sampler.cfg, "0.1"));
    cfg.min = String(GENERATOR_NUMERIC_LIMITS.samplerCfg.min);
    cfg.max = String(GENERATOR_NUMERIC_LIMITS.samplerCfg.max);
    const denoise = field(base, "Denoise", numberInput(settings.sampler.denoise, "0.01"));

    const sampler = makeSection("Sampler Backend");
    // Native forecast adapters do not implement Anima's integrated backends.
    const backendValues = profile.family !== "anima" ? ["comfy_ksampler"] : [
      "comfy_ksampler",
      "spectrum_mod_guidance_advanced",
      "spectrum_spd_speed",
    ];
    const backend = field(
      sampler,
      "Mode",
      selectInput(backendValues, settings.sampler.backend || "comfy_ksampler")
    );
    const dependencyWarning = document.createElement("div");
    dependencyWarning.className = "easyuse-anima-aio-warning";
    dependencyWarning.hidden = true;
    sampler.append(dependencyWarning);
    const modelWarning = document.createElement("div");
    modelWarning.className = "easyuse-anima-aio-warning";
    sampler.append(modelWarning);
    const samplerName = field(
      sampler,
      "Sampler",
      selectInput(widgetOptions(node, "sampler_name", GENERATOR_FALLBACK_SAMPLER_NAMES), settings.sampler.sampler_name)
    );
    const scheduler = field(
      sampler,
      "Scheduler",
      selectInput(widgetOptions(node, "scheduler", GENERATOR_FALLBACK_SCHEDULER_NAMES), settings.sampler.scheduler)
    );

    const modGuidance = makeSubsection("Mod Guidance");
    const modMode = field(
      modGuidance,
      "Mode",
      selectInput(["prompt_data", "enabled", "disabled"], settings.mod_guidance.mode),
      "tip.modMode",
    );
    const modProfile = field(
      modGuidance,
      "Profile",
      selectInput(["off", "step_i8_skip27", "step_i14", "uniform_w3"], settings.mod_guidance.profile)
    );
    const modAdvanced = document.createElement("div");
    modGuidance.append(modAdvanced);
    const modAdapter = field(modAdvanced, "Adapter", textInput(settings.mod_guidance.advanced.adapter));
    const modW = field(modAdvanced, "Mod W", numberInput(settings.mod_guidance.advanced.mod_w, "0.1"));
    const modStart = field(modAdvanced, "Start layer", numberInput(settings.mod_guidance.advanced.mod_start_layer));
    const modEnd = field(modAdvanced, "End layer", numberInput(settings.mod_guidance.advanced.mod_end_layer));
    const modTaper = field(modAdvanced, "Taper", numberInput(settings.mod_guidance.advanced.mod_taper));
    const modTaperScale = field(modAdvanced, "Taper scale", numberInput(settings.mod_guidance.advanced.mod_taper_scale, "0.05"));
    const modFinalW = field(modAdvanced, "Final W", numberInput(settings.mod_guidance.advanced.mod_final_w, "0.1"));
    sampler.append(modGuidance);
    if (!capabilities.modGuidance) {
      for (const control of modGuidance.querySelectorAll("input, select, textarea, button")) {
        control.disabled = true;
        control.title = aioFormat("lock.model", { model: profile.label });
      }
    }

    const backendDetails = document.createElement("div");
    const spectrum = makeSubsection("Spectrum Patch / Advanced Sampler");
    const spectrumPatchEnabled = field(spectrum, "Use Spectrum patch", checkbox(settings.sampler.spectrum.enabled));
    const windowSize = field(spectrum, "Window size", numberInput(settings.sampler.spectrum.window_size, "0.25"));
    const flexWindow = field(spectrum, "Flex window", numberInput(settings.sampler.spectrum.flex_window, "0.05"));
    const warmupSteps = field(spectrum, "Warmup steps", numberInput(settings.sampler.spectrum.warmup_steps));
    const tailSteps = field(spectrum, "Tail actual", numberInput(settings.sampler.spectrum.tail_actual_steps));
    const blendW = field(spectrum, "Blend W", numberInput(settings.sampler.spectrum.blend_w, "0.05"));
    const chebyDegree = field(spectrum, "Cheby degree", numberInput(settings.sampler.spectrum.cheby_degree));
    const ridgeLambda = field(spectrum, "Ridge lambda", numberInput(settings.sampler.spectrum.ridge_lambda, "0.01"));
    const spectrumCompat = field(
      spectrum,
      "Compat policy",
      selectInput(["conservative", "legacy", "strict"], settings.sampler.spectrum.compat_policy || "conservative")
    );

    const corrections = makeSubsection("Spectrum Advanced Corrections");
    const correctionsEnabled = field(corrections, "Use corrections", checkbox(settings.sampler.dit_corrections.enabled));
    const dcwMode = field(corrections, "DCW mode", selectInput(["off", "manual", "auto"], settings.sampler.dit_corrections.dcw_mode));
    const dcwWarmup = controls.bindDcwWarmup({
      section: corrections, input: warmupSteps, corrections: correctionsEnabled, mode: dcwMode,
      advanced: () => profile.family === "anima" && capabilities.ditCorrections
        && backend.value === "spectrum_mod_guidance_advanced",
      message: aioText("warning.dcwAutoWarmup"), defaultSteps: 6,
    });
    const dcwLambda = field(corrections, "DCW lambda", numberInput(settings.sampler.dit_corrections.dcw_lambda, "0.001"));
    const dcwBand = field(corrections, "DCW band", selectInput(["LL", "all", "HH", "LH+HL+HH"], settings.sampler.dit_corrections.dcw_band_mask));
    const smcCfg = field(corrections, "SMC-CFG", checkbox(settings.sampler.dit_corrections.smc_cfg));
    const smcAlpha = field(corrections, "SMC alpha", numberInput(settings.sampler.dit_corrections.adaptive_smc_alpha, "0.01"));
    const smcLambda = field(corrections, "SMC lambda", numberInput(settings.sampler.dit_corrections.smc_cfg_lambda, "0.1"));
    const cfgpp = field(corrections, "CFG++", checkbox(settings.sampler.dit_corrections.cfgpp));
    const cfgppLambda = field(corrections, "CFG++ lambda", numberInput(settings.sampler.dit_corrections.cfgpp_lambda, "0.1"));
    const fsg = field(corrections, "FSG", checkbox(settings.sampler.dit_corrections.fsg));
    const showCorrections = () => {
      const on = correctionsEnabled.checked;
      for (const control of [dcwMode, smcCfg, cfgpp, fsg]) {
        const row = control.closest?.(".easyuse-anima-aio-field");
        if (row) row.hidden = !on;
      }
      for (const control of [dcwLambda, dcwBand]) {
        control.parentElement.hidden = !on || dcwMode.value !== "manual";
      }
      smcAlpha.parentElement.hidden = smcLambda.parentElement.hidden = !on || !smcCfg.checked;
      cfgppLambda.parentElement.hidden = !on || !cfgpp.checked;
    };
    for (const control of [correctionsEnabled, dcwMode, smcCfg, cfgpp]) {
      control.addEventListener("change", showCorrections);
    }
    spectrum.append(corrections);
    const spectrumExtra = createDynamicNodeInputEditor(
      "Detected Spectrum Inputs",
      "spectrumAdvanced",
      SPECTRUM_ADVANCED_KNOWN_INPUTS,
      settings.sampler.spectrum_extra || {},
    );
    if (profile.family === "anima") {
      spectrum.append(spectrumExtra.boost, spectrumExtra.section);
    }

    const spd = makeSubsection("Spectrum + SPD / SPEED");
    const spdScale = field(spd, "Scale", numberInput(settings.sampler.spd.scale, "0.05"));
    const spdSigma = field(spd, "Sigma", numberInput(settings.sampler.spd.sigma, "0.01"));
    const spdSmc = field(spd, "SMC alpha", numberInput(settings.sampler.spd.adaptive_smc_alpha, "0.01"));
    const spdExtra = createDynamicNodeInputEditor(
      "Detected SPD Inputs",
      "spectrumSpd",
      SPECTRUM_SPD_KNOWN_INPUTS,
      settings.sampler.spd_extra || {},
    );
    spd.append(spdExtra.section);
    backendDetails.append(spectrum, spd);
    sampler.append(backendDetails);
    body.append(base, sampler);

    const status = document.createElement("div");
    status.className = "easyuse-anima-aio-spectrum-status";
    status.style.cssText = "font-size:12px;line-height:1.55;padding:6px 0;overflow-wrap:anywhere";
    if (profile.family === "anima") sampler.append(status);
    const refreshSpectrumStatus = () => {
      const advanced = backend.value === "spectrum_mod_guidance_advanced";
      status.hidden = !advanced;
      if (!advanced) return;
      const mod = modMode.value === "disabled" || modProfile.value === "off"
        ? "off" : modMode.value === "prompt_data" ? "prompt_data" : modProfile.value;
      const dcw = correctionsEnabled.checked ? dcwMode.value : "off";
      const parts = ["Mod Guidance · " + mod, "DCW · " + dcw, aioText("text.spectrumAdapter")];
      if (dcw === "auto") parts.push(aioText("text.spectrumAuto"));
      status.textContent = parts.join("   /   ");
    };
    for (const control of [modMode, modProfile, dcwMode]) {
      control.addEventListener("change", refreshSpectrumStatus);
    }
    const refreshBackendDetails = () => {
      const isComfy = backend.value === "comfy_ksampler";
      const isSpectrumAdvanced = backend.value === "spectrum_mod_guidance_advanced";
      spectrum.classList.toggle("hidden", spectrumCapability.supported && !(isComfy || isSpectrumAdvanced));
      spectrumPatchEnabled.parentElement.style.display = isComfy ? "" : "none";
      spectrumCompat.parentElement.style.display = isComfy ? "" : "none";
      modAdvanced.style.display = isSpectrumAdvanced ? "" : "none";
      spectrumExtra.boost.style.display = isSpectrumAdvanced ? "" : "none";
      spectrumExtra.section.style.display = isSpectrumAdvanced ? "" : "none";
      refreshSpectrumStatus();
      spd.classList.toggle("hidden", backend.value !== "spectrum_spd_speed");
      dcwWarmup.refresh();
      showCorrections();
    };
    const refreshDependencyLocks = () => {
      profile = modelProfile(settings.model_family);
      capabilities = profile.capabilities;
      spectrumCapability = profile.feature("spectrum", "sampler");
      const locked = spectrumLocked();
      // Keep saved tuning intact. An unavailable patch can only be turned off.
      const canDisable = locked && !awaitingProvider && spectrumPatchEnabled.checked;
      const reason = spectrumUnavailableText();
      modelWarning.hidden = !locked;
      modelWarning.textContent = canDisable ? `${reason} ${aioText("text.modelSpectrumDisableOnly")}` : reason;
      const messages = [];
      for (const option of Array.from(backend.options)) {
        const dependencyKey = AIO_BACKEND_DEPENDENCIES[option.value];
        const pack = optionalDependencyPack(dependencyKey);
        const missing = !!dependencyKey && !optionalDependencyAvailable(dependencyKey);
        option.disabled = missing;
        option.textContent = missing ? `${option.value} (${pack} missing)` : option.value;
        option.classList?.toggle("easyuse-anima-aio-missing-option", missing);
        option.title = missing
          ? aioFormat("warning.optionalDependencyMissing", { backend: option.value, pack })
          : "";
        if (missing && option.selected) {
          messages.push(aioFormat("warning.optionalDependencyMissing", {
            backend: option.value,
            pack,
          }));
          backend.value = "comfy_ksampler";
        }
      }
      const spectrumPatchMissing = !optionalDependencyAvailable(spectrumPatchKey);
      const spectrumPatchMessage = aioFormat("warning.optionalDependencyMissing", {
        backend: "Spectrum Patch",
        pack: optionalDependencyPack(spectrumPatchKey),
      });
      aioMarkMissingDependencyControl(spectrumPatchEnabled, (locked || spectrumPatchMissing) && !canDisable,
        locked ? modelWarning.textContent : spectrumPatchMessage);
      const correctionMissing = !optionalDependencyAvailable("spectrumPatch");
      const correctionMessage = !capabilities.ditCorrections
        ? aioFormat("text.modelCorrectionsUnsupported", { model: profile.label })
        : aioFormat("warning.optionalDependencyMissing", { backend: "Spectrum Patch", pack: optionalDependencyPack("spectrumPatch") });
      aioMarkMissingDependencyControl(correctionsEnabled, !capabilities.ditCorrections || correctionMissing, correctionMessage);
      const spectrumInputDependency = backend.value === "comfy_ksampler" ? spectrumPatchKey : "spectrumAdvanced";
      const correctionInputDependency = backend.value === "comfy_ksampler" ? "spectrumCorrections" : "spectrumAdvanced";
      const spectrumControls = [
        [windowSize, "window_size", "tip.spectrumWindow"],
        [flexWindow, "flex_window", "tip.spectrumFlex"],
        [warmupSteps, "warmup_steps", "tip.spectrumWarmup"],
        [tailSteps, "tail_actual_steps", "tip.spectrumTail"],
        [blendW, "blend_w", "tip.spectrumBlend"],
        [chebyDegree, "cheby_degree", "tip.spectrumCheby"],
        [ridgeLambda, "ridge_lambda", "tip.spectrumRidge"],
        [dcwMode, "dcw_mode", "tip.dcwMode"],
        [dcwLambda, "dcw_lambda", "tip.dcwLambda"],
        [dcwBand, "dcw_band_mask", "tip.dcwBand"],
        [cfgppLambda, "cfgpp_lambda", "tip.cfgppLambda"],
        [fsg, "fsg", "tip.fsg"],
        [smcAlpha, "adaptive_smc_alpha", "tip.smcAlpha"],
        [smcLambda, "smc_cfg_lambda", "tip.smcLambda"],
      ];
      for (const [control, inputName, tooltipKey] of spectrumControls.slice(0, 7)) {
        applyNodeInputInfo(control, spectrumInputDependency, inputName, tooltipKey);
      }
      for (const [control, inputName, tooltipKey] of spectrumControls.slice(7)) {
        applyNodeInputInfo(control, correctionInputDependency, inputName, tooltipKey);
      }
      applyNodeInputInfo(spdScale, "spectrumSpd", "spd_scale", "tip.spdScale");
      applyNodeInputInfo(spdSigma, "spectrumSpd", "spd_sigma", "tip.spdSigma");
      applyNodeInputInfo(spdSmc, "spectrumSpd", "adaptive_smc_alpha", "tip.smcAlpha");
      if (!modelPatchOnly && capabilities.spectrum && spectrumPatchMissing && (spectrumPatchEnabled.checked || correctionsEnabled.checked)) {
        messages.push(aioFormat("warning.optionalDependencyMissing", {
          backend: "Spectrum Patch",
          pack: optionalDependencyPack("spectrumPatch"),
        }));
        spectrumPatchEnabled.checked = false;
        correctionsEnabled.checked = false;
      }
      dependencyWarning.hidden = messages.length === 0;
      dependencyWarning.textContent = messages.join(" ");
      spectrumCompat.disabled = locked || spectrumPatchMissing;
      spectrumCompat.title = nodeInputTooltip(spectrumInputDependency, "compat_policy") || aioText("tip.spectrumCompat");
      if (locked || spectrumPatchMissing) {
        for (const control of spectrum.querySelectorAll("input, select, textarea, button")) {
          control.disabled = control !== spectrumPatchEnabled || !canDisable;
          control.title = !locked ? spectrumPatchMessage : control === spectrumPatchEnabled ? modelWarning.textContent : reason;
        }
      }
      if (!capabilities.ditCorrections || correctionMissing) {
        for (const control of corrections.querySelectorAll("input, select, textarea, button")) {
          control.disabled = true;
          control.title = correctionMessage;
        }
      }
      refreshBackendDetails();
    };
    backend.addEventListener("change", () => {
      const dependencyKey = AIO_BACKEND_DEPENDENCIES[backend.value];
      if (dependencyKey && !optionalDependencyAvailable(dependencyKey)) {
        notifyMissingDependency(backend.value, [dependencyKey]);
        backend.value = "comfy_ksampler";
      }
      refreshDependencyLocks();
    });
    const guardSpectrumToggle = (control) => {
      const key = control === spectrumPatchEnabled ? spectrumPatchKey : "spectrumPatch";
      if (control.checked && !optionalDependencyAvailable(key)) {
        notifyMissingDependency("Spectrum Patch", [key]);
        control.checked = false;
      }
      refreshDependencyLocks();
    };
    spectrumPatchEnabled.addEventListener("change", () => guardSpectrumToggle(spectrumPatchEnabled));
    correctionsEnabled.addEventListener("change", () => guardSpectrumToggle(correctionsEnabled));
    refreshBackendDetails();
    refreshDependencyLocks();
    loadGeneratorOptionalDependencies().then(() => {
      awaitingProvider = false;
      refreshDependencyLocks();
    });

    const cancel = document.createElement("button");
    cancel.textContent = aioText("button.cancel");
    const apply = document.createElement("button");
    apply.className = "primary";
    apply.textContent = aioText("button.apply");
    actions.append(cancel, apply);
    cancel.addEventListener("click", () => backdrop.remove());
    apply.addEventListener("click", () => {
      refreshDependencyLocks();
      const next = mergeDefaults(DEFAULT_GENERATION_SETTINGS, settings);
      delete next.sampler.dave;
      const selectedBackend = backend.value || "comfy_ksampler";
      const selectedBackendDependency = AIO_BACKEND_DEPENDENCIES[selectedBackend];
      next.sampler.backend = selectedBackendDependency
        && !optionalDependencyAvailable(selectedBackendDependency)
        ? "comfy_ksampler"
        : selectedBackend;
      try {
        next.sampler.seed = normalizeSeedValue(seed.value, GENERATOR_SPECIAL_SEED_RANDOM);
      } catch (error) {
        seed.setCustomValidity(String(error.message));
        seed.reportValidity();
        return;
      }
      next.sampler.seed_after_generate = normalizeSeedControl(seedControl.value);
      next.sampler.steps = Math.trunc(clampGeneratorNumber(
        steps.value,
        DEFAULT_GENERATION_SETTINGS.sampler.steps,
        GENERATOR_NUMERIC_LIMITS.samplerSteps.min,
        GENERATOR_NUMERIC_LIMITS.samplerSteps.max,
      ));
      next.sampler.cfg = clampGeneratorNumber(
        cfg.value,
        DEFAULT_GENERATION_SETTINGS.sampler.cfg,
        GENERATOR_NUMERIC_LIMITS.samplerCfg.min,
        GENERATOR_NUMERIC_LIMITS.samplerCfg.max,
      );
      next.sampler.denoise = clampGeneratorNumber(denoise.value, DEFAULT_GENERATION_SETTINGS.sampler.denoise, 0, 1);
      next.sampler.sampler_name = samplerName.value || DEFAULT_GENERATION_SETTINGS.sampler.sampler_name;
      next.sampler.scheduler = scheduler.value || DEFAULT_GENERATION_SETTINGS.sampler.scheduler;
      next.sampler.spectrum.enabled = spectrumAvailable() && (
        next.sampler.backend === "spectrum_mod_guidance_advanced"
        || (next.sampler.backend === "comfy_ksampler"
          && spectrumPatchEnabled.checked
          && optionalDependencyAvailable(spectrumPatchKey))
      );
      next.sampler.spectrum.window_size = Number(windowSize.value || 2);
      next.sampler.spectrum.flex_window = Number(flexWindow.value || 0.25);
      next.sampler.spectrum.warmup_steps = dcwWarmup.value();
      next.sampler.spectrum.tail_actual_steps = Number(tailSteps.value || 3);
      next.sampler.spectrum.blend_w = Number(blendW.value || 0.3);
      next.sampler.spectrum.cheby_degree = Number(chebyDegree.value || 3);
      next.sampler.spectrum.ridge_lambda = Number(ridgeLambda.value || 0.1);
      next.sampler.spectrum.compat_policy = spectrumCompat.value || "conservative";
      next.sampler.spd.scale = Number(spdScale.value || 0.5);
      next.sampler.spd.sigma = Number(spdSigma.value || 0.7);
      next.sampler.spd.adaptive_smc_alpha = Number(spdSmc.value || 0);
      next.sampler.spectrum_extra = spectrumExtra.values();
      next.sampler.spd_extra = spdExtra.values();
      next.sampler.dit_corrections.enabled = capabilities.ditCorrections && correctionsEnabled.checked
        && optionalDependencyAvailable("spectrumPatch");
      next.sampler.dit_corrections.dcw_mode = dcwMode.value || "off";
      next.sampler.dit_corrections.dcw_lambda = Number(dcwLambda.value || 0.01);
      next.sampler.dit_corrections.dcw_band_mask = dcwBand.value || "LL";
      next.sampler.dit_corrections.smc_cfg = smcCfg.checked;
      next.sampler.dit_corrections.adaptive_smc_alpha = Number(smcAlpha.value || 0);
      next.sampler.dit_corrections.smc_cfg_lambda = Number(smcLambda.value || 6);
      next.sampler.dit_corrections.cfgpp = cfgpp.checked;
      next.sampler.dit_corrections.cfgpp_lambda = Number(cfgppLambda.value || 0);
      next.sampler.dit_corrections.fsg = fsg.checked;
      next.mod_guidance.mode = modMode.value || "prompt_data";
      next.mod_guidance.profile = modProfile.value || "step_i8_skip27";
      next.mod_guidance.advanced.adapter = modAdapter.value || "(auto-download default)";
      next.mod_guidance.advanced.mod_w = Number(modW.value || 3);
      next.mod_guidance.advanced.mod_start_layer = Number(modStart.value || 8);
      next.mod_guidance.advanced.mod_end_layer = Number(modEnd.value || 27);
      next.mod_guidance.advanced.mod_taper = Number(modTaper.value || 0);
      next.mod_guidance.advanced.mod_taper_scale = Number(modTaperScale.value || 0.25);
      next.mod_guidance.advanced.mod_final_w = Number(modFinalW.value || 0);
      const locked = spectrumLocked();
      if (locked) {
        const saved = settings.sampler.spectrum;
        next.sampler.spectrum = saved.enabled && !spectrumPatchEnabled.checked ? { ...saved, enabled: false } : saved;
      }
      if (profile.family !== "anima") {
        next.sampler.backend = settings.sampler.backend;
        next.sampler.spectrum_extra = settings.sampler.spectrum_extra;
        next.sampler.spd = settings.sampler.spd;
        next.sampler.spd_extra = settings.sampler.spd_extra;
      }
      if (!capabilities.ditCorrections) next.sampler.dit_corrections = settings.sampler.dit_corrections;
      if (!capabilities.modGuidance) next.mod_guidance = settings.mod_guidance;
      applyVisibleGeneratorSettings(node, next);
      writeSettings(node, widget, next);
      renderGeneratorPanel(node);
      backdrop.remove();
    });
  }


  return openSamplerSettings;
}
