import { CharacterId, SkinId } from '../types';

export type SpriteFrameKey = 'idle0' | 'idle1' | 'walk0' | 'walk1' | 'jump' | 'attack' | 'hit' | 'victory';

export type EnemySpriteKey =
  | 'book'
  | 'homework'
  | 'cart'
  | 'snack'
  | 'plate'
  | 'tteokbokki'
  | 'boss_owl'
  | 'boss_barcode'
  | 'boss_pot'
  | 'dungeon_slime'
  | 'dungeon_dokkaebi'
  | 'dungeon_ghost'
  | 'dungeon_bat'
  | 'dungeon_wizard'
  | 'dungeon_dragon';

type Palette = Record<string, string>;

const BASE_PALETTE: Palette = {
  '.': '',
  K: '#30304A', // outline navy
  W: '#FFFDF8', // bright cream white
  S: '#FFE5D9', // soft highlight / belly
  P: '#FFB5B5', // blush / inner ear
  R: '#FF6B6B', // coral red
  D: '#C94C4C', // deep red
  Y: '#FFE58A', // butter yellow
  G: '#F5B935', // gold
  M: '#A8E6CF', // mint
  E: '#38A178', // deep mint
  B: '#A8D8FF', // sky blue
  U: '#5A9BE6', // deep blue
  N: '#3D5A80', // dark denim / navy blue
  L: '#C8B6FF', // lavender
  V: '#7A5FD6', // deep purple
  O: '#F4A261', // warm orange
  T: '#C97B3A', // brown / caramel
  H: '#8D5B3C', // dark brown
  C: '#D8DEE9', // silver / cool gray
  A: '#8B95A8', // slate gray
  F: '#FF9EBB', // bright pink
};

const CHAR_PALETTES: Record<CharacterId, { fur: string; furShade: string; ear: string; belly: string }> = {
  nabi: { fur: '#FFCB77', furShade: '#E09F3E', ear: '#FFB5B5', belly: '#FFF8E7' },
  tori: { fur: '#FFF5F7', furShade: '#E6CED4', ear: '#FFB5B5', belly: '#FFFFFF' },
  mungchi: { fur: '#D9A066', furShade: '#AD753E', ear: '#8D5B3C', belly: '#FFF1DB' },
  kongi: { fur: '#F3CFA0', furShade: '#D4A36A', ear: '#FFB5B5', belly: '#FFFDF6' },
};

const SKIN_COLORS: Record<SkinId, { shirt: string; accent: string; hat?: 'hanbok' | 'school' | 'chef' }> = {
  default: { shirt: '#FF8585', accent: '#FFE58A' },
  hanbok: { shirt: '#A8E6CF', accent: '#FFB5B5', hat: 'hanbok' },
  school: { shirt: '#4A6FA5', accent: '#FFF8E7', hat: 'school' },
  chef: { shirt: '#FFFFFF', accent: '#FF7F7F', hat: 'chef' },
};

// Base 16x16 body art using symbolic chars:
// 1 = fur, 2 = fur shade, 3 = inner ear / accent, 4 = belly, 5 = shirt, 6 = shirt accent, K = outline, P = blush
function buildCharGrid(charId: CharacterId, frame: SpriteFrameKey): string[] {
  const isStep = frame === 'walk1';
  const isJump = frame === 'jump';
  const isIdle1 = frame === 'idle1';
  const isAttack = frame === 'attack';
  const isVictory = frame === 'victory';

  const earRows: Record<CharacterId, string[]> = {
    nabi: [
      '..KK........KK..',
      '.K13K......K31K.',
      '.K11KKKKKKKK11K.',
    ],
    tori: [
      '...KK......KK...',
      '..K13K....K31K..',
      '..K13K....K31K..',
    ],
    mungchi: [
      '................',
      '..KKKKKKKKKKKK..',
      '.K2K11111111K2K.',
    ],
    kongi: [
      '................',
      '..KKK.KKKK.KKK..',
      '.K131K1111K131K.',
    ],
  };

  const headTop = isIdle1
    ? [
        '.K111111111111K.',
        '.K111111111111K.',
      ]
    : [
        '.K111111111111K.',
        '.K111111111111K.',
      ];

  const faceMid =
    frame === 'hit'
      ? [
          '.K1K1K1111K1K1K.',
          '.K11K114411K11K.',
          '.K1P111KK111P1K.',
        ]
      : isVictory
      ? [
          '.K1KK111111KK1K.',
          '.K111114411111K.',
          '.K1P11144111P1K.',
        ]
      : charId === 'kongi'
      ? [
          '.K11K111111K11K.',
          '.K11K114411K11K.',
          '.KPP144KK441PPK.',
        ]
      : [
          '.K11K111111K11K.',
          '.K11K114411K11K.',
          '.K1P111KK111P1K.',
        ];

  const chin = '.K211144441112K.';
  const scarf = '..KK66666666KK..';

  let torso: string[];
  if (isAttack) {
    torso = [
      '..K5555555566K..',
      '.K1K5555555KWWK.',
      '..K55555555KWWK.',
    ];
  } else if (isVictory) {
    torso = [
      'K1K555555555K1K.',
      '.KK555666555KK..',
      '..K555555555K...',
    ];
  } else if (isJump) {
    torso = [
      '.K1K5555555K1K..',
      '..K555666555K...',
      '..K555555555K...',
    ];
  } else if (isStep) {
    torso = [
      '..K555555555K...',
      '.K1K5566655K1K..',
      '..K555555555K...',
    ];
  } else {
    torso = [
      '..K555555555K...',
      '.K1K5555555K1K..',
      '..K555666555K...',
    ];
  }

  let legs: string[];
  if (isJump) {
    legs = [
      '...KK4K..K4KK...',
      '..K22K....K22K..',
      '...KK......KK...',
    ];
  } else if (isStep) {
    legs = [
      '..K1K.K..K.K1K..',
      '.K22K......K22K.',
      '..KK........KK..',
    ];
  } else if (isIdle1) {
    legs = [
      '...K22K..K22K...',
      '...K22K..K22K...',
      '...KKK....KKK...',
    ];
  } else {
    legs = [
      '...K11K..K11K...',
      '...K22K..K22K...',
      '...KKK....KKK...',
    ];
  }

  const ears = earRows[charId];
  // Combine to 16x16 (trim/shift slightly on idle1 for subtle breathing bob)
  const rows = [
    ...ears,
    headTop[0],
    ...faceMid,
    chin,
    scarf,
    ...torso,
    ...legs,
    '................',
  ];
  return rows.slice(0, 16);
}

const ENEMY_GRIDS: Record<EnemySpriteKey, string[]> = {
  book: [
    '................',
    '..KKKKKKKKKKKK..',
    '.KRRRRRRRRRRRWK.',
    '.KRDDRRRRRRRWWK.',
    '.KRRKWWKKWWRRWK.',
    '.KRRKWKKKWKRRWK.',
    '.KRRKWWKKWWRRWK.',
    '.KRRRRRKKRRRRWK.',
    '.KRRRRRRRRRRRWK.',
    '.KDDYYYYYYYYYWK.',
    '.KRRRRRRRRRRRWK.',
    '.KWWWWWWWWWWWWK.',
    '..KKKKKKKKKKKK..',
    '...K..K..K..K...',
    '..KK..K..K..KK..',
    '................',
  ],
  homework: [
    '................',
    '...KKKKKKKKKK...',
    '..KWWWWWWWWWWK..',
    '..KWCCCCCCCCWK..',
    '..KWWWWWWWWWWK..',
    '..KWKWW..WWKWK..',
    '..KWKKW..WKKWK..',
    '..KWPWWKKWWPWK..',
    '..KWRRRRRRRRWK..',
    '..KWWWWWWWWWWK..',
    '..KWCCCCCCCCWK..',
    '..KWWWWWWWWWWK..',
    '...KKWKKKWKKK...',
    '..K..K...K..K...',
    '.KK..KK.KK..KK..',
    '................',
  ],
  cart: [
    '................',
    'KK..............',
    '.KK..KKKKKKKKKK.',
    '..K.KCCCCCCCCCCK',
    '..KKCWWCWWCWWCCK',
    '...KCWWKWWKWWCCK',
    '...KCWWCWWCWWCCK',
    '...KCCCCCCCCCCCK',
    '....KRRRRRRRRRK.',
    '....KGGGGGGGGGK.',
    '.....KAAAAAAAK..',
    '....KKK.....KKK.',
    '...KYYYK...KYYYK',
    '...KKKKK...KKKKK',
    '................',
    '................',
  ],
  snack: [
    '................',
    '..K.K.KKKK.K.K..',
    '..KYYYYYYYYYYK..',
    '..KGOOOOOOOOGK..',
    '..KYYYYYYYYYYK..',
    '..KYKYYKKYYKYK..',
    '..KYKKY..YKKYK..',
    '..KYPYRRRRPYK...',
    '..KYYRWWWWWRYK..',
    '..KYYYYYYYYYYK..',
    '..KGOOOOOOOOGK..',
    '..KYYYYYYYYYYK..',
    '..K.K.KKKK.K.K..',
    '...K..K..K..K...',
    '..KK........KK..',
    '................',
  ],
  plate: [
    '................',
    '................',
    '................',
    '....KKKKKKKK....',
    '..KKWWWWWWWWKK..',
    '.KWBBBBBBBBBBWK.',
    '.KWBWWKWWKWWBWK.',
    '.KWBWKKWWKKWBWK.',
    '.KWBWWWWWWWWBWK.',
    '.KWBBBBBBBBBBWK.',
    '..KKCCCCCCCCKK..',
    '....KKKKKKKK....',
    '................',
    '................',
    '................',
    '................',
  ],
  tteokbokki: [
    '................',
    '.....KK..KK.....',
    '....KMMKKMMK....',
    '..KKRRRRRRRRKK..',
    '.KRRDDDDDDDDRRK.',
    '.KRRRRRWWWRRRRK.',
    '.KRRKWWKKWWKRRK.',
    '.KRRKWKKKWKKRRK.',
    '.KRRKWWWWWWKRRK.',
    '.KRRDDDDDDDDRRK.',
    '..KWWWWWWWWWWK..',
    '..KBBBBBBBBBBK..',
    '...KWWWWWWWWK...',
    '....KKKKKKKK....',
    '...K..K..K..K...',
    '................',
  ],
  boss_owl: [
    '....KK....KK....',
    '...KVVKKKKVVK...',
    '..KVVVVVVVVVVK..',
    '.KVVLLLLLLLLVVK.',
    '.KVLYYYYYYYYLVK.',
    'KVVLWKKWWKKWLTVK',
    'KVVLWKKWWKKWLVVK',
    'KVVLLLLGGLLLLVVK',
    'KVVLLLVGGVLLLVVK',
    '.KVVWWWWWWWWVVK.',
    '.KVVWLLWWLLWVVK.',
    '.KVVWWLLLLWWVVK.',
    '..KVVWWWWWWVVK..',
    '...KVVVVVVVVK...',
    '..KGGK....KGGK..',
    '..KKKK....KKKK..',
  ],
  boss_barcode: [
    '..KKKKKKKKKKKK..',
    '.KCCCCCCCCCCCCK.',
    '.KCWWKKWWKKWWCK.',
    '.KCWRRRRRRRRWCK.',
    '.KCCCCCCCCCCCCK.',
    'KKCWKKWKWKKWWCKK',
    'KACWKKWKWKKWWCAK',
    'KACWKKWKWKKWWCAK',
    'KACWWWWWWWWWWCAK',
    '.KCYYYYYYYYYYCK.',
    '.KCGGCCGGCCGGCK.',
    '.KCCCCCCCCCCCCK.',
    '..KAAAACCCCAAK..',
    '..KAAAK..KAAAK..',
    '.KRRRRK..KRRRRK.',
    '.KKKKKK..KKKKKK.',
  ],
  boss_pot: [
    '....KYY..YYK....',
    '...KWWYKKYWWK...',
    '....KKWWWWKK....',
    '..KKKKKKKKKKKK..',
    '.KRRRRRRRRRRRRK.',
    '.KRRYYYYYYYYRRK.',
    'KKRDKWWKKWWKDRKK',
    'KHKDKWKKKWKKDKHK',
    'KHKDDDDDDDDDDKHK',
    '.KHHHHHHHHHHHHK.',
    '.KHHCCCCCCCCNHK.',
    '.KHHCCCCCCCCNHK.',
    '..KHHHHHHHHHHK..',
    '...KAAK..KAAK...',
    '..KAAAK..KAAAK..',
    '..KKKKK..KKKKK..',
  ],
  dungeon_slime: [
    '................',
    '................',
    '.....KKKKKK.....',
    '...KKBBBBBBKK...',
    '..KBBWWWWBBBBK..',
    '.KBBWWBBBBBBBBK.',
    '.KBBBBBBBBBBBBK.',
    'KBBBKWWBBWWKBBBK',
    'KBBBKWWBBWWKBBBK',
    'KBBBPBBKKBBPBBBK',
    'KBBBBBBBBBBBBBBK',
    'KBBBUUUUUUUUBBBK',
    '.KBUUUUUUUUUUBK.',
    '..KKKKKKKKKKKK..',
    '................',
    '................',
  ],
  dungeon_dokkaebi: [
    '...KK......KK...',
    '..KYYK.KK.KYYK..',
    '..KYYKRRRRKYYK..',
    '.KRRRRRRRRRRRRK.',
    '.KRRRRRRRRRRRRK.',
    'KRRRKWWKKWWKRRRK',
    'KRRRKWWKKWWKRRRK',
    'KRRPRRWWWWWRRPRK',
    '.KRRRRWKKWRRRRK.',
    '.KDDDDDDDDDDDDK.',
    '..KTTYYYYYYTTK..',
    '..KTTTTTTTTTTK..',
    '...KRRK..KRRK...',
    '..KDDDK..KDDDK..',
    '..KKKKK..KKKKK..',
    '................',
  ],
  dungeon_ghost: [
    '................',
    '.....KKKKKK.....',
    '...KKLLLLLLKK...',
    '..KLLWWWWWWLLK..',
    '.KLLWWWWWWWWLLK.',
    '.KLLKWWLLWWKLLK.',
    '.KLLKWWLLWWKLLK.',
    '.KLLPWWKKWWPLLK.',
    '.KLLWWWWWWWWLLK.',
    '.KLLWWWWWWWWLLK.',
    '.KLLLLWWWWLLLLK.',
    '.KLLLLLLLLLLLLK.',
    '.KLLKLLKKLLKLLK.',
    '..KK..K..K..KK..',
    '................',
    '................',
  ],
  dungeon_bat: [
    '................',
    '................',
    'KK...KK..KK...KK',
    'KVK.KVVKKVVK.KVK',
    'KVVKVVVVVVVVKVVK',
    'KVVLVVYYYYVVL VVK'.replace(' ', ''),
    '.KVVVKWWKKWWKVV.',
    '.KVVVKWWKKWWKVV.',
    '..KVVVVRRVVVVVK.',
    '..KVVVVWWVVVVVK.',
    '...KVVVVVVVVVK..',
    '....KKKKKKKKK...',
    '.....K.....K....',
    '................',
    '................',
    '................',
  ],
  dungeon_wizard: [
    '.......KK.......',
    '......KMMK......',
    '.....KMEEMK.....',
    '....KMMYYMMK....',
    '...KMEEEEEEMK...',
    '.KKKKKKKKKKKKKK.',
    '..KMMMMMMMMMMK..',
    '..KMKWWWWWWKMK..',
    '..KMKWKWKWKKMK..',
    '..KMWPWWWWPWMWK.',
    '..KMMWWWWWWMMK..',
    '...KEEEEEEEEEK..',
    '...KEEYYYYYEEK..',
    '..KEEEMMMMEEEEK.',
    '..KKKKKKKKKKKKK.',
    '................',
  ],
  dungeon_dragon: [
    '..KK..KKKK..KK..',
    '.KYYKKOOOOKKYYK.',
    '.KOOORRRRRROOOK.',
    '..KRRKWWKWKRRK..',
    'KKKRRKWWKWKRRKKK',
    'KOORRRYYYYRRROOK',
    'KOODDRRRRRRDDOOK',
    '.KKDDRWWWWWRDKK.',
    '..KRRRRYYYYRRK..',
    '..KRRYYYYYYRRK..',
    '.KOORYYYYYYROOK.',
    '.KDDDRRRRRRDDDK.',
    '..KRRKYYYYKRRK..',
    '..KGGK....KGGK..',
    '..KKKK....KKKK..',
    '................',
  ],
};

const spriteCache = new Map<string, HTMLCanvasElement>();

export function getCharacterCanvas(
  charId: CharacterId,
  frame: SpriteFrameKey,
  skin: SkinId = 'default',
  scale = 4
): HTMLCanvasElement {
  const key = `char:${charId}:${frame}:${skin}:${scale}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 16 * scale;
  canvas.height = 16 * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const cp = CHAR_PALETTES[charId];
  const sp = SKIN_COLORS[skin];
  const grid = buildCharGrid(charId, frame);

  const localMap: Palette = {
    ...BASE_PALETTE,
    '1': cp.fur,
    '2': cp.furShade,
    '3': cp.ear,
    '4': cp.belly,
    '5': sp.shirt,
    '6': sp.accent,
  };

  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = localMap[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  // Skin accessories (pixel hat/ribbon!)
  if (sp.hat === 'chef') {
    ctx.fillStyle = '#30304A';
    ctx.fillRect(4 * scale, 0, 8 * scale, 1 * scale);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(4 * scale, 1 * scale, 8 * scale, 2 * scale);
    ctx.fillStyle = '#FFB5B5';
    ctx.fillRect(5 * scale, 2 * scale, 6 * scale, 1 * scale);
  } else if (sp.hat === 'hanbok') {
    // Traditional ribbon ornament on top right
    ctx.fillStyle = '#30304A';
    ctx.fillRect(6 * scale, 0, 4 * scale, 2 * scale);
    ctx.fillStyle = '#FF7F7F';
    ctx.fillRect(7 * scale, 0, 2 * scale, 2 * scale);
    ctx.fillStyle = '#FFE58A';
    ctx.fillRect(6 * scale, 1 * scale, 1 * scale, 1 * scale);
    ctx.fillRect(9 * scale, 1 * scale, 1 * scale, 1 * scale);
  } else if (sp.hat === 'school') {
    // Campus beret / headband
    ctx.fillStyle = '#30304A';
    ctx.fillRect(4 * scale, 1 * scale, 8 * scale, 2 * scale);
    ctx.fillStyle = '#4A6FA5';
    ctx.fillRect(5 * scale, 1 * scale, 6 * scale, 1 * scale);
    ctx.fillStyle = '#FFE58A';
    ctx.fillRect(7 * scale, 1 * scale, 2 * scale, 1 * scale);
  }

  // Cute spark on attack frame
  if (frame === 'attack') {
    ctx.fillStyle = '#FFE58A';
    ctx.fillRect(13 * scale, 6 * scale, 2 * scale, 4 * scale);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(14 * scale, 7 * scale, 1 * scale, 2 * scale);
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function getEnemyCanvas(spriteKey: EnemySpriteKey, scale = 4): HTMLCanvasElement {
  const key = `enemy:${spriteKey}:${scale}`;
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = 16 * scale;
  canvas.height = 16 * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  const grid = ENEMY_GRIDS[spriteKey];
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const color = BASE_PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

export function drawPixelCoin(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, frame: number) {
  const wScale = [1, 0.78, 0.5, 0.78][Math.floor(frame) % 4];
  const w = Math.max(4, size * wScale);
  const h = size;
  const cx = x + (size - w) / 2;

  ctx.fillStyle = '#30304A';
  ctx.fillRect(cx - 2, y, w + 4, h);
  ctx.fillRect(cx, y - 2, w, h + 4);

  ctx.fillStyle = '#F5B935';
  ctx.fillRect(cx, y, w, h);
  ctx.fillStyle = '#FFE58A';
  ctx.fillRect(cx + 2, y + 2, Math.max(2, w - 4), Math.max(2, h - 6));
  if (w > 8) {
    ctx.fillStyle = '#FFFDF6';
    ctx.fillRect(cx + 3, y + 3, 2, 4);
  }
}

export function drawPixelHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  const p = size / 8;
  const map = [
    '.KK..KK.',
    'KRRKKRRK',
    'KWRRRRRK',
    'KRRRRRRK',
    '.KRRRRK.',
    '..KRRK..',
    '...KK...',
    '........',
  ];
  for (let r = 0; r < map.length; r++) {
    for (let c = 0; c < map[r].length; c++) {
      const ch = map[r][c];
      if (ch === '.') continue;
      ctx.fillStyle = ch === 'K' ? '#30304A' : ch === 'W' ? '#FFE5E5' : '#FF7F7F';
      ctx.fillRect(x + c * p, y + r * p, Math.ceil(p), Math.ceil(p));
    }
  }
}
