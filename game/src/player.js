// The listener: a small, quick platformer body with coyote time, a jump buffer and tile collision.
// It never touches the world grid directly beyond asking whether a tile is solid.

import { TILE } from './config.js';
import { rectHitsSolid, isSolid } from './world.js';

export const BODY = { w: 0.66, h: 1.6 };
const GRAVITY = 58;
const RUN = 6.6;
const JUMP = 18.2;
const MAX_FALL = 26;

export function createPlayer(spawn) {
  return {
    x: spawn.x,
    y: spawn.y,
    vx: 0,
    vy: 0,
    w: BODY.w,
    h: BODY.h,
    face: 1,
    onGround: false,
    coyote: 0,
    jumpBuffer: 0,
    walk: 0,
    invuln: 0,
    hurtFlash: 0,
  };
}

export function resetPlayer(player, spawn) {
  player.x = spawn.x;
  player.y = spawn.y;
  player.vx = 0;
  player.vy = 0;
  player.onGround = false;
  player.coyote = 0;
  player.jumpBuffer = 0;
  player.walk = 0;
  player.invuln = 0;
  player.hurtFlash = 0;
}

export function playerCenter(player) {
  return { x: player.x + player.w / 2, y: player.y + player.h / 2 };
}

/** Step one frame of movement and collision. `jumpPressed` is this frame's fresh jump input. */
export function stepPlayer(player, world, dt, move, jumpPressed) {
  const accel = player.onGround ? 52 : 30;
  const target = move * RUN;
  const diff = target - player.vx;
  const max = accel * dt;
  player.vx += Math.max(-max, Math.min(max, diff));
  if (move !== 0) player.face = move > 0 ? 1 : -1;

  player.jumpBuffer = jumpPressed ? 0.12 : Math.max(0, player.jumpBuffer - dt);
  player.coyote = player.onGround ? 0.1 : Math.max(0, player.coyote - dt);
  if (player.jumpBuffer > 0 && player.coyote > 0) {
    player.vy = -JUMP;
    player.jumpBuffer = 0;
    player.coyote = 0;
    player.onGround = false;
  }

  // Gravity, with a little extra pull when falling so jumps feel responsive.
  player.vy = Math.min(MAX_FALL, player.vy + GRAVITY * dt);

  // Horizontal move, then resolve against the tiles it entered.
  player.x += player.vx * dt;
  if (rectHitsSolid(world, player.x, player.y, player.w, player.h)) {
    if (player.vx > 0) player.x = Math.floor(player.x + player.w) - player.w - 0.0001;
    else if (player.vx < 0) player.x = Math.floor(player.x) + 1.0001;
    player.vx = 0;
  }

  // Vertical move.
  const wasGround = player.onGround;
  player.onGround = false;
  player.y += player.vy * dt;
  if (rectHitsSolid(world, player.x, player.y, player.w, player.h)) {
    if (player.vy > 0) {
      player.y = Math.floor(player.y + player.h) - player.h - 0.0001;
      player.onGround = true;
    } else {
      player.y = Math.floor(player.y) + 1.0001;
    }
    player.vy = 0;
  }
  if (player.onGround) player.walk += Math.abs(player.vx) * dt * 2.6;
  else if (!wasGround) player.walk += dt * 1.2;

  player.invuln = Math.max(0, player.invuln - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
}

/** Is this tile position inside the player's reach (measured from its centre)? */
export function inReach(player, tx, ty, reach) {
  const cx = player.x + player.w / 2;
  const cy = player.y + player.h / 2;
  const dx = tx + 0.5 - cx;
  const dy = ty + 0.5 - cy;
  return Math.hypot(dx, dy) <= reach;
}

/** The tile under a world-pixel point, or null when the point is outside the world. */
export function tileAtPixel(world, px, py) {
  const tx = Math.floor(px / TILE);
  const ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= world.width || ty >= world.height) return null;
  return { x: tx, y: ty };
}

export function bodyOverlapsTile(player, tx, ty) {
  return (
    player.x < tx + 1 &&
    player.x + player.w > tx &&
    player.y < ty + 1 &&
    player.y + player.h > ty
  );
}

export { isSolid };
