// @ts-check
import { disposeExternalAutocompleteInputs } from "../../autocomplete/entry_lifecycle.js";
import { canvasText as t } from "./text.js";
import { button, el, input, renderTargets, setUnavailable, unsupported } from "./controls.js";
import { SCENE, setTarget, targetIds } from "./targets.js";

// One DOM editor per field, even when several areas share it. Switching
// selection only filters rows, preserving the text, caret and classifier.
export function createInspector(shell, owner) {
  const { tabs, prompts, regions } = shell;
  const rows = new Map(), picks = new Map();
  const viewButtons = new Map();
  const review = el("section", "review");
  const actions = el("div", "row field-actions");
  let view = owner.selected() == null ? "all" : "selection";
  let choices = [];
  const observer = new ResizeObserver(entries => {
    for (const { target } of entries) {
      const entry = rows.get(target.getAttribute("data-field"));
      if (entry && target.isConnected && target.clientWidth) entry.resize?.();
    }
  });
  shell.cleanup.push(() => observer.disconnect());

  function switchView(next) {
    view = next;
    prompts.scrollTop = 0;
    refresh();
  }
  for (const key of ["selection", "all", "review"]) {
    const b = button(key, () => switchView(key));
    b.dataset.view = key;
    viewButtons.set(key, b);
    tabs.append(b);
  }

  function preview() {
    review.replaceChildren(el("h3", "", t("raw")));
    for (const pane of ["positive", "negative"]) {
      const fields = owner.fields().filter(f => f.pane === pane && f.enabled !== false && f.text?.trim());
      for (const id of [SCENE, owner.selected()]) {
        const region = choices.find(c => c.id === id);
        if (id !== SCENE && (!region || region.enabled === false || owner.visible?.(id) === false)) continue;
        const text = fields.filter(f => targetIds(f).includes(id)).map(f => f.text).join("\n");
        if (!text && (pane === "negative" || id !== SCENE)) continue;
        const label = (pane === "negative" ? t("negative") + " · " : "") + (region?.label || t("scene"));
        review.append(el("h3", "", label), el("div", "source", text || "—"));
      }
    }
  }

  function refresh() {
    const selected = owner.selected();
    if (selected == null && view === "selection") view = "all";
    for (const [key, b] of viewButtons) {
      if (key === "selection") setUnavailable(b, selected == null ? "first" : "");
      b.setAttribute("aria-pressed", String(view === key));
    }
    for (const [id, pick] of picks) {
      const n = owner.fields().filter(f => targetIds(f).includes(id)).length;
      pick.setAttribute("aria-pressed", String(selected === id));
      pick.textContent = choices.find(c => c.id === id).label + " · " + n;
    }
    for (const { field, block, targets } of rows.values()) {
      const ids = targetIds(field);
      const local = ids.includes(selected);
      const missing = !ids.length || ids.some(id => id !== SCENE && !picks.has(id));
      block.hidden = view === "review" || (view === "selection" && !local && !missing);
      block.classList.toggle("connected", local);
      block.style.setProperty("--accent", choices.find(c => c.id === selected)?.color || "transparent");
      for (const check of targets.querySelectorAll("input")) {
        check.parentElement.classList.toggle("active", check.value === String(selected));
      }
    }
    actions.hidden = view === "review";
    if (owner.globalNegative && actions.lastElementChild) {
      setUnavailable(actions.lastElementChild, view === "selection" ? "globalNegative" : "");
    }
    review.hidden = view !== "review";
    if (!review.hidden) preview();
  }

  function assign(entry) {
    const { targets, field } = entry;
    renderTargets(targets, field, choices, (id, checked) => {
      owner.remember();
      setTarget(field, id, checked, choices);
      assign(entry);
      if (view === "selection" && !targetIds(field).includes(owner.selected())) view = "all";
      refresh();
      owner.changed();
    }, owner.fixed);
  }

  function createField(field) {
    const block = el("section", "field");
    const row = el("div", "row");
    const title = owner.label(field) || (field.pane === "negative" ? t("negative") : t("prompt"));
    if (!owner.fixed) {
      const enabled = input("checkbox", "enabled");
      enabled.checked = field.enabled !== false;
      enabled.onchange = () => {
        owner.remember();
        field.enabled = enabled.checked;
        owner.changed();
      };
      row.append(enabled);
    }
    if (field.pane === "negative") row.append(el("span", "warn", t("negative")));
    const label = input("text", "name");
    label.className = "grow";
    label.placeholder = title;
    label.value = field.label || "";
    label.readOnly = !!owner.fixed;
    owner.bindText(label, value => { field.label = value; });
    row.append(label);
    const targets = el("div", "row");
    const writing = el("div", "writing");
    const area = document.createElement("textarea");
    area.dataset.field = field.id;
    area.value = field.text || "";
    area.rows = Math.max(2, Math.min(6, area.value.split("\n").length + 1));
    area.placeholder = title;
    area.ariaLabel = title;
    owner.bindText(area, value => { field.text = value; });
    writing.append(area);
    block.append(row, targets, writing);
    const entry = { block, row, targets, field, area };
    rows.set(field.id, entry);
    assign(entry);
    entry.resize = owner.decorate(entry);
    area.addEventListener("focus", () => {
      const ids = targetIds(field);
      const first = choices.find(c => ids.includes(c.id));
      if (first && !ids.includes(owner.selected())) owner.select(first.id);
    });
    observer.observe(area);
    return block;
  }

  function build(focusId = null) {
    const scroll = prompts.scrollTop;
    observer.disconnect();
    disposeExternalAutocompleteInputs(window, prompts);
    rows.clear();
    picks.clear();
    choices = owner.regions();
    regions.replaceChildren();
    for (const { id, color } of choices) {
      const pick = button("region", () => { owner.select(id); switchView("selection"); });
      pick.style.setProperty("--area", color);
      pick.dataset.region = String(id);
      picks.set(id, pick);
      regions.append(pick);
    }
    if (!choices.length) regions.append(el("span", "muted", t("empty")));
    actions.replaceChildren();
    for (const pane of ["positive", "negative"]) {
      const key = pane === "positive" ? "prompt" : "negative";
      if (owner.fixed) {
        actions.append(unsupported(key, "basic"));
        continue;
      }
      const add = button(key, () => {
        owner.remember();
        const field = owner.add(pane, view === "selection" ? owner.selected() : null);
        if (targetIds(field).includes(SCENE)) view = "all";
        build(field.id);
        owner.changed();
      }, pane === "positive" ? t(key) : "+ " + t(key));
      actions.append(add);
    }
    prompts.replaceChildren(...owner.fields().map(createField), actions, review);
    refresh();
    prompts.scrollTop = scroll;
    if (focusId) rows.get(focusId)?.area.focus();
  }

  function rename() {
    choices = owner.regions();
    for (const entry of rows.values()) assign(entry);
    refresh();
  }
  return { build, refresh, rename, switchView };
}
