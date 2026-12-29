// @ts-check

const MAX_STROKES = 1000;
const MAX_POINTS = 20000;

export function readSnapshot(value) {
  if (!value) return null;
  let data;
  try {
    data = JSON.parse(value);
  } catch {
    return null;
  }
  const { id, stage, preview, width, height, strokes } = data ?? {};
  if (typeof id !== "string" || !id || !["first_pass", "highres"].includes(stage)
      || ![width, height].every(n => Number.isSafeInteger(n) && n > 0)
      || preview?.type !== "temp" || typeof preview.filename !== "string"
      || !preview.filename || /[\\/:]/.test(preview.filename)
      || typeof preview.subfolder !== "string" || /[\\:]/.test(preview.subfolder)
      || preview.subfolder.startsWith("/") || preview.subfolder.split("/").includes("..")
      || !Array.isArray(strokes) || strokes.length > MAX_STROKES) return null;
  let count = 0;
  for (const stroke of strokes) {
    if (!Array.isArray(stroke?.points) || !stroke.points.length
        || !Number.isInteger(stroke.size) || stroke.size < 1 || stroke.size > 512
        || typeof stroke.erase !== "boolean") return null;
    count += stroke.points.length;
    if (count > MAX_POINTS || !stroke.points.every(point =>
      Array.isArray(point) && point.length === 2 && point.every(Number.isInteger)
      && point[0] >= 0 && point[0] < width && point[1] >= 0 && point[1] < height)) return null;
  }
  return data;
}

export function canvasPoint(event, bounds, width, height) {
  return [
    Math.max(0, Math.min(width - 1, Math.floor((event.clientX - bounds.left) * width / bounds.width))),
    Math.max(0, Math.min(height - 1, Math.floor((event.clientY - bounds.top) * height / bounds.height))),
  ];
}

function element(tag, parent, text = "") {
  const item = document.createElement(tag);
  item.textContent = text;
  parent.append(item);
  return item;
}

function button(parent, label, action) {
  const item = element("button", parent, label);
  item.type = "button";
  item.onclick = action;
  return item;
}

export function openMaskEditor({ snapshot, previewURL, title, t, save, inverted }) {
  const { width, height, strokes } = snapshot;
  const dialog = document.createElement("dialog");
  dialog.className = "eua-inpaint";
  dialog.setAttribute("aria-label", title);
  element("style", dialog, `
    .eua-inpaint { color-scheme:dark; background:#191c23; color:#f1f3f8; border:1px solid #454c60;
      border-radius:14px; padding:18px; margin:auto; font:14px system-ui; max-width:96vw; max-height:96vh; overflow:auto }
    .eua-inpaint::backdrop { background:#030509bb }
    .eua-inpaint header,.eua-inpaint footer,.eua-inpaint nav { display:flex; gap:8px; flex-wrap:wrap; align-items:center }
    .eua-inpaint nav { margin:14px 0 10px }
    .eua-inpaint footer { margin-top:12px; justify-content:flex-end }
    .eua-inpaint button { border:1px solid #4c556b; padding:7px 12px; border-radius:7px; background:#282e3b; color:inherit; cursor:pointer }
    .eua-inpaint button:hover { border-color:#a9b9df }
    .eua-inpaint button[aria-pressed=true],.eua-inpaint footer button:last-child { background:#2659b6; border-color:#4785ee }
    .eua-inpaint button:disabled { opacity:.45; cursor:default }
    .eua-inpaint input { vertical-align:middle; accent-color:#74a6fc }
    .eua-inpaint section { position:relative; margin:auto; background:#11141a }
    .eua-inpaint img,.eua-inpaint canvas { position:absolute; inset:0; width:100%; height:100% }
    .eua-inpaint canvas { touch-action:none; cursor:crosshair; opacity:.5 }
    .eua-inpaint i { position:absolute; border:1px solid white; box-shadow:0 0 0 1px black; border-radius:50%;
      transform:translate(-50%,-50%); pointer-events:none }
    .eua-inpaint output { margin-right:auto; color:#c7d1e6; max-width:46ch }
  `);
  element("header", dialog, title);
  const toolbar = element("nav", dialog);
  let erase = false;
  function tool(next) {
    erase = next;
    paint.setAttribute("aria-pressed", String(!erase));
    eraser.setAttribute("aria-pressed", String(erase));
  }
  const paint = button(toolbar, t("Paint", "칠하기"), () => tool(false));
  const eraser = button(toolbar, t("Erase", "지우기"), () => tool(true));
  tool(false);
  const label = element("label", toolbar, t("Diameter ", "지름 "));
  const size = document.createElement("input");
  size.type = "range";
  size.min = "1";
  size.max = "512";
  size.value = "48";
  label.append(size);
  const diameter = element("span", label);
  size.oninput = () => { diameter.textContent = size.value + " px"; };
  diameter.textContent = size.value + " px";
  const undo = button(toolbar, t("Undo", "되돌리기"), () => {
    strokes.pop();
    redraw();
  });
  const clear = button(toolbar, t("Clear", "초기화"), () => {
    strokes.length = 0;
    redraw();
  });
  const view = button(toolbar, t("Original", "원본 보기"), () => {
    canvas.hidden = !canvas.hidden;
    ring.hidden = true;
    view.textContent = canvas.hidden ? t("Show mask", "마스크 보기") : t("Original", "원본 보기");
  });

  const surface = element("section", dialog);
  surface.style.width = "min(88vw, " + (64 * width / height) + "vh)";
  surface.style.aspectRatio = width + " / " + height;
  const image = document.createElement("img");
  image.alt = title;
  image.draggable = false;
  const canvas = document.createElement("canvas");
  // Bound preview memory independently of the original-pixel stroke coordinates.
  const scale = Math.min(1, 4096 / Math.max(width, height));
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  surface.append(image, canvas);
  const ring = element("i", surface);
  ring.hidden = true;
  const ctx = canvas.getContext("2d");
  ctx.scale(canvas.width / width, canvas.height / height);
  ctx.strokeStyle = ctx.fillStyle = "#ff355e";
  ctx.lineCap = ctx.lineJoin = "round";

  const footer = element("footer", dialog);
  const status = element("output", footer, t("Loading…", "불러오는 중…"));
  button(footer, t("Cancel", "취소"), () => dialog.close());
  const apply = button(footer, t("Apply", "적용"), () => {
    const error = save(strokes);
    if (error) status.textContent = error;
    else dialog.close();
  });
  let ready = false;
  let active = null;
  let count = 0;
  function draw(stroke, index) {
    const [x, y] = stroke.points[index];
    ctx.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
    ctx.beginPath();
    if (index === 0) {
      ctx.arc(x + 0.5, y + 0.5, stroke.size / 2, 0, 2 * Math.PI);
      ctx.fill();
    } else {
      const [px, py] = stroke.points[index - 1];
      ctx.lineWidth = stroke.size;
      ctx.moveTo(px + 0.5, py + 0.5);
      ctx.lineTo(x + 0.5, y + 0.5);
      ctx.stroke();
    }
  }
  function update() {
    undo.disabled = clear.disabled = !strokes.length;
    apply.disabled = !ready;
    if (ready) status.textContent = count >= MAX_POINTS || strokes.length >= MAX_STROKES
      ? t("Limit reached. Undo or clear to draw again.", "한도에 도달했습니다. 되돌리거나 초기화하세요.")
      : strokes.length + (inverted
        ? t(" strokes · inverted, editing outside the paint", "획 · 반전 사용 중, 칠한 곳 바깥 편집")
        : t(" strokes · mask before grow and feather", "획 · 확장과 경계 처리 전 마스크"));
  }
  function redraw() {
    active = null;
    ctx.clearRect(0, 0, width, height);
    count = 0;
    for (const stroke of strokes) {
      count += stroke.points.length;
      stroke.points.forEach((_, index) => draw(stroke, index));
    }
    update();
  }
  function move(event) {
    const bounds = canvas.getBoundingClientRect();
    const point = canvasPoint(event, bounds, width, height);
    ring.hidden = false;
    ring.style.left = (point[0] + 0.5) / width * 100 + "%";
    ring.style.top = (point[1] + 0.5) / height * 100 + "%";
    ring.style.width = ring.style.height = Number(size.value) * bounds.width / width + "px";
    if (event.pointerId !== active || count >= MAX_POINTS) return;
    const stroke = strokes.at(-1);
    const last = stroke.points.at(-1);
    if (last && last[0] === point[0] && last[1] === point[1]) return;
    stroke.points.push(point);
    count++;
    draw(stroke, stroke.points.length - 1);
    if (stroke.points.length === 1 || count === MAX_POINTS) update();
  }
  canvas.onpointerdown = event => {
    if (!ready || event.button !== 0 || active !== null || count >= MAX_POINTS || strokes.length >= MAX_STROKES) return;
    active = event.pointerId;
    canvas.setPointerCapture(active);
    strokes.push({ size: Number(size.value), erase, points: [] });
    move(event);
  };
  canvas.onpointermove = move;
  canvas.onpointerleave = () => { ring.hidden = true; };
  canvas.onpointerup = event => {
    if (event.pointerId === active) {
      move(event);
      active = null;
    }
  };
  canvas.onpointercancel = canvas.onlostpointercapture = event => {
    if (event.pointerId === active) active = null;
  };
  dialog.onkeydown = event => {
    event.stopPropagation();
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo.click();
    }
  };
  dialog.onclose = () => dialog.remove();
  image.onload = () => {
    ready = true;
    redraw();
  };
  image.onerror = () => {
    status.textContent = t("Preview expired. Capture again.", "미리보기가 만료됐습니다. 다시 캡처하세요.");
  };
  update();
  document.body.append(dialog);
  dialog.showModal();
  image.src = previewURL;
  return dialog;
}
