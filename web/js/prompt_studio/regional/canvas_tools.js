// @ts-check

import { moveLayer, shapeFromDrag, unit } from "./canvas_model.js";
import { validCanvasLayers } from "./schema.js";
import { canvasPainter, canvasSurface } from "./canvas_paint.js";
import { referenceControls } from "../area/editor.js";
import { setUnavailable } from "../area/controls.js";
import { canvasText as t } from "../area/text.js";

export function drawingTools(resolution, draft, controls, stage, actions) {
  const { button, warn, select, refresh } = actions;
  const { state } = draft;
  const canvas = canvasSurface(resolution);
  const painter = canvasPainter(canvas);
  stage.append(canvas);
  let tool = "brush", gesture = null, frame = 0;
  const buttons = new Map();
  const size = document.createElement("input");
  size.type = "range";
  size.min = "1";
  size.max = "50";
  size.value = "8";
  size.setAttribute("aria-label", t("size"));
  const amount = document.createElement("span");
  amount.className = "muted";
  const updateSize = () => { amount.textContent = size.value + "%"; };
  size.oninput = updateSize;
  updateSize();

  const bg = document.createElement("select");
  for (const [key, color] of [["white", "#ffffff"], ["black", "#000000"]]) {
    bg.add(new Option(t(key), color));
  }
  bg.onchange = () => draw();
  const mode = document.createElement("select");
  mode.setAttribute("aria-label", t("mode"));
  mode.add(new Option(t("edit"), "edit"));
  mode.add(new Option(t("map"), "map"));
  mode.onchange = () => draw();
  function draw() {
    const masks = gesture ? visibleDraft() : state.masks;
    if (mode.value === "map") painter.draw(masks, bg.value);
    else painter.draw(masks, bg.value, reference.image, state.selected, reference.opacity);
    canvas.style.cursor = tool === "move" ? "grab" : "crosshair";
    for (const [name, b] of buttons) b.setAttribute("aria-pressed", String(name === tool));
    setUnavailable(size, ["erase", "brush"].includes(tool) ? "" : "brushSize");
    reference.requireImage(mode.value === "edit");
  }

  /** @returns {[number, number]} */
  function point(event) {
    const box = canvas.getBoundingClientRect();
    return [unit((event.clientX - box.left) / box.width), unit((event.clientY - box.top) / box.height)];
  }
  function visibleDraft() {
    const { layer, start, end, mode, stroke } = gesture;
    const next = stroke ? { ...layer, strokes: [...layer.strokes, stroke] }
      : mode === "move" ? moveLayer(layer, end[0] - start[0], end[1] - start[1])
      : { ...layer, geometry: shapeFromDrag(mode, start, end) };
    return state.masks.map(m => m === layer ? next : m);
  }
  function extend(event) {
    const { stroke } = gesture;
    const [x, y] = point(event);
    gesture.end = [x, y];
    if (!stroke || stroke.points.length > 100000) return;
    const [px, py] = stroke.points.at(-1);
    if (x !== px || y !== py) stroke.points.push([x, y]);
  }
  canvas.onpointerdown = event => {
    if (event.button !== 0 || gesture) return;
    event.preventDefault();
    const start = point(event);
    const layer = tool === "move" ? painter.pick(state.masks, start)
      : state.masks.find(m => m.mask_id === state.selected);
    if (!layer?.enabled) {
      if (!state.masks.length) warn(t("empty"));
      else if (layer) warn(t("visible"));
      return;
    }
    select(layer.mask_id, true);
    canvas.setPointerCapture(event.pointerId);
    gesture = {
      pointer: event.pointerId, layer, mode: tool, start, end: start,
      stroke: ["brush", "erase"].includes(tool)
        ? { size: Number(size.value) / 100, erase: tool === "erase", points: [start] } : null,
    };
    draw();
  };
  canvas.onpointermove = event => {
    if (gesture?.pointer !== event.pointerId) return;
    extend(event);
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; draw(); });
  };
  canvas.onpointerup = event => {
    if (gesture?.pointer !== event.pointerId) return;
    extend(event);
    const next = visibleDraft();
    const { start, end, stroke } = gesture;
    gesture = null;
    if (!validCanvasLayers(next)) warn(t("limit"));
    else if (stroke || start[0] !== end[0] || start[1] !== end[1]) {
      draft.remember();
      // Keep the layer object bound to the inspector and its text inputs.
      next.forEach((layer, i) => Object.assign(state.masks[i], layer));
      refresh(true);
    }
    draw();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = event => {
    if (gesture?.pointer === event.pointerId) { gesture = null; draw(); }
  };

  for (const name of ["move", "brush", "erase", "rect", "ellipse"]) {
    const b = button(name, () => { tool = name; draw(); });
    buttons.set(name, b);
    controls.append(b);
  }
  controls.append(size, amount);

  const reference = referenceControls(draw, 70);
  const save = button("export", () => {
    const output = canvasSurface(resolution, Infinity);
    canvasPainter(output).raster(state.masks, bg.value);
    output.toBlob(blob => {
      if (!blob || !canvas.isConnected) return;
      const link = document.createElement("a");
      link.download = "regional-map.png";
      link.href = URL.createObjectURL(blob);
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }, "image/png");
  });
  const { width, height } = resolution;
  if (width * height > 16 * 1024 ** 2 || Math.max(width, height) > 8192) {
    save.disabled = true;
    warn(t("pixels"));
  }
  return {
    options: [mode, ...reference.controls, bg, save], draw,
    resetGesture() { gesture = null; },
    dispose() {
      reference.dispose();
      cancelAnimationFrame(frame);
    },
  };
}
