// @ts-check
import { disposeExternalAutocompleteInputs } from "../../autocomplete/entry_lifecycle.js";
import { canvasText as t } from "./text.js";
import { installCanvasStyle } from "./style.js";
import { button, el, installAreaControls, setUnavailable } from "./controls.js";

export function createAreaEditor(model, resolution, close, apply) {
  installAreaControls();
  installCanvasStyle();
  const focus = document.activeElement;
  const root = el("div", "eua-rc");
  root.dataset.model = model;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", t("editor") + " · " + model);
  root.tabIndex = -1;
  const panel = el("div", "panel");
  const header = el("header", "row");
  header.append(el("strong", "", t("editor")), el("span", "model", model),
    el("span", "grow muted", resolution.width + " × " + resolution.height));
  const columns = el("div", "columns");
  const work = el("div", "work");
  const side = el("div", "side");
  const tabs = el("div", "row views");
  const prompts = el("section", "prompts");
  const regions = el("div", "row regions");
  const footer = el("footer", "row");
  const warning = el("span", "warn grow");
  warning.setAttribute("role", "status");
  const warn = message => { warning.textContent = message; };
  const submit = button("apply", apply);
  submit.className = "apply";
  footer.append(warning, button("cancel", close), submit);
  side.append(tabs, prompts);
  columns.append(work, side);
  panel.append(header, columns, footer);
  root.append(panel);
  const cleanup = [];
  root.addEventListener("keydown", event => {
    event.stopPropagation();
    if (event.defaultPrevented || event.isComposing) return;
    if (event.key === "Escape") { event.preventDefault(); close(); return; }
    if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      const key = event.shiftKey ? "redo" : "undo";
      header.querySelector('[data-history="' + key + '"]')?.click();
    }
  });
  return {
    root, header, work, regions, prompts, tabs, submit, warn, cleanup,
    show() { document.body.append(root); root.focus(); },
    dispose() {
      for (const fn of cleanup.splice(0)) fn();
      disposeExternalAutocompleteInputs(window, root);
      root.remove();
      if (focus instanceof HTMLElement && focus.isConnected) focus.focus({ preventScroll: true });
    },
  };
}

export function referenceControls(draw, initial = 54) {
  let reference = null, revision = 0;
  const file = document.createElement("input");
  file.type = "file";
  file.accept = "image/png,image/jpeg,image/webp";
  file.hidden = true;
  const trace = button("reference", () => {
    if (!reference) return file.click();
    reference.close();
    reference = null;
    trace.textContent = t("reference");
    draw();
  });
  const opacity = document.createElement("input");
  opacity.type = "range";
  opacity.min = "5";
  opacity.max = "100";
  opacity.value = String(initial);
  opacity.ariaLabel = t("alpha");
  const label = el("label", "muted row", t("alpha"));
  label.append(opacity);
  opacity.oninput = () => draw();
  file.onchange = async () => {
    const source = file.files?.[0];
    file.value = "";
    if (!source) return;
    const id = ++revision;
    try {
      const image = await createImageBitmap(source);
      if (id !== revision) return image.close();
      reference?.close();
      reference = image;
      trace.textContent = t("hide");
      draw();
    } catch (error) {
      if (id === revision) window.alert(String(error));
    }
  };
  return {
    controls: [trace, file, label],
    requireImage(edit) { setUnavailable(opacity, edit && reference ? "" : "traceOnly", label); },
    get image() { return reference; },
    get opacity() { return Number(opacity.value) / 100; },
    dispose() { revision++; reference?.close(); reference = null; },
  };
}
