// @ts-check

import { createAreaEditor } from "../area/editor.js";
import { button, el, input, renderTargets, unsupported } from "../area/controls.js";
import { createInspector } from "../area/inspector.js";
import { regionChoices, setTarget } from "../area/targets.js";
import { clearRegionalNodeCleanup, setRegionalNodeCleanup } from "./lifecycle.js";
import { canvasDraft, addLayer, addLayerField, removeLayer } from "./canvas_model.js";
import { canvasPainter, canvasSurface } from "./canvas_paint.js";
import { validCanvasLayers } from "./schema.js";
import { drawingTools } from "./canvas_tools.js";
import { canvasText as t } from "../area/text.js";

export function regionalTargets(field, config, save) {
  const row = el("div");
  const choices = regionChoices(config.masks);
  const local = { ...field, mask_ids: [...field.mask_ids] };
  row.dataset.role = "mask_ids";
  function show() {
    row.dataset.maskIds = local.mask_ids.join(",");
    renderTargets(row, local, choices, (id, checked) => {
      setTarget(local, id, checked, choices);
      show();
      save();
    });
  }
  show();
  return row;
}

export function canvasLauncher(toolbar, config, open, restore) {
  if (config.invalidSource) {
    toolbar.append(el("span", "", t("invalid")));
    const file = document.createElement("input");
    file.type = "file";
    file.hidden = true;
    file.accept = ".json";
    file.onchange = async () => {
      const source = file.files?.[0];
      file.value = "";
      if (!source) return;
      try {
        const raw = await source.text();
        if (toolbar.isConnected && !restore(raw)) window.alert(t("invalid"));
      } catch {
        if (toolbar.isConnected) window.alert(t("invalid"));
      }
    };
    toolbar.append(file, button("backup", () => {
      const link = document.createElement("a");
      link.download = "regional-config.json";
      link.href = URL.createObjectURL(new Blob([config.invalidSource], { type: "application/json" }));
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }), button("recover", () => file.click()), button("reset", () => {
      if (window.confirm(t("resetConfirm"))) restore(null);
    }));
    return;
  }
  const launch = button("editor", open);
  launch.className = "easyuse-anima-advanced-toggle is-on";
  toolbar.append(launch);
  if (config.version === 2 && config.masks.length) {
    const thumb = canvasSurface(config.canvas, 88);
    thumb.style.cssText = "max-height:42px;max-width:88px;cursor:pointer";
    canvasPainter(thumb).draw(config.masks);
    thumb.onclick = open;
    toolbar.append(thumb);
  }
}

export function openRegionalCanvas(node, runtime, hooks, fields, render) {
  const config = node.__easyuseAnimaRegionalConfig;
  const resolution = runtime.readResolution(node);
  const draft = canvasDraft(config, fields);
  const { state } = draft;
  const before = () => JSON.stringify([
    runtime.regionalConfigWidget(node)?.value, runtime.readResolution(node),
    node.__easyuseAnimaRegionalFields.map(({ height, ...field }) => field),
    node.inputs?.map(i => [i.name, i.link]),
  ]);
  const original = before();
  const close = () => clearRegionalNodeCleanup(node, "canvas");
  const shell = createAreaEditor("Anima", resolution, close, apply);
  const { work, header, warn } = shell;
  const controls = el("div", "row");
  const stage = el("div", "stage");
  const options = el("div", "row");
  const layers = el("div", "layers");
  const undo = button("undo", () => { draft.undo(); build(); });
  const redo = button("redo", () => { draft.redo(); build(); });
  undo.dataset.history = "undo";
  redo.dataset.history = "redo";
  const tools = drawingTools(resolution, draft, controls, stage, { button, warn, select, refresh });
  controls.append(unsupported("kind", "noType"));
  const cards = new Map();
  const coverage = canvasPainter(canvasSurface(resolution, 512));
  let visible = new Set();
  const inspector = createInspector(shell, {
    globalNegative: true,
    fields: () => state.fields,
    regions: () => regionChoices(state.masks),
    selected: () => state.selected,
    visible: id => visible.has(id),
    remember: draft.remember, select, bindText,
    changed: () => refresh(),
    label: field => hooks.promptStudioFieldLabel(field),
    add(pane, id) {
      if (pane === "positive" && id != null) {
        addLayerField(state, id, state.masks.find(m => m.mask_id === id).label);
      } else {
        let key = pane + "_general";
        while (state.fields.some(f => f.id === key)) key += "_";
        state.fields.push({ id: key, pane, type: "general", label: t(pane === "positive" ? "global" : "negative"),
          enabled: true, height: 80, text: "", mask_ids: [] });
      }
      return state.fields.at(-1);
    },
    decorate({ row, field, area, block }) {
      row.append(unsupported("prompt", "noPE", "PE"));
      area.dataset.easyuseAnimaPromptStudioVariantFieldId = field.id;
      area.readOnly = runtime.regionalFieldInputLinked(node, field);
      if (area.readOnly) row.append(el("span", "muted", t("linked") + " · " + t("raw")));
      hooks.registerPromptStudioTextarea(node, field, area, { namespace: "regional-canvas" });
      const last = node.__easyuseAnimaRegionalLastTexts?.[field.id];
      if (typeof last === "string" && (area.readOnly || last !== area.value)) {
        block.append(el("div", "muted preview", t("last") + " · " + last));
      }
      return () => hooks.updatePromptStudioFieldHighlight(node, field, area, null, true, "regional-canvas");
    },
  });

  function select(id, scroll = false) {
    state.selected = id;
    if (scroll) inspector.switchView("selection");
    refresh();
    tools.draw();
  }

  function refresh(checkPixels = false) {
    if (checkPixels) visible = coverage.raster(state.masks);
    undo.disabled = !draft.canUndo;
    redo.disabled = !draft.canRedo;
    inspector.refresh();
    const positive = state.fields.filter(f => f.enabled && f.pane === "positive" && f.text.trim());
    for (const m of state.masks) {
      const { card, status } = cards.get(m.mask_id);
      card.hidden = state.selected !== m.mask_id;
      status.textContent = !m.enabled ? "—"
        : !m.geometry && !m.strokes.some(s => !s.erase) ? t("unpainted")
        : !visible.has(m.mask_id) ? t("invisible")
        : !positive.some(f => f.mask_ids.includes(m.mask_id)) ? t("noPrompt") : "";
    }
  }

  function edit(fn) {
    draft.remember();
    fn();
    build();
  }
  function bindText(control, update) {
    let started = false;
    control.addEventListener("blur", () => { started = false; });
    control.addEventListener("input", () => {
      if (!started) draft.remember();
      started = true;
      update(control.value);
      refresh();
    });
  }

  function layerCard(layer, index) {
    const id = layer.mask_id;
    const card = el("section", "layer");
    card.style.setProperty("--layer", layer.color);
    const row = el("div", "row");
    const status = el("span", "warn");
    const enabled = input("checkbox", "visible");
    enabled.checked = layer.enabled;
    enabled.onchange = () => edit(() => { layer.enabled = enabled.checked; state.selected = id; });
    const swatch = input("color", "color");
    swatch.value = layer.color;
    swatch.onchange = () => edit(() => { layer.color = swatch.value; });
    const name = input("text", "name");
    name.className = "grow";
    name.value = layer.name || layer.label;
    bindText(name, text => { layer.name = layer.label = text || t("region") + " " + id; inspector.rename(); });
    const shift = step => edit(() => {
      state.masks.splice(index, 1);
      state.masks.splice(index + step, 0, layer);
      state.selected = id;
    });
    const up = button("up", () => shift(-1), "↑");
    const down = button("down", () => shift(1), "↓");
    up.disabled = index === 0;
    down.disabled = index === state.masks.length - 1;
    row.append(enabled, swatch, button("region", () => select(id), "#" + id), name, status,
      up, down, button("remove", () => edit(() => removeLayer(state, id)), "×"));
    row.append(button("clear", () => edit(() => { layer.strokes = []; layer.geometry = null; })));
    card.append(row);
    cards.set(id, { card, status });
    return card;
  }

  function build() {
    tools.resetGesture();
    cards.clear();
    layers.replaceChildren(...state.masks.map(layerCard));
    inspector.build();
    refresh(true);
    tools.draw();
  }

  function add(pair) {
    if (state.masks.length + (pair ? 2 : 1) > 64 || !Number.isSafeInteger(state.nextId + 1)) {
      return warn(t("limit"));
    }
    edit(() => {
      if (pair) {
        for (const x of [0.5, 0]) addLayer(state, t("region"), { type: "rect", x, y: 0, width: 0.5, height: 1 });
      } else addLayer(state, t("region"));
    });
    select(state.selected, true);
  }

  function apply() {
    if (original !== before()) return warn(t("changed"));
    if (!validCanvasLayers(state.masks)) return warn(t("limit"));
    node.graph?.beforeChange?.();
    try {
      runtime.writeRegionalFields(node, state.fields);
      runtime.writeRegionalConfig(node, {
        ...config, version: 2, masks: state.masks, next_mask_id: state.nextId,
      });
      close();
      render(node);
      node.setDirtyCanvas?.(true, true);
    } finally {
      node.graph?.afterChange?.();
    }
  }

  if (config.version !== 2) warn(t("upgrade"));
  header.append(undo, redo, button("add", () => add(false)), button("pair", () => add(true)));
  options.append(...tools.options);
  work.append(controls, stage, options, shell.regions, layers, el("div", "muted", t("hint")));
  shell.cleanup.push(() => tools.dispose());
  if (!setRegionalNodeCleanup(node, "canvas", shell.dispose)) return shell.dispose();
  shell.show();
  build();
}
