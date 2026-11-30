// The screenshot scenes behind ?shot=start|play|end. Each one starts a fresh seed-7 world, plays the
// real rules forward for a moment and leaves the camera wherever the scene looks best.

import { PALETTE, TILE } from './config.js';
import { MODE_PLAY, MODE_TITLE } from './game.js';

function standAt(game, x) {
  const state = game.state;
  const tx = Math.max(1, Math.min(state.world.width - 2, Math.floor(x)));
  const top = state.world.surface[tx];
  const player = state.player;
  player.x = tx + 0.18;
  player.y = top - player.h;
  player.vx = 0;
  player.vy = 0;
  player.onGround = true;
  player.face = 1;
  player.walk = 0.55;
}

function lockCamera(game, x, y) {
  game.state.camera = { x, y };
  game.state.cameraLocked = true;
}

/** Drop the white flash and shake a staged scene would otherwise freeze mid-animation. */
function settleEffects(game) {
  const effects = game.state.effects;
  effects.flash = 0;
  effects.shake = 0;
  effects.time = 2.2;
}

/** Stage one named scene, playing the game's own rules so the frame is a real game state. */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    game.reset(MODE_TITLE);
    const world = game.state.world;
    lockCamera(game, world.cx - 18, 52);
    settleEffects(game);
    return;
  }

  game.reset(MODE_PLAY);
  const state = game.state;
  const world = state.world;
  const run = state.run;

  // Play the first three Sky Notes in order: the melody is 3 / 8.
  for (let i = 0; i < 3; i += 1) game.takeMelodyNote(world.melody[i]);

  if (name === 'play') {
    // Compose a little near the next Sky Note: break one ordinary block, place one bloom block.
    const next = world.melody[3];
    standAt(game, next.x + 3.6);
    let bx = Math.floor(state.player.x) - 1;
    let by = world.surface[bx];
    for (let tries = 0; tries < 6 && world.melody.some((m) => m.x === bx && m.y === by); tries += 1) {
      bx -= 1;
      by = world.surface[bx];
    }
    game.digAt(bx, by);
    run.slot = 0;
    const px = Math.floor(state.player.x) + 2;
    game.placeAt(px, world.surface[px] - 1);

    // Strike an out-of-order Sky Note: an out-of-order note calls a discord wisp.
    const wrong = world.melody[5];
    standAt(game, wrong.x - 2.6);
    game.digAt(wrong.x, wrong.y);
    game.spawnWispAt(wrong.x + 3.2, wrong.y - 2.6);

    // Step back between the next note and the wisps for the frame.
    standAt(game, world.melody[4].x - 1.4);
    game.spawnWispAt(state.player.x - 3.2, state.player.y - 2.4);
    run.hearts = 2;
    run.time = 96;
    run.score = 421;
    lockCamera(game, (state.player.x + wrong.x) / 2 + 1, state.player.y - 3);
    settleEffects(game);
    return;
  }

  // End: complete the melody, then step through the open summit gate to win for real.
  for (let i = 3; i < 8; i += 1) game.takeMelodyNote(world.melody[i]);
  const gate = world.gate;
  standAt(game, gate.x + 1);
  state.player.y = gate.y + gate.h - state.player.h;
  run.time = 214;
  run.score = 1130;
  run.slot = 2;
  game.step(1 / 60, { move: 0, jumpPressed: false });
  run.time = 214;
  settleEffects(game);
  lockCamera(game, gate.x - 19.5, gate.y + 2.5);
}

export function tileUnderPointer(game, mouse) {
  const camera = game.state.camera;
  return {
    x: Math.floor((mouse.x - 640) / TILE + camera.x),
    y: Math.floor((mouse.y - 400) / TILE + camera.y),
  };
}

export { PALETTE };
