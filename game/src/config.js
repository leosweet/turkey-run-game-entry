// Shared tuning and stage flavour for Turkey Run. One place holds every number
// the rest of the game reads, so balancing never means hunting through files.
// makefun anchor d241c7884e055f1e6e5d6e5915b2fd7f72db5a95 round 34315314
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
  // v3 powerups: chili burns fast, pumpkin blocks one hit, straw hat hides.
  CHILI_TIME: 5,
  CHILI_SPEED: 1.45,
  HAT_TIME: 6,
  POWERUP_POINTS: 50,
  // v3 dynamic difficulty: one step per clean clear up, one per hit down.
  DIFFICULTY_STEP: 0.08,
  DIFFICULTY_MAX_LEVEL: 2,
  // v3 finale: the dinner bell rings when the table timer runs out.
  FINALE_TIME: 75,
  FINALE_BELL_SPEED: 1.25,
  // v3 onboarding: the first run's first stage teaches while it plays.
  GUIDE_TIME: 10,
  GUIDE_ROTATE: 2.5,
};

export const PALETTES = [
  { name: 'Farmyard', ground: '#c98f3d', groundDark: '#b57a2e', wall: '#7a4a21', accent: '#e8b64c' },
  { name: 'Barn', ground: '#a4713a', groundDark: '#8f5f2f', wall: '#5d3a1c', accent: '#d9a441' },
  { name: 'Kitchen', ground: '#cbb59a', groundDark: '#b39a7d', wall: '#6e3b2a', accent: '#e2703a' },
  { name: 'Thanksgiving Table', ground: '#8a5a3a', groundDark: '#74482e', wall: '#4a2418', accent: '#e2703a' },
];

export const STAGE_NAMES = ['Farmyard', 'Barn', 'Kitchen', 'Thanksgiving Table'];
export const STAGE_SUBTITLES = [
  'Dawn on the farm — the farmer is already up. Reach the gate!',
  'Through the barn — hay to hide in, a hot stove to avoid.',
  'The kitchen! Ovens roaring, knives flying — the back door is freedom.',
  'The dining room! The chef guards the table — beat the dinner bell!',
];
