import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

function moduleUrl(path, imports = {}) {
  let source = readFileSync(new URL("../web/js/" + path, import.meta.url), "utf8");
  for (const [from, to] of Object.entries(imports)) source = source.replaceAll(from, to);
  return "data:text/javascript;base64," + Buffer.from(source).toString("base64");
}

const { instructionSampleMenu } = await import(moduleUrl("prompt_studio/pe_samples.js", {
  "../easyuse_anima_i18n.js": moduleUrl("easyuse_anima_i18n.js", {
    "../../../scripts/app.js": "data:text/javascript,export const app = {}",
  }),
  "./widgets.js": moduleUrl("prompt_studio/widgets.js", {
    "./state.js": moduleUrl("prompt_studio/state.js"),
  }),
}));

const edits = [];
const widget = { name: "system_prompt", value: "My instructions", callback: value => edits.push(value) };
const input = { widget: { name: widget.name }, link: null };
const node = { comfyClass: "EasyUsePromptEnhancerSettings", widgets: [widget], inputs: [input] };
let accept = false;
let preview;
const dialog = { confirm({ message }) { preview = message; return accept; } };
const menu = () => instructionSampleMenu(node, { extensionManager: { dialog } });

assert.deepEqual(instructionSampleMenu({ comfyClass: "OtherNode" }), []);
input.link = 0;
assert.deepEqual(menu(), []);
input.link = null;
const [samples] = menu();
const choices = samples.submenu.options;
assert.ok(choices.length > 1);
await choices[0].callback();
assert.equal(widget.value, "My instructions");
assert.equal(edits.length, 0);

accept = true;
for (const choice of choices) {
  await choice.callback();
  assert.equal(widget.value, preview);
  assert.equal(edits.at(-1), preview);
}
assert.equal(new Set(edits).size, choices.length);

// A pending preview must not win over a later edit or socket connection.
const pending = choices[0].callback();
widget.value = "Manual edit";
await pending;
assert.equal(widget.value, "Manual edit");
const linked = choices[0].callback();
input.link = 23;
await linked;
assert.equal(widget.value, "Manual edit");
assert.equal(edits.length, choices.length);
console.log("PE instruction samples passed.");
