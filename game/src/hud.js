// Everything drawn over the world: the hearts, the eight melody slots, the clock, the block palette,
// the control hints, and the title, pause, win and loss panels.

import { MAX_HEARTS, PALETTE, SKY_COLORS, SKY_NAMES, VIEW } from './config.js';
import { drawHeart, drawNote, drawStar, roundRect } from './shapes.js';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function panel(ctx, x, y, w, h, r, fill = 'rgba(20,30,68,0.62)', stroke = 'rgba(255,255,255,0.22)') {
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function label(ctx, text, x, y, size, color, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

export function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawHearts(ctx, run) {
  panel(ctx, 24, 18, 214, 74, 16);
  label(ctx, 'HEARTS', 42, 42, 13, 'rgba(255,255,255,0.72)');
  for (let i = 0; i < MAX_HEARTS; i += 1) {
    const filled = i < run.hearts;
    drawHeart(ctx, 52 + i * 44, 60, 27, filled ? '#ff5f86' : 'rgba(255,255,255,0.18)');
    if (filled) {
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawHeart(ctx, 50 + i * 44, 57, 18, '#ffd0da');
      ctx.restore();
    }
  }
}

function drawMelody(ctx, run, time) {
  const x = 328;
  const y = 18;
  const w = 588;
  const h = 78;
  panel(ctx, x, y, w, h, 16, 'rgba(20,30,68,0.7)', 'rgba(255,255,255,0.28)');
  label(ctx, 'SKY MELODY', x + 20, y + 25, 14, '#ffe9a8');
  label(ctx, `${run.melodyIndex} / 8`, x + w - 20, y + 25, 14, '#ffe9a8', 'right');
  const slotW = 56;
  const gap = 9;
  const startX = x + 20;
  const slotY = y + 34;
  for (let i = 0; i < 8; i += 1) {
    const sx = startX + i * (slotW + gap);
    const done = i < run.melodyIndex;
    const next = i === run.melodyIndex;
    ctx.save();
    roundRect(ctx, sx, slotY, slotW, 32, 8);
    if (done) {
      ctx.fillStyle = SKY_COLORS[i];
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawNote(ctx, sx + 18, slotY + 20, 11, '#ffffff', { flag: false });
      label(ctx, SKY_NAMES[i], sx + slotW - 6, slotY + 21, 10, 'rgba(20,30,60,0.8)', 'right');
    } else if (next) {
      const pulse = 0.55 + 0.45 * Math.sin(time * 5);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fill();
      ctx.strokeStyle = `rgba(255,240,160,${pulse})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      drawNote(ctx, sx + 18, slotY + 20, 11, `rgba(255,240,160,${0.6 + pulse * 0.4})`, { flag: false });
      label(ctx, String(i + 1), sx + slotW - 7, slotY + 21, 11, '#fff3c4', 'right');
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.stroke();
      label(ctx, String(i + 1), sx + slotW / 2, slotY + 21, 12, 'rgba(255,255,255,0.45)', 'center');
    }
    ctx.restore();
  }
}

function drawClock(ctx, run) {
  const x = 972;
  const y = 18;
  const w = 284;
  panel(ctx, x, y, w, 74, 16);
  label(ctx, 'TIME', x + 20, 40, 13, 'rgba(255,255,255,0.72)');
  label(ctx, formatTime(run.time), x + 20, 72, 30, '#ffffff');
  label(ctx, `SCORE ${String(run.score).padStart(4, '0')}`, x + w - 20, 42, 13, '#ffe9a8', 'right');
  label(ctx, `COMPOSED ${run.composed}`, x + w - 20, 66, 12, 'rgba(255,255,255,0.7)', 'right');
}

function drawPalette(ctx, run) {
  const baseX = 24;
  const baseY = 706;
  const cardW = 148;
  const cardH = 74;
  const gap = 9;
  panel(ctx, baseX - 8, baseY - 28, cardW * PALETTE.length + gap * (PALETTE.length - 1) + 16, 110, 16, 'rgba(20,30,68,0.62)');
  label(ctx, 'COMPOSE — place a note', baseX, baseY - 10, 12, 'rgba(255,255,255,0.78)');
  for (let i = 0; i < PALETTE.length; i += 1) {
    const entry = PALETTE[i];
    const x = baseX + i * (cardW + gap);
    const selected = run.slot === i;
    ctx.save();
    roundRect(ctx, x, baseY, cardW, cardH, 10);
    ctx.fillStyle = selected ? 'rgba(255,245,205,0.95)' : 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffe9a8' : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = selected ? 2.4 : 1;
    ctx.stroke();
    // Block swatch.
    roundRect(ctx, x + 9, baseY + 12, 30, 30, 6);
    ctx.fillStyle = entry.color;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fillRect(x + 9, baseY + 12, 30, 6);
    label(ctx, entry.name, x + 47, baseY + 27, 13, selected ? '#1d2a4a' : '#ffffff');
    label(ctx, `x${run.inventory[entry.kind] ?? 0}`, x + 47, baseY + 45, 13, selected ? '#3a4a6b' : 'rgba(255,255,255,0.75)');
    label(ctx, entry.key, x + cardW - 12, baseY + 27, 11, selected ? '#3a4a6b' : 'rgba(255,255,255,0.55)', 'right');
    ctx.restore();
  }
}

function drawHints(ctx) {
  const x = 816;
  const y = 678;
  const w = 440;
  const h = 108;
  panel(ctx, x, y, w, h, 14, 'rgba(20,30,68,0.6)');
  label(ctx, 'GOAL  eight Sky Notes, low to high, then the summit', x + 18, y + 24, 12, '#ffe9a8');
  label(ctx, 'A/D walk   W jump   L-click mine   R-click place', x + 18, y + 46, 11.5, 'rgba(255,255,255,0.86)');
  label(ctx, '1-5 pick   Q/E cycle   R restart   M mute', x + 18, y + 66, 11.5, 'rgba(255,255,255,0.72)');
  label(ctx, 'A wrong note calls a wisp. Falling costs a heart.', x + 18, y + 88, 11.5, 'rgba(255,255,255,0.6)');
}

function drawMessage(ctx, run) {
  if (run.messageTimer <= 0 || !run.message) return;
  const alpha = Math.min(1, run.messageTimer * 2.2);
  ctx.save();
  ctx.globalAlpha = alpha;
  const text = run.message;
  ctx.font = `700 22px ${FONT}`;
  const width = Math.min(960, ctx.measureText(text).width + 76);
  const x = (VIEW.width - width) / 2;
  const y = 116;
  panel(ctx, x, y, width, 52, 14, run.messageGood ? 'rgba(24,52,84,0.82)' : 'rgba(92,22,74,0.86)', run.messageGood ? 'rgba(255,235,150,0.55)' : 'rgba(255,140,210,0.65)');
  drawNote(ctx, x + 28, y + 30, 13, run.messageGood ? '#ffe9a8' : '#ff9ad4', { flag: false });
  label(ctx, text, x + width / 2 + 8, y + 33, 22, run.messageGood ? '#fff6d8' : '#ffd9f2', 'center');
  ctx.restore();
}

function keycap(ctx, x, y, text, size = 13) {
  ctx.save();
  ctx.font = `700 ${size}px ${FONT}`;
  const w = Math.max(28, ctx.measureText(text).width + 18);
  roundRect(ctx, x, y - size - 3, w, size + 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + 3);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.restore();
  return w;
}

function drawTitle(ctx, game, best, time) {
  const state = game.state;
  ctx.save();
  ctx.fillStyle = 'rgba(18,28,64,0.18)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const x = 74;
  const y = 88;
  const w = 780;
  const h = 624;
  panel(ctx, x, y, w, h, 30, 'rgba(18,27,62,0.84)', 'rgba(255,255,255,0.28)');

  // A little staff behind the logo.
  ctx.save();
  ctx.globalAlpha = 0.5;
  for (let i = 0; i < 5; i += 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 40, y + 132 + i * 11);
    ctx.quadraticCurveTo(x + w / 2, y + 92 + i * 11, x + w - 40, y + 118 + i * 11);
    ctx.stroke();
  }
  ctx.restore();

  label(ctx, 'A VOXEL WORLD THAT IS AN INSTRUMENT', x + 46, y + 62, 14, '#ffe9a8');
  label(ctx, 'SONGSPIRE', x + 44, y + 158, 96, '#ffffff');
  // Coloured note glyphs along the logo.
  for (let i = 0; i < 5; i += 1) {
    drawNote(ctx, x + 86 + i * 26, y + 182 + (i % 2) * 5, 13, SKY_COLORS[i * 2 + 1], { alpha: 0.9 });
  }
  label(ctx, 'Every block is a note. The mountain is the score.', x + 46, y + 226, 24, '#d8f4ff');
  label(ctx, 'Mine the glowing Sky Notes low to high. A wrong note calls a discord wisp.', x + 46, y + 258, 16, 'rgba(255,255,255,0.82)');
  label(ctx, 'Place blocks to compose your own tune on the staff.', x + 46, y + 282, 16, 'rgba(255,255,255,0.82)');

  // Controls, as keycaps in two columns.
  const rows = [
    ['A / D', 'walk the terraces'],
    ['W / SPACE', 'jump'],
    ['LEFT CLICK', 'mine a note'],
    ['RIGHT CLICK', 'place a note'],
    ['1 - 5', 'pick a block'],
    ['Q / E', 'cycle blocks'],
    ['R', 'restart the climb'],
    ['M', 'mute the music'],
  ];
  for (let i = 0; i < rows.length; i += 1) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = x + 46 + col * 360;
    const cy = y + 336 + row * 40;
    const capWidth = keycap(ctx, cx, cy, rows[i][0]);
    label(ctx, rows[i][1], cx + capWidth + 14, cy + 2, 15, 'rgba(255,255,255,0.82)');
  }

  // Goal strip.
  panel(ctx, x + 40, y + 500, w - 80, 50, 12, 'rgba(255,240,170,0.12)', 'rgba(255,235,150,0.4)');
  drawStar(ctx, x + 66, y + 525, 10, '#ffe9a8');
  label(ctx, 'GOAL  8 Sky Notes  ·  3 hearts  ·  the summit gate', x + 86, y + 531, 17, '#fff3c4');

  const pulse = 0.6 + 0.4 * Math.sin(time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  label(ctx, 'CLICK OR PRESS ENTER TO PLAY', x + w / 2, y + 592, 24, '#ffe066', 'center');
  ctx.restore();
  label(ctx, `seed ${state.seed}   ${best > 0 ? `best ${formatTime(best)}` : 'first climb'}   sound on`, x + w / 2, y + 616, 12, 'rgba(255,255,255,0.55)', 'center');
  ctx.restore();
}

function drawEndPanel(ctx, game, won, best) {
  const state = game.state;
  const run = state.run;
  ctx.save();
  ctx.fillStyle = won ? 'rgba(22,40,70,0.26)' : 'rgba(50,18,54,0.34)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 620;
  const h = 386;
  const x = 64;
  const y = 208;
  panel(ctx, x, y, w, h, 26, won ? 'rgba(20,38,72,0.9)' : 'rgba(46,20,58,0.92)', won ? 'rgba(255,235,150,0.55)' : 'rgba(255,140,210,0.55)');
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    drawNote(ctx, x + w / 2 + Math.cos(a) * 240, y + 74 + Math.sin(a) * 36, 11, SKY_COLORS[i], { alpha: 0.55 });
  }
  label(ctx, won ? 'THE SPIRE SINGS' : 'THE SONG FADES', x + w / 2, y + 92, 46, won ? '#ffe066' : '#ff9ad4', 'center');
  label(ctx, won ? 'The gate opens and the mountain answers your melody.' : 'The discord wisps drown the tune. The Spire goes quiet.', x + w / 2, y + 130, 15, 'rgba(255,255,255,0.85)', 'center');
  label(ctx, formatTime(run.time), x + w / 2, y + 208, 60, '#ffffff', 'center');
  label(ctx, 'CLIMB TIME', x + w / 2, y + 228, 11, 'rgba(255,255,255,0.55)', 'center');

  const stats = [
    ['SKY NOTES', `${run.melodyIndex} / 8`],
    ['HEARTS', `${Math.max(0, run.hearts)} / ${MAX_HEARTS}`],
    ['SCORE', String(run.score)],
    ['COMPOSED', String(run.composed)],
  ];
  for (let i = 0; i < stats.length; i += 1) {
    const sx = x + 48 + i * 140;
    label(ctx, stats[i][0], sx, y + 274, 11, 'rgba(255,255,255,0.6)');
    label(ctx, stats[i][1], sx, y + 302, 22, '#fff3c4');
  }
  const pulse = 0.6 + 0.4 * Math.sin(state.effects.time * 4);
  ctx.save();
  ctx.globalAlpha = pulse;
  label(ctx, won ? 'PRESS R OR CLICK TO CLIMB AGAIN' : 'PRESS R OR CLICK TO TRY AGAIN', x + w / 2, y + 356, 18, '#ffffff', 'center');
  ctx.restore();
  if (best > 0 && won) label(ctx, `best ${formatTime(best)}`, x + w - 26, y + 46, 12, 'rgba(255,255,255,0.65)', 'right');
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(16,24,54,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  panel(ctx, VIEW.width / 2 - 260, 300, 520, 170, 22, 'rgba(20,30,68,0.92)');
  label(ctx, 'PAUSED', VIEW.width / 2, 376, 48, '#ffffff', 'center');
  label(ctx, 'Press P or Enter to keep climbing', VIEW.width / 2, 420, 18, 'rgba(255,255,255,0.8)', 'center');
  ctx.restore();
}

export function drawHud(ctx, game, best, mouse) {
  const state = game.state;
  const run = state.run;
  const time = state.effects.time;
  if (run.mode === 'title') {
    drawTitle(ctx, game, best, time);
    // A small palette still hints at the block language on the title screen.
    drawNote(ctx, mouse.x + 26, mouse.y + 18, 10, 'rgba(255,255,255,0.65)', { alpha: 0.8 });
    return;
  }
  drawHearts(ctx, run);
  drawMelody(ctx, run, time);
  drawClock(ctx, run);
  drawPalette(ctx, run);
  drawHints(ctx);
  drawMessage(ctx, run);
  if (run.mode === 'won') drawEndPanel(ctx, game, true, best);
  else if (run.mode === 'lost') drawEndPanel(ctx, game, false, best);
  else if (run.mode === 'paused') drawPaused(ctx);
}
