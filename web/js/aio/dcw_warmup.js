// @ts-check

/**
 * The integrated Advanced sampler requires 7 warmup steps for auto DCW.
 * Keep the draft editable until Apply so changing modes or cancelling is lossless.
 * @param {{
 *   section: HTMLElement, input: HTMLInputElement, corrections: HTMLInputElement,
 *   mode: HTMLSelectElement, advanced: () => boolean, message: string, defaultSteps: number
 * }} controls
 */
export function aioBindDcwWarmup({ section, input, corrections, mode, advanced, message, defaultSteps }) {
  const warning = section.ownerDocument.createElement("div");
  warning.className = "easyuse-anima-aio-warning";
  warning.setAttribute("role", "status");
  warning.textContent = message;
  section.append(warning);
  const active = () => advanced() && corrections.checked && mode.value === "auto";
  const draft = () => Number(input.value || defaultSteps);
  const minimum = 7;
  const refresh = () => {
    const required = active();
    input.min = required ? String(minimum) : "";
    warning.hidden = !required || draft() >= minimum;
  };
  mode.addEventListener("change", refresh);
  input.addEventListener("input", refresh);
  input.addEventListener("change", refresh);
  refresh();
  return { refresh, value: () => active() ? Math.max(minimum, draft()) : draft() };
}
