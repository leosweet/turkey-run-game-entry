// Stage layouts: farmyard → barn → kitchen → Thanksgiving table finale.
// Each stage is an arena with solid obstacles, hiding spots, corn, ovens,
// powerups, the farmer's patrol route and the exit gate the turkey must
// reach. Harder stages: faster farmer, more knives, tighter oven timing.
// The finale (index 3) adds the chef and a second farmhand closing in on
// the dining table, plus a dinner-bell timer — escape before it rings.
// makefun anchor d241c7884e055f1e6e5d6e5915b2fd7f72db5a95 round 34315314
import { CFG } from './config.js';
import { createOven, createSweeper } from './hazards.js';

function cornAt(points) {
  return points.map(([x, y]) => ({ x, y, taken: false }));
}

function powerupsAt(list) {
  return list.map(([kind, x, y]) => ({ kind, x, y, taken: false }));
}

export function buildStage(index) {
  const farmerSpeed = 165 + index * 22;
  const knifeInterval = Math.max(1.5, 2.8 - index * 0.5);
  if (index === 0) {
    return {
      index, farmerSpeed, knifeInterval,
      baseFarmerSpeed: farmerSpeed, baseKnifeInterval: knifeInterval,
      sightMult: 1,
      playerStart: { x: 120, y: 600 },
      farmerStart: { x: 900, y: 200 },
      patrol: [{ x: 880, y: 180 }, { x: 640, y: 420 }, { x: 1000, y: 480 }, { x: 700, y: 150 }],
      exit: { x: CFG.W - 110, y: 60, w: 84, h: 110 },
      obstacles: [
        { x: 300, y: 180, w: 150, h: 60, kind: 'crate' },
        { x: 560, y: 420, w: 170, h: 60, kind: 'bale' },
        { x: 220, y: 420, w: 60, h: 150, kind: 'fence' },
        { x: 880, y: 480, w: 150, h: 60, kind: 'bale' },
        { x: 1020, y: 240, w: 60, h: 150, kind: 'fence' },
        { x: 420, y: 90, w: 170, h: 50, kind: 'crate' },
      ],
      hides: [
        { x: 340, y: 560, r: 46, kind: 'hay' },
        { x: 760, y: 160, r: 46, kind: 'hay' },
        { x: 1080, y: 600, r: 44, kind: 'bush' },
      ],
      corn: cornAt([[200, 300], [420, 320], [640, 240], [480, 560], [820, 340], [980, 120], [1120, 420], [700, 600]]),
      golden: { x: 700, y: 200, taken: false, golden: true },
      powerups: powerupsAt([['chili', 500, 200], ['shield', 1000, 560], ['hat', 200, 180]]),
      ovens: [],
      sweepers: [],
      extraFarmers: [],
    };
  }
  if (index === 1) {
    return {
      index, farmerSpeed, knifeInterval,
      baseFarmerSpeed: farmerSpeed, baseKnifeInterval: knifeInterval,
      sightMult: 1,
      playerStart: { x: 110, y: 620 },
      farmerStart: { x: 860, y: 180 },
      patrol: [{ x: 840, y: 160 }, { x: 480, y: 380 }, { x: 1020, y: 420 }, { x: 560, y: 140 }],
      exit: { x: CFG.W - 110, y: 60, w: 84, h: 110 },
      obstacles: [
        { x: 280, y: 150, w: 60, h: 200, kind: 'stall' },
        { x: 480, y: 380, w: 180, h: 60, kind: 'bale' },
        { x: 760, y: 200, w: 60, h: 220, kind: 'stall' },
        { x: 980, y: 500, w: 160, h: 60, kind: 'bale' },
        { x: 180, y: 420, w: 140, h: 50, kind: 'crate' },
        { x: 620, y: 90, w: 150, h: 50, kind: 'crate' },
      ],
      hides: [
        { x: 360, y: 560, r: 48, kind: 'hay' },
        { x: 700, y: 520, r: 48, kind: 'hay' },
        { x: 1120, y: 220, r: 46, kind: 'hay' },
      ],
      corn: cornAt([[240, 260], [420, 220], [640, 300], [400, 520], [860, 300], [1020, 160], [1140, 480], [560, 620]]),
      golden: { x: 1000, y: 240, taken: false, golden: true },
      powerups: powerupsAt([['chili', 880, 560], ['shield', 420, 140], ['hat', 1120, 420]]),
      ovens: [createOven(1120, 90, 110, 90)],
      sweepers: [createSweeper(900, 300, 100)],
      extraFarmers: [],
    };
  }
  if (index === 2) {
    return {
      index, farmerSpeed, knifeInterval,
      baseFarmerSpeed: farmerSpeed, baseKnifeInterval: knifeInterval,
      sightMult: 1,
      playerStart: { x: 110, y: 620 },
      farmerStart: { x: 820, y: 220 },
      patrol: [{ x: 820, y: 200 }, { x: 460, y: 400 }, { x: 1020, y: 460 }, { x: 520, y: 150 }],
      exit: { x: CFG.W - 110, y: 60, w: 84, h: 110 },
      obstacles: [
        { x: 300, y: 170, w: 200, h: 56, kind: 'counter' },
        { x: 300, y: 420, w: 200, h: 56, kind: 'counter' },
        { x: 700, y: 120, w: 56, h: 200, kind: 'counter' },
        { x: 700, y: 460, w: 200, h: 56, kind: 'counter' },
        { x: 980, y: 220, w: 56, h: 200, kind: 'counter' },
        { x: 560, y: 300, w: 90, h: 90, kind: 'table' },
      ],
      hides: [
        { x: 200, y: 300, r: 46, kind: 'crate' },
        { x: 1120, y: 580, r: 46, kind: 'crate' },
      ],
      corn: cornAt([[240, 180], [420, 320], [640, 200], [860, 360], [1040, 140], [1140, 460], [480, 580], [820, 600]]),
      golden: { x: 790, y: 300, taken: false, golden: true },
      powerups: powerupsAt([['chili', 520, 200], ['shield', 920, 540], ['hat', 180, 500]]),
      ovens: [createOven(120, 90, 120, 95), createOven(1080, 330, 110, 90)],
      sweepers: [createSweeper(640, 130, 120)],
      extraFarmers: [],
    };
  }
  // Stage 4 — the Thanksgiving table finale. The long dining table fills
  // the middle of the room, the roast platter waits on it, and three
  // hunters close in: the farmer, the chef (fast, tall white toque) and a
  // second farmhand. The exit is the back door, top right — but the dinner
  // bell rings 75 seconds in, and then they all run faster.
  return {
    index, farmerSpeed, knifeInterval,
    baseFarmerSpeed: farmerSpeed, baseKnifeInterval: knifeInterval,
    sightMult: 1,
    finaleTime: CFG.FINALE_TIME,
    playerStart: { x: 110, y: 620 },
    farmerStart: { x: 820, y: 200 },
    patrol: [{ x: 820, y: 200 }, { x: 460, y: 420 }, { x: 1020, y: 480 }, { x: 520, y: 150 }],
    exit: { x: CFG.W - 110, y: 60, w: 84, h: 110 },
    obstacles: [
      { x: 420, y: 280, w: 440, h: 130, kind: 'diningtable' },
      { x: 240, y: 120, w: 56, h: 180, kind: 'counter' },
      { x: 1000, y: 120, w: 56, h: 180, kind: 'counter' },
      { x: 240, y: 480, w: 180, h: 56, kind: 'counter' },
      { x: 900, y: 540, w: 180, h: 56, kind: 'counter' },
    ],
    hides: [
      { x: 180, y: 320, r: 46, kind: 'crate' },
      { x: 1120, y: 420, r: 46, kind: 'crate' },
    ],
    corn: cornAt([[240, 220], [420, 560], [640, 200], [880, 480], [1060, 420], [1140, 140], [300, 640], [980, 640]]),
    golden: { x: 640, y: 480, taken: false, golden: true },
    powerups: powerupsAt([['chili', 220, 600], ['shield', 1080, 120], ['hat', 640, 620]]),
    ovens: [createOven(60, 90, 110, 90)],
    sweepers: [createSweeper(640, 130, 130)],
    extraFarmers: [
      {
        kind: 'chef', x: 640, y: 180, speed: 232,
        patrol: [{ x: 640, y: 180 }, { x: 900, y: 300 }, { x: 380, y: 300 }, { x: 640, y: 520 }],
      },
      {
        kind: 'farmhand', x: 1080, y: 560, speed: 200,
        patrol: [{ x: 1080, y: 560 }, { x: 900, y: 420 }, { x: 1120, y: 220 }, { x: 700, y: 600 }],
      },
    ],
  };
}

export function turkeyInExit(turkey, stage) {
  const e = stage.exit;
  return turkey.x > e.x && turkey.x < e.x + e.w && turkey.y > e.y && turkey.y < e.y + e.h;
}

export function turkeyHidden(turkey, stage) {
  if (turkey.dashTime > 0) return false;
  for (const h of stage.hides) {
    if (Math.hypot(turkey.x - h.x, turkey.y - h.y) < h.r) return true;
  }
  return false;
}
