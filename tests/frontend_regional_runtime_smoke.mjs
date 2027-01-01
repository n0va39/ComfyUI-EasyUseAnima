import { readFileSync } from "node:fs";

function dataModule(relativePath, replacements = {}) {
  let source = readFileSync(new URL(relativePath, import.meta.url), "utf8");
  for (const [specifier, replacement] of Object.entries(replacements)) {
    source = source.replaceAll(`"${specifier}"`, `"${replacement}"`);
  }
  return `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

let nextFrame = 1;
const frames = new Map();
const cancelledFrames = new Set();
globalThis.requestAnimationFrame = (callback) => {
  const id = nextFrame++;
  frames.set(id, callback);
  return id;
};
globalThis.cancelAnimationFrame = (id) => {
  cancelledFrames.add(id);
  frames.delete(id);
};

function flushFrames() {
  const queued = [...frames.entries()];
  frames.clear();
  for (const [, callback] of queued) {
    callback();
  }
}

const constantsUrl = dataModule("../web/js/prompt_studio/regional/constants.js");
const wildcardSeedContractUrl = dataModule(
  "../web/js/prompt_studio/wildcard_seed_contract.js",
);
const wildcardSeedHistoryUrl = dataModule(
  "../web/js/prompt_studio/wildcard_seed_history.js",
  { "./wildcard_seed_contract.js": wildcardSeedContractUrl },
);
const maskGeometryUrl = dataModule("../web/js/prompt_studio/regional/mask_geometry.js");
const resolutionUrl = dataModule("../web/js/prompt_studio/regional/resolution.js", {
  "./constants.js": constantsUrl,
});
const schemaUrl = dataModule("../web/js/prompt_studio/regional/schema.js", {
  "./constants.js": constantsUrl,
  "./mask_geometry.js": maskGeometryUrl,
  "./resolution.js": resolutionUrl,
});
const serializationUrl = dataModule("../web/js/prompt_studio/regional/serialization.js", {
  "./constants.js": constantsUrl,
  "./schema.js": schemaUrl,
});
const autocompleteEntryLifecycleUrl = dataModule(
  "../web/js/autocomplete/entry_lifecycle.js",
);
const hostHookRegistryUrl = dataModule(
  "../web/js/lifecycle/host_hook_registry.js",
);
const lifecycleUrl = dataModule("../web/js/prompt_studio/regional/lifecycle.js");
const layoutUrl = dataModule("../web/js/prompt_studio/regional/layout.js", {
  "./lifecycle.js": lifecycleUrl,
});
const extensionUrl = dataModule("../web/js/prompt_studio/regional/extension.js", {
  "./constants.js": constantsUrl,
  "./lifecycle.js": lifecycleUrl,
  "./layout.js": layoutUrl,
  "../../autocomplete/entry_lifecycle.js": autocompleteEntryLifecycleUrl,
  "../../lifecycle/host_hook_registry.js": hostHookRegistryUrl,
});
const nodeHookConstantsUrl = `data:text/javascript;base64,${Buffer.from(`
  export const NODE_TYPE = "EasyUseAnimaPromptStudio";
  export const ADVANCED_NODE_TYPE = "EasyUseAnimaPromptStudioAdvanced";
  export const ADVANCED_LORA_NODE_TYPE = "EasyUseAnimaPromptStudioAdvancedLora";
  export const ADVANCED_V2_NODE_TYPE = "EasyUseAnimaPromptStudioAdvancedV2";
  export const EXTEND_NODE_TYPE = "EasyUseAnimaPromptStudioExtend";
  export const WILDCARD_LORA_NODE_TYPE = "EasyUseAnimaWildcardLora";
  export const WILDCARD_NODE_TYPE = "EasyUseAnimaWildcard";
`).toString("base64")}`;
const nodeHooksUrl = dataModule("../web/js/prompt_studio/node_hooks.js", {
  "./constants.js": nodeHookConstantsUrl,
  "../lifecycle/host_hook_registry.js": hostHookRegistryUrl,
});
const regionalRuntimeUrl = dataModule("../web/js/prompt_studio/regional/runtime.js", {
  "./constants.js": constantsUrl,
  "./resolution.js": resolutionUrl,
  "./schema.js": schemaUrl,
  "./serialization.js": serializationUrl,
  "../wildcard_seed_history.js": wildcardSeedHistoryUrl,
});
const fieldEditorUrl = dataModule("../web/js/prompt_studio/regional/field_editor.js", {
  "./canvas_editor.js": "data:text/javascript,export function canvasLauncher(){} export function openRegionalCanvas(){} export function regionalTargets(){}",
  "./constants.js": constantsUrl,
  "./resolution.js": resolutionUrl,
  "./schema.js": schemaUrl,
  "./lifecycle.js": lifecycleUrl,
  "../wildcard_seed_contract.js": wildcardSeedContractUrl,
  "../wildcard_seed_history.js": wildcardSeedHistoryUrl,
  "../../autocomplete/entry_lifecycle.js": autocompleteEntryLifecycleUrl,
});

const lifecycle = await import(lifecycleUrl);
const extension = await import(extensionUrl);
const nodeHooks = await import(nodeHooksUrl);
const fieldEditor = await import(fieldEditorUrl);
const regionalRuntimeModule = await import(regionalRuntimeUrl);

const lifecycleNode = {};
lifecycle.activateRegionalNodeLifecycle(lifecycleNode);
let frameRuns = 0;
const originalFrame = lifecycle.scheduleRegionalNodeFrame(
  lifecycleNode,
  "layout",
  () => { frameRuns += 1; },
);
assert(
  lifecycle.scheduleRegionalNodeFrame(lifecycleNode, "layout", () => {}) === originalFrame,
  "A duplicate node frame was scheduled",
);
const replacementFrame = lifecycle.scheduleRegionalNodeFrame(
  lifecycleNode,
  "layout",
  () => { frameRuns += 10; },
  { replace: true },
);
assert(replacementFrame !== originalFrame, "A replaced node frame kept the stale id");
assert(cancelledFrames.has(originalFrame), "Replacing a node frame did not cancel the stale callback");

let cleanupRuns = 0;
lifecycle.setRegionalNodeCleanup(lifecycleNode, "popover", () => { cleanupRuns += 1; });
lifecycle.setRegionalNodeCleanup(lifecycleNode, "popover", () => { cleanupRuns += 10; });
assert(cleanupRuns === 1, "Replacing a node resource did not clean the previous resource");
lifecycle.disposeRegionalNodeLifecycle(lifecycleNode);
assert(cleanupRuns === 11, "Node removal did not run the current resource cleanup");
assert(cancelledFrames.has(replacementFrame), "Node removal did not cancel its animation frame");
flushFrames();
assert(frameRuns === 0, "A disposed node callback ran after removal");
assert(
  lifecycle.scheduleRegionalNodeFrame(lifecycleNode, "late", () => {}) === 0,
  "A disposed node accepted a new animation frame",
);

const fields = [
  { id: "p1", pane: "positive" },
  { id: "n1", pane: "negative" },
  { id: "p2", pane: "positive" },
  { id: "n2", pane: "negative" },
];
assert(
  fieldEditor.moveRegionalFieldInPane(fields, "p2", -1),
  "Regional field did not move within its pane",
);
assert(fields.map((field) => field.id).join(",") === "p2,n1,p1,n2", "Field move crossed pane identity");
assert(
  !fieldEditor.moveRegionalFieldInPane(fields, "p2", -1),
  "First field moved past its pane boundary",
);

const originalThis = [];
const returns = {
  created: Symbol("created"),
  configured: Symbol("configured"),
  resized: Symbol("resized"),
  connected: Symbol("connected"),
  serialized: Symbol("serialized"),
  executed: Symbol("executed"),
  removed: Symbol("removed"),
};
function RegionalNodeType() {}
for (const [name, value] of Object.entries({
  onNodeCreated: returns.created,
  onConfigure: returns.configured,
  onResize: returns.resized,
  onConnectionsChange: returns.connected,
  onSerialize: returns.serialized,
  onExecuted: returns.executed,
  onRemoved: returns.removed,
})) {
  RegionalNodeType.prototype[name] = function () {
    originalThis.push([name, this]);
    return value;
  };
}

const hookCalls = [];
const hooks = {
  applyRegionalExecutedInputs: (node) => hookCalls.push(["executed", node]),
  captureRegionalConfigure: (node) => hookCalls.push(["configure", node]),
  disposeRegionalNode: (node) => {
    hookCalls.push(["dispose", node]);
    lifecycle.disposeRegionalNodeLifecycle(node);
  },
  pruneDisconnectedRegionalFieldInputValues: (node) => hookCalls.push(["prune", node]),
  removeRegionalInternalInputSockets: (node) => hookCalls.push(["remove-inputs", node]),
  renderRegionalEditor: (node) => hookCalls.push(["render", node]),
  scheduleHookRegionalNode: (node) => hookCalls.push(["hook", node]),
  scheduleRegionalLayout: (node) => hookCalls.push(["layout", node]),
  syncRegionalValues: (node) => hookCalls.push(["serialize", node]),
};
assert(extension.registerRegionalNodeHooks(RegionalNodeType, hooks), "Regional hooks were not installed");
assert(!extension.registerRegionalNodeHooks(RegionalNodeType, hooks), "Regional hooks installed twice");

const node = new RegionalNodeType();
lifecycle.activateRegionalNodeLifecycle(node);
assert(node.onNodeCreated() === returns.created, "onNodeCreated return value changed");
assert(node.onConfigure({}) === returns.configured, "onConfigure return value changed");
assert(node.onResize([640, 900]) === returns.resized, "onResize return value changed");
assert(node.onConnectionsChange() === returns.connected, "onConnectionsChange return value changed");
assert(node.onSerialize({}) === returns.serialized, "onSerialize return value changed");
assert(node.onExecuted({}) === returns.executed, "onExecuted return value changed");
assert(node.onRemoved() === returns.removed, "onRemoved return value changed");
assert(originalThis.every(([, value]) => value === node), "A Regional wrapper changed original this");
flushFrames();
assert(!hookCalls.some(([name]) => name === "render"), "Connection callback ran after node removal");
assert(hookCalls.filter(([name]) => name === "dispose").length === 1, "Node removal cleanup count changed");

const runtimeApp = {
  graph: {
    links: {},
    setDirtyCanvas() {},
  },
};
let regionalDirtyCount = 0;
const regionalRuntime = regionalRuntimeModule.createRegionalRuntime(runtimeApp, {
  markNodeDirty: () => { regionalDirtyCount += 1; },
});
const guardedNode = {
  widgets: [
    { name: "regional_fields", value: "[]" },
    { name: "regional_config", value: "{}" },
    { name: "resolution_bucket", value: "1024" },
    { name: "resolution_size", value: "1024 * 1024 (1:1)" },
    { name: "resolution_custom_width", value: 1024 },
    { name: "resolution_custom_height", value: 1024 },
    { name: "wildcard_mode", value: "고정" },
    { name: "wildcard_seed", value: 30 },
    { name: "wildcard_seed_after_generate", value: "fixed" },
  ],
  inputs: [],
  properties: {},
  addInput(name, type) {
    this.inputs.push({ name, type, link: null });
  },
  removeInput(index) {
    this.inputs.splice(index, 1);
  },
  setDirtyCanvas() {},
};
const executedPayload = {
  prompt_studio_regional: [{
    regional_fields: [{
      id: "p1",
      pane: "positive",
      type: "general",
      label: "General",
      text: "queued field",
      enabled: true,
    }],
    regional_config: { masks: [], next_mask_id: 1 },
    field_inputs: { field_p1: "linked field" },
    wildcard_mode: "일반 채우기",
    wildcard_execution_seed: 7,
    wildcard_seed: 8,
    wildcard_seed_after_generate: "randomize",
  }],
};
assert(
  regionalRuntime.applyRegionalExecutedInputs(guardedNode, executedPayload),
  "Regional executed payload was not applied",
);
assert(
  regionalRuntime.findWidget(guardedNode, "wildcard_seed").value === 8,
  "The backend next seed was not applied",
);
assert(
  regionalRuntime.findWidget(guardedNode, "wildcard_mode").value === "일반 채우기",
  "Regional executed mode was blocked with the stale seed",
);
assert(
  regionalRuntime.findWidget(guardedNode, "wildcard_seed_after_generate").value === "randomize",
  "Regional executed control was blocked with the stale seed",
);
assert(
  guardedNode.__easyuseAnimaRegionalFieldInputValues.field_p1 === "linked field",
  "Regional executed field inputs were blocked with the stale seed",
);
assert(
  JSON.parse(guardedNode.properties.easyuse_anima_previous_wildcard_execution).seed === 7,
  "Regional history did not store the backend execution seed",
);
assert(
  regionalDirtyCount === 1,
  "Regional history publication did not dirty the workflow once",
);

regionalRuntime.writeRegionalConfig(guardedNode, { version: 2, masks: [], next_mask_id: 5 });
regionalRuntime.writeRegionalFields(guardedNode, [{ id: "p1", text: "__sky__", mask_ids: [4] }]);
regionalRuntime.applyRegionalExecutedInputs(guardedNode, {
  prompt_studio_regional: [{ ...executedPayload.prompt_studio_regional[0], executed_texts: { p1: "blue sky" } }],
});
assert(guardedNode.__easyuseAnimaRegionalLastTexts.p1 === "blue sky", "Lost the last evaluated text");
assert(guardedNode.__easyuseAnimaRegionalConfig.version === 2, "Old execution reverted the canvas");
assert(guardedNode.__easyuseAnimaRegionalFields[0].text === "__sky__", "Executed STRING replaced source");
assert(guardedNode.__easyuseAnimaRegionalFields[0].mask_ids[0] === 4, "Execution reset assignments");

function ConditioningNodeType() {}
const conditioningReturn = Symbol("conditioning");
ConditioningNodeType.prototype.onNodeCreated = function () { return conditioningReturn; };
let conditioningRepairs = 0;
assert(
  extension.registerRegionalConditioningNodeHooks(
    ConditioningNodeType,
    () => { conditioningRepairs += 1; },
  ),
  "Conditioning hooks were not installed",
);
assert(
  new ConditioningNodeType().onNodeCreated() === conditioningReturn,
  "Conditioning hook return value changed",
);
assert(conditioningRepairs === 1, "Conditioning repair hook did not run once");
assert(
  !extension.registerRegionalConditioningNodeHooks(ConditioningNodeType, () => {}),
  "Conditioning hooks installed twice",
);

class Graph {
  serialize(value) {
    return { owner: this, value };
  }
}
globalThis.LGraph = Graph;
const app = {
  graph: new Graph(),
  queuePrompt(value) {
    return { owner: this, value };
  },
};
const originalSerialize = Graph.prototype.serialize;
const originalQueuePrompt = app.queuePrompt;
const syncOrder = [];
const disposeAdvanced = nodeHooks.installAdvancedSaveSync(
  app,
  () => { syncOrder.push("advanced"); },
);
const installedSerialize = Graph.prototype.serialize;
const installedQueuePrompt = app.queuePrompt;
const disposeAdvancedDuplicate = nodeHooks.installAdvancedSaveSync(
  app,
  () => { syncOrder.push("advanced-duplicate"); },
);
const disposeRegional = extension.installRegionalSaveSync(
  app,
  () => { syncOrder.push("regional"); },
);
const disposeRegionalDuplicate = extension.installRegionalSaveSync(
  app,
  () => { syncOrder.push("regional-duplicate"); },
);
assert(disposeAdvancedDuplicate() === false, "Advanced duplicate setup owned a callback");
assert(disposeRegionalDuplicate() === false, "Regional duplicate setup owned a callback");
assert(Graph.prototype.serialize === installedSerialize, "Prompt Studio stacked serialize wrappers");
assert(app.queuePrompt === installedQueuePrompt, "Prompt Studio stacked queue wrappers");
const graphResult = app.graph.serialize("save");
const queueResult = app.queuePrompt("queue");
assert(graphResult.owner === app.graph && graphResult.value === "save", "Graph serialize context or return changed");
assert(queueResult.owner === app && queueResult.value === "queue", "queuePrompt context or return changed");
assert(
  syncOrder.join(",") === "regional,advanced,regional,advanced",
  `Prompt Studio callback order changed: ${syncOrder.join(",")}`,
);

syncOrder.length = 0;
assert(disposeRegional() === true, "Regional disposer did not release its callbacks");
app.graph.serialize("advanced-only");
app.queuePrompt("advanced-only");
assert(syncOrder.join(",") === "advanced,advanced", "Regional disposer removed another owner");
assert(Graph.prototype.serialize === installedSerialize, "Serialize restored before the last owner left");
assert(app.queuePrompt === installedQueuePrompt, "Queue restored before the last owner left");
assert(disposeAdvanced() === true, "Advanced disposer did not release its callbacks");
assert(Graph.prototype.serialize === originalSerialize, "Last serialize owner did not restore the original");
assert(app.queuePrompt === originalQueuePrompt, "Last queue owner did not restore the original");

{
  const lifecycleOrder = [];
  const regionalNode = { type: "EasyUseAnimaPromptStudioRegional" };
  const lifecycleApp = {
    graph: Object.assign(new Graph(), { _nodes: [regionalNode] }),
    queuePrompt(value) {
      return value;
    },
  };
  const lifecycleOriginalSerialize = Graph.prototype.serialize;
  const lifecycleOriginalQueue = lifecycleApp.queuePrompt;
  const createRuntime = (label) => ({
    ensureRegionalWidgetValues() {},
    hideRegionalInternalWidgets() {},
    isRegionalNode: (node) => node === regionalNode,
    removeRegionalInternalInputSockets() {},
    setRegionalWidgetValue: () => true,
    syncRegionalValues: () => lifecycleOrder.push(label),
  });
  const createExtension = (label) => extension.createRegionalExtensionRuntime(
    lifecycleApp,
    createRuntime(label),
    {},
    {
      collectRegionalEditorFields: () => [],
      renderRegionalEditor() {},
    },
    {
      ensureRegionalStyle() {},
      installRegionalAdapter() {},
    },
  );

  const firstExtension = createExtension("first");
  function FirstRuntimeRegionalNodeType() {}
  await firstExtension.beforeRegisterNodeDef(FirstRuntimeRegionalNodeType, {
    name: "EasyUseAnimaPromptStudioRegional",
  });
  const oldWrappedNode = Object.assign(new FirstRuntimeRegionalNodeType(), {
    graph: lifecycleApp.graph,
    __easyuseAnimaRegionalEditorEl: {},
  });
  await firstExtension.setup();
  const firstSerializeWrapper = Graph.prototype.serialize;
  const firstQueueWrapper = lifecycleApp.queuePrompt;
  await firstExtension.setup();
  assert(Graph.prototype.serialize === firstSerializeWrapper, "Regional setup twice stacked serialize");
  assert(lifecycleApp.queuePrompt === firstQueueWrapper, "Regional setup twice stacked queuePrompt");
  lifecycleApp.graph.serialize("first");
  lifecycleApp.queuePrompt("first");
  assert(lifecycleOrder.join(",") === "first,first", "Regional setup twice duplicated callbacks");

  lifecycleOrder.length = 0;
  const secondExtension = createExtension("second");
  await secondExtension.setup();
  await secondExtension.beforeRegisterNodeDef(FirstRuntimeRegionalNodeType, {
    name: "EasyUseAnimaPromptStudioRegional",
  });
  lifecycleApp.graph.serialize("second");
  lifecycleApp.queuePrompt("second");
  assert(
    lifecycleOrder.join(",") === "second,second",
    `Regional runtime replacement kept a stale closure: ${lifecycleOrder.join(",")}`,
  );
  assert(firstExtension.dispose() === false, "A stale Regional runtime released the new hooks");
  oldWrappedNode.onNodeCreated();
  flushFrames();
  lifecycleOrder.length = 0;
  lifecycleApp.queuePrompt("second-after-old-node-hook");
  assert(
    lifecycleOrder.join(",") === "second",
    "An old Regional node wrapper reclaimed the superseded runtime hook lease",
  );
  assert(secondExtension.dispose() === true, "Current Regional runtime did not release its hooks");
  assert(Graph.prototype.serialize === lifecycleOriginalSerialize, "Regional dispose kept serialize wrapped");
  assert(lifecycleApp.queuePrompt === lifecycleOriginalQueue, "Regional dispose kept queuePrompt wrapped");

  lifecycleOrder.length = 0;
  const thirdExtension = createExtension("third");
  await thirdExtension.setup();
  lifecycleApp.graph.serialize("third");
  lifecycleApp.queuePrompt("third");
  assert(
    lifecycleOrder.join(",") === "third,third",
    "A fresh Regional runtime did not install its new callback closure",
  );
  assert(thirdExtension.dispose() === true);
  assert(Graph.prototype.serialize === lifecycleOriginalSerialize);
  assert(lifecycleApp.queuePrompt === lifecycleOriginalQueue);
}

delete globalThis.LGraph;
let prematureGraphReads = 0;
const setupApp = {
  get graph() {
    prematureGraphReads += 1;
    throw new Error("graph is not initialized");
  },
  queuePrompt() {
    return "queued";
  },
};
const disposeSetup = extension.installRegionalSaveSync(setupApp, () => {});
assert(prematureGraphReads === 0, "Save sync read app.graph during extension setup");
assert(setupApp.queuePrompt() === "queued", "Setup queue wrapper changed return value");
assert(disposeSetup() === true, "Setup queue callback was not disposable");

console.log("Regional runtime lifecycle smoke passed.");
