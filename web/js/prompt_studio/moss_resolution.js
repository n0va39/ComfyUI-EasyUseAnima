// @ts-check

import {
  createAdvancedControlRow, createAdvancedSummaryButtonRow, openAdvancedSettingsPopup,
} from "./advanced_controls.js";
import { advancedResolutionDimensions } from "./advanced_resolution_orientation.js";
import { ADVANCED_RESOLUTION_BUCKETS, CUSTOM_ADVANCED_RESOLUTION_BUCKET as CUSTOM } from "./constants.js";
import { protectAdvancedNativeControl } from "./dom.js";
import { advancedResolutionOptions, normalizeAdvancedResolutionSize } from "./schema.js";
import { psText } from "./text.js";
import { advancedResolutionLabel } from "./utils.js";

// MOSS and Krea2 use pixel dimensions on a 16-pixel grid with no NAIA input.
export function mossResolutionBar(node, width, height, onResize) {
  const buckets = Object.keys(ADVANCED_RESOLUTION_BUCKETS);
  const label = () => advancedResolutionLabel(width.value, height.value);
  let bucket = buckets.find(key => advancedResolutionOptions(key).includes(label())) || CUSTOM;
  const summary = () => bucket + " · " + label();
  const row = createAdvancedSummaryButtonRow(
    "easyuse-anima-advanced-resolutionbar", "advanced.resolutionBucket",
    "advanced.resolutionTitle", "resolution", summary(),
    () => openAdvancedSettingsPopup(node, "advanced.resolutionBucket", "advanced.resolutionTitle", popup),
  );

  function popup() {
    const body = document.createElement("div");
    const preset = document.createElement("select");
    const size = document.createElement("select");
    const holder = document.createElement("div");
    const custom = document.createElement("div");
    const swap = document.createElement("button");
    const inputs = [width, height].map((widget, i) => {
      const input = document.createElement("input");
      const key = i ? "advanced.customHeight" : "advanced.customWidth";
      input.type = "number";
      input.min = "64";
      input.max = "16384";
      input.step = "16";
      input.ariaLabel = input.title = psText(key);
      input.onchange = () => {
        const value = input.valueAsNumber;
        if (Number.isFinite(value)) widget.value = Math.min(16384, Math.max(64, Math.round(value / 16) * 16));
        refresh();
      };
      input.onkeydown = e => { if (e.key === "Enter") input.blur(); };
      return input;
    });
    holder.className = "easyuse-anima-advanced-resolution-valuebox";
    custom.className = "easyuse-anima-advanced-resolution-custom";
    custom.append(inputs[0], "×", inputs[1]);
    swap.type = "button";
    swap.className = "easyuse-anima-advanced-resolution-orientation";
    swap.textContent = "⇄";
    swap.ariaLabel = swap.title = psText("advanced.swapOrientation");
    swap.onclick = () => {
      [width.value, height.value] = [height.value, width.value];
      if (bucket !== CUSTOM && !advancedResolutionOptions(bucket).includes(label())) bucket = CUSTOM;
      refresh();
    };
    preset.ariaLabel = psText("advanced.resolutionBucket");
    size.ariaLabel = psText("advanced.resolutionSize");
    for (const key of [...buckets, CUSTOM]) preset.add(new Option(key, key));
    preset.onchange = () => {
      bucket = preset.value;
      if (bucket !== CUSTOM) applySize(normalizeAdvancedResolutionSize(bucket, label()));
      else refresh();
    };
    size.onchange = () => applySize(size.value);
    function applySize(value) {
      const dims = advancedResolutionDimensions(value);
      width.value = dims.width;
      height.value = dims.height;
      refresh();
    }
    function refresh() {
      preset.value = bucket;
      if (bucket === CUSTOM) {
        inputs[0].value = String(width.value);
        inputs[1].value = String(height.value);
      } else {
        size.replaceChildren(...advancedResolutionOptions(bucket).map(v => new Option(v, v)));
        size.value = label();
      }
      const active = bucket === CUSTOM ? custom : size;
      if (holder.firstChild !== active) holder.replaceChildren(active, swap);
      swap.disabled = width.value === height.value;
      row.querySelector(".easyuse-anima-advanced-inline-summary").textContent = summary();
      onResize();
    }
    for (const input of [preset, size, ...inputs, swap]) protectAdvancedNativeControl(input);
    body.append(createAdvancedControlRow("advanced.resolutionBucket", preset),
      createAdvancedControlRow("advanced.resolutionSize", holder));
    refresh();
    return body;
  }
  return row;
}
