// Shared constants for Songspire: the tile size, the view, the block kinds, the note tables and the
// colour bands that make the mountain look like a piano rolled up a hillside.

export const TILE = 16;
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 172, height: 104, base: 76 };
export const STEP = 1 / 60;
export const MAX_HEARTS = 3;
export const REACH = 5.5;

// Block kinds stored in the world grid. Songstone is the mountain body; the rest are things the
// player can meet, mine and (some of them) place back.
export const BLOCK = {
  AIR: 0,
  SONG: 1,
  DEEP: 2,
  CRYSTAL: 3,
  MOSS: 4,
  BLOOM: 5,
  CLOUD: 6,
  EMBER: 7,
  HUSH: 8,
  MELODY: 9,
};

export const SOLID = new Set([
  BLOCK.SONG,
  BLOCK.DEEP,
  BLOCK.CRYSTAL,
  BLOCK.MOSS,
  BLOCK.BLOOM,
  BLOCK.CLOUD,
  BLOCK.EMBER,
  BLOCK.HUSH,
  BLOCK.MELODY,
]);

// The note-rows: each two-tile band of the mountain takes the next colour, so the terraces read as
// bright horizontal stripes, like keys running up the slope.
export const BAND_COLORS = [
  '#ff8f7a',
  '#ffc75c',
  '#c2e85f',
  '#57d6b7',
  '#5fb8f0',
  '#8f9df5',
  '#f28bc0',
];

export const BLOCK_COLORS = {
  [BLOCK.DEEP]: '#4a4a86',
  [BLOCK.CRYSTAL]: '#5ce0f2',
  [BLOCK.MOSS]: '#45bd90',
  [BLOCK.BLOOM]: '#6ccf70',
  [BLOCK.CLOUD]: '#e9f5ff',
  [BLOCK.EMBER]: '#ff9a4d',
  [BLOCK.HUSH]: '#514f86',
};

export const BLOCK_NAMES = {
  [BLOCK.SONG]: 'Songstone',
  [BLOCK.DEEP]: 'Deep Chord',
  [BLOCK.CRYSTAL]: 'Echocrystal',
  [BLOCK.MOSS]: 'Glowmoss',
  [BLOCK.BLOOM]: 'Bloomstone',
  [BLOCK.CLOUD]: 'Cloudstone',
  [BLOCK.EMBER]: 'Emberstone',
  [BLOCK.HUSH]: 'Hushrock',
  [BLOCK.MELODY]: 'Sky Note',
};

// What the player can place back into the world, and its note timbre.
export const PALETTE = [
  { kind: BLOCK.BLOOM, name: 'Bloomstone', color: '#6ccf70', light: '#b6f08c', key: '1' },
  { kind: BLOCK.CLOUD, name: 'Cloudstone', color: '#e9f5ff', light: '#ffffff', key: '2' },
  { kind: BLOCK.CRYSTAL, name: 'Echocrystal', color: '#5ce0f2', light: '#c8fbff', key: '3' },
  { kind: BLOCK.EMBER, name: 'Emberstone', color: '#ff9a4d', light: '#ffd18a', key: '4' },
  { kind: BLOCK.MOSS, name: 'Glowmoss', color: '#45bd90', light: '#8ff0b9', key: '5' },
];

// One octave and a bit of the pentatonic scale, used for every ordinary block.
export const PENTATONIC = [
  261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0,
];

// The Sky Melody: the eight notes that wake the Spire, low to high.
export const SKY_MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];
export const SKY_NAMES = ['C5', 'D5', 'E5', 'G5', 'A5', 'C6', 'D6', 'E6'];
export const SKY_COLORS = [
  '#ff7d94',
  '#ffa94d',
  '#ffd93d',
  '#9be564',
  '#4fd1c5',
  '#5db1ff',
  '#a78bfa',
  '#f472d0',
];

export const SKY = {
  top: '#4fb4ef',
  middle: '#bfeaff',
  low: '#ffeccb',
  sun: '#fff6d8',
  haze: '#d9f1ff',
};

export const BEST_KEY = 'songspire.best';
