// World generation: a single spire whose bands of songstone are the instrument. The melody blocks
// sit on the terraces climbing to the summit, glowmoss and flowers speckle the surface, echocrystals
// wait in the caves and two cloudstone shelves float beside the slope.

import { BLOCK, SOLID, BAND_COLORS, WORLD } from './config.js';
import { createRandom, clamp } from './random.js';

const BAND_PALETTE = BAND_COLORS;

export function solidKind(kind) {
  return SOLID.has(kind);
}

export function isSolid(world, x, y) {
  return solidKind(blockAt(world, x, y));
}

export function blockAt(world, x, y) {
  if (x < 0 || y < 0 || x >= world.width || y >= world.height) return BLOCK.AIR;
  return world.grid[y * world.width + x];
}

export function setBlock(world, x, y, kind) {
  if (x < 0 || y < 0 || x >= world.width || y >= world.height) return;
  world.grid[y * world.width + x] = kind;
}

/** The height of the topmost solid tile of the mountain at column x (lower y is higher up). */
function profile(x, cx) {
  const peak = 38 * Math.exp(-Math.pow((x - cx) / 30, 2));
  const shoulderL = 13 * Math.exp(-Math.pow((x - (cx - 62)) / 24, 2));
  const shoulderR = 10 * Math.exp(-Math.pow((x - (cx + 52)) / 18, 2));
  const ripple = 1.8 * Math.sin(x * 0.13) + 1.3 * Math.sin(x * 0.061 + 1.7);
  return 76 - peak - shoulderL - shoulderR - ripple;
}

function bandColorForRow(y) {
  const band = ((Math.floor(y / 2) % BAND_PALETTE.length) + BAND_PALETTE.length) % BAND_PALETTE.length;
  return BAND_PALETTE[band];
}

/** A pentatonic index for an ordinary tile: higher up the mountain rings higher. */
export function noteIndexAt(x, y, kind) {
  const height = WORLD.base - y;
  const offset = kind === BLOCK.CRYSTAL ? 3 : kind === BLOCK.CLOUD ? 2 : 0;
  return clamp(Math.round(height / 7) + offset + (x % 3 === 0 ? 1 : 0), 0, 9);
}

function carveCave(world, rng, x, y, rx, ry) {
  for (let dy = -ry; dy <= ry; dy += 1) {
    for (let dx = -rx; dx <= rx; dx += 1) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 2 || ny < 2 || nx >= world.width - 2 || ny >= world.height - 2) continue;
      const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry);
      if (d <= 1) setBlock(world, nx, ny, BLOCK.AIR);
    }
  }
}

function growCrystalVein(world, rng, x, y, length) {
  for (let i = 0; i < length; i += 1) {
    const ny = y + i;
    if (ny >= world.height - 1) break;
    const kind = blockAt(world, x, ny);
    if (kind === BLOCK.SONG || kind === BLOCK.DEEP) {
      setBlock(world, x, ny, BLOCK.CRYSTAL);
    }
    if (rng.chance(0.35)) continue;
    x += rng.chance(0.5) ? 1 : -1;
  }
}

function buildCloudShelf(world, x, y, half) {
  for (let dx = -half; dx <= half; dx += 1) {
    // The edges are thinner so each shelf looks like a little drifting cloud.
    const thickness = Math.abs(dx) === half ? 1 : 2;
    for (let dy = 0; dy < thickness; dy += 1) {
      setBlock(world, x + dx, y + dy, BLOCK.CLOUD);
    }
  }
  // A little bloom tuft on each shelf so the floating islands read as places to visit.
  setBlock(world, x, y, BLOCK.BLOOM);
  setBlock(world, x - 1, y, BLOCK.MOSS);
}

export function createWorld(seed) {
  const rng = createRandom(seed >>> 0);
  const width = WORLD.width;
  const height = WORLD.height;
  const grid = new Uint8Array(width * height);
  const surface = new Int16Array(width);
  const cx = Math.floor(width * 0.58);
  const world = { seed, width, height, cx, grid, surface, melody: [], gate: null, spawn: null, decor: [], clouds: [], spires: [] };

  // The mountain: fill each column from its profile down, quantised into two-tile terraces.
  for (let x = 0; x < width; x += 1) {
    let top = Math.round(profile(x, cx) / 2) * 2;
    top = clamp(top, 20, height - 12);
    surface[x] = top;
    for (let y = top; y < height; y += 1) {
      let kind = BLOCK.SONG;
      const depth = y - top;
      if (depth > 30) kind = BLOCK.DEEP;
      if (depth > 8 && depth < 34 && rng.chance(0.035)) kind = BLOCK.CRYSTAL;
      if (depth === 0 && rng.chance(0.16)) kind = BLOCK.MOSS;
      grid[y * width + x] = kind;
    }
  }

  // Cave pockets and crystal veins, kept well under the melody terrace.
  const caves = 16;
  for (let i = 0; i < caves; i += 1) {
    const x = rng.int(8, width - 8);
    const depth = rng.int(7, 38);
    const y = surface[x] + depth;
    if (y > height - 4) continue;
    carveCave(world, rng, x, y, rng.int(2, 4), rng.int(1, 3));
  }
  for (let i = 0; i < 30; i += 1) {
    const x = rng.int(6, width - 6);
    const y = surface[x] + rng.int(6, 40);
    growCrystalVein(world, rng, x, y, rng.int(2, 6));
  }

  // Two cloudstone shelves to hop onto.
  buildCloudShelf(world, cx - 62, 52, 3);
  buildCloudShelf(world, cx + 48, 44, 2);
  buildCloudShelf(world, cx - 20, 34, 2);

  // The eight Sky Notes climb the front of the spire on their terraces.
  const offsets = [-42, -35, -29, -23, -17, -11, -5, 0];
  for (let i = 0; i < offsets.length; i += 1) {
    const x = cx + offsets[i];
    const y = surface[x];
    setBlock(world, x, y, BLOCK.MELODY);
    world.melody.push({ index: i, x, y, color: i });
  }

  // The hushgate at the summit: an arch the Spire opens once the melody is complete.
  const gate = { x: cx - 1, y: surface[cx] - 4, w: 3, h: 4, open: false };
  world.gate = gate;

  world.spawn = { x: 18, y: surface[18] - 3 };

  // Surface decorations: flowers, grass and drifting notes above the terraces.
  for (let x = 2; x < width - 2; x += 1) {
    const top = surface[x];
    if (blockAt(world, x, top) === BLOCK.AIR || blockAt(world, x, top) === BLOCK.MELODY) continue;
    if (rng.chance(0.2)) {
      world.decor.push({ type: 'flower', x: x + 0.5, y: top, hue: rng.int(0, 5), scale: rng.range(0.8, 1.25), phase: rng.range(0, 6.28) });
    } else if (rng.chance(0.25)) {
      world.decor.push({ type: 'grass', x: x + 0.5, y: top, hue: rng.int(0, 5), scale: rng.range(0.7, 1.1), phase: rng.range(0, 6.28) });
    }
    if (rng.chance(0.05)) {
      world.decor.push({ type: 'note', x: x + 0.5, y: top - rng.range(1.5, 4), hue: rng.int(0, 7), scale: rng.range(0.8, 1.3), phase: rng.range(0, 6.28) });
    }
  }

  // Far clouds and background spires (parallax only; not part of the grid).
  for (let i = 0; i < 12; i += 1) {
    world.clouds.push({
      x: rng.range(0, width),
      y: rng.range(12, 46),
      scale: rng.range(0.7, 1.7),
      speed: rng.range(0.1, 0.35),
      phase: rng.range(0, 6.28),
    });
  }
  for (let i = 0; i < 14; i += 1) {
    world.spires.push({
      x: rng.range(-20, width + 20),
      y: rng.range(52, 80),
      w: rng.range(14, 40),
      h: rng.range(16, 48),
      layer: i % 2,
    });
  }

  // Sort decorations so they draw in a stable order.
  world.decor.sort((a, b) => a.x - b.x || a.y - b.y);
  return world;
}

export function bandColorAt(y) {
  return bandColorForRow(y);
}

/** True when a pixel-space rectangle overlaps any solid tile. */
export function rectHitsSolid(world, x, y, w, h) {
  const x0 = Math.floor(x);
  const x1 = Math.floor(x + w - 0.001);
  const y0 = Math.floor(y);
  const y1 = Math.floor(y + h - 0.001);
  for (let gy = y0; gy <= y1; gy += 1) {
    for (let gx = x0; gx <= x1; gx += 1) {
      if (isSolid(world, gx, gy)) return true;
    }
  }
  return false;
}

export function melodyAt(world, x, y) {
  return world.melody.find((entry) => entry.x === x && entry.y === y) ?? null;
}
