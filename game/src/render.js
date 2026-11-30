// The painter: a bright sky, the five-line staff arcing across it, the banded note-row mountain, the
// glowing Sky Notes, the listener and the discord wisps, then the HUD on top. Reads game state only.

import {
  BLOCK,
  BLOCK_COLORS,
  SKY,
  SKY_COLORS,
  TILE,
  VIEW,
} from './config.js';
import { blockAt, bandColorAt } from './world.js';
import { drawHud } from './hud.js';
import { drawNote, drawDoubleNote, drawStar, roundRect } from './shapes.js';

const FLOWER_COLORS = ['#ff7d94', '#ffb347', '#ffd93d', '#9be564', '#4fd1c5', '#a78bfa'];
const STAFF_NOTES = [
  { t: 0.12, line: 1, size: 21 },
  { t: 0.2, line: 3, size: 18 },
  { t: 0.29, line: 0, size: 23 },
  { t: 0.38, line: 2, size: 19 },
  { t: 0.48, line: 4, size: 22 },
  { t: 0.57, line: 1, size: 18 },
  { t: 0.66, line: 3, size: 24 },
  { t: 0.76, line: 2, size: 19 },
  { t: 0.85, line: 0, size: 22 },
  { t: 0.93, line: 3, size: 18 },
];

function quadPoint(t, p0, p1, p2) {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return { x: a * p0.x + b * p1.x + c * p2.x, y: a * p0.y + b * p1.y + c * p2.y };
}

function wrap(value, min, max) {
  const span = max - min;
  return ((((value - min) % span) + span) % span) + min;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function drawSky(time) {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, SKY.top);
    sky.addColorStop(0.52, SKY.middle);
    sky.addColorStop(1, SKY.low);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    // Sun with a warm halo.
    const sunX = VIEW.width * 0.8;
    const sunY = 120;
    const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 220);
    glow.addColorStop(0, 'rgba(255,250,222,0.95)');
    glow.addColorStop(0.35, 'rgba(255,240,190,0.35)');
    glow.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 230, sunY - 230, 460, 460);
    ctx.fillStyle = SKY.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 60 + Math.sin(time * 0.7) * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawClouds(world, camera, time) {
    for (const cloud of world.clouds) {
      const px = wrap(cloud.x * TILE - camera.x * TILE * 0.25 + Math.sin(time * cloud.speed + cloud.phase) * 20, -260, VIEW.width + 260);
      const py = VIEW.height / 2 + (cloud.y - camera.y) * TILE * 0.34 + 70;
      const scale = cloud.scale;
      ctx.save();
      ctx.globalAlpha = 0.82;
      ctx.fillStyle = '#ffffff';
      const puffs = [
        [0, 0, 34],
        [26, -10, 28],
        [-28, 4, 24],
        [10, 8, 30],
        [48, 6, 20],
      ];
      for (const [dx, dy, r] of puffs) {
        ctx.beginPath();
        ctx.ellipse(px + dx * scale, py + dy * scale, r * scale, r * scale * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(174,214,245,0.45)';
      ctx.beginPath();
      ctx.ellipse(px + 4 * scale, py + 16 * scale, 46 * scale, 9 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawDistantSpires(world, camera) {
    for (const spire of world.spires) {
      const depth = spire.layer === 0 ? 0.3 : 0.5;
      const px = VIEW.width / 2 + (spire.x - camera.x) * TILE * depth;
      const baseY = VIEW.height / 2 + (78 - camera.y) * TILE * depth + 130;
      if (px < -160 || px > VIEW.width + 160) continue;
      const w = spire.w * (spire.layer === 0 ? 1.4 : 1.1);
      const h = spire.h * (spire.layer === 0 ? 1.5 : 1.2);
      const color = spire.layer === 0 ? 'rgba(150,199,232,0.55)' : 'rgba(112,176,220,0.55)';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(px - w, baseY);
      ctx.lineTo(px - w * 0.45, baseY - h * 0.45);
      ctx.lineTo(px - w * 0.2, baseY - h * 0.42);
      ctx.lineTo(px, baseY - h);
      ctx.lineTo(px + w * 0.22, baseY - h * 0.5);
      ctx.lineTo(px + w * 0.5, baseY - h * 0.46);
      ctx.lineTo(px + w, baseY);
      ctx.closePath();
      ctx.fill();
      // Snow-lit crest.
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(px - w * 0.16, baseY - h * 0.55);
      ctx.lineTo(px, baseY - h);
      ctx.lineTo(px + w * 0.17, baseY - h * 0.58);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawSkyStaff(camera, time) {
    const p0 = { x: -220, y: 250 };
    const p1 = { x: 640, y: -50 };
    const p2 = { x: 1520, y: 200 };
    const shift = (camera.x * 4) % 48;
    ctx.save();
    ctx.translate(-shift, 0);
    ctx.lineCap = 'round';
    for (let line = 0; line < 5; line += 1) {
      const off = line * 13;
      ctx.strokeStyle = `rgba(42,74,140,${0.22 - line * 0.015})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      for (let i = 0; i <= 36; i += 1) {
        const t = i / 36;
        const point = quadPoint(t, p0, p1, p2);
        if (i === 0) ctx.moveTo(point.x, point.y + off);
        else ctx.lineTo(point.x, point.y + off);
      }
      ctx.stroke();
    }

    // The spiral clef at the left of the staff.
    const clef = quadPoint(0.055, p0, p1, p2);
    ctx.save();
    ctx.translate(clef.x - 30, clef.y + 26);
    ctx.strokeStyle = 'rgba(48,78,148,0.5)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    for (let i = 0; i <= 80; i += 1) {
      const a = (i / 80) * Math.PI * 3.4;
      const r = 30 * (1 - i / 110);
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r * 1.35;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    for (let i = 0; i < STAFF_NOTES.length; i += 1) {
      const note = STAFF_NOTES[i];
      const point = quadPoint(note.t, p0, p1, p2);
      const bob = Math.sin(time * 0.9 + i * 1.7) * 4;
      drawNote(ctx, point.x, point.y + note.line * 13 + bob, note.size, SKY_COLORS[i % SKY_COLORS.length], {
        alpha: 0.82,
        flag: i % 3 !== 0,
      });
    }
    ctx.restore();
  }

  function drawSkyMotes(camera, time) {
    for (let i = 0; i < 10; i += 1) {
      const px = wrap(i * 173 - camera.x * 2 + Math.sin(time * 0.4 + i) * 26, -60, VIEW.width + 60);
      const py = 90 + ((i * 97) % 330) + Math.sin(time * 0.6 + i * 2) * 12;
      drawDoubleNote(ctx, px, py, 9 + (i % 4) * 2, 'rgba(60,94,160,0.16)', 1);
    }
  }

  function drawTile(kind, x, y, px, py, world) {
    let color = BLOCK_COLORS[kind];
    if (kind === BLOCK.SONG) color = bandColorAt(y);
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(px, py, TILE, TILE);

    // Bevel: lit top edge, shaded underside, so the terraces read as carved steps.
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(px, py, TILE, 3);
    ctx.fillStyle = 'rgba(28,26,74,0.2)';
    ctx.fillRect(px, py + TILE - 3, TILE, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.fillRect(px, py, 2, TILE);
    ctx.fillStyle = 'rgba(28,26,74,0.1)';
    ctx.fillRect(px + TILE - 2, py, 2, TILE);

    const depth = y - world.surface[x];
    if (depth > 10) {
      ctx.fillStyle = 'rgba(34,32,88,0.16)';
      ctx.fillRect(px, py, TILE, TILE);
    }
    if (depth > 26) {
      ctx.fillStyle = 'rgba(24,22,66,0.22)';
      ctx.fillRect(px, py, TILE, TILE);
    }

    if (kind === BLOCK.CRYSTAL) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = '#e9feff';
      ctx.beginPath();
      ctx.moveTo(px + 8, py + 1.5);
      ctx.lineTo(px + 14, py + 8);
      ctx.lineTo(px + 8, py + 14.5);
      ctx.lineTo(px + 2, py + 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillRect(px + 5, py + 5, 3, 3);
      ctx.restore();
    } else if (kind === BLOCK.MOSS) {
      ctx.fillStyle = 'rgba(190,255,205,0.7)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(px + 4 + i * 4.5, py + 5 + ((i * 5) % 7), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === BLOCK.BLOOM) {
      const petals = ['#ffe08a', '#ffb4c8', '#d3b8ff'];
      for (let i = 0; i < 2; i += 1) {
        ctx.fillStyle = petals[(x + y + i) % petals.length];
        ctx.beginPath();
        ctx.arc(px + 5 + i * 6, py + 5 + i * 4, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === BLOCK.EMBER) {
      ctx.fillStyle = 'rgba(255,236,180,0.85)';
      ctx.beginPath();
      ctx.arc(px + 8, py + 8, 3.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === BLOCK.CLOUD) {
      ctx.fillStyle = 'rgba(181,220,250,0.55)';
      ctx.beginPath();
      ctx.ellipse(px + 4, py + 12, 5, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px + 11, py + 9, 4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === BLOCK.SONG || kind === BLOCK.MELODY) {
      // Faint note marks on exposed top blocks: the mountain is sheet music.
      if (blockAt(world, x, y - 1) === BLOCK.AIR && (x * 7 + y * 11) % 5 === 0) {
        drawNote(ctx, px + 8, py + 9, 7, 'rgba(255,255,255,0.5)', { flag: false, alpha: 0.9 });
      }
    }
  }

  function drawWorldTiles(world, camera, s) {
    const x0 = Math.max(0, Math.floor(-s.x / TILE) - 1);
    const x1 = Math.min(world.width - 1, Math.ceil((VIEW.width - s.x) / TILE) + 1);
    const y0 = Math.max(0, Math.floor(-s.y / TILE) - 1);
    const y1 = Math.min(world.height - 1, Math.ceil((VIEW.height - s.y) / TILE) + 1);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const kind = world.grid[y * world.width + x];
        if (kind === BLOCK.AIR) continue;
        if (kind === BLOCK.MELODY) continue;
        drawTile(kind, x, y, Math.round(x * TILE + s.x), Math.round(y * TILE + s.y), world);
      }
    }
  }

  function drawDecor(world, s, time) {
    for (const item of world.decor) {
      const px = item.x * TILE + s.x;
      const py = item.y * TILE + s.y;
      if (px < -40 || px > VIEW.width + 40 || py < -60 || py > VIEW.height + 40) continue;
      const sway = Math.sin(time * 1.1 + item.phase) * 2;
      if (item.type === 'flower') {
        ctx.strokeStyle = '#3e9c6a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + sway, py - 8, px + sway * 1.5, py - 14 * item.scale);
        ctx.stroke();
        const color = FLOWER_COLORS[item.hue % FLOWER_COLORS.length];
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2 + time * 0.25;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(px + sway * 1.5 + Math.cos(a) * 3.4, py - 14 * item.scale + Math.sin(a) * 3.4, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(px + sway * 1.5, py - 14 * item.scale, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (item.type === 'grass') {
        const color = FLOWER_COLORS[item.hue % FLOWER_COLORS.length];
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.8;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.moveTo(px + i * 3, py);
          ctx.quadraticCurveTo(px + i * 4 + sway, py - 6, px + i * 5 + sway * 1.4, py - 10 * item.scale);
          ctx.stroke();
        }
      } else if (item.type === 'note') {
        drawNote(ctx, px, py + Math.sin(time * 0.8 + item.phase) * 4, 8 * item.scale, SKY_COLORS[item.hue % SKY_COLORS.length], {
          alpha: 0.5,
        });
      }
    }
  }

  function drawMelodyBlocks(world, run, s, time) {
    for (const melody of world.melody) {
      const px = melody.x * TILE + s.x;
      const py = melody.y * TILE + s.y;
      if (px < -80 || px > VIEW.width + 80 || py < -100 || py > VIEW.height + 100) continue;
      const color = SKY_COLORS[melody.index];
      if (melody.taken) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = color;
        ctx.setLineDash([3, 4]);
        roundRect(ctx, px + 2, py + 2, TILE - 4, TILE - 4, 4);
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
        continue;
      }
      const expected = run.melodyIndex === melody.index;
      const pulse = 0.5 + 0.5 * Math.sin(time * (expected ? 4.4 : 2.2) + melody.index);
      // A short beam of light marks every Sky Note from across the slope.
      const beam = ctx.createLinearGradient(0, py - 58, 0, py + 6);
      beam.addColorStop(0, `${color}00`);
      beam.addColorStop(1, `${color}99`);
      ctx.fillStyle = beam;
      ctx.fillRect(px + 3, py - 58, 10, 66);
      const halo = ctx.createRadialGradient(px + 8, py + 8, 2, px + 8, py + 8, expected ? 40 : 30);
      halo.addColorStop(0, `${color}cc`);
      halo.addColorStop(0.45, `${color}55`);
      halo.addColorStop(1, `${color}00`);
      ctx.fillStyle = halo;
      ctx.fillRect(px - 34, py - 34, 84, 84);

      ctx.save();
      roundRect(ctx, px + 0.5, py + 0.5, TILE - 1, TILE - 1, 4);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = expected ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.45)';
      ctx.lineWidth = expected ? 2.4 : 1.4;
      ctx.stroke();
      drawNote(ctx, px + 8, py + 10, 10, 'rgba(255,255,255,0.92)', { stem: false });
      ctx.restore();

      if (expected) {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.4 * pulse;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px + 8, py + 8, 15 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fffbe6';
        ctx.beginPath();
        ctx.moveTo(px + 8, py - 12 - pulse * 4);
        ctx.lineTo(px + 13, py - 5 - pulse * 4);
        ctx.lineTo(px + 3, py - 5 - pulse * 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(24,22,66,0.72)';
      ctx.beginPath();
      ctx.arc(px + 13, py + 3.5, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbe6';
      ctx.font = '700 8px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(melody.index + 1), px + 13, py + 4);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }
  }

  function drawGate(world, s, time, run) {
    const gate = world.gate;
    const px = gate.x * TILE + s.x;
    const py = gate.y * TILE + s.y;
    const w = gate.w * TILE;
    const h = gate.h * TILE;
    if (px < -200 || px > VIEW.width + 200) return;

    ctx.save();
    // Stone arch.
    ctx.fillStyle = gate.open ? '#7b6bc4' : '#5b5a8f';
    roundRect(ctx, px - 4, py - 6, w + 8, h + 6, 26);
    ctx.fill();
    ctx.fillStyle = gate.open ? '#2c2160' : '#2b2a55';
    roundRect(ctx, px + 5, py + 5, w - 10, h - 5, 20);
    ctx.fill();

    if (gate.open) {
      const swirl = ctx.createRadialGradient(px + w / 2, py + h * 0.55, 4, px + w / 2, py + h * 0.55, w * 0.9);
      swirl.addColorStop(0, '#fffbe0');
      swirl.addColorStop(0.35, '#ffd76e');
      swirl.addColorStop(0.7, 'rgba(120,220,255,0.65)');
      swirl.addColorStop(1, 'rgba(160,120,255,0)');
      ctx.fillStyle = swirl;
      roundRect(ctx, px + 4, py + 4, w - 8, h - 4, 20);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(px + w / 2, py + h * 0.55, 12 + i * 9 + Math.sin(time * 2 + i) * 2, 0.4, Math.PI * 1.6);
        ctx.stroke();
      }
      for (let i = 0; i < 5; i += 1) {
        const bx = px + w / 2 + Math.sin(time * 1.3 + i * 1.4) * 18;
        const by = py + h - ((time * 22 + i * 18) % (h + 20));
        drawNote(ctx, bx, by, 8 + (i % 3) * 2, SKY_COLORS[i * 2], { alpha: 0.85 });
      }
    } else {
      // Eight dim sockets around a locked chord symbol.
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const cx = px + w / 2 + Math.cos(a) * (w * 0.3);
        const cy = py + h * 0.52 + Math.sin(a) * (h * 0.28);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 3;
      roundRect(ctx, px + w / 2 - 12, py + h * 0.48, 24, 20, 5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(px + w / 2, py + h * 0.48, 7, Math.PI, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWisps(wisps, s, time) {
    for (const wisp of wisps) {
      const px = wisp.x * TILE + s.x;
      const py = wisp.y * TILE + s.y;
      const bob = Math.sin(wisp.phase) * 3;
      const r = 15 * wisp.size;
      const glow = ctx.createRadialGradient(px, py + bob, 2, px, py + bob, r * 3.2);
      glow.addColorStop(0, 'rgba(255,110,220,0.9)');
      glow.addColorStop(0.4, 'rgba(186,86,255,0.42)');
      glow.addColorStop(1, 'rgba(176,92,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - r * 3.4, py + bob - r * 3.4, r * 6.8, r * 6.8);

      // A tattered tail of sour notes.
      for (let i = 1; i <= 3; i += 1) {
        ctx.fillStyle = `rgba(150,70,220,${0.3 - i * 0.06})`;
        ctx.beginPath();
        ctx.arc(px - Math.sin(time * 2 + i) * 4, py + bob + i * r * 0.55, r * (0.34 - i * 0.06), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(px, py + bob);
      ctx.rotate(Math.sin(time * 1.4 + wisp.phase) * 0.12);
      ctx.strokeStyle = 'rgba(255,130,225,0.55)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, time * 1.6, time * 1.6 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#431a68';
      ctx.strokeStyle = 'rgba(255,120,220,0.7)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i <= 16; i += 1) {
        const a = (i / 16) * Math.PI * 2;
        const spike = i % 2 === 0 ? r * 0.72 : r * 1.12;
        const x = Math.cos(a) * spike;
        const y = Math.sin(a) * spike;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const core = ctx.createRadialGradient(-r * 0.2, -r * 0.25, 1, 0, 0, r * 0.85);
      core.addColorStop(0, '#ffd0f2');
      core.addColorStop(0.45, '#ff6ecb');
      core.addColorStop(1, '#9a3fe0');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-r * 0.24, -r * 0.12, r * 0.17, r * 0.24, -0.2, 0, Math.PI * 2);
      ctx.ellipse(r * 0.24, -r * 0.12, r * 0.17, r * 0.24, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#26102f';
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 0.08, r * 0.09, 0, Math.PI * 2);
      ctx.arc(r * 0.2, -r * 0.08, r * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,14,54,0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, r * 0.2, r * 0.22, 0.2, Math.PI - 0.2, true);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawPlayer(player, s, time) {
    const px = player.x * TILE + s.x;
    const py = player.y * TILE + s.y;
    const w = player.w * TILE;
    const h = player.h * TILE;
    const flicker = player.invuln > 0 ? 0.55 + 0.45 * Math.sin(time * 28) : 1;
    const walk = Math.sin(player.walk * 8) * 2.2;
    const bob = player.onGround ? Math.abs(Math.sin(player.walk * 8)) * 1.4 : 0;

    ctx.save();
    ctx.globalAlpha = flicker;

    // Shadow.
    ctx.fillStyle = 'rgba(30,30,70,0.22)';
    ctx.beginPath();
    ctx.ellipse(px + w / 2, py + h - 1, w * 0.62, 3.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(px + w / 2, py + bob);
    ctx.scale(player.face, 1);

    // Legs.
    ctx.fillStyle = '#294d63';
    roundRect(ctx, -w * 0.34 + walk, h - 10, 5, 10, 2.5);
    ctx.fill();
    roundRect(ctx, w * 0.06 - walk, h - 10, 5, 10, 2.5);
    ctx.fill();

    // Cloak.
    const cloak = ctx.createLinearGradient(0, h * 0.2, 0, h);
    cloak.addColorStop(0, '#56d9bd');
    cloak.addColorStop(1, '#2b8a91');
    ctx.fillStyle = cloak;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, h * 0.35);
    ctx.quadraticCurveTo(-w * 0.62, h * 0.85, -w * 0.42, h - 4);
    ctx.quadraticCurveTo(0, h + 2, w * 0.42, h - 4);
    ctx.quadraticCurveTo(w * 0.62, h * 0.85, w * 0.5, h * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Scarf tails.
    ctx.fillStyle = '#ff8b6b';
    ctx.beginPath();
    ctx.moveTo(-w * 0.18, h * 0.28);
    ctx.quadraticCurveTo(-w * 1.15, h * 0.3 + Math.sin(time * 6) * 2, -w * 0.95, h * 0.46);
    ctx.quadraticCurveTo(-w * 0.5, h * 0.38, -w * 0.12, h * 0.4);
    ctx.closePath();
    ctx.fill();

    // Head and hood.
    ctx.fillStyle = '#ffd9b4';
    ctx.beginPath();
    ctx.arc(0, h * 0.22, 7.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b8a91';
    ctx.beginPath();
    ctx.arc(0, h * 0.22, 8.3, Math.PI * 1.02, Math.PI * 2.05);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#20313f';
    ctx.beginPath();
    ctx.arc(2.4, h * 0.215, 1.1, 0, Math.PI * 2);
    ctx.fill();

    // Striker arm and crystal mallet.
    ctx.strokeStyle = '#f4c9a3';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.32, h * 0.46);
    ctx.lineTo(w * 0.62, h * 0.3);
    ctx.stroke();
    ctx.strokeStyle = '#8b5a3c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h * 0.3);
    ctx.lineTo(w * 0.92, h * 0.08);
    ctx.stroke();
    ctx.fillStyle = '#8ff4ff';
    ctx.beginPath();
    ctx.moveTo(w * 0.92, h * 0.08);
    ctx.lineTo(w * 1.04, h * 0.16);
    ctx.lineTo(w * 0.9, h * 0.22);
    ctx.lineTo(w * 0.8, h * 0.13);
    ctx.closePath();
    ctx.fill();

    // Lantern.
    const lanternGlow = ctx.createRadialGradient(-w * 0.55, h * 0.62, 1, -w * 0.55, h * 0.62, 24);
    lanternGlow.addColorStop(0, 'rgba(255,236,150,0.75)');
    lanternGlow.addColorStop(1, 'rgba(255,236,150,0)');
    ctx.fillStyle = lanternGlow;
    ctx.fillRect(-w * 0.55 - 26, h * 0.62 - 26, 52, 52);
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(-w * 0.55, h * 0.62, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEffects(effects, s) {
    for (const ring of effects.rings) {
      const k = 1 - ring.life / ring.max;
      ctx.save();
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 2.5 * (1 - k) + 0.6;
      ctx.beginPath();
      ctx.arc(ring.x * TILE + s.x, ring.y * TILE + s.y, ring.radius * TILE * (0.4 + k * 1.6), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const p of effects.particles) {
      const k = p.life / p.max;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      ctx.fillStyle = p.color;
      const size = Math.max(1.4, p.size * TILE * (0.6 + k * 0.7));
      ctx.translate(p.x * TILE + s.x, p.y * TILE + s.y);
      ctx.rotate(p.spin + (1 - k) * 4);
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.restore();
    }
    for (const g of effects.glyphs) {
      const k = g.life / g.max;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, k * 1.5));
      drawNote(ctx, g.x * TILE + s.x, g.y * TILE + s.y, g.size * TILE * 0.55, g.color, { alpha: 1 });
      ctx.restore();
    }
    for (const t of effects.trail) {
      const k = t.life / t.max;
      ctx.globalAlpha = Math.max(0, k * 0.7);
      ctx.fillStyle = t.color;
      ctx.beginPath();
      ctx.arc(t.x * TILE + s.x, t.y * TILE + s.y, t.size * TILE * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  function drawCrosshair(game, mouse, s) {
    const state = game.state;
    if (state.run.mode !== 'play') return;
    const tile = {
      x: Math.floor((mouse.x - s.x) / TILE),
      y: Math.floor((mouse.y - s.y) / TILE),
    };
    const px = tile.x * TILE + s.x;
    const py = tile.y * TILE + s.y;
    const cx = state.player.x + state.player.w / 2;
    const cy = state.player.y + state.player.h / 2;
    const near = Math.hypot(tile.x + 0.5 - cx, tile.y + 0.5 - cy) <= 5.5;
    ctx.save();
    ctx.strokeStyle = near ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    roundRect(ctx, px + 1, py + 1, TILE - 2, TILE - 2, 3);
    ctx.stroke();
    if (near) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(mouse.x, mouse.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function draw(game, mouse, best) {
    const state = game.state;
    const { world, camera, run, effects } = state;
    const time = effects.time;
    const shakeX = effects.shake > 0 ? Math.sin(time * 91) * effects.shake : 0;
    const shakeY = effects.shake > 0 ? Math.cos(time * 77) * effects.shake : 0;
    const s = {
      x: VIEW.width / 2 - camera.x * TILE + shakeX,
      y: VIEW.height / 2 - camera.y * TILE + shakeY,
    };

    ctx.save();
    drawSky(time);
    drawClouds(world, camera, time);
    drawDistantSpires(world, camera);
    drawSkyStaff(camera, time);
    drawSkyMotes(camera, time);

    drawWorldTiles(world, camera, s);
    drawDecor(world, s, time);
    drawGate(world, s, time, run);
    drawMelodyBlocks(world, run, s, time);
    drawEffects(effects, s);
    drawWisps(state.wisps, s, time);
    drawPlayer(state.player, s, time);
    drawCrosshair(game, mouse, s);

    ctx.restore();

    drawHud(ctx, game, best, mouse);

    if (effects.flash > 0) {
      ctx.fillStyle = `rgba(255,255,240,${effects.flash * 0.5})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  return { draw };
}
