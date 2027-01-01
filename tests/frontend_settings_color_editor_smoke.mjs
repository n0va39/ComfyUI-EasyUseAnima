import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createFakeDocument, descendants } from "./frontend_support/fake_dom.mjs";

function dataModule(relativePath, replacements = {}) {
  let source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  for (const [specifier, replacement] of Object.entries(replacements)) {
    source = source.replaceAll(JSON.stringify(specifier), JSON.stringify(replacement));
  }
  return "data:text/javascript;base64," + Buffer.from(source).toString("base64");
}

const colorEditorModule = await import(
  dataModule("../web/js/settings/color_editor.js")
);

assert.deepEqual(Object.keys(colorEditorModule), [
  "createPromptStudioColorEditorButtonFactory",
]);

function findAll(root, predicate) {
  return [root, ...descendants(root)].filter(predicate);
}

function findOne(root, predicate, message) {
  const matches = findAll(root, predicate);
  assert.equal(matches.length, 1, `${message}: found ${matches.length}`);
  return matches[0];
}

function button(root, text) {
  return findOne(
    root,
    (element) => element.tagName === "BUTTON" && element.textContent === text,
    `Missing button ${text}`,
  );
}

function overlay(document) {
  return findOne(
    document.body,
    (element) => element.className === "easyuse-anima-prompt-color-overlay",
    "Missing color overlay",
  );
}

function panel(root) {
  return findOne(
    root,
    (element) => element.className === "comfy-settings easyuse-anima-prompt-color-panel",
    "Missing color panel",
  );
}

function tabButtons(root) {
  return findAll(
    root,
    (element) => element.tagName === "BUTTON" && element.getAttribute("role") === "tab",
  );
}

function colorInputs(root) {
  return findAll(
    root,
    (element) => element.tagName === "INPUT" && element.type === "color",
  );
}

const TEXT = {
  openEditor: "Open editor",
  highlightColorEditor: "Highlight colors",
  highlightColorEditorTip: "Highlight color help",
  highlightColorTabTags: "Tags",
  highlightColorTabSyntax: "Syntax",
  reset: "Reset",
  close: "Close",
};

const TAG_LABELS = [
  "Quality",
  "Rating",
  "Year",
  "Count",
  "Trained tag",
  "Character",
  "Artist",
  "Unregistered artist",
  "Copyright",
  "Meta",
  "Unknown",
];
const TAG_DEFAULTS = [
  "#facc15",
  "#38bdf8",
  "#2dd4bf",
  "#60a5fa",
  "#4ade80",
  "#f472b6",
  "#a78bfa",
  "#f87171",
  "#fb923c",
  "#94a3b8",
  "#cbd5e1",
];
const SYNTAX_LABELS = [
  "Natural language",
  "Translation marker",
  "Wildcard",
  "LoRA syntax",
  "Comment",
];
const SYNTAX_DEFAULTS = ["#cbd5e1", "#22d3ee", "#c084fc", "#e879f9", "#9ca3af"];

const document = createFakeDocument();
const internalValues = new Map([
  ["prompt_studio.colors", '{"quality":"#000000"}'],
]);
const readCalls = [];
const updateCalls = [];
const firstSetterCalls = [];
const secondSetterCalls = [];
const callOrder = [];

const createPromptStudioColorEditorButton =
  colorEditorModule.createPromptStudioColorEditorButtonFactory({
    document,
    text: (key) => TEXT[key] ?? key,
    label: (item) => item?.en ?? "",
    tip: (item) => item?.tip?.en ?? "",
    readInternalSetting(key, fallback) {
      readCalls.push({ key, fallback });
      return internalValues.has(key) ? internalValues.get(key) : fallback;
    },
    updateInternalSetting(id, value, type) {
      updateCalls.push({ id, value, type });
      callOrder.push(`update:${value}`);
      if (id === "EasyUseAnima.Prompt.HighlightColors") {
        internalValues.set("prompt_studio.colors", value);
      }
    },
  });

assert.equal(typeof createPromptStudioColorEditorButton, "function");
assert.equal(document.createdElements.length, 0, "Factory must not create DOM eagerly");
assert.equal(document.body.children.length, 0);
assert.equal(document.listenerCount("keydown"), 0);

const rendererValue = '{"quality":"#010101"}';
const firstTrigger = createPromptStudioColorEditorButton(
  "Colors",
  (value) => {
    firstSetterCalls.push(value);
    callOrder.push(`setter:${value}`);
  },
  rendererValue,
);
assert.equal(button(firstTrigger, "Open editor").type, "button");
assert.ok(
  descendants(firstTrigger).some((element) => element.textContent === "Highlight color help"),
);
assert.deepEqual(readCalls, [], "Creating a trigger must not read settings");
assert.deepEqual(updateCalls, [], "Creating a trigger must not persist settings");

internalValues.set(
  "prompt_studio.colors",
  JSON.stringify({
    quality: "#ABCDEF",
    bogus: "#111111",
    safety: "#123",
    copyright: " #A1B2C3 ",
    natural: null,
  }),
);
button(firstTrigger, "Open editor").onclick();

let currentOverlay = overlay(document);
let currentPanel = panel(currentOverlay);
let tabs = tabButtons(currentPanel);
let inputs = colorInputs(currentPanel);

assert.equal(document.body.children.length, 1);
assert.equal(document.listenerCount("keydown"), 1);
assert.equal(document.listeners.get("keydown")[0].capture, true);
assert.deepEqual(readCalls, [
  { key: "prompt_studio.colors", fallback: rendererValue },
]);
assert.deepEqual(updateCalls, [], "Opening the editor must not persist settings");
assert.deepEqual(firstSetterCalls, []);
assert.deepEqual(tabs.map((tab) => tab.textContent), ["Tags", "Syntax"]);
assert.deepEqual(tabs.map((tab) => tab.getAttribute("aria-selected")), ["true", "false"]);
assert.deepEqual(inputs.map((input) => input.getAttribute("aria-label")), TAG_LABELS);
assert.deepEqual(inputs.map((input) => input.value), [
  "#ABCDEF",
  ...TAG_DEFAULTS.slice(1),
]);
assert.ok(
  descendants(inputs[0].parentElement).some(
    (element) => element.textContent.startsWith("ANIMA quality/meta tags"),
  ),
  "Locale tip output must be rendered",
);

inputs[0].value = "#123456";
inputs[0].emit("input");
const firstSerialized = '{"quality":"#123456","copyright":"#A1B2C3"}';
assert.deepEqual(updateCalls.at(-1), {
  id: "EasyUseAnima.Prompt.HighlightColors",
  value: firstSerialized,
  type: "text",
});
assert.deepEqual(firstSetterCalls, [firstSerialized]);
assert.deepEqual(callOrder.slice(-2), [
  `update:${firstSerialized}`,
  `setter:${firstSerialized}`,
]);

inputs[0].emit("change");
assert.deepEqual(
  firstSetterCalls,
  [firstSerialized, firstSerialized],
  "Input and change must each preserve the existing immediate-save behavior",
);

const resetQuality = button(inputs[0].parentElement, "Reset");
resetQuality.emit("click");
const resetSerialized = '{"quality":"#facc15","copyright":"#A1B2C3"}';
assert.equal(inputs[0].value, "#facc15");
assert.equal(firstSetterCalls.at(-1), resetSerialized);

const updatesBeforeTab = updateCalls.length;
tabs[1].onclick();
tabs = tabButtons(currentPanel);
inputs = colorInputs(currentPanel);
assert.deepEqual(tabs.map((tab) => tab.getAttribute("aria-selected")), ["false", "true"]);
assert.deepEqual(inputs.map((input) => input.getAttribute("aria-label")), SYNTAX_LABELS);
assert.deepEqual(inputs.map((input) => input.value), SYNTAX_DEFAULTS);
assert.equal(updateCalls.length, updatesBeforeTab, "Tab changes must not persist settings");

inputs[0].value = "#654321";
inputs[0].emit("input");
const syntaxSerialized =
  '{"quality":"#facc15","copyright":"#A1B2C3","natural":"#654321"}';
assert.equal(firstSetterCalls.at(-1), syntaxSerialized);

tabs[0].onclick();
inputs = colorInputs(currentPanel);
assert.equal(inputs.length, 11, "Tab content must replace rather than accumulate rows");
assert.equal(inputs[0].value, "#facc15", "Color state must survive a tab round trip");

const panelEvent = currentPanel.emit("mousedown", { target: currentPanel });
assert.equal(panelEvent.propagationStopped, true);
currentOverlay.emit("mousedown", { target: currentPanel });
assert.equal(currentOverlay.removed, false, "Panel mousedown must not close the editor");

const secondTrigger = createPromptStudioColorEditorButton(
  "Colors two",
  (value) => {
    secondSetterCalls.push(value);
    callOrder.push(`setter-two:${value}`);
  },
  '{"quality":"#020202"}',
);
const firstSetterCountBeforeReopen = firstSetterCalls.length;
button(secondTrigger, "Open editor").onclick();
assert.equal(currentOverlay.removed, true, "Opening another trigger must close the old overlay");
assert.equal(document.body.children.length, 1);
assert.equal(document.listenerCount("keydown"), 1, "Reopen must not leak key listeners");
assert.equal(firstSetterCalls.length, firstSetterCountBeforeReopen);

currentOverlay = overlay(document);
currentPanel = panel(currentOverlay);
inputs = colorInputs(currentPanel);
assert.equal(inputs[0].value, "#facc15", "Reopen must read the latest internal value");
assert.equal(inputs[8].value, "#A1B2C3");
inputs[1].value = "#112233";
inputs[1].emit("input");
assert.equal(secondSetterCalls.length, 1);
assert.equal(firstSetterCalls.length, firstSetterCountBeforeReopen);

const updateCountBeforeBackdrop = updateCalls.length;
const setterCountBeforeBackdrop = secondSetterCalls.length;
currentOverlay.emit("mousedown", { target: currentOverlay });
assert.equal(currentOverlay.removed, true);
assert.equal(document.body.children.length, 0);
assert.equal(document.listenerCount("keydown"), 0);
assert.equal(updateCalls.length, updateCountBeforeBackdrop, "Backdrop close must not persist");
assert.equal(secondSetterCalls.length, setterCountBeforeBackdrop);

button(secondTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
document.dispatchKey("Escape");
assert.equal(currentOverlay.removed, true);
assert.equal(document.listenerCount("keydown"), 0);

button(secondTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
currentPanel = panel(currentOverlay);
const closeButton = button(currentPanel, "Close");
closeButton.onclick();
assert.equal(currentOverlay.removed, true);
assert.equal(document.listenerCount("keydown"), 0);
closeButton.onclick();
assert.equal(document.listenerCount("keydown"), 0, "Closing an already closed editor is a no-op");

internalValues.delete("prompt_studio.colors");
const fallbackTrigger = createPromptStudioColorEditorButton(
  "Fallback",
  null,
  '{"quality":"#010203"}',
);
button(fallbackTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
assert.equal(colorInputs(panel(currentOverlay))[0].value, "#010203");
currentOverlay.emit("mousedown", { target: currentOverlay });

internalValues.set("prompt_studio.colors", "");
const emptyInternalTrigger = createPromptStudioColorEditorButton(
  "Empty internal",
  null,
  '{"quality":"#040506"}',
);
button(emptyInternalTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
currentPanel = panel(currentOverlay);
inputs = colorInputs(currentPanel);
assert.equal(inputs[0].value, "#facc15", "Explicit empty internal state must win");
inputs[0].value = "#0a0b0c";
inputs[0].emit("change");
assert.equal(updateCalls.at(-1).value, '{"quality":"#0a0b0c"}');
button(currentPanel, "Close").onclick();

internalValues.delete("prompt_studio.colors");
const inheritedOnlySetterCalls = [];
const inheritedOnlyTrigger = createPromptStudioColorEditorButton(
  "Inherited only",
  (value) => inheritedOnlySetterCalls.push(value),
  '{"constructor":"#111111","toString":"#222222","valueOf":"#333333","hasOwnProperty":"#444444","__proto__":"#555555"}',
);
button(inheritedOnlyTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
currentPanel = panel(currentOverlay);
inputs = colorInputs(currentPanel);
assert.deepEqual(inputs.map((input) => input.value), TAG_DEFAULTS);
inputs[0].value = "invalid";
inputs[0].emit("input");
assert.equal(
  updateCalls.at(-1).value,
  "",
  "Object prototype property names must not pass the color allowlist",
);
assert.deepEqual(inheritedOnlySetterCalls, [""]);
button(currentPanel, "Close").onclick();

internalValues.delete("prompt_studio.colors");
const inheritedMixedSetterCalls = [];
const inheritedMixedTrigger = createPromptStudioColorEditorButton(
  "Inherited mixed",
  (value) => inheritedMixedSetterCalls.push(value),
  '{"quality":"#ABCDEF","constructor":"#111111","toString":"#222222","__proto__":"#333333"}',
);
button(inheritedMixedTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
currentPanel = panel(currentOverlay);
inputs = colorInputs(currentPanel);
assert.equal(inputs[0].value, "#ABCDEF");
inputs[0].emit("change");
assert.equal(updateCalls.at(-1).value, '{"quality":"#ABCDEF"}');
assert.deepEqual(inheritedMixedSetterCalls, ['{"quality":"#ABCDEF"}']);
button(currentPanel, "Close").onclick();

internalValues.delete("prompt_studio.colors");
const malformedSetterCalls = [];
const malformedTrigger = createPromptStudioColorEditorButton(
  "Malformed",
  (value) => malformedSetterCalls.push(value),
  "{not json",
);
button(malformedTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
currentPanel = panel(currentOverlay);
inputs = colorInputs(currentPanel);
assert.deepEqual(inputs.map((input) => input.value), TAG_DEFAULTS);
assert.deepEqual(readCalls.at(-1), {
  key: "prompt_studio.colors",
  fallback: "{not json",
});
inputs[0].value = "invalid";
inputs[0].emit("input");
assert.equal(updateCalls.at(-1).value, "", "No valid colors must serialize to empty text");
assert.deepEqual(malformedSetterCalls, [""]);
button(currentPanel, "Close").onclick();

internalValues.delete("prompt_studio.colors");
const undefinedTrigger = createPromptStudioColorEditorButton(
  "Undefined",
  null,
  undefined,
);
button(undefinedTrigger, "Open editor").onclick();
currentOverlay = overlay(document);
assert.deepEqual(colorInputs(panel(currentOverlay)).map((input) => input.value), TAG_DEFAULTS);
assert.deepEqual(readCalls.at(-1), {
  key: "prompt_studio.colors",
  fallback: "",
});
button(panel(currentOverlay), "Close").onclick();

assert.equal(document.body.children.length, 0);
assert.equal(document.listenerCount("keydown"), 0);
assert.ok(
  updateCalls.every((call) => call.type === "text"),
  "Every color update must preserve the text setting type",
);

// Exercise the actual snapshot consumers, including the Regional event listener.
const constantsUrl = dataModule("../web/js/prompt_studio/constants.js");
const utilsUrl = dataModule("../web/js/prompt_studio/utils.js", {
  "./constants.js": constantsUrl,
});
const settingsDependenciesUrl = "data:text/javascript;base64," + Buffer.from(`
  export async function easyuseAnimaGetSettings() { return null; }
  export function easyuseAnimaClassifyPrompt() {}
  export function easyuseAnimaLanguage() { return "en"; }
  export function easyuseAnimaText(table, key) { return table.en[key] || key; }
  export function registerExternalAutocompleteInput() {}
  export const renderers = [];
  export function createPromptHighlightRenderer(options) {
    renderers.push(options);
    return () => "";
  }
`).toString("base64");
const studioSettingsUrl = dataModule("../web/js/prompt_studio/settings.js", {
  "../easyuse_anima_api.js": settingsDependenciesUrl,
  "./constants.js": constantsUrl,
  "./utils.js": utilsUrl,
});
const studioSettings = await import(studioSettingsUrl);
const { SECTION_STYLES, DEFAULT_SECTION_COLORS } = await import(constantsUrl);
const regionalAdapter = await import(dataModule("../web/js/prompt_studio/regional/editor_adapter.js", {
  "../../easyuse_anima_api.js": settingsDependenciesUrl,
  "../../easyuse_anima_i18n.js": settingsDependenciesUrl,
  "../../autocomplete/entry_lifecycle.js": settingsDependenciesUrl,
  "../constants.js": constantsUrl,
  "../settings.js": studioSettingsUrl,
  "../highlight_core.js": settingsDependenciesUrl,
  "../highlight_overlay_core.js": dataModule("../web/js/prompt_studio/highlight_overlay_core.js"),
  "../highlight_revision.js": dataModule("../web/js/prompt_studio/highlight_revision.js"),
  "./constants.js": dataModule("../web/js/prompt_studio/regional/constants.js"),
  "../utils.js": utilsUrl,
}));
const { renderers } = await import(settingsDependenciesUrl);
const regionalTokenStyle = renderers[0].tokenStyle;
const originalStyles = structuredClone(SECTION_STYLES);
const originalDefaults = structuredClone(DEFAULT_SECTION_COLORS);
const styleReferences = { ...SECTION_STYLES };
const regionalSections = Object.keys(SECTION_STYLES).filter((key) => key !== "lora");
const originalRegionalStyles = Object.fromEntries(
  regionalSections.map((section) => [section, regionalTokenStyle({ section })]),
);
const previousGlobals = Object.fromEntries(
  ["document", "window", "CustomEvent"].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)]),
);
let regionalRefreshes = 0;
try {
  globalThis.document = {
    documentElement: { style: { removeProperty() {} } },
    querySelectorAll: () => [{ __easyuseAnimaHighlightRefresh(force) {
      assert.equal(force, true);
      regionalRefreshes += 1;
    } }],
  };
  globalThis.window = new EventTarget();
  globalThis.CustomEvent = class extends Event {
    constructor(type, { detail }) {
      super(type);
      this.detail = detail;
    }
  };
  regionalAdapter.installPromptStudioRegionalAdapter();
  await Promise.resolve();

  function applySnapshot(snapshot) {
    const previousRefreshes = regionalRefreshes;
    const previousRevision = studioSettings.PROMPT_STUDIO_SETTINGS.renderRevision;
    studioSettings.applyPromptStudioSettings(snapshot);
    window.dispatchEvent(new CustomEvent("easyuse-anima-settings-updated", { detail: snapshot }));
    assert.equal(regionalRefreshes, previousRefreshes + 1, "Regional settings must refresh existing inputs");
    assert.equal(studioSettings.PROMPT_STUDIO_SETTINGS.renderRevision, previousRevision + 1);
    for (const [key, reference] of Object.entries(styleReferences)) {
      assert.equal(SECTION_STYLES[key], reference, "Snapshot updates must retain renderer style references");
    }
    assert.deepEqual(DEFAULT_SECTION_COLORS, originalDefaults, "User colors must never mutate defaults");
  }

  applySnapshot({ "prompt_studio.typo_indicator": "false", "prompt_studio.comment_italic": "false",
    "prompt_studio.weight_syntax_underline": "true" });
  assert.doesNotMatch(regionalTokenStyle({ section: "unknown" }), /wavy/);
  assert.doesNotMatch(regionalTokenStyle({ section: "comment" }), /background/);
  assert.equal(renderers[0].weightSyntaxUnderlineEnabled(), true);
  applySnapshot({});
  assert.match(regionalTokenStyle({ section: "unknown" }), /wavy/);
  assert.match(regionalTokenStyle({ section: "comment" }), /background/);
  const customizedSnapshot = {
    "prompt_studio.colors": JSON.stringify(Object.fromEntries(
      Object.keys(SECTION_STYLES).map((key) => [key, "#123456"]),
    )),
  };
  for (const clearedSnapshot of [
    { "prompt_studio.colors": "" },
    {},
    { "prompt_studio.colors": "{}" },
    { "prompt_studio.colors": "{invalid" },
    { "prompt_studio.colors": '{"general":"invalid","unknown":""}' },
  ]) {
    applySnapshot(customizedSnapshot);
    assert.equal(SECTION_STYLES.general.color, "#123456");
    assert.equal(SECTION_STYLES.general.background, "rgba(18, 52, 86, 0.18)");
    assert.equal(SECTION_STYLES.unknown.background, "transparent");
    assert.match(regionalTokenStyle({ section: "general" }), /color: #123456/);
    assert.match(regionalTokenStyle({ section: "general" }), /background: rgba\(18, 52, 86, 0\.18\)/);
    assert.doesNotMatch(regionalTokenStyle({ section: "unknown" }), /background:/);

    applySnapshot(clearedSnapshot);
    assert.deepEqual(SECTION_STYLES, originalStyles, "Empty or invalid snapshots must restore exact defaults");
    for (const section of regionalSections) {
      assert.equal(regionalTokenStyle({ section }), originalRegionalStyles[section]);
    }
  }

  applySnapshot(customizedSnapshot);
  applySnapshot({ "prompt_studio.colors": '{"quality":"#abcdef","unrecognized":"#123456"}' });
  assert.equal(SECTION_STYLES.quality.color, "#abcdef");
  assert.equal(SECTION_STYLES.quality.background, "rgba(171, 205, 239, 0.18)");
  assert.equal(SECTION_STYLES.unrecognized, undefined);
  assert.match(regionalTokenStyle({ section: "quality" }), /color: #abcdef/);
  for (const section of regionalSections.filter((key) => key !== "quality")) {
    assert.deepEqual(SECTION_STYLES[section], originalStyles[section], "Omitted colors must restore defaults");
    assert.equal(regionalTokenStyle({ section }), originalRegionalStyles[section]);
  }
} finally {
  for (const [key, descriptor] of Object.entries(previousGlobals)) {
    if (descriptor) Object.defineProperty(globalThis, key, descriptor);
    else delete globalThis[key];
  }
}

console.log("Settings color editor smoke passed.");
