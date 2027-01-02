// @ts-check

const COMMON_CAPABILITIES = {
  highres: true, detailer: true, upscale: true, kj: true, torchCompile: true, artistMix: true, hooks: true,
};
const ANIMA_CAPABILITIES = {
  ...COMMON_CAPABILITIES, modGuidance: true, negpip: true, dave: true,
  safePag: true, spectrum: true, ditCorrections: true,
};
const NATIVE_DIT_CAPABILITIES = {
  ...COMMON_CAPABILITIES, modGuidance: false, negpip: false, dave: false,
  safePag: false, spectrum: false, ditCorrections: false,
};

export const AIO_GENERATOR_MODEL_PROFILES = {
  EasyUseAnimaAIOGenerator: { family: "anima", label: "Anima", spectrumDependencyKey: "spectrumPatch", capabilities: ANIMA_CAPABILITIES },
  EasyUseMossAIOGenerator: { family: "moss_image", label: "MOSS", spectrumDependencyKey: "spectrumMossModelPatch", capabilities: { ...NATIVE_DIT_CAPABILITIES, negpip: true, torchCompile: false } },
  EasyUseKrea2AIOGenerator: { family: "krea2", label: "Krea2", spectrumDependencyKey: "spectrumKrea2ModelPatch", capabilities: NATIVE_DIT_CAPABILITIES },
};

export const AIO_MODEL_CAPABILITY_SPECS = Object.fromEntries(
  Object.entries(AIO_GENERATOR_MODEL_PROFILES).map(([nodeId, profile]) => [
    `modelProfile_${profile.family}`, { nodeId, pack: profile.label },
  ]),
);

const capabilityManifests = new Map();
const FEATURE_NAMES = {
  modGuidance: "mod_guidance",
  artistMix: "artist_mix",
  safePag: "safe_pag",
  ditCorrections: "dit_corrections",
  torchCompile: "torch_compile",
  hooks: "aio_hook",
};
const SAMPLING_STAGES = ["sampler", "highres", "detailer", "upscale"];

// Object-info metadata is runtime state, never part of saved settings. Invalid
// or older servers retain the conservative local profile.
export function aioUpdateModelCapabilities(nodeInfo) {
  for (const profile of Object.values(AIO_GENERATOR_MODEL_PROFILES)) {
    const info = nodeInfo?.[`modelProfile_${profile.family}`];
    const manifest = info?.input?.required?.generation_settings?.[1]?.aio_capabilities;
    if (
      manifest?.contract_version === 1
      && manifest.model_family === profile.family
      && manifest.features && typeof manifest.features === "object"
      && !Array.isArray(manifest.features)
    ) {
      capabilityManifests.set(profile.family, JSON.parse(JSON.stringify(manifest)));
    } else {
      capabilityManifests.delete(profile.family);
    }
  }
}

function featureCapability(profile, feature, stage = null) {
  const legacyName = Object.keys(FEATURE_NAMES).find((key) => FEATURE_NAMES[key] === feature) || feature;
  const key = FEATURE_NAMES[legacyName] || legacyName;
  const fallback = !!profile.capabilities[
    ["sage_attention", "fp16_accumulation"].includes(legacyName) ? "kj" : legacyName
  ] && (stage == null || SAMPLING_STAGES.includes(stage));
  const value = capabilityManifests.get(profile.family)?.features?.[key];
  if (
    value && typeof value.supported === "boolean"
    && ["available", "missing_dependency", "incompatible", "unsupported"].includes(value.status)
    && Array.isArray(value.stages)
  ) {
    const inStage = stage == null
      ? SAMPLING_STAGES.every((item) => value.stages.includes(item))
      : value.stages.includes(stage);
    const supported = value.supported && value.status === "available" && inStage;
    return {
      ...value,
      stages: [...value.stages],
      supported,
      status: value.supported && !inStage ? "unsupported" : value.status,
      reason_code: value.supported && !inStage ? "stage_not_supported" : value.reason_code,
    };
  }
  return {
    supported: fallback,
    status: fallback ? "available" : "unsupported",
    stages: [],
    reason_code: "capability_manifest_unavailable",
  };
}

function resolvedProfile(profile) {
  const capabilities = Object.fromEntries(
    Object.keys(profile.capabilities).map((key) => [
      key, key === "kj"
        ? featureCapability(profile, "sage_attention").supported
          && featureCapability(profile, "fp16_accumulation").supported
        : featureCapability(profile, key).supported,
    ]),
  );
  return {
    ...profile,
    capabilities,
    feature: (name, stage = "sampler") => featureCapability(profile, name, stage),
    optimizationProviders: (feature) => {
      const providers = capabilityManifests.get(profile.family)?.optimization_providers?.[feature];
      if (Array.isArray(providers)) {
        return providers.filter((provider) => (
          typeof provider?.id === "string" && typeof provider.node_id === "string"
          && Array.isArray(provider.models) && provider.models.includes(profile.family)
          && ["available", "missing_dependency", "incompatible"].includes(provider.status)
        )).map((provider) => ({ ...provider, models: [...provider.models] }));
      }
      // Older servers know only KJ compile. Never expose a new provider they
      // would ignore while silently executing the legacy KJ settings instead.
      return feature === "torch_compile" ? [{
        id: "kj", node_id: "TorchCompileModelAdvanced", models: [profile.family], status: "available",
      }] : [];
    },
  };
}

export function aioGeneratorModelProfile(node) {
  const profile = AIO_GENERATOR_MODEL_PROFILES[node?.comfyClass]
    || AIO_GENERATOR_MODEL_PROFILES[node?.type];
  return profile ? resolvedProfile(profile) : undefined;
}

export function aioModelProfile(family = "anima") {
  return resolvedProfile(Object.values(AIO_GENERATOR_MODEL_PROFILES).find((profile) => profile.family === family)
    // Saved foreign/future identities remain inspectable; no capability is assumed.
    || { family, label: String(family), capabilities: {} });
}


// Resolve the whole draft on each change. Reasons describe what prevents
// enabling an option, not whether a previously saved value may be disabled.
export function aioConditioningLocks({ family, layer, weight, negpip, artist, line, reference, promptMode,
  studioLayout = false, hasNegative = false }) {
  const moss = family === "moss_image";
  const neg = negpip !== "off";
  // Inherited mixes and dynamic inputs are checked against the resolved prompt in Python.
  const separate = value => !["off", "prompt", "prompt_data"].includes(value);
  const blendsTokens = value => separate(value) && !["exact", "composite_exact", "late_exact"].includes(value);
  const layout = moss && (promptMode === "layout" || studioLayout);
  const routed = moss && ["layout", "enhance"].includes(promptMode);
  const condition = line ? "image.lineConflict" : "";
  const blockArtist = condition || (reference ? "image.kreaConflict" : routed ? "lock.mossRouting" : "");
  const artistReason = value => (separate(value) && blockArtist)
    || (moss && weight && blendsTokens(value) ? "lock.weight" : "");
  const turbo = layout && hasNegative ? "lock.studioTurbo" : "";
  const issue = (line && (neg || layer !== "off" || weight) && condition)
    || (moss && weight && neg && "info.mossConflict")
    || (negpip === "turbo" && turbo) || artistReason(artist);
  return {
    issue,
    layer: condition,
    weight: condition || (neg ? "lock.negpip" : blendsTokens(artist) ? "lock.artist" : ""),
    strength: weight ? "" : "lock.strength",
    negpip: condition || (moss && weight ? "lock.encoding" : ""),
    artistReason, turbo,
    prompt: separate(artist) ? "lock.mossRouting" : "",
    layout: negpip === "turbo" && hasNegative ? "lock.studioTurbo" : "",
  };
}

// Inspect only submitted links. Muted nodes and reroutes have already been resolved.
export function aioImageInputIssue(output) {
  const upstream = (link) => Array.isArray(link) ? output?.[link[0]] : null;
  for (const node of Object.values(output ?? {})) {
    const family = AIO_GENERATOR_MODEL_PROFILES[node?.class_type]?.family;
    if (!family) continue;
    const inputs = node.inputs ?? {};
    const hook = upstream(inputs.aio_hook);
    const model = upstream(inputs.easy_use_anima_input)?.inputs?.unet_name;
    const filename = typeof model === "string" ? model.split(/[\\/]/).pop()?.toLowerCase() : "";
    const snap = hook?.class_type === "EasyMossSnapRefHook"
      && !(hook.inputs?.character_strength === 0 && hook.inputs?.style_strength === 0);
    const drawing = inputs.line_art != null;
    const regions = inputs.color_map != null;
    if (drawing && regions) return "image.oneControl";
    if (snap && (drawing || regions)) return "image.separate";
    if (snap && (family !== "moss_image" || filename?.startsWith("moss_image_sft_"))) return "image.needBase";
    if (drawing && filename?.startsWith("moss_image_base_")) return "image.needSft";
    if (["EasyAnimaControlHook", "EasyAnimaSnapRefHook", "EasyAnimaIPAdapterHook"].includes(hook?.class_type)
        && family !== "anima") return "image.needAnima";
    if (hook?.class_type === "EasyAnimaControlHook" && hook.inputs?.stage === "first_pass"
        && upstream(inputs.inpaint)?.inputs?.mode === "external") return "image.noFirstPass";
    let s = inputs.generation_settings;
    if (typeof s === "string") {
      try { s = JSON.parse(s); } catch { continue; }
    }
    if (!s || Array.isArray(s)) continue;
    const enc = s.moss_encoding ?? {};
    const { issue } = aioConditioningLocks({
      family, layer: enc.layer || "off", weight: !!enc.prompt_weight,
      negpip: s.negpip?.mode ?? "off", artist: s.artist_mix?.mode ?? "off",
      line: drawing, reference: inputs.reference_image != null,
      // Dynamic prompt data, including a Turbo suffix, is checked at execution.
      promptMode: "original",
    });
    if (issue) return issue;
  }
  return "";
}
