// @ts-check

import { layerColors } from "./canvas_model.js";

function paintLayer(ctx, layer, color) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = ctx.strokeStyle = color;
  ctx.lineCap = ctx.lineJoin = "round";
  const g = layer.geometry;
  if (g) {
    ctx.beginPath();
    if (g.type === "ellipse") {
      ctx.ellipse((g.x + g.width / 2) * w, (g.y + g.height / 2) * h,
        g.width * w / 2, g.height * h / 2, 0, 0, 2 * Math.PI);
    } else {
      ctx.rect(g.x * w, g.y * h, g.width * w, g.height * h);
    }
    ctx.fill();
  }
  for (const stroke of layer.strokes || []) {
    ctx.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
    ctx.lineWidth = stroke.size * Math.min(w, h);
    ctx.beginPath();
    const [[x, y]] = stroke.points;
    if (stroke.points.length === 1) {
      ctx.arc(x * w, y * h, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.moveTo(x * w, y * h);
    for (const [px, py] of stroke.points) ctx.lineTo(px * w, py * h);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = "source-over";
}

export function canvasSurface(resolution, limit = 1280) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, limit / Math.max(resolution.width, resolution.height));
  canvas.width = Math.max(1, Math.round(resolution.width * scale));
  canvas.height = Math.max(1, Math.round(resolution.height * scale));
  return canvas;
}

export function canvasPainter(canvas) {
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d");
  const scratch = canvasSurface(canvas, Infinity).getContext("2d", { willReadFrequently: true });
  function pick(masks, [x, y]) {
    for (const m of masks) {
      if (!m.enabled) continue;
      paintLayer(scratch, m, "#ffffff");
      if (scratch.getImageData(Math.min(width - 1, Math.floor(x * width)),
        Math.min(height - 1, Math.floor(y * height)), 1, 1).data[3] >= 128) return m;
    }
    return null;
  }
  function draw(masks, background = "#ffffff", reference = null, selected = null, opacity = 0.7) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);
    if (reference) ctx.drawImage(reference, 0, 0, width, height);
    const colors = layerColors(masks, background);
    for (let i = masks.length - 1; i >= 0; i--) {
      const layer = masks[i];
      if (!layer.enabled) continue;
      paintLayer(scratch, layer, colors[i]);
      const dim = selected != null && selected !== layer.mask_id;
      ctx.globalAlpha = reference ? opacity * (dim ? 0.57 : 1) : 1;
      if (dim && !reference) {
        scratch.globalCompositeOperation = "source-atop";
        scratch.fillStyle = "#26304288";
        scratch.fillRect(0, 0, width, height);
        scratch.globalCompositeOperation = "source-over";
      }
      ctx.drawImage(scratch.canvas, 0, 0);
      ctx.globalAlpha = 1;
      if (layer.mask_id === selected && layer.geometry) {
        const g = layer.geometry;
        ctx.save();
        ctx.strokeStyle = "#16203b";
        ctx.lineWidth = Math.max(1, width / 600);
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(g.x * width, g.y * height, g.width * width, g.height * height);
        ctx.restore();
      }
    }
  }
  // Threshold the same alpha used for picking. The export is a categorical
  // map, so it must not contain blended edge colors or selection accents.
  function raster(masks, background = null) {
    const occupied = new Uint8Array(width * height);
    const visible = new Set();
    const colors = layerColors(masks, background);
    let output;
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
      output = ctx.getImageData(0, 0, width, height);
    }
    for (const [i, m] of masks.entries()) {
      if (!m.enabled) continue;
      paintLayer(scratch, m, colors[i]);
      const pixels = scratch.getImageData(0, 0, width, height).data;
      const rgb = [1, 3, 5].map(start => parseInt(colors[i].slice(start, start + 2), 16));
      let found = false;
      for (let p = 0; p < occupied.length; p++) {
        const offset = p * 4;
        if (occupied[p] || pixels[offset + 3] < 128) continue;
        occupied[p] = 1;
        found = true;
        if (output) {
          output.data[offset] = rgb[0];
          output.data[offset + 1] = rgb[1];
          output.data[offset + 2] = rgb[2];
        }
      }
      if (found) visible.add(m.mask_id);
    }
    if (output) ctx.putImageData(output, 0, 0);
    return visible;
  }
  return { draw, pick, raster };
}
