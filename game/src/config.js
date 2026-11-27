// Shared tuning and stage flavour for Turkey Run. One place holds every number
// the rest of the game reads, so balancing never means hunting through files.
export const CFG = {
  W: 1280,
  H: 720,
  TURKEY_RADIUS: 22,
  TURKEY_SPEED: 235,
  DASH_SPEED: 520,
  DASH_TIME: 0.18,
  DASH_COST: 30,
  DASH_COOLDOWN: 0.55,
  STAMINA_MAX: 100,
  STAMINA_REGEN: 26,
  SNEAK_FACTOR: 0.55,
  LIVES: 3,
  CORN_POINTS: 25,
  GOLDEN_CORN_POINTS: 100,
  COMBO_WINDOW: 4,
  NEAR_MISS_POINTS: 10,
  STAGE_CLEAR_POINTS: 250,
  ESCAPE_BONUS: 500,
  FARMER_CATCH_RADIUS: 34,
  SIGHT_RANGE: 330,
  SIGHT_RANGE_SNEAK: 150,
  SEARCH_TIME: 2.6,
  INVULNERABLE_TIME: 1.6,
  OVEN_TICK: 0.8,
  BEST_KEY: 'turkey-run-best',
};

export const PALETTES = [
  { name: 'Farmyard', ground: '#c98f3d', groundDark: '#b57a2e', wall: '#7a4a21', accent: '#e8b64c' },
  { name: 'Barn', ground: '#a4713a', groundDark: '#8f5f2f', wall: '#5d3a1c', accent: '#d9a441' },
  { name: 'Kitchen', ground: '#cbb59a', groundDark: '#b39a7d', wall: '#6e3b2a', accent: '#e2703a' },
];

export const STAGE_NAMES = ['Farmyard', 'Barn', 'Kitchen'];
export const STAGE_SUBTITLES = [
  'Dawn on the farm — the farmer is already up. Reach the gate!',
  'Through the barn — hay to hide in, a hot stove to avoid.',
  'The kitchen! Ovens roaring, knives flying — the back door is freedom.',
];
