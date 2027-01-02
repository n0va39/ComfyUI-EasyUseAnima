import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  createFakeDocument,
  descendants,
} from "./frontend_support/fake_dom.mjs";

function dataModule(relativePath) {
  const source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  return "data:text/javascript;base64," + Buffer.from(source).toString("base64");
}

function clone(value) {
  return value == null ? value : JSON.parse(JSON.stringify(value));
}

function find(root, predicate) {
  return [root, ...descendants(root)].find(predicate) || null;
}

function findByText(root, textContent) {
  return find(root, (element) => element.textContent === textContent);
}

function rowByLabel(root, label) {
  return find(root, (element) => element.getAttribute?.("data-test-label") === label);
}

function controlIn(root, label) {
  const row = rowByLabel(root, label);
  assert.ok(row, `missing field row: ${label}`);
  assert.ok(row.children[0], `missing field control: ${label}`);
  return row.children[0];
}

function sectionByHeading(root, heading) {
  const title = findByText(root, `static:${heading}`);
  assert.ok(title?.parentElement, `missing section: ${heading}`);
  assert.equal(title.tagName, heading === "Artist Mix" ? "SUMMARY" : "H3", `expected section heading for: ${heading}`);
  return title.parentElement;
}

function subsectionByHeading(root, heading) {
  const title = findByText(root, `static:${heading}`);
  assert.ok(title?.parentElement, `missing subsection: ${heading}`);
  const collapsible = heading === "Optimization" || heading === "Anima Safe PAG" || heading.startsWith("DAVE (");
  if (collapsible) assert.equal(title.parentElement.tagName, "DETAILS");
  assert.equal(title.tagName, collapsible ? "SUMMARY" : "H4", `expected subsection heading for: ${heading}`);
  return title.parentElement;
}

function action(dialog, key) {
  const button = findByText(dialog.actions, `text:${key}`);
  assert.ok(button, `missing action: ${key}`);
  return button;
}

function assertValues(entries) {
  for (const [root, label, expected] of entries) {
    assert.equal(controlIn(root, label).value, String(expected), `unexpected value for: ${label}`);
  }
}

function assertChecked(entries) {
  for (const [root, label, expected] of entries) {
    assert.equal(controlIn(root, label).checked, expected, `unexpected checked state for: ${label}`);
  }
}

function assertDisabled(entries, expected = true) {
  for (const [root, label] of entries) {
    assert.equal(controlIn(root, label).disabled, expected, `unexpected disabled state for: ${label}`);
  }
}

async function flushPromises() {
  for (let index = 0; index < 6; index += 1) {
    await Promise.resolve();
  }
}

const advancedDialogModule = await import(dataModule("../web/js/aio/advanced_settings_dialog.js"));
const recommendationModule = await import(dataModule("../web/js/aio/torch_compile_recommendation.js"));
const settingsModule = await import(dataModule("../web/js/aio/settings.js"));
const modelProfilesModule = await import(dataModule("../web/js/aio/model_profiles.js"));
const mossSettingsModule = await import(dataModule("../web/js/aio/moss_settings_section.js"));
const numericLimits = {
  samplerSteps: { min: 1, max: 10000 },
  samplerCfg: { min: 0, max: 100 },
  auraFlowShift: { min: 0, max: 100 },
  highresScaleBy: { min: 0.01, max: 8 },
  upscaleScaleBy: { min: 0.05, max: 4 },
  resolution: { min: 64, max: 16384 },
};
assert.deepEqual(
  Object.keys(advancedDialogModule),
  ["aioCreateAdvancedSettingsDialog"],
  "Advanced settings dialog must expose only its lifecycle factory",
);

function configuredSettings() {
  return {
    sampler: {
      dave: { legacy: true },
      future_sampler_key: "keep-sampler",
    },
    negpip: {
      mode: "turbo",
      future_negpip_key: "keep-negpip",
    },
    model_patches: {
      future_model_patch_key: "keep-model-patches",
      aura_flow: {
        enabled: true,
        shift: 6.5,
        future_aura_key: "keep-aura",
      },
      dave: {
        enabled: true,
        mask: "configured-dave.npz",
        strength: 0.42,
        tau: 0.21,
        stage_scope: {
          first_pass: true,
          highres: true,
          detailer: false,
          upscale: true,
        },
        future_dave_key: "keep-dave",
      },
      safe_pag: {
        enabled: true,
        scale: 5.5,
        block_indices: "3, 7",
        perturbation_strength: 0.35,
        head_indices: "1, 2",
        start_percent: 0.1,
        end_percent: 0.9,
        rescale: 0.4,
        rescale_mode: "partial",
        stage_scope: {
          first_pass: true,
          highres: false,
          detailer: true,
          upscale: false,
        },
        future_safe_pag_key: "keep-safe-pag",
      },
      kj: {
        fp16_accumulation: true,
        sage_attention: "auto",
        sage_allow_compile: true,
        sage_stage_scope: {
          first_pass: true,
          highres: false,
          detailer: true,
          upscale: false,
        },
        future_kj_key: "keep-kj",
        torch_compile: {
          enabled: true,
          backend: "configured-backend",
          fullgraph: true,
          mode: "reduce-overhead",
          dynamic: "default",
          compile_transformer_blocks_only: false,
          dynamo_cache_size_limit: 128,
          debug_compile_keys: true,
          disable_dynamic_vram: false,
          future_torch_key: "keep-torch",
        },
      },
    },
    artist_mix: {
      mode: "exact",
      start_percent: 0.2,
      strength_scale: 1.4,
      future_artist_key: "keep-artist",
    },
    future_root_key: "keep-root",
  };
}

function createFixture({
  settings = {},
  available = {},
  deferLoads = false,
  recommendationResults = [],
  deferRecommendations = false,
} = {}) {
  let dependencyCalls = 0;
  let currentDialog = null;
  const dialogs = [];
  const loadCalls = [];
  const loadResolvers = [];
  const notifications = [];
  const mergeCalls = [];
  const clampCalls = [];
  const writes = [];
  const renders = [];
  const recommendationCalls = [];
  const recommendationResolvers = [];
  const document = createFakeDocument();
  const availabilityState = { ...available };
  const defaultSettings = clone(settingsModule.AIO_DEFAULT_GENERATION_SETTINGS);
  const node = {
    settings: settingsModule.aioMergeDefaults(defaultSettings, settings),
    widgets: [{ name: "generation_settings", value: "" }],
  };
  node.widgets[0].value = JSON.stringify(node.settings);

  function createDialog(title, subtitle) {
    dependencyCalls += 1;
    const dialog = {
      title,
      subtitle,
      backdrop: document.createElement("div"),
      body: document.createElement("div"),
      actions: document.createElement("div"),
      trace: [],
    };
    dialog.backdrop.remove = () => {
      dialog.backdrop.removed = true;
      dialog.trace.push("remove");
    };
    dialogs.push(dialog);
    currentDialog = dialog;
    return dialog;
  }

  function field(section, label, element, tooltipKey = "") {
    dependencyCalls += 1;
    const row = document.createElement("label");
    row.className = "easyuse-anima-aio-field";
    row.setAttribute("data-test-label", label);
    row.setAttribute("data-test-tooltip", tooltipKey);
    element.title = tooltipKey ? `tooltip:${tooltipKey}` : "";
    row.append(element);
    section.append(row);
    return element;
  }

  function numberInput(value, step = "1") {
    dependencyCalls += 1;
    const input = document.createElement("input");
    input.type = "number";
    input.step = step;
    input.value = String(value ?? "");
    return input;
  }

  function checkbox(value) {
    dependencyCalls += 1;
    const input = document.createElement("input");
    input.type = "checkbox";
    input.checked = !!value;
    return input;
  }

  function textInput(value) {
    dependencyCalls += 1;
    const input = document.createElement("input");
    input.type = "text";
    input.value = String(value ?? "");
    return input;
  }

  function selectInput(options, value) {
    dependencyCalls += 1;
    const select = document.createElement("select");
    select.options = [];
    for (const optionSpec of options) {
      const option = document.createElement("option");
      option.value = typeof optionSpec === "object"
        ? String(optionSpec.value ?? "")
        : String(optionSpec ?? "");
      option.textContent = typeof optionSpec === "object"
        ? String(optionSpec.label ?? option.value)
        : option.value;
      option.selected = option.value === String(value ?? "");
      select.options.push(option);
      select.append(option);
    }
    if (!select.options.some((option) => option.selected)) {
      select.value = String(value ?? "");
    }
    return select;
  }

  function staticText(value) {
    dependencyCalls += 1;
    return `static:${value}`;
  }

  function text(key) {
    dependencyCalls += 1;
    return `text:${key}`;
  }

  function format(key, values = {}) {
    dependencyCalls += 1;
    return `format:${key}:${JSON.stringify(values)}`;
  }

  function mergeDefaults(defaults, current) {
    dependencyCalls += 1;
    mergeCalls.push({ defaults: clone(defaults), current: clone(current) });
    if (currentDialog) {
      currentDialog.trace.push("merge");
    }
    return settingsModule.aioMergeDefaults(defaults, current);
  }

  function clampNumber(value, fallback, min, max) {
    dependencyCalls += 1;
    clampCalls.push([value, fallback, min, max]);
    const parsed = Number(value);
    const next = Number.isFinite(parsed) ? parsed : fallback;
    return Math.max(min, Math.min(max, next));
  }

  function findWidget(targetNode, name) {
    dependencyCalls += 1;
    return targetNode.widgets?.find((widget) => widget.name === name);
  }

  function getSettings(targetNode) {
    dependencyCalls += 1;
    return clone(targetNode.settings);
  }

  function writeSettings(targetNode, widget, nextSettings) {
    dependencyCalls += 1;
    const snapshot = clone(nextSettings);
    targetNode.settings = snapshot;
    widget.value = JSON.stringify(snapshot);
    writes.push({ node: targetNode, widget, settings: snapshot });
    currentDialog.trace.push("write");
  }

  function renderPanel(targetNode) {
    dependencyCalls += 1;
    renders.push(targetNode);
    currentDialog.trace.push("render");
  }

  function recommend(settingsSnapshot, context) {
    dependencyCalls += 1;
    recommendationCalls.push({
      settings: clone(settingsSnapshot),
      context: clone(context),
    });
    if (deferRecommendations) {
      return new Promise((resolve) => {
        recommendationResolvers.push(resolve);
      });
    }
    const next = recommendationResults.shift();
    if (next instanceof Error) {
      throw next;
    }
    if (next === undefined) {
      throw new Error("Missing fixture recommendation result");
    }
    return clone(next);
  }

  const openAdvancedSettings = advancedDialogModule.aioCreateAdvancedSettingsDialog({
    document,
    conditioningLocks: modelProfilesModule.aioConditioningLocks,
    modelSettingsEditor: {
      create: (settings) => mossSettingsModule.aioCreateMossSettingsSection({
        document,
        controls: { field, numberInput, checkbox, textInput, selectInput },
        text,
        defaults: settingsModule.aioGenerationDefaultsForFamily("moss_image").model_settings.moss_image,
        mergeDefaults: settingsModule.aioMergeDefaults,
        normalizeSeed: settingsModule.aioNormalizeSeedValue,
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
      staticText,
      get: text,
      format,
    },
    settingsCore: {
      modelProfile: modelProfilesModule.aioModelProfile,
      defaultGenerationSettings: defaultSettings,
      numericLimits,
      mergeDefaults,
      clampNumber,
    },
    nodeAdapter: {
      generatorSettingsWidget: "generation_settings",
      findWidget,
      getSettings,
      writeSettings,
      renderPanel,
    },
    dependencyAdapter: {
      available(key) {
        dependencyCalls += 1;
        return Object.hasOwn(availabilityState, key) ? !!availabilityState[key] : true;
      },
      pack(key) {
        dependencyCalls += 1;
        return `pack:${key}`;
      },
      markMissingControl(control, missing, message = "") {
        control.disabled = false;
        control.parentElement?.classList.toggle("easyuse-anima-aio-unsupported", missing);
        control.title = missing ? message : "";
      },
      notifyMissing(backend, keys) {
        notifications.push({ backend, keys: [...keys] });
        return true;
      },
      load(options) {
        dependencyCalls += 1;
        loadCalls.push(options);
        if (!deferLoads) {
          return Promise.resolve();
        }
        return new Promise((resolve) => loadResolvers.push(resolve));
      },
    },
    recommendationAdapter: {
      recommend,
      diff: recommendationModule.aioTorchCompileRecommendationDiff,
    },
  });

  return {
    openAdvancedSettings,
    document,
    node,
    defaultSettings,
    dialogs,
    loadCalls,
    availabilityState,
    notifications,
    mergeCalls,
    clampCalls,
    writes,
    renders,
    recommendationCalls,
    dependencyCallCount: () => dependencyCalls,
    resolveLoads() {
      for (const resolve of loadResolvers.splice(0)) {
        resolve();
      }
    },
    resolveNextRecommendation(result) {
      const resolve = recommendationResolvers.shift();
      assert.ok(resolve, "missing deferred recommendation request");
      resolve(clone(result));
    },
  };
}

{
  const fixture = createFixture({ settings: configuredSettings() });
  const originalSettings = clone(fixture.node.settings);
  const originalWidget = fixture.node.widgets[0].value;
  const originalDefaults = clone(fixture.defaultSettings);
  assert.equal(fixture.dependencyCallCount(), 0, "Factory composition must be side-effect free");
  assert.equal(fixture.dialogs.length, 0);
  assert.equal(fixture.loadCalls.length, 0);
  assert.equal(fixture.mergeCalls.length, 0);
  assert.equal(fixture.writes.length, 0);
  assert.equal(fixture.renders.length, 0);
  assert.equal(fixture.document.createdElements.length, 0, "Factory composition must not create DOM elements");
  assert.equal(fixture.document.body.children.length, 0, "Factory composition must not attach DOM elements");

  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const cancelDialog = fixture.dialogs[0];
  assert.equal(cancelDialog.title, "Advanced Options");
  assert.equal(
    cancelDialog.subtitle,
    "Advanced generation options stay in a popup and are serialized as versioned settings.",
  );
  const conditioning = sectionByHeading(cancelDialog.body, "Conditioning");
  const modelPatches = sectionByHeading(cancelDialog.body, "Model Patch / Optimization");
  const artistMix = sectionByHeading(cancelDialog.body, "Artist Mix");
  const dave = subsectionByHeading(modelPatches, "DAVE (Anima)");
  const daveCustomStages = subsectionByHeading(dave, "Custom DAVE stages");
  const safePag = subsectionByHeading(modelPatches, "Anima Safe PAG");
  const safePagCustomStages = subsectionByHeading(safePag, "Custom Safe PAG stages");
  const kj = subsectionByHeading(modelPatches, "Optimization");
  const sage = subsectionByHeading(kj, "SageAttention (KJNodes)");
  const sageCustomStages = subsectionByHeading(sage, "Custom SageAttention stages");
  const torch = subsectionByHeading(kj, "Block Compile");
  const torchDetails = subsectionByHeading(torch, "Torch Compile Parameters");
  const warning = find(
    modelPatches,
    (element) => element.classList.contains("easyuse-anima-aio-warning")
      && element.getAttribute?.("aria-live") !== "polite",
  );
  assert.ok(warning);
  assert.equal(warning.hidden, true);
  assert.equal(warning.textContent, "");
  assert.equal(fixture.loadCalls.length, 1);
  const negpipMode = controlIn(conditioning, "NegPip");
  const negpipStatus = find(
    conditioning,
    (element) => element.getAttribute?.("aria-live") === "polite",
  );
  assert.equal(negpipMode.value, "turbo");
  assert.ok(negpipStatus);
  assert.equal(negpipStatus.hidden, false);
  assert.equal(negpipStatus.textContent, "text:info.negpipTurboCfg");

  assertValues([
    [modelPatches, "AuraFlow shift", 6.5],
    [dave, "Mask", "configured-dave.npz"],
    [dave, "DAVE strength", 0.42],
    [dave, "DAVE tau", 0.21],
    [dave, "DAVE stages", "custom"],
    [safePag, "Safe PAG stages", "custom"],
    [safePag, "Safe PAG scale", 5.5],
    [safePag, "Safe PAG blocks", "3, 7"],
    [safePag, "PAG perturbation", 0.35],
    [safePag, "PAG heads", "1, 2"],
    [safePag, "PAG start percent", 0.1],
    [safePag, "PAG end percent", 0.9],
    [safePag, "PAG rescale", 0.4],
    [safePag, "PAG rescale mode", "partial"],
    [sage, "Mode", "auto"],
    [sage, "SageAttention stages", "custom"],
    [torchDetails, "Backend", "configured-backend"],
    [torchDetails, "Mode", "reduce-overhead"],
    [torchDetails, "Dynamic", "default"],
    [torchDetails, "Dynamo cache limit", 128],
    [artistMix, "Mode", "exact"],
    [artistMix, "Start", 0.2],
    [artistMix, "Strength", 1.4],
  ]);
  assertChecked([
    [dave, "Use DAVE", true],
    [daveCustomStages, "First pass", true],
    [daveCustomStages, "Highres", true],
    [daveCustomStages, "Detailer", false],
    [daveCustomStages, "Upscale (USDU)", true],
    [safePag, "Use Safe PAG", true],
    [safePagCustomStages, "First pass", true],
    [safePagCustomStages, "Highres", false],
    [safePagCustomStages, "Detailer", true],
    [safePagCustomStages, "Upscale (USDU)", false],
    [kj, "KJNodes FP16 accum", true],
    [sageCustomStages, "First pass", true],
    [sageCustomStages, "Highres", false],
    [sageCustomStages, "Detailer", true],
    [sageCustomStages, "Upscale (USDU)", false],
    [sage, "Allow compile", true],
    [torch, "Use Torch compile", true],
    [torchDetails, "Fullgraph", true],
    [torchDetails, "Transformer blocks only", false],
    [torchDetails, "Debug keys", true],
    [torchDetails, "Disable dynamic VRAM", false],
  ]);
  assert.equal(controlIn(modelPatches, "AuraFlow shift").min, "0");
  assert.equal(controlIn(modelPatches, "AuraFlow shift").max, "100");
  assert.equal(controlIn(safePag, "Safe PAG scale").min, "0");
  assert.equal(controlIn(safePag, "Safe PAG scale").max, "100");
  assert.equal(rowByLabel(sage, "Allow compile").style.display, "");
  assert.equal(rowByLabel(sage, "SageAttention stages").style.display, "");
  assert.equal(sageCustomStages.style.display, "");
  assert.equal(torchDetails.style.display, "");
  assert.equal(daveCustomStages.style.display, "");
  assert.equal(safePagCustomStages.style.display, "");

  const sageMode = controlIn(sage, "Mode");
  sageMode.value = "disabled";
  sageMode.emit("change");
  assert.equal(rowByLabel(sage, "Allow compile").style.display, "none");
  assert.equal(rowByLabel(sage, "SageAttention stages").style.display, "none");
  assert.equal(sageCustomStages.style.display, "none");
  sageMode.value = "auto";
  sageMode.emit("change");
  assert.equal(rowByLabel(sage, "Allow compile").style.display, "");
  assert.equal(rowByLabel(sage, "SageAttention stages").style.display, "");
  assert.equal(sageCustomStages.style.display, "");
  const torchEnabled = controlIn(torch, "Use Torch compile");
  torchEnabled.checked = false;
  torchEnabled.emit("change");
  assert.equal(torchDetails.style.display, "none");
  torchEnabled.checked = true;
  torchEnabled.emit("change");
  assert.equal(torchDetails.style.display, "");
  negpipMode.value = "off";
  negpipMode.emit("change");
  assert.equal(negpipStatus.hidden, true);

  controlIn(modelPatches, "AuraFlow shift").value = "9";
  controlIn(dave, "Use DAVE").checked = false;
  controlIn(dave, "DAVE stages").value = "all_sampling_stages";
  controlIn(dave, "DAVE stages").emit("change");
  assert.equal(daveCustomStages.style.display, "none");
  controlIn(safePag, "PAG rescale mode").value = "full";
  controlIn(safePag, "Safe PAG stages").value = "all_sampling_stages";
  controlIn(safePag, "Safe PAG stages").emit("change");
  assert.equal(safePagCustomStages.style.display, "none");
  controlIn(kj, "KJNodes FP16 accum").checked = false;
  sageMode.value = "disabled";
  sageMode.emit("change");
  torchEnabled.checked = false;
  torchEnabled.emit("change");
  controlIn(artistMix, "Start").value = "0.9";
  action(cancelDialog, "button.cancel").emit("click");
  assert.deepEqual(cancelDialog.trace, ["remove"]);
  assert.deepEqual(fixture.node.settings, originalSettings, "Cancel must not mutate node settings");
  assert.equal(fixture.node.widgets[0].value, originalWidget, "Cancel must not rewrite the hidden widget");
  assert.deepEqual(fixture.defaultSettings, originalDefaults, "Cancel must not mutate injected defaults");
  assert.equal(fixture.mergeCalls.length, 0);
  assert.equal(fixture.writes.length, 0);
  assert.equal(fixture.renders.length, 0);

  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const applyDialog = fixture.dialogs[1];
  const applyConditioning = sectionByHeading(applyDialog.body, "Conditioning");
  const applyModelPatches = sectionByHeading(applyDialog.body, "Model Patch / Optimization");
  const applyArtistMix = sectionByHeading(applyDialog.body, "Artist Mix");
  const applyDave = subsectionByHeading(applyModelPatches, "DAVE (Anima)");
  const applyDaveCustomStages = subsectionByHeading(applyDave, "Custom DAVE stages");
  const applySafePag = subsectionByHeading(applyModelPatches, "Anima Safe PAG");
  const applySafePagCustomStages = subsectionByHeading(applySafePag, "Custom Safe PAG stages");
  const applyKj = subsectionByHeading(applyModelPatches, "Optimization");
  const applySage = subsectionByHeading(applyKj, "SageAttention (KJNodes)");
  const applySageCustomStages = subsectionByHeading(
    applySage,
    "Custom SageAttention stages",
  );
  const applyTorch = subsectionByHeading(applyKj, "Block Compile");
  const applyTorchDetails = subsectionByHeading(applyTorch, "Torch Compile Parameters");

  controlIn(applyConditioning, "NegPip").value = "on";
  controlIn(applyModelPatches, "AuraFlow shift").value = "99";
  const daemon = controlIn(applyModelPatches, "Detail Daemon");
  const detailSection = daemon.parentElement.parentElement;
  const amount = controlIn(detailSection, "text:field.ddAmount");
  assert.equal(daemon.checked, false);
  assert.equal(amount.parentElement.parentElement.hidden, true);
  daemon.checked = true;
  daemon.emit("change");
  assert.equal(amount.parentElement.parentElement.hidden, false);
  amount.value = "-0.15";
  controlIn(detailSection, "Highres").checked = true;
  controlIn(applyDave, "Use DAVE").checked = true;
  const applyDaveStagePreset = controlIn(applyDave, "DAVE stages");
  applyDaveStagePreset.value = "all_sampling_stages";
  applyDaveStagePreset.emit("change");
  assert.equal(applyDaveCustomStages.style.display, "none");
  controlIn(applyDave, "Mask").value = "";
  controlIn(applyDave, "DAVE strength").value = "0";
  controlIn(applyDave, "DAVE tau").value = "";
  controlIn(applySafePag, "Use Safe PAG").checked = true;
  const applySafePagStagePreset = controlIn(applySafePag, "Safe PAG stages");
  applySafePagStagePreset.value = "first_pass_only";
  applySafePagStagePreset.emit("change");
  assert.equal(applySafePagCustomStages.style.display, "none");
  controlIn(applySafePag, "Safe PAG scale").value = "101";
  controlIn(applySafePag, "Safe PAG blocks").value = "";
  controlIn(applySafePag, "PAG perturbation").value = "-1";
  controlIn(applySafePag, "PAG heads").value = "2, 4";
  controlIn(applySafePag, "PAG start percent").value = "2";
  controlIn(applySafePag, "PAG end percent").value = "-1";
  controlIn(applySafePag, "PAG rescale").value = "2";
  controlIn(applySafePag, "PAG rescale mode").value = "";
  controlIn(applyKj, "KJNodes FP16 accum").checked = true;
  const applySageMode = controlIn(applySage, "Mode");
  applySageMode.value = "sageattn3";
  applySageMode.emit("change");
  const applySageStagePreset = controlIn(applySage, "SageAttention stages");
  applySageStagePreset.value = "custom";
  applySageStagePreset.emit("change");
  assert.equal(applySageCustomStages.style.display, "");
  controlIn(applySageCustomStages, "First pass").checked = false;
  controlIn(applySageCustomStages, "Highres").checked = true;
  controlIn(applySageCustomStages, "Detailer").checked = false;
  controlIn(applySageCustomStages, "Upscale (USDU)").checked = true;
  controlIn(applySage, "Allow compile").checked = true;
  const applyTorchEnabled = controlIn(applyTorch, "Use Torch compile");
  applyTorchEnabled.checked = true;
  applyTorchEnabled.emit("change");
  controlIn(applyTorchDetails, "Backend").value = "";
  controlIn(applyTorchDetails, "Fullgraph").checked = false;
  controlIn(applyTorchDetails, "Mode").value = "";
  controlIn(applyTorchDetails, "Dynamic").value = "";
  controlIn(applyTorchDetails, "Transformer blocks only").checked = true;
  controlIn(applyTorchDetails, "Dynamo cache limit").value = "";
  controlIn(applyTorchDetails, "Debug keys").checked = false;
  controlIn(applyTorchDetails, "Disable dynamic VRAM").checked = true;
  controlIn(applyArtistMix, "Mode").value = "";
  controlIn(applyArtistMix, "Start").value = "0";
  controlIn(applyArtistMix, "Strength").value = "";

  action(applyDialog, "button.apply").emit("click");
  assert.deepEqual(applyDialog.trace, ["merge", "write", "render", "remove"]);
  assert.equal(fixture.mergeCalls.length, 1);
  assert.equal(fixture.writes.length, 1);
  assert.equal(fixture.renders.length, 1);
  assert.equal(fixture.writes[0].node, fixture.node);
  assert.equal(fixture.writes[0].widget, fixture.node.widgets[0]);
  assert.equal(fixture.renders[0], fixture.node);
  assert.deepEqual(
    fixture.clampCalls,
    [
      ["-0.15", 0.1, -1, 1],
      ["0.2", 0.2, 0, 1],
      ["0.8", 0.8, 0, 1],
      ["0.5", 0.5, 0, 1],
      ["0", 0, 0, 30],
      ["99", 3, 0, 100],
      ["101", 4, 0, 100],
      ["-1", 0.75, 0, 1],
      ["2", 0, 0, 1],
      ["-1", 0.7, 0, 1],
      ["2", 0.2, 0, 1],
    ],
    "Apply must preserve the exact clamp inputs, defaults, and bounds",
  );

  const written = fixture.node.settings;
  assert.equal(written.negpip.mode, "on");
  assert.equal(written.negpip.future_negpip_key, "keep-negpip");
  assert.equal(written.model_patches.aura_flow.shift, 99);
  assert.deepEqual(written.model_patches.detail_daemon, {
    enabled: true, detail_amount: -0.15, start_percent: 0.2, end_percent: 0.8,
    bias: 0.5, cfg_scale_override: 0,
    stage_scope: { first_pass: true, highres: true, detailer: false, upscale: false },
  });
  assert.equal(Object.hasOwn(written.model_patches.aura_flow, "enabled"), false);
  assert.deepEqual(
    {
      enabled: written.model_patches.dave.enabled,
      mask: written.model_patches.dave.mask,
      strength: written.model_patches.dave.strength,
      tau: written.model_patches.dave.tau,
      stage_scope: written.model_patches.dave.stage_scope,
    },
    {
      enabled: true,
      mask: "auto",
      strength: 0,
      tau: 0.06,
      stage_scope: {
        first_pass: true,
        highres: true,
        detailer: true,
        upscale: true,
      },
    },
  );
  assert.deepEqual(
    {
      enabled: written.model_patches.safe_pag.enabled,
      scale: written.model_patches.safe_pag.scale,
      block_indices: written.model_patches.safe_pag.block_indices,
      perturbation_strength: written.model_patches.safe_pag.perturbation_strength,
      head_indices: written.model_patches.safe_pag.head_indices,
      start_percent: written.model_patches.safe_pag.start_percent,
      end_percent: written.model_patches.safe_pag.end_percent,
      rescale: written.model_patches.safe_pag.rescale,
      rescale_mode: written.model_patches.safe_pag.rescale_mode,
      stage_scope: written.model_patches.safe_pag.stage_scope,
    },
    {
      enabled: true,
      scale: 100,
      block_indices: "18",
      perturbation_strength: 0,
      head_indices: "2, 4",
      start_percent: 1,
      end_percent: 0,
      rescale: 1,
      rescale_mode: "full",
      stage_scope: {
        first_pass: true,
        highres: false,
        detailer: false,
        upscale: false,
      },
    },
  );
  assert.equal(written.model_patches.kj.fp16_accumulation, true);
  assert.equal(written.model_patches.kj.sage_attention, "sageattn3");
  assert.equal(written.model_patches.kj.sage_allow_compile, true);
  assert.deepEqual(written.model_patches.kj.sage_stage_scope, {
    first_pass: false,
    highres: true,
    detailer: false,
    upscale: true,
  });
  assert.deepEqual(
    {
      enabled: written.model_patches.kj.torch_compile.enabled,
      backend: written.model_patches.kj.torch_compile.backend,
      fullgraph: written.model_patches.kj.torch_compile.fullgraph,
      mode: written.model_patches.kj.torch_compile.mode,
      dynamic: written.model_patches.kj.torch_compile.dynamic,
      compile_transformer_blocks_only: (
        written.model_patches.kj.torch_compile.compile_transformer_blocks_only
      ),
      dynamo_cache_size_limit: written.model_patches.kj.torch_compile.dynamo_cache_size_limit,
      debug_compile_keys: written.model_patches.kj.torch_compile.debug_compile_keys,
      disable_dynamic_vram: written.model_patches.kj.torch_compile.disable_dynamic_vram,
    },
    {
      enabled: true,
      backend: "inductor",
      fullgraph: false,
      mode: "default",
      dynamic: "auto",
      compile_transformer_blocks_only: true,
      dynamo_cache_size_limit: 64,
      debug_compile_keys: false,
      disable_dynamic_vram: true,
    },
  );
  assert.equal(written.artist_mix.mode, "prompt_data");
  assert.equal(written.artist_mix.start_percent, 0, "String zero must remain a valid Artist Mix start");
  assert.equal(written.artist_mix.strength_scale, 1);
  assert.equal(Object.hasOwn(written.sampler, "dave"), false, "Apply must remove legacy sampler.dave");
  assert.equal(written.future_root_key, "keep-root");
  assert.equal(written.sampler.future_sampler_key, "keep-sampler");
  assert.equal(written.model_patches.future_model_patch_key, "keep-model-patches");
  assert.equal(written.model_patches.aura_flow.future_aura_key, "keep-aura");
  assert.equal(written.model_patches.dave.future_dave_key, "keep-dave");
  assert.equal(written.model_patches.safe_pag.future_safe_pag_key, "keep-safe-pag");
  assert.equal(written.model_patches.kj.future_kj_key, "keep-kj");
  assert.equal(written.model_patches.kj.torch_compile.future_torch_key, "keep-torch");
  assert.equal(written.artist_mix.future_artist_key, "keep-artist");
  assert.deepEqual(fixture.writes[0].settings, written);
  assert.deepEqual(JSON.parse(fixture.node.widgets[0].value), written);
  assert.deepEqual(fixture.defaultSettings, originalDefaults, "Apply must not mutate injected defaults");
}

{
  const fixture = createFixture({
    settings: { negpip: { mode: "turbo" } },
    available: { ppmNegPip: false },
  });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const conditioning = sectionByHeading(dialog.body, "Conditioning");
  const control = controlIn(conditioning, "NegPip");
  const status = find(
    conditioning,
    (element) => element.getAttribute?.("aria-live") === "polite",
  );
  const message = (
    'format:warning.optionalDependencyMissing:{"backend":"NegPip turbo","pack":"pack:ppmNegPip"}'
  );

  assert.equal(control.value, "turbo", "Missing PPM must preserve workflow intent");
  assert.equal(control.disabled, false, "Saved mode remains switchable to off");
  assert.match(control.title, /ppmNegPip.*lock.offOnly/);
  assert.equal(status.hidden, false);
  assert.equal(status.textContent, message);

  control.value = "off";
  control.emit("change");
  assert.equal(control.disabled, true, "Missing PPM prevents re-enabling NegPip");
  // Even synthetic changes to a disabled field must not silently rewrite it.
  control.value = "turbo";
  control.emit("change");
  assert.equal(control.value, "turbo", "Dependency warning must not silently reset Turbo");
  assert.deepEqual(fixture.notifications, [{
    backend: "NegPip turbo",
    keys: ["ppmNegPip"],
  }]);
  action(dialog, "button.apply").emit("click");
  assert.equal(fixture.node.settings.negpip.mode, "turbo");
}

{
  const fresh = createFixture();
  fresh.openAdvancedSettings(fresh.node);
  await flushPromises();
  const dialog = fresh.dialogs[0];
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const dave = subsectionByHeading(modelPatches, "DAVE (Anima)");
  const customStages = subsectionByHeading(dave, "Custom DAVE stages");
  const safePag = subsectionByHeading(modelPatches, "Anima Safe PAG");
  const safePagCustomStages = subsectionByHeading(safePag, "Custom Safe PAG stages");
  const kj = subsectionByHeading(modelPatches, "Optimization");
  const sage = subsectionByHeading(kj, "SageAttention (KJNodes)");
  const sageCustomStages = subsectionByHeading(sage, "Custom SageAttention stages");
  assert.equal(controlIn(dave, "DAVE stages").value, "first_pass_only");
  assert.equal(customStages.style.display, "none");
  assert.equal(controlIn(safePag, "Safe PAG stages").value, "first_pass_only");
  assert.equal(safePagCustomStages.style.display, "none");
  assert.equal(controlIn(sage, "SageAttention stages").value, "first_pass_only");
  assert.equal(sageCustomStages.style.display, "none");
}

{
  const malformed = createFixture({
    settings: {
      model_patches: {
        safe_pag: { stage_scope: "all" },
        kj: { sage_stage_scope: "all" },
      },
    },
  });
  malformed.openAdvancedSettings(malformed.node);
  await flushPromises();
  const dialog = malformed.dialogs[0];
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const safePag = subsectionByHeading(modelPatches, "Anima Safe PAG");
  const customStages = subsectionByHeading(safePag, "Custom Safe PAG stages");
  const kj = subsectionByHeading(modelPatches, "Optimization");
  const sage = subsectionByHeading(kj, "SageAttention (KJNodes)");
  const sageCustomStages = subsectionByHeading(sage, "Custom SageAttention stages");
  assert.equal(controlIn(safePag, "Safe PAG stages").value, "custom");
  assertChecked([
    [customStages, "First pass", false],
    [customStages, "Highres", false],
    [customStages, "Detailer", false],
    [customStages, "Upscale (USDU)", false],
    [sageCustomStages, "First pass", false],
    [sageCustomStages, "Highres", false],
    [sageCustomStages, "Detailer", false],
    [sageCustomStages, "Upscale (USDU)", false],
  ]);
  assert.equal(controlIn(sage, "SageAttention stages").value, "custom");
}

{
  const custom = createFixture({ settings: configuredSettings() });
  custom.openAdvancedSettings(custom.node);
  await flushPromises();
  const dialog = custom.dialogs[0];
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const safePag = subsectionByHeading(modelPatches, "Anima Safe PAG");
  const customStages = subsectionByHeading(safePag, "Custom Safe PAG stages");
  assert.equal(controlIn(safePag, "Safe PAG stages").value, "custom");
  controlIn(customStages, "First pass").checked = false;
  controlIn(customStages, "Highres").checked = true;
  controlIn(customStages, "Detailer").checked = false;
  controlIn(customStages, "Upscale (USDU)").checked = true;
  action(dialog, "button.apply").emit("click");
  assert.deepEqual(custom.node.settings.model_patches.safe_pag.stage_scope, {
    first_pass: false,
    highres: true,
    detailer: false,
    upscale: true,
  });
}

{
  const custom = createFixture({ settings: configuredSettings() });
  custom.openAdvancedSettings(custom.node);
  await flushPromises();
  const dialog = custom.dialogs[0];
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const dave = subsectionByHeading(modelPatches, "DAVE (Anima)");
  const customStages = subsectionByHeading(dave, "Custom DAVE stages");
  assert.equal(controlIn(dave, "DAVE stages").value, "custom");
  controlIn(customStages, "First pass").checked = false;
  controlIn(customStages, "Highres").checked = true;
  controlIn(customStages, "Detailer").checked = true;
  controlIn(customStages, "Upscale (USDU)").checked = false;
  action(dialog, "button.apply").emit("click");
  assert.deepEqual(custom.node.settings.model_patches.dave.stage_scope, {
    first_pass: false,
    highres: true,
    detailer: true,
    upscale: false,
  });
}

{
  const custom = createFixture({ settings: configuredSettings() });
  custom.openAdvancedSettings(custom.node);
  await flushPromises();
  const dialog = custom.dialogs[0];
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const kj = subsectionByHeading(modelPatches, "Optimization");
  const sage = subsectionByHeading(kj, "SageAttention (KJNodes)");
  const customStages = subsectionByHeading(sage, "Custom SageAttention stages");
  assert.equal(controlIn(sage, "SageAttention stages").value, "custom");
  controlIn(customStages, "First pass").checked = false;
  controlIn(customStages, "Highres").checked = true;
  controlIn(customStages, "Detailer").checked = false;
  controlIn(customStages, "Upscale (USDU)").checked = true;
  action(dialog, "button.apply").emit("click");
  assert.deepEqual(custom.node.settings.model_patches.kj.sage_stage_scope, {
    first_pass: false,
    highres: true,
    detailer: false,
    upscale: true,
  });
}

for (const dependencyCase of [
  { key: "dave", backend: "DAVE (Anima)" },
  { key: "safePag", backend: "Anima Safe PAG" },
  { key: "kjFp16", backend: "KJNodes FP16 accum" },
  { key: "kjSage", backend: "SageAttention" },
  { key: "kjTorchCompile", backend: "Torch Compile" },
]) {
  const fixture = createFixture({
    settings: configuredSettings(),
    available: {
      dave: true,
      safePag: true,
      kjFp16: true,
      kjSage: true,
      kjTorchCompile: true,
    },
    deferLoads: true,
  });
  fixture.openAdvancedSettings(fixture.node);
  const dialog = fixture.dialogs[0];
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const dave = subsectionByHeading(modelPatches, "DAVE (Anima)");
  const daveCustomStages = subsectionByHeading(dave, "Custom DAVE stages");
  const safePag = subsectionByHeading(modelPatches, "Anima Safe PAG");
  const safePagCustomStages = subsectionByHeading(safePag, "Custom Safe PAG stages");
  const kj = subsectionByHeading(modelPatches, "Optimization");
  const sage = subsectionByHeading(kj, "SageAttention (KJNodes)");
  const sageCustomStages = subsectionByHeading(sage, "Custom SageAttention stages");
  const torch = subsectionByHeading(kj, "Block Compile");
  const torchDetails = subsectionByHeading(torch, "Torch Compile Parameters");
  const warning = find(
    modelPatches,
    (element) => element.classList.contains("easyuse-anima-aio-warning")
      && element.getAttribute?.("aria-live") !== "polite",
  );
  assert.ok(warning);
  const controlGroups = {
    dave: [
      [dave, "Use DAVE"],
      [dave, "Mask"],
      [dave, "DAVE strength"],
      [dave, "DAVE tau"],
      [dave, "DAVE stages"],
      [daveCustomStages, "First pass"],
      [daveCustomStages, "Highres"],
      [daveCustomStages, "Detailer"],
      [daveCustomStages, "Upscale (USDU)"],
    ],
    safePag: [
      [safePag, "Use Safe PAG"],
      [safePag, "Safe PAG stages"],
      [safePagCustomStages, "First pass"],
      [safePagCustomStages, "Highres"],
      [safePagCustomStages, "Detailer"],
      [safePagCustomStages, "Upscale (USDU)"],
      [safePag, "Safe PAG scale"],
      [safePag, "Safe PAG blocks"],
      [safePag, "PAG perturbation"],
      [safePag, "PAG heads"],
      [safePag, "PAG start percent"],
      [safePag, "PAG end percent"],
      [safePag, "PAG rescale"],
      [safePag, "PAG rescale mode"],
    ],
    kjFp16: [
      [kj, "KJNodes FP16 accum"],
    ],
    kjSage: [
      [sage, "Mode"],
      [sage, "Allow compile"],
      [sage, "SageAttention stages"],
      [sageCustomStages, "First pass"],
      [sageCustomStages, "Highres"],
      [sageCustomStages, "Detailer"],
      [sageCustomStages, "Upscale (USDU)"],
    ],
    kjTorchCompile: [
      [torch, "Use Torch compile"],
      [torchDetails, "Backend"],
      [torchDetails, "Fullgraph"],
      [torchDetails, "Mode"],
      [torchDetails, "Dynamic"],
      [torchDetails, "Transformer blocks only"],
      [torchDetails, "Dynamo cache limit"],
      [torchDetails, "Debug keys"],
      [torchDetails, "Disable dynamic VRAM"],
    ],
  };
  assert.equal(fixture.loadCalls.length, 1);
  assert.equal(warning.hidden, true);

  fixture.availabilityState[dependencyCase.key] = false;
  fixture.resolveLoads();
  await flushPromises();

  for (const [groupKey, controls] of Object.entries(controlGroups)) {
    const [primary, ...details] = controls;
    assertDisabled([primary], false);
    assertDisabled(details, groupKey === dependencyCase.key);
  }
  assert.equal(warning.hidden, false);
  assert.equal(
    warning.textContent,
    `format:warning.optionalDependencyMissing:${JSON.stringify({
      backend: dependencyCase.backend,
      pack: `pack:${dependencyCase.key}`,
    })}`,
    `Only ${dependencyCase.key} must contribute its warning`,
  );
  assert.deepEqual(fixture.notifications, [], "Async dependency refresh must stay silent");
  const primaryControls = {
    dave: controlIn(dave, "Use DAVE"),
    safePag: controlIn(safePag, "Use Safe PAG"),
    kjFp16: controlIn(kj, "KJNodes FP16 accum"),
    kjSage: controlIn(sage, "Mode"),
    kjTorchCompile: controlIn(torch, "Use Torch compile"),
  };
  const primary = primaryControls[dependencyCase.key];
  if (dependencyCase.key === "kjSage") {
    primary.value = "auto";
  } else {
    primary.checked = true;
  }
  primary.emit("change");
  assert.deepEqual(fixture.notifications, [{
    backend: dependencyCase.backend,
    keys: [dependencyCase.key],
  }]);
}

{
  const fixture = createFixture({
    settings: configuredSettings(),
    available: {
      dave: true,
      safePag: true,
      kjFp16: true,
      kjSage: true,
      kjTorchCompile: true,
    },
    deferLoads: true,
  });
  assert.equal(fixture.dependencyCallCount(), 0, "Deferred fixture factory must be side-effect free");
  fixture.openAdvancedSettings(fixture.node);
  const dialog = fixture.dialogs[0];
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const dave = subsectionByHeading(modelPatches, "DAVE (Anima)");
  const daveCustomStages = subsectionByHeading(dave, "Custom DAVE stages");
  const safePag = subsectionByHeading(modelPatches, "Anima Safe PAG");
  const safePagCustomStages = subsectionByHeading(safePag, "Custom Safe PAG stages");
  const kj = subsectionByHeading(modelPatches, "Optimization");
  const sage = subsectionByHeading(kj, "SageAttention (KJNodes)");
  const torch = subsectionByHeading(kj, "Block Compile");
  const torchDetails = subsectionByHeading(torch, "Torch Compile Parameters");
  const warning = find(
    modelPatches,
    (element) => element.classList.contains("easyuse-anima-aio-warning")
      && element.getAttribute?.("aria-live") !== "polite",
  );
  assert.ok(warning);
  assert.equal(fixture.loadCalls.length, 1);
  assert.equal(warning.hidden, true);
  assertDisabled([
    [dave, "Use DAVE"],
    [safePag, "Use Safe PAG"],
    [kj, "KJNodes FP16 accum"],
    [sage, "Mode"],
    [torch, "Use Torch compile"],
  ], false);

  for (const key of ["dave", "safePag", "kjFp16", "kjSage", "kjTorchCompile"]) {
    fixture.availabilityState[key] = false;
  }
  fixture.resolveLoads();
  await flushPromises();

  assertDisabled([
    [dave, "Use DAVE"],
    [safePag, "Use Safe PAG"],
    [kj, "KJNodes FP16 accum"],
    [sage, "Mode"],
    [torch, "Use Torch compile"],
  ], false);
  assertDisabled([
    [dave, "Mask"],
    [dave, "DAVE strength"],
    [dave, "DAVE tau"],
    [dave, "DAVE stages"],
    [daveCustomStages, "First pass"],
    [daveCustomStages, "Highres"],
    [daveCustomStages, "Detailer"],
    [daveCustomStages, "Upscale (USDU)"],
    [safePag, "Safe PAG scale"],
    [safePag, "Safe PAG stages"],
    [safePagCustomStages, "First pass"],
    [safePagCustomStages, "Highres"],
    [safePagCustomStages, "Detailer"],
    [safePagCustomStages, "Upscale (USDU)"],
    [safePag, "Safe PAG blocks"],
    [safePag, "PAG perturbation"],
    [safePag, "PAG heads"],
    [safePag, "PAG start percent"],
    [safePag, "PAG end percent"],
    [safePag, "PAG rescale"],
    [safePag, "PAG rescale mode"],
    [sage, "Allow compile"],
    [torchDetails, "Backend"],
    [torchDetails, "Fullgraph"],
    [torchDetails, "Mode"],
    [torchDetails, "Dynamic"],
    [torchDetails, "Transformer blocks only"],
    [torchDetails, "Dynamo cache limit"],
    [torchDetails, "Debug keys"],
    [torchDetails, "Disable dynamic VRAM"],
  ], true);
  assertChecked([
    [dave, "Use DAVE", true],
    [safePag, "Use Safe PAG", false],
    [kj, "KJNodes FP16 accum", false],
    [sage, "Allow compile", false],
    [torch, "Use Torch compile", true],
  ]);
  assert.equal(controlIn(sage, "Mode").value, "disabled");
  assert.equal(rowByLabel(sage, "Allow compile").style.display, "none");
  assert.equal(torchDetails.style.display, "");
  assert.equal(warning.hidden, false);
  assert.equal(
    warning.textContent,
    [
      'format:warning.optionalDependencyMissing:{"backend":"DAVE (Anima)","pack":"pack:dave"}',
      'format:warning.optionalDependencyMissing:{"backend":"Anima Safe PAG","pack":"pack:safePag"}',
      'format:warning.optionalDependencyMissing:{"backend":"KJNodes FP16 accum","pack":"pack:kjFp16"}',
      'format:warning.optionalDependencyMissing:{"backend":"SageAttention","pack":"pack:kjSage"}',
      'format:warning.optionalDependencyMissing:{"backend":"Torch Compile","pack":"pack:kjTorchCompile"}',
    ].join(" "),
    "Missing dependency warning order and pack mapping must remain stable",
  );

  controlIn(dave, "Use DAVE").checked = true;
  controlIn(safePag, "Use Safe PAG").checked = true;
  controlIn(kj, "KJNodes FP16 accum").checked = true;
  controlIn(sage, "Mode").value = "auto";
  controlIn(sage, "Allow compile").checked = true;
  controlIn(torch, "Use Torch compile").checked = true;
  action(dialog, "button.apply").emit("click");

  assert.deepEqual(dialog.trace, ["merge", "write", "render", "remove"]);
  assert.equal(fixture.writes.length, 1);
  assert.equal(fixture.renders.length, 1);
  assert.equal(fixture.node.settings.model_patches.dave.enabled, true, "Missing DAVE does not discard saved enabled state");
  assert.equal(fixture.node.settings.model_patches.safe_pag.enabled, false);
  assert.equal(fixture.node.settings.model_patches.kj.fp16_accumulation, false);
  assert.equal(fixture.node.settings.model_patches.kj.sage_attention, "disabled");
  assert.equal(fixture.node.settings.model_patches.kj.sage_allow_compile, false);
  assert.equal(fixture.node.settings.model_patches.kj.torch_compile.enabled, true, "Unavailable providers retain explicit saved state");
  assert.deepEqual(JSON.parse(fixture.node.widgets[0].value), fixture.node.settings);
}

function supportedRecommendation() {
  return {
    supported: true,
    profile: "stable_variable_shapes",
    policyVersion: "recommendation-v1",
    values: {
      enabled: true,
      backend: "inductor",
      fullgraph: false,
      mode: "default",
      dynamic: "auto",
      compile_transformer_blocks_only: true,
      dynamo_cache_size_limit: 64,
      debug_compile_keys: false,
      disable_dynamic_vram: false,
    },
    reasonCodes: ["highres_changes_shape"],
    warnings: ["first_compile_may_be_slow"],
    environment: { accelerator: "cuda", totalVramMb: 16302 },
  };
}

function torchRecommendationControls(dialog) {
  const modelPatches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const kj = subsectionByHeading(modelPatches, "Optimization");
  const torch = subsectionByHeading(kj, "Block Compile");
  const details = subsectionByHeading(torch, "Torch Compile Parameters");
  const button = findByText(torch, "text:button.torchCompileRecommend");
  const status = find(torch, (element) => element.getAttribute?.("data-torch-compile-recommendation") === "true");
  assert.ok(button, "missing Torch Compile recommendation button");
  assert.ok(status, "missing Torch Compile recommendation status");
  return { torch, details, button, status };
}

{
  const fixture = createFixture({
    settings: configuredSettings(),
    deferRecommendations: true,
  });
  const originalSettings = clone(fixture.node.settings);
  const originalWidget = fixture.node.widgets[0].value;
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const controls = torchRecommendationControls(dialog);

  controls.button.emit("click");
  assert.equal(controls.button.disabled, true);
  assert.equal(controls.status.getAttribute("data-state"), "loading");
  assert.equal(controls.status.textContent, "text:status.torchCompileLoading");
  controls.button.emit("click");
  await flushPromises();
  assert.equal(fixture.recommendationCalls.length, 1, "A pending click must not duplicate requests");
  assert.deepEqual(fixture.recommendationCalls[0], {
    settings: originalSettings,
    context: {},
  });
  assert.equal(fixture.writes.length, 0, "Recommendation loading must not write node settings");

  fixture.resolveNextRecommendation(supportedRecommendation());
  await flushPromises();
  assert.equal(controls.button.disabled, false);
  assert.equal(controls.status.getAttribute("data-state"), "supported");
  assert.ok(controls.status.textContent.includes("text:status.torchCompileDraftApplied"));
  assert.ok(controls.status.textContent.includes(
    'format:status.torchCompileProfile:{"profile":"stable_variable_shapes"}',
  ));
  assert.ok(controls.status.textContent.includes(
    'format:status.torchCompileEnvironment:{"accelerator":"cuda","vram":"16302 MiB"}',
  ));
  assert.ok(controls.status.textContent.includes(
    'format:status.torchCompileReason:{"code":"highres_changes_shape"}',
  ));
  assert.ok(controls.status.textContent.includes(
    'format:status.torchCompileWarning:{"code":"first_compile_may_be_slow"}',
  ));
  assertValues([
    [controls.details, "Backend", "inductor"],
    [controls.details, "Mode", "default"],
    [controls.details, "Dynamic", "auto"],
    [controls.details, "Dynamo cache limit", 64],
  ]);
  assertChecked([
    [controls.torch, "Use Torch compile", true],
    [controls.details, "Fullgraph", false],
    [controls.details, "Transformer blocks only", true],
    [controls.details, "Debug keys", false],
    [controls.details, "Disable dynamic VRAM", false],
  ]);
  assert.deepEqual(fixture.node.settings, originalSettings, "Recommendation is draft-only");
  assert.equal(fixture.node.widgets[0].value, originalWidget);
  assert.equal(fixture.writes.length, 0);
  assert.equal(fixture.renders.length, 0);

  action(dialog, "button.cancel").emit("click");
  assert.deepEqual(dialog.trace, ["remove"]);
  assert.deepEqual(fixture.node.settings, originalSettings, "Cancel must discard recommendation draft");
  assert.equal(fixture.node.widgets[0].value, originalWidget);
}

{
  const fixture = createFixture({
    settings: configuredSettings(),
    recommendationResults: [supportedRecommendation()],
  });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const controls = torchRecommendationControls(dialog);
  controls.button.emit("click");
  await flushPromises();
  assert.equal(fixture.writes.length, 0);
  action(dialog, "button.apply").emit("click");
  assert.deepEqual(dialog.trace, ["merge", "write", "render", "remove"]);
  assert.deepEqual(
    {
      enabled: fixture.node.settings.model_patches.kj.torch_compile.enabled,
      backend: fixture.node.settings.model_patches.kj.torch_compile.backend,
      fullgraph: fixture.node.settings.model_patches.kj.torch_compile.fullgraph,
      mode: fixture.node.settings.model_patches.kj.torch_compile.mode,
      dynamic: fixture.node.settings.model_patches.kj.torch_compile.dynamic,
      compile_transformer_blocks_only: (
        fixture.node.settings.model_patches.kj.torch_compile.compile_transformer_blocks_only
      ),
      dynamo_cache_size_limit: (
        fixture.node.settings.model_patches.kj.torch_compile.dynamo_cache_size_limit
      ),
      debug_compile_keys: fixture.node.settings.model_patches.kj.torch_compile.debug_compile_keys,
      disable_dynamic_vram: fixture.node.settings.model_patches.kj.torch_compile.disable_dynamic_vram,
    },
    supportedRecommendation().values,
    "Only final Apply may persist a recommendation",
  );
  assert.equal(
    fixture.node.settings.model_patches.kj.torch_compile.future_torch_key,
    "keep-torch",
    "Unknown Torch Compile settings must survive final Apply",
  );
}

{
  const unsupported = {
    supported: false,
    profile: "unsupported_environment",
    policyVersion: "recommendation-v1",
    values: null,
    reasonCodes: ["unsupported_accelerator"],
    warnings: [],
    environment: { accelerator: "cpu", totalVramMb: null },
  };
  const fixture = createFixture({
    settings: configuredSettings(),
    recommendationResults: [unsupported],
  });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const controls = torchRecommendationControls(dialog);
  const before = {
    backend: controlIn(controls.details, "Backend").value,
    dynamic: controlIn(controls.details, "Dynamic").value,
    enabled: controlIn(controls.torch, "Use Torch compile").checked,
  };
  controls.button.emit("click");
  await flushPromises();
  assert.equal(controls.status.getAttribute("data-state"), "unsupported");
  assert.ok(controls.status.textContent.includes("text:status.torchCompileUnsupported"));
  const recommendationMessage = controls.status.textContent;
  controlIn(controls.torch, "Use Torch compile").emit("change");
  assert.equal(controls.status.textContent, recommendationMessage, "dependency refresh retains an actual unsupported recommendation");
  assert.equal(controls.status.getAttribute("data-state"), "unsupported");
  assert.deepEqual({
    backend: controlIn(controls.details, "Backend").value,
    dynamic: controlIn(controls.details, "Dynamic").value,
    enabled: controlIn(controls.torch, "Use Torch compile").checked,
  }, before, "Unsupported responses must not mutate controls");
  assert.equal(fixture.writes.length, 0);
}

{
  const fixture = createFixture({
    settings: configuredSettings(),
    recommendationResults: [new Error("policy unavailable")],
  });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const controls = torchRecommendationControls(dialog);
  const before = controlIn(controls.details, "Backend").value;
  controls.button.emit("click");
  await flushPromises();
  assert.equal(controls.status.getAttribute("data-state"), "error");
  assert.equal(
    controls.status.textContent,
    'format:status.torchCompileRequestFailed:{"message":"policy unavailable"}',
  );
  assert.equal(controlIn(controls.details, "Backend").value, before);
  assert.equal(fixture.writes.length, 0);
}

{
  const fixture = createFixture({
    settings: configuredSettings(),
    deferRecommendations: true,
  });
  const originalSettings = clone(fixture.node.settings);
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const controls = torchRecommendationControls(dialog);
  const before = controlIn(controls.details, "Backend").value;
  controls.button.emit("click");
  await flushPromises();
  action(dialog, "button.cancel").emit("click");
  fixture.resolveNextRecommendation(supportedRecommendation());
  await flushPromises();
  assert.equal(controlIn(controls.details, "Backend").value, before);
  assert.deepEqual(fixture.node.settings, originalSettings);
  assert.equal(fixture.writes.length, 0, "A late result after Cancel must be ignored");
}



for (const family of ["moss_image", "krea2"]) {
  const fixture = createFixture({ settings: settingsModule.aioGenerationDefaultsForFamily(family), deferLoads: true });
  fixture.openAdvancedSettings(fixture.node);
  fixture.resolveLoads();
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const patches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  const shift = controlIn(patches, family === "krea2" ? "FLUX shift (mu)" : "AuraFlow shift");
  const conditioning = sectionByHeading(dialog.body, "Conditioning");
  for (const label of ["MossYume L32", "MOSS Prompt Weight", "MOSS Weight Strength"]) {
    assert.equal(!!rowByLabel(conditioning, label), family === "moss_image");
  }
  assert.equal(shift.disabled, false);
  for (const label of [`DAVE (${family === "moss_image" ? "MOSS" : "Krea2"})`, "Anima Safe PAG"]) {
    const section = subsectionByHeading(dialog.body, label);
    assert.ok(section.querySelectorAll("input, select, button").every((control) => control.disabled));
  }
  const artist = sectionByHeading(dialog.body, "Artist Mix");
  assert.ok(artist.querySelectorAll("input, select, button").some((control) => !control.disabled));
  assert.equal(controlIn(subsectionByHeading(dialog.body, "SageAttention (KJNodes)"), "Mode").disabled, false);
  if (family === "krea2") {
    assert.ok(sectionByHeading(dialog.body, "Conditioning").querySelectorAll("input, select, button").every((control) => control.disabled));
  }
  shift.value = "6";
  action(dialog, "button.apply").emit("click");
  assert.equal(fixture.node.settings.model_patches.aura_flow.shift, 6);
  assert.equal(fixture.node.settings.artist_mix.mode, "off");
  assert.equal(fixture.node.settings.negpip.mode, "off");
}
{
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  settings.moss_encoding.extra = "preserved";
  const fixture = createFixture({ settings, deferLoads: true });
  const open = () => {
    fixture.openAdvancedSettings(fixture.node);
    const dialog = fixture.dialogs.at(-1);
    const section = sectionByHeading(dialog.body, "Conditioning");
    return {
      layer: controlIn(section, "MossYume L32"),
      weight: controlIn(section, "MOSS Prompt Weight"),
      strength: controlIn(section, "MOSS Weight Strength"),
      negpip: controlIn(section, "NegPip"),
      artist: controlIn(sectionByHeading(dialog.body, "Artist Mix"), "Mode"),
      apply: action(dialog, "button.apply"),
      cancel: action(dialog, "button.cancel"),
    };
  };
  let c = open();
  assert.equal(c.layer.value, "off");
  assert.equal(c.strength.disabled, true);
  c.layer.value = "l32";
  c.cancel.emit("click");
  c = open();
  assert.equal(c.layer.value, "off");
  c.layer.value = "l32_1_23";
  c.weight.checked = true;
  c.weight.emit("change");
  assert.equal(c.strength.disabled, false);
  c.strength.value = "0";
  for (const [control, mode] of [[c.negpip, "on"], [c.artist, "average"]]) {
    control.value = mode;
    control.emit("change");
    assert.equal(c.apply.disabled, true);
    control.value = "off";
    control.emit("change");
    assert.equal(c.apply.disabled, false);
  }
  c.apply.emit("click");
  assert.deepEqual(fixture.node.settings.moss_encoding,
    { layer: "l32_1_23", prompt_weight: true, strength: 0, extra: "preserved" });
  assert.equal(open().strength.value, "0");
}
for (const ppmNegPip of [true, false]) {
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  const fixture = createFixture({ settings, available: { ppmNegPip }, deferLoads: true });
  fixture.openAdvancedSettings(fixture.node);
  const dialog = fixture.dialogs[0];
  const section = sectionByHeading(dialog.body, "Conditioning");
  const layer = controlIn(section, "MossYume L32");
  const neg = controlIn(section, "NegPip");
  const weight = controlIn(section, "MOSS Prompt Weight");
  const strength = controlIn(section, "MOSS Weight Strength");
  const mode = find(dialog.body, e => e.getAttribute?.("data-moss-setting") === "prompt.mode");
  const artist = controlIn(sectionByHeading(dialog.body, "Artist Mix"), "Mode");
  const option = (c, value) => c.options.find(o => o.value === value);
  const change = (c, value) => {
    assert.equal(c.disabled, false, "A lock must leave a path to resolve the conflict");
    if (typeof value === "boolean") c.checked = value;
    else c.value = value;
    c.emit("change");
  };
  change(layer, "l32");
  assert.equal(neg.disabled, !ppmNegPip);
  fixture.resolveLoads();
  await flushPromises();
  assert.equal(neg.disabled, !ppmNegPip, "L32 preserves the native provider's token weights");
  change(weight, true);
  change(layer, "off");
  assert.equal(neg.disabled, true, "Weight still blocks NegPip");
  assert.equal(option(artist, "average").disabled, true);
  assert.equal(option(artist, "prompt").disabled, false);
  for (const value of ["exact", "composite_exact", "late_exact", "prompt_data"]) {
    assert.equal(option(artist, value).disabled, false);
    change(artist, value);
    assert.ok(!weight.disabled && !action(dialog, "button.apply").disabled);
  }
  change(artist, "off");
  change(weight, false);
  assert.equal(option(artist, "average").disabled, false);
  assert.equal(strength.disabled, true);
  assert.equal(neg.disabled, !ppmNegPip, "Release the last blocker while respecting dependencies");
  if (ppmNegPip) {
    change(neg, "on");
    assert.ok(!layer.disabled && weight.disabled && !option(mode, "layout").disabled);
    change(layer, "l32_1_23");
    change(mode, "layout");
    assert.ok(!neg.disabled && !action(dialog, "button.apply").disabled);
    change(mode, "original");
    change(neg, "off");
    assert.ok(!layer.disabled && !weight.disabled && !option(mode, "layout").disabled);
  }
  change(artist, "average");
  assert.ok(weight.disabled && mode.disabled);
  change(artist, "prompt");
  assert.ok(!weight.disabled && !mode.disabled);
  change(artist, "off");
  change(mode, "layout");
  assert.ok(!artist.disabled && option(artist, "average").disabled && !option(artist, "prompt").disabled);
  assert.equal(neg.disabled, !ppmNegPip);
  change(mode, "original");
  assert.equal(artist.disabled, false);
  assert.equal(neg.disabled, !ppmNegPip);
}
{
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  settings.negpip.mode = "turbo";
  const fixture = createFixture({ settings });
  const boxes = { name: "regions", value: '[{"id":"m1","type":"character"}]' };
  const fields = { name: "advanced_fields", value: '[{"targets":["m1"],"text":"Blue"},{"pane":"negative","targets":["scene"],"text":"fog"}]' };
  const studio = { type: "EasyUseMossPromptStudioAdvanced", widgets: [boxes, fields] };
  const input = { inputs: [{ name: "EASYUSE_ANIMA_PROMPT_DATA" }], getInputNode: () => studio };
  fixture.node.inputs = [{ name: "easy_use_anima_input" }];
  fixture.node.getInputNode = () => input;
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const neg = controlIn(sectionByHeading(dialog.body, "Conditioning"), "NegPip");
  const turbo = neg.options.find(o => o.value === "turbo");
  const apply = action(dialog, "button.apply");
  assert.ok(turbo.disabled && !neg.disabled && apply.disabled);
  fields.value = '[{"targets":["m1"],"text":"Blue"},{"pane":"negative","targets":["scene"],"text":"fog","enabled":false}]';
  neg.emit("change");
  assert.ok(!turbo.disabled && !apply.disabled, "No negative suffix to append");
  fields.value = '[{"targets":["m1"],"text":"Blue"},{"pane":"negative","targets":["scene"],"text":"fog"}]';
  neg.value = "on";
  neg.emit("change");
  assert.equal(apply.disabled, false);
  fields.value = '[{"targets":["scene"],"text":"Blue"}]';
  neg.emit("change");
  assert.equal(turbo.disabled, false, "An empty box does not produce a layout");
  const layout = JSON.stringify({ summary: { caption: "snow" }, items: [] });
  boxes.value = "[]";
  fields.value = JSON.stringify([{ pane: "positive", targets: ["scene"], text: layout },
    { pane: "negative", targets: ["scene"], text: "fog" }]);
  neg.emit("change");
  assert.equal(turbo.disabled, true, "A pasted layout also needs to stay valid JSON");
  studio.type = "EasyUseMossPromptStudio";
  studio.widgets = [boxes, { name: "prompt", value: layout }, { name: "negative_prompt", value: "fog" }];
  neg.emit("change");
  assert.equal(turbo.disabled, true);
  studio.widgets[2].value = "# note only";
  neg.emit("change");
  assert.equal(turbo.disabled, false);
  studio.widgets[2].value = "fog";
  studio.inputs = [{ name: "negative_prompt", link: 3 }];
  neg.emit("change");
  assert.equal(turbo.disabled, false, "A linked negative overrides stale widget text");
}
console.log("AiO Advanced settings dialog smoke passed.");

function advertiseOptimizations(family, compileProviders, extraFeatures = {}) {
  const feature = { supported: true, status: "available", stages: ["sampler", "highres", "detailer", "upscale"] };
  modelProfilesModule.aioUpdateModelCapabilities({
    [`modelProfile_${family}`]: { input: { required: { generation_settings: ["STRING", {
      aio_capabilities: {
        contract_version: 1, model_family: family,
        features: { torch_compile: feature, ...(family === "moss_image" ? { dave: feature } : {}), ...extraFeatures },
        optimization_providers: { torch_compile: compileProviders },
      },
    }] } } },
  });
}
const compileProviders = [
  { id: "kj", node_id: "TorchCompileModelAdvanced", models: ["anima", "moss_image", "krea2"], status: "available" },
  { id: "anima_block_compile", node_id: "AnimaBlockCompile", models: ["anima"], status: "available" },
];

{
  modelProfilesModule.aioUpdateModelCapabilities({});
  const fixture = createFixture({ settings: settingsModule.aioGenerationDefaultsForFamily("moss_image"), deferLoads: true });
  fixture.openAdvancedSettings(fixture.node);
  const dialog = fixture.dialogs[0];
  const { torch, button, details, status } = torchRecommendationControls(dialog);
  const dave = subsectionByHeading(dialog.body, "DAVE (MOSS)");
  assert.equal(controlIn(torch, "Compile provider").disabled, true);
  assert.equal(button.disabled, true);
  assert.ok(controlIn(torch, "Compile provider").title.includes("text.modelTorchCompileUnsupported"));
  assert.ok(controlIn(dave, "Mask").title.includes("lock.model"));
  assert.equal(status.getAttribute("data-state"), "unsupported");
  advertiseOptimizations("moss_image", compileProviders);
  fixture.resolveLoads();
  await flushPromises();
  assert.equal(controlIn(torch, "Compile provider").disabled, false, "async capabilities unlock the provider control");
  assert.equal(controlIn(torch, "Use Torch compile").disabled, false);
  assert.equal(button.disabled, false, "async capabilities unlock recommendations");
  assert.equal(controlIn(torch, "Compile provider").title, "tooltip:tip.torchCompileProvider");
  assert.equal(controlIn(details, "Backend").title, "tooltip:tip.torchCompileBackend");
  assert.equal(controlIn(dave, "Mask").title, "tooltip:tip.daveMask");
  assert.equal(controlIn(dave, "DAVE tau").title, "tooltip:tip.daveTau");
  assert.equal(button.title, "");
  assert.equal(status.textContent, "", "initial capability warning is removed after support loads");
  assert.equal(status.getAttribute("data-state"), "");
  assert.equal(status.hidden, true);
  action(dialog, "button.cancel").emit("click");
}

{
  const unavailable = { supported: false, status: "missing_dependency", stages: [] };
  advertiseOptimizations("anima", compileProviders, { sage_attention: unavailable, fp16_accumulation: unavailable });
  const settings = configuredSettings();
  settings.model_patches.kj.torch_compile.provider = "anima_block_compile";
  const fixture = createFixture({ settings, available: { kjTorchCompile: false, animaBlockCompile: true } });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const { torch, details, button } = torchRecommendationControls(dialog);
  assert.equal(controlIn(torch, "Compile provider").value, "anima_block_compile");
  assert.equal(controlIn(subsectionByHeading(dialog.body, "Optimization"), "KJNodes FP16 accum").disabled, true);
  assert.equal(controlIn(subsectionByHeading(dialog.body, "SageAttention (KJNodes)"), "Mode").disabled, true);
  assert.equal(controlIn(torch, "Use Torch compile").disabled, false);
  assert.equal(find(torch, (element) => element.getAttribute?.("data-compile-runtime-note") === "true"), null);
  assert.equal(details.style.display, "none", "KJ-only knobs do not describe Anima Block Compile");
  assert.equal(button.parentElement.style.display, "none");
  button.emit("click");
  await flushPromises();
  assert.equal(fixture.recommendationCalls.length, 0);
  action(dialog, "button.apply").emit("click");
  assert.equal(fixture.node.settings.model_patches.kj.torch_compile.provider, "anima_block_compile");
  assert.equal(fixture.node.settings.model_patches.kj.torch_compile.enabled, true);
  for (const [key, value] of Object.entries(settings.model_patches.kj.torch_compile)) {
    assert.deepEqual(fixture.node.settings.model_patches.kj.torch_compile[key], value, `preserve inactive KJ option ${key}`);
  }
}

{
  advertiseOptimizations("anima", compileProviders);
  const fixture = createFixture({ settings: configuredSettings(), deferRecommendations: true });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const { torch, details, button } = torchRecommendationControls(dialog);
  const backend = controlIn(details, "Backend").value;
  const provider = controlIn(torch, "Compile provider");
  button.emit("click");
  await flushPromises();
  provider.value = "anima_block_compile";
  provider.emit("change");
  provider.value = "kj";
  provider.emit("change");
  fixture.resolveNextRecommendation(supportedRecommendation());
  await flushPromises();
  assert.equal(controlIn(details, "Backend").value, backend, "a provider switch invalidates a pending recommendation even after switching back");
  action(dialog, "button.cancel").emit("click");
}

{
  advertiseOptimizations("moss_image", compileProviders);
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  const fixture = createFixture({ settings });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const dave = subsectionByHeading(dialog.body, "DAVE (MOSS)");
  const torch = subsectionByHeading(dialog.body, "Block Compile");
  assert.equal(controlIn(torch, "Use Torch compile").getAttribute("data-eua-advice"), null);
  assert.equal(controlIn(dave, "Use DAVE").disabled, false);
  assert.equal(controlIn(dave, "Mask").value, "auto");
  assert.equal(controlIn(dave, "DAVE tau").value, "0.06");
  assert.equal(controlIn(torch, "Use Torch compile").disabled, false);
  controlIn(dave, "Use DAVE").checked = true;
  controlIn(torch, "Use Torch compile").checked = true;
  action(dialog, "button.apply").emit("click");
  assert.equal(fixture.node.settings.model_patches.dave.enabled, true);
  assert.equal(fixture.node.settings.model_patches.kj.torch_compile.provider, "kj");
  assert.equal(fixture.node.settings.model_patches.kj.torch_compile.enabled, true);
  assert.equal(fixture.node.settings.model_patches.kj.sage_attention, settings.model_patches.kj.sage_attention,
    "runtime guidance never forces an attention implementation");
  assert.deepEqual(JSON.parse(fixture.node.widgets[0].value), fixture.node.settings);
}

for (const provider of ["anima_block_compile", "future_compiler"]) {
  advertiseOptimizations("moss_image", compileProviders);
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  settings.model_patches.kj.torch_compile.provider = provider;
  settings.model_patches.kj.torch_compile.enabled = true;
  const fixture = createFixture({ settings });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const torch = subsectionByHeading(dialog.body, "Block Compile");
  assert.equal(controlIn(torch, "Compile provider").value, provider);
  assert.equal(controlIn(torch, "Use Torch compile").disabled, true);
  action(dialog, "button.apply").emit("click");
  assert.deepEqual(fixture.node.settings.model_patches.kj.torch_compile, settings.model_patches.kj.torch_compile,
    "unsupported saved provider is never silently changed to KJ");
}
modelProfilesModule.aioUpdateModelCapabilities({});
console.log("AiO optimization provider dialog smoke passed.");

{
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  settings.model_settings.other_model = { future_feature: { enabled: true } };
  settings.model_settings.moss_image.future_feature = { value: "retain" };
  settings.model_settings.moss_image.slg.future_option = 17;
  settings.model_settings.moss_image.slg.stage_scope.future_stage = true;
  settings.model_settings.moss_image.prompt.future_option = "retain";
  settings.model_settings.moss_image.prompt.seed = "18446744073709551615";
  const fixture = createFixture({ settings });
  const before = clone(fixture.node.settings);
  fixture.openAdvancedSettings(fixture.node);
  const dialog = fixture.dialogs[0];
  const section = findByText(dialog.body, "text:moss.section").parentElement;
  const mossControl = (path) => find(section, (element) => element.getAttribute?.("data-moss-setting") === path);
  assert.equal(mossControl("slg.mode").value, "off");
  assert.equal(mossControl("prompt.mode").value, "original");
  assert.equal(mossControl("slg.layers").parentElement.parentElement.hidden, true);
  assert.equal(mossControl("prompt.layout_json").parentElement.parentElement.hidden, true);
  assert.deepEqual(fixture.node.settings, before, "opening MOSS settings never enables or persists a feature");
  mossControl("slg.mode").value = "standard";
  mossControl("slg.mode").emit("change");
  mossControl("slg.layers").value = "21,22";
  mossControl("slg.start_percent").value = "0.01";
  mossControl("slg.stage_scope.highres").checked = false;
  assert.equal(mossControl("slg.layers").parentElement.parentElement.hidden, false);
  const layoutJson = '{\n  "summary":{"caption":"A poster"},"items":[]\n}';
  mossControl("prompt.mode").value = "layout";
  mossControl("prompt.mode").emit("change");
  mossControl("prompt.layout_json").value = layoutJson;
  assert.equal(mossControl("prompt.layout_json").parentElement.parentElement.hidden, false);
  action(dialog, "button.apply").emit("click");
  const saved = fixture.node.settings.model_settings;
  assert.equal(saved.moss_image.slg.mode, "standard");
  assert.equal(saved.moss_image.slg.layers, "21,22");
  assert.equal(saved.moss_image.slg.start_percent, 0.01);
  assert.equal(saved.moss_image.slg.stage_scope.highres, false);
  assert.equal(saved.moss_image.slg.stage_scope.future_stage, true);
  assert.equal(saved.moss_image.slg.future_option, 17);
  assert.equal(saved.moss_image.prompt.layout_json, layoutJson, "layout text is preserved exactly");
  assert.equal(saved.moss_image.prompt.seed, "18446744073709551615", "uint64 text seed remains exact");
  assert.equal(saved.moss_image.prompt.future_option, "retain");
  assert.deepEqual(saved.other_model, before.model_settings.other_model);
  assert.deepEqual(saved.moss_image.future_feature, before.model_settings.moss_image.future_feature);
  assert.deepEqual(fixture.node.settings.sampler.spectrum, before.sampler.spectrum);
  assert.deepEqual(fixture.node.settings.model_patches.kj.torch_compile, before.model_patches.kj.torch_compile);
  assert.deepEqual(JSON.parse(fixture.node.widgets[0].value), fixture.node.settings);
  fixture.openAdvancedSettings(fixture.node);
  const reopened = fixture.dialogs[1];
  assert.equal(find(reopened.body, (element) => element.getAttribute?.("data-moss-setting") === "prompt.layout_json").value, layoutJson);
  action(reopened, "button.cancel").emit("click");
  assert.deepEqual(fixture.node.settings.model_settings, saved);
}

for (const family of ["anima", "krea2"]) {
  const settings = settingsModule.aioGenerationDefaultsForFamily(family);
  settings.model_settings = { moss_image: { prompt: { mode: "future_mode", future_field: true } } };
  const fixture = createFixture({ settings });
  fixture.openAdvancedSettings(fixture.node);
  const dialog = fixture.dialogs[0];
  assert.equal(findByText(dialog.body, "text:moss.section"), null);
  action(dialog, "button.apply").emit("click");
  assert.deepEqual(fixture.node.settings.model_settings, settings.model_settings, "other models retain the inactive MOSS bank");
}
{
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  const fixture = createFixture({ settings });
  fixture.openAdvancedSettings(fixture.node);
  const dialog = fixture.dialogs[0];
  const input = (path) => find(dialog.body, (element) => element.getAttribute?.("data-moss-setting") === path);
  input("prompt.mode").value = "enhance";
  input("prompt.mode").emit("change");
  assert.equal(input("prompt.max_length").parentElement.parentElement.parentElement.hidden, false);
  assert.equal(findByText(dialog.body, "text:moss.prompt.cost"), null);
  assert.equal(input("prompt.mode").getAttribute("data-eua-advice"), "text:moss.prompt.cost");
  assert.ok(!input("prompt.mode").disabled && !action(dialog, "button.apply").disabled);
  input("slg.mode").value = "standard";
  input("slg.mode").emit("change");
  assert.equal(input("slg.mode").getAttribute("data-eua-advice"), "text:moss.slg.hint");
  const firstPass = input("slg.stage_scope.first_pass");
  firstPass.checked = false;
  firstPass.emit("change");
  assert.equal(input("slg.mode").getAttribute("data-eua-advice"), null);
  firstPass.checked = true;
  firstPass.emit("change");
  assert.equal(input("slg.mode").getAttribute("data-eua-advice"), "text:moss.slg.hint");
  input("slg.mode").value = "off";
  input("slg.mode").emit("change");
  assert.equal(input("slg.mode").getAttribute("data-eua-advice"), null);
  input("prompt.max_length").value = "768";
  input("prompt.temperature").value = "0.8";
  input("prompt.top_k").value = "0";
  input("prompt.seed").value = "18446744073709551615";
  action(dialog, "button.apply").emit("click");
  assert.equal(fixture.node.settings.model_settings.moss_image.prompt.max_length, 768);
  assert.equal(fixture.node.settings.model_settings.moss_image.prompt.temperature, 0.8);
  assert.equal(fixture.node.settings.model_settings.moss_image.prompt.top_k, 0);
  assert.equal(fixture.node.settings.model_settings.moss_image.prompt.seed, "18446744073709551615");
  assert.equal(fixture.node.settings.model_settings.moss_image.prompt.layout_json, "", "empty Layout JSON stays available for input prompt fallback");
}
{
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  settings.model_settings.moss_image.slg.mode = "future_slg";
  settings.model_settings.moss_image.prompt.mode = "future_prompt";
  const fixture = createFixture({ settings });
  fixture.openAdvancedSettings(fixture.node);
  action(fixture.dialogs[0], "button.apply").emit("click");
  assert.deepEqual(fixture.node.settings.model_settings, settings.model_settings, "unknown MOSS modes remain inspectable and unchanged");
}
console.log("MOSS model settings dialog smoke passed.");

for (const [family, initial] of [["anima", "0.1"], ["moss_image", "0.1"], ["krea2", "0.25"]]) {
  const settings = settingsModule.aioGenerationDefaultsForFamily(family);
  const fixture = createFixture({ settings });
  fixture.openAdvancedSettings(fixture.node);
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const toggle = controlIn(dialog.body, "Detail Daemon");
  const section = toggle.parentElement.parentElement;
  const start = controlIn(section, "text:field.ddStart");
  const end = controlIn(section, "text:field.ddEnd");
  const warning = findByText(section, "text:warning.ddRange");
  warning.scrollIntoView = () => {};
  assert.equal(controlIn(section, "text:field.ddAmount").value, initial);
  toggle.checked = true;
  toggle.emit("change");
  const firstPass = controlIn(section, "First pass");
  const submit = action(dialog, "button.apply");
  const openTrace = [...dialog.trace];
  const original = fixture.node.widgets[0].value;
  for (const [from, to, first] of [["0.8", "0.8", true], ["1", "1.2", true], ["", "0.8", true], ["0", "1", false]]) {
    start.value = from;
    end.value = to;
    firstPass.checked = first;
    submit.emit("click");
    assert.equal(warning.hidden, false, `${family} must reject ${from}–${to} with first pass ${first}`);
    assert.deepEqual(dialog.trace, openTrace, "Invalid settings must leave the dialog open");
    assert.equal(fixture.node.widgets[0].value, original);
  }
  controlIn(section, "Highres").checked = true;
  submit.emit("click");
  assert.equal(fixture.writes.length, 1);
  const saved = JSON.parse(fixture.node.widgets[0].value).model_patches.detail_daemon;
  assert.equal(saved.detail_amount, Number(initial));
  assert.deepEqual(saved.stage_scope, { first_pass: false, highres: true, detailer: false, upscale: false });
}
console.log("Detail Daemon stage and range validation passed.");

for (const family of ["moss_image", "krea2"]) {
  const settings = settingsModule.aioGenerationDefaultsForFamily(family);
  settings.model_patches.dave.enabled = true;
  settings.model_patches.safe_pag.enabled = true;
  if (family === "krea2") settings.negpip.mode = "turbo";
  const fixture = createFixture({ settings, available: { dave: false, safePag: false }, deferLoads: true });
  fixture.openAdvancedSettings(fixture.node);
  fixture.resolveLoads();
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const patches = sectionByHeading(dialog.body, "Model Patch / Optimization");
  assert.equal(controlIn(subsectionByHeading(dialog.body, `DAVE (${family === "moss_image" ? "MOSS" : "Krea2"})`), "Use DAVE").checked, true);
  const negpip = controlIn(sectionByHeading(dialog.body, "Conditioning"), "NegPip");
  assert.equal(negpip.disabled, family === "krea2");
  if (family === "moss_image") negpip.value = "on";
  controlIn(patches, "KJNodes FP16 accum").checked = true;
  controlIn(subsectionByHeading(dialog.body, "SageAttention (KJNodes)"), "Mode").value = "auto";
  controlIn(patches, "Use Torch compile").checked = true;
  controlIn(sectionByHeading(dialog.body, "Artist Mix"), "Mode").value = "prompt";
  action(dialog, "button.apply").emit("click");
  assert.equal(fixture.node.settings.model_patches.kj.fp16_accumulation, true);
  assert.equal(fixture.node.settings.model_patches.kj.sage_attention, "auto");
  assert.equal(fixture.node.settings.model_patches.kj.torch_compile.enabled, family !== "moss_image");
  assert.equal(fixture.node.settings.artist_mix.mode, "prompt");
  assert.equal(fixture.node.settings.negpip.mode, family === "moss_image" ? "on" : "turbo");
  assert.deepEqual(fixture.node.settings.model_patches.dave, settings.model_patches.dave);
  assert.deepEqual(fixture.node.settings.model_patches.safe_pag, settings.model_patches.safe_pag);
}

{
  const settings = settingsModule.aioGenerationDefaultsForFamily("moss_image");
  settings.model_patches.kj.torch_compile = { ...settings.model_patches.kj.torch_compile, enabled: true, backend: "saved_backend", future_option: "keep" };
  const fixture = createFixture({ settings, deferLoads: true });
  fixture.openAdvancedSettings(fixture.node);
  fixture.resolveLoads();
  await flushPromises();
  const dialog = fixture.dialogs[0];
  const torch = subsectionByHeading(dialog.body, "Block Compile");
  assert.ok(torch.querySelectorAll("input, select, button").every((control) => control.disabled));
  assert.equal(controlIn(torch, "Use Torch compile").checked, true, "saved unsupported compile state remains visible");
  const recommendation = torchRecommendationControls(dialog);
  assert.match(recommendation.status.textContent, /modelTorchCompileUnsupported/);
  recommendation.button.emit("click");
  await flushPromises();
  assert.equal(fixture.recommendationCalls.length, 0);
  action(dialog, "button.apply").emit("click");
  assert.deepEqual(fixture.node.settings.model_patches.kj.torch_compile, settings.model_patches.kj.torch_compile);
}
