// Small drawing primitives shared by the world renderer and the HUD: notes, hearts and rounded
// panels are drawn as paths so the game needs no fonts or images for its symbols.

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** A quaver drawn from paths: head, stem and a curling flag. */
export function drawNote(ctx, x, y, size, color, options = {}) {
  const { stem = true, flag = true, alpha = 1, tilt = -0.32 } = options;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.46, size * 0.33, -0.5, 0, Math.PI * 2);
  ctx.fill();
  if (stem) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.3, size * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(size * 0.34, -size * 0.08);
    ctx.lineTo(size * 0.34, -size * 1.25);
    ctx.stroke();
    if (flag) {
      ctx.beginPath();
      ctx.moveTo(size * 0.34, -size * 1.25);
      ctx.quadraticCurveTo(size * 0.95, -size * 1.05, size * 0.7, -size * 0.55);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A double note, used as a decoration on the title screen and the staff. */
export function drawDoubleNote(ctx, x, y, size, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  drawNote(ctx, x, y, size, color, { flag: false });
  drawNote(ctx, x + size * 0.95, y - size * 0.18, size, color, { flag: false });
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.3, size * 0.12);
  ctx.beginPath();
  ctx.moveTo(x + size * 0.34, y - size * 1.25);
  ctx.lineTo(x + size * 0.34 + size * 0.95, y - size * 1.43);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + size * 1.29, y - size * 1.4);
  ctx.lineTo(x + size * 1.29, y - size * 0.35);
  ctx.stroke();
  ctx.restore();
}

export function heartPath(ctx, x, y, size) {
  const s = size / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.7, y - s * 0.25, x - s * 0.85, y - s * 1.4, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.85, y - s * 1.4, x + s * 1.7, y - s * 0.25, x, y + s * 0.9);
  ctx.closePath();
}

export function drawHeart(ctx, x, y, size, color) {
  ctx.save();
  heartPath(ctx, x, y, size);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

export function drawStar(ctx, x, y, size, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? size : size * 0.4;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
