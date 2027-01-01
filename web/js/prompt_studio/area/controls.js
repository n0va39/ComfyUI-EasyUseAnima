// @ts-check
import { installAvailabilityHints, lockedControl } from "../../ui/availability.js";
import { canvasText as t } from "./text.js";
import { SCENE, targetIds, targetLock } from "./targets.js";

export function el(tag, className = "", text = "") {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function button(key, handler, label = t(key)) {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  b.title = t(key);
  b.onclick = handler;
  return b;
}

export function input(type, key) {
  const control = document.createElement("input");
  control.type = type;
  control.title = t(key);
  control.setAttribute("aria-label", t(key));
  return control;
}

export function unsupported(key, reason, label = t(key)) {
  return lockedControl(button(key, null, label), t(reason));
}

export function setUnavailable(control, reason, anchor = control) {
  control.disabled = !!reason;
  if (reason) {
    anchor.dataset.euaLock = t(reason);
    control.setAttribute("aria-description", t(reason));
  } else {
    delete anchor.dataset.euaLock;
    control.removeAttribute("aria-description");
  }
}

export function installAreaControls() {
  installAvailabilityHints();
  if (document.getElementById("eua-area-controls")) return;
  const style = el("style");
  style.id = "eua-area-controls";
  style.textContent = `
    .eua-target-list { display:flex; align-items:center; flex-wrap:wrap; gap:5px; min-width:0; }
    .eua-target-list .target {
      display:inline-flex; align-items:center; gap:5px; cursor:pointer; min-width:0;
      border:1px solid #8798ad50; padding:3px 7px; border-radius:6px; font:12px/1.4 system-ui;
      overflow-wrap:anywhere; background:#1e2939; color:#c7d1e1; box-sizing:border-box;
    }
    .eua-target-list label.target input[type=checkbox] { appearance:auto; width:13px; height:13px;
      flex:none; margin:0; padding:0; accent-color:var(--box); }
    .eua-target-list .target:has(:checked) { border-color:var(--box); color:#fff;
      background:color-mix(in srgb, var(--box) 16%, #151e2d); }
    .eua-target-list .target.active { box-shadow:inset 0 -2px var(--box); }
    .eua-target-list .eua-lock { max-width:100%; }
    .eua-target-list .eua-lock:has(:checked) .target { filter:none; opacity:.94; }
    .eua-target-list small {color:#ffc787}
    .eua-rc [data-eua-lock]:disabled, .eua-rc [data-eua-lock] input:disabled {
      cursor:not-allowed; filter:grayscale(1); opacity:.52;
    }
  `;
  document.head.append(style);
}

// All target changes go through the owner's write path. Never determine
// assignments from child positions or from the translated display labels.
export function renderTargets(row, field, regions, change, fixed = false) {
  installAreaControls();
  row.classList.add("eua-target-list");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", t("scope"));
  const ids = targetIds(field);
  const choices = [{ id: SCENE, label: t("scene"), color: "#acbed6" }, ...regions];
  const items = choices.map(choice => {
    const label = el("label", "target");
    const check = input("checkbox", "scope");
    check.value = String(choice.id);
    check.ariaLabel = choice.label;
    check.removeAttribute("title");
    check.checked = ids.includes(choice.id);
    label.style.setProperty("--box", choice.color);
    label.append(check, el("span", "", choice.label));
    const reason = targetLock(field, choice.id, regions, fixed);
    if (reason) {
      check.disabled = true;
      return lockedControl(label, t(reason));
    }
    check.onchange = () => {
      if (choice.id === SCENE && !field.targets && !check.checked) {
        check.checked = true;
        return;
      }
      change(choice.id, check.checked);
    };
    return label;
  });
  const note = el("small", "warn");
  if (!ids.length) note.textContent = t("none");
  else if (ids.some(id => !choices.some(c => c.id === id))) note.textContent = t("missing");
  note.hidden = !note.textContent;
  row.replaceChildren(...items, note);
  return note;
}
