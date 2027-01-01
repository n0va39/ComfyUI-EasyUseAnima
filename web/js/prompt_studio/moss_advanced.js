// @ts-check

import { easyuseAnimaText } from "../easyuse_anima_i18n.js";
import { createAdvancedFieldElement, remeasureAdvancedTextareaHeightsForWidth } from "./advanced_fields_ui.js";
import {
  registerAdvancedAutocompleteInput, scheduleAdvancedFieldHighlight, updateAdvancedFieldHighlight,
} from "./advanced_highlights.js";
import { disposeAdvancedAutocompleteInputs } from "./advanced_node_ui.js";
import { disconnectAdvancedEditorWidthObserver, observeAdvancedEditorWidth } from "./advanced_layout_controller.js";
import { ADVANCED_NATIVE_CONTROL_EVENTS } from "./constants.js";
import { updateAdvancedEditorWidth } from "./layout.js";
import { createMossBoxes, hideMossWidget, mossColors, peCheckbox, peStyle } from "./moss_editor.js";
import { mossResolutionBar } from "./moss_resolution.js";
import { setAdvancedEditorElement, setAdvancedFields } from "./state.js";
import { ensureAdvancedStyle } from "./style.js";
import { psText } from "./text.js";
import { guardAdvancedEditorNativeControlEvent } from "./wheel.js";

const strings = {
  en: {
    links: "Linked prompts", unlinked: "No prompt linked", empty: "Empty", off: "Off", lettering: "Only lettering will be used", skipped: "Not sent · add a description",
    scene: "Scene", name: "Field name", add: "+ Prompt", none: "Not applied",
    caption: "Caption", tags: "Tags", target: "Apply to", description: "Enter a prompt",
    neg: "Negative prompt", format: "Prompt format", sceneName: "Whole scene",
  },
  ko: {
    links: "연결된 칸", unlinked: "연결된 칸 없음", empty: "빈 칸", off: "꺼짐", lettering: "표시 글자만 적용", skipped: "출력 제외 · 설명을 연결하세요",
    scene: "전체 장면", name: "칸 이름", add: "+ 프롬프트", none: "적용 안 됨",
    caption: "문장", tags: "태그", target: "적용 대상", description: "프롬프트를 입력하세요",
    neg: "네거티브 프롬프트", format: "입력 형식", sceneName: "전체 장면",
  },
  ja: {
    links: "適用欄", unlinked: "適用欄なし", empty: "空欄", off: "オフ", lettering: "文字のみ適用", skipped: "出力対象外 · 説明を追加してください",
    scene: "全体", name: "欄の名前", add: "+ プロンプト", none: "未適用",
    caption: "文章", tags: "タグ", target: "適用先", description: "プロンプトを入力",
    neg: "ネガティブプロンプト", format: "入力形式", sceneName: "シーン全体",
  },
  zh: {
    links: "关联提示词", unlinked: "未关联提示词", empty: "空白", off: "已关闭", lettering: "仅应用文字", skipped: "不输出 · 请添加描述",
    scene: "全局", name: "提示词栏名称", add: "+ 提示词", none: "未应用",
    caption: "描述", tags: "标签", target: "应用于", description: "输入提示词",
    neg: "负面提示词", format: "输入格式", sceneName: "整个场景",
  },
};
const t = key => easyuseAnimaText(strings, key);

const style = peStyle + `
.eua-moss-advanced {height:100%; padding:4px 6px 8px 2px; scrollbar-gutter:stable}
.eua-moss-advanced .eua-moss {height:auto; padding:0; margin:5px 0 10px}
.eua-moss-advanced .eua-moss .stage {flex:none; height:clamp(180px,26vh,310px); resize:vertical}
.eua-moss-advanced .eua-moss input:not([type=color]) {flex:1}
.eua-moss-advanced .eua-moss textarea {height:42px}
.eua-moss-advanced .easyuse-anima-field-header {margin-bottom:3px}
.eua-moss-advanced .easyuse-anima-field-label {display:flex; align-items:center; flex:1; gap:4px; min-width:0}
.eua-moss-advanced .easyuse-anima-field-label :is(input[type=text],select) {min-width:0; color:inherit; background:var(--comfy-input-bg,#18202b); border:1px solid #68778c75; border-radius:4px; padding:3px 5px; font:inherit}
.eua-moss-advanced .easyuse-anima-field-label input[type=text] {flex:1}
.eua-moss-advanced .easyuse-anima-field-label select {cursor:pointer}
.eua-moss-advanced .easyuse-anima-advanced-field {margin-bottom:10px}
.eua-moss-targets {display:flex; align-items:center; flex-wrap:wrap; gap:4px; margin:4px 0}
.eua-moss-targets label {display:flex; gap:4px; align-items:center; border:1px solid #64748b61; padding:2px 5px; border-radius:5px; color:#b9c5d6; cursor:pointer; max-width:100%; box-sizing:border-box}
.eua-moss-targets label:has(:checked) {border-color:var(--box); background:#203044; color:#f0f6ff}
.eua-moss-targets label span {max-width:18em; overflow:hidden; text-overflow:ellipsis; white-space:nowrap}
.eua-moss-targets input {margin:0; accent-color:var(--box); cursor:pointer}
.eua-moss-targets label.active {box-shadow:inset 0 -2px var(--box)}
.eua-moss-advanced .box-links {display:flex; flex-wrap:wrap; align-items:center; gap:5px; margin:0 0 8px; font:12px system-ui}
.eua-moss-advanced .box-links[hidden] {display:none}
.eua-moss-advanced .box-links button {cursor:pointer; color:inherit; font:inherit; padding:3px 7px; max-width:min(100%,240px); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; background:#64748b20; border:1px solid #64748b80; border-radius:6px}
.eua-moss-advanced .box-links button:hover {border-color:currentColor}
.eua-moss-advanced .box-links button.enhance {color:#7cdec2; background:#15423f}
.eua-moss-advanced .box-links small {color:#ffbf75; font-size:12px}
.eua-moss-advanced .easyuse-anima-advanced-field.linked {box-shadow:inset 3px 0 var(--box)}
.eua-moss-targets small {color:#ffbf75; font-size:12px}
`;

function element(tag, className = "", text = "") {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

/** @param {any} node */
export function mountCaptionStudio(node) {
  ensureAdvancedStyle();
  const layout = node.comfyClass === "EasyUseMossPromptStudioAdvanced";
  const width = hideMossWidget(node, "width");
  const height = hideMossWidget(node, "height");
  const storage = hideMossWidget(node, "advanced_fields");
  const editor = setAdvancedEditorElement(node, element("div", "easyuse-anima-advanced-editor eua-moss-advanced"));
  const panes = element("div", "easyuse-anima-advanced-panes");
  const targets = new Map();
  const links = element("div", "box-links");
  let boxes = [];
  let active;
  let fields = [];
  let next = 0;
  const nextId = () => "m" + (++next);
  const boxEditor = layout ? createMossBoxes(node, {
    nextId,
    select(items, box) {
      const changed = boxes !== items || items.length !== targetCount;
      boxes = items;
      active = box;
      if (changed) renderTargets();
      else markActive();
    },
    remove(id) {
      const assignments = [];
      for (const field of fields) {
        const index = field.targets.indexOf(id);
        if (index < 0) continue;
        assignments.push({ id: field.id, index });
        field.targets.splice(index, 1);
      }
      save();
      return assignments;
    },
    restore(id, assignments) {
      // Keep edits made since deletion, including new targets and removed fields.
      for (const entry of assignments) {
        const field = fields.find(item => item.id === entry.id);
        if (field && !field.targets.includes(id)) field.targets.splice(entry.index, 0, id);
      }
      save();
    },
    rename(box) {
      const i = boxes.indexOf(box);
      const text = boxLabel(box, i);
      for (const row of targets.values()) {
        const label = row.children[i + 1];
        label.title = label.lastElementChild.textContent = text;
      }
    },
  }) : null;
  let targetCount = 0;

  function save() {
    updateLinks();
    const value = JSON.stringify(fields);
    if (storage.value === value) return;
    storage.value = value;
    storage.callback?.(value);
    node.setDirtyCanvas(true, true);
  }

  function updateLinks() {
    if (!layout) return;
    links.hidden = !active;
    if (!active) return;
    const children = [];
    const counts = { positive: 0, negative: 0 };
    let applied = false;
    for (const [field, row] of targets) {
      const n = ++counts[field.pane];
      const block = row.closest(".easyuse-anima-advanced-field");
      const assigned = field.targets.includes(active.id);
      block.classList.toggle("linked", assigned);
      if (!assigned) continue;
      block.style.setProperty("--box", mossColors[boxes.indexOf(active) % mossColors.length]);
      const sign = field.pane === "negative" ? "−" : "+";
      const status = field.enabled === false ? t("off") : !field.text.trim() ? t("empty") : "";
      const name = field.label.trim() || field.text.trim().slice(0, 22);
      const caption = [sign + n, name, field.pe ? "PE" : "", status].filter(Boolean).join(" · ");
      const button = element("button", field.pe && !status ? "enhance" : "", caption);
      button.type = "button";
      button.title = caption + "\n" + field.text;
      button.onclick = () => {
        block.scrollIntoView({ block: "nearest" });
        block.querySelector("textarea").focus({ preventScroll: true });
      };
      children.push(button);
      if (!status) applied = true;
    }
    const title = element("span", "", children.length ? t("links") : t("unlinked"));
    if (!applied) children.push(element("small", "", active.type === "text" && active.text ? t("lettering") : t("skipped")));
    links.replaceChildren(title, ...children);
  }

  function markActive() {
    updateLinks();
    for (const input of panes.querySelectorAll(".eua-moss-targets input")) {
      input.parentElement.classList.toggle("active", input.value === active?.id);
    }
  }

  function boxLabel(box, index) {
    return "BBox " + (index + 1) + (box.name ? " · " + box.name : "");
  }

  function refreshAssignment(field, row, hint) {
    hint.hidden = field.targets.length > 0;
    const name = row.parentElement.querySelector("input[type=text]");
    name.placeholder = field.targets.length === 1 && field.targets[0] === "scene" ? t("sceneName") : t("name");
  }

  function renderTargets() {
    if (!layout) return;
    targetCount = boxes.length;
    const choices = [{ id: "scene", label: t("scene"), color: "#c3cddc" },
      ...boxes.map((box, i) => ({
        id: box.id, color: mossColors[i % mossColors.length],
        label: boxLabel(box, i),
      }))];
    for (const [field, row] of targets) {
      row.replaceChildren();
      const hint = element("small", "", t("none"));
      for (const choice of choices) {
        const label = element("label");
        label.style.setProperty("--box", choice.color);
        label.title = choice.label;
        const toggle = element("input");
        toggle.type = "checkbox";
        toggle.value = choice.id;
        toggle.checked = field.targets.includes(choice.id);
        toggle.onchange = () => {
          if (toggle.checked) field.targets.push(choice.id);
          else field.targets = field.targets.filter(id => id !== choice.id);
          refreshAssignment(field, row, hint);
          save();
        };
        label.append(toggle, element("span", "", choice.label));
        row.append(label);
      }
      refreshAssignment(field, row, hint);
      row.append(hint);
    }
    markActive();
  }

  function fieldBlock(field, index) {
    const tags = layout && field.format === "tags";
    const block = createAdvancedFieldElement(node, field, {
      writeAdvancedFields(_node, current, { render = false } = {}) {
        if (current !== fields) return;
        save();
        if (render) renderFields();
      },
      ...(tags ? { registerAdvancedAutocompleteInput, scheduleAdvancedFieldHighlight, updateAdvancedFieldHighlight } : {}),
    });
    const header = block.querySelector(".easyuse-anima-field-label");
    const name = element("input");
    name.type = "text";
    name.ariaLabel = name.title = t("name");
    name.value = field.label;
    name.oninput = () => { field.label = name.value; save(); };
    header.replaceChildren(String(index + 1) + ".", name);
    if (layout && field.pane === "positive") {
      const format = element("select");
      format.ariaLabel = format.title = t("format");
      for (const key of ["caption", "tags"]) format.add(new Option(t(key), key));
      format.value = field.format;
      format.onchange = () => {
        field.format = format.value;
        save();
        renderFields();
      };
      header.append(format);
    }
    header.append(peCheckbox(!!field.pe, checked => {
      field.pe = checked;
      save();
    }));
    const textarea = block.querySelector("textarea");
    textarea.placeholder = field.pane === "negative" ? t("neg") : t("description");
    if (!layout) {
      targets.set(field, header);
      return block;
    }
    const row = element("div", "eua-moss-targets");
    row.setAttribute("role", "group");
    row.ariaLabel = t("target");
    targets.set(field, row);
    block.querySelector(".easyuse-anima-field-header").after(row);
    return block;
  }

  function renderFields() {
    const scroll = editor.scrollTop;
    disposeAdvancedAutocompleteInputs(node);
    panes.replaceChildren();
    targets.clear();
    for (const pane of ["positive", "negative"]) {
      const section = element("section", "easyuse-anima-advanced-pane");
      const title = element("div", "easyuse-anima-advanced-pane-title", psText("advanced." + pane + "Prompt"));
      const actions = element("div", "easyuse-anima-advanced-actions");
      const add = element("button", "", t("add"));
      add.type = "button";
      add.onclick = () => {
        const field = {
          id: nextId(), pane, type: "general", label: "", text: "", format: "caption",
          enabled: true, targets: [active?.id || "scene"],
        };
        fields.push(field);
        save();
        renderFields();
        const name = targets.get(field).parentElement.querySelector("input[type=text]");
        name.focus({ preventScroll: true });
        name.closest(".easyuse-anima-advanced-field").scrollIntoView({ block: "nearest" });
      };
      actions.append(add);
      title.append(actions);
      section.append(title);
      fields.filter(field => field.pane === pane).forEach((field, index) => section.append(fieldBlock(field, index)));
      panes.append(section);
    }
    renderTargets();
    editor.scrollTop = scroll;
  }

  function load() {
    fields = setAdvancedFields(node, JSON.parse(storage.value));
    targets.clear();
    boxEditor?.load();
    for (const item of [...fields, ...boxes]) {
      if (/^m\d+$/.test(item.id)) next = Math.max(next, Number(item.id.slice(1)));
    }
    const bar = mossResolutionBar(node, width, height, () => {
      boxEditor?.paint();
      node.setDirtyCanvas(true, true);
    });
    editor.replaceChildren(element("style", "", style), bar, ...(boxEditor ? [boxEditor.root, links] : []), panes);
    renderFields();
    observeAdvancedEditorWidth(node, {
      remeasureAdvancedTextareaHeightsForWidth: () => remeasureAdvancedTextareaHeightsForWidth(node, {
        writeAdvancedFields: save,
      }),
    });
  }
  for (const event of ADVANCED_NATIVE_CONTROL_EVENTS) {
    editor.addEventListener(event, guardAdvancedEditorNativeControlEvent);
  }
  const configure = node.onConfigure;
  node.onConfigure = function (...args) {
    const result = configure?.apply(this, args);
    load();
    return result;
  };
  const resize = node.onResize;
  node.onResize = function (...args) {
    const result = resize?.apply(this, args);
    updateAdvancedEditorWidth(this);
    return result;
  };
  const removed = node.onRemoved;
  node.onRemoved = function (...args) {
    disconnectAdvancedEditorWidthObserver(this);
    disposeAdvancedAutocompleteInputs(this);
    return removed?.apply(this, args);
  };
  const panel = node.addDOMWidget("moss_advanced", "EasyUseMossAdvanced", editor, {
    serialize: false, hideOnZoom: false, getMinHeight: () => 450,
  });
  panel.computeLayoutSize = () => ({ minHeight: 450, minWidth: 425 });
  node.setSize([Math.max(570, node.size[0]), Math.max(layout ? 970 : 560, node.size[1])]);
  load();
}
