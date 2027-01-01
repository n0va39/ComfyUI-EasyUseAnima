import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createFakeDocument } from "./frontend_support/fake_dom.mjs";

function moduleURL(url) {
  const source = url.pathname.endsWith("/scripts/api.js") ? "export const api = globalThis.api;"
    : url.pathname.endsWith("/scripts/app.js") ? "export const app = globalThis.app;"
    : readFileSync(url, "utf8").replace(/from "(\.[^"]+\.js)"/g,
      (_, specifier) => 'from "' + moduleURL(new URL(specifier, url)) + '"');
  return "data:text/javascript;base64," + Buffer.from(source).toString("base64");
}

globalThis.document = createFakeDocument();
globalThis.window = document.body;
globalThis.requestAnimationFrame = fn => queueMicrotask(fn);
globalThis.Option = function (text, value) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = text;
  return option;
};
document.head = document.createElement("head");
document.getElementById = id => document.head.children.find(child => child.id === id);
const create = document.createElement.bind(document);
document.createElement = tag => {
  const el = create(tag);
  el.dataset = {};
  const read = el.getAttribute.bind(el);
  el.getAttribute = key => key.startsWith("data-") ? el.dataset[key.slice(5)] : read(key);
  return el;
};

const requests = [];
let extension;
globalThis.app = { registerExtension(value) { extension = value; } };
globalThis.api = {
  apiURL: url => url,
  async fetchApi(url) {
    requests.push(url);
    const id = url.split("/").at(-1);
    const required = id === "LoadImage" ? { image: [["face.png", "dir/sub.png", "log.txt"]] }
      : { lora_name: [["snapref_v3.safetensors", "anima_ref_kv.safetensors", "other.safetensors"]] };
    return { ok: true, json: async () => ({ [id]: { input: { required } } }) };
  },
};

await import(moduleURL(new URL("../web/js/easyuse_anima_snapref.js", import.meta.url)));
class Node {
  widgets = [{ name: "settings_json", value: "{}" }];
  inputs = [1, 2, 3, 4].map(n => ({ name: "image_" + n, link: null }));
  size = [420, 540];
  addDOMWidget(name, type, root, options) {
    this.root = root;
    assert.equal(options.serialize, false);
    return { y: 128 };
  }
}
extension.beforeRegisterNodeDef(Node, { name: "EasyAnimaSnapRefHook" });
assert.deepEqual(requests, []);
const node = new Node();
node.onNodeCreated();
await new Promise(resolve => setImmediate(resolve));
assert.deepEqual(requests.sort(), ["/object_info/LoadImage", "/object_info/LoraLoader"]);
assert.equal(node.widgets[0].hidden, true);
assert.equal(node.widgets[0].serialize, true);
const settings = () => JSON.parse(node.widgets[0].value);
const find = selector => node.root.querySelector(selector);
const field = name => find('[data-field="' + name + '"]');
const stage = key => field("stage_scope." + key);
const tab = name => find('[data-tab="' + name + '"]').onclick();
const change = (control, value) => {
  control[typeof value === "boolean" ? "checked" : "value"] = value;
  control.onchange();
};
const input = (control, value) => {
  control.valueAsNumber = value;
  control.oninput();
};
assert.equal(settings().mode, "char");
assert.equal(settings().adapter, "snapref_v3.safetensors");
const defaultStages = { first_pass: true, inpaint: true, highres: true, detailer: true, upscale: true };
assert.deepEqual(settings().stage_scope, defaultStages);
for (const [key, value] of Object.entries(defaultStages)) assert.equal(stage(key).checked, value);
assert.match(find(".sr-stages").title, /RTX VSR.*ResShift/);
const apiJSON = JSON.stringify({ references: [{ file: "face.png" }], stage_scope: { highres: false } });
node.widgets[0].value = apiJSON;
node.widgets[0].callback(apiJSON);
assert.equal(field("file").value, "face.png", "API imports must refresh the mounted panel");
assert.deepEqual(settings().stage_scope, {
  first_pass: true, inpaint: false, highres: false, detailer: false, upscale: false,
});
assert.equal(stage("highres").checked, false);
change(stage("first_pass"), false);
assert.ok(find(".sr-status").textContent, "All stages off should indicate the inactive reference");
assert.equal(settings().references[0].file, "face.png");
change(stage("inpaint"), true);
assert.equal(find(".sr-status").textContent, "");
node.widgets[0].callback("{}");
assert.deepEqual(settings().stage_scope, defaultStages, "Reset must not reuse the previous stage scope");
change(stage("first_pass"), false);
assert.deepEqual(field("adapter").children.map(o => o.value), ["snapref_v3.safetensors"]);
field("file").onfocus();
assert.deepEqual(field("file").children.map(o => o.value), ["", "face.png"]);
change(field("file"), "face.png");
change(field("mode"), "mix");
change(field("role"), "cs");
input(field("weight"), 0);
for (let i = 1; i < 8; i++) find('[data-action="add"]').onclick();
assert.equal(find('[data-action="add"]'), null);
assert.equal(settings().references[7].role, "style");
tab("advanced");
assert.deepEqual(field("adapter").children.map(o => o.value),
  ["snapref_v3.safetensors", "anima_ref_kv.safetensors"]);
change(field("multi_layout"), "stitch");
change(field("two_characters"), true);
assert.equal(field("multi_layout").value, "separate");
assert.equal(field("multi_layout").disabled, true);
assert.equal(settings().multi_layout, "stitch");
assert.ok(!field("weight").title);
change(field("two_characters"), false);
assert.equal(field("multi_layout").value, "stitch");
assert.equal(field("multi_layout").disabled, false);
assert.ok(field("weight").title);
change(field("two_characters"), true);
assert.equal(stage("first_pass").checked, false);
change(stage("detailer"), true);
assert.equal(node.root.querySelectorAll("[data-reference]").length, 3);
change(field("advanced_mode"), "style");
assert.equal(field("two_characters").disabled, true);
assert.equal(field("multi_layout").value, "stitch");
assert.equal(field("multi_layout").disabled, false);
change(field("ref_guidance_on"), true);
assert.match(find(".sr-guidance").lastElementChild.textContent, /Spectrum/);
assert.equal(field("fidelity").disabled, true);
input(field("ref_guidance"), 0);
input(field("strength"), -0.7);
tab("mix");
assert.equal(stage("detailer").checked, true);
change(stage("upscale"), true);
assert.equal(node.root.querySelectorAll("[data-reference]").length, 4);
input(field("style_strength"), 0);
assert.equal(field("weight"), null);
node.inputs[0].link = 9;
node.onConnectionsChange();
await Promise.resolve();
assert.equal(find('[data-reference="1"]').querySelector('[data-field="file"]'), null);
const serialized = {};
node.onSerialize(serialized);
assert.deepEqual(serialized.widgets_values, [node.widgets[0].value]);
const selected = { first_pass: false, inpaint: true, highres: true, detailer: true, upscale: true };
assert.deepEqual(JSON.parse(serialized.widgets_values[0]).stage_scope, selected);
change(stage("highres"), false);
change(stage("inpaint"), false);
node.onConfigure(serialized);
for (const [key, value] of Object.entries(selected)) assert.equal(stage(key).checked, value);
node.inputs[0].link = null;
node.onConnectionsChange();
await Promise.resolve();
assert.equal(field("file").value, "face.png");
assert.equal(settings().style_strength, 0);
tab("advanced");
assert.equal(settings().advanced_mode, "style");
assert.equal(settings().ref_guidance, 0);
assert.equal(settings().strength, -0.7);
tab("basic");
assert.equal(settings().mode, "mix");
assert.equal(field("role").value, "cs");
assert.equal(settings().references[0].weight, 0);
find('[data-reference="2"]').querySelector('[data-action="remove"]').onclick();
assert.equal(settings().references.length, 8);
let finishUpload;
api.fetchApi = url => {
  assert.equal(url, "/upload/image");
  return new Promise(resolve => { finishUpload = resolve; });
};
const startUpload = () => {
  const picker = find('[data-reference="1"]').querySelector("input");
  picker.files = [{ name: "upload.png" }];
  picker.onchange();
};
startUpload();
change(field("file"), "");
finishUpload({ ok: true, json: async () => ({ name: "stale.png" }) });
await new Promise(resolve => setImmediate(resolve));
assert.equal(settings().references[0].file, "", "A delayed upload cannot undo a subsequent edit");
startUpload();
finishUpload({ ok: true, json: async () => ({ name: "upload (1).png" }) });
await new Promise(resolve => setImmediate(resolve));
assert.equal(settings().references[0].file, "upload (1).png");
change(field("enabled"), false);
assert.equal(settings().enabled, false);
assert.deepEqual(settings().stage_scope, selected, "Disabling SnapRef keeps the chosen stages");
node.onRemoved();
assert.equal(window.listenerCount("wheel"), 0);
console.log("SnapRef panel smoke passed.");
