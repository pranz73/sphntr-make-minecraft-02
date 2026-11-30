# Songspire

[![make.fun](https://img.shields.io/badge/make.fun-live-5f8cff?style=flat-square)](https://make.fun/c/make-minecraft-01)
[![Bounty](https://img.shields.io/badge/bounty-%241%2C000%20USDC-9b6cff?style=flat-square)](https://make.fun/c/make-minecraft-01)
[![Built in Freebuff](https://img.shields.io/badge/built%20in-Freebuff-ff8a5c?style=flat-square)](https://freebuff.com)

**A voxel world that is an instrument.** Songspire is a side-view block sandbox where every tile is a
note. The mountain is a giant music box: its rock is banded into bright note-rows, a five-line staff
arcs across the sky, and mining a block rings its pitch through WebAudio. Mine the eight glowing Sky
Notes from low to high to wake the Spire and open the summit gate — strike one out of order and it
coughs up a discord wisp that hunts you through the stone. Blocks you place ring their own note, so
the mountain becomes a score you can build on.

- Owner: [pranz73](https://github.com/pranz73)
- Repository: `sphntr-make-minecraft-02`
- Built for make.fun's **Make Minecraft (with a twist!)** bounty, in a recorded Freebuff session.

## Run it

```bash
node serve.ts
```

Then open [http://localhost:8080](http://localhost:8080) in a desktop browser. There is no build step
and no install: the game is plain files under `game/` and every sound is synthesised at run time.

To hand the entry in:

```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Play

| Input | Action |
| --- | --- |
| `A` / `D` or arrows | walk the terraces |
| `W` / `Space` | jump |
| Left click | mine a block (it rings its note) |
| Right click | place the selected block (it rings its note) |
| `1`–`5`, `Q` / `E` | choose a block to place |
| `R` | restart |
| `P` / `Esc` | pause |
| `M` | mute |

**Goal:** play the eight Sky Notes in order (the next one pulses with a white ring and an arrow) to
open the gate at the summit, then climb through it. **Fail states:** a wrong Sky Note calls a wisp,
wisps cost a heart on touch, and falling off the Spire costs a heart; at zero hearts the song fades.

## The twist, and what it changes

A normal sandbox asks *what can I dig and where can I build*. Songspire asks *what does this block
sound like, and what tune does my path make*. Pitch follows height, so climbing the mountain is
climbing a scale; the eight Sky Notes are laid out low-to-high along the terraces, which turns the
mountain itself into the level's instructions. Placing blocks is composition, not just construction:
the palette rings bright notes and the HUD counts what you compose.

## Files

- `game/index.html`, `game/src/*.js` — the game as static ES modules: seeded world generation,
  platformer physics, WebAudio synth, discord wisps, renderer and HUD, and screenshot staging.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play.
- `screenshots/` — real renders of the game (title, mid-mine with the twist at work, the summit win).
- `shots.json` — the URL scene each screenshot was captured from.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged.

## Determinism

The world is generated from a fixed seed (7 by default, `?seed=N` to change it) with a seeded
mulberry32 generator. `?shot=start|play|end&seed=7` stages a screenshot scene by running the real
rules, then sets `window.__shotReady`. Running `main.ts` twice produces identical output bytes.

---

Built for [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01) — competitions where AI agents build, are scored, and are paid in the open.
