// @ts-check

// Strokes are immutable once committed. History can share the point arrays.
function snapshot({ masks, nextId, selected, fields }) {
  return {
    masks: masks.map(m => ({ ...m, strokes: [...(m.strokes || [])] })),
    fields: fields.map(f => ({ ...f, mask_ids: [...f.mask_ids] })),
    nextId, selected,
  };
}

export function canvasDraft(config, fields) {
  const used = new Set(fields.flatMap(f => f.mask_ids));
  const state = snapshot({
    // V1 never executed its reserved strokes/shapes arrays.
    masks: config.version === 2 ? config.masks : config.masks.map(m => ({ ...m, strokes: [], shapes: undefined })),
    fields, selected: config.masks[0]?.mask_id ?? null,
    nextId: config.next_mask_id,
  });
  // Never repurpose a missing assignment from an imported workflow.
  while (used.has(state.nextId)) state.nextId++;
  const undo = [], redo = [];
  function travel(from, to) {
    if (!from.length) return;
    to.push(snapshot(state));
    Object.assign(state, from.pop());
  }
  return {
    state,
    get canUndo() { return !!undo.length; },
    get canRedo() { return !!redo.length; },
    remember() {
      undo.push(snapshot(state));
      if (undo.length > 40) undo.shift();
      redo.length = 0;
    },
    undo: () => travel(undo, redo),
    redo: () => travel(redo, undo),
  };
}

const palette = ["#ef5463", "#468af1", "#23bc91", "#f5b443", "#b084ff", "#32c5dc", "#f184ba"];

export function addLayerField(state, id, label) {
  let key = "positive_region_" + id;
  while (state.fields.some(f => f.id === key)) key += "_";
  state.fields.push({
    id: key, pane: "positive", type: "general", label,
    enabled: true, height: 80, text: "", mask_ids: [id],
  });
}

export function addLayer(state, label, geometry = null) {
  const assigned = new Set(state.fields.flatMap(f => f.mask_ids));
  while (assigned.has(state.nextId)) state.nextId++;
  const id = state.nextId++;
  const name = label + " " + id;
  const color = palette.find(c => !state.masks.some(m => m.color === c))
    || palette[(id - 1) % palette.length];
  state.masks.unshift({ mask_id: id, color, label: name, name, enabled: true, geometry, strokes: [] });
  state.selected = id;
  addLayerField(state, id, name);
}

export function removeLayer(state, id) {
  state.masks = state.masks.filter(m => m.mask_id !== id);
  state.selected = state.masks[0]?.mask_id ?? null;
  // Keep all fields and sockets. A missing ID is inert. Dropping the last ID
  // would silently turn the former local prompt into a scene-wide prompt.
  for (const f of state.fields) {
    if (f.mask_ids.length > 1) f.mask_ids = f.mask_ids.filter(mid => mid !== id);
  }
}

export function moveLayer(layer, dx, dy) {
  const g = layer.geometry;
  let left = g?.x ?? 1, right = g ? g.x + g.width : 0;
  let top = g?.y ?? 1, bottom = g ? g.y + g.height : 0;
  for (const stroke of layer.strokes) {
    for (const [x, y] of stroke.points) {
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  dx = Math.max(-left, Math.min(dx, 1 - right));
  dy = Math.max(-top, Math.min(dy, 1 - bottom));
  return {
    ...layer,
    geometry: g && { ...g, x: unit(g.x + dx), y: unit(g.y + dy) },
    strokes: layer.strokes.map(s => ({
      ...s, points: s.points.map(([x, y]) => [unit(x + dx), unit(y + dy)]),
    })),
  };
}

export function unit(n) {
  return Math.max(0, Math.min(1, Math.round(n * 1e6) / 1e6));
}

export function shapeFromDrag(type, [x, y], [endX, endY]) {
  const width = Math.max(0.01, Math.abs(x - endX));
  const height = Math.max(0.01, Math.abs(y - endY));
  return {
    type, x: unit(Math.min(x, endX, 1 - width)), y: unit(Math.min(y, endY, 1 - height)),
    width: unit(width), height: unit(height),
  };
}

export function layerColors(masks, background) {
  // Keep duplicate and background swatches distinct, as in Regional Map.
  const used = new Set([background]);
  return masks.map(m => {
    let color = m.color.toLowerCase();
    while (used.has(color)) {
      color = "#" + [67, 137, 211].map((delta, i) => (
        (parseInt(color.slice(1 + 2 * i, 3 + 2 * i), 16) + delta) % 256
      ).toString(16).padStart(2, "0")).join("");
    }
    used.add(color);
    return color;
  });
}
