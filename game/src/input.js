// Keyboard and mouse input. One-shot events (jumps, clicks, key presses) are handed out once per
// frame; held movement keys are read every fixed step.

import { VIEW } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const events = {
    jumpPressed: false,
    dig: false,
    place: false,
    confirm: false,
    pause: false,
    restart: false,
    mute: false,
    slot: null,
    cycle: 0,
    pointerDown: false,
  };
  const mouse = { x: VIEW.width / 2, y: VIEW.height / 2 };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / VIEW.width, rect.height / VIEW.height);
    const offsetX = rect.left + (rect.width - VIEW.width * scale) / 2;
    const offsetY = rect.top + (rect.height - VIEW.height * scale) / 2;
    mouse.x = Math.max(0, Math.min(VIEW.width, (event.clientX - offsetX) / scale));
    mouse.y = Math.max(0, Math.min(VIEW.height, (event.clientY - offsetY) / scale));
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === ' ' || key === 'arrowup' || key === 'w') {
      events.jumpPressed = true;
      if (key === ' ') event.preventDefault();
    }
    if (key === 'enter') events.confirm = true;
    if (key === 'r') events.restart = true;
    if (key === 'p' || key === 'escape') events.pause = true;
    if (key === 'm') events.mute = true;
    if (key === 'e') events.cycle = 1;
    if (key === 'q') events.cycle = -1;
    if (key >= '1' && key <= '5') events.slot = Number(key) - 1;
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
  });

  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (event) => {
    toCanvas(event);
    events.pointerDown = true;
    if (event.button === 2) events.place = true;
    else if (event.button === 0) {
      events.dig = true;
      events.confirm = true;
    }
  });
  window.addEventListener('mouseup', () => {
    events.pointerDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  function move() {
    let x = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    return x;
  }

  function jumpHeld() {
    return keys.has('w') || keys.has('arrowup') || keys.has(' ');
  }

  /** Take this frame's queued one-shot events, leaving held keys alone. */
  function take() {
    const out = {
      jumpPressed: events.jumpPressed,
      dig: events.dig,
      place: events.place,
      confirm: events.confirm,
      pause: events.pause,
      restart: events.restart,
      mute: events.mute,
      slot: events.slot,
      cycle: events.cycle,
      pointerDown: events.pointerDown,
      mouse: { x: mouse.x, y: mouse.y },
    };
    events.jumpPressed = false;
    events.dig = false;
    events.place = false;
    events.confirm = false;
    events.pause = false;
    events.restart = false;
    events.mute = false;
    events.slot = null;
    events.cycle = 0;
    return out;
  }

  return { take, move, jumpHeld, mouse };
}
