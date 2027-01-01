// @ts-check

// @ts-expect-error ComfyUI provides this host module at runtime.
import { app } from "../../../scripts/app.js";
// @ts-expect-error ComfyUI provides this host module at runtime.
import { api } from "../../../scripts/api.js";
import { easyuseAnimaIsKorean, easyuseAnimaWatchLocale } from "./easyuse_anima_i18n.js";
import { openMaskEditor, readSnapshot } from "./aio/inpaint_editor.js";

const EDITOR = "EasyUseAnimaAIOInpaint";
const GENERATOR = "EasyUseAnimaAIOGenerator";
const panels = new WeakMap();
const generators = new WeakSet();
const t = (en, ko) => easyuseAnimaIsKorean() ? ko : en;
const widget = (node, name) => node.widgets?.find(item => item.name === name);
const linked = (node, name) => node.inputs?.some(input => input.name === name && input.link != null);

function title(data) {
  const stage = data.stage === "highres" ? t("Highres", "고해상도") : t("First pass", "1차 생성");
  return stage + " · " + data.width + " × " + data.height;
}

function write(node, storage, value, mode = null) {
  const graph = node.graph;
  graph?.beforeChange?.();
  try {
    storage.value = value;
    storage.callback?.(value);
    if (mode) {
      mode.value = "inpaint";
      mode.callback?.(mode.value);
    }
    node.setDirtyCanvas?.(true, true);
    panels.get(node)?.refresh();
  } finally {
    graph?.afterChange?.();
  }
}

function mount(node) {
  const storage = widget(node, "snapshot");
  const mode = widget(node, "mode");
  if (!storage || !mode) return;
  node.serialize_widgets = true;
  storage.hidden = storage.serialize = true;
  storage.options ||= {};
  storage.options.hidden = storage.options.serialize = true;
  storage.draw = () => {};
  storage.computeSize = () => [0, 0];
  storage.computeLayoutSize = () => ({ minHeight: 0, height: 0 });
  if (storage.inputEl) {
    storage.inputEl.style.display = "none";
    storage.inputEl.tabIndex = -1;
  }
  if (panels.has(node)) {
    panels.get(node).refresh();
    return;
  }
  const root = document.createElement("div");
  root.style.cssText = "display:flex;align-items:center;gap:10px;padding:0 8px;height:64px;box-sizing:border-box;";
  const edit = document.createElement("button");
  edit.type = "button";
  edit.style.cssText = "flex:none;padding:8px;border-radius:7px;color:white;background:#2659b6;border:1px solid #4785ee;cursor:pointer;";
  const info = document.createElement("span");
  info.style.cssText = "font-size:12px;line-height:15px;overflow-wrap:anywhere;color:var(--input-text,#ddd)";
  info.setAttribute("role", "status");
  root.append(edit, info);
  root.onpointerdown = event => event.stopPropagation();
  const panel = node.addDOMWidget("edit_mask", "EasyAnimaMaskEditor", root, {
    serialize: false, hideOnZoom: false, getMinHeight: () => 64, getHeight: () => 64,
  });
  panel.computeLayoutSize = () => ({ minHeight: 64, height: 64, minWidth: 285 });

  let dialog;
  let captureKey = "";
  // The execution key belongs to this mounted node. Never restore it from a workflow.
  storage.serializeValue = () => {
    if (!String(mode.value).startsWith("capture_")) return storage.value;
    captureKey ||= crypto.getRandomValues(new Uint32Array(4)).join("-");
    return JSON.stringify({ capture_key: captureKey });
  };
  function current() {
    const snapshot = readSnapshot(storage.value);
    return snapshot && String(snapshot.editor_id).split(":").at(-1) === String(node.id) ? snapshot : null;
  }
  function refresh() {
    const snapshot = current();
    edit.textContent = t("Edit mask", "마스크 편집");
    edit.disabled = !snapshot || mode.value === "external";
    edit.style.opacity = edit.disabled ? "0.5" : "1";
    if (mode.value === "external") {
      info.textContent = t("Paint in Load Image → Mask Editor.", "Load Image의 Mask Editor에서 칠하세요.");
    } else if (!snapshot) {
      info.textContent = t("Choose a capture mode and run once.", "캡처 모드를 선택하고 한 번 실행하세요.");
    } else {
      const hint = mode.value === "continue" ? t("Continue unchanged", "원본 그대로 진행")
        : linked(node, "mask") ? t("External MASK connected", "외부 MASK 연결됨")
        : mode.value === "inpaint" ? snapshot.strokes.length + t(" strokes", "획")
        : t("Edit or select continue", "편집 또는 continue 선택");
      info.textContent = title(snapshot) + " · " + hint;
    }
  }
  edit.onclick = () => {
    const snapshot = current();
    if (!snapshot || dialog?.open) return;
    const graph = node.graph;
    const original = storage.value;
    const { filename, subfolder } = snapshot.preview;
    dialog = openMaskEditor({
      snapshot, title: title(snapshot), t, inverted: !!widget(node, "invert_mask")?.value,
      previewURL: api.apiURL("/view?" + new URLSearchParams({ filename, subfolder, type: "temp" })),
      save(strokes) {
        if (!graph || graph !== node.graph || storage.value !== original || !panels.has(node)
            || !current() || linked(node, "snapshot") || linked(node, "mode")) {
          return t("Check the snapshot and mode, then reopen.", "캡처와 모드 연결을 확인하고 다시 여세요.");
        }
        if (linked(node, "mask") && strokes.length) {
          return t("Disconnect MASK to paint, or clear strokes to use MASK.", "직접 칠하려면 MASK를 끊고, MASK를 쓰려면 획을 초기화하세요.");
        }
        if (!linked(node, "mask") && !strokes.some(stroke => !stroke.erase)) {
          return t("Paint a region before applying.", "편집할 부분을 먼저 칠하세요.");
        }
        write(node, storage, JSON.stringify({ ...snapshot, strokes }), mode);
        return "";
      },
    });
  };
  const stopWatching = easyuseAnimaWatchLocale(refresh);
  const previous = mode.callback;
  mode.callback = function (...args) {
    const result = previous?.apply(this, args);
    refresh();
    return result;
  };
  panels.set(node, {
    refresh,
    reconfigure() {
      captureKey = "";
      dialog?.close();
      refresh();
    },
    capture(payload) {
      if (!captureKey || payload.capture_key !== captureKey || linked(node, "snapshot")
          || mode.value !== "capture_" + payload.stage) return;
      const value = JSON.stringify({ ...payload, strokes: [] });
      if (!readSnapshot(value)) return;
      captureKey = "";
      dialog?.close();
      write(node, storage, value);
    },
    dispose() {
      dialog?.close();
      stopWatching();
      mode.callback = previous;
      panels.delete(node);
    },
  });
  refresh();
}

function receiveCapture(generator, message) {
  const payload = message?.easyuse_anima_edit?.[0];
  if (!payload || !generator.graph) return;
  const index = generator.inputs?.findIndex(input => input.name === "inpaint" && input.link != null);
  if (!(index >= 0)) return;
  const editor = generator.getInputNode(index);
  if (editor?.graph !== generator.graph || (editor.comfyClass ?? editor.type) !== EDITOR
      || String(payload.editor_id).split(":").at(-1) !== String(editor.id)) return;
  panels.get(editor)?.capture(payload);
}

app.registerExtension({
  name: "easyuse-anima.inpaint",
  nodeCreated(node) {
    // Wrap the finished instance so AiO's own onExecuted always runs first.
    if ((node.comfyClass ?? node.type) !== GENERATOR || generators.has(node)) return;
    generators.add(node);
    const previous = node.onExecuted;
    node.onExecuted = function (message) {
      const result = previous?.apply(this, arguments);
      receiveCapture(this, message);
      return result;
    };
  },
  beforeRegisterNodeDef(nodeType, data) {
    if (data.name !== EDITOR) return;
    const proto = nodeType.prototype;
    const { onNodeCreated, onConfigure, onSerialize, onConnectionsChange, onRemoved } = proto;
    proto.onNodeCreated = function () {
      const result = onNodeCreated?.apply(this, arguments);
      mount(this);
      return result;
    };
    proto.onConfigure = function (serialized) {
      const result = onConfigure?.apply(this, arguments);
      const storage = widget(this, "snapshot");
      const value = serialized?.widgets_values?.[this.widgets?.indexOf(storage)];
      if (storage && typeof value === "string") storage.value = value;
      mount(this);
      panels.get(this)?.reconfigure();
      return result;
    };
    proto.onSerialize = function (serialized) {
      const result = onSerialize?.apply(this, arguments);
      const storage = widget(this, "snapshot");
      if (storage && Array.isArray(serialized.widgets_values)) {
        serialized.widgets_values[this.widgets.indexOf(storage)] = storage.value;
      }
      return result;
    };
    proto.onConnectionsChange = function () {
      const result = onConnectionsChange?.apply(this, arguments);
      queueMicrotask(() => panels.get(this)?.refresh());
      return result;
    };
    proto.onRemoved = function () {
      panels.get(this)?.dispose();
      return onRemoved?.apply(this, arguments);
    };
  },
});
