import assert from "node:assert/strict";
import { createLoraPresetProfileMutations } from "../web/js/lora_preset/profile_mutations.js";
import {
  INTERNAL_WIDGET_DEFAULTS,
  MAX_PROFILES,
  WIDGET_INDEX,
} from "../web/js/lora_preset/profile_data.js";
import { createLoraPresetNodeRuntime } from "../web/js/lora_preset/node_runtime.js";
import { createLoraPresetSaveSync } from "../web/js/lora_preset/save_sync.js";

function createProfileNode() {
  const widgets = new Map([
    ["style_prompt", { value: "first prompt" }],
    ["profile_index", { value: 1 }],
    ["profile_count", { value: "2" }],
    ["loras", { value: '[{"name":"first.safetensors","on":true,"strength":1,"strengthTwo":null}]' }],
    ["profile_data", { value: JSON.stringify({
      "1": {
        style_prompt: "first prompt",
        loras: [{ name: "first.safetensors", on: true, strength: 1, strengthTwo: null }],
        saved_name: "saved-set",
        saved_snapshot: "old snapshot",
      },
      "2": { style_prompt: "second prompt", loras: [] },
    }) }],
  ]);
  return {
    widgets,
    dirty: 0,
    __easyuseAnimaProfileBar: { scrollOffset: 0 },
    setDirtyCanvas() { this.dirty += 1; },
  };
}

const renderCalls = { profile: 0, loras: 0 };
const canvasWidgets = {
  profileVisibleRows: 2,
  renderProfileBar() { renderCalls.profile += 1; },
  renderLoraWidgets() { renderCalls.loras += 1; },
};
const host = { alerts: [], confirm: () => true, alert(message) { this.alerts.push(message); } };
const findWidget = (node, name) => node.widgets.get(name);
const widgetValue = (widget, fallback) => widget?.value ?? fallback;
const setWidgetValue = (widget, value) => { widget.value = value; };
const lorasWidgetValue = (node) => JSON.parse(widgetValue(findWidget(node, "loras"), "[]"));
const setLorasWidgetValue = (node, loras) => {
  setWidgetValue(findWidget(node, "loras"), JSON.stringify(loras));
};
const mutations = createLoraPresetProfileMutations({
  findWidget,
  widgetValue,
  setWidgetValue,
  lorasWidgetValue,
  setLorasWidgetValue,
  getCanvasWidgets: () => canvasWidgets,
  text: (key) => key,
  formatText: (key) => key,
  apiClient: {},
  host,
});

const node = createProfileNode();
mutations.mutateLoras(node, (loras) => { loras[0].strength = 0.75; });
let profileData = mutations.parseProfileData(findWidget(node, "profile_data"));
assert.equal(profileData["1"].loras[0].strength, 0.75);
assert.equal(profileData["1"].saved_name, "saved-set");
assert.equal(profileData["1"].saved_snapshot, "old snapshot");

mutations.switchProfile(node, 2);
assert.equal(widgetValue(findWidget(node, "style_prompt")), "second prompt");
mutations.addLoraEntry(node, { name: "second.safetensors", strength: 0.5 });
profileData = mutations.parseProfileData(findWidget(node, "profile_data"));
assert.equal(profileData["2"].loras[0].name, "second.safetensors");
mutations.deleteProfile(node, 1);
assert.equal(mutations.profileCount(node), 1);
assert.equal(widgetValue(findWidget(node, "style_prompt")), "second prompt");
assert.ok(renderCalls.profile > 0);

const apiCalls = { save: [], load: [] };
const apiMutations = createLoraPresetProfileMutations({
  findWidget,
  widgetValue,
  setWidgetValue,
  lorasWidgetValue,
  setLorasWidgetValue,
  getCanvasWidgets: () => canvasWidgets,
  text: (key) => key,
  formatText: (key) => key,
  apiClient: {
    async saveProfile(name, payload, overwrite, profile) {
      apiCalls.save.push({ name, payload, overwrite, profile });
      return { profile: { name, profile_id: "00000000-0000-4000-8000-000000000001", revision: 1 } };
    },
    async loadProfile(name) {
      apiCalls.load.push(name);
      return {
        profile: {
          name,
          profile_count: 2,
          profile_index: 2,
          profile_data: {
            "1": { style_prompt: "loaded first", loras: [] },
            "2": { style_prompt: "loaded second", loras: [{ name: "loaded.safetensors" }] },
          },
        },
      };
    },
  },
  host: { ...host, prompt: () => " saved profile " },
});
await apiMutations.saveProfileSet(node);
assert.equal(apiCalls.save[0].name, "saved profile");
assert.equal(apiCalls.save[0].payload.profile_count, 1);
assert.equal(apiCalls.save[0].overwrite, false);
assert.equal(apiMutations.profileSaveStatus(node, 1).state, "saved");
await apiMutations.loadProfileSet(node, "loaded profile");
assert.deepEqual(apiCalls.load, ["loaded profile"]);
assert.equal(apiMutations.profileCount(node), 3);
assert.equal(apiMutations.activeProfileIndex(node), 3);
assert.equal(widgetValue(findWidget(node, "style_prompt")), "loaded second");

function profileExistsError(message = "Profile already exists") {
  const error = new Error(message);
  error.code = "profile_exists";
  return error;
}

function createSaveScenario(responses, confirmResult, loadResponses = [], promptName = " existing profile ") {
  const scenarioNode = createProfileNode();
  const calls = [];
  const loads = [];
  const confirmations = [];
  const alerts = [];
  const scenarioMutations = createLoraPresetProfileMutations({
    findWidget,
    widgetValue,
    setWidgetValue,
    lorasWidgetValue,
    setLorasWidgetValue,
    getCanvasWidgets: () => canvasWidgets,
    text: (key) => key,
    formatText: (key, values = {}) => `${key}:${values.name ?? values.message ?? ""}`,
    apiClient: {
      async saveProfile(name, payload, overwrite, profile) {
        calls.push({ name, payload, overwrite, profile });
        const response = responses.shift();
        if (response instanceof Error) {
          throw response;
        }
        return response;
      },
      async loadProfile(name) {
        loads.push(name);
        const response = loadResponses.shift();
        if (response instanceof Error) {
          throw response;
        }
        return response;
      },
    },
    host: {
      prompt: () => promptName,
      confirm(message) {
        confirmations.push(message);
        return confirmResult;
      },
      alert(message) {
        alerts.push(message);
      },
    },
  });
  return { alerts, calls, confirmations, loads, mutations: scenarioMutations, node: scenarioNode };
}

const savedProfile = {
  name: "existing profile",
  profile_id: "11111111-1111-4111-8111-111111111111",
  revision: 1,
};
{
  const { node, mutations, calls } = createSaveScenario([{ profile: savedProfile }], true);
  const saving = mutations.saveProfileSet(node);
  mutations.updateLoraEntry(node, 0, { strength: 0.25 });
  mutations.switchProfile(node, 2);
  await saving;
  const data = mutations.parseProfileData(findWidget(node, "profile_data"));
  assert.equal(data["1"].saved_snapshot, JSON.stringify(calls[0].payload.profile_data["1"]));
  assert.equal(data["1"].loras[0].strength, 0.25);
  assert.equal(mutations.profileSaveStatus(node, 1).state, "changed");
  assert.equal(mutations.profileSaveStatus(node, 2).state, "unsaved");
  assert.equal(findWidget(node, "style_prompt").value, "second prompt");
}

{
  const { node, mutations } = createSaveScenario([{ profile: savedProfile }], true);
  const saving = mutations.saveProfileSet(node);
  mutations.deleteProfile(node, 1);
  await saving;
  assert.equal(mutations.profileSaveStatus(node, 1).state, "unsaved");
  assert.equal(findWidget(node, "style_prompt").value, "second prompt");
}

{
  let finish;
  const first = new Promise(resolve => { finish = resolve; });
  const { node, mutations } = createSaveScenario([first, { profile: savedProfile }], true);
  const saving = mutations.saveProfileSet(node);
  mutations.updateLoraEntry(node, 0, { strength: 0.5 });
  await mutations.saveProfileSet(node);
  finish({ profile: { ...savedProfile, name: "older save" } });
  await saving;
  assert.equal(mutations.profileSaveStatus(node, 1).savedName, savedProfile.name);
  assert.equal(mutations.profileSaveStatus(node, 1).state, "saved");
}

const pathFix = [{ profile: "1", from: "first.safetensors", to: "local/first.safetensors" }];
{
  const { node, mutations } = createSaveScenario([{ profile: savedProfile }], true);
  const saving = mutations.saveProfileSet(node);
  const fix = mutations.beginLoraFix(node);
  mutations.invalidateProfileRequests(node);
  await saving;
  assert.equal(mutations.profileSaveStatus(node, 1).state, "unsaved");
  assert.equal(fix.apply(pathFix), 0);
}

for (const index of [0, null]) {
  const { node, mutations } = createSaveScenario([{ profile: savedProfile }], true);
  await mutations.saveProfileSet(node);
  const fix = mutations.beginLoraFix(node, index);
  mutations.updateLoraEntry(node, 0, { strength: 0.5, use_trigger_words: false });
  findWidget(node, "style_prompt").value = "edited during fix";
  assert.equal(fix.apply(pathFix), 1);
  const data = mutations.parseProfileData(findWidget(node, "profile_data"));
  assert.equal(data["1"].saved_profile_id, savedProfile.profile_id);
  assert.equal(data["1"].style_prompt, "edited during fix");
  assert.equal(mutations.profileSaveStatus(node, 1).state, "changed");
  assert.equal(lorasWidgetValue(node)[0].name, pathFix[0].to);
  assert.equal(lorasWidgetValue(node)[0].strength, 0.5);
  assert.equal(lorasWidgetValue(node)[0].use_trigger_words, false);
  assert.deepEqual(lorasWidgetValue(node), data["1"].loras);
  assert.equal(fix.apply(pathFix), 0);

  mutations.updateLoraEntry(node, 0, { name: pathFix[0].from });
  const moved = mutations.beginLoraFix(node, index);
  mutations.addLoraEntry(node, { name: "added.safetensors" });
  mutations.moveLoraEntry(node, 0, 1);
  assert.equal(moved.apply(pathFix), 0);
  assert.deepEqual(lorasWidgetValue(node).map(lora => lora.name), ["added.safetensors", pathFix[0].from]);

  const replaced = mutations.beginLoraFix(node, index === null ? null : 1);
  mutations.removeLoraEntry(node, 1);
  mutations.addLoraEntry(node, { name: pathFix[0].from, strength: 0.1 });
  assert.equal(replaced.apply(pathFix), 0);
  assert.equal(lorasWidgetValue(node)[1].name, pathFix[0].from);
}

{
  const scenario = createSaveScenario([
    profileExistsError(),
    {
      profile: {
        name: "existing profile",
        profile_id: "11111111-1111-4111-8111-111111111111",
        revision: 8,
      },
    },
    profileExistsError("localized conflict"),
    {
      profile: {
        name: "existing profile",
        profile_id: "11111111-1111-4111-8111-111111111111",
        revision: 9,
      },
    },
  ], true, [{
    profile: {
      name: "existing profile",
      profile_id: "11111111-1111-4111-8111-111111111111",
      revision: 7,
    },
  }]);
  await scenario.mutations.saveProfileSet(scenario.node);
  assert.deepEqual(scenario.calls.map((call) => call.overwrite), [false, true]);
  assert.strictEqual(scenario.calls[1].payload, scenario.calls[0].payload);
  assert.deepEqual(scenario.calls[1].profile, {
    profile_id: "11111111-1111-4111-8111-111111111111",
    revision: 7,
  });
  assert.deepEqual(scenario.loads, ["existing profile"]);
  assert.deepEqual(scenario.confirmations, ["profile.overwriteConfirm:existing profile"]);
  assert.deepEqual(scenario.alerts, []);
  assert.equal(scenario.mutations.profileSaveStatus(scenario.node, 1).state, "saved");

  await scenario.mutations.saveProfileSet(scenario.node);
  assert.deepEqual(scenario.calls.map((call) => call.overwrite), [false, true, false, true]);
  assert.deepEqual(scenario.calls[3].profile, {
    profile_id: "11111111-1111-4111-8111-111111111111",
    revision: 8,
  });
  assert.deepEqual(scenario.loads, ["existing profile"], "save response must refresh the token cache");
}

{
  const scenario = createSaveScenario([profileExistsError()], false);
  const beforeData = scenario.mutations.parseProfileData(findWidget(scenario.node, "profile_data"));
  const beforeStatus = scenario.mutations.profileSaveStatus(scenario.node, 1);
  const beforeDirty = scenario.node.dirty;
  await scenario.mutations.saveProfileSet(scenario.node);
  assert.deepEqual(scenario.calls.map((call) => call.overwrite), [false]);
  assert.deepEqual(scenario.loads, [], "declined overwrite must not load target metadata");
  assert.deepEqual(scenario.confirmations, ["profile.overwriteConfirm:existing profile"]);
  assert.deepEqual(scenario.alerts, []);
  assert.deepEqual(
    scenario.mutations.parseProfileData(findWidget(scenario.node, "profile_data")),
    beforeData,
  );
  assert.deepEqual(scenario.mutations.profileSaveStatus(scenario.node, 1), beforeStatus);
  assert.equal(scenario.node.dirty, beforeDirty);
}

{
  const scenario = createSaveScenario([new Error("Profile already exists")], true);
  await scenario.mutations.saveProfileSet(scenario.node);
  assert.deepEqual(scenario.calls.map((call) => call.overwrite), [false]);
  assert.deepEqual(scenario.confirmations, []);
  assert.deepEqual(scenario.alerts, ["profile.saveFailed:Profile already exists"]);
}

{
  const scenario = createSaveScenario([
    profileExistsError(),
    { profile: { name: "foo_bar", profile_id: "44444444-4444-4444-8444-444444444444", revision: 4 } },
  ], true, [{
    profile: { name: "foo_bar", profile_id: "44444444-4444-4444-8444-444444444444", revision: 3 },
  }], " foo?bar ");
  await scenario.mutations.saveProfileSet(scenario.node);
  assert.deepEqual(scenario.loads, ["foo?bar"]);
  assert.deepEqual(scenario.calls[1].profile, {
    profile_id: "44444444-4444-4444-8444-444444444444",
    revision: 3,
  });
}

{
  const scenario = createSaveScenario([
    profileExistsError(),
    { profile: { name: "existing profile" } },
  ], true, [{ profile: { name: "existing profile" } }]);
  await scenario.mutations.saveProfileSet(scenario.node);
  assert.equal(scenario.calls[1].profile, null);
  assert.deepEqual(scenario.alerts, []);
}

{
  const scenario = createSaveScenario([
    profileExistsError(),
    { profile: { name: "existing profile", profile_id: "55555555-5555-4555-8555-555555555555", revision: 6 } },
  ], true);
  scenario.mutations.rememberProfileTokens([
    { name: "existing profile", profile_id: "55555555-5555-4555-8555-555555555555", revision: 5 },
  ]);
  await scenario.mutations.saveProfileSet(scenario.node);
  assert.deepEqual(scenario.loads, []);
  assert.deepEqual(scenario.calls[1].profile, {
    profile_id: "55555555-5555-4555-8555-555555555555",
    revision: 5,
  });
}

const partialNode = createProfileNode();
while (mutations.profileCount(partialNode) < MAX_PROFILES - 1) {
  mutations.addProfile(partialNode);
}
host.alerts.length = 0;
mutations.appendProfilePayload(partialNode, {
  profile_count: 2,
  profile_index: 2,
  profile_data: {
    "1": { style_prompt: "partial first", loras: [] },
    "2": { style_prompt: "partial second", loras: [] },
  },
});
assert.equal(mutations.profileCount(partialNode), MAX_PROFILES);
assert.equal(widgetValue(findWidget(partialNode, "style_prompt")), "partial first");
assert.equal(host.alerts.at(-1), "profile.partialLoad");
mutations.appendProfilePayload(partialNode, {
  profile_count: 1,
  profile_data: { "1": { style_prompt: "ignored", loras: [] } },
});
assert.equal(host.alerts.at(-1), "profile.maxReached");

const provenanceProfileId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const conflictingProfileId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const provenanceContent = {
  style_prompt: "sender prompt",
  loras: [{ name: "sender.safetensors", on: true, strength: 0.8, strengthTwo: null }],
};
const provenanceSnapshot = JSON.stringify(provenanceContent);
const provenanceNode = {
  widgets: new Map([
    ["style_prompt", { value: provenanceContent.style_prompt }],
    ["profile_index", { value: 1 }],
    ["profile_count", { value: "1" }],
    ["loras", { value: JSON.stringify(provenanceContent.loras) }],
    ["profile_data", { value: JSON.stringify({
      "1": {
        ...provenanceContent,
        saved_name: "Shared",
        saved_profile_id: provenanceProfileId,
        saved_snapshot: provenanceSnapshot,
      },
    }) }],
  ]),
  dirty: 0,
  setDirtyCanvas() { this.dirty += 1; },
};
const provenanceLoadResponses = [];
const provenanceLoads = [];
const provenanceSaves = [];
const currentStoreProfile = (profileId, content) => ({
  profile: {
    name: "Shared",
    profile_id: profileId,
    revision: 4,
    profile_count: 1,
    profile_index: 1,
    profile_data: { "1": content },
  },
});
const provenanceMutations = createLoraPresetProfileMutations({
  findWidget,
  widgetValue,
  setWidgetValue,
  lorasWidgetValue,
  setLorasWidgetValue,
  getCanvasWidgets: () => canvasWidgets,
  text: (key) => key,
  formatText: (key) => key,
  apiClient: {
    async loadProfile(name) {
      provenanceLoads.push(name);
      const response = provenanceLoadResponses.shift();
      if (response instanceof Error) {
        throw response;
      }
      return response;
    },
    async saveProfile(name, payload, overwrite, profile) {
      provenanceSaves.push({ name, payload, overwrite, profile });
      if (!overwrite) {
        throw profileExistsError();
      }
      return {
        profile: {
          name,
          profile_id: provenanceProfileId,
          revision: 5,
        },
      };
    },
  },
  host: {
    prompt: () => "Shared",
    confirm: () => true,
    alert(message) {
      throw new Error(`unexpected alert: ${message}`);
    },
  },
});

assert.equal(
  provenanceMutations.profileSaveStatus(provenanceNode, 1).state,
  "unsaved",
  "workflow metadata must begin unverified",
);
assert.deepEqual(provenanceLoads, []);

provenanceLoadResponses.push(new Error("profile not found"));
assert.equal(await provenanceMutations.verifyProfileProvenance(provenanceNode), 0);
assert.equal(provenanceMutations.profileSaveStatus(provenanceNode, 1).state, "unsaved");

provenanceLoadResponses.push(currentStoreProfile(conflictingProfileId, provenanceContent));
assert.equal(await provenanceMutations.verifyProfileProvenance(provenanceNode), 0);
assert.equal(
  provenanceMutations.profileSaveStatus(provenanceNode, 1).state,
  "unsaved",
  "same-name current profile with a different identity must not match",
);

provenanceLoadResponses.push(currentStoreProfile(provenanceProfileId, {
  style_prompt: "receiver content",
  loras: [],
}));
assert.equal(await provenanceMutations.verifyProfileProvenance(provenanceNode), 0);
assert.equal(
  provenanceMutations.profileSaveStatus(provenanceNode, 1).state,
  "unsaved",
  "matching identity with different current-store content must not match",
);

provenanceLoadResponses.push(currentStoreProfile(provenanceProfileId, provenanceContent));
assert.equal(await provenanceMutations.verifyProfileProvenance(provenanceNode), 1);
assert.deepEqual(provenanceMutations.profileSaveStatus(provenanceNode, 1), {
  state: "saved",
  labelKey: "profile.saved",
  savedName: "Shared",
});

const loadsBeforeOverwrite = provenanceLoads.length;
provenanceLoadResponses.push(currentStoreProfile(provenanceProfileId, provenanceContent));
await provenanceMutations.saveProfileSet(provenanceNode);
assert.equal(
  provenanceLoads.length,
  loadsBeforeOverwrite + 1,
  "provenance verification must not populate the overwrite token cache",
);
assert.deepEqual(provenanceSaves.map((call) => call.overwrite), [false, true]);
assert.deepEqual(provenanceSaves[1].profile, {
  profile_id: provenanceProfileId,
  revision: 4,
});
assert.deepEqual(provenanceSaves[0].payload.profile_data["1"], provenanceContent);
const savedProvenanceData = provenanceMutations.parseProfileData(
  findWidget(provenanceNode, "profile_data"),
);
assert.equal(savedProvenanceData["1"].saved_profile_id, provenanceProfileId);
assert.equal("revision" in savedProvenanceData["1"], false);

// A delayed check of an older workflow snapshot must not discard a newer save.
let finishVerification;
provenanceLoadResponses.push(new Promise(resolve => { finishVerification = resolve; }));
const verifying = provenanceMutations.verifyProfileProvenance(provenanceNode);
provenanceMutations.updateLoraEntry(provenanceNode, 0, { strength: 0.4 });
await provenanceMutations.saveProfileSet(provenanceNode);
finishVerification(currentStoreProfile(provenanceProfileId, provenanceContent));
await verifying;
assert.equal(provenanceMutations.profileSaveStatus(provenanceNode, 1).state, "saved");

function createWorkflowNode() {
  return {
    id: "workflow-node",
    comfyClass: "EasyUseAnimaLoraPreset",
    widgets: [
      { name: "style_prompt", value: "" },
      { name: "profile_index", value: 1 },
      { name: "profile_count", value: "2" },
      { name: "lora_name", value: "None" },
      { name: "loras", value: "[]" },
      { name: "profile_data", value: JSON.stringify({
        "1": { style_prompt: "profile-alpha", loras: [] },
        "2": { style_prompt: "profile-beta", loras: [] },
      }) },
    ],
    inputs: [],
    addInput(name, type) { this.inputs.push({ name, type }); },
    setDirtyCanvas() {},
  };
}

const workflowFindWidget = (profileNode, name) => profileNode.__easyuseAnimaHiddenWidgets?.[name]
  || profileNode.widgets.find((widget) => widget.name === name);
const workflowWidgetValue = (widget, fallback) => widget?.value ?? fallback;
const workflowSetWidgetValue = (widget, value) => {
  widget.value = value;
  widget.callback?.(value);
};
const workflowLoras = (profileNode) => JSON.parse(workflowWidgetValue(workflowFindWidget(profileNode, "loras"), "[]"));
const workflowSetLoras = (profileNode, loras) => {
  workflowSetWidgetValue(workflowFindWidget(profileNode, "loras"), JSON.stringify(loras));
};
const workflowCanvasWidgets = {
  profileVisibleRows: 2,
  ensureProfileBar() {},
  renderProfileBar() {},
  renderLoraWidgets() {},
};
const workflowMutations = createLoraPresetProfileMutations({
  findWidget: workflowFindWidget,
  widgetValue: workflowWidgetValue,
  setWidgetValue: workflowSetWidgetValue,
  lorasWidgetValue: workflowLoras,
  setLorasWidgetValue: workflowSetLoras,
  getCanvasWidgets: () => workflowCanvasWidgets,
  text: (key) => key,
  formatText: (key) => key,
  apiClient: {},
  host: { confirm: () => true },
});
function WorkflowNodeType() {}
const workflowRuntime = createLoraPresetNodeRuntime({
  nodeTypeName: "EasyUseAnimaLoraPreset",
  internalWidgetDefaults: INTERNAL_WIDGET_DEFAULTS,
  widgetIndex: WIDGET_INDEX,
  findWidget: workflowFindWidget,
  findInputEl: () => null,
  widgetValue: workflowWidgetValue,
  ensureWidgetValue(profileNode, name) {
    const widget = workflowFindWidget(profileNode, name);
    if (widget && (widget.value == null || widget.value === "")) {
      workflowSetWidgetValue(widget, INTERNAL_WIDGET_DEFAULTS[name]);
    }
  },
  resetInternalLoraSelector(profileNode) {
    workflowSetWidgetValue(workflowFindWidget(profileNode, "lora_name"), INTERNAL_WIDGET_DEFAULTS.lora_name);
  },
  normalizeSerializedWidgets() {},
  profileCount: workflowMutations.profileCount,
  selectedProfileIndex: workflowMutations.selectedProfileIndex,
  activeProfileIndex: workflowMutations.activeProfileIndex,
  wrapProfileIndex(index, count) { return ((Number(index) - 1) % count + count) % count + 1; },
  setProfileIndex: workflowMutations.setProfileIndex,
  lorasWidgetValue: workflowLoras,
  saveProfile: workflowMutations.saveProfile,
  saveCurrentProfile: workflowMutations.saveCurrentProfile,
  loadProfile: workflowMutations.loadProfile,
  invalidateProfileRequests: workflowMutations.invalidateProfileRequests,
  verifyProfileProvenance: workflowMutations.verifyProfileProvenance,
  scrollProfileBarTo: workflowMutations.scrollProfileBarTo,
  refreshLoraAvailability() {},
  canvasWidgets: workflowCanvasWidgets,
  enforceNodeLayout() {},
  requestAnimationFrame(callback) { callback(); },
});
workflowRuntime.beforeRegisterNodeDef(WorkflowNodeType, { name: "EasyUseAnimaLoraPreset" });
const workflowNode = Object.assign(new WorkflowNodeType(), createWorkflowNode());
workflowNode.onNodeCreated();
assert.equal(workflowWidgetValue(workflowFindWidget(workflowNode, "style_prompt")), "profile-alpha");
workflowMutations.addProfile(workflowNode);
assert.equal(workflowMutations.activeProfileIndex(workflowNode), 3);
workflowMutations.switchProfile(workflowNode, 1);
assert.equal(workflowWidgetValue(workflowFindWidget(workflowNode, "style_prompt")), "profile-alpha");
workflowMutations.switchProfile(workflowNode, 3);
workflowMutations.deleteProfile(workflowNode, 3);
assert.equal(workflowMutations.activeProfileIndex(workflowNode), 2);
assert.equal(workflowMutations.profileCount(workflowNode), 2);
assert.equal(workflowWidgetValue(workflowFindWidget(workflowNode, "style_prompt")), "profile-beta");

// The canvas-owned active index is authoritative even when a property-panel
// snapshot still exposes the deleted profile index.
workflowFindWidget(workflowNode, "profile_index").value = 3;
workflowNode.widgets.splice(WIDGET_INDEX.loraName, 0, {
  name: "easyuse_anima_profile_bar",
  value: null,
  serialize: false,
});
const workflowGraphPrototype = {
  serialize() {
    const widgetsValues = [];
    for (const [index, widget] of workflowNode.widgets.entries()) {
      if (widget.serialize === false) {
        continue;
      }
      widgetsValues[index] = widget.value ?? null;
    }
    const workflowNodeSnapshot = { widgets_values: widgetsValues };
    workflowNode.onSerialize(workflowNodeSnapshot);
    return workflowNodeSnapshot;
  },
};
const workflowGraph = { _nodes: [workflowNode] };
const workflowSaveSync = createLoraPresetSaveSync({
  app: { graph: workflowGraph, queuePrompt() {} },
  nodeTypeName: "EasyUseAnimaLoraPreset",
  saveCurrentProfile: workflowMutations.saveCurrentProfile,
  getGraphPrototype: () => workflowGraphPrototype,
});
workflowSaveSync.install();
const savedWorkflowNode = workflowGraphPrototype.serialize.call(workflowGraph);
assert.equal(savedWorkflowNode.widgets_values[WIDGET_INDEX.profileIndex], 2);
assert.equal(savedWorkflowNode.widgets_values[WIDGET_INDEX.profileCount], "2");
assert.equal(savedWorkflowNode.widgets_values.length, WIDGET_INDEX.profileData + 1);
const savedProfileData = JSON.parse(savedWorkflowNode.widgets_values[WIDGET_INDEX.profileData]);
assert.deepEqual(Object.keys(savedProfileData), ["1", "2"]);
assert.equal(savedProfileData["1"].style_prompt, "profile-alpha");
assert.equal(savedProfileData["2"].style_prompt, "profile-beta");

const syncCalls = [];
const graphPrototype = {
  serialize(value) {
    if (value === "throw") {
      throw new Error("serialize failure");
    }
    return { receiver: this, value };
  },
};
const graph = { _nodes: [{ comfyClass: "EasyUseAnimaLoraPreset", id: 1 }, { comfyClass: "Other", id: 2 }] };
const secondaryGraph = { _nodes: [{ comfyClass: "EasyUseAnimaLoraPreset", id: 3 }] };
const pendingResult = Promise.resolve({ queued: true });
const rejectedResult = Promise.reject(new Error("queue failure"));
const app = {
  graph,
  queuePrompt(value) {
    if (value === "throw") {
      throw new Error("queue throw");
    }
    if (value === "promise") {
      return pendingResult;
    }
    if (value === "reject") {
      return rejectedResult;
    }
    return { receiver: this, value };
  },
};
const saveSync = createLoraPresetSaveSync({
  app,
  nodeTypeName: "EasyUseAnimaLoraPreset",
  saveCurrentProfile: (profileNode) => syncCalls.push(profileNode.id),
  getGraphPrototype: () => graphPrototype,
});
saveSync.install();
saveSync.install();
const serialized = graphPrototype.serialize.call(secondaryGraph, "serialize-value");
const queued = app.queuePrompt.call(app, "queue-value");
assert.deepEqual(syncCalls, [3, 1]);
assert.strictEqual(serialized.receiver, secondaryGraph);
assert.equal(serialized.value, "serialize-value");
assert.strictEqual(queued.receiver, app);
assert.equal(queued.value, "queue-value");

const previousSerialize = graphPrototype.serialize;
let serializeWrapperThis = null;
let serializeWrapperArgs = null;
graphPrototype.serialize = function () {
  serializeWrapperThis = this;
  serializeWrapperArgs = [...arguments];
  return previousSerialize.apply(this, arguments);
};
const previousQueuePrompt = app.queuePrompt;
let queueWrapperThis = null;
let queueWrapperArgs = null;
app.queuePrompt = function () {
  queueWrapperThis = this;
  queueWrapperArgs = [...arguments];
  return previousQueuePrompt.apply(this, arguments);
};

const replacementSaveSync = createLoraPresetSaveSync({
  app,
  nodeTypeName: "EasyUseAnimaLoraPreset",
  saveCurrentProfile: (profileNode) => syncCalls.push(profileNode.id),
  getGraphPrototype: () => graphPrototype,
});
replacementSaveSync.install();
replacementSaveSync.install();
syncCalls.length = 0;
const reinstalledSerialized = graphPrototype.serialize.call(secondaryGraph, "reinstall-value");
const reinstalledQueued = app.queuePrompt.call(app, "reinstall-queue");
assert.deepEqual(syncCalls, [3, 1], "new lifecycle installation must not stack stale synchronization wrappers");
assert.strictEqual(serializeWrapperThis, secondaryGraph);
assert.deepEqual(serializeWrapperArgs, ["reinstall-value"]);
assert.strictEqual(reinstalledSerialized.receiver, secondaryGraph);
assert.strictEqual(queueWrapperThis, app);
assert.deepEqual(queueWrapperArgs, ["reinstall-queue"]);
assert.strictEqual(reinstalledQueued.receiver, app);

assert.throws(() => graphPrototype.serialize.call(secondaryGraph, "throw"), /serialize failure/);
assert.throws(() => app.queuePrompt.call(app, "throw"), /queue throw/);
const returnedPromise = app.queuePrompt.call(app, "promise");
assert.strictEqual(returnedPromise, pendingResult);
assert.deepEqual(await returnedPromise, { queued: true });
const returnedRejection = app.queuePrompt.call(app, "reject");
assert.strictEqual(returnedRejection, rejectedResult);
await assert.rejects(returnedRejection, /queue failure/);

const lateSyncCalls = [];
const lateGraphPrototype = {
  serialize(value) {
    return { receiver: this, value };
  },
};
const lateOriginalSerialize = lateGraphPrototype.serialize;
const lateGraph = {
  _nodes: [{ comfyClass: "EasyUseAnimaLoraPreset", id: 10 }],
};
const lateApp = {
  graph: lateGraph,
  queuePrompt(value) {
    return { receiver: this, value };
  },
};
const lateOriginalQueuePrompt = lateApp.queuePrompt;
let availableGraphPrototype;
const lateSaveSync = createLoraPresetSaveSync({
  app: lateApp,
  nodeTypeName: "EasyUseAnimaLoraPreset",
  saveCurrentProfile: (profileNode) => lateSyncCalls.push(profileNode.id),
  getGraphPrototype: () => availableGraphPrototype,
});
assert.equal(lateSaveSync.install(), true);
assert.strictEqual(
  lateGraphPrototype.serialize,
  lateOriginalSerialize,
  "an unavailable graph prototype must not create a placeholder serialize wrapper",
);
assert.equal(lateApp.queuePrompt.call(lateApp, "queue-before-graph").value, "queue-before-graph");
assert.deepEqual(lateSyncCalls, [10]);

lateSyncCalls.length = 0;
availableGraphPrototype = lateGraphPrototype;
assert.equal(
  lateSaveSync.install(),
  true,
  "a later graph prototype must replace the queue-only lease and add serialize synchronization",
);
const lateSerialized = lateGraphPrototype.serialize.call(lateGraph, "serialize-after-graph");
assert.strictEqual(lateSerialized.receiver, lateGraph);
assert.equal(lateSerialized.value, "serialize-after-graph");
assert.deepEqual(lateSyncCalls, [10]);
lateSyncCalls.length = 0;
assert.equal(lateApp.queuePrompt.call(lateApp, "queue-after-graph").value, "queue-after-graph");
assert.deepEqual(lateSyncCalls, [10], "lease replacement must not stack queue synchronization");

assert.equal(lateSaveSync.dispose(), true);
assert.strictEqual(lateGraphPrototype.serialize, lateOriginalSerialize);
assert.strictEqual(lateApp.queuePrompt, lateOriginalQueuePrompt);
assert.equal(lateSaveSync.dispose(), false);

console.log("LoRA profile mutation and save-sync smoke passed");
