// @ts-check

export const MIN_HEIGHT = 312;
export const MIN_WIDTH = 362;

export function ensureSnapRefStyle() {
  if (document.getElementById("easyuse-anima-snapref-style")) return;
  const style = document.createElement("style");
  style.id = "easyuse-anima-snapref-style";
  style.textContent = `
    .easyuse-anima-snapref {
      --accent:#80deca; color-scheme:dark; user-select:none; box-sizing:border-box;
      font:12px/1.35 "Segoe UI",sans-serif; color:#ece7dc; background:#11171c;
      height:100%; width:100%; min-width:0; min-height:${MIN_HEIGHT}px; contain:size;
      flex:1 1 0%; display:flex; flex-direction:column; overflow:hidden;
      border:1px solid #34424a; border-radius:8px;
    }
    .easyuse-anima-snapref * { box-sizing:border-box; min-width:0; }
    .easyuse-anima-snapref [hidden] { display:none!important; }
    .easyuse-anima-snapref .sr-header,
    .easyuse-anima-snapref .sr-line {
      display:flex; align-items:center; gap:6px;
    }
    .easyuse-anima-snapref .sr-header {
      padding:8px 10px; border-bottom:1px solid #334048; background:#192228; gap:10px;
    }
    .easyuse-anima-snapref .sr-tabs {
      display:flex; gap:2px; flex:1; border-radius:7px; background:#0e1418; padding:3px;
    }
    .easyuse-anima-snapref button {
      cursor:pointer; color:#c8d6de; background:#243139; border:1px solid #3a4b56;
      border-radius:5px; font:inherit; padding:4px 8px; line-height:16px;
    }
    .easyuse-anima-snapref .sr-tabs button {
      flex:1; padding:4px; font-weight:600; background:transparent; border:none;
    }
    .easyuse-anima-snapref button:hover { background:#344b54; color:white; }
    .easyuse-anima-snapref button[aria-pressed=true] { background:#2d554f; color:#b4f7e5; }
    .easyuse-anima-snapref :focus-visible { outline:2px solid var(--accent); outline-offset:1px; }
    .easyuse-anima-snapref .sr-body {
      overflow:auto; flex:1; padding:10px; scrollbar-width:thin; scrollbar-color:#50636a transparent;
    }
    .easyuse-anima-snapref fieldset {
      min-inline-size:0; padding:0; margin:0; border:none; display:grid; gap:9px;
    }
    .easyuse-anima-snapref label {
      display:flex; align-items:center; gap:5px; color:#c9d5db;
    }
    .easyuse-anima-snapref .sr-line > label { flex:1; }
    .easyuse-anima-snapref input,
    .easyuse-anima-snapref select,
    .easyuse-anima-snapref textarea {
      font:inherit; color:#f2f4f6; background:#0d1317; border:1px solid #394b56; border-radius:5px;
      padding:4px 5px; height:26px; accent-color:var(--accent); margin:0;
    }
    .easyuse-anima-snapref select { flex:1; cursor:pointer; text-overflow:ellipsis; }
    .easyuse-anima-snapref input[type=number] { width:64px; margin-left:auto; font-variant-numeric:tabular-nums; }
    .easyuse-anima-snapref input[type=checkbox] { width:15px; height:15px; cursor:pointer; flex-shrink:0; }
    .easyuse-anima-snapref textarea { height:54px; width:100%; resize:vertical; }
    .easyuse-anima-snapref .sr-caption { flex-direction:column; align-items:stretch; }
    .easyuse-anima-snapref .sr-guidance-tip { grid-column:1 / -1; white-space:normal; }
    .easyuse-anima-snapref fieldset[disabled],
    .easyuse-anima-snapref fieldset:not([disabled]) label:has(:disabled) { opacity:.55; }
    .easyuse-anima-snapref .sr-grid {
      display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px 13px;
    }
    .easyuse-anima-snapref .sr-name {
      flex:1; color:var(--accent); font-weight:600; font-size:12px;
    }
    .easyuse-anima-snapref .sr-line.sr-stages {
      display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); row-gap:8px;
    }
    .easyuse-anima-snapref .sr-line.sr-stages > * { flex:none; }
    .easyuse-anima-snapref .sr-card {
      display:grid; grid-template-columns:80px 1fr; gap:10px; padding:7px;
      border-radius:7px; background:#1c272f; border:1px solid #34424c;
    }
    .easyuse-anima-snapref .sr-fields { display:grid; gap:5px; align-content:center; }
    .easyuse-anima-snapref .sr-thumb {
      position:relative; min-height:78px; padding:0; overflow:hidden;
      color:var(--accent); background:#10181d; border:1px dashed #507067;
    }
    .easyuse-anima-snapref .sr-thumb img {
      position:absolute; inset:0; width:100%; height:100%; object-fit:contain;
    }
    .easyuse-anima-snapref .sr-thumb:disabled { cursor:default; color:#b3c6cf; }
    .easyuse-anima-snapref .sr-thumb[aria-busy=true] { cursor:progress; opacity:.5; }
    .easyuse-anima-snapref .sr-remove { border:0; background:none; padding:0 4px; font-size:15px; }
    .easyuse-anima-snapref .sr-status { color:#ffca89; padding:5px 0; overflow-wrap:anywhere; }
    .easyuse-anima-snapref .sr-status:empty { display:none; }
    .easyuse-anima-snapref .sr-divider { border-top:1px solid #37464f; padding-top:9px; }
  `;
  document.head.append(style);
}
