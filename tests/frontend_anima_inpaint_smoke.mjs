import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createFakeDocument } from "./frontend_support/fake_dom.mjs";

function moduleURL(url) {
  const source = url.pathname.endsWith("/scripts/api.js") ? "export const api = globalThis.api;"
    : url.pathname.endsWith("/scripts/app.js") ? "export const app = globalThis.app;"
    : readFileSync(url, "utf8").replace(/from "(\.[^"]+\.js)"/g,
      (_, path) => 'from "' + moduleURL(new URL(path, url)) + '"');
  return "data:text/javascript;base64," + Buffer.from(source).toString("base64");
}

globalThis.document = createFakeDocument();
globalThis.window = document.body;
let extension;
globalThis.app = { registerExtension: value => { extension = value; } };
globalThis.api = { apiURL: path => "/prefix" + path };
const create = document.createElement.bind(document);
document.createElement = tag => {
  const element = create(tag);
  if (tag === "dialog") {
    element.showModal = () => { element.open = true; };
    element.close = () => { element.open = false; element.onclose(); };
  }
  if (tag === "canvas") {
    element.getContext = () => ({
      scale() {}, beginPath() {}, clearRect() {}, fill() {}, stroke() {}, arc() {}, moveTo() {}, lineTo() {},
    });
    element.boundingClientRect = { left: 12, top: 34, width: 256, height: 128 };
  }
  return element;
};
const { readSnapshot } = await import(moduleURL(new URL("../web/js/aio/inpaint_editor.js", import.meta.url)));
await import(moduleURL(new URL("../web/js/easyuse_anima_inpaint.js", import.meta.url)));

class Editor {
  comfyClass = "EasyUseAnimaAIOInpaint";
  id = 42;
  graph = {};
  inputs = [{ name: "mask", link: null }];
  widgets = [{ name: "mode", value: "capture_first_pass" }, { name: "snapshot", value: "" }];
  addDOMWidget(name, type, root, options) {
    assert.equal(options.serialize, false);
    assert.equal(this.root, undefined);
    this.root = root;
    return {};
  }
}
extension.beforeRegisterNodeDef(Editor, { name: "EasyUseAnimaAIOInpaint" });
const editor = new Editor();
editor.onNodeCreated();
const [mode, storage] = editor.widgets;
assert.ok(storage.hidden && storage.serialize && storage.options.serialize);
assert.equal(storage.computeLayoutSize().height, 0);
const key = JSON.parse(storage.serializeValue()).capture_key;
assert.ok(key && !storage.value);
const capture = {
  id: "unique", editor_id: "42", capture_key: key, stage: "first_pass", width: 1024, height: 512,
  preview: { type: "temp", filename: "frame 42.png", subfolder: "example" },
  batch_index: 3,
};
const invalid = overrides => assert.equal(readSnapshot(JSON.stringify({ ...capture, strokes: [], ...overrides })), null);
invalid({ preview: { ...capture.preview, filename: "https://example.com/image" } });
invalid({ preview: { ...capture.preview, subfolder: "../" } });
invalid({ width: -1 });
const stroke = { points: [[0, 0]], size: 12, erase: false };
invalid({ strokes: [ { ...stroke, size: 513 } ] });
invalid({ strokes: [ { ...stroke, points: [[1024, 0]] } ] });
invalid({ strokes: Array(1001).fill(stroke) });
invalid({ strokes: [ { ...stroke, points: Array(20001).fill([1, 1]) } ] });

let upstream = editor;
let executed = 0;
const generator = {
  graph: editor.graph, comfyClass: "EasyUseAnimaAIOGenerator",
  inputs: [{ name: "inpaint", link: 99 }],
  getInputNode: index => index === 0 ? upstream : null,
  onExecuted() { return ++executed; },
};
extension.nodeCreated(generator);
extension.nodeCreated(generator);
function publish(overrides = {}) {
  return generator.onExecuted({ easyuse_anima_edit: [{ ...capture, ...overrides }] });
}
assert.equal(publish({ editor_id: "55" }), 1);
publish({ capture_key: "foreign" });
publish({ stage: "highres" });
const other = new Editor();
other.onNodeCreated();
other.widgets[1].serializeValue();
upstream = other;
publish();
generator.graph = other.graph;
publish();
assert.equal(other.widgets[1].value, "");
assert.equal(storage.value, "");
upstream = editor;
generator.graph = editor.graph;
publish();
assert.deepEqual(JSON.parse(storage.value), { ...capture, strokes: [] });
publish({ id: "late" });
assert.equal(JSON.parse(storage.value).id, "unique");
const saved = storage.value;
const open = () => {
  const edit = editor.root.querySelector("button");
  assert.equal(edit.disabled, false);
  edit.onclick();
  const dialog = document.body.querySelector("dialog");
  const image = dialog.querySelector("img");
  assert.equal(image.src, "/prefix/view?filename=frame+42.png&subfolder=example&type=temp");
  image.onload();
  return {
    find: name => dialog.querySelectorAll("button").find(item => item.textContent === name),
    canvas: dialog.querySelector("canvas"), dialog,
  };
};
const start = { button: 0, pointerId: 1, clientX: 140, clientY: 98 };
const end = { ...start, clientX: 268, clientY: 162 };
const first = open();
first.canvas.onpointerdown(start);
first.canvas.onpointerup(end);
first.find("Cancel").onclick();
assert.equal(mode.value, "capture_first_pass");
assert.equal(storage.value, saved);
const { canvas, find, dialog } = open();
find("Apply").onclick();
assert.ok(dialog.open);
find("Original").onclick();
assert.ok(canvas.hidden);
find("Show mask").onclick();
canvas.onpointerdown(start);
canvas.onpointerup(start);
find("Clear").onclick();
canvas.onpointerdown(start);
canvas.onpointermove(end);
canvas.onpointerup(end);
find("Erase").onclick();
canvas.onpointerdown(end);
canvas.onpointerup(end);
find("Undo").onclick();
canvas.onpointerdown(start);
canvas.onpointerup(start);
editor.inputs[0].link = 12;
find("Apply").onclick();
assert.ok(dialog.open);
assert.match(dialog.querySelector("output").textContent, /Disconnect MASK/);
editor.inputs[0].link = null;
find("Apply").onclick();
assert.ok(!dialog.open);
assert.equal(mode.value, "inpaint");
const edited = JSON.parse(storage.serializeValue());
assert.equal(edited.batch_index, 3);
assert.deepEqual(edited.strokes, [
  { size: 48, erase: false, points: [[512, 256], [1023, 511]] },
  { size: 48, erase: true, points: [[512, 256]] },
]);
const serialized = { widgets_values: [mode.value, ""] };
editor.onSerialize(serialized);
assert.deepEqual(serialized.widgets_values, ["inpaint", JSON.stringify(edited)]);
storage.value = "";
editor.onConfigure(serialized);
assert.deepEqual(JSON.parse(storage.serializeValue()), edited);
const stale = open();
storage.value = saved;
stale.find("Apply").onclick();
assert.equal(storage.value, saved);
assert.ok(stale.dialog.open);
editor.onRemoved();
other.onRemoved();
assert.ok(!stale.dialog.open);
console.log("Anima inpaint frontend smoke passed");
