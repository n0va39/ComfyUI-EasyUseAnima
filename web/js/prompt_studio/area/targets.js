// @ts-check

// "scene" is only a view key for Anima. An empty mask_ids array means
// global, whereas an empty MOSS targets array means omitted from execution.
export const SCENE = "scene";

export function targetIds(field) {
  if (Array.isArray(field.targets)) return field.targets;
  return field.mask_ids?.length ? field.mask_ids : [SCENE];
}

export function targetLock(field, id, regions, fixed = false) {
  if (fixed) return "basic";
  if (Array.isArray(field.targets)) return "";
  if (field.pane === "negative") return "noNegative";
  if (id === SCENE) return "";
  const live = regions.filter(r => field.mask_ids.includes(r.id));
  return live.length === 1 && live[0].id === id ? "keepOne" : "";
}

export function setTarget(field, id, checked, regions) {
  if (targetLock(field, id, regions)) return;
  const moss = Array.isArray(field.targets);
  if (!moss && id === SCENE) {
    field.mask_ids = [];
    return;
  }
  if (id !== SCENE && !regions.some(r => r.id === id)) return;
  const ids = moss ? field.targets : field.mask_ids.filter(mid => regions.some(r => r.id === mid));
  const next = checked ? [...new Set([...ids, id])] : ids.filter(mid => mid !== id);
  if (moss) field.targets = next;
  else if (next.length) field.mask_ids = next;
}

export function regionChoices(masks) {
  return masks.map(mask => ({
    id: mask.mask_id,
    color: mask.color,
    label: "#" + mask.mask_id + " " + mask.label,
    enabled: mask.enabled !== false,
  }));
}

export function detachTarget(fields, id) {
  const removed = [];
  for (const field of fields) {
    const index = field.targets.indexOf(id);
    if (index < 0) continue;
    removed.push({ id: field.id, index });
    field.targets.splice(index, 1);
  }
  return removed;
}

export function restoreTarget(fields, id, removed) {
  for (const entry of removed) {
    const field = fields.find(f => f.id === entry.id);
    if (field && !field.targets.includes(id)) field.targets.splice(entry.index, 0, id);
  }
}
