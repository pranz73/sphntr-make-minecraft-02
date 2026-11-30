// All of Songspire's sound is synthesised on the fly with WebAudio oscillators: no audio files.
// Mining a block rings its note, the Sky Melody climbs a bell-like scale, a wrong note growls a
// detuned tritone and the Spire waking plays a rising fanfare.

import { PENTATONIC, SKY_MELODY } from './config.js';

const quiet = () => {};

/** A no-op audio surface for screenshot scenes, so a staged frame makes no sound. */
export function createSilentAudio() {
  return {
    ensure: quiet,
    enabled: true,
    toggle: () => true,
    blockNote: quiet,
    skyNote: quiet,
    placeNote: quiet,
    discord: quiet,
    hurt: quiet,
    wake: quiet,
    fanfare: quiet,
    click: quiet,
  };
}

export function createAudio() {
  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
      master = ctx.createGain();
      master.gain.value = 0.22;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.knee.value = 12;
      limiter.ratio.value = 6;
      master.connect(limiter);
      limiter.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, when = 0, dur = 0.42, opts = {}) {
    const audio = ensure();
    if (!audio) return;
    const t = audio.currentTime + when;
    const gain = audio.createGain();
    const wave = audio.createOscillator();
    wave.type = opts.type ?? 'triangle';
    wave.frequency.setValueAtTime(freq, t);
    if (opts.slide) wave.frequency.exponentialRampToValueAtTime(Math.max(40, freq * opts.slide), t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(opts.gain ?? 0.5, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    wave.connect(gain);
    gain.connect(master);
    wave.start(t);
    wave.stop(t + dur + 0.02);

    if (opts.bell) {
      const spark = audio.createOscillator();
      const sparkGain = audio.createGain();
      spark.type = 'sine';
      spark.frequency.setValueAtTime(freq * 2.01, t);
      sparkGain.gain.setValueAtTime(0, t);
      sparkGain.gain.linearRampToValueAtTime(0.16 * (opts.gain ?? 0.5), t + 0.01);
      sparkGain.gain.exponentialRampToValueAtTime(0.0005, t + dur * 0.7);
      spark.connect(sparkGain);
      sparkGain.connect(master);
      spark.start(t);
      spark.stop(t + dur * 0.75);
    }
  }

  return {
    ensure,
    get enabled() {
      return enabled;
    },
    toggle() {
      enabled = !enabled;
      if (!enabled && ctx) {
        ctx.suspend().catch(() => {});
      }
      return enabled;
    },
    /** The note a mined or placed block rings, chosen by its place in the mountain. */
    blockNote(index, deep = false) {
      const i = ((index % PENTATONIC.length) + PENTATONIC.length) % PENTATONIC.length;
      tone(PENTATONIC[i], 0, deep ? 0.34 : 0.5, { type: deep ? 'sawtooth' : 'triangle', gain: 0.34, bell: !deep });
    },
    skyNote(i) {
      tone(SKY_MELODY[i] ?? 523.25, 0, 0.9, { type: 'sine', gain: 0.55, bell: true });
      tone((SKY_MELODY[i] ?? 523.25) / 2, 0, 0.5, { type: 'triangle', gain: 0.18 });
    },
    placeNote(index) {
      tone(PENTATONIC[index % PENTATONIC.length] * 2, 0, 0.28, { type: 'sine', gain: 0.25 });
    },
    discord() {
      tone(174.6, 0, 0.7, { type: 'sawtooth', gain: 0.3, slide: 0.82 });
      tone(246.9, 0.02, 0.6, { type: 'square', gain: 0.14, slide: 0.9 });
      tone(369.99, 0.04, 0.5, { type: 'sawtooth', gain: 0.1 });
    },
    hurt() {
      tone(220, 0, 0.35, { type: 'square', gain: 0.22, slide: 0.6 });
      tone(110, 0.05, 0.4, { type: 'sawtooth', gain: 0.18, slide: 0.7 });
    },
    wake() {
      [0, 2, 4, 5, 7, 9, 10, 12].forEach((semi, i) =>
        tone(SKY_MELODY[0] * Math.pow(2, semi / 12), i * 0.085, 0.9, { type: 'sine', gain: 0.4, bell: true }),
      );
    },
    fanfare() {
      SKY_MELODY.forEach((freq, i) => tone(freq, i * 0.11, 1.2, { type: 'sine', gain: 0.45, bell: true }));
      [261.63, 329.63, 392.0, 523.25].forEach((freq, i) => tone(freq, 0.95 + i * 0.02, 1.6, { type: 'triangle', gain: 0.3 }));
    },
    click() {
      tone(880, 0, 0.08, { type: 'square', gain: 0.08 });
    },
  };
}
