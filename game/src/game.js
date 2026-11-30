// The rules of Songspire: mine blocks to ring their notes, play the eight Sky Notes in order to open
// the summit gate, place blocks to compose, and keep three hearts clear of the discord wisps.
// All world state lives here so the renderer and the screenshot scenes only read it.

import {
  BLOCK,
  BLOCK_COLORS,
  MAX_HEARTS,
  PALETTE,
  REACH,
  SKY_COLORS,
  SKY_NAMES,
  TILE,
  VIEW,
  WORLD,
} from './config.js';
import { createWorld, blockAt, setBlock, isSolid, melodyAt, noteIndexAt, bandColorAt } from './world.js';
import { createPlayer, resetPlayer, stepPlayer, inReach, bodyOverlapsTile } from './player.js';
import { createEffects, stepEffects, burst, noteGlyph, shake, flash } from './effects.js';
import { spawnWisp, stepWisps } from './wisps.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const HALF_VIEW = { x: VIEW.width / TILE / 2, y: VIEW.height / TILE / 2 };

function clampCamera(x, y) {
  return {
    x: Math.min(WORLD.width - HALF_VIEW.x, Math.max(HALF_VIEW.x, x)),
    y: Math.min(WORLD.height - HALF_VIEW.y, Math.max(HALF_VIEW.y, y)),
  };
}

function scenicCamera(world) {
  return clampCamera(world.cx - 4, 52);
}

export function createGame(seed, audio) {
  const world = createWorld(seed);
  const run = {
    mode: MODE_TITLE,
    time: 0,
    hearts: MAX_HEARTS,
    melodyIndex: 0,
    slot: 0,
    score: 0,
    composed: 0,
    wrongNotes: 0,
    message: '',
    messageTimer: 0,
    messageGood: true,
    inventory: {},
  };
  for (const entry of PALETTE) run.inventory[entry.kind] = 8;

  const state = {
    seed,
    world,
    player: createPlayer(world.spawn),
    effects: createEffects(),
    wisps: [],
    camera: scenicCamera(world),
    cameraLocked: false,
    run,
  };

  function setMessage(text, good = true, duration = 2.8) {
    state.run.message = text;
    state.run.messageGood = good;
    state.run.messageTimer = duration;
  }

  function reset(mode = MODE_TITLE) {
    state.world = createWorld(seed);
    state.player = createPlayer(state.world.spawn);
    state.effects = createEffects();
    state.wisps = [];
    state.camera = scenicCamera(state.world);
    state.cameraLocked = false;
    const run = state.run;
    run.mode = mode;
    run.time = 0;
    run.hearts = MAX_HEARTS;
    run.melodyIndex = 0;
    run.slot = 0;
    run.score = 0;
    run.composed = 0;
    run.wrongNotes = 0;
    run.message = '';
    run.messageTimer = 0;
    run.inventory = {};
    for (const entry of PALETTE) run.inventory[entry.kind] = 8;
  }

  function beginPlay() {
    reset(MODE_PLAY);
    state.camera = clampCamera(state.player.x + state.player.w / 2, state.player.y + state.player.h / 2);
    setMessage('Mine the glowing Sky Notes, low to high', true, 4);
  }

  function selectSlot(index) {
    if (index >= 0 && index < PALETTE.length) state.run.slot = index;
  }

  function cycleSlot(dir) {
    const run = state.run;
    run.slot = (run.slot + dir + PALETTE.length) % PALETTE.length;
  }

  function adjacentSolid(x, y) {
    return (
      isSolid(state.world, x - 1, y) ||
      isSolid(state.world, x + 1, y) ||
      isSolid(state.world, x, y - 1) ||
      isSolid(state.world, x, y + 1)
    );
  }

  function gateOverlap() {
    const gate = state.world.gate;
    const p = state.player;
    return (
      p.x < gate.x + gate.w &&
      p.x + p.w > gate.x &&
      p.y < gate.y + gate.h &&
      p.y + p.h > gate.y
    );
  }

  function pushNoteFeedback(x, y, color, size = 0.8) {
    burst(state.effects, x + 0.5, y + 0.5, color, 9, 1);
    noteGlyph(state.effects, x + 0.5, y + 0.45, color, size, 1.2);
  }

  function takeMelodyNote(melody) {
    const run = state.run;
    setBlock(state.world, melody.x, melody.y, BLOCK.AIR);
    melody.taken = true;
    run.melodyIndex += 1;
    run.score += 100;
    audio.skyNote(melody.index);
    pushNoteFeedback(melody.x, melody.y, SKY_COLORS[melody.index], 1.15);
    burst(state.effects, melody.x + 0.5, melody.y + 0.5, SKY_COLORS[melody.index], 22, 1.7);
    state.effects.rings.push({ x: melody.x + 0.5, y: melody.y + 0.5, life: 0.7, max: 0.7, color: SKY_COLORS[melody.index], radius: 2.1 });
    shake(state.effects, 2.4);
    flash(state.effects, 0.14);
    setMessage(`Sky Note ${melody.index + 1} of 8 — ${SKY_NAMES[melody.index]}`, true, 2.6);
    if (run.melodyIndex >= 8) {
      state.world.gate.open = true;
      audio.wake();
      shake(state.effects, 6);
      flash(state.effects, 0.6);
      setMessage('The Spire wakes! Climb through the summit gate', true, 6);
    }
  }

  function wrongMelodyNote(melody) {
    const run = state.run;
    run.wrongNotes += 1;
    audio.discord();
    shake(state.effects, 5);
    flash(state.effects, 0.34);
    spawnWisp(state.wisps, melody.x + 0.5, melody.y + 0.2, run.wrongNotes * 17 + 7);
    burst(state.effects, melody.x + 0.5, melody.y + 0.5, '#ff5fb0', 16, 1.4);
    noteGlyph(state.effects, melody.x + 0.5, melody.y + 0.3, '#ff5fb0', 0.9, 1.4);
    const expected = run.melodyIndex + 1;
    setMessage(`Discord! Play note ${expected} first — a wisp is coming`, false, 3.2);
  }

  function digAt(tx, ty) {
    const run = state.run;
    if (run.mode !== MODE_PLAY) return false;
    if (!inReach(state.player, tx, ty, REACH)) {
      setMessage('Too far away — step closer', false, 1.4);
      return false;
    }
    const kind = blockAt(state.world, tx, ty);
    if (!isSolid(state.world, tx, ty)) return false;

    const melody = melodyAt(state.world, tx, ty);
    if (melody) {
      if (melody.index === run.melodyIndex) takeMelodyNote(melody);
      else wrongMelodyNote(melody);
      return true;
    }

    const color = kind === BLOCK.SONG ? bandColorAt(ty) : BLOCK_COLORS[kind] ?? '#c8c4ff';
    const index = noteIndexAt(tx, ty, kind);
    setBlock(state.world, tx, ty, BLOCK.AIR);
    audio.blockNote(index, kind === BLOCK.DEEP || kind === BLOCK.HUSH);
    pushNoteFeedback(tx, ty, color, 0.75);
    burst(state.effects, tx + 0.5, ty + 0.5, color, 8, 0.9);
    shake(state.effects, 0.9);
    const entry = PALETTE.find((item) => item.kind === kind);
    if (entry) {
      run.inventory[entry.kind] = (run.inventory[entry.kind] ?? 0) + 1;
      setMessage(`+1 ${entry.name} — place it with right click`, true, 1.2);
    }
    run.score += 5;
    return true;
  }

  function placeAt(tx, ty) {
    const run = state.run;
    if (run.mode !== MODE_PLAY) return false;
    const entry = PALETTE[run.slot];
    if (!entry) return false;
    if (!inReach(state.player, tx, ty, REACH)) {
      setMessage('Too far away — step closer', false, 1.4);
      return false;
    }
    if (blockAt(state.world, tx, ty) !== BLOCK.AIR) return false;
    if (bodyOverlapsTile(state.player, tx, ty)) return false;
    const gate = state.world.gate;
    if (tx >= gate.x && tx < gate.x + gate.w && ty >= gate.y - 1 && ty < gate.y + gate.h) return false;
    if (!adjacentSolid(tx, ty)) {
      setMessage('A block needs a neighbour to hold it', false, 1.6);
      return false;
    }
    if ((run.inventory[entry.kind] ?? 0) <= 0) {
      setMessage(`Out of ${entry.name} — mine more blocks`, false, 1.8);
      return false;
    }
    setBlock(state.world, tx, ty, entry.kind);
    run.inventory[entry.kind] -= 1;
    run.composed += 1;
    run.score += 12;
    audio.placeNote(noteIndexAt(tx, ty, entry.kind) + 2);
    burst(state.effects, tx + 0.5, ty + 0.5, entry.color, 7, 0.75);
    noteGlyph(state.effects, tx + 0.5, ty + 0.4, entry.light, 0.62, 0.9);
    return true;
  }

  function hurtPlayer(reason, sourceX, sourceY) {
    const run = state.run;
    if (run.mode !== MODE_PLAY) return;
    if (state.player.invuln > 0) return;
    run.hearts -= 1;
    state.player.invuln = 1.7;
    state.player.hurtFlash = 0.5;
    audio.hurt();
    shake(state.effects, 6);
    flash(state.effects, 0.35);
    if (sourceX !== undefined) {
      burst(state.effects, sourceX, sourceY, '#ff5fb0', 20, 1.5);
      const angle = Math.atan2(state.player.y + 0.8 - sourceY, state.player.x + 0.3 - sourceX);
      state.player.vx = Math.cos(angle) * 5.5;
      state.player.vy = Math.min(state.player.vy, -8);
    }
    if (run.hearts <= 0) {
      lose();
    } else {
      setMessage(`${reason} — ${run.hearts} heart${run.hearts === 1 ? '' : 's'} left`, false, 2.4);
    }
  }

  function fall() {
    const run = state.run;
    run.hearts -= 1;
    audio.hurt();
    shake(state.effects, 7);
    flash(state.effects, 0.3);
    if (run.hearts <= 0) {
      lose();
      return;
    }
    resetPlayer(state.player, state.world.spawn);
    state.player.invuln = 2;
    state.camera = clampCamera(state.world.spawn.x, state.world.spawn.y);
    state.cameraLocked = false;
    setMessage(`You fell off the Spire — ${run.hearts} heart${run.hearts === 1 ? '' : 's'} left`, false, 3);
  }

  function win() {
    const run = state.run;
    if (run.mode === MODE_WON) return;
    run.mode = MODE_WON;
    audio.fanfare();
    flash(state.effects, 0.8);
    shake(state.effects, 8);
    const gate = state.world.gate;
    for (let i = 0; i < 8; i += 1) {
      burst(state.effects, gate.x + 0.5 + Math.cos((i / 8) * 6.283) * 1.6, gate.y + 1.5 + Math.sin((i / 8) * 6.283) * 1.6, SKY_COLORS[i], 16, 1.6);
    }
    setMessage('The Spire sings your melody', true, 6);
  }

  function lose() {
    const run = state.run;
    run.mode = MODE_LOST;
    audio.discord();
    shake(state.effects, 6);
  }

  function updateCamera(dt) {
    if (state.cameraLocked) return;
    const p = state.player;
    const target = clampCamera(p.x + p.w / 2, p.y + p.h / 2 - 1.5);
    const k = Math.min(1, dt * 7);
    state.camera.x += (target.x - state.camera.x) * k;
    state.camera.y += (target.y - state.camera.y) * k;
  }

  function step(dt, controls) {
    const run = state.run;
    stepEffects(state.effects, dt);
    if (run.messageTimer > 0) run.messageTimer = Math.max(0, run.messageTimer - dt);
    if (run.mode !== MODE_PLAY) return;

    run.time += dt;
    stepPlayer(state.player, state.world, dt, controls.move, controls.jumpPressed);

    if (state.player.y > state.world.height + 1) {
      fall();
      if (run.mode !== MODE_PLAY) return;
    }

    const touched = stepWisps(state.wisps, state.player, dt, state.effects);
    if (touched > 0) hurtPlayer('A discord wisp struck', state.player.x + 0.3, state.player.y + 0.8);

    if (state.player.y < -2) state.player.y = -2;

    if (state.world.gate.open && gateOverlap() && run.mode === MODE_PLAY) win();
    updateCamera(dt);
  }

  return {
    state,
    reset,
    beginPlay,
    step,
    digAt,
    placeAt,
    selectSlot,
    cycleSlot,
    setMessage,
    takeMelodyNote,
    spawnWispAt(x, y) {
      spawnWisp(state.wisps, x, y, state.run.wrongNotes + state.wisps.length * 13 + 3);
    },
  };
}
