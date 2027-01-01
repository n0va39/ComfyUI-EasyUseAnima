// @ts-check

import { easyuseAnimaGetSettings } from "../easyuse_anima_api.js";
import {
  DEFAULT_SECTION_COLORS,
  PROMPT_STUDIO_FONT_FAMILY,
  PROMPT_STUDIO_FONT_SIZE_DEFAULT,
  SECTION_STYLES,
} from "./constants.js";
import {
  applyPromptStudioColorSettings,
  normalizePromptStudioFontFamily,
  normalizePromptStudioFontSize,
} from "./utils.js";

const PROMPT_STUDIO_SETTINGS = {
  renderRevision: 0,
  typoIndicator: true,
  weightSyntaxUnderline: false,
  // Keep the legacy setting key, but use it only for paint-only emphasis.
  // Per-token font changes can wrap differently from the native textarea.
  commentEmphasis: true,
  fontOverride: false,
  fontFamily: "",
  fontSize: PROMPT_STUDIO_FONT_SIZE_DEFAULT,
  trainedTagTooltip: true,
  naiaGeneralAboveAutoToggle: false,
};

/** @param {HTMLElement} input @param {ReturnType<typeof readPromptStudioAppearance>} [settings] */
function applyPromptStudioTextStyle(input, settings = PROMPT_STUDIO_SETTINGS) {
  if (!(input instanceof HTMLElement)) {
    return;
  }
  const nextFamily = (settings.fontOverride && settings.fontFamily)
    ? settings.fontFamily
    : PROMPT_STUDIO_FONT_FAMILY;
  if (input.style.fontFamily !== nextFamily) {
    input.style.fontFamily = nextFamily;
  }
  if (!settings.fontOverride) {
    if (input.dataset.easyuseAnimaPromptTextOverride === "true") {
      input.style.fontSize = "";
      delete input.dataset.easyuseAnimaPromptTextOverride;
    }
    return;
  }
  const nextSize = `${settings.fontSize}px`;
  if (input.style.fontSize !== nextSize) {
    input.style.fontSize = nextSize;
  }
  input.dataset.easyuseAnimaPromptTextOverride = "true";
}

export function readPromptStudioAppearance(settings) {
  return {
    typoIndicator: settings?.["prompt_studio.typo_indicator"] !== "false",
    weightSyntaxUnderline: settings?.["prompt_studio.weight_syntax_underline"] === "true",
    commentEmphasis: settings?.["prompt_studio.comment_italic"] !== "false",
    trainedTagTooltip: settings?.["prompt_studio.trained_tag_tooltip"] !== "false",
    fontOverride: settings?.["prompt_studio.font_override"] === "true",
    fontFamily: normalizePromptStudioFontFamily(settings?.["prompt_studio.font_family"]),
    fontSize: normalizePromptStudioFontSize(settings?.["prompt_studio.font_size"]),
  };
}

function applyPromptStudioSettings(settings, { hideTrainedTagTooltip = null } = {}) {
  PROMPT_STUDIO_SETTINGS.renderRevision += 1;
  Object.assign(PROMPT_STUDIO_SETTINGS, readPromptStudioAppearance(settings));
  if (!PROMPT_STUDIO_SETTINGS.trainedTagTooltip) {
    hideTrainedTagTooltip?.();
  }
  if (PROMPT_STUDIO_SETTINGS.fontOverride) {
    document.documentElement?.style?.setProperty(
      "--easyuse-anima-prompt-studio-font-size",
      `${PROMPT_STUDIO_SETTINGS.fontSize}px`,
    );
    document.documentElement?.style?.setProperty(
      "--easyuse-anima-prompt-studio-font-family",
      PROMPT_STUDIO_SETTINGS.fontFamily || PROMPT_STUDIO_FONT_FAMILY,
    );
  } else {
    document.documentElement?.style?.removeProperty("--easyuse-anima-prompt-studio-font-size");
    document.documentElement?.style?.removeProperty("--easyuse-anima-prompt-studio-font-family");
  }
  PROMPT_STUDIO_SETTINGS.naiaGeneralAboveAutoToggle =
    settings?.["prompt_studio.naia_general_above_auto_toggle"] === "true";
  applyPromptStudioColorSettings(SECTION_STYLES, DEFAULT_SECTION_COLORS, settings?.["prompt_studio.colors"]);
}

async function loadPromptStudioSettings({ afterApply = null, hideTrainedTagTooltip = null } = {}) {
  try {
    const settings = await easyuseAnimaGetSettings({ fallback: null });
    if (!settings) {
      return;
    }
    applyPromptStudioSettings(settings, { hideTrainedTagTooltip });
    afterApply?.();
  } catch {
    // Keep built-in defaults if the settings endpoint is not available yet.
  }
}

export {
  PROMPT_STUDIO_SETTINGS,
  applyPromptStudioSettings,
  applyPromptStudioTextStyle,
  loadPromptStudioSettings,
};
