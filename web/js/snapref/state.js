// @ts-check

export const LIMITS = { basic: 8, advanced: 3, mix: 4 };
export const STAGE_DEFAULTS = { first_pass: true, inpaint: true, highres: true, detailer: true, upscale: true };
const SAVED_DEFAULTS = { ...STAGE_DEFAULTS, inpaint: false, detailer: false, upscale: false };

export function usesDuoLayout(settings) {
  return settings.panel === "advanced" && settings.two_characters && settings.advanced_mode !== "style";
}

export function newReference(index) {
  return { file: "", weight: 1, role: index === 0 ? "char" : "style" };
}

export function readSnapRefSettings(value) {
  const source = JSON.parse(value || "{}");
  const references = source.references?.length ? source.references : [{}];
  return {
    enabled: true, adapter: "snapref_v3.safetensors", panel: "basic",
    mode: "char", fidelity: 1, two_characters: false,
    advanced_mode: "char", strength: 0, ref_caption: "", ref_megapixels: 1,
    ref_in_uncond: false, use_batch: false, multi_layout: "separate",
    ref_guidance_on: false, ref_guidance: 4.5, correction: "apg", ref_end: 1,
    character_mode: "char", character_strength: 1, style_strength: 1,
    ...source,
    stage_scope: { ...(source.stage_scope ? SAVED_DEFAULTS : STAGE_DEFAULTS), ...source.stage_scope },
    references: references.map((item, index) => ({ ...newReference(index), ...item })),
  };
}

// The slot number is the identity, including when a wire temporarily overrides a file.
export function setReference(settings, index, patch) {
  const refs = settings.references;
  while (refs.length <= index) refs.push(newReference(refs.length));
  Object.assign(refs[index], patch);
}

export function clearReference(settings, index) {
  const refs = settings.references;
  if (index === refs.length - 1 && index > 0) refs.pop();
  else if (refs[index]) refs[index] = newReference(index);
}

export function referenceCount(settings, linked) {
  if (settings.panel === "mix") return LIMITS.mix;
  return Math.min(LIMITS[settings.panel], Math.max(
    settings.references.length, linked.lastIndexOf(true) + 1,
  ));
}

export function inputFile(name) {
  return typeof name === "string" && !/[\\/]/.test(name)
    && /\.(png|jpe?g|webp|bmp|avif)$/i.test(name);
}
