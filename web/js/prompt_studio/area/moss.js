// @ts-check
import { canvasText as t } from "./text.js";
import { registerAdvancedAutocompleteInput, scheduleAdvancedFieldHighlight, updateAdvancedFieldHighlight } from "../advanced_highlights.js";
import { button, el, unsupported } from "./controls.js";
import { createAreaEditor, referenceControls } from "./editor.js";
import { createInspector } from "./inspector.js";
import { detachTarget, restoreTarget, SCENE } from "./targets.js";

export function boxChoices(boxes, colors) {
  return boxes.map((box, i) => ({
    id: box.id, color: colors[i % colors.length],
    label: "BBox " + (i + 1) + (box.name ? " · " + box.name : ""),
  }));
}

export function attachMossArea(node, inline, reload, fixed = false) {
  let session = null;
  function close() {
    session?.dispose();
    session = null;
  }
  const remove = node.onRemoved;
  node.onRemoved = function (...args) {
    close();
    return remove?.apply(this, args);
  };
  const configure = node.onConfigure;
  node.onConfigure = function (...args) {
    close();
    return configure?.apply(this, args);
  };
  const launcher = button("editor", () => {
    close();
    session = openMossArea(node, inline, reload, fixed, close);
  });
  launcher.className = "easyuse-anima-advanced-toggle is-on";
  return launcher;
}

function openMossArea(node, inline, reload, fixed, close) {
  const widget = key => node.widgets.find(w => w.name === key);
  const keys = ["regions", "width", "height", ...(fixed
    ? ["prompt", "negative_prompt", "pe_prompt", "pe_negative", "prompt_format"] : ["advanced_fields"])];
  const snapshot = () => JSON.stringify([keys.map(k => widget(k)?.value), node.inputs?.map(i => [i.name, i.link])]);
  const original = snapshot();
  const resolution = { width: widget("width").value, height: widget("height").value };
  const shell = createAreaEditor(fixed ? "MOSS" : "MOSS Advanced", resolution, close, apply);
  const { header, work } = shell;
  const reference = referenceControls(() => editor.paint(), 24);
  shell.cleanup.push(() => reference.dispose());
  const storage = { value: widget("regions").value };
  const before = [], after = [];
  let boxes = JSON.parse(storage.value || "[]");
  let fields = fixed ? [] : JSON.parse(widget("advanced_fields").value || "[]");
  const used = new Set([...boxes, ...fields].map(item => item.id));
  for (const f of fields) for (const id of f.targets) used.add(id);
  let counter = 0;
  function nextId() {
    let id;
    do { id = "m" + (++counter); } while (used.has(id));
    used.add(id);
    return id;
  }
  if (fixed) {
    // The basic node owns one literal description per box. Its transient
    // links exist only while editing and never enter the regions widget.
    for (const box of boxes) box.id = nextId();
    storage.value = JSON.stringify(boxes);
    for (const pane of ["positive", "negative"]) {
      const neg = pane === "negative";
      const source = neg ? "negative_prompt" : "prompt";
      fields.push({ id: source, label: neg ? t("negative") : t("scene"), pane,
        text: String(widget(source)?.value ?? ""), pe: !!widget(neg ? "pe_negative" : "pe_prompt")?.value,
        targets: [SCENE], format: neg ? "caption" : widget("prompt_format").value });
    }
  }
  let selected = boxes[inline.selectedIndex]?.id ?? null;
  let structure = "";
  const undo = button("undo", () => travel(before, after));
  const redo = button("redo", () => travel(after, before));
  undo.dataset.history = "undo";
  redo.dataset.history = "redo";
  function update() {
    undo.disabled = !before.length;
    redo.disabled = !after.length;
  }
  function current() {
    return { value: storage.value, fields: JSON.stringify(fields), selected };
  }
  function record() {
    before.push(current());
    if (before.length > 40) before.shift();
    after.length = 0;
    update();
  }
  function travel(from, to) {
    if (!from.length || editor.dragging) return;
    to.push(current());
    const previous = from.pop();
    selected = previous.selected;
    storage.value = previous.value;
    fields = JSON.parse(previous.fields);
    structure = "";
    editor.load();
    update();
  }
  function bindText(control, set) {
    let editing = false;
    control.addEventListener("blur", () => { editing = false; });
    control.addEventListener("input", () => {
      if (!editing) record();
      editing = true;
      set(control.value);
    });
  }
  function basicFields() {
    fields = fields.filter(f => f.targets.includes(SCENE) || boxes.some(b => f.targets.includes(b.id)));
    boxes.forEach((box, index) => {
      const field = fields.find(f => f.targets.includes(box.id));
      const label = "BBox " + (index + 1);
      if (field) field.label = label;
      else fields.push({ id: nextId(), pane: "positive", label, text: box.desc || "",
        targets: [box.id], pe: !!box.pe, format: "caption" });
    });
  }
  function add(pane, id) {
    const field = { id: nextId(), pane, label: "", type: "general", text: "", format: "caption",
      enabled: true, pe: false, targets: [id ?? SCENE], height: 58, heightMode: "auto" };
    fields.push(field);
    return field;
  }
  const editor = inline.createDraft({
    nextId,
    remove(id) {
      return fixed ? fields.filter(f => f.targets.includes(id)) : detachTarget(fields, id);
    },
    restore(id, removed) {
      if (fixed) fields.push(...removed);
      else restoreTarget(fields, id, removed);
    },
    rename() { inspector.rename(); },
    select(items, box) {
      const changed = box?.id !== selected;
      boxes = items;
      selected = box?.id ?? null;
      const ids = JSON.stringify(items.map(b => b.id));
      if (ids !== structure) {
        structure = ids;
        if (fixed) basicFields();
        inspector.build();
      } else inspector.refresh();
      if (changed && selected) inspector.switchView("selection");
    },
  }, { reference, storage, record, changed: update, selected: () => selected, fixed });

  const inspector = createInspector(shell, {
    fixed, label: f => f.label, fields: () => fields, regions: () => boxChoices(boxes, inline.colors),
    selected: () => selected, select: id => editor.select(id), remember: record,
    bindText, changed: update, add,
    decorate({ field, row, area }) {
      const connected = key => node.inputs?.some(i => i.name === key && i.link != null);
      if (fixed && field.targets.includes(SCENE) && connected(field.id)) {
        area.readOnly = true;
        row.append(el("span", "muted", t("linked")));
      }
      if (field.pane === "positive" && (!fixed || field.targets.includes(SCENE))) {
        const format = document.createElement("select");
        format.ariaLabel = t("mode");
        for (const key of ["caption", "tags"]) format.add(new Option(t(key), key));
        format.value = field.format || "caption";
        format.disabled = fixed && connected("prompt_format");
        format.onchange = () => { record(); field.format = format.value; inspector.build(); };
        row.append(format);
      }
      row.append(inline.peCheckbox(!!field.pe, checked => { record(); field.pe = checked; }));
      if (field.format !== "tags") return;
      // The draft must not share classification state with its inline source.
      const tagField = { ...field, id: "area:" + field.id };
      registerAdvancedAutocompleteInput(node, tagField, area);
      let timer;
      const classify = () => {
        if (area.isConnected) scheduleAdvancedFieldHighlight(node, tagField, area);
      };
      area.addEventListener("input", () => {
        clearTimeout(timer);
        timer = setTimeout(classify, 180);
      });
      area.addEventListener("scroll", () => updateAdvancedFieldHighlight(node, tagField, area));
      queueMicrotask(classify);
      return () => updateAdvancedFieldHighlight(node, tagField, area, null, true);
    },
  });

  function apply() {
    if (editor.dragging || snapshot() !== original) return shell.warn(t("changed"));
    const values = new Map();
    if (fixed) {
      const result = boxes.map(({ id, name, ...box }) => {
        const field = fields.find(f => f.targets.includes(id));
        box.desc = field.text;
        if (field.pe || "pe" in box) box.pe = !!field.pe;
        return box;
      });
      values.set("regions", JSON.stringify(result));
      for (const f of fields.filter(f => f.targets.includes(SCENE))) {
        values.set(f.id, f.text);
        values.set(f.pane === "negative" ? "pe_negative" : "pe_prompt", !!f.pe);
        if (f.pane === "positive") values.set("prompt_format", f.format);
      }
    } else {
      values.set("regions", storage.value);
      values.set("advanced_fields", JSON.stringify(fields));
    }
    node.graph?.beforeChange?.();
    try {
      const changed = [];
      for (const [key, value] of values) {
        const w = widget(key);
        if (!w || w.value === value || node.inputs?.some(i => i.name === key && i.link != null)) continue;
        w.value = value;
        changed.push(w);
      }
      for (const w of changed) w.callback?.(w.value);
      close();
      reload();
      inline.select(fixed ? editor.selectedIndex : selected);
      node.setDirtyCanvas(true, true);
    } finally { node.graph?.afterChange?.(); }
  }

  const tools = el("div", "row");
  tools.append(...["brush", "erase", "ellipse"].map(k => unsupported(k, "noPaint")));
  const options = el("div", "row");
  options.append(...reference.controls);
  header.append(undo, redo, button("pair", () => editor.split()));
  work.classList.add("moss");
  work.append(tools, editor.root, options, shell.regions);
  shell.show();
  editor.load();
  update();
  return shell;
}
