// Short-lived visual feedback: shards when a block breaks, rising note glyphs, expanding rings and
// screen shake. Kept separate from the renderer so the game logic can stay about rules.

import { clamp } from './random.js';

export function createEffects() {
  return { particles: [], glyphs: [], rings: [], trail: [], shake: 0, flash: 0, time: 0 };
}

export function stepEffects(effects, dt) {
  effects.time += dt;
  effects.shake = Math.max(0, effects.shake - dt * 22);
  effects.flash = Math.max(0, effects.flash - dt * 2.6);
  for (const list of [effects.particles, effects.glyphs, effects.rings, effects.trail]) {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const p = list[i];
      p.life -= dt;
      if (p.life <= 0) {
        list.splice(i, 1);
        continue;
      }
      if (p.vx !== undefined) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (list === effects.particles) {
          p.vy += 16 * dt;
          p.vx *= 1 - dt * 1.4;
        }
      } else if (list === effects.glyphs) {
        p.y -= 1.1 * dt;
      }
    }
  }
}

export function burst(effects, x, y, color, count = 10, power = 1) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (0.8 + Math.random() * 3.4) * power;
    effects.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.4,
      life: 0.3 + Math.random() * 0.5,
      max: 0.8,
      size: 0.09 + Math.random() * 0.16,
      color,
      spin: Math.random() * 6,
    });
  }
  effects.rings.push({ x, y, life: 0.4, max: 0.4, color, radius: 0.5 + 0.3 * power });
}

export function noteGlyph(effects, x, y, color, size = 0.7, life = 1.1) {
  effects.glyphs.push({ x, y, color, size, life, max: life, drift: (Math.random() - 0.5) * 0.8 });
}

export function shake(effects, amount) {
  effects.shake = Math.min(10, effects.shake + amount);
}

export function flash(effects, amount = 0.5) {
  effects.flash = clamp(effects.flash + amount, 0, 1);
}
