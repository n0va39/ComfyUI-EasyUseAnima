// @ts-check

// @ts-expect-error ComfyUI provides this host module at runtime.
import { app } from "../../../scripts/app.js";
// @ts-expect-error ComfyUI provides this host module at runtime.
import { api } from "../../../scripts/api.js";
import { createSnapRefPanel } from "./snapref/panel.js";
import { MIN_HEIGHT, MIN_WIDTH } from "./snapref/style.js";

const panels = new WeakMap();

function mount(node, serialized) {
  const storage = node.widgets?.find(item => item.name === "settings_json");
  if (!storage) return;
  node.serialize_widgets = true;
  storage.hidden = true;
  storage.serialize = true;
  storage.options ||= {};
  storage.options.hidden = true;
  storage.draw = () => {};
  storage.computeSize = () => [0, 0];
  storage.computeLayoutSize = () => ({ minHeight: 0, height: 0 });
  const input = node.inputs?.findIndex(slot => slot.name === "settings_json");
  if (input >= 0 && node.inputs[input].link == null) node.removeInput(input);

  let panel = panels.get(node);
  if (!panel) {
    const onStorageChange = storage.callback;
    panel = createSnapRefPanel(node, api, settings => {
      const value = JSON.stringify(settings);
      if (storage.value === value) return;
      storage.value = value;
      onStorageChange?.call(storage, value);
      node.setDirtyCanvas?.(true, true);
    });
    panels.set(node, panel);
    // API imports set the widget value and call its callback after node creation.
    storage.callback = function (value, ...args) {
      const result = onStorageChange?.call(this, value, ...args);
      panels.get(node)?.configure(value);
      return result;
    };
    node.minWidth = MIN_WIDTH;
    let widget;
    const chromeHeight = () => Math.max(widget?.last_y || 0, widget?.y || 0) + 12;
    const height = () => Math.max(MIN_HEIGHT, node.size[1] - chromeHeight());
    widget = node.addDOMWidget("snapref_panel", "EasyAnimaSnapRefPanel", panel.root, {
      serialize: false, hideOnZoom: false, getMinHeight: () => MIN_HEIGHT, getHeight: height,
    });
    widget.computeLayoutSize = () => ({
      minHeight: MIN_HEIGHT, minWidth: MIN_WIDTH - 18, height: height(),
    });
    requestAnimationFrame(() => {
      if (!panels.has(node)) return;
      const [w, h] = node.size;
      if (w < MIN_WIDTH || h < MIN_HEIGHT + chromeHeight()) {
        node.setSize([w < MIN_WIDTH ? 414 : w, Math.max(h, MIN_HEIGHT + chromeHeight())]);
      }
    });
  }
  panel.configure(serialized?.widgets_values?.[0] ?? storage.value);
}

app.registerExtension({
  name: "easyuse-anima.snapref",
  beforeRegisterNodeDef(nodeType, nodeData) {
    if (nodeData.name !== "EasyAnimaSnapRefHook") return;
    const proto = nodeType.prototype;
    const { onNodeCreated, onConfigure, onSerialize, onConnectionsChange, onRemoved } = proto;
    proto.onNodeCreated = function () {
      const result = onNodeCreated?.apply(this, arguments);
      mount(this, null);
      return result;
    };
    proto.onConfigure = function (serialized) {
      const result = onConfigure?.apply(this, arguments);
      mount(this, serialized);
      return result;
    };
    proto.onSerialize = function (serialized) {
      const result = onSerialize?.apply(this, arguments);
      const storage = this.widgets?.find(item => item.name === "settings_json");
      if (storage) serialized.widgets_values = [storage.value];
      return result;
    };
    proto.onConnectionsChange = function () {
      const result = onConnectionsChange?.apply(this, arguments);
      queueMicrotask(() => panels.get(this)?.renderReferences());
      return result;
    };
    proto.onRemoved = function () {
      panels.get(this)?.dispose();
      panels.delete(this);
      return onRemoved?.apply(this, arguments);
    };
  },
});
