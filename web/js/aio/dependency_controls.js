// @ts-check

const dependencyControlState = new WeakMap();

/**
 * Missing providers must not require a failed click to discover the reason.
 * Callers explicitly opt into permitting the removal of a saved choice.
 *
 * @param {any} control
 * @param {boolean} missing
 * @param {string} message
 */
export function aioMarkMissingDependencyControl(control, missing, message = "") {
  if (!control) {
    return;
  }
  const row = control.parentElement || null;
  if (!dependencyControlState.has(control)) {
    dependencyControlState.set(control, {
      controlTitle: control.title || "",
      rowTitle: row?.title || "",
    });
  }
  const original = dependencyControlState.get(control);
  control.removeAttribute?.("data-eua-reason");
  control.disabled = missing;
  if (typeof control.setAttribute === "function") {
    control.setAttribute("aria-disabled", missing ? "true" : "false");
  }
  row?.classList?.toggle("easyuse-anima-aio-unsupported", missing);
  control.title = missing ? message : original.controlTitle;
  if (row) {
    row.title = missing ? message : original.rowTitle;
  }
}
