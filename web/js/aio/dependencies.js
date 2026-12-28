// @ts-check

export const AIO_OPTIONAL_DEPENDENCY_SPECS = {
  spectrumMossModelPatch: {
    nodeId: "SpectrumMossModelPatch",
    legacyNodeIds: ["NativeMossSpectrumPatch"],
    pack: "ComfyUI-Spectrum-KSampler",
  },
  spectrumKrea2ModelPatch: {
    nodeId: "SpectrumKrea2ModelPatch",
    legacyNodeIds: ["NativeKrea2SpectrumPatch"],
    pack: "ComfyUI-Spectrum-KSampler",
  },
  spectrumAdvanced: {
    nodeId: "SpectrumKSamplerAdvanced",
    pack: "ComfyUI-Spectrum-KSampler",
  },
  spectrumSpd: {
    nodeId: "SpectrumSPDKSampler",
    pack: "ComfyUI-Spectrum-KSampler",
  },
  spectrumPatch: {
    nodeId: "DiTSpectrumPatchAdvanced",
    pack: "ComfyUI-Spectrum-KSampler",
  },
  spectrumCorrections: {
    nodeId: "DiTCFGFSGPatch",
    pack: "ComfyUI-Spectrum-KSampler",
  },
  dave: {
    nodeId: "AnimaDAVE",
    pack: "ComfyUI-Anima-DAVE",
  },
  safePag: {
    nodeId: "EasyAnimaSafePAG",
    pack: "EasyUse Anima (built-in Safe PAG)",
  },
  ppmNegPip: {
    nodeId: "CLIPNegPip",
    pack: "ComfyUI-ppm",
  },
  upscaleModelLoader: {
    nodeId: "UpscaleModelLoader",
    pack: "ComfyUI built-in upscale model loader",
  },
  checkpointLoader: {
    nodeId: "CheckpointLoaderSimple",
    pack: "ComfyUI built-in checkpoint loader",
  },
  ultimateSdUpscale: {
    nodeId: "UltimateSDUpscale",
    pack: "ComfyUI_UltimateSDUpscale",
  },
  resShiftLoader: {
    nodeId: "ResShiftLoader",
    pack: "ComfyUI-Distilled-ResShift",
  },
  resShiftUpscale: {
    nodeId: "ResShiftUpscale",
    pack: "ComfyUI-Distilled-ResShift",
  },
  rtxVsr: {
    nodeId: "RTXVideoSuperResolution",
    pack: "ComfyUI Nvidia VFX Nodes",
    url: "https://github.com/Comfy-Org/ComfyUI_Nvidia_VFX_Nodes",
    label: "RTX Video Super Resolution",
    // The SDK also exposes same-size filters. AiO offers only upscale modes.
    quality: [
      "LOW", "MEDIUM", "HIGH", "ULTRA",
      "HIGHBITRATE_LOW", "HIGHBITRATE_MEDIUM", "HIGHBITRATE_HIGH", "HIGHBITRATE_ULTRA",
    ],
    encoding: ["8-bit RGB", "10-bit RGB (RGB10A2)"],
    scale: { min: 1, max: 4, step: 0.01 },
    strength: { min: 0, max: 1, step: 0.01 },
  },
  kjFp16: {
    nodeId: "ModelPatchTorchSettings",
    pack: "ComfyUI-KJNodes",
  },
  kjSage: {
    nodeId: "PathchSageAttentionKJ",
    pack: "ComfyUI-KJNodes",
  },
  kjTorchCompile: {
    nodeId: "TorchCompileModelAdvanced",
    pack: "ComfyUI-KJNodes",
  },
  animaBlockCompile: {
    nodeId: "AnimaBlockCompile",
    pack: "ComfyUI-Anima-BlockCompile",
  },
  impactDetailer: {
    nodeId: "DetailerForEach",
    pack: "ComfyUI-Impact-Pack",
  },
  impactMaskToSegs: {
    nodeId: "MaskToSEGS",
    pack: "ComfyUI-Impact-Pack",
  },
};

export const AIO_BACKEND_DEPENDENCIES = {
  spectrum_mod_guidance_advanced: "spectrumAdvanced",
  spectrum_spd_speed: "spectrumSpd",
};

export async function aioQueryOptionalDependencies(specs, queryNodeInfo) {
  const available = {};
  const status = {};
  const nodeInfo = {};
  const errors = {};

  for (const [key, spec] of Object.entries(specs || {})) {
    try {
      let info = await queryNodeInfo(spec, key);
      for (const nodeId of spec.legacyNodeIds || []) {
        if (info) break;
        info = await queryNodeInfo({ ...spec, nodeId }, key);
      }
      available[key] = !!info;
      status[key] = info ? "available" : "missing";
      nodeInfo[key] = info || null;
    } catch (error) {
      status[key] = "error";
      nodeInfo[key] = null;
      errors[key] = error instanceof Error ? error.message : String(error || "Unknown error");
    }
  }

  return { available, status, nodeInfo, errors };
}

export function aioOptionalDependencyStatus(state, key) {
  if (!key || !state?.loaded) {
    return "unknown";
  }
  return state.status?.[key] || "unknown";
}

export function aioOptionalDependencyAvailable(state, key) {
  return aioOptionalDependencyStatus(state, key) !== "missing";
}

export function aioOptionalDependencyPack(key, specs = AIO_OPTIONAL_DEPENDENCY_SPECS) {
  return specs?.[key]?.pack || key || "";
}

export function aioUpscaleBackendDependencyKeys(backend) {
  if (backend === "usdu") {
    return ["ultimateSdUpscale", "upscaleModelLoader"];
  }
  if (backend === "resshift") {
    return ["resShiftLoader", "resShiftUpscale"];
  }
  if (backend === "rtx_vsr") {
    return ["rtxVsr"];
  }
  return [];
}

export function aioUpscaleBackendMissingPacks(
  state,
  backend,
  specs = AIO_OPTIONAL_DEPENDENCY_SPECS,
) {
  return aioUpscaleBackendDependencyKeys(backend)
    .filter((key) => !aioOptionalDependencyAvailable(state, key))
    .map((key) => aioOptionalDependencyPack(key, specs));
}

export function aioNodeInputMap(state, dependencyKey) {
  const input = state?.nodeInfo?.[dependencyKey]?.input || {};
  return {
    ...(input.required || {}),
    ...(input.optional || {}),
  };
}

export function aioNodeInputSpec(state, dependencyKey, inputName) {
  return aioNodeInputMap(state, dependencyKey)?.[inputName] || null;
}

function aioUniqueChoiceValues(values) {
  const output = [];
  for (const value of values || []) {
    if (!["string", "number", "boolean"].includes(typeof value)) {
      continue;
    }
    const normalized = String(value);
    if (normalized && !output.includes(normalized)) {
      output.push(normalized);
    }
  }
  return output;
}

export function aioChoiceSpecValues(spec) {
  if (!Array.isArray(spec)) {
    return [];
  }
  if (Array.isArray(spec[0])) {
    return aioUniqueChoiceValues(spec[0]);
  }
  if (spec[0] === "COMBO") {
    const options = spec[1] && typeof spec[1] === "object"
      ? spec[1].options
      : null;
    return Array.isArray(options) ? aioUniqueChoiceValues(options) : [];
  }
  if (spec.every((value) => ["string", "number", "boolean"].includes(typeof value))) {
    return aioUniqueChoiceValues(spec);
  }
  return [];
}

export function aioChoiceOptionsWithCurrent(options, current) {
  const merged = aioUniqueChoiceValues(options);
  const normalized = String(current ?? "");
  if (normalized && !merged.includes(normalized)) {
    merged.unshift(normalized);
  }
  return merged;
}

export function aioNodeInputTooltip(state, dependencyKey, inputName) {
  const spec = aioNodeInputSpec(state, dependencyKey, inputName);
  const options = Array.isArray(spec) && spec[1] && typeof spec[1] === "object"
    ? spec[1]
    : null;
  return options?.tooltip ? String(options.tooltip) : "";
}

export function aioNodeInputSupported(state, dependencyKey, inputName) {
  const status = aioOptionalDependencyStatus(state, dependencyKey);
  if (status === "unknown" || status === "error") {
    return true;
  }
  if (status === "missing") {
    return false;
  }
  return !!aioNodeInputSpec(state, dependencyKey, inputName);
}
