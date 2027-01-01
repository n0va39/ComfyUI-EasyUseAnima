// @ts-check

export function installCanvasStyle() {
  if (document.getElementById("eua-regional-canvas-style")) return;
  const style = document.createElement("style");
  style.id = "eua-regional-canvas-style";
  style.textContent = `
    .eua-rc { position: fixed; inset: 0; z-index: 9999; padding: 3vh 2vw; background: #050811c9;
      display: grid; place-items: center; font: 13px/1.4 system-ui, sans-serif; color: #ecf1fb; color-scheme: dark; }
    .eua-rc, .eua-rc * { box-sizing: border-box; }
    .eua-rc .panel { display: grid; grid-template-rows: auto minmax(0,1fr) auto; width: min(96vw,1560px);
      height: 94vh; overflow: hidden; background: #131923; border: 1px solid #414e62; border-radius: 14px;
      box-shadow: 0 14px 80px #0008; }
    .eua-rc .row { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
    .eua-rc header, .eua-rc footer { padding: 10px 16px; background: #1c2533; }
    .eua-rc header strong { font-size: 16px; margin-right: 12px; }
    .eua-rc .grow { flex: 1; min-width: 64px; }
    .eua-rc .columns { display: grid; grid-template-columns: minmax(0,1.4fr) minmax(360px,1fr); min-height: 0; }
    .eua-rc .work { display: grid; grid-template-rows: auto minmax(160px,1fr);
      padding: 12px; gap: 10px; min-width: 0; overflow: auto; }
    .eua-rc .stage { position: relative; background: #090e16; border-radius: 7px; overflow: hidden; }
    .eua-rc canvas { position:absolute; inset:0; margin:auto; max-width:100%; max-height:100%;
      touch-action:none; cursor:crosshair; }
    .eua-rc button, .eua-rc input, .eua-rc select { color: inherit; margin: 0; font: inherit; }
    .eua-rc button, .eua-rc input[type=text], .eua-rc select { border: 1px solid #405069;
      border-radius: 6px; background: #263244; padding: 5px 9px; }
    .eua-rc button, .eua-rc select, .eua-rc input:not([type=text]) { cursor:pointer; }
    .eua-rc input[type=color] { width: 28px; height: 28px; padding: 0; border: 0; background: none; }
    .eua-rc input[type=range] { width: 96px; }
    .eua-rc button:disabled { opacity: .38; cursor: default; }
    .eua-rc button:hover:enabled { border-color: #89a8dd; }
    .eua-rc button[aria-pressed=true], .eua-rc .apply { background: #265aba; border-color: #78aaf6; color: white; }
    .eua-rc [hidden] {display:none!important}
    .eua-rc .model {font-weight:600;color:#a8c8ff}
    .eua-rc .side {display:grid;grid-template-rows:auto minmax(0,1fr);min-height:0;
      min-width:0;background:#171f2d;border-left:1px solid #303c50}
    .eua-rc .views {padding:12px 14px 10px;border-bottom:1px solid #303c50}
    .eua-rc .views button {flex:1}
    .eua-rc .regions {max-height:92px;overflow:auto}
    .eua-rc .regions button {display:inline-flex;align-items:center;gap:7px;
      overflow-wrap:anywhere;min-width:0;max-width:100%}
    .eua-rc .regions button::before {content:"";width:11px;height:11px;flex:none;border-radius:3px;background:var(--area)}
    .eua-rc .regions button[aria-pressed=true] {border-color:var(--area);
      background:color-mix(in srgb,var(--area) 18%,#151e2d);font-weight:700}
    .eua-rc .prompts {min-height:0;overflow:auto;overscroll-behavior:contain;padding:0 14px 14px}
    .eua-rc .field-actions {margin-top:12px}
    .eua-rc .source {white-space:pre-wrap;overflow-wrap:anywhere;user-select:text}
    .eua-rc .work.moss {grid-template-rows:auto minmax(240px,1fr) auto auto}
    .eua-rc .work.moss .eua-moss {padding:0;min-height:230px;gap:9px;color:inherit}
    .eua-rc .work.moss .eua-moss .row {display:flex;gap:6px}
    .eua-rc .work.moss .eua-moss input:not([type=color]) {flex:1}
    .eua-rc .work.moss .eua-moss .stage {min-height:135px}
    .eua-rc .work.moss .eua-moss .stage canvas {outline:none}
    .eua-rc .work.moss .eua-moss :is(input,button,select,textarea) {color:inherit;background-color:#263244}
    .eua-rc h3 { margin: 14px 0 8px; color: #becce0; font: 600 13px system-ui; }
    .eua-rc .layer { border-left: 4px solid var(--layer); padding: 8px; background: #202b3c;
      border-radius: 6px; margin: 7px 0; }
    .eua-rc .field {padding:12px 0;min-width:0;border-bottom:1px solid #354152}
    .eua-rc .field.connected {border-left:3px solid var(--accent);padding-left:10px}
    .eua-rc .field .row { margin-bottom: 8px; color: #c4d0e3; font-size: 12px; }
    .eua-rc .field input[type=text] {padding:5px 6px;min-width:80px}
    .eua-rc .field button {font-size:12px;padding:4px 7px}
    .eua-rc .writing { position:relative; isolation:isolate; }
    .eua-rc textarea { display:block; width:100%; min-height:50px; padding:7px 9px; margin:0;
      color: #eef4ff; background: #101723; border:1px solid #3b4a63; border-radius:5px;
      font: 13px/1.5 monospace; resize: vertical; }
    .eua-rc textarea:focus { outline: 1px solid #74abff; }
    .eua-rc .muted { color:#a5b6cf; font-size:12px; }
    .eua-rc .warn { color:#ffc787; font-size:12px; }
    .eua-rc .preview { overflow:auto; max-height:5em; white-space:pre-wrap; overflow-wrap:anywhere; }
    @media (max-width:840px) {
      .eua-rc .columns { grid-template-columns: 1fr; grid-template-rows: minmax(320px,54%) minmax(200px,1fr); overflow:auto; }
    }
  `;
  document.head.append(style);
}
