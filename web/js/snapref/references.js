// @ts-check

import {
  aioCreateNumberInput, aioCreateSelectInput, aioReconcileSelectInput,
} from "../aio/dom_controls.js";
import { easyuseAnimaFetchComfyJson } from "../easyuse_anima_api.js";
import { inputFile, usesDuoLayout } from "./state.js";

export function element(tag, className = "", text = "") {
  const item = document.createElement(tag);
  item.className = className;
  item.textContent = text;
  return item;
}

export function button(action, text, callback) {
  const control = document.createElement("button");
  control.type = "button";
  control.dataset.action = action;
  control.textContent = text;
  control.onclick = callback;
  return control;
}

export function field(key, title, control) {
  control.dataset.field = key;
  const label = element("label", "", title);
  if (control.type === "checkbox") label.prepend(control);
  else label.append(control);
  return label;
}

export function choice(value, keys, text, update) {
  const select = aioCreateSelectInput(keys.map(key => ({ value: key, label: text(key) })), value);
  select.onchange = () => update(select.value);
  return select;
}

export function number(value, min, max, step, update) {
  const control = aioCreateNumberInput(value, String(step));
  control.min = String(min);
  control.max = String(max);
  control.oninput = () => {
    if (Number.isFinite(control.valueAsNumber)) {
      value = Math.max(min, Math.min(max, control.valueAsNumber));
      update(value);
    }
  };
  control.onchange = () => { control.value = String(value); };
  return control;
}

function options(input) {
  return Array.isArray(input?.[0]) ? input[0] : input?.[1]?.options;
}

export async function snapRefCatalog(api) {
  async function inputs(id) {
    const data = await easyuseAnimaFetchComfyJson(api, "/object_info/" + id);
    return data?.[id]?.input?.required;
  }
  const [loras, images] = await Promise.all([inputs("LoraLoader"), inputs("LoadImage")]);
  return {
    adapters: (options(loras?.lora_name) || []).filter(name => /snapref|anima_ref_kv/i.test(name)),
    images: (options(images?.image) || []).filter(inputFile),
  };
}

export async function uploadReference(api, file) {
  if (!inputFile(file?.name)) throw new Error("Unsupported image file");
  const body = new FormData();
  body.append("image", file);
  body.append("type", "input");
  const result = await easyuseAnimaFetchComfyJson(api, "/upload/image", { method: "POST", body });
  if (!inputFile(result?.name) || result.subfolder) throw new Error("Invalid input filename");
  return result.name;
}

export function createReferenceCard({
  api, text, settings, index, linked, ref, images, pending, onUpload, onRemove, update,
}) {
  const mix = settings.panel === "mix";
  const card = element("div", "sr-card");
  card.dataset.reference = String(index + 1);
  const role = index < 2 ? "char" : "style";
  const name = mix ? text(role) + " " + (1 + index % 2) : text("reference") + " " + (index + 1);
  const title = element("div", "sr-line");
  title.append(element("span", "sr-name", name));
  const fields = element("div", "sr-fields");
  fields.append(title);

  const picker = document.createElement("input");
  picker.type = "file";
  picker.accept = ".png,.jpg,.jpeg,.webp,.bmp,.avif";
  picker.hidden = true;
  picker.onchange = () => {
    if (picker.files?.length) onUpload(picker.files[0]);
    picker.value = "";
  };
  const thumb = button("upload", linked ? "IMAGE" : "+ " + text("upload"), () => picker.click());
  thumb.className = "sr-thumb";
  thumb.disabled = linked;
  thumb.title = linked ? text("linked") : text("upload");
  thumb.setAttribute("aria-label", thumb.title + " · " + name);
  if (linked) {
    title.append(element("span", "", text("linked") + " · " + (index + 1)));
  } else {
    const remove = button("remove", "×", onRemove);
    remove.className = "sr-remove";
    remove.title = text("remove");
    remove.setAttribute("aria-label", text("remove") + " · " + name);
    title.append(remove);
    const preview = document.createElement("img");
    preview.alt = "";
    preview.draggable = false;
    preview.onerror = () => { preview.hidden = true; };
    const select = aioCreateSelectInput([], "");
    select.dataset.field = "file";
    select.setAttribute("aria-label", text("file") + " · " + name);
    const setPreview = (file) => {
      preview.hidden = !inputFile(file);
      if (!preview.hidden) {
        const query = new URLSearchParams({ filename: file, type: "input", preview: "webp;80" });
        preview.src = api.apiURL("/view?" + query);
      }
      select.title = file;
    };
    setPreview(ref.file);
    thumb.append(preview);
    if (pending) thumb.setAttribute("aria-busy", "true");
    let choices;
    let count;
    const fillFiles = () => {
      const names = images();
      if (names === choices && names.length === count) return;
      choices = names;
      count = names.length;
      const files = [{ value: "", label: text("file") }, ...names];
      aioReconcileSelectInput(select, files);
    };
    // In large input folders don't create eight copies of the full menu on every edit.
    select.append(new Option(ref.file || text("file"), ref.file));
    select.value = ref.file;
    select.onfocus = fillFiles;
    select.onpointerdown = fillFiles;
    select.onchange = () => {
      thumb.setAttribute("aria-busy", "false");
      update({ file: select.value });
      setPreview(select.value);
    };
    fields.append(select);
    card.ondragover = event => {
      if (event.dataTransfer?.types.includes("Files")) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    card.ondrop = event => {
      const file = event.dataTransfer?.files[0];
      if (!file) return;
      event.preventDefault();
      event.stopPropagation();
      if (settings.enabled) onUpload(file);
    };
  }
  if (!mix) {
    const controls = element("div", "sr-line");
    const weight = number(ref.weight, 0, 2, 0.05, value => update({ weight: value }));
    if (settings.panel === "advanced" && settings.multi_layout === "stitch" && !usesDuoLayout(settings)) {
      weight.title = text("stitchTip");
    }
    if (settings.panel === "basic" && settings.mode === "mix") {
      const select = choice(ref.role, ["char", "cs", "style"], text, value => update({ role: value }));
      controls.append(field("role", text("role"), select));
    }
    controls.append(field("weight", text("weight"), weight));
    fields.append(controls);
  }
  card.append(thumb, picker, fields);
  return card;
}
