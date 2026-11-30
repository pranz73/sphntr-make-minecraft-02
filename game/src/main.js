// Boot and the one loop: read input, advance the game in fixed 1/60 s steps, paint the world and HUD.
// ?seed=N fixes the world (7 by default); ?shot=start|play|end stages a screenshot scene instead of
// running the loop and sets window.__shotReady once two frames are painted.

import { BEST_KEY, STEP, VIEW } from './config.js';
import { createAudio, createSilentAudio } from './audio.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot, tileUnderPointer } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 7;
const MAX_FRAME = 0.25;

const canvas = document.getElementById('game');
const audio = shot ? createSilentAudio() : createAudio();
const game = createGame(seed, audio);
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function writeBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage may be unavailable; the best time then lasts this visit.
  }
}

function runShot(name) {
  stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, { x: VIEW.width / 2 + 60, y: VIEW.height / 2 + 30 }, 0);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let pendingJump = false;

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const events = input.take();
    const run = game.state.run;
    let started = false;

    if (events.mute) {
      const on = audio.toggle();
      game.setMessage(on ? 'Sound on' : 'Sound off', true, 1.1);
    }

    if (events.restart) {
      if (run.mode === 'title') game.beginPlay();
      else if (run.mode === 'play' || run.mode === 'paused') game.reset('title');
      else game.beginPlay();
      started = true;
    }

    if (!started && events.confirm) {
      if (run.mode === 'title' || run.mode === 'won' || run.mode === 'lost') {
        audio.ensure();
        audio.click();
        game.beginPlay();
        started = true;
        pendingJump = false;
      } else if (run.mode === 'paused') {
        run.mode = 'play';
      }
    }

    if (!started && (events.pause || events.restart)) {
      if (run.mode === 'play') run.mode = 'paused';
      else if (run.mode === 'paused') run.mode = 'play';
    }

    if (!started && run.mode === 'play') {
      if (events.slot !== null) game.selectSlot(events.slot);
      if (events.cycle !== 0) game.cycleSlot(events.cycle);
      const tile = tileUnderPointer(game, events.mouse);
      if (events.dig) game.digAt(tile.x, tile.y);
      if (events.place) game.placeAt(tile.x, tile.y);
      if (events.jumpPressed) pendingJump = true;
    }

    const before = run.mode;
    while (accumulator >= STEP) {
      game.step(STEP, { move: input.move(), jumpPressed: pendingJump });
      pendingJump = false;
      accumulator -= STEP;
    }
    if (before === 'play' && run.mode !== 'play') {
      // Freeze the accumulator across a mode change so a loss or win does not fast-forward.
      accumulator = 0;
    }
    if (run.mode === 'won' && (best === 0 || run.time < best)) {
      best = Math.floor(run.time);
      writeBest(best);
    }

    renderer.draw(game, input.mouse, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.run.mode === 'play') game.state.run.mode = 'paused';
  });

  game.reset('title');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
