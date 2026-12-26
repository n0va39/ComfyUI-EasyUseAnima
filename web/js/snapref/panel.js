// @ts-check

import { aioCreateCheckboxInput, aioCreateSelectInput, aioCreateTextareaInput,
  aioReconcileSelectInput } from "../aio/dom_controls.js";
import { easyuseAnimaLanguage, easyuseAnimaWatchLocale } from "../easyuse_anima_i18n.js";
import { snapRefLabels } from "./labels.js";
import { button, choice, createReferenceCard, element, field, number, snapRefCatalog,
  uploadReference } from "./references.js";
import { LIMITS, STAGE_DEFAULTS, clearReference, newReference, readSnapRefSettings, referenceCount,
  setReference, usesDuoLayout } from "./state.js";
import { ensureSnapRefStyle } from "./style.js";

export function createSnapRefPanel(node, api, save) {
  ensureSnapRefStyle();
  const root = element("div", "easyuse-anima-snapref");
  const header = element("div", "sr-header");
  const body = element("div", "sr-body");
  const status = element("div", "sr-status");
  status.setAttribute("role", "status");
  const controls = document.createElement("fieldset");
  const refs = element("div", "sr-fields");
  const adapter = aioCreateSelectInput([], "");
  body.append(status, controls);
  root.append(header, body);
  let text = snapRefLabels(easyuseAnimaLanguage());
  let settings;
  let catalog;
  let loading = false;
  let disposed = false;
  let error = "";
  const uploads = new Map();
  const connections = () => [1, 2, 3, 4].map(i =>
    node.inputs?.find(input => input.name === "image_" + i)?.link != null,
  );
  // SnapRefSimple only lists filenames containing "snapref". IMAGE inputs use Advanced.
  const fileOnly = () => settings.panel === "basic" && !connections().includes(true);

  function notify() {
    const linked = connections();
    let message = error;
    if (!message && catalog && !catalog.adapters.includes(settings.adapter)) message = "unavailable";
    if (!message && fileOnly() && !/snapref/i.test(settings.adapter)) message = "basicAdapter";
    if (settings.panel === "advanced" && linked[3]) message = "socketLimit";
    if (settings.panel === "basic" && linked.includes(true)) {
      if (settings.mode === "mix") message = "mixedInputs";
      else if (linked[3] || settings.references.slice(3).some(ref => ref.file)) message = "socketLimit";
    }
    if (!Object.keys(STAGE_DEFAULTS).some(key => settings.stage_scope[key])) message = "noStages";
    status.textContent = settings.enabled && message ? text(message) : "";
  }

  function updateAdapter() {
    adapter.replaceChildren(new Option(settings.adapter, settings.adapter));
    const names = catalog?.adapters || [];
    aioReconcileSelectInput(adapter, fileOnly() ? names.filter(name => /snapref/i.test(name)) : names);
    adapter.title = settings.adapter;
    notify();
  }

  async function refresh() {
    if (loading) return;
    loading = true;
    error = "";
    try {
      const fresh = await snapRefCatalog(api);
      if (!disposed) catalog = fresh;
    } catch {
      error = "failed";
    } finally {
      loading = false;
      if (!disposed) updateAdapter();
    }
  }

  function saveSetting(key, value) {
    settings[key] = value;
    save(settings);
  }

  function saveReference(index, patch) {
    if ("file" in patch) {
      uploads.delete(index);
      if (error === "uploadFailed") error = "";
    }
    setReference(settings, index, patch);
    save(settings);
    notify();
  }

  async function upload(index, file) {
    const ticket = {};
    uploads.set(index, ticket);
    error = "";
    renderReferences();
    try {
      const name = await uploadReference(api, file);
      if (uploads.get(index) !== ticket) return;
      if (catalog && !catalog.images.includes(name)) catalog.images.unshift(name);
      saveReference(index, { file: name });
    } catch {
      if (uploads.get(index) !== ticket) return;
      uploads.delete(index);
      error = "uploadFailed";
    }
    renderReferences();
  }

  function renderReferences() {
    const linked = connections();
    const count = referenceCount(settings, linked);
    const limit = LIMITS[settings.panel];
    const heading = element("div", "sr-line");
    heading.append(element("span", "sr-name", text("references")));
    if (count < limit) {
      heading.append(button("add", text("add"), () => {
        setReference(settings, count, {});
        save(settings);
        renderReferences();
        refs.lastElementChild.scrollIntoView({ block: "nearest" });
      }));
    }
    refs.replaceChildren(heading);
    for (let index = 0; index < count; index++) {
      refs.append(createReferenceCard({
        api, text, settings, index, linked: linked[index],
        ref: settings.references[index] || newReference(index),
        images: () => catalog?.images || [],
        pending: uploads.has(index),
        onUpload: file => upload(index, file),
        onRemove: () => {
          uploads.delete(index);
          clearReference(settings, index);
          save(settings);
          renderReferences();
        },
        update: patch => saveReference(index, patch),
      }));
    }
    notify();
  }

  function check(key, after = () => {}) {
    const input = aioCreateCheckboxInput(settings[key]);
    input.onchange = () => {
      saveSetting(key, input.checked);
      after();
    };
    return field(key, text(key), input);
  }

  function stageFields() {
    const group = element("div", "sr-line sr-stages");
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", text("stages"));
    group.title = text("stagesTip");
    group.append(element("span", "sr-name", text("stages")));
    for (const key of Object.keys(STAGE_DEFAULTS)) {
      const input = aioCreateCheckboxInput(settings.stage_scope[key]);
      input.onchange = () => {
        saveSetting("stage_scope", { ...settings.stage_scope, [key]: input.checked });
        notify();
      };
      group.append(field("stage_scope." + key, text(key), input));
    }
    return group;
  }

  function select(key, keys, title = key, after = () => {}) {
    const input = choice(settings[key], keys, text, value => {
      saveSetting(key, value);
      after();
    });
    return field(key, text(title), input);
  }

  function numeric(key, min, max, step) {
    const input = number(settings[key], min, max, step, value => saveSetting(key, value));
    if (key === "fidelity" || key === "strength") input.title = text(key + "Tip");
    return field(key, text(key), input);
  }

  function syncVisibleFields() {
    const advanced = settings.panel === "advanced";
    const guidance = advanced && settings.ref_guidance_on;
    const mode = advanced ? settings.advanced_mode : settings.mode;
    /** @type {HTMLInputElement} */
    const dual = controls.querySelector('[data-field="two_characters"]');
    dual.disabled = settings.panel !== "mix" && mode === "style";
    /** @type {HTMLInputElement} */
    const fidelity = controls.querySelector('[data-field="fidelity"]');
    fidelity.disabled = advanced && (settings.ref_in_uncond || guidance);
    if (advanced) {
      /** @type {HTMLSelectElement} */
      const layout = controls.querySelector('[data-field="multi_layout"]');
      layout.disabled = usesDuoLayout(settings);
      layout.value = layout.disabled ? "separate" : settings.multi_layout;
      layout.title = layout.disabled ? text("duoTip") : "";
      /** @type {HTMLInputElement} */
      const negative = controls.querySelector('[data-field="ref_in_uncond"]');
      negative.disabled = guidance;
      /** @type {HTMLElement} */
      const group = controls.querySelector(".sr-guidance");
      group.hidden = !guidance;
    }
  }

  function advancedFields() {
    const extra = element("div", "sr-grid sr-divider");
    extra.append(
      numeric("strength", -3, 3, 0.1), numeric("ref_megapixels", 0.25, 2, 0.05),
      select("multi_layout", ["separate", "stitch"], "multi_layout", renderReferences),
      check("use_batch"), check("ref_in_uncond", syncVisibleFields),
      check("ref_guidance_on", syncVisibleFields),
    );
    const guidance = element("div", "sr-grid sr-guidance");
    guidance.append(
      numeric("ref_guidance", 0, 15, 0.1), numeric("ref_end", 0, 1, 0.01),
      select("correction", ["apg", "rescale", "none"]),
      element("span", "sr-guidance-tip", text("guidanceTip")),
    );
    const caption = aioCreateTextareaInput(settings.ref_caption);
    caption.oninput = () => saveSetting("ref_caption", caption.value);
    const label = field("ref_caption", text("ref_caption"), caption);
    label.className = "sr-caption";
    controls.append(extra, guidance, label);
  }

  function renderControls() {
    const { panel } = settings;
    root.dataset.panel = panel;
    for (const tab of header.querySelectorAll("button")) {
      tab.setAttribute("aria-pressed", String(tab.dataset.tab === panel));
    }
    const line = element("div", "sr-line");
    const refreshButton = button("refresh", "↻", refresh);
    refreshButton.title = text("refresh");
    refreshButton.setAttribute("aria-label", text("refresh"));
    adapter.onchange = () => {
      saveSetting("adapter", adapter.value);
      adapter.title = adapter.value;
      notify();
    };
    updateAdapter();
    line.append(field("adapter", text("adapter"), adapter), refreshButton);
    const grid = element("div", "sr-grid");
    const modes = ["char", "cs", "style"];
    const mode = panel === "mix"
      ? select("character_mode", ["char", "cs"], "mode")
      : select(panel === "basic" ? "mode" : "advanced_mode",
        panel === "basic" ? [...modes, "mix"] : modes, "mode", () => {
          syncVisibleFields();
          renderReferences();
        });
    grid.append(mode, numeric("fidelity", 0, 1, 0.05));
    if (panel === "mix") {
      grid.append(numeric("character_strength", 0, 2, 0.05), numeric("style_strength", 0, 2, 0.05));
    }
    controls.replaceChildren(line, stageFields(), grid, check("two_characters", () => {
      syncVisibleFields();
      renderReferences();
    }), refs);
    if (panel === "advanced") advancedFields();
    syncVisibleFields();
    renderReferences();
  }

  function syncEnabled() {
    controls.disabled = !settings.enabled;
    if (settings.enabled && !catalog) refresh();
    notify();
  }

  function render() {
    const tabs = element("div", "sr-tabs");
    for (const key of Object.keys(LIMITS)) {
      const tab = button("tab", text(key), () => {
        if (settings.panel === key) return;
        saveSetting("panel", key);
        renderControls();
        body.scrollTop = 0;
      });
      tab.dataset.tab = key;
      tabs.append(tab);
    }
    header.replaceChildren(tabs, check("enabled", syncEnabled));
    renderControls();
    syncEnabled();
  }

  const unwatch = easyuseAnimaWatchLocale(language => {
    text = snapRefLabels(language);
    render();
  });
  for (const name of ["pointerdown", "pointerup", "mousedown", "mouseup", "click",
    "dblclick", "keydown", "keyup"]) {
    root.addEventListener(name, event => {
      if (event.target.closest("button, input, select, textarea, label")) event.stopPropagation();
    });
  }

  // Node 2.0 handles canvas zoom on an ancestor before events reach the DOM widget.
  function wheel(event) {
    if (!body.contains(event.target) || !event.deltaY) return;
    const canScroll = el => event.deltaY < 0 ? el.scrollTop > 0
      : el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    if (event.target instanceof HTMLTextAreaElement && canScroll(event.target) || canScroll(body)) {
      event.stopPropagation();
    }
  }
  window.addEventListener("wheel", wheel, { capture: true, passive: true });

  return {
    root,
    renderReferences() {
      updateAdapter();
      renderReferences();
    },
    configure(value) {
      uploads.clear();
      settings = readSnapRefSettings(value);
      save(settings);
      render();
    },
    dispose() {
      disposed = true;
      uploads.clear();
      unwatch();
      window.removeEventListener("wheel", wheel, true);
    },
  };
}
