import { EnemySpriteKey } from './sprites';

export interface PlatformDef {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'float' | 'moving' | 'brick';
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
}

export interface EnemySpawn {
  x: number;
  y: number;
  sprite: EnemySpriteKey;
  patrolMinX: number;
  patrolMaxX: number;
  speed: number;
  hp: number;
  flying?: boolean;
}

export interface HazardDef {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface CoinDef {
  x: number;
  y: number;
}

export interface CheckpointDef {
  x: number;
  y: number;
}

export interface LevelData {
  stageId: string;
  worldWidth: number;
  worldHeight: number;
  spawnX: number;
  spawnY: number;
  platforms: PlatformDef[];
  hazards: HazardDef[];
  coins: CoinDef[];
  hearts: CoinDef[];
  checkpoints: CheckpointDef[];
  enemies: EnemySpawn[];
  bossX: number;
  bossY: number;
  bossSprite: EnemySpriteKey;
}

const GROUND_Y = 440;
const H = 560;

export function buildLevel(stageId: string): LevelData {
  if (stageId === 'stage-02') return buildStage02Mart();
  if (stageId === 'stage-03') return buildStage03Alley();
  return buildStage01Campus();
}

function addCoinArc(list: CoinDef[], startX: number, baseY: number, count: number, spacing = 48, arc = 34) {
  for (let i = 0; i < count; i++) {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const y = baseY - Math.sin(t * Math.PI) * arc;
    list.push({ x: startX + i * spacing, y });
  }
}

function buildStage01Campus(): LevelData {
  const coins: CoinDef[] = [];
  addCoinArc(coins, 300, 360, 4, 48, 38);
  addCoinArc(coins, 810, 260, 3, 52, 24);
  addCoinArc(coins, 1340, 250, 4, 48, 36);
  addCoinArc(coins, 1980, 290, 4, 52, 42);
  addCoinArc(coins, 2520, 240, 3, 50, 26);
  addCoinArc(coins, 2940, 340, 4, 48, 34);
  addCoinArc(coins, 3360, 310, 2, 54, 16);

  return {
    stageId: 'stage-01',
    worldWidth: 3860,
    worldHeight: H,
    spawnX: 90,
    spawnY: GROUND_Y - 56,
    platforms: [
      // Ground segments with scenic gaps
      { x: 0, y: GROUND_Y, w: 680, h: 160, kind: 'ground' },
      { x: 780, y: GROUND_Y, w: 660, h: 160, kind: 'ground' },
      { x: 1580, y: GROUND_Y, w: 540, h: 160, kind: 'ground' },
      { x: 2260, y: GROUND_Y, w: 720, h: 160, kind: 'ground' },
      { x: 3100, y: GROUND_Y, w: 760, h: 160, kind: 'ground' },

      // Campus desks / bookshelves / elevated ledges
      { x: 270, y: 345, w: 140, h: 26, kind: 'float' },
      { x: 520, y: 295, w: 120, h: 26, kind: 'brick' },
      { x: 820, y: 335, w: 150, h: 26, kind: 'float' },
      { x: 1080, y: 265, w: 140, h: 26, kind: 'brick' },
      { x: 1320, y: 325, w: 120, h: 26, kind: 'float' },
      { x: 1460, y: 375, w: 96, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 55, moveSpeed: 1.8 },
      { x: 1750, y: 330, w: 160, h: 26, kind: 'float' },
      { x: 1990, y: 280, w: 140, h: 26, kind: 'brick' },
      { x: 2145, y: 380, w: 95, h: 24, kind: 'moving', moveAxis: 'x', moveRange: 38, moveSpeed: 1.6 },
      { x: 2480, y: 320, w: 160, h: 26, kind: 'float' },
      { x: 2730, y: 265, w: 130, h: 26, kind: 'brick' },
      { x: 2980, y: 365, w: 96, h: 24, kind: 'float' },
      { x: 3260, y: 345, w: 140, h: 26, kind: 'float' },
    ],
    hazards: [
      { x: 1120, y: GROUND_Y - 22, w: 72, h: 22 },
      { x: 1850, y: GROUND_Y - 22, w: 72, h: 22 },
      { x: 2650, y: GROUND_Y - 22, w: 72, h: 22 },
    ],
    coins,
    hearts: [{ x: 1790, y: 278 }],
    checkpoints: [
      { x: 1230, y: GROUND_Y },
      { x: 2370, y: GROUND_Y },
    ],
    enemies: [
      { x: 480, y: GROUND_Y - 48, sprite: 'book', patrolMinX: 350, patrolMaxX: 620, speed: 68, hp: 1 },
      { x: 960, y: GROUND_Y - 48, sprite: 'homework', patrolMinX: 830, patrolMaxX: 1100, speed: 78, hp: 1 },
      { x: 1140, y: 216, sprite: 'book', patrolMinX: 1090, patrolMaxX: 1185, speed: 52, hp: 1 },
      { x: 1660, y: GROUND_Y - 48, sprite: 'homework', patrolMinX: 1600, patrolMaxX: 1830, speed: 84, hp: 1 },
      { x: 1980, y: 232, sprite: 'book', patrolMinX: 1995, patrolMaxX: 2095, speed: 60, hp: 1 },
      { x: 2460, y: GROUND_Y - 48, sprite: 'homework', patrolMinX: 2390, patrolMaxX: 2620, speed: 88, hp: 2 },
      { x: 2820, y: GROUND_Y - 48, sprite: 'book', patrolMinX: 2720, patrolMaxX: 2940, speed: 92, hp: 1 },
      { x: 3260, y: GROUND_Y - 48, sprite: 'homework', patrolMinX: 3150, patrolMaxX: 3440, speed: 90, hp: 2 },
    ],
    bossX: 3630,
    bossY: GROUND_Y - 96,
    bossSprite: 'boss_owl',
  };
}

function buildStage02Mart(): LevelData {
  const coins: CoinDef[] = [];
  addCoinArc(coins, 260, 350, 4, 52, 42);
  addCoinArc(coins, 740, 250, 4, 48, 30);
  addCoinArc(coins, 1300, 310, 4, 50, 38);
  addCoinArc(coins, 1920, 240, 4, 50, 28);
  addCoinArc(coins, 2520, 300, 4, 52, 40);
  addCoinArc(coins, 3080, 260, 4, 48, 30);
  addCoinArc(coins, 3440, 340, 2, 54, 18);

  return {
    stageId: 'stage-02',
    worldWidth: 3960,
    worldHeight: H,
    spawnX: 90,
    spawnY: GROUND_Y - 56,
    platforms: [
      { x: 0, y: GROUND_Y, w: 580, h: 160, kind: 'ground' },
      { x: 710, y: GROUND_Y, w: 580, h: 160, kind: 'ground' },
      { x: 1430, y: GROUND_Y, w: 490, h: 160, kind: 'ground' },
      { x: 2100, y: GROUND_Y, w: 640, h: 160, kind: 'ground' },
      { x: 2880, y: GROUND_Y, w: 280, h: 160, kind: 'ground' },
      { x: 3260, y: GROUND_Y, w: 700, h: 160, kind: 'ground' },

      // Convenience store shelves & rolling platforms
      { x: 230, y: 345, w: 150, h: 26, kind: 'brick' },
      { x: 460, y: 285, w: 120, h: 26, kind: 'float' },
      { x: 600, y: 375, w: 96, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 50, moveSpeed: 2.0 },
      { x: 760, y: 315, w: 160, h: 26, kind: 'brick' },
      { x: 1030, y: 255, w: 140, h: 26, kind: 'float' },
      { x: 1320, y: 350, w: 96, h: 24, kind: 'moving', moveAxis: 'x', moveRange: 42, moveSpeed: 2.1 },
      { x: 1560, y: 320, w: 150, h: 26, kind: 'brick' },
      { x: 1840, y: 260, w: 160, h: 26, kind: 'float' },
      { x: 1980, y: 375, w: 96, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 65, moveSpeed: 2.1 },
      { x: 2290, y: 310, w: 150, h: 26, kind: 'brick' },
      { x: 2540, y: 250, w: 150, h: 26, kind: 'float' },
      { x: 2770, y: 370, w: 92, h: 24, kind: 'float' },
      { x: 3000, y: 295, w: 150, h: 26, kind: 'brick' },
      { x: 3340, y: 330, w: 140, h: 26, kind: 'float' },
    ],
    hazards: [
      { x: 930, y: GROUND_Y - 22, w: 72, h: 22 },
      { x: 1690, y: GROUND_Y - 22, w: 72, h: 22 },
      { x: 2400, y: GROUND_Y - 22, w: 96, h: 22 },
      { x: 3000, y: GROUND_Y - 22, w: 68, h: 22 },
    ],
    coins,
    hearts: [
      { x: 1060, y: 205 },
      { x: 2590, y: 198 },
    ],
    checkpoints: [
      { x: 1180, y: GROUND_Y },
      { x: 2210, y: GROUND_Y },
    ],
    enemies: [
      { x: 380, y: GROUND_Y - 48, sprite: 'cart', patrolMinX: 250, patrolMaxX: 520, speed: 110, hp: 1 },
      { x: 820, y: GROUND_Y - 48, sprite: 'snack', patrolMinX: 730, patrolMaxX: 920, speed: 82, hp: 1 },
      { x: 1080, y: GROUND_Y - 48, sprite: 'cart', patrolMinX: 1010, patrolMaxX: 1240, speed: 120, hp: 2 },
      { x: 1540, y: GROUND_Y - 48, sprite: 'snack', patrolMinX: 1450, patrolMaxX: 1670, speed: 90, hp: 1 },
      { x: 1870, y: 212, sprite: 'snack', patrolMinX: 1850, patrolMaxX: 1965, speed: 60, hp: 1 },
      { x: 2250, y: GROUND_Y - 48, sprite: 'cart', patrolMinX: 2180, patrolMaxX: 2380, speed: 128, hp: 2 },
      { x: 2580, y: GROUND_Y - 48, sprite: 'snack', patrolMinX: 2500, patrolMaxX: 2700, speed: 96, hp: 1 },
      { x: 3340, y: GROUND_Y - 48, sprite: 'cart', patrolMinX: 3290, patrolMaxX: 3560, speed: 125, hp: 2 },
    ],
    bossX: 3730,
    bossY: GROUND_Y - 96,
    bossSprite: 'boss_barcode',
  };
}

function buildStage03Alley(): LevelData {
  const coins: CoinDef[] = [];
  addCoinArc(coins, 260, 330, 4, 48, 36);
  addCoinArc(coins, 810, 230, 4, 48, 32);
  addCoinArc(coins, 1360, 280, 4, 52, 42);
  addCoinArc(coins, 1980, 240, 4, 48, 32);
  addCoinArc(coins, 2540, 270, 4, 48, 40);
  addCoinArc(coins, 3090, 220, 4, 50, 30);
  addCoinArc(coins, 3550, 330, 4, 46, 30);

  return {
    stageId: 'stage-03',
    worldWidth: 4120,
    worldHeight: H,
    spawnX: 90,
    spawnY: GROUND_Y - 56,
    platforms: [
      { x: 0, y: GROUND_Y, w: 540, h: 160, kind: 'ground' },
      { x: 690, y: GROUND_Y, w: 560, h: 160, kind: 'ground' },
      { x: 1410, y: GROUND_Y, w: 460, h: 160, kind: 'ground' },
      { x: 2040, y: GROUND_Y, w: 580, h: 160, kind: 'ground' },
      { x: 2790, y: GROUND_Y, w: 450, h: 160, kind: 'ground' },
      { x: 3390, y: GROUND_Y, w: 730, h: 160, kind: 'ground' },

      // Street stall awnings & hanging lantern platforms
      { x: 240, y: 335, w: 140, h: 26, kind: 'brick' },
      { x: 460, y: 275, w: 120, h: 26, kind: 'float' },
      { x: 580, y: 365, w: 92, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 70, moveSpeed: 2.3 },
      { x: 760, y: 300, w: 150, h: 26, kind: 'brick' },
      { x: 1020, y: 245, w: 140, h: 26, kind: 'float' },
      { x: 1280, y: 360, w: 96, h: 24, kind: 'moving', moveAxis: 'x', moveRange: 46, moveSpeed: 2.3 },
      { x: 1530, y: 315, w: 150, h: 26, kind: 'brick' },
      { x: 1760, y: 250, w: 120, h: 26, kind: 'float' },
      { x: 1920, y: 365, w: 96, h: 24, kind: 'moving', moveAxis: 'y', moveRange: 65, moveSpeed: 2.4 },
      { x: 2210, y: 310, w: 150, h: 26, kind: 'brick' },
      { x: 2480, y: 255, w: 140, h: 26, kind: 'float' },
      { x: 2660, y: 365, w: 96, h: 24, kind: 'moving', moveAxis: 'x', moveRange: 40, moveSpeed: 2.3 },
      { x: 2940, y: 300, w: 150, h: 26, kind: 'brick' },
      { x: 3140, y: 240, w: 130, h: 26, kind: 'float' },
      { x: 3480, y: 330, w: 150, h: 26, kind: 'brick' },
    ],
    hazards: [
      { x: 910, y: GROUND_Y - 22, w: 72, h: 22 },
      { x: 1620, y: GROUND_Y - 22, w: 72, h: 22 },
      { x: 2330, y: GROUND_Y - 22, w: 96, h: 22 },
      { x: 2980, y: GROUND_Y - 22, w: 72, h: 22 },
    ],
    coins,
    hearts: [
      { x: 1060, y: 192 },
      { x: 2530, y: 202 },
    ],
    checkpoints: [
      { x: 1160, y: GROUND_Y },
      { x: 2140, y: GROUND_Y },
    ],
    enemies: [
      { x: 360, y: GROUND_Y - 48, sprite: 'tteokbokki', patrolMinX: 250, patrolMaxX: 490, speed: 95, hp: 1 },
      { x: 640, y: 210, sprite: 'plate', patrolMinX: 540, patrolMaxX: 860, speed: 125, hp: 1, flying: true },
      { x: 1010, y: GROUND_Y - 48, sprite: 'tteokbokki', patrolMinX: 980, patrolMaxX: 1210, speed: 104, hp: 2 },
      { x: 1510, y: GROUND_Y - 48, sprite: 'tteokbokki', patrolMinX: 1440, patrolMaxX: 1610, speed: 106, hp: 2 },
      { x: 1850, y: 215, sprite: 'plate', patrolMinX: 1680, patrolMaxX: 2040, speed: 138, hp: 1, flying: true },
      { x: 2240, y: GROUND_Y - 48, sprite: 'tteokbokki', patrolMinX: 2180, patrolMaxX: 2320, speed: 110, hp: 2 },
      { x: 2520, y: GROUND_Y - 48, sprite: 'tteokbokki', patrolMinX: 2440, patrolMaxX: 2600, speed: 100, hp: 1 },
      { x: 2940, y: 205, sprite: 'plate', patrolMinX: 2800, patrolMaxX: 3200, speed: 145, hp: 1, flying: true },
      { x: 3500, y: GROUND_Y - 48, sprite: 'tteokbokki', patrolMinX: 3420, patrolMaxX: 3720, speed: 112, hp: 2 },
    ],
    bossX: 3890,
    bossY: GROUND_Y - 96,
    bossSprite: 'boss_pot',
  };
}
