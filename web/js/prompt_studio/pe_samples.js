// @ts-check

import { easyuseAnimaLocaleText as label } from "../easyuse_anima_i18n.js";
import { findWidget, isWidgetInputLinked } from "./widgets.js";

const samples = [
  {
    en: "Light and reflections", ko: "조명과 반사광", ja: "光と反射", zh: "光照与反射",
    focus: "describe where light falls on one existing surface and name a color in its reflections or shadows.",
  },
  {
    en: "Anime cel shading", ko: "아니메 셀 채색", ja: "アニメのセル塗り", zh: "动画赛璐璐上色",
    focus: "include the words 'anime cel shading' and describe one crisp two-tone shadow on the subject.",
  },
  {
    en: "Graphic cartoon", ko: "카툰 윤곽선과 색면", ja: "カートゥーンの輪郭と色面", zh: "卡通轮廓与色块",
    focus: "include the words 'bold cartoon outlines' and describe one area of flat color or halftone shadow.",
  },
  {
    en: "Watercolor", ko: "수채화 번짐", ja: "水彩のにじみ", zh: "水彩晕染",
    focus: "include the words 'watercolor wash' and describe a soft transition between two colors in the scene.",
  },
  {
    en: "Hair and fabric", ko: "머리카락과 옷 주름", ja: "髪と衣服のしわ", zh: "头发与衣褶",
    focus: "describe the direction of one loose hair strand or fabric fold that follows the pose. Keep the hairstyle, clothing and expression unchanged.",
  },
];

function instruction(focus) {
  return [
    "Return only the complete image prompt in concise English. Keep all names, subjects, counts, colors, actions and positions.",
    "For positive text, " + focus,
    "For a region, describe only its subject. For negative text, keep only the original exclusions.",
    "Copy quoted words, weights, bracket expressions, @tags and special tokens exactly. Do not add objects or lettering.",
  ].join("\n");
}

export function instructionSampleMenu(node, app) {
  if (node.comfyClass !== "EasyUsePromptEnhancerSettings") return [];
  const widget = findWidget(node, "system_prompt");
  if (!widget || isWidgetInputLinked(node, "system_prompt")) return [];

  const options = samples.map(sample => ({
    content: label(sample),
    callback: async () => {
      const previous = widget.value;
      const text = instruction(sample.focus);
      if (previous === text) return;
      const apply = await app.extensionManager.dialog.confirm({
        title: label({
          en: `Replace the current instruction with “${sample.en}”?`,
          ko: `‘${sample.ko}’ 지시문으로 교체할까요?`,
          ja: `「${sample.ja}」の指示に置き換えますか？`,
          zh: `要将当前指令替换为“${sample.zh}”吗？`,
        }),
        message: text,
      });
      if (!apply || widget.value !== previous || isWidgetInputLinked(node, "system_prompt")) return;
      widget.value = text;
      widget.callback?.(text);
      node.setDirtyCanvas?.(true, true);
    },
  }));
  return [{
    content: label({ en: "PE instruction samples", ko: "PE 지시문 샘플", ja: "PE 指示の例", zh: "PE 指令示例" }),
    submenu: { options },
  }];
}
