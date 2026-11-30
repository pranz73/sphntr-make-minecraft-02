// Discord wisps: the sour notes made flesh. A wrong Sky Note coughs one up, and it floats straight
// through stone toward the listener, wobbling as it goes. Touching one costs a heart.

import { createRandom } from './random.js';
import { playerCenter } from './player.js';

const SPEED = 2.15;
const RADIUS = 0.62;

export function spawnWisp(wisps, x, y, seed) {
  const rng = createRandom((seed * 2654435761) >>> 0);
  wisps.push({
    x,
    y,
    vx: 0,
    vy: 0,
    phase: rng.range(0, Math.PI * 2),
    wobble: rng.range(0.6, 1.4),
    age: 0,
    size: rng.range(0.8, 1.1),
  });
}

/** Move every wisp toward the player; return how many reached them this frame. */
export function stepWisps(wisps, player, dt, effects) {
  const target = playerCenter(player);
  let touched = 0;
  for (let i = wisps.length - 1; i >= 0; i -= 1) {
    const wisp = wisps[i];
    wisp.age += dt;
    wisp.phase += dt * 3.3;
    const dx = target.x - wisp.x;
    const dy = target.y - wisp.y;
    const dist = Math.hypot(dx, dy) || 1;
    const speed = SPEED + Math.min(1.1, wisp.age * 0.04);
    // Home in, but with a sideways sway so they drift like a sour chord.
    const sway = Math.sin(wisp.phase) * 1.1;
    wisp.vx += ((dx / dist) * speed - wisp.vy * 0.12 * sway - wisp.vx) * Math.min(1, dt * 3);
    wisp.vy += ((dy / dist) * speed + wisp.vx * 0.08 * sway - wisp.vy) * Math.min(1, dt * 3);
    wisp.x += wisp.vx * dt;
    wisp.y += wisp.vy * dt;

    if (effects && Math.random() < dt * 12) {
      effects.trail.push({
        x: wisp.x + (Math.random() - 0.5) * 0.6,
        y: wisp.y + (Math.random() - 0.5) * 0.6,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        life: 0.5,
        max: 0.5,
        size: 0.16 + Math.random() * 0.14,
        color: Math.random() < 0.5 ? '#b06cff' : '#ff5fb0',
      });
    }

    if (player.invuln <= 0 && Math.hypot(dx, dy) < RADIUS + 0.25) {
      touched += 1;
      wisps.splice(i, 1);
    }
  }
  return touched;
}
