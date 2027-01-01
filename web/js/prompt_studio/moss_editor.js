// @ts-check

import { attachMossArea } from "./area/moss.js";
import { easyuseAnimaText } from "../easyuse_anima_i18n.js";
import { canvasPoint, drawMaskHandles } from "./regional/mask_editor.js";
import {
  geometryToCanvasRect, hitTestMaskHandle, maskContainsPoint,
  moveGeometry, normalizeGeometry, resizeGeometry,
} from "./regional/mask_geometry.js";

const strings = {
  en: {
    pe: "AiO rewrites the checked fields together for each scene or box. Studio keeps the originals.",
    box: "BBox name", restore: "Restore deleted box", hint: "Alt+click cycles overlaps · Shift+drag draws on top",
    draw: "Drag to draw a region", add: "+ Region", remove: "Delete", region: "Region",
    object: "Object", character: "Character", text: "Text", desc: "Describe this region",
    words: "Exact text to render, including line breaks", palette: "Colors (optional)", color: "Add color",
  },
  ko: {
    pe: "같은 장면이나 박스에서 체크한 칸을 모아 다듬습니다. Studio에는 원문이 남습니다.",
    box: "BBox 이름", restore: "삭제한 박스 복원", hint: "Alt+클릭으로 겹친 박스 선택 · Shift+드래그로 겹쳐 그리기",
    draw: "드래그해서 영역을 그리세요", add: "+ 영역", remove: "삭제", region: "영역",
    object: "사물", character: "인물", text: "글자", desc: "이 영역의 모습과 특징",
    words: "줄바꿈을 포함해 그림에 넣을 글자", palette: "색상 (선택)", color: "색상 추가",
  },
  ja: {
    pe: "同じシーンやボックスで選択した欄をまとめて書き換えます。原文は Studio に残ります。",
    box: "BBox 名", restore: "削除した枠を復元", hint: "Alt+クリックで重なった枠を選択 · Shift+ドラッグで重ねて描画",
    draw: "ドラッグして領域を描画", add: "+ 領域", remove: "削除", region: "領域",
    object: "物体", character: "人物", text: "文字", desc: "この領域の説明",
    words: "改行を含めて描画する文字", palette: "配色（任意）", color: "色を追加",
  },
  zh: {
    pe: "AiO 会合并改写同一场景或区域中勾选的内容。Studio 保留原文。",
    box: "BBox 名称", restore: "恢复已删除的框", hint: "Alt+点击切换重叠区域 · Shift+拖动叠加绘制",
    draw: "拖动绘制区域", add: "+ 区域", remove: "删除", region: "区域",
    object: "物体", character: "人物", text: "文字", desc: "描述该区域",
    words: "要绘制的文字，保留换行", palette: "配色（可选）", color: "添加颜色",
  },
};

export const peStyle = `
.eua-pe-toggle {display:inline-flex; align-items:center; flex:none; gap:4px; padding:3px 6px; border-radius:5px; cursor:pointer; font-weight:600; border:1px solid #788ba873; color:var(--input-text,#cee1ec)}
.eua-pe-toggle:has(:checked) {background:#174842; border-color:#5fd1ac; color:#e1fff4}
.eua-pe-toggle input[type=checkbox] {flex:none; width:13px; height:13px; margin:0; accent-color:#66d5ae; cursor:pointer}
`;
const style = peStyle + `
.eua-moss {display:flex; flex-direction:column; gap:7px; font:13px system-ui; color:var(--input-text,#eee); padding:4px; box-sizing:border-box; height:100%; min-height:0; min-width:0}
.eua-moss .row {display:flex; align-items:center; gap:6px; min-width:0}
.eua-moss :is(input,textarea,select,button) {background:var(--comfy-input-bg,#222); color:inherit; font:inherit; border:1px solid var(--border-color,#555); border-radius:6px; padding:4px 7px; min-width:0}
.eua-moss :is(button,select) {cursor:pointer; height:30px}
.eua-moss button:hover:not(:disabled), .eua-moss button[aria-pressed=true] {background:#23598a; color:white}
.eua-moss button:disabled {opacity:.45}
.eua-moss .box-hint {font-size:11px; color:var(--descrip-text,#b5c5dc); text-align:center; overflow-wrap:anywhere}
.eua-moss .restore-box {font-size:17px; padding:0 6px; color:#84dcb6}
.eua-moss .stage {display:grid; place-items:center; grid-template: minmax(0,1fr) / minmax(0,1fr); flex:1; min-height:110px; contain:size; background:#15191f; border-radius:7px; overflow:hidden}
.eua-moss canvas {width:auto; height:auto; max-width:100%; max-height:100%; touch-action:none; cursor:crosshair; outline:1px solid #657384; background:radial-gradient(#465163 1px,transparent 1px) center / 14px 14px #242b36}
.eua-moss textarea {flex:1; resize:none; height:54px; box-sizing:border-box}
.eua-moss .swatch {width:23px; height:23px; padding:0; border-radius:50%; overflow:hidden}
.eua-moss input[type=color] {border:0; padding:0; height:26px; width:32px; cursor:pointer}
.eua-moss [hidden] {display:none}
`;

export const mossColors = ["#53b8ff", "#f3aa57", "#61d7a9", "#cf9aff", "#fb8791"];

export function peCheckbox(checked, change) {
  const label = document.createElement("label");
  label.className = "eua-pe-toggle";
  label.title = easyuseAnimaText(strings, "pe");
  const toggle = document.createElement("input");
  toggle.type = "checkbox";
  toggle.checked = checked;
  toggle.ariaLabel = label.title;
  toggle.onchange = () => change(toggle.checked);
  label.append(toggle, "PE");
  return label;
}

/** @param {any} node */
export function hideMossWidget(node, name) {
  const field = node.widgets.find(w => w.name === name);
  field.hidden = true;
  field.computeSize = () => [0, 0];
  field.computeLayoutSize = () => ({ minHeight: 0, height: 0 });
  field.draw = () => {};
  return field;
}

// Sort the hits only. The saved array order determines output ordering and box numbers.
function pickBox(boxes, point, active, cycle) {
  const hits = boxes.map((box, index) => ({ box, index, area: box.width * box.height }))
    .filter(item => maskContainsPoint(item.box, point))
    .sort((a, b) => a.area - b.area || b.index - a.index);
  if (!hits.length) return -1;
  const current = cycle ? hits.findIndex(item => item.index === active) : -1;
  return hits[(current + 1) % hits.length].index;
}

/** @param {any} node @param {any} [advanced] */
export function createMossBoxes(node, advanced = null, draft = null) {
  const colors = mossColors;
  const widget = name => node.widgets.find(item => item.name === name);
  const storage = draft?.storage || hideMossWidget(node, "regions");
  const onStorageChange = storage.callback;

  const t = key => easyuseAnimaText(strings, key);
  const root = document.createElement("div");
  root.className = "eua-moss";
  function element(parent, tag, label = "") {
    const el = document.createElement(tag);
    if (label) el.title = el.ariaLabel = label;
    if (tag === "button") {
      el.type = "button";
      el.textContent = label;
    }
    if (tag === "textarea") el.placeholder = label;
    if (tag === "div") el.className = "row";
    parent.append(el);
    return el;
  }

  element(root, "style").textContent = style;
  const tools = element(root, "div");
  const add = element(tools, "button", advanced ? "+ BBox" : t("add"));
  const list = element(tools, "select", t("region"));
  list.style.flex = "1";
  const kind = element(tools, "select", t("region"));
  for (const key of ["object", "character", "text"]) kind.add(new Option(t(key), key));
  const remove = element(tools, "button", t("remove"));
  const restore = element(tools, "button", t("restore"));
  restore.className = "restore-box";
  restore.textContent = "↶";
  const stage = element(root, "div");
  stage.className = "stage";
  const canvas = element(stage, "canvas", t("draw"));
  const hint = element(root, "small");
  hint.className = "box-hint";
  hint.textContent = t("hint");
  const fields = element(root, "div");
  const desc = element(fields, advanced ? "input" : "textarea", t(advanced ? "box" : "desc"));
  if (advanced) desc.placeholder = t("box");
  const pe = advanced ? null : peCheckbox(false, checked => {
    boxes[active].pe = checked;
    commit();
  });
  if (pe) fields.append(pe);
  const words = element(fields, "textarea", t("words"));
  const palette = element(root, "div");

  const deleted = [];
  let boxes = [];
  let active = -1;
  let drawing = false;
  let drag = null;

  function label(box, i) {
    const name = (box.name || box.desc || box.text || "").trim().replace(/\s+/g, " ");
    return [i + 1, t(box.type), name].filter(Boolean).join(" · ");
  }

  function paint() {
    const w = widget("width").value;
    const h = widget("height").value;
    const scale = 960 / Math.max(w, h);
    if (canvas.width !== Math.round(w * scale)) canvas.width = Math.round(w * scale);
    if (canvas.height !== Math.round(h * scale)) canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    if (draft?.reference.image) ctx.drawImage(draft.reference.image, 0, 0, width, height);
    ctx.font = "bold 26px system-ui";
    if (!boxes.length) {
      ctx.fillStyle = "#c8d4e3";
      ctx.textAlign = "center";
      ctx.fillText(t("draw"), width / 2, height / 2, width * 0.9);
    }
    const size = Math.max(16, Math.min(54, Math.round(width * 12 / (canvas.clientWidth || 320))));
    ctx.font = "bold " + size + "px system-ui";
    function drawBox(box, i) {
      const rect = geometryToCanvasRect(box, width, height);
      const color = colors[i % colors.length];
      ctx.fillStyle = color;
      ctx.globalAlpha = draft?.reference.opacity ?? (48 / 255);
      ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      ctx.globalAlpha = 1;
      ctx.lineWidth = i === active ? 5 : 2;
      ctx.strokeStyle = i === active ? "#fff" : color;
      ctx.strokeRect(rect.x, rect.y, rect.width, rect.height);
      const text = Array.from(label(box, i).slice(0, 48));
      let badge = text.slice(0, 22).join("") + (text.length > 22 ? "…" : "");
      const limit = Math.max(rect.width - 10, size * 2);
      if (ctx.measureText(badge).width + 18 > limit) badge = (i + 1) + " · " + t(box.type);
      if (ctx.measureText(badge).width + 18 > limit) badge = String(i + 1);
      const badgeWidth = ctx.measureText(badge).width + 18;
      const x = Math.max(0, Math.min(width - badgeWidth, rect.x + 4));
      const y = Math.max(0, Math.min(height - size - 12, rect.y + 4));
      ctx.fillStyle = color;
      ctx.fillRect(x, y, badgeWidth, size + 12);
      ctx.fillStyle = "#111827";
      ctx.textAlign = "left";
      ctx.fillText(badge, x + 9, y + size + 3);
    }
    boxes.forEach((box, i) => { if (i !== active) drawBox(box, i); });
    if (boxes[active]) drawBox(boxes[active], active);
    if (boxes[active]) drawMaskHandles(ctx, boxes[active], width, height);
  }

  function commit(updateLinks = null) {
    const value = JSON.stringify(boxes);
    if (storage.value === value) return;
    if (draft) {
      draft.record();
      updateLinks?.();
      storage.value = value;
      draft.changed();
      return;
    }
    // One graph edit covers both widgets. A cancelled drag never enters the history.
    node.graph?.beforeChange?.();
    try {
      updateLinks?.();
      storage.value = value;
      onStorageChange?.call(storage, value);
    } finally {
      node.graph?.afterChange?.();
    }
    node.setDirtyCanvas(true, true);
  }

  function refresh() {
    const box = boxes[active];
    list.replaceChildren(...boxes.map((b, i) => new Option(
      label(b, i), String(i),
    )));
    if (!boxes.length) list.add(new Option(t("draw"), ""));
    list.selectedIndex = Math.max(0, active);
    list.disabled = kind.disabled = remove.disabled = !box;
    if (draft?.fixed) desc.hidden = true;
    fields.hidden = palette.hidden = !box;
    restore.hidden = !deleted.length;
    hint.hidden = !boxes.length;
    add.setAttribute("aria-pressed", String(drawing));
    if (box) {
      kind.value = box.type;
      desc.value = (advanced ? box.name : box.desc) || "";
      if (pe) pe.querySelector("input").checked = !!box.pe;
      words.hidden = box.type !== "text";
      words.value = box.text;
      palette.replaceChildren(t("palette"));
      box.palette.forEach((color, i) => {
        const swatch = element(palette, "button", t("remove") + " " + color);
        swatch.className = "swatch";
        swatch.style.background = color;
        swatch.textContent = "";
        swatch.onclick = () => { box.palette.splice(i, 1); commit(); refresh(); };
      });
      if (box.palette.length < 5) {
        const picker = element(palette, "input", t("color"));
        picker.type = "color";
        picker.value = colors[active % colors.length];
        element(palette, "button", "+").onclick = () => { box.palette.push(picker.value); commit(); refresh(); };
      }
    }
    paint();
    advanced?.select(boxes, box);
  }

  list.onchange = () => { active = list.selectedIndex; drawing = false; refresh(); };
  kind.onchange = () => { boxes[active].type = kind.value; commit(); refresh(); };
  add.onclick = () => { drawing = !drawing; refresh(); };
  remove.onclick = () => {
    const [removed] = boxes.splice(active, 1);
    const entry = { box: removed, index: active, links: [] };
    deleted.push(entry);
    if (deleted.length > 32) deleted.shift();
    active = Math.min(active, boxes.length - 1);
    commit(() => { entry.links = advanced?.remove(removed.id) || []; });
    refresh();
  };
  restore.onclick = () => {
    const entry = deleted.pop();
    if (!entry) return;
    active = entry.index;
    boxes.splice(active, 0, entry.box);
    drawing = false;
    commit(() => advanced?.restore(entry.box.id, entry.links));
    refresh();
  };
  desc.oninput = words.oninput = event => {
    const box = boxes[active];
    if (advanced) box.name = desc.value;
    else box.desc = desc.value;
    box.text = words.value;
    list.options[active].text = label(box, active);
    paint();
    if (advanced && event.target === desc) advanced.rename(box);
    if (advanced && event.target === words) advanced.select(boxes, box);
    commit();
  };
  root.addEventListener("pointerdown", e => e.stopPropagation());
  if (!draft) root.addEventListener("keydown", e => e.stopPropagation());
  canvas.onpointerdown = e => {
    if (e.button !== 0 || drag || !e.isPrimary) return;
    const start = canvasPoint(canvas, e);
    const force = drawing || e.shiftKey;
    const handle = !force && !e.altKey && boxes[active] && hitTestMaskHandle(boxes[active], start);
    const hit = force ? -1 : handle ? active : pickBox(boxes, start, active, e.altKey);
    if (e.altKey && !force) {
      if (hit >= 0) { active = hit; refresh(); }
      return;
    }
    const previous = active;
    active = hit < 0 ? boxes.length : hit;
    drag = { start, handle, original: boxes[active], previous, pointer: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
    if (hit >= 0) refresh();
  };
  canvas.onpointermove = e => {
    const p = canvasPoint(canvas, e);
    if (!drag) {
      const handle = !drawing && boxes[active] && hitTestMaskHandle(boxes[active], p);
      const over = !drawing && boxes.some(box => maskContainsPoint(box, p));
      canvas.style.cursor = handle ? handle + "-resize" : over ? "move" : "crosshair";
      return;
    }
    if (e.pointerId !== drag.pointer) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 3) return;
    drag.moved = true;
    const { start, handle, original } = drag;
    const dx = p.x - start.x, dy = p.y - start.y;
    const shape = !original ? normalizeGeometry({
      x: Math.min(start.x, p.x), y: Math.min(start.y, p.y), width: Math.abs(dx), height: Math.abs(dy),
    }) : handle ? resizeGeometry(original, handle, dx, dy) : moveGeometry(original, dx, dy);
    boxes[active] = original
      ? { ...original, ...shape, type: original.type }
      : { ...shape, type: "object", desc: "", text: "", palette: [] };
    paint();
  };
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const box = boxes[active];
    if (e.type !== "pointerup" || !box || (!drag.original && Math.min(box.width, box.height) <= 0.01)) {
      if (drag.original) boxes[active] = drag.original;
      else boxes.splice(active, 1);
      active = drag.previous;
    } else {
      drawing = false;
      if (advanced && !drag.original) {
        box.id = advanced.nextId();
        box.name = "";
        delete box.desc;
      }
      if (drag.moved) commit();
    }
    drag = null;
    refresh();
  };

  function load() {
    deleted.length = 0;
    boxes = JSON.parse(storage.value || "[]");
    active = boxes.findIndex(box => box.id && box.id === draft?.selected());
    if (active < 0) active = boxes.length ? 0 : -1;
    drag = null;
    drawing = false;
    refresh();
  }
  if (!draft) for (const name of ["width", "height", "regions"]) {
    const field = widget(name);
    const original = field.callback;
    field.callback = function (value, ...args) {
      original?.call(this, value, ...args);
      if (name !== "regions") paint();
      else load();
    };
  }
  return {
    root, load, paint,
    select(id) {
      const index = advanced ? boxes.findIndex(b => b.id === id) : id;
      if (boxes[index]) { active = index; drawing = false; refresh(); }
    },
    split() {
      for (const x of [0, 0.5]) boxes.push({
        x, y: 0, width: 0.5, height: 1, type: "character", text: "", palette: [], name: "", id: advanced.nextId(),
      });
      active = boxes.length - 2;
      drawing = false;
      commit();
      refresh();
    },
    get dragging() { return !!drag; },
    get selectedIndex() { return active; },
    createDraft: (hooks, session) => createMossBoxes(node, hooks, session),
    colors, peCheckbox,
  };
}

/** @param {any} node */
export function mountMossEditor(node) {
  const boxes = createMossBoxes(node);
  const { root, load } = boxes;
  const launcher = attachMossArea(node, boxes, load, true);
  root.prepend(launcher);
  const onConfigure = node.onConfigure;
  node.onConfigure = function (...args) {
    onConfigure?.apply(this, args);
    load();
  };
  const panel = node.addDOMWidget("moss_editor", "EasyUseMossEditor", root, {
    serialize: false, hideOnZoom: false, getMinHeight: () => 355,
  });
  panel.computeLayoutSize = () => ({ minHeight: 355, minWidth: 425 });
  node.setSize([Math.max(510, node.size[0]), Math.max(850, node.size[1])]);
  load();
}
