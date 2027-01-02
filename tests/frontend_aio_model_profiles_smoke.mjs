import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

async function moduleAt(path) {
  const source = readFileSync(new URL(path, import.meta.url), "utf8");
  return import("data:text/javascript;base64," + Buffer.from(source).toString("base64"));
}
const { aioImageInputIssue, AIO_GENERATOR_MODEL_PROFILES, aioGeneratorModelProfile, aioModelProfile, aioUpdateModelCapabilities } = await moduleAt("../web/js/aio/model_profiles.js");
{
  const input = { unet_name: "moss/moss_image_sft_int8_convrot.safetensors" };
  const generator = { easy_use_anima_input: ["1", 0], aio_hook: ["2", 0] };
  const hook = { character_strength: 1, style_strength: 0 };
  const output = {
    1: { class_type: "EasyUseAnimaInput", inputs: input },
    2: { class_type: "EasyMossSnapRefHook", inputs: hook },
    3: { class_type: "EasyUseMossAIOGenerator", inputs: generator },
  };
  assert.equal(aioImageInputIssue(output), "image.needBase");
  input.unet_name = "moss/moss_image_base_int8_convrot.safetensors";
  assert.equal(aioImageInputIssue(output), "");
  generator.color_map = ["4", 0];
  assert.equal(aioImageInputIssue(output), "image.separate");
  hook.character_strength = 0;
  generator.generation_settings = JSON.stringify({ moss_encoding: { layer: "l32" } });
  assert.equal(aioImageInputIssue(output), "");
  generator.line_art = ["5", 0];
  assert.equal(aioImageInputIssue(output), "image.oneControl");
  delete generator.color_map;
  input.unet_name = "moss_image_sft_bf16.safetensors";
  assert.equal(aioImageInputIssue(output), "image.lineConflict");
  generator.generation_settings = "{}";
  assert.equal(aioImageInputIssue(output), "");
  const issue = (layer, prompt_weight, mode, artist = "off") => {
    generator.generation_settings = JSON.stringify({
      moss_encoding: { layer, prompt_weight }, negpip: { mode }, artist_mix: { mode: artist },
    });
    return aioImageInputIssue(output);
  };
  assert.equal(issue("off", false, "off", "prompt"), "");
  assert.equal(issue("off", false, "off", "exact"), "image.lineConflict");
  delete generator.line_art;
  for (const layer of ["off", "l32", "l32_1_23"]) {
    for (const mode of ["on", "turbo"]) {
      assert.equal(issue(layer, false, mode), "");
      assert.equal(issue(layer, true, mode), "info.mossConflict");
    }
    for (const artist of ["prompt_data", "prompt", "exact", "late_exact", "composite_exact"]) {
      assert.equal(issue(layer, true, "off", artist), "");
    }
    for (const artist of ["average", "delta_rms", "clustered", "hybrid", "average_late_exact", "scheduled_average"]) {
      assert.equal(issue(layer, true, "off", artist), "lock.weight");
    }
  }
  output[3].class_type = "EasyUseKrea2AIOGenerator";
  generator.reference_image = ["4", 0];
  assert.equal(issue("off", false, "off", "prompt"), "");
  assert.equal(issue("off", false, "off", "exact"), "image.kreaConflict");
  delete generator.reference_image;
  assert.equal(issue("off", false, "off", "exact"), "");
  output[3].class_type = "EasyUseAnimaAIOGenerator";
  assert.equal(issue("off", false, "on", "exact"), "");
}

const {
  AIO_DEFAULT_GENERATION_SETTINGS,
  aioParseSettingsValue,
  aioSettingsToCompactJson,
} = await moduleAt("../web/js/aio/settings.js");
const parse = (value, family) => aioParseSettingsValue(JSON.stringify(value), AIO_DEFAULT_GENERATION_SETTINGS, family);
const expected = [
  ["EasyUseAnimaAIOGenerator", "anima", 32, 5, 3, "er_sde"],
  ["EasyUseMossAIOGenerator", "moss_image", 25, 2.5, 5, "er_sde"],
  ["EasyUseKrea2AIOGenerator", "krea2", 8, 1, 1.15, "euler"],
];
assert.equal(Object.keys(AIO_GENERATOR_MODEL_PROFILES).length, expected.length);
for (const [type, family, steps, cfg, shift, sampler] of expected) {
  assert.equal(aioGeneratorModelProfile({ type }).family, family);
  assert.equal(aioGeneratorModelProfile({ comfyClass: type }).family, family);
  const settings = parse({}, family);
  assert.equal(settings.model_family, family);
  assert.equal(settings.sampler.steps, steps);
  assert.equal(settings.sampler.cfg, cfg);
  assert.equal(settings.model_patches.aura_flow.shift, shift);
  assert.equal(settings.sampler.sampler_name, sampler);
  assert.equal(settings.sampler.scheduler, "simple");
  if (family === "moss_image") {
    assert.equal(settings.model_settings.moss_image.slg.mode, "off");
    assert.equal(settings.model_settings.moss_image.prompt.mode, "original");
    assert.deepEqual(settings.model_settings.moss_image.slg.stage_scope,
      { first_pass: true, highres: true, detailer: true, upscale: true });
  } else {
    assert.deepEqual(settings.model_settings, {}, "MOSS defaults do not populate another model's settings bank");
  }
  assert.deepEqual(parse(JSON.parse(aioSettingsToCompactJson(settings)), family), settings);
  const caps = aioGeneratorModelProfile({ type }).capabilities;
  assert.equal(caps.torchCompile, family !== "moss_image");
  assert.ok(caps.highres && caps.detailer && caps.upscale && caps.kj && caps.artistMix && caps.hooks);
  if (family !== "anima") {
    assert.equal(caps.spectrum, false);
    assert.equal(caps.ditCorrections, false);
    assert.equal(caps.negpip, family === "moss_image");
    for (const stage of [settings.highres, settings.upscale, settings.detailer.face, settings.detailer.eye]) {
      assert.equal(stage.steps, steps);
      assert.equal(stage.cfg, cfg);
      assert.equal(stage.sampler_name, sampler);
      assert.equal(stage.scheduler, "simple");
      assert.equal(stage.spectrum.enabled, false);
      assert.equal(stage.dit_corrections.enabled, false);
    }
    assert.equal(settings.mod_guidance.mode, "disabled");
    assert.equal(settings.artist_mix.mode, "off");
    assert.equal(settings.detailer.face.spectrum.enabled, false);
    assert.equal(settings.highres.enabled, false);
  }
}
assert.equal(aioGeneratorModelProfile({ type: "Other" }), undefined);
const legacy = parse({ schema: "easyuse_anima_aio_generation_settings", version: 4, sampler: { cfg: 7.5 }, future_root: { keep: true } });
assert.equal(legacy.version, 5);
assert.equal(legacy.model_family, "anima");
assert.equal(legacy.sampler.cfg, 7.5);
assert.deepEqual(legacy.future_root, { keep: true });
const partial = parse({ sampler: { steps: 29 } }, "moss_image");
assert.equal(partial.sampler.steps, 29);
assert.equal(partial.sampler.cfg, 2.5);
assert.deepEqual([partial.model_patches.dave.mask, partial.model_patches.dave.tau], ["auto", 0.06]);
assert.deepEqual([
  partial.model_patches.kj.torch_compile.provider,
  partial.model_patches.kj.torch_compile.mode,
  partial.model_patches.kj.torch_compile.dynamic,
  partial.model_patches.kj.torch_compile.disable_dynamic_vram,
], ["kj", "default", "auto", false]);
const legacyOptimization = parse({ model_patches: {
  dave: { mask: "dave_alpha.npz", tau: 0.1 },
  kj: { torch_compile: { provider: "future_compiler", mode: "max-autotune-no-cudagraphs", dynamic: "false", disable_dynamic_vram: true } },
} }, "anima");
assert.deepEqual([legacyOptimization.model_patches.dave.mask, legacyOptimization.model_patches.dave.tau], ["dave_alpha.npz", 0.1]);
assert.deepEqual(parse(JSON.parse(aioSettingsToCompactJson(legacyOptimization)), "anima"), legacyOptimization);
const foreign = parse({ model_family: "moss_image", sampler: { cfg: 3.4 }, model_settings: { anima: { sampler: { cfg: 99 } } } }, "anima");
assert.equal(foreign.model_family, "moss_image", "explicit foreign identity must survive for visible rejection");
assert.equal(foreign.sampler.cfg, 3.4);
assert.equal(foreign.model_settings.anima.sampler.cfg, 99, "legacy inactive banks stay inert and lossless");
const exactSeed = aioParseSettingsValue('{"sampler":{"seed":18446744073709551615}}', AIO_DEFAULT_GENERATION_SETTINGS, "krea2");
assert.equal(exactSeed.sampler.seed, "18446744073709551615");
assert.equal(exactSeed.sampler.cfg, 1);

const kreaDefaults = parse({}, "krea2");
for (const stage of [kreaDefaults.sampler, kreaDefaults.highres, kreaDefaults.upscale, kreaDefaults.detailer.face, kreaDefaults.detailer.eye]) {
  assert.equal(stage.spectrum.enabled, false);
  assert.equal(stage.spectrum.warmup_steps, 3);
  assert.equal(stage.spectrum.tail_actual_steps, 2);
  assert.equal(stage.spectrum.cheby_degree, 1);
  assert.equal(stage.spectrum.history_size, 8);
}
const savedKrea = parse({sampler: {spectrum: {warmup_steps: 9}}, highres: {spectrum: {tail_actual_steps: 7}}, detailer: {face: {spectrum: {cheby_degree: 4}}}}, "krea2");
assert.equal(savedKrea.sampler.spectrum.warmup_steps, 9);
assert.equal(savedKrea.highres.spectrum.tail_actual_steps, 7);
assert.equal(savedKrea.detailer.face.spectrum.cheby_degree, 4);
assert.deepEqual(parse(JSON.parse(aioSettingsToCompactJson(savedKrea)), "krea2"), savedKrea);

// RAW's published steps/CFG and an arbitrary user shift must survive the same
// settings path. 2.3 is a preservation fixture, not a RAW shift recommendation.
const rawKrea = parse({
  sampler: { steps: 52, cfg: 3.5 },
  model_patches: { aura_flow: { shift: 2.3 } },
}, "krea2");
const restoredRawKrea = parse(JSON.parse(aioSettingsToCompactJson(rawKrea)), "krea2");
assert.equal(restoredRawKrea.sampler.steps, 52);
assert.equal(restoredRawKrea.sampler.cfg, 3.5);
assert.equal(restoredRawKrea.model_patches.aura_flow.shift, 2.3);
assert.deepEqual(restoredRawKrea, rawKrea, "RAW/custom sampling is never reset to Turbo defaults");


const entry = readFileSync(new URL("../web/js/easyuse_anima_aio.js", import.meta.url), "utf8");
const mossTextKeys = entry.split("\n").map((line) => line.match(/^\s*"(moss\.[^"]+)":/)).filter(Boolean).map((match) => match[1]);
assert.equal(new Set(mossTextKeys).size, 31);
assert.ok(mossTextKeys.includes("moss.prompt.routing"));
for (const key of new Set(mossTextKeys)) {
  assert.equal(mossTextKeys.filter((candidate) => candidate === key).length, 4, `${key} is present in every locale`);
}
const mossCompileHints = entry.split("\n").filter((line) => line.includes('"info.mossCompileRuntime":'));
assert.equal(mossCompileHints.length, 4, "MOSS runtime guidance is translated for every supported locale");
for (const hint of mossCompileHints) {
  for (const term of ["v0.42.1", "INT8/ConvRot", "attention", "fused-linear", "Inductor", "Spectrum"]) {
    assert.ok(hint.includes(term), `MOSS runtime guidance retains tested scope: ${term}`);
  }
}
for (const key of ["field.compileProvider", "tip.torchCompileProvider", "info.animaBlockCompile", "status.compileProviderUnavailable"]) {
  const values = entry.split("\n").filter((line) => line.includes(`"${key}":`));
  assert.equal(values.length, 4, `${key} is translated for every supported locale`);
}
const kreaResourceHints = entry.split("\n").filter((line) => line.includes('"text.kreaRequirements":'));
assert.equal(kreaResourceHints.length, 4);
for (const hint of kreaResourceHints) {
  assert.ok(hint.includes("qwen_image_vae.safetensors"), "each locale must identify Krea2's compatible VAE");
  assert.ok(hint.includes("Turbo") && hint.includes("RAW"), "each locale distinguishes the Turbo defaults from RAW/custom settings");
  assert.ok(!hint.includes("FLUX.2"));
}

const explicit = parse({model_family: "moss_image", highres: {cfg: 7, spectrum: {enabled: true}}, detailer: {custom_1: {cfg: 8, spectrum: {enabled: true}}}}, "moss_image");
assert.equal(explicit.highres.cfg, 7);
assert.equal(explicit.highres.spectrum.enabled, true);
assert.equal(explicit.detailer.custom_1.spectrum.enabled, true);

assert.equal(aioModelProfile().family, "anima");
assert.equal(aioModelProfile("future-model").feature("spectrum", "sampler").supported, false);
assert.deepEqual(aioModelProfile("future-model").capabilities, {});

function modelInfo(family, features, contractVersion = 1) {
  return { input: { required: { generation_settings: ["STRING", {
    aio_capabilities: { contract_version: contractVersion, model_family: family, features },
  }] } } };
}
const forecast = {
  supported: true, status: "available", stages: ["sampler", "highres", "detailer", "upscale"],
  provider: "ComfyUI-Spectrum-KSampler", adapter: "SpectrumMossModelPatch", reason_code: "",
};
const allStages = { supported: true, status: "available", stages: ["sampler", "highres", "detailer", "upscale"], provider: "", adapter: "", reason_code: "" };
const optimizationInfo = modelInfo("moss_image", { dave: allStages, torch_compile: allStages });
optimizationInfo.input.required.generation_settings[1].aio_capabilities.optimization_providers = {
  torch_compile: [
    { id: "kj", node_id: "TorchCompileModelAdvanced", models: ["anima", "moss_image", "krea2"], status: "available" },
    { id: "anima_block_compile", node_id: "AnimaBlockCompile", models: ["anima"], status: "available" },
    { id: "invalid", node_id: "Invalid", models: ["moss_image"], status: "unreviewed" },
  ],
};
aioUpdateModelCapabilities({ modelProfile_moss_image: optimizationInfo });
assert.equal(aioModelProfile("moss_image").capabilities.dave, true);
assert.equal(aioModelProfile("moss_image").capabilities.torchCompile, true);
assert.deepEqual(aioModelProfile("moss_image").optimizationProviders("torch_compile").map(({ id }) => id), ["kj"]);
const returnedProvider = aioModelProfile("moss_image").optimizationProviders("torch_compile")[0];
returnedProvider.models.length = 0;
assert.equal(aioModelProfile("moss_image").optimizationProviders("torch_compile").length, 1, "provider metadata remains private runtime state");
aioUpdateModelCapabilities({});
assert.deepEqual(aioModelProfile("anima").optimizationProviders("torch_compile").map(({ id }) => id), ["kj"], "old backend only exposes its legacy provider");
aioUpdateModelCapabilities({
  modelProfile_moss_image: modelInfo("moss_image", { spectrum: forecast, artist_mix: allStages, aio_hook: allStages }),
  modelProfile_anima: modelInfo("anima", { spectrum: allStages, mod_guidance: allStages }),
});
assert.equal(aioModelProfile("moss_image").feature("spectrum", "sampler").supported, true);
assert.equal(aioModelProfile("moss_image").capabilities.spectrum, true);
assert.equal(aioModelProfile("moss_image").capabilities.artistMix, true);
assert.equal(aioModelProfile("moss_image").capabilities.hooks, true);
assert.equal(aioModelProfile("anima").capabilities.spectrum, true);
assert.equal(aioModelProfile("anima").capabilities.modGuidance, true);
assert.equal(aioModelProfile("krea2").feature("spectrum", "sampler").supported, false, "capability cache is separated by family");
for (const stage of ["highres", "detailer", "upscale"]) {
  const capability = aioModelProfile("moss_image").feature("spectrum", stage);
  assert.equal(capability.supported, true);
  assert.equal(capability.adapter, "SpectrumMossModelPatch");
}
const unknownStage = aioModelProfile("moss_image").feature("spectrum", "future_stage");
assert.equal(unknownStage.supported, false);
assert.equal(unknownStage.reason_code, "stage_not_supported");
for (const status of ["missing_dependency", "incompatible"]) {
  const reason = `moss_model_patch_${status === "missing_dependency" ? "missing" : status}`;
  aioUpdateModelCapabilities({modelProfile_moss_image: modelInfo("moss_image", {spectrum: {...forecast, supported: false, status, stages: [], reason_code: reason}})});
  assert.equal(aioModelProfile("moss_image").feature("spectrum", "sampler").supported, false);
  assert.equal(aioModelProfile("moss_image").feature("spectrum", "sampler").status, status);
  assert.equal(aioModelProfile("moss_image").feature("spectrum", "sampler").reason_code, reason);
}
for (const invalid of [modelInfo("moss_image", {spectrum: forecast}, 2), modelInfo("krea2", {spectrum: forecast}), null]) {
  aioUpdateModelCapabilities({modelProfile_moss_image: modelInfo("moss_image", {spectrum: forecast})});
  assert.equal(aioModelProfile("moss_image").feature("spectrum", "sampler").supported, true);
  aioUpdateModelCapabilities({modelProfile_moss_image: invalid});
  assert.equal(aioModelProfile("moss_image").feature("spectrum", "sampler").supported, false, "invalid/missing capability reads invalidate old support");
}
const {aioQueryOptionalDependencies} = await moduleAt("../web/js/aio/dependencies.js");
const profilesModule = await moduleAt("../web/js/aio/model_profiles.js");
aioUpdateModelCapabilities({modelProfile_moss_image: modelInfo("moss_image", {spectrum: forecast})});
const failedFetch = await aioQueryOptionalDependencies(profilesModule.AIO_MODEL_CAPABILITY_SPECS, async () => { throw new Error("offline"); });
aioUpdateModelCapabilities(failedFetch.nodeInfo);
assert.equal(aioModelProfile("moss_image").feature("spectrum", "sampler").supported, false, "network failures must revoke previously available runtime support");
assert.match(entry, /async function fetchGeneratorOptionalDependencies\(\) \{\s*aioUpdateModelCapabilities\(\{\}\)/);
assert.match(entry, /aioUpdateModelCapabilities\(next\.nodeInfo\)/);
assert.match(entry, /\.\.\.AIO_OPTIONAL_DEPENDENCY_SPECS, \.\.\.AIO_MODEL_CAPABILITY_SPECS/);
console.log("AiO fixed model profiles smoke passed.");
