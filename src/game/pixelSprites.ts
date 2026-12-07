import {
  AnimalType,
  CROPS,
  CharacterActionType,
  ConstructionAnimEvent,
  CropId,
  GroveType,
  MachineType,
  PlotActionEffect,
  ProductId,
} from '../types';
import { GroundTileType, PropType, TILE_PX } from './worldMap';

// ============================================================================
// MOTOR DE PIXEL ART 32-BIT (Tiles nativos 32x32, paletas hue-shifted 5-6 tons,
// dithering Bayer retrô, contornos cromáticos seletivos e alta riqueza de pixels)
// ============================================================================

const INK = '#1a0f0c'; // Contorno principal escuro quente 32-bit

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(w), Math.ceil(h));
}

function drawMatrix(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  rows: string[],
  palette: Record<string, string>,
  pixelSize = 1,
  flipX = false
) {
  const height = rows.length;
  const width = rows[0]?.length || 0;
  for (let r = 0; r < height; r++) {
    const line = rows[r];
    for (let c = 0; c < width; c++) {
      const ch = line[c];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      const drawC = flipX ? width - 1 - c : c;
      ctx.fillStyle = col;
      ctx.fillRect(
        Math.floor(ox + drawC * pixelSize),
        Math.floor(oy + r * pixelSize),
        pixelSize,
        pixelSize
      );
    }
  }
}

function shadeHex(hex: string, factor: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, Math.round(((num >> 16) & 0xff) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(((num >> 8) & 0xff) * factor)));
  const b = Math.min(255, Math.max(0, Math.round((num & 0xff) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

// ============================================================================
// 1. TERRENO 32-BIT (32x32 pixels por tile com dithering, folhinhas e bordas)
// ============================================================================

export function drawGroundTile(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  type: GroundTileType,
  noise: number,
  tiles: GroundTileType[][],
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;

  if (type === 'grass') {
    px(ctx, ox, oy, 32, 32, '#5db52c');
    // Textura sutil 32-bit em mosaico de luz/sombra
    if ((tx + ty) % 2 === 0) {
      px(ctx, ox, oy, 32, 16, '#62bc2f');
    }
    if (noise > 0.7) {
      // Tufo de capim detalhado 32-bit
      px(ctx, ox + 5, oy + 8, 2, 4, '#3d8519');
      px(ctx, ox + 7, oy + 6, 2, 6, '#48991d');
      px(ctx, ox + 9, oy + 9, 2, 3, '#7ce03c');
      px(ctx, ox + 20, oy + 22, 2, 4, '#3d8519');
      px(ctx, ox + 22, oy + 20, 2, 5, '#86e846');
    } else if (noise < 0.28) {
      // Trevos e micro-folhas pixeladas
      px(ctx, ox + 8, oy + 14, 3, 2, '#7ce03c');
      px(ctx, ox + 9, oy + 13, 1, 4, '#95f054');
      px(ctx, ox + 23, oy + 7, 2, 3, '#418a1a');
      px(ctx, ox + 25, oy + 8, 2, 2, '#78db39');
    } else {
      px(ctx, ox + 14, oy + 11, 3, 2, '#78db39');
      px(ctx, ox + 6, oy + 24, 2, 3, '#46941c');
      px(ctx, ox + 25, oy + 20, 3, 2, '#46941c');
    }

    // Borda dentada 32-bit com dithering sobre a terra dourada
    const south = tiles[ty + 1]?.[tx];
    if (south === 'dirt' || south === 'path') {
      px(ctx, ox, oy + 27, 32, 2, '#448f1b');
      px(ctx, ox, oy + 29, 32, 2, '#2d6310');
      px(ctx, ox, oy + 31, 32, 1, '#a8701e');
      for (let gx = 2; gx < 30; gx += 7) {
        px(ctx, ox + gx, oy + 29, 3, 2, '#5db52c');
        px(ctx, ox + gx + 1, oy + 31, 1, 1, '#2d6310');
      }
    }
  } else if (type === 'dirt') {
    // Terra dourada quente 32-bit com micro-pedrinhas e sombreamento
    px(ctx, ox, oy, 32, 32, '#e4a53b');
    if (noise > 0.72) {
      px(ctx, ox + 6, oy + 9, 4, 2, '#c48322');
      px(ctx, ox + 6, oy + 8, 3, 2, '#f5c767');
      px(ctx, ox + 22, oy + 23, 3, 2, '#bd7c1d');
      px(ctx, ox + 22, oy + 22, 2, 1, '#f7cf77');
    } else if (noise < 0.25) {
      px(ctx, ox + 12, oy + 19, 4, 2, '#c98826');
      px(ctx, ox + 24, oy + 6, 3, 2, '#f2c15e');
      px(ctx, ox + 25, oy + 8, 2, 1, '#bd7c1d');
    } else {
      px(ctx, ox + 8, oy + 22, 2, 2, '#c98826');
      px(ctx, ox + 19, oy + 10, 3, 1, '#f2c15e');
      px(ctx, ox + 15, oy + 26, 2, 1, '#b8761b');
    }

    const north = tiles[ty - 1]?.[tx];
    if (north === 'grass') {
      px(ctx, ox, oy, 32, 2, '#c48422');
      for (let dx = 0; dx < 32; dx += 4) {
        px(ctx, ox + dx, oy + 2, 2, 1, '#d1922c');
      }
    }
  } else if (type === 'path') {
    // Estrada de terra batida com pedras de calçamento 32-bit
    px(ctx, ox, oy, 32, 32, '#c4802b');
    px(ctx, ox + 2, oy + 2, 28, 28, '#d9963c');
    // Pedras arredondadas em pixel art
    const stones = [
      { sx: 5, sy: 6, sw: 7, sh: 4 },
      { sx: 18, sy: 5, sw: 8, sh: 5 },
      { sx: 8, sy: 18, sw: 9, sh: 5 },
      { sx: 21, sy: 20, sw: 6, sh: 4 },
    ];
    stones.forEach((s, idx) => {
      if ((idx + Math.floor(noise * 4)) % 2 === 0) {
        px(ctx, ox + s.sx, oy + s.sy + 1, s.sw, s.sh, '#ad6a1c');
        px(ctx, ox + s.sx, oy + s.sy, s.sw - 1, s.sh - 1, '#eab159');
        px(ctx, ox + s.sx + 1, oy + s.sy, s.sw - 3, 1, '#f7ce83');
      }
    });
  } else if (type === 'water') {
    // Água cristalina 32-bit com reflexo animado em camadas
    px(ctx, ox, oy, 32, 32, '#2487bf');
    px(ctx, ox, oy + 16, 32, 16, '#1f7cb3');

    const north = tiles[ty - 1]?.[tx];
    if (north && north !== 'water' && north !== 'bridge') {
      px(ctx, ox, oy, 32, 2, '#5c3b19');
      px(ctx, ox, oy + 2, 32, 3, '#175a85');
      px(ctx, ox, oy + 5, 32, 2, '#1d6f9e');
      for (let fx = 2; fx < 30; fx += 6) {
        px(ctx, ox + fx, oy + 5, 3, 1, '#85d9fa');
      }
    }

    const wave = Math.floor((timeSec * 4 + tx * 3 + ty * 2) % 16);
    px(ctx, ox + 4 + (wave % 8), oy + 10, 7, 2, '#5bc0eb');
    px(ctx, ox + 6 + (wave % 8), oy + 10, 3, 1, '#b8ecff');
    px(ctx, ox + 16 - (wave % 7), oy + 22, 9, 2, '#4db3e3');
    px(ctx, ox + 19 - (wave % 7), oy + 22, 4, 1, '#9de3ff');
  } else if (type === 'bridge') {
    px(ctx, ox, oy, 32, 32, '#2283ba');
    px(ctx, ox + 2, oy, 28, 32, '#154b6e'); // sombra na água
    px(ctx, ox + 3, oy, 26, 32, INK);
    for (let py = 1; py < 32; py += 6) {
      px(ctx, ox + 4, oy + py, 24, 5, '#b86f30');
      px(ctx, ox + 4, oy + py, 24, 2, '#d99148');
      px(ctx, ox + 4, oy + py + 4, 24, 1, '#82491b');
      // Pregos pixelados
      px(ctx, ox + 6, oy + py + 2, 1, 1, '#3b1e0a');
      px(ctx, ox + 25, oy + py + 2, 1, 1, '#3b1e0a');
    }
    // Corrimãos 32-bit
    px(ctx, ox + 2, oy, 4, 32, INK);
    px(ctx, ox + 3, oy, 2, 32, '#8c4c1c');
    px(ctx, ox + 26, oy, 4, 32, INK);
    px(ctx, ox + 27, oy, 2, 32, '#8c4c1c');
  }
}

// ============================================================================
// 2. CANTEIROS & 8 CULTURAS EM PIXEL ART 32-BIT (24x24 / 28x28 detalhado)
// ============================================================================

// Cenoura 32-bit (16x18) proporcional ao canteiro 32x32 e aos animais
const CARROT_32 = [
  '...KKKK..KKKK...',
  '..KGGLLKKLLGGK..',
  '.KGGLLLKKLLLGGK.',
  '.KGGGGGGGGGGGGK.',
  '..KGGggKKggGGK..',
  '...KKGggggGKK...',
  '....KKOOOOOK....',
  '...KOOllOOOOK...',
  '..KOOlWlOOOODK..',
  '..KOOllOOOOODK..',
  '...KOOOOOOOODK..',
  '...KOOODDOOODK..',
  '....KOOOOOODK...',
  '....KOODDOODK...',
  '.....KOOOODK....',
  '......KOODK.....',
  '.......KDK......',
  '........K.......',
];

const LETTUCE_32 = [
  '......KKKKKKKK......',
  '....KKGLLLLLLGKK....',
  '...KGLWLLLLLLGGGK...',
  '..KGGLLGGGGGGLLGGK..',
  '.KGGLGGLLLLLLGGLGGK.',
  '.KGGGGLLWWWWLLGGGGK.',
  '.KGGDGGLLLLLLGGDGGK.',
  '.KGGDDGGGGGGGGDDGGK.',
  '..KGGDDDGGGGDDDGGK..',
  '...KKDDDDDDDDDDKK...',
  '.....KKKKKKKKKK.....',
];

const WHEAT_32 = [
  '...KKK....KKK....KKK...',
  '..KLYYK..KLYYK..KLYYK..',
  '.KLLYYYK.KLWYYK.KLLYYK.',
  '.KYYYYDK.KLYYDK.KYYYYK.',
  '.KLYYDDK.KYYYDK.KLYYDK.',
  '..KYDDK..KYDDK..KYDDK..',
  '..KYYDK..KYYDK..KYYDK..',
  '...KDDK...KDDK...KDDK..',
  '...KYDK...KYDK...KYDK..',
  '...KDDK...KDDK...KDDK..',
  '....KDK...KDK...KDK....',
  '....KDK..KDKDK..KDK....',
  '.....KDK.KDDDK.KDK.....',
  '......KKKKKKKKKKK......',
];

const CORN_32 = [
  '.......KKKKKK.......',
  '......KGGLLGGK......',
  '..KKK.KGGGGGGK.KKK..',
  '.KGGLKKYYYYYYKKLGGK.',
  '.KGGLLKYyWWYYKLLGGK.',
  '..KGGGKYYYYYYKGGGK..',
  '...KKGKYyYYYYKGKK...',
  '....KKKYYddYYKKK....',
  '..KKGGKGGGGGGKGGKK..',
  '.KGLLGKGGGGGGKGLLGK.',
  '..KGGDKGGDDGGKDGGK..',
  '...KKK.KGDDGK.KKK...',
  '.......KDDDDK.......',
  '........KKKK........',
];

const TOMATO_32 = [
  '............KKKK....',
  '.....KKKKKKKTTBK....',
  '...KKGGLLGGGTTBK....',
  '..KGGLLGGGGgTTBK....',
  '.KGKKRRRRKKGTTBK....',
  '.KGKRWrrRRKGTTBK....',
  '.KGKRRRRDRKGTTBK....',
  '..KKKRRRRKKGTTBK....',
  '..KRRKKKKRRKTTBK....',
  '.KRWrRKKRWrRTTBK....',
  '.KRRRDRKRRRDBTBK....',
  '..KRRDK.KRRDTTBK....',
  '...KKK...KKKKKKK....',
];

const STRAWBERRY_32 = [
  '....KKKKKKKKKKKK....',
  '..KKGGLLGGGGLLGGKK..',
  '.KGGLLGGGGGGGGLLGGK.',
  '.KGGGGKKGGGGKKGGGGK.',
  '.KGGGKRRKKKKRRKGGGK.',
  '.KGGKRWYRRRRWYRKGGK.',
  '..KKKRRRRDDRRRRDKK..',
  '...KRRKKKKKKKRRK....',
  '..KRWYRKK.KKRWYRK...',
  '..KRRRDRK.KRRRDRK...',
  '...KRRDK...KRRDK....',
  '....KKK.....KKK.....',
];

const PUMPKIN_32 = [
  '........KKKK........',
  '.......KGGgGK.......',
  '.......KGGssK.......',
  '....KKKKKKKKKKKK....',
  '..KKOOOKLLLLKOOOKK..',
  '.KOOODKOOLWLLKDOOOK.',
  '.KOOOOKOOOOOOKOOOOK.',
  'KOOODKOOOOOOOOOKDOOK',
  'KOOOOKOOOLOOOOOKOOOK',
  'KOOODKOOOOOOOOOKDOOK',
  '.KOOODKOOOOOOKDOOOK.',
  '..KDDDKDDDDDDKDDDK..',
  '....KKKKKKKKKKKK....',
];

const SUNFLOWER_32 = [
  '.....KKKKKKKK.....',
  '...KKYYLLLLYYKK...',
  '..KYYLLKKKKLLYYK..',
  '.KYYLKKBBBBKKLYYK.',
  '.KYYKBBbbBBBBKYYK.',
  '.KYYKBBBBDBBBKYYK.',
  '.KYYKBBBDDDBBKYYK.',
  '..KYYKKBBBBKKYYK..',
  '...KKYYYYYYYYKK...',
  '.....KKKGGKKK.....',
  '..KKKGG.KGG.GGKKK.',
  '..KGGggKKGGKKggGGK',
  '...KKssK.KG.KssKK.',
  '........KGGK......',
  '.........KK.......',
];

export function drawFarmPlot(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  unlocked: boolean,
  cropId: CropId | null,
  growthProgress: number,
  isWatered: boolean,
  fertilized: boolean,
  timeSec: number,
  fertility = 100
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;

  if (!unlocked) {
    // Terreno selvagem 32-bit bloqueado
    px(ctx, ox + 2, oy + 2, 28, 28, '#b87d24');
    px(ctx, ox + 4, oy + 4, 24, 24, '#6ab32e');
    px(ctx, ox + 7, oy + 9, 4, 5, '#3e8216');
    px(ctx, ox + 9, oy + 8, 2, 4, '#84de3c');
    px(ctx, ox + 19, oy + 17, 5, 5, '#3e8216');
    px(ctx, ox + 21, oy + 16, 2, 4, '#84de3c');
    return;
  }

  // Canteiro de terra arada 32-bit com chanfro, sulcos profundos e grãos de terra
  const isHighFertility = fertility >= 110;
  const isLowFertility = fertility <= 78;
  const border = isWatered ? '#2b1508' : '#573018';
  const base = isWatered
    ? isHighFertility
      ? '#3f200d'
      : '#522c14'
    : isHighFertility
    ? '#75411f'
    : isLowFertility
    ? '#a66d46'
    : '#8c522b';
  const groove = isWatered ? '#3b1d0b' : '#6e3d1c';
  const ridge = isWatered ? '#693c1e' : '#ab6a3e';
  const spec = isWatered ? '#7d4a26' : '#c4804f';

  px(ctx, ox + 1, oy + 2, 30, 28, border);
  px(ctx, ox + 2, oy + 1, 28, 30, border);
  px(ctx, ox + 3, oy + 3, 26, 26, base);

  // 4 sulcos detalhados 32-bit
  for (const fy of [6, 12, 18, 24]) {
    px(ctx, ox + 5, oy + fy, 22, 2, groove);
    px(ctx, ox + 5, oy + fy + 2, 22, 2, ridge);
    px(ctx, ox + 7, oy + fy + 2, 6, 1, spec);
    px(ctx, ox + 18, oy + fy + 2, 5, 1, spec);
  }

  // Húmus fértil (Rotação de Safra / Fertilidade alta >= 110%)
  if (isHighFertility) {
    px(ctx, ox + 7, oy + 5, 2, 1, '#4ade80');
    px(ctx, ox + 22, oy + 22, 2, 1, '#86efac');
  }

  // Pontinhos de umidade se regado
  if (isWatered) {
    px(ctx, ox + 6, oy + 5, 2, 1, '#7dd3fc');
    px(ctx, ox + 23, oy + 17, 2, 1, '#38bdf8');
  }

  // Cristais brilhantes de Adubo Super Safra
  if (fertilized) {
    px(ctx, ox + 5, oy + 5, 2, 2, '#facc15');
    px(ctx, ox + 6, oy + 5, 1, 1, '#ffffff');
    px(ctx, ox + 24, oy + 11, 2, 2, '#fde047');
    px(ctx, ox + 9, oy + 23, 2, 2, '#facc15');
  }

  if (!cropId) return;

  draw32BitCrop(ctx, ox, oy, cropId, growthProgress, timeSec);
}

function draw32BitCrop(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  cropId: CropId,
  progress: number,
  timeSec: number
) {
  const stage = progress >= 100 ? 3 : progress >= 60 ? 2 : progress >= 20 ? 1 : 0;

  // Sombra ambiente pixelada na terra
  px(ctx, ox + 9, oy + 24, 14, 3, 'rgba(20, 10, 5, 0.35)');

  if (stage === 0) {
    // Sementes + brotinho 32-bit
    drawMatrix(
      ctx,
      ox + 8,
      oy + 12,
      [
        '...KKK..KKK...',
        '..KLLGKKGLLK..',
        '..KGGGKKGGGK..',
        '...KKGDDGKK...',
        '.....KDDK.....',
        '.KK..KDDK..KK.',
        'KYYK..KK..KYYK',
        'KDDK......KDDK',
        '.KK........KK.',
      ],
      { K: INK, L: '#92f046', G: '#4cb820', D: '#276b11', Y: '#f2ca6d' }
    );
    return;
  }

  if (stage === 1) {
    drawMatrix(
      ctx,
      ox + 7,
      oy + 9,
      [
        '..KKKK..KKKK..',
        '.KGLLGKKGLLGK.',
        'KGGLLGKKGLLGGK',
        'KGGGGGGGGGGGGK',
        '.KKGDDGGDDGKK.',
        '...KKGDDGKK...',
        '.....KDDK.....',
        '.....KDDK.....',
        '.....KKKK.....',
      ],
      { K: INK, L: '#8ef043', G: '#46b51d', D: '#246b0e' }
    );
    return;
  }

  if (stage === 2) {
    drawMatrix(
      ctx,
      ox + 6,
      oy + 7,
      [
        '....KKK..KKK....',
        '..KKGLLKKLLGKK..',
        '.KGLLGGGGGGLLGK.',
        'KGGGGLLLLLLGGGGK',
        'KGGGLLGGGGLLGGGK',
        '.KGGDDGGGGDDGGK.',
        '..KKDDDDDDDDKK..',
        '.....KDDDDK.....',
        '......KKKK......',
      ],
      { K: INK, L: '#92f046', G: '#42b01b', D: '#22660d' }
    );
    return;
  }

  const bob = Math.floor(timeSec * 3.5 + ox) % 2 === 0 ? 0 : -1;

  switch (cropId) {
    case 'carrot':
      drawMatrix(ctx, ox + 8, oy + 8 + bob, CARROT_32, {
        K: INK,
        G: '#358c1b',
        L: '#78e038',
        g: '#1e5c0e',
        D: '#b8430b',
        O: '#f2781d',
        l: '#ffa84c',
        W: '#ffe0a8',
      });
      break;
    case 'lettuce':
      drawMatrix(ctx, ox + 6, oy + 12 + bob, LETTUCE_32, {
        K: INK,
        W: '#e2ffab',
        L: '#98eb46',
        G: '#4cb820',
        D: '#246b0f',
      });
      break;
    case 'wheat':
      drawMatrix(ctx, ox + 5, oy + 10 + bob, WHEAT_32, {
        K: INK,
        W: '#ffffff',
        L: '#fff282',
        Y: '#f2be22',
        D: '#a86f0e',
      });
      break;
    case 'corn':
      drawMatrix(ctx, ox + 6, oy + 9 + bob, CORN_32, {
        K: INK,
        W: '#fffce0',
        L: '#85e038',
        G: '#3ea31a',
        D: '#24660d',
        Y: '#f5c527',
        y: '#fff275',
        d: '#c27803',
      });
      break;
    case 'tomato':
      drawMatrix(ctx, ox + 6, oy + 10 + bob, TOMATO_32, {
        K: INK,
        W: '#ffd1d1',
        r: '#ff6b6b',
        L: '#6bd12e',
        G: '#338c17',
        g: '#1f5e0f',
        R: '#e32b2b',
        D: '#9c1616',
        T: '#9c5a24',
        B: '#6e3a16',
      });
      break;
    case 'strawberry':
      drawMatrix(ctx, ox + 6, oy + 11 + bob, STRAWBERRY_32, {
        K: INK,
        W: '#ffe4e6',
        L: '#72db35',
        G: '#288515',
        R: '#e8254f',
        D: '#9c1130',
        Y: '#fef08a',
      });
      break;
    case 'pumpkin':
      drawMatrix(ctx, ox + 6, oy + 10 + bob, PUMPKIN_32, {
        K: INK,
        W: '#ffedd5',
        G: '#367d16',
        g: '#6bd12e',
        s: '#1f540b',
        L: '#ffb057',
        O: '#eb6c17',
        D: '#9c3408',
      });
      break;
    case 'sunflower':
      drawMatrix(ctx, ox + 7, oy + 8 + bob, SUNFLOWER_32, {
        K: INK,
        L: '#fef08a',
        Y: '#facc15',
        B: '#7a4114',
        b: '#a86428',
        D: '#4a2408',
        G: '#3ea31a',
        g: '#78e038',
        s: '#21610e',
      });
      break;
  }

  // Brilho especular 32-bit pulsante para colheita pronta!
  if (Math.floor(timeSec * 4 + ox) % 2 === 0) {
    px(ctx, ox + 25, oy + 4, 2, 6, '#fef08a');
    px(ctx, ox + 23, oy + 6, 6, 2, '#fef08a');
    px(ctx, ox + 25, oy + 6, 2, 2, '#ffffff');
  }
}

// ============================================================================
// 3. FAZENDEIRO 32-BIT (24x30 PIXELS! Alta definição retrô fiel à referência)
// ============================================================================

export const FARMER_32_IDLE = [
  '.......KKKKKKKK.........',
  '......KHHLLLLHHK........',
  '.....KHLLHHHHHHHK.......',
  '.....KHHHHHHHHDDK.......',
  '....KHHDDDDDDDDHHK......',
  '..KKKHHHHHHHHHHHHKKK....',
  '.KHHHLLLLHHHHHHHHDDDK...',
  'KDDDDDDDDDDDDDDDDDDDDK..',
  '.KKKKhSSSSSSSSSShKKKK...',
  '....KhhSSSSSSSSSSK...KKK',
  '....KhhSSKSSSSKSSK..KWIK',
  '....KhhSSKSSSSKSSK..KWiK',
  '.....KSSSKSSSSKSSK..KWKK',
  '.....KSScSSSSSScSK..KWK.',
  '......KSSSSSSSSSK...KWK.',
  '....KKKBBBBBBBBKKK..KWK.',
  '...KRRRBBRRRRBBBRRK.KWK.',
  '..KRrrRBBRrRRBBrrRRKKWK.',
  '..KRRRKBGbbbbGBKRRKKKWK.',
  '..KRReKBBBBBBBBKPPKKKWK.',
  '..KPPPKBBbBBbBBKPPK.KWK.',
  '..KPPPKBBbbbbBBKPPK.KWK.',
  '...KKKKBBBBBBBBKKKK.KWK.',
  '.....KKBBBKKBBBKK...KWK.',
  '.....KBBBBKKBBBBK...KWK.',
  '.....KBBBbKKbBBBK...KWK.',
  '.....KTTTtKKtTTTK..KKWK.',
  '.....KTTTTKKTTTTK..KIIK.',
  '.....KKKKKKKKKKKK..KiiK.',
  '...................KKKK.',
];

const FARMER_32_STEP_A = [
  '.......KKKKKKKK.........',
  '......KHHLLLLHHK........',
  '.....KHLLHHHHHHHK.......',
  '.....KHHHHHHHHDDK.......',
  '....KHHDDDDDDDDHHK......',
  '..KKKHHHHHHHHHHHHKKK....',
  '.KHHHLLLLHHHHHHHHDDDK...',
  'KDDDDDDDDDDDDDDDDDDDDK..',
  '.KKKKhSSSSSSSSSShKKKK...',
  '....KhhSSSSSSSSSSK...KKK',
  '....KhhSSKSSSSKSSK..KWIK',
  '....KhhSSKSSSSKSSK..KWiK',
  '.....KSSSKSSSSKSSK..KWKK',
  '.....KSScSSSSSScSK..KWK.',
  '......KSSSSSSSSSK...KWK.',
  '....KKKBBBBBBBBKKK..KWK.',
  '...KRRRBBRRRRBBBRRK.KWK.',
  '..KRrrRBBRrRRBBrrRRKKWK.',
  '..KRRRKBGbbbbGBKRRKKKWK.',
  '..KRReKBBBBBBBBKPPKKKWK.',
  '..KPPPKBBbBBbBBKPPK.KWK.',
  '..KPPPKBBbbbbBBKPPK.KWK.',
  '...KKKKBBBBBBBBKKKK.KWK.',
  '....KKBBBBKKBBBKK...KWK.',
  '....KBBBBK.KBBBBK...KWK.',
  '....KTTTtK.KbBBBK...KWK.',
  '....KTTTTK.KtTTTK..KKWK.',
  '....KKKKKK..KTTTK..KIIK.',
  '............KKKKK..KiiK.',
  '...................KKKK.',
];

const FARMER_32_STEP_B = [
  '.......KKKKKKKK.........',
  '......KHHLLLLHHK........',
  '.....KHLLHHHHHHHK.......',
  '.....KHHHHHHHHDDK.......',
  '....KHHDDDDDDDDHHK......',
  '..KKKHHHHHHHHHHHHKKK....',
  '.KHHHLLLLHHHHHHHHDDDK...',
  'KDDDDDDDDDDDDDDDDDDDDK..',
  '.KKKKhSSSSSSSSSShKKKK...',
  '....KhhSSSSSSSSSSK...KKK',
  '....KhhSSKSSSSKSSK..KWIK',
  '....KhhSSKSSSSKSSK..KWiK',
  '.....KSSSKSSSSKSSK..KWKK',
  '.....KSScSSSSSScSK..KWK.',
  '......KSSSSSSSSSK...KWK.',
  '....KKKBBBBBBBBKKK..KWK.',
  '...KRRRBBRRRRBBBRRK.KWK.',
  '..KRrrRBBRrRRBBrrRRKKWK.',
  '..KRRRKBGbbbbGBKRRKKKWK.',
  '..KRReKBBBBBBBBKPPKKKWK.',
  '..KPPPKBBbBBbBBKPPK.KWK.',
  '..KPPPKBBbbbbBBKPPK.KWK.',
  '...KKKKBBBBBBBBKKKK.KWK.',
  '.....KKBBBKKBBBBKK..KWK.',
  '.....KBBBBK.KBBBBK..KWK.',
  '.....KBBBbK.KTTTTK..KWK.',
  '.....KTTTtK.KKKKKK.KKWK.',
  '.....KTTTTK........KIIK.',
  '.....KKKKKK........KiiK.',
  '...................KKKK.',
];

const FARMER_32_BACK = [
  '.......KKKKKKKK.........',
  '......KHHLLLLHHK........',
  '.....KHLLHHHHHHHK.......',
  '.....KHHHHHHHHDDK.......',
  '....KHHDDDDDDDDHHK......',
  '..KKKHHHHHHHHHHHHKKK....',
  '.KHHHLLLLHHHHHHHHDDDK...',
  'KDDDDDDDDDDDDDDDDDDDDK..',
  '.KKKKhhhhhhhhhhhhKKKK...',
  '....KhhhhhhhhhhhhK...KKK',
  '....KhhhhhhhhhhhhK..KWIK',
  '....KhhhhhhhhhhhhK..KWiK',
  '.....KhhhhhhhhhhK...KWKK',
  '.....KhhhSSSShhhK...KWK.',
  '......KSSSSSSSSK....KWK.',
  '....KKKBBBBBBBBKKK..KWK.',
  '...KRRRBBBBBBBBRRRK.KWK.',
  '..KRrrRBBBBBBBBRrrRKKWK.',
  '..KRRRKBBBBBBBBKRRKKKWK.',
  '..KRReKBBBBBBBBKPPKKKWK.',
  '..KPPPKBBBBBBBBKPPK.KWK.',
  '..KPPPKBBbbbbBBKPPK.KWK.',
  '...KKKKBBBBBBBBKKKK.KWK.',
  '.....KKBBBKKBBBKK...KWK.',
  '.....KBBBBKKBBBBK...KWK.',
  '.....KBBBbKKbBBBK...KWK.',
  '.....KTTTtKKtTTTK..KKWK.',
  '.....KTTTTKKTTTTK..KIIK.',
  '.....KKKKKKKKKKKK..KiiK.',
  '...................KKKK.',
];

export function getFarmer32Palette(
  shirtColor: string,
  overallColor: string,
  hatColor = '#d49a42',
  skinColor = '#f7c6a0'
): Record<string, string> {
  return {
    K: INK,
    H: hatColor,
    L: shadeHex(hatColor, 1.24),
    D: shadeHex(hatColor, 0.68),
    h: '#6e3f22',
    S: skinColor,
    c: shadeHex(skinColor, 0.91), // bochechas sutis 32-bit
    P: shadeHex(skinColor, 0.84),
    R: shirtColor,
    r: shadeHex(shirtColor, 1.25),
    e: shadeHex(shirtColor, 0.72),
    B: overallColor,
    b: shadeHex(overallColor, 0.72),
    G: '#facc15',
    T: '#6e3b1c',
    t: '#47220d',
    W: '#8c5024',
    I: '#94a3b8',
    i: '#e2e8f0',
  };
}

export function drawPixelFarmer(
  ctx: CanvasRenderingContext2D,
  worldPxX: number,
  worldPxY: number,
  shirtColor: string,
  overallColor: string,
  hatColor: string,
  isMoving: boolean,
  dir: 'down' | 'up' | 'left' | 'right',
  timeSec: number,
  nameLabel?: string,
  actionType: CharacterActionType = 'idle',
  actionLabel?: string,
  skinColor = '#f7c6a0',
  isSleepy = false
) {
  const isPerformingAction =
    actionType !== 'idle' && actionType !== 'walk';
  const walkPhase = Math.floor(timeSec * (isPerformingAction ? 14 : 9)) % 4;
  const rows =
    dir === 'up' && !isPerformingAction
      ? FARMER_32_BACK
      : !isMoving && !isPerformingAction
      ? FARMER_32_IDLE
      : walkPhase === 1
      ? FARMER_32_STEP_A
      : walkPhase === 3
      ? FARMER_32_STEP_B
      : FARMER_32_IDLE;

  const actionBob = isPerformingAction
    ? Math.floor(Math.sin(timeSec * 18) * 2.2)
    : 0;
  const breathe = !isMoving && !isPerformingAction && Math.floor(timeSec * 2) % 2 === 1 ? -1 : 0;
  const ox = Math.round(worldPxX - 12);
  const oy = Math.round(worldPxY - 26 + breathe + actionBob);

  // Sombra oval pixelada 32-bit
  px(ctx, ox + 4, oy + 27 - breathe - actionBob, 14, 4, 'rgba(20, 12, 8, 0.35)');
  px(ctx, ox + 6, oy + 26 - breathe - actionBob, 10, 6, 'rgba(20, 12, 8, 0.22)');

  drawMatrix(
    ctx,
    ox,
    oy,
    rows,
    getFarmer32Palette(shirtColor, overallColor, hatColor, skinColor),
    1,
    dir === 'left'
  );

  // Partículas pixeladas "Zzz" subindo quando o fazendeiro está com sono
  if (isSleepy) {
    const zRise = (timeSec * 10) % 10;
    const zx = Math.round(worldPxX + 10);
    const zy = Math.round(oy + 2 - zRise);
    ctx.save();
    ctx.font = 'bold 8px "Pixelify Sans", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#1e1b4b';
    ctx.fillText('z', zx + 1, zy + 1);
    ctx.fillStyle = '#fef08a';
    ctx.fillText('z', zx, zy);
    ctx.font = 'bold 10px "Pixelify Sans", monospace';
    ctx.fillStyle = '#1e1b4b';
    ctx.fillText('Z', zx + 5, zy - 4);
    ctx.fillStyle = '#a5b4fc';
    ctx.fillText('Z', zx + 4, zy - 5);
    ctx.restore();
  }

  // Animação de Ferramenta & Partículas 32-Bit na mão do Fazendeiro / Funcionário!
  if (isPerformingAction) {
    const sideOffset = dir === 'left' ? -10 : 12;
    const tx = Math.round(worldPxX + sideOffset);
    const ty = Math.round(oy + 12 + Math.sin(timeSec * 20) * 3);

    if (actionType === 'plant') {
      // Saquinho de sementes + sementes caindo na terra
      px(ctx, tx - 3, ty - 3, 7, 7, INK);
      px(ctx, tx - 2, ty - 2, 5, 5, '#d97706');
      px(ctx, tx - 1, ty - 1, 3, 2, '#4ade80');
      const dropY = Math.floor((timeSec * 24) % 9);
      px(ctx, tx - 2, ty + 4 + dropY, 2, 2, '#fde047');
      px(ctx, tx + 2, ty + 2 + dropY, 2, 2, '#86efac');
    } else if (actionType === 'water') {
      // Regador inclinado + jato de gotinhas azuis
      px(ctx, tx - 4, ty - 3, 8, 7, INK);
      px(ctx, tx - 3, ty - 2, 6, 5, '#0284c7');
      px(ctx, tx - 2, ty - 1, 3, 2, '#7dd3fc');
      const splash = Math.floor((timeSec * 26) % 10);
      px(ctx, tx - 3, ty + 4 + splash, 2, 2, '#38bdf8');
      px(ctx, tx + 1, ty + 2 + splash, 2, 3, '#bae6fd');
      px(ctx, tx + 4, ty + 5 + (splash % 6), 2, 2, '#0284c7');
    } else if (actionType === 'harvest') {
      // Foice brilhante em arco + folhas saltando
      const swing = Math.floor(Math.sin(timeSec * 22) * 4);
      px(ctx, tx - 2 + swing, ty - 4, 8, 3, INK);
      px(ctx, tx - 1 + swing, ty - 3, 6, 2, '#e2e8f0');
      px(ctx, tx - 2, ty - 1, 3, 5, '#8c5024');
      px(ctx, tx + 2, ty - 6 - Math.abs(swing), 3, 3, '#4ade80');
      px(ctx, tx - 4, ty - 5 - Math.abs(swing), 2, 2, '#facc15');
    } else if (actionType === 'fertilize') {
      // Cristais dourados de adubo brilhando
      const sp = Math.floor((timeSec * 22) % 8);
      px(ctx, tx - 3, ty + sp, 3, 3, '#facc15');
      px(ctx, tx + 2, ty + 2 + (sp % 5), 2, 2, '#ffffff');
      px(ctx, tx - 1, ty + 4 + (sp % 6), 2, 2, '#4ade80');
    } else if (actionType === 'feed') {
      // Balde de ração + grãos dourados e coraçãozinho
      px(ctx, tx - 3, ty - 2, 7, 7, INK);
      px(ctx, tx - 2, ty - 1, 5, 5, '#b45309');
      px(ctx, tx - 2, ty - 1, 5, 2, '#fde047');
      const heartBob = Math.floor((timeSec * 12) % 8);
      px(ctx, worldPxX - 3, oy - 6 - heartBob, 6, 5, '#f43f5e');
    } else if (actionType === 'sell') {
      // Moedas douradas subindo na venda da Dona Benta
      const coinRise = Math.floor((timeSec * 18) % 10);
      px(ctx, tx - 3, ty - coinRise, 6, 6, INK);
      px(ctx, tx - 2, ty + 1 - coinRise, 4, 4, '#facc15');
      px(ctx, tx - 1, ty + 1 - coinRise, 2, 2, '#fef08a');
    } else if (actionType === 'build') {
      // Martelo batendo com faíscas
      const hit = Math.floor(Math.sin(timeSec * 25) * 4);
      px(ctx, tx - 2, ty + hit, 7, 4, '#64748b');
      px(ctx, tx, ty + 3 + hit, 2, 5, '#9c5a24');
      px(ctx, tx + 4, ty - 2, 2, 2, '#fde047');
    }
  }

  if (nameLabel) {
    ctx.font = 'bold 9px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    const fullText = actionLabel ? `${nameLabel} · ${actionLabel}` : nameLabel;
    const w = Math.max(30, fullText.length * 5.6 + 10);
    const badgeY = oy - 14;
    px(ctx, worldPxX - w / 2, badgeY, w, 11, INK);
    px(
      ctx,
      worldPxX - w / 2 + 1,
      badgeY + 1,
      w - 2,
      9,
      actionLabel ? '#fef08a' : '#f6dfad'
    );
    ctx.fillStyle = '#3b210e';
    ctx.fillText(fullText, worldPxX, badgeY + 8);

    if (isSleepy) {
      const sleepyText = 'Sonolento';
      const sw = 54;
      const sy = badgeY - 12;
      px(ctx, worldPxX - sw / 2, sy, sw, 10, '#818cf8');
      px(ctx, worldPxX - sw / 2 + 1, sy + 1, sw - 2, 8, '#312e81');
      ctx.font = 'bold 8px "Pixelify Sans", monospace';
      ctx.fillStyle = '#fef08a';
      ctx.fillText(sleepyText, worldPxX, sy + 7);
    }
  }
}

// ============================================================================
// 4. ANIMAIS 32-BIT COM PROPORÇÕES REALISTAS DE FAZENDA
//    Galinha (16x15) < Porco (30x21) ≈ Ovelha (30x23) < Vaca (40x28)
//    Base de referência: Fazendeiro = 24x30 px | 1 Tile = 32x32 px
// ============================================================================

export const CHICKEN_32 = [
  '.....KKK........',
  '....KRRRK.......',
  '...KRrRRRK......',
  '..KWWWWWWWK.....',
  '.KWWLWWKWWYKK...',
  '.KWWWLWWWWWYYK..',
  'KWWWWWWWWWWKKK..',
  'KWWLWWWWWWDDK...',
  'KWWWLWWWWDDDK...',
  'KWWWWWWWWDDDK...',
  '.KWWWDDDDDDK....',
  '..KKKDDDDKK.....',
  '....KYKKYK......',
  '...KYYKKYYK.....',
  '...KKK..KKK.....',
];

export const CHICKEN_32_PALETTE: Record<string, string> = {
  K: INK,
  W: '#ffffff',
  L: '#f8fafc',
  D: '#cbd5e1',
  R: '#ef4444',
  r: '#fca5a5',
  Y: '#f59e0b',
};

// Vaca 32-bit (40x28 px! Robusta, com chifres, focinho, manchas, úbere, cauda e cascos)
export const COW_32 = [
  '...KKK.......KKK........................',
  '..KYYyK.....KyYYK.......................',
  '..KYYYK..KKKKYYYK.......................',
  '.KKWWKKKKWWWWWWKKKKKK...................',
  'KWWWWWWKWWWWWWWWWWWWWKKKKKKKKKKKK.......',
  'KWWWWWKKWWLLWWWWWWBBBBBBWWWWWWWWWKKK....',
  'KWWWWKKWWKWWKWWWWWBBBBBBBWWWWWWWWWWWK...',
  '.KKKKKWWWKWWKWWWWWWBBBBBBWWWWWWWWWWWWK..',
  '....KWWWWWWWWWWWWWBBBBBBBWWWWBBBBWWWWKK.',
  '...KWWWWWLLLLWWWWWBBBBBBWWWWWBBBBBWWWWKK',
  '..KPPPPPPPPPPWWWWWWBBBBWWWWWWBBBBBWWWWKK',
  '.KPPllPPPPllPPWWWWWWWWWWWWWWWBBBBBWWWWKK',
  '.KPPKPPPPPPKPPKWWWWWWWWWWWWWWBBBBWWWWWKK',
  '.KPPPPPPPPPPPPKWWWWWWWWWWWWWWWWWWWWWDDKK',
  '..KPPpPPPPpPPK.KWWWWWWBBBBWWWWWWWWWDDK.K',
  '...KKKKKKKKKK..KWWWWWWBBBBWWWWWWWWDDDK.K',
  '...............KWWWWWBBBBBBWWWWWWDDDDK.K',
  '...............KWWDDDDDDDDDDPPPPDDDDDK.K',
  '................KKDDDDDDDDDPPPPPDDDDK..K',
  '..................KKDDDDKKKPPpPPKKKK..KK',
  '..................KWWWDK...KKKKK.KWWWK.K',
  '..................KWWWDK.........KWWWK..',
  '..................KWWWDK.........KWWWK..',
  '..................KWWWDK.........KWWWK..',
  '..................KBBBDK.........KBBBK..',
  '..................KBBBBK.........KBBBBK.',
  '..................KBBBBK.........KBBBBK.',
  '..................KKKKKK.........KKKKKK.',
];

export const COW_32_PALETTE: Record<string, string> = {
  K: INK,
  W: '#ffffff',
  L: '#f1f5f9',
  D: '#cbd5e1',
  B: '#27272a',
  P: '#fda4af',
  p: '#f472b6',
  l: '#ffe4e6',
  Y: '#e5c158',
  y: '#fef08a',
};

// Ovelha 32-bit (30x23 px! Lã fofinha em nuvens, rosto escuro, orelhas e patinhas)
export const SHEEP_32 = [
  '..........KKKKKKKKKKK.........',
  '........KKWWWWLLLLWWWKK.......',
  '......KKWWWLLLWWWWLLLWWKK.....',
  '....KKWWLLLWWWWWWWWWWLLWWK....',
  '...KWWWWWWWWWWWWWWWWWWWWWKK...',
  '..KWWKKKKKWWWWWWLLWWWWWWWWWK..',
  '.KWWKddddDKWWWWWWWWWWWWWWWWWK.',
  'KddKKdddddKWWWWWWWWWWWLLWWWWK.',
  'KddKddKddKKWWDDWWWWWWWWWWWWWK.',
  '.KKKddKdddKWWWWWWWWWWWWWWDDWK.',
  '...KddddddKWWWWWWWWWWWWWDDDDK.',
  '....KddppKWWWWWWWWWWWWWWDDDDK.',
  '.....KKKKWWWWWWDDWWWWWWDDDDK..',
  '......KWWDDDDWWDDWWWWWWDDDDK..',
  '.......KKDDDDDDDDDDDDDDDDKK...',
  '.........KKKKKKKKKKKKKKKK.....',
  '..........KddK......KddK......',
  '..........KddK......KddK......',
  '..........KddK......KddK......',
  '..........KBBK......KBBK......',
  '..........KBBK......KBBK......',
  '..........KKKK......KKKK......',
  '..............................',
];

export const SHEEP_32_PALETTE: Record<string, string> = {
  K: INK,
  W: '#f8fafc',
  L: '#ffffff',
  D: '#cbd5e1',
  d: '#475569',
  B: '#1e293b',
  p: '#fda4af',
};

// Porco 32-bit (30x21 px! Rechonchudo, focinho com narinas, orelhas caídas e rabinho enrolado)
export const PIG_32 = [
  '....KKKK......................',
  '...KPPPPKK..KKKKKKKKKK........',
  '..KPPPllPPKKPPPPPPPPPPKKKK....',
  '..KPPPPPPPPPPPLLLLPPPPPPPPKK..',
  '.KKPPPllPPPPPLLLLLPPPPPPPPPPK.',
  'KPPPPPPPPPPPPPPPPPPPPPPPPPPPK.',
  'KRRRRRPPKPPPPPPPPPPPPPPPPPPPKK',
  'KRRlRRPPKPPPPPPPPPPPPPPPPPPKPK',
  'KRRKRRPPPPPPPPPPPPPPPPPPDDPKPK',
  'KRRRRRPPPPPPPPPPPPPPPPPPDDPKK.',
  '.KKKKPPPPPPPPPPPPPPPPPPDDDDK..',
  '...KPPPPPPPPPDDDDPPPPPPDDDDK..',
  '....KPPPPPPDDDDDDDDDDDDDDDK...',
  '.....KKDDDDDDDDDDDDDDDDDKK....',
  '.......KPPPK........KPPPK.....',
  '.......KPPDK........KPPDK.....',
  '.......KPPDK........KPPDK.....',
  '.......KDDDK........KDDDK.....',
  '.......KDDDK........KDDDK.....',
  '.......KKKKK........KKKKK.....',
  '..............................',
];

export const PIG_32_PALETTE: Record<string, string> = {
  K: INK,
  P: '#fda4af',
  l: '#ffe4e6',
  L: '#fecdd3',
  R: '#fb7185',
  D: '#be123c',
};

export const ANIMAL_SPRITE_DIMENSIONS: Record<AnimalType, { w: number; h: number }> = {
  chicken: { w: 16, h: 15 },
  cow: { w: 40, h: 28 },
  sheep: { w: 30, h: 23 },
  pig: { w: 30, h: 21 },
};

function draw32BitAnimal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  type: AnimalType,
  facingRight: boolean
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (type === 'chicken') {
    px(ctx, rx + 2, ry + 12, 12, 4, 'rgba(20, 12, 8, 0.28)');
    drawMatrix(ctx, rx, ry, CHICKEN_32, CHICKEN_32_PALETTE, 1, !facingRight);
  } else if (type === 'cow') {
    px(ctx, rx + 4, ry + 24, 32, 6, 'rgba(20, 12, 8, 0.32)');
    drawMatrix(ctx, rx, ry, COW_32, COW_32_PALETTE, 1, facingRight);
  } else if (type === 'sheep') {
    px(ctx, rx + 4, ry + 19, 22, 5, 'rgba(20, 12, 8, 0.3)');
    drawMatrix(ctx, rx, ry, SHEEP_32, SHEEP_32_PALETTE, 1, facingRight);
  } else {
    px(ctx, rx + 3, ry + 17, 23, 5, 'rgba(20, 12, 8, 0.3)');
    drawMatrix(ctx, rx, ry, PIG_32, PIG_32_PALETTE, 1, facingRight);
  }
}

// ============================================================================
// 5. TRATOR 32-BIT NATIVO (52x38 pixels! Maior que o fazendeiro e a vaca)
// ============================================================================

export const TRACTOR_32 = [
  '.....................KKKKKKKKKKKKKKKKKKK............',
  '....................KRRRRLLLLLLLLLLRRRRRK...........',
  '....................KRRRRRRRRRRRRRRRRRRRK...........',
  '....................KKKKKKKKKKKKKKKKKKKKK...........',
  '.......KKKK..........KRRKBBBBBBBBBBBKRRK............',
  '......KDDDDK.........KRRKBBWWBBBBBBBKRRK............',
  '......KDDlDK.........KRRKBWWBBBBBBBBKRRK............',
  '......KDDDDK.........KRRKBBBBBBBBBBBKRRK............',
  '.......KDDK..........KRRKBBBBBBBBBBBKRRK............',
  '.......KDDK..........KRRKBBBBBBBKKBBKRRK............',
  '.......KDDK..........KRRKBBBBBBKDDK.KRRK............',
  '.......KDDK..........KRRKBBBBBBKKKK.KRRK............',
  '...KKKKKKKKKKKKKKKKKKKRRKKKKKKKKKKKKKRRKKK..........',
  '..KRRRRLLLLLLLLLLLLLLRRRRRRRRRRRRRRRRRRRRRKK........',
  '.KRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRK.......',
  '.KYYKRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRRK......',
  '.KYYKRRRRKKKRRRRRRKKKKKKKKRRRRRRRRRRRRRRRRRRRK......',
  '.KRRKRRRRKDKRRRRRRKDDDDDDKRRRRRRRRRRKKKKKKKKKK......',
  '.KRRKRRRRKDKRRRRRRKDDDDDDKRRRRRRRRKKDDDDDDDDDDKK....',
  '.KRRKRRRRKKKRRRRRRKKKKKKKKRRRRRRRKDDDDDDDDDDDDDDK...',
  '.KRRKRRRRRRRRRRRRRRRRRRRRRRRRRRRKDDDDDDDDDDDDDDDDK..',
  '.KRRKRRRRRRRRRRRRRRRRRRRRRRRRRRKDDDDDKKKKKKKKDDDDDK.',
  '..KKKRRRRRRKKKKKKKKRRRRRRRRRRRRKDDDDKYYYYYYYYKDDDDK.',
  '....KRRRRKKDDDDDDDDKKRRRRRRRRRKDDDDKYYLLLLYYYYKDDDDK',
  '...KDDDDKDDDDDDDDDDDDKRRRRRRRRKDDDDKYYLYYYYYYYKDDDDK',
  '..KDDDDKDDDDKKKKKKDDDDKRRRRRRRKDDDDKYYYYYYYYYYKDDDDK',
  '..KDDDDKDDDKYYYYYYKDDDKRRRRRRRKDDDDKYYYYYYDDYYKDDDDK',
  '..KDDDDKDDKYYLLYYYYKDDKRRRRRRRKDDDDKYYYYDDDDYYKDDDDK',
  '..KDDDDKDDKYYYYYYYYKDDKKKKKKKKKDDDDDKYYYYYYYYKDDDDDK',
  '..KDDDDKDDKYYYYDDYYKDDK........KDDDDDKYYYYYYKDDDDDK.',
  '...KDDDDKDDKYYYYYYKDDK..........KDDDDDKKKKKKDDDDDK..',
  '...KDDDDKDDDKKKKKKDDDK...........KDDDDDDDDDDDDDDK...',
  '....KDDDDDDDDDDDDDDDK.............KKDDDDDDDDDDKK....',
  '.....KKDDDDDDDDDDDKK................KKKKKKKKKK......',
  '.......KKKKKKKKKKK..................................',
];

export const TRACTOR_32_PALETTE: Record<string, string> = {
  K: INK,
  R: '#dc2626',
  L: '#f87171',
  W: '#e0f2fe',
  B: '#38bdf8',
  D: '#1e293b',
  l: '#64748b',
  Y: '#facc15',
};

export function drawPixelTractor(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale = 1
) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  px(ctx, 2, 31 * scale, 48 * scale, 6 * scale, 'rgba(20, 12, 8, 0.35)');
  drawMatrix(
    ctx,
    0,
    0,
    TRACTOR_32,
    TRACTOR_32_PALETTE,
    Math.max(1, Math.round(scale))
  );
  ctx.restore();
}

// ============================================================================
// 6. ÁRVORES, CEREJEIRAS, CERCAS, ESPANTALHO & PROPS 32-BIT (Proporção real)
// ============================================================================

const SCARECROW_32 = [
  '.......KKKKKKKK.........',
  '......KHHLLLLHHK........',
  '.....KHHHHHHHHDDK.......',
  '....KHHDDDDDDDDHHK......',
  '..KKKHHHHHHHHHHHHKKK....',
  '.KDDDDDDDDDDDDDDDDDDK...',
  '..KKKKKYYYYYYYYKKKKK....',
  '......KYYKYYKYYK........',
  '......KYYYYYYYYK........',
  '......KYYKKKKYYK........',
  '.KKKKKKKYYYYYYKKKKKKK...',
  'KWKKKKKROOOOOORKKKKKWK..',
  'KWK..KKOOBBBBOOKK..KWK..',
  '.KK....KBBBBBBK....KK...',
  '.......KBBbbBBK.........',
  '.......KBBBBBBK.........',
  '.......KBBbbBBK.........',
  '.......KKKKKKKK.........',
  '.........KWWK...........',
  '.........KWWK...........',
  '.........KWWK...........',
  '.........KWWK...........',
  '.........KWWK...........',
  '.........KWWK...........',
  '.........KWWK...........',
  '.........KWWK...........',
  '.........KKKK...........',
];

export function drawWorldProp(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  type: PropType,
  variant: number,
  timeSec: number,
  fenceColor = '#b86f30',
  hasScarecrow = false
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const fBase = fenceColor || '#b86f30';
  const fLight = shadeHex(fBase, 1.24);
  const fHighlight = shadeHex(fBase, 1.42);
  const fDark = shadeHex(fBase, 0.76);

  switch (type) {
    case 'fence_h':
      px(ctx, ox, oy + 26, 32, 4, 'rgba(20, 12, 8, 0.24)');
      px(ctx, ox, oy + 10, 32, 6, INK);
      px(ctx, ox, oy + 11, 32, 2, fLight);
      px(ctx, ox, oy + 13, 32, 2, fBase);
      px(ctx, ox, oy + 20, 32, 6, INK);
      px(ctx, ox, oy + 21, 32, 2, fBase);
      px(ctx, ox, oy + 23, 32, 2, fDark);
      // Mourão central 32-bit com topo iluminado
      px(ctx, ox + 11, oy + 4, 10, 26, INK);
      px(ctx, ox + 12, oy + 5, 8, 24, fBase);
      px(ctx, ox + 13, oy + 5, 3, 23, fLight);
      px(ctx, ox + 12, oy + 5, 8, 2, fHighlight);
      break;

    case 'fence_v':
      px(ctx, ox + 10, oy, 12, 32, INK);
      px(ctx, ox + 11, oy, 10, 32, fBase);
      px(ctx, ox + 13, oy + 2, 4, 24, fLight);
      px(ctx, ox + 11, oy + 26, 10, 4, fDark);
      px(ctx, ox + 10, oy + 28, 12, 2, INK);
      break;

    case 'fence_post':
      px(ctx, ox + 10, oy + 6, 12, 24, INK);
      px(ctx, ox + 11, oy + 7, 10, 22, fBase);
      px(ctx, ox + 12, oy + 7, 4, 20, fLight);
      break;

    case 'scarecrow':
      if (!hasScarecrow) {
        // Estaca vazia do Espantalho no início do jogo (clicável por $240 para expulsar os corvos!)
        px(ctx, ox + 9, oy + 26, 14, 4, 'rgba(20, 12, 8, 0.25)');
        px(ctx, ox + 13, oy + 14, 6, 15, INK);
        px(ctx, ox + 14, oy + 15, 4, 13, '#7c451c');
        px(ctx, ox + 4, oy + 5, 24, 11, INK);
        px(ctx, ox + 5, oy + 6, 22, 9, '#fef3c7');
        ctx.fillStyle = '#78350f';
        ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('$240', ox + 16, oy + 13);
        break;
      }
      px(ctx, ox + 7, oy + 27, 18, 4, 'rgba(20, 12, 8, 0.32)');
      drawMatrix(
        ctx,
        ox + 4,
        oy + 2,
        SCARECROW_32,
        {
          K: INK,
          H: '#e5a832',
          L: '#fce086',
          D: '#9c6216',
          Y: '#f59e0b',
          W: '#7c451c',
          R: '#dc2626',
          O: '#ea580c',
          B: '#2563eb',
          b: '#1e40af',
        },
        1
      );
      break;

    case 'oak_tree': {
      const sway = Math.floor(Math.sin(timeSec * 1.6 + ox) * 0.8);
      px(ctx, ox - 8, oy + 24, 48, 9, 'rgba(20, 12, 8, 0.28)');
      // Tronco robusto 32-bit (árvore alta e imponente ~70px!)
      px(ctx, ox + 8, oy + 2, 16, 28, INK);
      px(ctx, ox + 10, oy + 4, 12, 24, '#7a431b');
      px(ctx, ox + 11, oy + 4, 4, 23, '#a86530');
      px(ctx, ox + 12, oy + 5, 2, 20, '#c78144');
      px(ctx, ox + 5, oy + 26, 6, 4, INK);
      px(ctx, ox + 7, oy + 27, 3, 2, '#7a431b');
      px(ctx, ox + 21, oy + 26, 6, 4, INK);
      px(ctx, ox + 22, oy + 27, 3, 2, '#7a431b');

      // Copa frondosa multi-clusters 32-bit (64x46)
      const cx = ox + sway;
      px(ctx, cx - 16, oy - 36, 64, 44, INK);
      px(ctx, cx - 14, oy - 34, 60, 40, '#185c12');
      px(ctx, cx - 10, oy - 40, 52, 42, INK);
      px(ctx, cx - 10, oy - 38, 52, 38, '#247d19');
      px(ctx, cx - 8, oy - 36, 48, 30, '#38a621');
      px(ctx, cx - 4, oy - 34, 38, 22, '#58cc2f');
      px(ctx, cx + 2, oy - 32, 24, 12, '#88eb46');
      for (let lx = -10; lx < 38; lx += 8) {
        px(ctx, cx + lx, oy - 2, 5, 4, '#247d19');
        px(ctx, cx + lx + 2, oy - 18, 4, 3, '#72db39');
      }
      break;
    }

    case 'cherry_tree': {
      const sway = Math.floor(Math.sin(timeSec * 1.6 + ox) * 0.8);
      px(ctx, ox - 8, oy + 24, 48, 9, 'rgba(20, 12, 8, 0.26)');
      px(ctx, ox + 8, oy + 2, 16, 28, INK);
      px(ctx, ox + 10, oy + 4, 12, 24, '#733e24');
      px(ctx, ox + 11, oy + 4, 4, 23, '#9c5a38');
      px(ctx, ox + 5, oy + 26, 6, 4, INK);
      px(ctx, ox + 21, oy + 26, 6, 4, INK);

      // Copa de Cerejeira Rosa 32-bit frondosa (64x46) com pétalas caindo
      const cx = ox + sway;
      px(ctx, cx - 16, oy - 36, 64, 44, INK);
      px(ctx, cx - 14, oy - 34, 60, 40, '#831843');
      px(ctx, cx - 10, oy - 40, 52, 42, INK);
      px(ctx, cx - 10, oy - 38, 52, 38, '#be185d');
      px(ctx, cx - 8, oy - 36, 48, 30, '#ec4899');
      px(ctx, cx - 4, oy - 34, 38, 22, '#f472b6');
      px(ctx, cx + 2, oy - 32, 24, 12, '#fbcfe8');
      px(ctx, cx + 6, oy - 30, 12, 5, '#fdf2f8');
      const pFall = Math.floor((timeSec * 14 + ox) % 34);
      px(ctx, cx + 8 + Math.floor(Math.sin(timeSec * 3 + ox) * 5), oy + 2 + pFall, 2, 2, '#fbcfe8');
      break;
    }

    case 'pine_tree':
      px(ctx, ox - 2, oy + 24, 36, 8, 'rgba(20, 12, 8, 0.28)');
      px(ctx, ox + 10, oy + 10, 12, 20, INK);
      px(ctx, ox + 12, oy + 12, 8, 16, '#754119');
      px(ctx, ox - 12, oy - 4, 56, 20, INK);
      px(ctx, ox - 10, oy - 2, 52, 16, '#14532d');
      px(ctx, ox - 8, oy - 18, 48, 18, INK);
      px(ctx, ox - 6, oy - 16, 44, 14, '#15803d');
      px(ctx, ox - 2, oy - 32, 36, 16, INK);
      px(ctx, ox, oy - 30, 32, 12, '#22c55e');
      px(ctx, ox + 6, oy - 42, 20, 12, INK);
      px(ctx, ox + 8, oy - 40, 16, 8, '#4ade80');
      break;

    case 'bush':
    case 'flower_bush':
      px(ctx, ox + 2, oy + 24, 28, 6, 'rgba(20, 12, 8, 0.25)');
      px(ctx, ox + 2, oy + 6, 28, 22, INK);
      px(ctx, ox + 4, oy + 8, 24, 18, '#1b6612');
      px(ctx, ox + 6, oy + 8, 20, 14, '#369e1d');
      px(ctx, ox + 8, oy + 10, 14, 8, '#66d132');
      if (type === 'flower_bush') {
        px(ctx, ox + 7, oy + 12, 4, 4, '#f472b6');
        px(ctx, ox + 8, oy + 13, 2, 2, '#fef08a');
        px(ctx, ox + 20, oy + 10, 4, 4, '#ffffff');
        px(ctx, ox + 21, oy + 11, 2, 2, '#f59e0b');
        px(ctx, ox + 14, oy + 18, 4, 4, variant === 0 ? '#f472b6' : '#fde047');
      }
      break;

    case 'stump':
      px(ctx, ox + 4, oy + 24, 24, 6, 'rgba(20, 12, 8, 0.28)');
      px(ctx, ox + 4, oy + 10, 24, 18, INK);
      px(ctx, ox + 6, oy + 14, 20, 12, '#7a421d');
      px(ctx, ox + 8, oy + 14, 6, 12, '#a35d2a');
      px(ctx, ox + 6, oy + 11, 20, 5, '#deb06d');
      px(ctx, ox + 10, oy + 12, 12, 3, '#b57e3c');
      break;

    case 'rock':
      px(ctx, ox + 4, oy + 24, 24, 5, 'rgba(20, 12, 8, 0.26)');
      px(ctx, ox + 4, oy + 12, 24, 14, INK);
      px(ctx, ox + 6, oy + 14, 20, 10, '#64748b');
      px(ctx, ox + 7, oy + 14, 14, 6, '#94a3b8');
      px(ctx, ox + 9, oy + 14, 8, 3, '#e2e8f0');
      break;

    case 'wildflower': {
      const sway = Math.floor(timeSec * 2.5 + ox) % 2 === 0 ? 0 : 1;
      const colors = ['#f472b6', '#fde047', '#60a5fa', '#ffffff'];
      const col = colors[variant % colors.length];
      px(ctx, ox + 12 + sway, oy + 18, 2, 6, '#2e7d16');
      px(ctx, ox + 10 + sway, oy + 13, 6, 5, INK);
      px(ctx, ox + 11 + sway, oy + 14, 4, 3, col);
      px(ctx, ox + 12 + sway, oy + 15, 2, 1, '#f59e0b');
      break;
    }
  }
}

// ============================================================================
// 7. CONSTRUÇÕES & CURRAIS 32-BIT (192x128 Casa, Poço 64x64, Usinas & Currais)
// ============================================================================

export function drawThoughtBubble(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  iconColor: string,
  accentColor: string,
  timeSec: number
) {
  const bob = Math.floor(timeSec * 4) % 2 === 0 ? 0 : -2;
  const y = Math.round(cy + bob);
  px(ctx, cx - 13, y - 26, 26, 22, INK);
  px(ctx, cx - 11, y - 24, 22, 18, '#fff9eb');
  px(ctx, cx - 11, y - 8, 22, 2, '#e8d5b0');
  px(ctx, cx - 4, y - 4, 8, 4, INK);
  px(ctx, cx - 2, y - 6, 4, 4, '#fff9eb');
  // Ícone interno 32-bit
  px(ctx, cx - 6, y - 20, 12, 10, INK);
  px(ctx, cx - 5, y - 19, 10, 8, iconColor);
  px(ctx, cx - 4, y - 19, 5, 3, accentColor);
}

export function drawFarmhouse(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  wallColor = '#de9747',
  roofColor = '#bf3b21',
  doorOpenProgress = 0,
  windowsLit = false,
  sleepZzzTime = 0
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 6 * TILE_PX; // 192px
  const H = 4 * TILE_PX; // 128px

  const wBase = wallColor || '#de9747';
  const wDark = shadeHex(wBase, 0.76);
  const wLight = shadeHex(wBase, 1.15);
  const rBase = roofColor || '#bf3b21';
  const rDark = shadeHex(rBase, 0.65);
  const rLight = shadeHex(rBase, 1.22);
  const rHighlight = shadeHex(rBase, 1.38);

  px(ctx, ox - 4, oy + H - 6, W + 8, 12, 'rgba(20, 12, 8, 0.28)');

  // Varanda de madeira 32-bit + escada frontal detalhada
  px(ctx, ox + 2, oy + H - 34, W - 4, 34, INK);
  px(ctx, ox + 4, oy + H - 32, W - 8, 30, wDark);
  px(ctx, ox + 4, oy + H - 32, W - 8, 6, wBase);
  for (let pxX = 12; pxX < W - 12; pxX += 10) {
    px(ctx, ox + pxX, oy + H - 26, 2, 22, shadeHex(wBase, 0.58));
  }
  px(ctx, ox + 66, oy + H - 18, 60, 20, INK);
  px(ctx, ox + 68, oy + H - 16, 56, 7, wLight);
  px(ctx, ox + 68, oy + H - 7, 56, 7, wDark);

  // Paredes personalizáveis com tábuas, veios e pregos
  px(ctx, ox + 6, oy + 34, W - 12, H - 64, INK);
  px(ctx, ox + 8, oy + 36, W - 16, H - 68, wBase);
  for (let x = 16; x < W - 16; x += 8) {
    px(ctx, ox + x, oy + 36, 2, H - 68, wDark);
    px(ctx, ox + x + 2, oy + 36, 2, H - 68, wLight);
  }

  // Pilha de lenha 32-bit à esquerda (toras com anéis!)
  px(ctx, ox + 10, oy + 54, 48, 40, INK);
  px(ctx, ox + 12, oy + 56, 44, 36, '#3d1c08');
  for (let ly = 58; ly < 88; ly += 8) {
    for (let lx = 14; lx < 52; lx += 8) {
      px(ctx, ox + lx, oy + ly, 6, 6, '#9c5924');
      px(ctx, ox + lx + 1, oy + ly + 1, 4, 4, '#ebb873');
      px(ctx, ox + lx + 2, oy + ly + 2, 2, 2, '#b87635');
    }
  }

  // Janela com venezianas verdes e reflexo no vidro (ou brilho dourado quente à noite!)
  px(ctx, ox + 60, oy + 54, 36, 28, INK);
  px(ctx, ox + 62, oy + 56, 5, 24, '#369422');
  px(ctx, ox + 63, oy + 58, 3, 20, '#54bd33');
  px(ctx, ox + 89, oy + 56, 5, 24, '#369422');
  px(ctx, ox + 90, oy + 58, 3, 20, '#54bd33');
  if (windowsLit) {
    px(ctx, ox + 68, oy + 56, 20, 24, '#f59e0b');
    px(ctx, ox + 69, oy + 57, 18, 18, '#fde047');
    px(ctx, ox + 71, oy + 59, 6, 6, '#fef9c3');
  } else {
    px(ctx, ox + 68, oy + 56, 20, 24, '#38bdf8');
    px(ctx, ox + 69, oy + 57, 8, 8, '#bae6fd');
  }
  px(ctx, ox + 77, oy + 56, 2, 24, INK);
  px(ctx, ox + 68, oy + 67, 20, 2, INK);

  // Porta de madeira nobre proporcional ao fazendeiro (26x40) com animação de abertura + tapete
  const clampedOpen = Math.max(0, Math.min(1, doorOpenProgress));
  px(ctx, ox + 104, oy + 54, 26, 42, INK);

  if (clampedOpen > 0.02) {
    // Interior aconchegante revelado quando a porta abre
    px(ctx, ox + 106, oy + 56, 22, 38, '#2b1407');
    px(ctx, ox + 108, oy + 58, 18, 34, '#4a230d');
    // Luz quente interior emanando do cômodo
    px(ctx, ox + 111, oy + 66, 12, 26, 'rgba(251, 191, 36, 0.42)');
    px(ctx, ox + 114, oy + 76, 8, 16, 'rgba(254, 240, 138, 0.55)');

    // Folha da porta abrindo para dentro/esquerda com escorço 32-bit
    const leafW = Math.max(4, Math.round(22 * (1 - clampedOpen * 0.82)));
    px(ctx, ox + 106, oy + 56, leafW, 38, '#a66022');
    if (leafW >= 7) {
      px(ctx, ox + 107, oy + 59, leafW - 3, 14, '#d99142');
      px(ctx, ox + 107, oy + 76, leafW - 3, 14, '#8f4f1a');
    }
    // Borda lateral da madeira (espessura da porta aberta)
    px(ctx, ox + 106 + leafW - 2, oy + 56, 2, 38, '#f0b86e');
    // Maçaneta acompanhando a folha
    px(ctx, ox + 106 + Math.max(1, leafW - 4), oy + 73, 2, 3, '#facc15');
  } else {
    // Porta fechada padrão
    px(ctx, ox + 106, oy + 56, 22, 38, '#c27832');
    px(ctx, ox + 109, oy + 59, 16, 14, '#e6a455');
    px(ctx, ox + 109, oy + 76, 16, 14, '#a66022');
    px(ctx, ox + 122, oy + 73, 3, 3, '#facc15');
  }

  // Tapete na soleira (iluminado levemente quando a porta está aberta)
  px(ctx, ox + 104, oy + 94, 26, 8, INK);
  px(ctx, ox + 106, oy + 96, 22, 4, rBase);
  if (clampedOpen > 0.1) {
    px(
      ctx,
      ox + 106,
      oy + 96,
      22,
      4,
      `rgba(254, 240, 138, ${(clampedOpen * 0.35).toFixed(2)})`
    );
  }

  // Vaso de flores colorido 32-bit proporcional na varanda
  px(ctx, ox + 150, oy + 82, 18, 16, INK);
  px(ctx, ox + 152, oy + 84, 14, 12, '#b45309');
  px(ctx, ox + 153, oy + 85, 5, 9, '#d97706');
  px(ctx, ox + 148, oy + 73, 22, 11, INK);
  px(ctx, ox + 150, oy + 75, 18, 8, '#369e1d');
  px(ctx, ox + 151, oy + 75, 4, 4, '#f43f5e');
  px(ctx, ox + 158, oy + 73, 4, 4, '#60a5fa');
  px(ctx, ox + 163, oy + 77, 4, 3, '#facc15');

  // Telhado personalizável 32-bit com telhas escalonadas
  px(ctx, ox + 2, oy, W - 4, 46, INK);
  px(ctx, ox + 5, oy + 3, W - 10, 40, rBase);
  for (let ry = 8; ry < 40; ry += 8) {
    px(ctx, ox + 5, oy + ry, W - 10, 2, rDark);
    for (let rx = 10; rx < W - 16; rx += 14) {
      px(ctx, ox + rx + (ry % 16 === 0 ? 5 : 0), oy + ry + 2, 10, 4, rLight);
      px(ctx, ox + rx + (ry % 16 === 0 ? 5 : 0), oy + ry + 2, 8, 2, rHighlight);
    }
  }

  // Frontão triangular central com sótão iluminado
  for (let row = 0; row < 30; row++) {
    const span = row * 2 + 8;
    px(ctx, ox + 116 - span - 2, oy + 8 + row, span * 2 + 4, 1, INK);
    px(ctx, ox + 116 - span, oy + 10 + row, span * 2, 1, wBase);
  }
  px(ctx, ox + 108, oy + 20, 16, 16, INK);
  px(ctx, ox + 110, oy + 22, 12, 12, windowsLit ? '#fde047' : '#7dd3fc');
  px(ctx, ox + 115, oy + 22, 2, 12, INK);
  px(ctx, ox + 110, oy + 27, 12, 2, INK);

  // "Zzz" flutuando suavemente acima da casa enquanto o fazendeiro dorme
  if (sleepZzzTime > 0) {
    ctx.save();
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const cycle = (sleepZzzTime * 0.9 + i * 0.33) % 1;
      const zx = ox + 118 + Math.sin(cycle * Math.PI * 2 + i) * 6 + i * 5;
      const zy = oy + 6 - cycle * 28;
      const alpha = Math.sin(cycle * Math.PI);
      ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
      ctx.fillStyle = '#1e1b4b';
      ctx.fillText(i === 2 ? 'Z' : 'z', zx + 1, zy + 1);
      ctx.fillStyle = '#fef08a';
      ctx.fillText(i === 2 ? 'Z' : 'z', zx, zy);
    }
    ctx.restore();
  }
}

export function drawMailbox(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  hasReadyOrders: boolean,
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  // Caixa de correio em escala fiel ao fazendeiro (16x22)
  px(ctx, ox + 11, oy + 27, 10, 3, 'rgba(20, 12, 8, 0.25)');
  px(ctx, ox + 13, oy + 17, 6, 12, INK);
  px(ctx, ox + 14, oy + 18, 4, 10, '#a3612b');
  px(ctx, ox + 8, oy + 8, 16, 11, INK);
  px(ctx, ox + 9, oy + 9, 14, 9, '#64748b');
  px(ctx, ox + 10, oy + 9, 12, 3, '#cbd5e1');
  px(ctx, ox + 21, oy + 6, 3, 7, '#ef4444');
  if (hasReadyOrders) {
    drawThoughtBubble(ctx, ox + 16, oy + 4, '#facc15', '#ffffff', timeSec);
  }
}

// Desenha um mini-item 32-bit reconhecível dentro das prateleiras do Celeiro no mapa 2D!
function drawMiniBarnProductOnMap(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  prodId: ProductId
) {
  // Caixote de madeira base (9x10 px)
  px(ctx, x, y + 3, 9, 7, INK);
  px(ctx, x + 1, y + 4, 7, 5, '#854d0e');
  px(ctx, x + 1, y + 4, 7, 1, '#ca8a04');

  switch (prodId) {
    case 'lettuce':
      px(ctx, x + 1, y, 7, 5, INK);
      px(ctx, x + 2, y + 1, 5, 3, '#4ade80');
      px(ctx, x + 3, y + 1, 2, 2, '#bbf7d0');
      break;
    case 'carrot':
      px(ctx, x + 1, y, 7, 5, INK);
      px(ctx, x + 2, y + 2, 5, 3, '#fb923c');
      px(ctx, x + 3, y, 3, 2, '#22c55e');
      break;
    case 'wheat':
    case 'corn':
      px(ctx, x + 1, y, 7, 5, INK);
      px(ctx, x + 2, y + 1, 5, 4, '#facc15');
      px(ctx, x + 3, y + 1, 2, 2, '#fef08a');
      break;
    case 'tomato':
    case 'strawberry':
      px(ctx, x + 1, y, 7, 5, INK);
      px(ctx, x + 2, y + 1, 5, 4, prodId === 'tomato' ? '#ef4444' : '#f43f5e');
      px(ctx, x + 3, y, 3, 1, '#22c55e');
      px(ctx, x + 2, y + 2, 1, 1, '#fecdd3');
      break;
    case 'pumpkin':
    case 'sunflower':
      px(ctx, x + 1, y, 7, 5, INK);
      px(ctx, x + 2, y + 1, 5, 4, prodId === 'pumpkin' ? '#ea580c' : '#f59e0b');
      px(ctx, x + 4, y + 1, 2, 2, prodId === 'pumpkin' ? '#fdba74' : '#78350f');
      break;
    case 'egg':
      px(ctx, x + 1, y + 1, 7, 4, INK);
      px(ctx, x + 2, y + 2, 2, 2, '#ffffff');
      px(ctx, x + 5, y + 2, 2, 2, '#fef3c7');
      break;
    case 'milk':
      // Galão de leite prateado/branco com tampa azul
      px(ctx, x + 2, y - 1, 5, 7, INK);
      px(ctx, x + 3, y + 1, 3, 4, '#f8fafc');
      px(ctx, x + 3, y, 3, 1, '#0284c7');
      break;
    case 'wool':
      px(ctx, x + 1, y, 7, 5, INK);
      px(ctx, x + 2, y + 1, 5, 4, '#f8fafc');
      px(ctx, x + 4, y + 1, 1, 4, '#ef4444');
      break;
    case 'truffle':
      px(ctx, x + 1, y + 1, 7, 4, INK);
      px(ctx, x + 2, y + 2, 5, 3, '#451a03');
      px(ctx, x + 3, y + 2, 2, 1, '#a16207');
      break;
    case 'flour':
      px(ctx, x + 1, y, 7, 6, INK);
      px(ctx, x + 2, y + 1, 5, 4, '#fef3c7');
      px(ctx, x + 2, y + 2, 5, 1, '#dc2626');
      break;
    case 'cheese':
    case 'butter':
      px(ctx, x + 1, y + 1, 7, 4, INK);
      px(ctx, x + 2, y + 2, 5, 3, '#facc15');
      px(ctx, x + 3, y + 2, 1, 1, '#ca8a04');
      break;
    case 'bread':
    case 'honey_bread':
    case 'strawberry_pie':
      px(ctx, x + 1, y + 1, 7, 4, INK);
      px(
        ctx,
        x + 2,
        y + 2,
        5,
        3,
        prodId === 'strawberry_pie' ? '#f43f5e' : prodId === 'honey_bread' ? '#b45309' : '#d97706'
      );
      px(ctx, x + 3, y + 1, 3, 1, prodId === 'honey_bread' ? '#facc15' : '#fde68a');
      break;
    case 'apple':
      px(ctx, x + 1, y, 7, 5, INK);
      px(ctx, x + 2, y + 1, 5, 4, '#dc2626');
      px(ctx, x + 4, y, 2, 1, '#4ade80');
      px(ctx, x + 2, y + 1, 1, 1, '#fca5a5');
      break;
    case 'honey':
      px(ctx, x + 2, y, 5, 6, INK);
      px(ctx, x + 3, y + 1, 3, 4, '#f59e0b');
      px(ctx, x + 3, y + 2, 3, 1, '#fef08a');
      break;
    default:
      px(ctx, x + 2, y + 1, 5, 4, '#eab308');
      break;
  }
}

// Auxiliar reutilizável: desenha telhado de telhas escalonadas 32-bit no padrão da Casa da Fazenda
function drawShingledRoof(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  baseColor: string
) {
  const rDark = shadeHex(baseColor, 0.72);
  const rLight = shadeHex(baseColor, 1.18);
  const rHi = shadeHex(baseColor, 1.32);

  px(ctx, x, y, w, h, INK);
  px(ctx, x + 2, y + 2, w - 4, h - 4, baseColor);
  // Cumeeira superior iluminada
  px(ctx, x + 4, y + 2, w - 8, 3, rHi);
  // Beiral sombreado inferior
  px(ctx, x + 2, y + h - 5, w - 4, 3, rDark);

  // Telhas escalonadas em fileiras (exatamente como a Casa da Fazenda)
  for (let row = 0; row * 6 + 6 < h - 4; row++) {
    const ry = y + 5 + row * 6;
    const shift = (row % 2) * 5;
    for (let rx = x + 4 + shift; rx < x + w - 10; rx += 10) {
      px(ctx, rx, ry, 7, 4, rLight);
      px(ctx, rx, ry + 3, 7, 1, rDark);
    }
  }
}

// Auxiliar reutilizável: desenha janela envidraçada com venezianas e brilho 32-bit
function drawDetailedWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  shutterColor: string,
  lit = false,
  hasFlowerBox = false
) {
  const shDark = shadeHex(shutterColor, 0.76);
  // Venezianas laterais
  px(ctx, x - 5, y, 5, h, INK);
  px(ctx, x - 4, y + 1, 3, h - 2, shutterColor);
  px(ctx, x - 4, y + 3, 3, 1, shDark);
  px(ctx, x - 4, y + h - 4, 3, 1, shDark);

  px(ctx, x + w, y, 5, h, INK);
  px(ctx, x + w + 1, y + 1, 3, h - 2, shutterColor);
  px(ctx, x + w + 1, y + 3, 3, 1, shDark);
  px(ctx, x + w + 1, y + h - 4, 3, 1, shDark);

  // Moldura e vidraça
  px(ctx, x, y, w, h, INK);
  px(ctx, x + 2, y + 2, w - 4, h - 4, lit ? '#fef08a' : '#38bdf8');
  px(ctx, x + 3, y + 3, Math.max(2, Math.floor((w - 6) * 0.5)), 3, lit ? '#ffffff' : '#bae6fd');
  // Travessas da janela
  px(ctx, x + Math.floor(w / 2) - 1, y + 2, 2, h - 4, '#5c3317');
  px(ctx, x + 2, y + Math.floor(h / 2) - 1, w - 4, 2, '#5c3317');

  // Floreira abaixo da janela
  if (hasFlowerBox) {
    px(ctx, x - 2, y + h - 1, w + 4, 6, INK);
    px(ctx, x - 1, y + h, w + 2, 4, '#8c5024');
    px(ctx, x, y + h - 2, 3, 3, '#22c55e');
    px(ctx, x + Math.floor(w / 2) - 1, y + h - 3, 3, 3, '#f43f5e');
    px(ctx, x + w - 3, y + h - 2, 3, 3, '#facc15');
  }
}

// Auxiliar reutilizável: desenha terreno de obra rústico (estacas, madeira, pedras e placa) em vez de bloco liso
function drawConstructionPlotSite(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  W: number,
  H: number,
  title: string,
  accentColor: string,
  kind: 'building' | 'orchard' | 'apiary' | 'pen'
) {
  // Relva levemente aplainada / canteiro demarcado
  px(ctx, ox + 6, oy + 6, W - 12, H - 12, 'rgba(30, 20, 10, 0.14)');
  px(ctx, ox + 8, oy + 8, W - 16, H - 16, kind === 'orchard' ? '#589e26' : kind === 'apiary' ? '#6db32b' : '#b88b4a');
  px(ctx, ox + 12, oy + 12, W - 24, H - 24, kind === 'orchard' ? '#63ad2d' : kind === 'apiary' ? '#79bf34' : '#c99b57');

  // Cordinha de demarcação entre estacas nos 4 cantos
  ctx.fillStyle = '#fef3c7';
  for (let dx = ox + 12; dx < ox + W - 12; dx += 8) {
    ctx.fillRect(dx, oy + 10, 5, 1);
    ctx.fillRect(dx, oy + H - 11, 5, 1);
  }
  for (let dy = oy + 12; dy < oy + H - 12; dy += 8) {
    ctx.fillRect(ox + 10, dy, 1, 5);
    ctx.fillRect(ox + W - 11, dy, 1, 5);
  }

  // Estacas de madeira nos 4 cantos
  const corners = [
    { x: ox + 6, y: oy + 4 },
    { x: ox + W - 14, y: oy + 4 },
    { x: ox + 6, y: oy + H - 18 },
    { x: ox + W - 14, y: oy + H - 18 },
  ];
  corners.forEach((c) => {
    px(ctx, c.x, c.y, 8, 14, INK);
    px(ctx, c.x + 1, c.y + 1, 6, 12, '#8c5024');
    px(ctx, c.x + 2, c.y + 1, 2, 10, '#c77f3c');
    px(ctx, c.x + 1, c.y + 3, 6, 2, accentColor);
  });

  // Materiais de obra no canteiro (tábuas empilhadas, pedras ou mudinhas)
  if (kind === 'orchard') {
    // Mudinhas de macieira já marcadas no terreno
    const saplings = [
      { x: ox + 28, y: oy + 28 },
      { x: ox + W - 36, y: oy + 28 },
      { x: ox + 28, y: oy + H - 36 },
      { x: ox + W - 36, y: oy + H - 36 },
    ];
    saplings.forEach((s) => {
      px(ctx, s.x - 4, s.y + 8, 12, 4, '#6e451e');
      px(ctx, s.x, s.y, 4, 10, '#6e3a14');
      px(ctx, s.x - 4, s.y - 6, 12, 8, INK);
      px(ctx, s.x - 3, s.y - 5, 10, 6, '#22c55e');
      px(ctx, s.x - 1, s.y - 4, 5, 3, '#86efac');
    });
  } else if (kind === 'apiary') {
    // Flores silvestres + suportes de colmeia vazios
    const flowers = [
      { x: ox + 24, y: oy + 26, c: '#f472b6' },
      { x: ox + W - 30, y: oy + 28, c: '#facc15' },
      { x: ox + 26, y: oy + H - 28, c: '#a855f7' },
      { x: ox + W - 32, y: oy + H - 26, c: '#60a5fa' },
    ];
    flowers.forEach((f) => {
      px(ctx, f.x, f.y + 3, 2, 5, '#15803d');
      px(ctx, f.x - 2, f.y, 6, 4, INK);
      px(ctx, f.x - 1, f.y + 1, 4, 2, f.c);
    });
  } else {
    // Pilha de tábuas de madeira e blocos de pedra no canto inferior esquerdo
    const lx = ox + 16;
    const ly = oy + H - 32;
    px(ctx, lx, ly, 30, 14, INK);
    px(ctx, lx + 2, ly + 2, 26, 4, '#d99a4e');
    px(ctx, lx + 2, ly + 7, 26, 5, '#b86f30');
    px(ctx, lx + 4, ly + 2, 22, 1, '#f3c681');
    // Pedras cortadas no canto superior direito
    const rx = ox + W - 40;
    const ry = oy + 16;
    px(ctx, rx, ry, 22, 14, INK);
    px(ctx, rx + 2, ry + 2, 9, 5, '#94a3b8');
    px(ctx, rx + 12, ry + 2, 8, 5, '#cbd5e1');
    px(ctx, rx + 4, ry + 8, 14, 4, '#64748b');
  }

  // Placa de madeira central esculpida em dois postes
  const signW = Math.min(W - 24, Math.max(76, title.length * 7 + 20));
  const signH = 28;
  const sx = ox + Math.floor((W - signW) / 2);
  const sy = oy + Math.floor((H - signH) / 2) - 4;

  // Postes da placa
  px(ctx, sx + 10, sy + signH - 2, 6, 12, INK);
  px(ctx, sx + 11, sy + signH - 1, 4, 10, '#6e3a14');
  px(ctx, sx + signW - 16, sy + signH - 2, 6, 12, INK);
  px(ctx, sx + signW - 15, sy + signH - 1, 4, 10, '#6e3a14');

  // Quadro da placa
  px(ctx, sx, sy, signW, signH, INK);
  px(ctx, sx + 2, sy + 2, signW - 4, signH - 4, '#8c5024');
  px(ctx, sx + 4, sy + 4, signW - 8, signH - 8, '#fef3c7');
  px(ctx, sx + 4, sy + 4, signW - 8, 3, accentColor);

  ctx.fillStyle = '#3b1f0b';
  ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, ox + W / 2, sy + 15);
  ctx.fillStyle = '#9a3412';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.fillText('CONSTRUIR', ox + W / 2, sy + 23);
}

export function drawShippingBin(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  barnFillRatio: number,
  barnLevel = 1,
  siloFillRatio = 0,
  inventory?: Record<ProductId, number>,
  seeds?: Record<CropId, number>,
  fertilizerStock = 0,
  barnCapacity = 40,
  siloCapacity = 35
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  // Complexo Celeiro & Silo expandido para 6x4 tiles = 192x128 pixels nativos 32-bit!
  const W = 6 * TILE_PX; // 192px
  const H = 4 * TILE_PX; // 128px
  const clampedBarn = Math.max(0, Math.min(1, barnFillRatio));
  const clampedSilo = Math.max(0, Math.min(1, siloFillRatio));

  // Sombra geral do Complexo Celeiro & Silo
  px(ctx, ox + 4, oy + H - 12, W - 8, 12, 'rgba(20, 12, 8, 0.30)');

  // ==========================================================================
  // 1. TORRE DO SILO (Esquerda: ox + 4 até ox + 62)
  // ==========================================================================
  const siloTop = barnLevel >= 4 ? oy + 14 : barnLevel >= 2 ? oy + 18 : oy + 24;
  const siloBaseY = oy + H - 10;
  const siloH = siloBaseY - siloTop;

  // Silo Gêmeo auxiliar no Nível 4+
  if (barnLevel >= 4) {
    px(ctx, ox + 1, siloTop + 8, 18, siloH - 8, INK);
    px(ctx, ox + 3, siloTop + 10, 14, siloH - 12, barnLevel >= 5 ? '#e2e8f0' : '#94a3b8');
    px(ctx, ox + 1, siloTop + 1, 18, 9, INK);
    px(ctx, ox + 3, siloTop + 3, 14, 5, barnLevel >= 5 ? '#eab308' : '#dc2626');
  }

  // Corpo Cilíndrico Principal do Silo com base de pedra
  const sX = ox + 10;
  const sW = 50;
  px(ctx, sX, siloTop, sW, siloH, INK);
  const siloBodyColor =
    barnLevel >= 5
      ? '#f1f5f9'
      : barnLevel >= 3
      ? '#cbd5e1'
      : barnLevel === 2
      ? '#e2d5be'
      : '#b86f30';
  const siloHighlight =
    barnLevel >= 3 ? '#ffffff' : barnLevel === 2 ? '#f5ebd6' : '#d68f49';
  const siloShadow = shadeHex(siloBodyColor, 0.82);
  px(ctx, sX + 2, siloTop + 2, sW - 4, siloH - 4, siloBodyColor);
  px(ctx, sX + 4, siloTop + 2, 7, siloH - 4, siloHighlight);
  px(ctx, sX + sW - 8, siloTop + 2, 6, siloH - 4, siloShadow);

  // Fundação de pedra na base do Silo
  px(ctx, sX + 2, siloBaseY - 10, sW - 4, 8, '#64748b');
  for (let bx = sX + 4; bx < sX + sW - 8; bx += 9) {
    px(ctx, bx, siloBaseY - 9, 7, 5, '#94a3b8');
  }

  // Cúpula arredondada do Silo + Claraboia Solar
  const domeColor =
    barnLevel >= 5
      ? '#eab308'
      : barnLevel >= 3
      ? '#dc2626'
      : barnLevel === 2
      ? '#b45309'
      : '#8c3b14';
  px(ctx, sX - 2, siloTop - 14, sW + 4, 16, INK);
  px(ctx, sX, siloTop - 12, sW, 12, domeColor);
  px(ctx, sX + 4, siloTop - 12, sW - 8, 4, shadeHex(domeColor, 1.22));
  px(ctx, sX + 16, siloTop - 18, 18, 7, INK);
  px(ctx, sX + 18, siloTop - 16, 14, 4, '#fef08a');

  // Aros metálicos com rebites
  for (let sy = siloTop + 12; sy < siloBaseY - 12; sy += 16) {
    px(ctx, sX + 1, sy, sW - 2, 3, '#334155');
    px(ctx, sX + 4, sy + 1, 2, 1, '#94a3b8');
    px(ctx, sX + sW - 6, sy + 1, 2, 1, '#94a3b8');
  }

  // Visor Panorâmico do Interior do Silo
  const winX = sX + 8;
  const winW = 34;
  const winY = siloTop + 8;
  const winH = siloH - 20;
  px(ctx, winX - 2, winY - 2, winW + 4, winH + 4, INK);
  px(ctx, winX - 1, winY - 1, winW + 2, winH + 2, '#475569');
  px(ctx, winX, winY, winW, winH, '#111827');

  for (let gy = winY + 10; gy < winY + winH - 2; gy += 10) {
    px(ctx, winX + 1, gy, winW - 2, 1, '#1e293b');
  }

  const feedCount = inventory?.animal_feed || 0;
  const seedEntries: { id: CropId; count: number; color: string }[] = [];
  let seedsTotal = 0;
  if (seeds) {
    (Object.keys(seeds) as CropId[]).forEach((cId) => {
      const cnt = seeds[cId] || 0;
      if (cnt > 0) {
        seedsTotal += cnt;
        seedEntries.push({ id: cId, count: cnt, color: CROPS[cId]?.color || '#4ade80' });
      }
    });
  }
  const fertCount = fertilizerStock || 0;
  const siloTotal = feedCount + seedsTotal + fertCount;
  const safeSiloCap = Math.max(1, siloCapacity);

  const feedH = Math.round((feedCount / safeSiloCap) * winH);
  const seedsH = Math.round((seedsTotal / safeSiloCap) * winH);
  const fertH = Math.round((fertCount / safeSiloCap) * winH);

  let currentBottomY = winY + winH;

  if (feedCount > 0 && feedH > 0) {
    const h = Math.max(5, Math.min(currentBottomY - winY, feedH));
    const topY = currentBottomY - h;
    px(ctx, winX + 1, topY, winW - 2, h, '#ca8a04');
    px(ctx, winX + 1, topY, winW - 2, Math.min(2, h), '#fde047');
    const sackCount = Math.min(16, Math.ceil(feedCount / 2));
    for (let i = 0; i < sackCount; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const sx = winX + 2 + col * 7.5;
      const sy = currentBottomY - 6 - row * 6;
      if (sy >= topY) {
        px(ctx, sx, sy, 6, 4, '#78350f');
        px(ctx, sx + 1, sy + 1, 4, 2, '#facc15');
      }
    }
    currentBottomY = topY;
  }

  if (seedsTotal > 0 && currentBottomY > winY) {
    const h = Math.max(6, Math.min(currentBottomY - winY, seedsH));
    const topY = currentBottomY - h;
    px(ctx, winX + 1, topY, winW - 2, h, '#14532d');
    px(ctx, winX + 1, topY, winW - 2, 1, '#4ade80');
    const seedPouchColors: string[] = [];
    seedEntries.forEach((se) => {
      const pouches = Math.max(1, Math.min(8, Math.ceil(se.count / 2)));
      for (let k = 0; k < pouches; k++) seedPouchColors.push(se.color);
    });
    seedPouchColors.slice(0, 24).forEach((colHex, idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const pxX = winX + 2 + col * 6;
      const pxY = currentBottomY - 6 - row * 5;
      if (pxY >= topY - 1) {
        px(ctx, pxX, pxY, 5, 4, INK);
        px(ctx, pxX + 1, pxY + 1, 3, 2, colHex);
      }
    });
    currentBottomY = topY;
  }

  if (fertCount > 0 && currentBottomY > winY) {
    const h = Math.max(5, Math.min(currentBottomY - winY, fertH));
    const topY = currentBottomY - h;
    px(ctx, winX + 1, topY, winW - 2, h, '#9a3412');
    const fertBags = Math.min(12, fertCount);
    for (let i = 0; i < fertBags; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const fx = winX + 2 + col * 7.5;
      const fy = currentBottomY - 6 - row * 5;
      if (fy >= winY) {
        px(ctx, fx, fy, 6, 4, INK);
        px(ctx, fx + 1, fy + 1, 4, 2, '#f97316');
        px(ctx, fx + 2, fy + 1, 2, 1, '#fef08a');
      }
    }
  }

  // Plaquinha do Silo
  px(ctx, sX - 1, oy + H - 10, sW + 2, 11, INK);
  px(ctx, sX, oy + H - 9, sW, 9, clampedSilo >= 1 ? '#fecaca' : '#e0f2fe');
  ctx.fillStyle = clampedSilo >= 1 ? '#991b1b' : '#0c4a6e';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SILO ${siloTotal}/${siloCapacity}`, sX + sW / 2, oy + H - 2.5);

  // ==========================================================================
  // 2. GRANDE CELEIRO DE MADEIRA & TELHADO ESCALONADO (Direita: ox + 64 até ox + 188)
  // ==========================================================================
  const bX = ox + 64;
  const bW = 124;
  const barnTop = oy + 32;
  const barnH = oy + H - 10 - barnTop;

  const barnWallColor =
    barnLevel >= 5 ? '#991b1b' : barnLevel >= 3 ? '#b83227' : '#c26d2d';
  const barnRoofColor =
    barnLevel >= 5 ? '#ca8a04' : barnLevel >= 3 ? '#991b1b' : '#b54624';

  // Paredes do Celeiro com tábuas verticais e fundação de pedra
  px(ctx, bX, barnTop, bW, barnH, INK);
  px(ctx, bX + 2, barnTop + 2, bW - 4, barnH - 4, barnWallColor);
  for (let wx = bX + 8; wx < bX + bW - 6; wx += 8) {
    px(ctx, wx, barnTop + 2, 2, barnH - 12, shadeHex(barnWallColor, 0.8));
  }
  // Fundação de pedra
  px(ctx, bX + 2, oy + H - 18, bW - 4, 6, '#64748b');
  // Pilares de madeira nos cantos
  px(ctx, bX + 2, barnTop + 2, 5, barnH - 4, '#5c2d10');
  px(ctx, bX + bW - 7, barnTop + 2, 5, barnH - 4, '#5c2d10');

  // Grande Telhado Escalonado em Duas Águas (idêntico à qualidade da Casa!)
  drawShingledRoof(ctx, bX - 4, oy + 6, bW + 8, 28, barnRoofColor);
  // Frontão triangular de feno no topo do celeiro
  px(ctx, bX + Math.floor(bW / 2) - 14, oy + 12, 28, 16, INK);
  px(ctx, bX + Math.floor(bW / 2) - 12, oy + 14, 24, 12, '#2b1408');
  px(ctx, bX + Math.floor(bW / 2) - 10, oy + 19, 20, 6, '#eab308');
  px(ctx, bX + Math.floor(bW / 2) - 8, oy + 18, 16, 3, '#fef08a');

  // Interior Aberto do Celeiro com 3 Andares de Prateleiras Visíveis no Mapa
  const inX = bX + 10;
  const inW = bW - 20; // 104px
  const inY = barnTop + 6;
  const inH = oy + H - 18 - inY;
  px(ctx, inX - 2, inY - 2, inW + 4, inH + 4, INK);
  px(ctx, inX, inY, inW, inH, '#261207');

  // Vigas internas
  px(ctx, inX + 34, inY, 2, inH, '#4e260e');
  px(ctx, inX + 68, inY, 2, inH, '#4e260e');

  // 3 Prateleiras Horizontais
  const shelf3Y = inY + Math.floor(inH * 0.33);
  const shelf2Y = inY + Math.floor(inH * 0.66);
  const shelf1Y = inY + inH - 2;
  px(ctx, inX, shelf3Y, inW, 2, '#9a5a2a');
  px(ctx, inX, shelf2Y, inW, 2, '#9a5a2a');
  px(ctx, inX, shelf1Y, inW, 2, '#9a5a2a');

  const cropIds: ProductId[] = [
    'lettuce',
    'carrot',
    'wheat',
    'corn',
    'tomato',
    'strawberry',
    'pumpkin',
    'sunflower',
    'apple',
  ];
  const animalIds: ProductId[] = ['egg', 'milk', 'wool', 'truffle', 'honey'];
  const artisanIds: ProductId[] = [
    'flour',
    'cheese',
    'butter',
    'bread',
    'honey_bread',
    'strawberry_pie',
  ];

  const buildShelfCrates = (ids: ProductId[], maxSlots: number): ProductId[] => {
    if (!inventory) return [];
    const list: ProductId[] = [];
    ids.forEach((id) => {
      const qty = inventory[id] || 0;
      if (qty > 0) {
        const boxes = Math.max(1, Math.ceil(qty / Math.max(1, Math.ceil(barnCapacity / 26))));
        for (let i = 0; i < boxes; i++) list.push(id);
      }
    });
    return list.slice(0, maxSlots);
  };

  const shelf1Crates = buildShelfCrates(cropIds, 10);
  const shelf2Crates = buildShelfCrates(animalIds, 10);
  const shelf3Crates = buildShelfCrates(artisanIds, 10);

  shelf1Crates.forEach((prodId, idx) => {
    drawMiniBarnProductOnMap(ctx, inX + 2 + idx * 10, shelf1Y - 10, prodId);
  });
  shelf2Crates.forEach((prodId, idx) => {
    drawMiniBarnProductOnMap(ctx, inX + 2 + idx * 10, shelf2Y - 10, prodId);
  });
  shelf3Crates.forEach((prodId, idx) => {
    drawMiniBarnProductOnMap(ctx, inX + 2 + idx * 10, shelf3Y - 10, prodId);
  });

  if (clampedBarn > 0.45 && shelf2Crates.length < 10 && shelf1Crates.length > 0) {
    const extraCount = Math.min(10 - shelf2Crates.length, Math.floor((clampedBarn - 0.35) * 14));
    for (let i = 0; i < extraCount; i++) {
      const slotIdx = shelf2Crates.length + i;
      const pId = shelf1Crates[i % shelf1Crates.length];
      drawMiniBarnProductOnMap(ctx, inX + 2 + slotIdx * 10, shelf2Y - 10, pId);
    }
  }

  // Plaquinha Superior do Celeiro
  const barnTotal = Math.round(clampedBarn * barnCapacity);
  px(ctx, bX + 8, oy - 6, bW - 16, 12, INK);
  px(
    ctx,
    bX + 9,
    oy - 5,
    bW - 18,
    10,
    clampedBarn >= 1 ? '#fecaca' : barnLevel >= 5 ? '#fde047' : '#fef3c7'
  );
  ctx.fillStyle = clampedBarn >= 1 ? '#991b1b' : '#4e2a12';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `CELEIRO NV.${barnLevel}/5 · ${barnTotal}/${barnCapacity}`,
    bX + bW / 2,
    oy + 2.5
  );

  // Barra inferior de ocupação
  px(ctx, bX + 6, oy + H - 9, bW - 12, 7, INK);
  const barnBarW = Math.min(bW - 16, Math.round(clampedBarn * (bW - 16)));
  px(
    ctx,
    bX + 8,
    oy + H - 7,
    barnBarW,
    3,
    clampedBarn >= 0.9 ? '#ef4444' : clampedBarn >= 0.65 ? '#f59e0b' : '#22c55e'
  );
}

export function drawStoneWell(ctx: CanvasRenderingContext2D, tx: number, ty: number) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 3 * TILE_PX; // 96px
  const H = 3 * TILE_PX; // 96px

  // Praçinha circular de pedras em volta do poço
  px(ctx, ox + 6, oy + H - 22, W - 12, 16, 'rgba(20, 12, 8, 0.24)');
  const stones = [
    { x: 10, y: 74, w: 14, h: 8 },
    { x: 28, y: 78, w: 16, h: 8 },
    { x: 48, y: 79, w: 16, h: 8 },
    { x: 68, y: 74, w: 16, h: 8 },
  ];
  stones.forEach((s) => {
    px(ctx, ox + s.x, oy + s.y, s.w, s.h, INK);
    px(ctx, ox + s.x + 1, oy + s.y + 1, s.w - 2, s.h - 2, '#94a3b8');
    px(ctx, ox + s.x + 2, oy + s.y + 1, s.w - 5, 2, '#cbd5e1');
  });

  // Base cilíndrica de alvenaria de pedra do Poço
  px(ctx, ox + 16, oy + 44, 64, 38, INK);
  px(ctx, ox + 18, oy + 46, 60, 34, '#64748b');
  for (let py = 48; py < 76; py += 7) {
    for (let pxX = 20; pxX < 70; pxX += 11) {
      const shift = py % 14 === 0 ? 4 : 0;
      px(ctx, ox + pxX + shift, oy + py, 9, 5, '#94a3b8');
      px(ctx, ox + pxX + shift, oy + py, 7, 2, '#cbd5e1');
    }
  }
  // Musgo e florzinha na base da pedra
  px(ctx, ox + 20, oy + 72, 8, 4, '#22c55e');
  px(ctx, ox + 68, oy + 70, 6, 5, '#16a34a');
  px(ctx, ox + 70, oy + 68, 3, 3, '#facc15');

  // Espelho d'água cristalino no topo da borda
  px(ctx, ox + 24, oy + 48, 48, 12, INK);
  px(ctx, ox + 26, oy + 50, 44, 8, '#0284c7');
  px(ctx, ox + 30, oy + 51, 32, 3, '#7dd3fc');
  px(ctx, ox + 36, oy + 55, 16, 2, '#38bdf8');

  // Pilares de madeira sustentando o telhado do poço
  px(ctx, ox + 20, oy + 20, 8, 32, INK);
  px(ctx, ox + 22, oy + 22, 4, 28, '#8c5024');
  px(ctx, ox + 22, oy + 22, 2, 28, '#c77f3c');
  px(ctx, ox + 68, oy + 20, 8, 32, INK);
  px(ctx, ox + 70, oy + 22, 4, 28, '#8c5024');
  px(ctx, ox + 70, oy + 22, 2, 28, '#c77f3c');

  // Eixo da manivela, corda e balde pendurado
  px(ctx, ox + 26, oy + 30, 44, 5, INK);
  px(ctx, ox + 28, oy + 31, 40, 3, '#9a5824');
  px(ctx, ox + 74, oy + 29, 7, 3, '#475569');
  px(ctx, ox + 79, oy + 29, 3, 8, '#475569');
  px(ctx, ox + 46, oy + 30, 5, 18, '#eab308'); // corda
  // Baldinho de madeira
  px(ctx, ox + 42, oy + 42, 13, 11, INK);
  px(ctx, ox + 44, oy + 44, 9, 7, '#a16207');
  px(ctx, ox + 44, oy + 47, 9, 2, '#475569');

  // Telhadinho de telhas escalonadas
  drawShingledRoof(ctx, ox + 10, oy + 4, 76, 22, '#b54624');
}

export function drawMarketStall(ctx: CanvasRenderingContext2D, tx: number, ty: number) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 4 * TILE_PX; // 128px
  const H = 4 * TILE_PX; // 128px

  // Sombra da loja/empório
  px(ctx, ox + 6, oy + H - 14, W - 12, 12, 'rgba(20, 12, 8, 0.28)');

  // Estrutura de madeira e pedra do Empório Rural
  px(ctx, ox + 8, oy + 36, W - 16, H - 46, INK);
  px(ctx, ox + 10, oy + 38, W - 20, H - 50, '#e6cc9c');
  // Tábuas verticais sutis
  for (let wx = ox + 18; wx < ox + W - 14; wx += 10) {
    px(ctx, wx, oy + 38, 2, H - 58, '#d4b57e');
  }
  // Fundação de pedra
  px(ctx, ox + 10, oy + H - 20, W - 20, 8, '#64748b');
  for (let bx = ox + 12; bx < ox + W - 18; bx += 10) {
    px(ctx, bx, oy + H - 19, 8, 5, '#94a3b8');
  }

  // Telhado escalonado superior (estilo Casa da Fazenda)
  drawShingledRoof(ctx, ox + 4, oy + 6, W - 8, 30, '#991b1b');

  // Placa de madeira "EMPÓRIO" no frontão do telhado
  px(ctx, ox + 32, oy + 14, 64, 14, INK);
  px(ctx, ox + 34, oy + 16, 60, 10, '#fef3c7');
  ctx.fillStyle = '#4e2a12';
  ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('EMPÓRIO VALE', ox + W / 2, oy + 23.5);

  // Interior da vitrine atrás do balcão
  px(ctx, ox + 16, oy + 44, W - 32, 34, INK);
  px(ctx, ox + 18, oy + 46, W - 36, 30, '#3d1e0c');
  // Prateleira com potes de mel e sacos de grãos ao fundo
  px(ctx, ox + 20, oy + 58, W - 40, 3, '#8c5024');
  px(ctx, ox + 24, oy + 50, 7, 8, '#f59e0b');
  px(ctx, ox + 34, oy + 50, 7, 8, '#ef4444');
  px(ctx, ox + 44, oy + 51, 8, 7, '#facc15');
  px(ctx, ox + 78, oy + 50, 8, 8, '#fef3c7');
  px(ctx, ox + 90, oy + 50, 8, 8, '#22c55e');

  // Toldo listrado vermelho e creme sobre o balcão
  px(ctx, ox + 10, oy + 34, W - 20, 18, INK);
  for (let sx = ox + 12; sx < ox + W - 14; sx += 16) {
    px(ctx, sx, oy + 36, 8, 13, '#dc2626');
    px(ctx, sx, oy + 36, 8, 3, '#ef4444');
    px(ctx, sx + 8, oy + 36, 8, 13, '#fef3c7');
    px(ctx, sx + 1, oy + 49, 6, 3, '#991b1b');
    px(ctx, sx + 9, oy + 49, 6, 3, '#e2c993');
  }

  // Balcão principal de madeira com caixotes cheios de frutas e verduras
  px(ctx, ox + 12, oy + 76, W - 24, 34, INK);
  px(ctx, ox + 14, oy + 78, W - 28, 30, '#a86327');
  px(ctx, ox + 14, oy + 78, W - 28, 5, '#deb06d');
  for (let bx = ox + 24; bx < ox + W - 20; bx += 14) {
    px(ctx, bx, oy + 83, 2, 24, '#6e3a14');
  }

  // 4 Caixotes coloridos expostos sobre o balcão
  const crates = [
    { x: ox + 16, c: '#ef4444', hi: '#fca5a5' }, // Maçãs / Tomates
    { x: ox + 40, c: '#22c55e', hi: '#86efac' }, // Alfaces
    { x: ox + 64, c: '#facc15', hi: '#fef08a' }, // Milho / Queijos
    { x: ox + 88, c: '#fb923c', hi: '#fed7aa' }, // Cenouras / Abóboras
  ];
  crates.forEach((cr) => {
    px(ctx, cr.x, oy + 66, 22, 16, INK);
    px(ctx, cr.x + 2, oy + 72, 18, 8, '#7c431b');
    px(ctx, cr.x + 2, oy + 68, 18, 6, cr.c);
    px(ctx, cr.x + 4, oy + 68, 5, 3, cr.hi);
    px(ctx, cr.x + 12, oy + 69, 5, 3, cr.hi);
  });

  // Lanterna quente pendurada à direita
  px(ctx, ox + W - 14, oy + 52, 7, 10, INK);
  px(ctx, ox + W - 13, oy + 54, 5, 6, '#fde047');
}

export function drawTractorGarage(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  tractorLevel: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 4 * TILE_PX; // 128px
  const H = 4 * TILE_PX; // 128px

  // Sombra da garagem
  px(ctx, ox + 4, oy + H - 14, W - 8, 12, 'rgba(20, 12, 8, 0.30)');

  // Corpo principal em tábuas de madeira rústica com fundação de pedra
  px(ctx, ox + 6, oy + 36, W - 12, H - 46, INK);
  px(ctx, ox + 8, oy + 38, W - 16, H - 50, '#9c5a24');
  for (let wx = ox + 16; wx < ox + W - 12; wx += 9) {
    px(ctx, wx, oy + 38, 2, H - 58, '#7a4217');
  }
  // Fundação de pedra
  px(ctx, ox + 8, oy + H - 20, W - 16, 8, '#64748b');
  for (let bx = ox + 10; bx < ox + W - 16; bx += 10) {
    px(ctx, bx, oy + H - 19, 8, 5, '#94a3b8');
  }

  // Telhado escalonado de ardósia metálica + sótão de ferramentas
  drawShingledRoof(ctx, ox + 2, oy + 6, W - 4, 32, '#475569');
  // Janelinha redonda/quadrada do sótão
  px(ctx, ox + 52, oy + 14, 24, 14, INK);
  px(ctx, ox + 54, oy + 16, 20, 10, '#0f172a');
  px(ctx, ox + 55, oy + 17, 8, 8, '#38bdf8');
  px(ctx, ox + 65, oy + 17, 8, 8, '#38bdf8');

  // Vão grande da Garagem com portas duplas abertas nas laterais
  px(ctx, ox + 20, oy + 46, W - 40, H - 56, INK);
  px(ctx, ox + 22, oy + 48, W - 44, H - 60, '#1f1007');
  // Piso de concreto/pedra interno
  px(ctx, ox + 22, oy + H - 26, W - 44, 14, '#475569');

  // Portas de madeira abertas com dobradiças de ferro
  px(ctx, ox + 10, oy + 48, 10, H - 60, INK);
  px(ctx, ox + 12, oy + 50, 6, H - 64, '#b86f30');
  px(ctx, ox + 12, oy + 58, 6, 3, '#334155');
  px(ctx, ox + 12, oy + H - 30, 6, 3, '#334155');

  px(ctx, ox + W - 20, oy + 48, 10, H - 60, INK);
  px(ctx, ox + W - 18, oy + 50, 6, H - 64, '#b86f30');
  px(ctx, ox + W - 18, oy + 58, 6, 3, '#334155');
  px(ctx, ox + W - 18, oy + H - 30, 6, 3, '#334155');

  // Galão vermelho de combustível e barril de óleo no canto
  px(ctx, ox + 26, oy + H - 34, 10, 13, INK);
  px(ctx, ox + 27, oy + H - 33, 8, 11, '#dc2626');
  px(ctx, ox + 29, oy + H - 35, 4, 2, '#facc15');

  if (tractorLevel > 0) {
    drawPixelTractor(ctx, ox + 40, oy + 64, 1);
  } else {
    px(ctx, ox + 36, oy + 68, 56, 22, INK);
    px(ctx, ox + 38, oy + 70, 52, 18, '#fef3c7');
    ctx.fillStyle = '#4e2a12';
    ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GARAGEM', ox + W / 2, oy + 78);
    ctx.fillStyle = '#9a3412';
    ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
    ctx.fillText('TRATOR', ox + W / 2, oy + 85);
  }
}

export function drawArtisanBuilding(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  type: MachineType,
  unlocked: boolean,
  isWorking: boolean,
  hasReady: boolean,
  timeSec: number,
  progress = 0,
  w?: number,
  h?: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const tileW = w || 4;
  const tileH = h || (type === 'windmill' ? 5 : 4);
  const W = tileW * TILE_PX;
  const H = tileH * TILE_PX;

  // Vibração viva quando a máquina está em produção
  const workBounce = isWorking ? Math.floor(Math.sin(timeSec * 16) * 1.2) : 0;

  if (!unlocked) {
    const label =
      type === 'windmill' ? 'MOINHO' : type === 'dairy' ? 'QUEIJARIA' : 'PADARIA';
    const accent =
      type === 'windmill' ? '#dc2626' : type === 'dairy' ? '#0284c7' : '#ea580c';
    drawConstructionPlotSite(ctx, ox, oy, W, H, label, accent, 'building');
    return;
  }

  if (type === 'windmill') {
    // =========================================================================
    // MOINHO DE VENTO 32-BIT (4x5 tiles = 128x160 px): Torre de pedra e enxaimel,
    // cúpula de telhas vermelhas, sacos de farinha e 4 pás de madeira/lona giratórias!
    // =========================================================================
    px(ctx, ox + 12, oy + H - 16, W - 24, 14, 'rgba(20, 12, 8, 0.30)');

    // Base octogonal de pedra cortada
    px(ctx, ox + 18, oy + H - 56, W - 36, 46, INK);
    px(ctx, ox + 20, oy + H - 54, W - 40, 42, '#64748b');
    for (let sy = oy + H - 52; sy < oy + H - 16; sy += 8) {
      for (let sx = ox + 22; sx < ox + W - 28; sx += 12) {
        const shift = ((sy - oy) % 16 === 0) ? 4 : 0;
        px(ctx, sx + shift, sy, 10, 6, '#94a3b8');
        px(ctx, sx + shift, sy, 8, 2, '#cbd5e1');
      }
    }

    // Corpo afunilado da Torre em reboco creme + vigas de carvalho (enxaimel)
    px(ctx, ox + 26, oy + 46 + workBounce, W - 52, H - 98 - workBounce, INK);
    px(ctx, ox + 28, oy + 48 + workBounce, W - 56, H - 102 - workBounce, '#efe2c6');
    // Iluminação lateral esquerda e sombra direita para volume 3D
    px(ctx, ox + 28, oy + 48 + workBounce, 16, H - 102 - workBounce, '#faf2df');
    px(ctx, ox + W - 40, oy + 48 + workBounce, 12, H - 102 - workBounce, '#d9c49e');

    // Vigas de madeira horizontais e verticais (enxaimel rural)
    px(ctx, ox + 28, oy + 76 + workBounce, W - 56, 4, '#6e3a14');
    px(ctx, ox + 28, oy + H - 58, W - 56, 4, '#6e3a14');
    px(ctx, ox + 40, oy + 48 + workBounce, 3, H - 104 - workBounce, '#7c431b');
    px(ctx, ox + W - 43, oy + 48 + workBounce, 3, H - 104 - workBounce, '#7c431b');

    // Varanda circular de madeira na altura média
    px(ctx, ox + 16, oy + H - 62, W - 32, 8, INK);
    px(ctx, ox + 18, oy + H - 60, W - 36, 4, '#b86f30');
    for (let rx = ox + 22; rx < ox + W - 22; rx += 8) {
      px(ctx, rx, oy + H - 67, 3, 7, '#5c2d10');
    }
    px(ctx, ox + 18, oy + H - 69, W - 36, 3, '#8c5024');

    // Janela em arco no segundo andar
    drawDetailedWindow(ctx, ox + 54, oy + 82 + workBounce, 20, 16, '#b91c1c', isWorking, false);

    // Porta pesada em arco de carvalho com degrau de pedra
    px(ctx, ox + 48, oy + H - 46, 32, 36, INK);
    px(ctx, ox + 50, oy + H - 44, 28, 34, '#6e3a14');
    for (let dx = ox + 54; dx < ox + 76; dx += 6) {
      px(ctx, dx, oy + H - 44, 2, 34, '#4e260e');
    }
    px(ctx, ox + 50, oy + H - 44, 28, 4, '#9c5a24'); // arco superior
    px(ctx, ox + 71, oy + H - 28, 4, 4, '#facc15'); // maçaneta de latão
    px(ctx, ox + 44, oy + H - 12, 40, 6, '#94a3b8'); // degrau

    // Sacos de farinha e feixes de trigo empilhados à esquerda e direita da porta
    px(ctx, ox + 16, oy + H - 26, 16, 16, INK);
    px(ctx, ox + 18, oy + H - 24, 12, 12, '#fef3c7');
    px(ctx, ox + 18, oy + H - 19, 12, 2, '#dc2626');
    px(ctx, ox + 28, oy + H - 22, 14, 12, INK);
    px(ctx, ox + 30, oy + H - 20, 10, 8, '#f5e4bc');

    px(ctx, ox + W - 36, oy + H - 28, 16, 18, INK);
    px(ctx, ox + W - 34, oy + H - 26, 12, 14, '#eab308');
    px(ctx, ox + W - 34, oy + H - 20, 12, 2, '#9a3412');

    // Cúpula cônica de telhas vermelhas escalonadas + cata-vento no topo
    drawShingledRoof(ctx, ox + 20, oy + 20 + workBounce, W - 40, 28, '#c82323');
    px(ctx, ox + 32, oy + 12 + workBounce, W - 64, 10, INK);
    px(ctx, ox + 34, oy + 14 + workBounce, W - 68, 6, '#ef4444');
    // Cata-vento no ápice
    px(ctx, ox + 63, oy + 2 + workBounce, 2, 12, '#334155');
    px(ctx, ox + 58, oy + 5 + workBounce, 12, 2, '#facc15');

    // Partículas de farinha quando moendo
    if (isWorking) {
      const pShift = Math.floor((timeSec * 22) % 18);
      px(ctx, ox + 22 - pShift, oy + 86, 3, 3, '#fef3c7');
      px(ctx, ox + W - 24 + pShift, oy + 78, 3, 3, '#fde047');
      px(ctx, ox + 60, oy + H - 30 - (pShift % 10), 3, 3, '#ffffff');
    }

    // GRANDES PÁS DE MADEIRA E LONA TRELIÇADA GIRANDO SUAVEMENTE!
    ctx.save();
    ctx.translate(ox + W / 2, oy + 52 + workBounce);
    ctx.rotate(isWorking ? timeSec * 3.2 : timeSec * 0.42);

    for (let arm = 0; arm < 4; arm++) {
      ctx.save();
      ctx.rotate((arm * Math.PI) / 2);
      // Longarina principal de carvalho
      px(ctx, -3, -52, 6, 52, INK);
      px(ctx, -2, -51, 4, 50, '#7c431b');
      px(ctx, -1, -51, 2, 50, '#b86f30');
      // Tela / Lona treliçada ao lado da longarina
      px(ctx, 3, -50, 14, 38, INK);
      px(ctx, 4, -49, 12, 36, isWorking ? '#fef9c3' : '#f5ebd6');
      // Travessas horizontais da treliça da vela
      for (let ry = -44; ry <= -18; ry += 7) {
        px(ctx, 3, ry, 14, 2, '#9c5a24');
      }
      px(ctx, 9, -49, 2, 36, '#b86f30');
      ctx.restore();
    }
    // Cubo central reforçado de ferro
    px(ctx, -8, -8, 16, 16, INK);
    px(ctx, -6, -6, 12, 12, '#7c431b');
    px(ctx, -3, -3, 6, 6, '#facc15');
    ctx.restore();
  } else if (type === 'dairy') {
    // =========================================================================
    // QUEIJARIA ARTESANAL 32-BIT (4x4 tiles = 128x128 px): Chalé creme e pedra,
    // telhado azul-ardósia escalonado, latões de leite e prateleira de queijos!
    // =========================================================================
    px(ctx, ox + 6, oy + H - 14, W - 12, 12, 'rgba(20, 12, 8, 0.28)');

    // Chaminé de pedra soltando vapor quando produzindo
    px(ctx, ox + 20, oy + 4 + workBounce, 16, 26, INK);
    px(ctx, ox + 22, oy + 6 + workBounce, 12, 22, '#64748b');
    px(ctx, ox + 24, oy + 8 + workBounce, 8, 5, '#94a3b8');
    if (isWorking) {
      for (let s = 0; s < 3; s++) {
        const rise = (timeSec * 16 + s * 7) % 20;
        const sx = ox + 24 + Math.sin(timeSec * 4 + s) * 3;
        px(ctx, sx, oy - 2 - rise, 5, 5, 'rgba(255, 255, 255, 0.85)');
      }
    }

    // Corpo principal do chalé (reboco creme + fundação de pedra + vigas)
    px(ctx, ox + 8, oy + 42 + workBounce, W - 16, H - 52 - workBounce, INK);
    px(ctx, ox + 10, oy + 44 + workBounce, W - 20, H - 56 - workBounce, '#faf0d7');
    px(ctx, ox + 10, oy + 44 + workBounce, 14, H - 56 - workBounce, '#fff8e8');
    // Vigas de madeira nos cantos
    px(ctx, ox + 10, oy + 44 + workBounce, 5, H - 64 - workBounce, '#8c5024');
    px(ctx, ox + W - 15, oy + 44 + workBounce, 5, H - 64 - workBounce, '#8c5024');
    // Fundação de pedra
    px(ctx, ox + 10, oy + H - 20, W - 20, 8, '#64748b');
    for (let bx = ox + 12; bx < ox + W - 18; bx += 10) {
      px(ctx, bx, oy + H - 19, 8, 5, '#94a3b8');
    }

    // Telhado escalonado Azul-Ardósia
    drawShingledRoof(ctx, ox + 4, oy + 14 + workBounce, W - 8, 32, '#0369a1');

    // Emblema de Roda de Queijo no frontão
    px(ctx, ox + 50, oy + 20 + workBounce, 28, 18, INK);
    px(ctx, ox + 52, oy + 22 + workBounce, 24, 14, '#fef3c7');
    px(ctx, ox + 56, oy + 24 + workBounce, 16, 10, '#facc15');
    px(ctx, ox + 59, oy + 26 + workBounce, 3, 3, '#ca8a04');
    px(ctx, ox + 66, oy + 28 + workBounce, 3, 3, '#ca8a04');

    // Porta de carvalho à esquerda
    px(ctx, ox + 20, oy + 68, 24, 42, INK);
    px(ctx, ox + 22, oy + 70, 20, 38, '#7c431b');
    px(ctx, ox + 26, oy + 74, 12, 12, '#38bdf8');
    px(ctx, ox + 37, oy + 92, 3, 3, '#facc15');

    // Janela com venezianas azuis e floreira
    drawDetailedWindow(ctx, ox + 58, oy + 58 + workBounce, 24, 20, '#0284c7', isWorking, true);

    // Prateleira lateral com Rodas de Queijo maturando + Latões de Leite prateados!
    px(ctx, ox + 90, oy + 62, 24, 24, INK);
    px(ctx, ox + 92, oy + 64, 20, 20, '#6e3a14');
    px(ctx, ox + 93, oy + 66, 18, 7, '#facc15');
    px(ctx, ox + 93, oy + 75, 18, 7, '#eab308');

    // 2 Latões de leite na varanda
    [ox + 50, ox + 62].forEach((mx) => {
      px(ctx, mx, oy + H - 28, 10, 16, INK);
      px(ctx, mx + 1, oy + H - 26, 8, 13, '#e2e8f0');
      px(ctx, mx + 2, oy + H - 26, 3, 12, '#ffffff');
      px(ctx, mx + 2, oy + H - 28, 6, 3, '#0284c7');
    });

    if (isWorking) {
      const bub = Math.floor((timeSec * 16) % 14);
      px(ctx, ox + 66, oy + 52 - bub, 4, 4, '#ffffff');
      px(ctx, ox + 100, oy + 56 - (bub % 10), 3, 3, '#fef08a');
    }
  } else {
    // =========================================================================
    // PADARIA DO VALE 32-BIT (4x4 tiles = 128x128 px): Tijolo e madeira,
    // forno abobadado de pedra aceso, chaminé fumegante, vitrine de pães e lenha!
    // =========================================================================
    px(ctx, ox + 6, oy + H - 14, W - 12, 12, 'rgba(20, 12, 8, 0.28)');

    // Chaminé alta de tijolos à direita
    px(ctx, ox + W - 34, oy + 2 + workBounce, 18, 32, INK);
    px(ctx, ox + W - 32, oy + 4 + workBounce, 14, 28, '#9a3412');
    for (let cy = oy + 8; cy < oy + 28; cy += 6) {
      px(ctx, ox + W - 31, cy + workBounce, 6, 4, '#c2410c');
      px(ctx, ox + W - 24, cy + workBounce, 5, 4, '#b45309');
    }
    if (isWorking) {
      for (let s = 0; s < 4; s++) {
        const rise = (timeSec * 18 + s * 6) % 24;
        const sx = ox + W - 28 + Math.sin(timeSec * 4 + s) * 4;
        const sz = 5 + Math.floor(rise / 7);
        px(ctx, sx, oy - 4 - rise, sz, sz, s % 2 === 0 ? 'rgba(248, 250, 252, 0.88)' : 'rgba(226, 232, 240, 0.75)');
      }
    }

    // Corpo principal da Padaria (reboco quente + base de tijolos)
    px(ctx, ox + 8, oy + 42 + workBounce, W - 16, H - 52 - workBounce, INK);
    px(ctx, ox + 10, oy + 44 + workBounce, W - 20, H - 56 - workBounce, '#fde2c4');
    // Base de tijolos vermelhos
    px(ctx, ox + 10, oy + H - 28, W - 20, 16, '#9a3412');
    for (let by = oy + H - 26; by < oy + H - 14; by += 5) {
      for (let bx = ox + 12; bx < ox + W - 18; bx += 10) {
        const sh = ((by - oy) % 10 === 0) ? 4 : 0;
        px(ctx, bx + sh, by, 7, 3, '#c2410c');
      }
    }

    // Telhado escalonado Terracota
    drawShingledRoof(ctx, ox + 4, oy + 14 + workBounce, W - 8, 32, '#c2410c');

    // Porta de madeira à esquerda com lanterna acesa
    px(ctx, ox + 16, oy + 66, 24, 44, INK);
    px(ctx, ox + 18, oy + 68, 20, 40, '#6e3a14');
    px(ctx, ox + 22, oy + 72, 12, 12, '#fef08a');
    px(ctx, ox + 33, oy + 90, 3, 3, '#facc15');

    // Vitrine com toldo listrado exibindo pães dourados e tortas!
    px(ctx, ox + 44, oy + 52, 38, 12, INK);
    for (let ax = ox + 46; ax < ox + 80; ax += 8) {
      px(ctx, ax, oy + 54, 4, 8, '#dc2626');
      px(ctx, ax + 4, oy + 54, 4, 8, '#fef3c7');
    }
    px(ctx, ox + 46, oy + 64, 34, 24, INK);
    px(ctx, ox + 48, oy + 66, 30, 20, isWorking ? '#fef08a' : '#78350f');
    // Pães dourados na vitrine
    px(ctx, ox + 50, oy + 76, 10, 7, '#d97706');
    px(ctx, ox + 51, oy + 75, 8, 3, '#fde68a');
    px(ctx, ox + 64, oy + 76, 10, 7, '#f43f5e'); // torta de morango
    px(ctx, ox + 65, oy + 79, 8, 4, '#d97706');

    // Forno a lenha abobadado de tijolos à direita com brasa acesa!
    px(ctx, ox + 84, oy + 60, 34, 48, INK);
    px(ctx, ox + 86, oy + 62, 30, 44, '#7c2d12');
    px(ctx, ox + 88, oy + 64, 26, 10, '#b45309');
    // Boca do forno em arco
    px(ctx, ox + 90, oy + 72, 22, 20, INK);
    px(ctx, ox + 92, oy + 74, 18, 16, isWorking ? '#f97316' : '#291206');
    if (isWorking) {
      const flick = Math.floor(timeSec * 14) % 2 === 0 ? 2 : 0;
      px(ctx, ox + 95, oy + 78 - flick, 12, 10 + flick, '#fef08a');
      px(ctx, ox + 98, oy + 81, 6, 6, '#ffffff');
    }
    // Pilha de lenha sob o forno
    for (let lx = ox + 88; lx <= ox + 108; lx += 6) {
      px(ctx, lx, oy + 96, 5, 8, '#8c5024');
      px(ctx, lx + 1, oy + 98, 3, 4, '#deb06d');
    }
  }

  // Barra de Progresso de Produção ao vivo na frente da Usina
  if (isWorking) {
    const barY = oy + H - 10;
    const barW = W - 24;
    px(ctx, ox + 12, barY, barW, 8, INK);
    px(ctx, ox + 13, barY + 1, barW - 2, 6, '#291509');
    const fillW = Math.max(2, Math.min(barW - 4, Math.round((progress / 100) * (barW - 4))));
    px(ctx, ox + 14, barY + 2, fillW, 4, '#22c55e');
    px(ctx, ox + 14, barY + 2, fillW, 2, '#86efac');
  }

  if (hasReady) {
    drawThoughtBubble(ctx, ox + W / 2, oy + 6, '#f59e0b', '#fef08a', timeSec);
  }
}

export function drawGroveBuilding(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  type: GroveType,
  unlocked: boolean,
  level: number,
  readyProducts: number,
  progress: number,
  timeSec: number,
  w?: number,
  h?: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const tileW = w || 5;
  const tileH = h || (type === 'orchard' ? 5 : 4);
  const W = tileW * TILE_PX;
  const H = tileH * TILE_PX;

  if (!unlocked) {
    drawConstructionPlotSite(
      ctx,
      ox,
      oy,
      W,
      H,
      type === 'orchard' ? 'POMAR' : 'APIÁRIO',
      type === 'orchard' ? '#ef4444' : '#f59e0b',
      type === 'orchard' ? 'orchard' : 'apiary'
    );
    return;
  }

  if (type === 'orchard') {
    // =========================================================================
    // POMAR DE MACIEIRAS 32-BIT (5x5 tiles = 160x160 px):
    // Cerca de madeira com pilares de pedra, casinha de colheita, 4 macieiras
    // frondosas com maçãs vermelhas/douradas, escada de madeira e caixotes!
    // =========================================================================
    // Relva natural do pomar com trilha central suave
    px(ctx, ox + 4, oy + 4, W - 8, H - 8, '#5ea829');
    px(ctx, ox + 8, oy + 8, W - 16, H - 16, '#6ab830');
    // Trilha de terra batida até a entrada
    px(ctx, ox + Math.floor(W / 2) - 12, oy + 52, 24, H - 56, '#c7964e');
    px(ctx, ox + Math.floor(W / 2) - 8, oy + 56, 16, H - 62, '#d6a65c');

    // Cerca rústica perimetral com abertura frontal
    const drawFenceRail = (x: number, y: number, rw: number, rh: number) => {
      px(ctx, x, y, rw, rh, INK);
      px(ctx, x + 1, y + 1, rw - 2, rh - 2, '#a86327');
      px(ctx, x + 1, y + 1, rw - 2, 1, '#deb06d');
    };
    drawFenceRail(ox + 2, oy + 4, W - 4, 5);
    drawFenceRail(ox + 2, oy + 4, 5, H - 8);
    drawFenceRail(ox + W - 7, oy + 4, 5, H - 8);
    drawFenceRail(ox + 2, oy + H - 9, Math.floor(W / 2) - 18, 5);
    drawFenceRail(ox + Math.floor(W / 2) + 16, oy + H - 9, Math.floor(W / 2) - 18, 5);

    // Pilares de pedra nos 4 cantos
    [
      [ox + 1, oy + 2],
      [ox + W - 11, oy + 2],
      [ox + 1, oy + H - 14],
      [ox + W - 11, oy + H - 14],
    ].forEach(([pxX, pxY]) => {
      px(ctx, pxX, pxY, 10, 12, INK);
      px(ctx, pxX + 2, pxY + 2, 6, 8, '#94a3b8');
      px(ctx, pxX + 2, pxY + 2, 6, 3, '#cbd5e1');
    });

    // Mini Galpão de Colheita no topo central-esquerdo
    px(ctx, ox + 58, oy + 12, 44, 34, INK);
    px(ctx, ox + 60, oy + 24, 40, 20, '#b86f30');
    px(ctx, ox + 73, oy + 30, 14, 14, '#3b1c0a');
    drawShingledRoof(ctx, ox + 54, oy + 6, 52, 18, '#b54624');

    // 4 Macieiras frondosas 32-bit em fileiras simétricas
    const treePositions = [
      { cx: ox + 34, cy: oy + 48 },
      { cx: ox + W - 34, cy: oy + 48 },
      { cx: ox + 34, cy: oy + 112 },
      { cx: ox + W - 34, cy: oy + 112 },
    ];
    const visibleApples = readyProducts > 0 ? 5 : progress >= 50 ? 3 : progress >= 20 ? 1 : 0;

    treePositions.forEach((pos, idx) => {
      const sway = Math.floor(Math.sin(timeSec * 1.7 + idx * 1.3) * 1);
      // Sombra e tronco grosso com raízes
      px(ctx, pos.cx - 18, pos.cy + 16, 36, 7, 'rgba(20, 12, 8, 0.26)');
      px(ctx, pos.cx - 6, pos.cy + 2, 12, 18, INK);
      px(ctx, pos.cx - 4, pos.cy + 3, 8, 16, '#7c431b');
      px(ctx, pos.cx - 3, pos.cy + 3, 3, 15, '#a86327');

      // Copa em camadas ricas 32-bit
      px(ctx, pos.cx - 22 + sway, pos.cy - 24, 44, 30, INK);
      px(ctx, pos.cx - 20 + sway, pos.cy - 22, 40, 26, '#15803d');
      px(ctx, pos.cx - 18 + sway, pos.cy - 20, 36, 20, '#22c55e');
      px(ctx, pos.cx - 12 + sway, pos.cy - 18, 22, 10, '#4ade80');
      px(ctx, pos.cx - 8 + sway, pos.cy - 16, 10, 4, '#86efac');

      // Maçãs vermelhas e douradas penduradas
      const appleOffsets = [
        { dx: -12, dy: -12 },
        { dx: 6, dy: -14 },
        { dx: -4, dy: -4 },
        { dx: 11, dy: -4 },
        { dx: -13, dy: -2 },
      ];
      for (let a = 0; a < visibleApples; a++) {
        const ao = appleOffsets[a];
        px(ctx, pos.cx + ao.dx + sway, pos.cy + ao.dy, 5, 5, INK);
        px(
          ctx,
          pos.cx + ao.dx + 1 + sway,
          pos.cy + ao.dy + 1,
          3,
          3,
          a === 4 && level >= 2 ? '#facc15' : '#ef4444'
        );
        px(ctx, pos.cx + ao.dx + 1 + sway, pos.cy + ao.dy + 1, 1, 1, '#fecaca');
      }
    });

    // Escada de madeira apoiada na macieira inferior esquerda
    px(ctx, ox + 46, oy + 104, 3, 24, '#7c431b');
    px(ctx, ox + 55, oy + 104, 3, 24, '#7c431b');
    for (let ly = oy + 108; ly <= oy + 124; ly += 5) {
      px(ctx, ox + 47, ly, 10, 2, '#deb06d');
    }

    // Caixotes de maçãs colhidas junto à entrada
    const crateCount = readyProducts > 0 ? 2 : 1;
    for (let c = 0; c < crateCount; c++) {
      const cx = ox + 64 + c * 20;
      const cy = oy + H - 30;
      px(ctx, cx, cy, 16, 14, INK);
      px(ctx, cx + 2, cy + 5, 12, 7, '#9a5824');
      if (readyProducts > 0) {
        px(ctx, cx + 2, cy + 1, 5, 5, '#ef4444');
        px(ctx, cx + 8, cy + 1, 5, 5, c === 1 ? '#facc15' : '#dc2626');
      }
    }
  } else {
    // =========================================================================
    // APIÁRIO REAL 32-BIT (5x4 tiles = 160x128 px):
    // Jardim florido com cerca branca/madeira, quiosque de potes de mel,
    // até 4 colmeias escalonadas com telhadinho e abelhinhas voando!
    // =========================================================================
    px(ctx, ox + 4, oy + 4, W - 8, H - 8, '#65a30d');
    px(ctx, ox + 8, oy + 8, W - 16, H - 16, '#76ba1b');

    // Cerca clarinha de estacas de jardim
    px(ctx, ox + 2, oy + 4, W - 4, 5, INK);
    px(ctx, ox + 3, oy + 5, W - 6, 3, '#f5ebd6');
    px(ctx, ox + 2, oy + 4, 5, H - 8, INK);
    px(ctx, ox + 3, oy + 5, 3, H - 10, '#e6d6b5');
    px(ctx, ox + W - 7, oy + 4, 5, H - 8, INK);
    px(ctx, ox + W - 6, oy + 5, 3, H - 10, '#e6d6b5');
    px(ctx, ox + 2, oy + H - 9, W - 4, 5, INK);
    px(ctx, ox + 3, oy + H - 8, W - 6, 3, '#f5ebd6');

    // Canteiros de flores silvestres (lavanda, girassóis, margaridas)
    const wildFlowers = [
      { x: ox + 14, y: oy + 20, c: '#a855f7' },
      { x: ox + 22, y: oy + 24, c: '#f472b6' },
      { x: ox + 16, y: oy + 94, c: '#facc15' },
      { x: ox + 28, y: oy + 98, c: '#fb923c' },
      { x: ox + 132, y: oy + 92, c: '#60a5fa' },
      { x: ox + 140, y: oy + 98, c: '#f472b6' },
      { x: ox + 78, y: oy + 96, c: '#fde047' },
    ];
    wildFlowers.forEach((f) => {
      px(ctx, f.x, f.y + 4, 2, 5, '#15803d');
      px(ctx, f.x - 2, f.y, 6, 5, INK);
      px(ctx, f.x - 1, f.y + 1, 4, 3, f.c);
    });

    // Bancada coberta de extração de mel no canto superior direito
    px(ctx, ox + W - 48, oy + 16, 36, 34, INK);
    px(ctx, ox + W - 46, oy + 28, 32, 20, '#b86f30');
    drawShingledRoof(ctx, ox + W - 52, oy + 10, 44, 16, '#d97706');
    // Potes de mel dourados expostos na bancada
    [ox + W - 42, ox + W - 32, ox + W - 22].forEach((jx) => {
      px(ctx, jx, oy + 32, 7, 10, INK);
      px(ctx, jx + 1, oy + 34, 5, 7, '#f59e0b');
      px(ctx, jx + 1, oy + 35, 2, 4, '#fef08a');
      px(ctx, jx + 1, oy + 32, 5, 2, '#fef3c7');
    });

    // 3 a 4 Colmeias Langstroth detalhadas sobre suportes de madeira
    const hiveCoords = [
      { hx: ox + 20, hy: oy + 36 },
      { hx: ox + 56, hy: oy + 36 },
      { hx: ox + 38, hy: oy + 66 },
      { hx: ox + 86, hy: oy + 66 },
    ].slice(0, Math.min(4, Math.max(3, level + 1)));

    hiveCoords.forEach((h) => {
      // Sombra e pés da colmeia
      px(ctx, h.hx - 2, h.hy + 22, 28, 5, 'rgba(20, 12, 8, 0.25)');
      px(ctx, h.hx + 2, h.hy + 20, 4, 5, '#5c2d10');
      px(ctx, h.hx + 18, h.hy + 20, 4, 5, '#5c2d10');
      // Caixas empilhadas da colmeia
      px(ctx, h.hx, h.hy, 24, 22, INK);
      px(ctx, h.hx + 2, h.hy + 2, 20, 18, '#eab308');
      px(ctx, h.hx + 2, h.hy + 2, 6, 18, '#fde047');
      px(ctx, h.hx + 2, h.hy + 7, 20, 2, '#a16207');
      px(ctx, h.hx + 2, h.hy + 13, 20, 2, '#a16207');
      // Telhadinho inclinado
      px(ctx, h.hx - 3, h.hy - 5, 30, 7, INK);
      px(ctx, h.hx - 1, h.hy - 3, 26, 4, '#c2410c');
      px(ctx, h.hx, h.hy - 3, 24, 2, '#fb923c');
      // Fenda de entrada + brilho de mel pronto
      px(ctx, h.hx + 8, h.hy + 16, 8, 3, INK);
      if (readyProducts > 0) {
        px(ctx, h.hx + 6, h.hy + 4, 12, 3, '#fef9c3');
      }
    });

    // Abelhinhas pixeladas voando em órbita ao redor do jardim!
    for (let b = 0; b < 5; b++) {
      const angle = timeSec * 3.8 + b * 1.4;
      const bx = ox + W / 2 + Math.cos(angle) * 46;
      const by = oy + H / 2 + Math.sin(angle * 1.5) * 28;
      px(ctx, bx, by, 4, 3, INK);
      px(ctx, bx + 1, by + 1, 2, 1, '#facc15');
      px(ctx, bx + 1, by - 1, 2, 1, '#ffffff');
    }
  }

  // Barra de progresso + nível na base
  const barY = oy + H - 11;
  px(ctx, ox + 16, barY, W - 32, 7, INK);
  px(ctx, ox + 17, barY + 1, W - 34, 5, '#291509');
  const fillW = Math.max(2, Math.min(W - 36, Math.round((progress / 100) * (W - 36))));
  px(ctx, ox + 18, barY + 2, fillW, 3, type === 'orchard' ? '#4ade80' : '#facc15');

  if (readyProducts > 0) {
    drawThoughtBubble(
      ctx,
      ox + W / 2,
      oy + 8,
      type === 'orchard' ? '#ef4444' : '#f59e0b',
      '#fef08a',
      timeSec
    );
  }
}

export function drawAnimalPen(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  w: number,
  h: number,
  type: AnimalType,
  unlocked: boolean,
  count: number,
  feedCount: number,
  readyProducts: number,
  timeSec: number,
  progress = 0,
  fenceColor = '#c77f3c',
  wallColor = '#e8c688'
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = w * TILE_PX; // 7x5 = 224px x 160px!
  const H = h * TILE_PX;
  const fCol = fenceColor || '#c77f3c';
  const fLight = shadeHex(fCol, 1.2);
  const fDark = shadeHex(fCol, 0.72);

  if (!unlocked) {
    const title =
      type === 'chicken'
        ? 'GALINHEIRO'
        : type === 'cow'
        ? 'ESTÁBULO'
        : type === 'sheep'
        ? 'APRISCO'
        : 'CHIQUEIRO';
    const accent =
      type === 'chicken'
        ? '#f59e0b'
        : type === 'cow'
        ? '#dc2626'
        : type === 'sheep'
        ? '#0284c7'
        : '#e11d48';
    drawConstructionPlotSite(ctx, ox, oy, W, H, title, accent, 'pen');
    return;
  }

  // =========================================================================
  // 1. TERRENO ORGÂNICO DO PASTO (Relva texturizada, manchas de terra naturais,
  //    trevos/flores, lama brilhante para porcos, fardos de feno)
  // =========================================================================
  px(ctx, ox + 3, oy + 4, W - 6, H - 8, '#62b027');
  px(ctx, ox + 8, oy + 10, W - 16, H - 20, '#6dc02e');

  // Textura de tufos de grama e flores silvestres espalhados no pasto
  for (let gx = ox + 16; gx < ox + W - 20; gx += 26) {
    for (let gy = oy + 68; gy < oy + H - 16; gy += 22) {
      const hash = (gx * 7 + gy * 13) % 11;
      px(ctx, gx + hash, gy, 3, 2, '#4f961d');
      px(ctx, gx + hash + 1, gy - 1, 2, 2, '#84d442');
      if (type === 'sheep' && hash < 4) {
        px(ctx, gx + hash + 4, gy + 2, 3, 3, hash % 2 === 0 ? '#fef08a' : '#f9a8d4');
      }
    }
  }

  // Manchas orgânicas de terra pisoteada perto do estábulo e do cocho (sem retângulo duro!)
  px(ctx, ox + 22, oy + 68, W - 44, H - 84, '#c7964a');
  px(ctx, ox + 30, oy + 62, W - 60, H - 74, '#cfa054');
  px(ctx, ox + 18, oy + 78, W - 36, H - 102, '#d4a65a');
  // Detalhes de grãos / pedrinhas na terra
  for (let dx = ox + 32; dx < ox + W - 34; dx += 24) {
    px(ctx, dx, oy + 86 + ((dx * 3) % 34), 3, 2, '#b07f36');
    if (type === 'chicken') {
      px(ctx, dx + 8, oy + 92 + ((dx * 5) % 28), 2, 2, '#fde047'); // milhinho espalhado!
    }
  }

  // Poça de lama detalhada com reflexo no Chiqueiro Gourmet
  if (type === 'pig') {
    const mx = ox + W - 82;
    const my = oy + H - 56;
    px(ctx, mx, my + 4, 58, 28, '#6e4726');
    px(ctx, mx + 6, my, 46, 36, '#6e4726');
    px(ctx, mx + 4, my + 6, 50, 24, '#543318');
    px(ctx, mx + 10, my + 2, 38, 32, '#543318');
    px(ctx, mx + 12, my + 10, 14, 3, '#8c5e35');
    px(ctx, mx + 30, my + 20, 12, 3, '#8c5e35');
    // Bolhinha animada na lama
    const bub = Math.floor(timeSec * 3) % 2 === 0;
    px(ctx, mx + 24, my + 14, bub ? 4 : 3, 2, '#a17349');
  }

  // =========================================================================
  // 2. CERCADO 32-BIT COM POSTES, TRAVESSAS DUPLAS E PORTÃO FRONTAL
  // =========================================================================
  // Cercas laterais (esquerda e direita)
  px(ctx, ox + 2, oy + 6, 6, H - 12, INK);
  px(ctx, ox + 3, oy + 7, 4, H - 14, fDark);
  px(ctx, ox + W - 8, oy + 6, 6, H - 12, INK);
  px(ctx, ox + W - 7, oy + 7, 4, H - 14, fDark);

  // Cerca superior (traseira)
  px(ctx, ox + 2, oy + 3, W - 4, 7, INK);
  px(ctx, ox + 3, oy + 4, W - 6, 5, fCol);
  px(ctx, ox + 3, oy + 4, W - 6, 2, fLight);

  // Postes verticais ao longo do topo e laterais
  for (let pxX = ox + 2; pxX <= ox + W - 10; pxX += 28) {
    px(ctx, pxX, oy, 8, 12, INK);
    px(ctx, pxX + 1, oy + 1, 6, 10, fCol);
    px(ctx, pxX + 1, oy + 1, 6, 3, fLight);
  }
  for (let py = oy + 26; py < oy + H - 18; py += 28) {
    px(ctx, ox + 1, py, 8, 10, INK);
    px(ctx, ox + 2, py + 1, 6, 8, fCol);
    px(ctx, ox + W - 9, py, 8, 10, INK);
    px(ctx, ox + W - 8, py + 1, 6, 8, fCol);
  }

  // =========================================================================
  // 3. ARQUITETURA DETALHADA POR ESPÉCIE (No padrão da Casa da Fazenda!)
  // =========================================================================
  const shedX = ox + 12;
  const shedY = oy + 6;
  const shedW = type === 'cow' ? 106 : type === 'chicken' ? 92 : 98;
  const shedH = type === 'cow' ? 68 : 62;

  // Sombra sob o abrigo
  px(ctx, shedX + 2, shedY + shedH - 6, shedW, 8, 'rgba(20, 12, 8, 0.28)');

  const roofCol =
    type === 'chicken'
      ? '#c26d18'
      : type === 'cow'
      ? '#b91c1c'
      : type === 'sheep'
      ? '#0369a1'
      : '#be123c';
  const bodyWall =
    type === 'cow' ? '#c82d25' : type === 'sheep' ? '#efe2c6' : wallColor || '#e8c688';

  // Paredes com tábuas verticais e fundação de pedra
  px(ctx, shedX + 2, shedY + 24, shedW - 4, shedH - 26, INK);
  px(ctx, shedX + 4, shedY + 26, shedW - 8, shedH - 30, bodyWall);
  const plankCol = shadeHex(bodyWall, 0.84);
  for (let wx = shedX + 10; wx < shedX + shedW - 8; wx += 8) {
    px(ctx, wx, shedY + 26, 2, shedH - 36, plankCol);
  }
  // Fundação de pedra ou estacas (Galinheiro elevado em palafitas!)
  if (type === 'chicken') {
    px(ctx, shedX + 8, shedY + shedH - 8, 6, 8, '#5c2d10');
    px(ctx, shedX + shedW - 14, shedY + shedH - 8, 6, 8, '#5c2d10');
  } else {
    px(ctx, shedX + 4, shedY + shedH - 10, shedW - 8, 6, '#64748b');
  }

  // Telhado escalonado 32-bit!
  drawShingledRoof(ctx, shedX - 2, shedY, shedW + 4, 28, roofCol);

  // Detalhes únicos por espécie:
  if (type === 'cow') {
    // Friso branco clássico de celeiro + janelinha do sótão de feno
    px(ctx, shedX + 4, shedY + 26, shedW - 8, 2, '#f8fafc');
    px(ctx, shedX + Math.floor(shedW / 2) - 10, shedY + 8, 20, 14, INK);
    px(ctx, shedX + Math.floor(shedW / 2) - 8, shedY + 10, 16, 10, '#2b1408');
    px(ctx, shedX + Math.floor(shedW / 2) - 6, shedY + 14, 12, 6, '#eab308');
    // Portão duplo grande do estábulo com travessa em X branca
    const dX = shedX + 34;
    const dY = shedY + 34;
    px(ctx, dX, dY, 38, 30, INK);
    px(ctx, dX + 2, dY + 2, 34, 26, '#261106');
    // Folhas abertas com detalhes brancos
    px(ctx, dX - 10, dY + 2, 10, 26, INK);
    px(ctx, dX - 8, dY + 4, 6, 22, '#991b1b');
    px(ctx, dX - 8, dY + 13, 6, 2, '#f8fafc');
    px(ctx, dX + 38, dY + 2, 10, 26, INK);
    px(ctx, dX + 40, dY + 4, 6, 22, '#991b1b');
    px(ctx, dX + 40, dY + 13, 6, 2, '#f8fafc');
  } else if (type === 'chicken') {
    // Portinha do galinheiro + rampa de madeira com degraus!
    const dX = shedX + 22;
    const dY = shedY + 36;
    px(ctx, dX, dY, 18, 22, INK);
    px(ctx, dX + 2, dY + 2, 14, 18, '#2b1408');
    // Rampa inclinada para as galinhas subirem
    px(ctx, dX + 2, dY + 18, 14, 14, INK);
    px(ctx, dX + 4, dY + 19, 10, 11, '#c77f3c');
    px(ctx, dX + 4, dY + 22, 10, 2, '#7c431b');
    px(ctx, dX + 4, dY + 26, 10, 2, '#7c431b');
    // Janelinha com veneziana vermelha
    drawDetailedWindow(ctx, shedX + 54, shedY + 34, 16, 14, '#dc2626', false, false);
    // Caixa lateral externa de postura de ovos
    px(ctx, shedX + shedW - 4, shedY + 40, 12, 16, INK);
    px(ctx, shedX + shedW - 2, shedY + 42, 8, 12, '#a86327');
    px(ctx, shedX + shedW - 3, shedY + 38, 12, 5, '#d97706');
    if (readyProducts > 0) {
      px(ctx, shedX + shedW, shedY + 46, 3, 4, '#ffffff');
      px(ctx, shedX + shedW + 3, shedY + 47, 3, 3, '#fef3c7');
    }
  } else if (type === 'sheep') {
    // Porta em arco de pedra + janela com floreira + cesto de lã
    px(ctx, shedX + 18, shedY + 34, 24, 26, INK);
    px(ctx, shedX + 20, shedY + 36, 20, 22, '#261106');
    drawDetailedWindow(ctx, shedX + 56, shedY + 34, 18, 14, '#0284c7', false, true);
    // Cesto de lã fofa ao lado da entrada
    px(ctx, shedX + shedW - 2, shedY + 46, 14, 12, INK);
    px(ctx, shedX + shedW, shedY + 50, 10, 6, '#8c5024');
    px(ctx, shedX + shedW, shedY + 44, 10, 7, '#f8fafc');
  } else {
    // Chiqueiro rústico com porta baixa, janela gradeada e barril
    px(ctx, shedX + 20, shedY + 36, 26, 24, INK);
    px(ctx, shedX + 22, shedY + 38, 22, 20, '#261106');
    drawDetailedWindow(ctx, shedX + 58, shedY + 34, 18, 14, '#be123c', false, false);
    // Barril de madeira ao lado
    px(ctx, shedX + shedW - 2, shedY + 44, 12, 16, INK);
    px(ctx, shedX + shedW, shedY + 46, 8, 12, '#9a5824');
    px(ctx, shedX + shedW, shedY + 50, 8, 2, '#475569');
  }

  // =========================================================================
  // 4. COCHO DE RAÇÃO, BEBEDOURO DE PEDRA E FARDOS DE FENO À DIREITA
  // =========================================================================
  const rightAreaX = shedX + shedW + 14;
  const troughW = Math.min(72, ox + W - rightAreaX - 16);

  // Cocho de madeira com pés e grãos dourados
  px(ctx, rightAreaX + 3, oy + 38, 4, 6, '#5c2d10');
  px(ctx, rightAreaX + troughW - 7, oy + 38, 4, 6, '#5c2d10');
  px(ctx, rightAreaX, oy + 20, troughW, 20, INK);
  px(ctx, rightAreaX + 2, oy + 22, troughW - 4, 16, '#8c5024');
  px(ctx, rightAreaX + 4, oy + 24, troughW - 8, 10, feedCount > 0 ? '#eab308' : '#3b1c0a');
  if (feedCount > 0) {
    px(ctx, rightAreaX + 6, oy + 25, troughW - 12, 4, '#fef08a');
    px(ctx, rightAreaX + 10, oy + 23, troughW - 20, 3, '#facc15');
  }

  // Barra de produção animal logo abaixo do cocho
  if (count > 0 && feedCount > 0) {
    px(ctx, rightAreaX, oy + 44, troughW, 7, INK);
    px(ctx, rightAreaX + 1, oy + 45, troughW - 2, 5, '#1e293b');
    const pFill = Math.max(2, Math.min(troughW - 4, Math.round((progress / 100) * (troughW - 4))));
    px(ctx, rightAreaX + 2, oy + 46, pFill, 3, '#4ade80');
  }

  // Bebedouro de pedra com água fresca + Fardo de feno dourado
  const waterX = rightAreaX;
  const waterY = oy + 54;
  px(ctx, waterX, waterY, 34, 15, INK);
  px(ctx, waterX + 2, waterY + 2, 30, 11, '#94a3b8');
  px(ctx, waterX + 4, waterY + 4, 26, 6, '#0284c7');
  px(ctx, waterX + 6, waterY + 5, 16, 2, '#7dd3fc');

  // Fardo de feno amarrado
  const hayX = rightAreaX + 40;
  const hayY = oy + 52;
  if (hayX + 24 < ox + W - 8) {
    px(ctx, hayX, hayY, 24, 18, INK);
    px(ctx, hayX + 2, hayY + 2, 20, 14, '#eab308');
    px(ctx, hayX + 2, hayY + 2, 20, 4, '#fef08a');
    px(ctx, hayX + 8, hayY + 2, 2, 14, '#9a3412');
    px(ctx, hayX + 15, hayY + 2, 2, 14, '#9a3412');
  }

  // =========================================================================
  // 5. ANIMAIS PASSEANDO PELO PASTO AMPLO (ordenados por Y!)
  // =========================================================================
  const dim = ANIMAL_SPRITE_DIMENSIONS[type];
  const minX = ox + 14;
  const maxX = Math.max(minX + 4, ox + W - dim.w - 14);
  const minY = oy + 72;
  const maxY = Math.max(minY + 4, oy + H - dim.h - 14);
  const spanX = maxX - minX;
  const spanY = maxY - minY;

  const instances: { x: number; y: number; facingRight: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    const phase = timeSec * (type === 'cow' ? 0.52 : 0.82) + i * 2.1;
    const baseRatioX = count === 1 ? 0.5 : (i % 3) / Math.min(2, count - 1);
    const baseRatioY =
      count <= 2 ? 0.5 : Math.floor(i / 2) / Math.max(1, Math.ceil(count / 2) - 1);
    const rawX = minX + baseRatioX * spanX + Math.sin(phase) * Math.min(24, spanX * 0.25);
    const rawY = minY + baseRatioY * spanY + Math.cos(phase * 1.15) * Math.min(10, spanY * 0.24);
    instances.push({
      x: Math.max(minX, Math.min(maxX, rawX)),
      y: Math.max(minY, Math.min(maxY, rawY)),
      facingRight: Math.cos(phase) >= 0,
    });
  }
  instances.sort((a, b) => a.y - b.y);
  instances.forEach((inst, idx) => {
    draw32BitAnimal(ctx, inst.x, inst.y, type, inst.facingRight);
    if (feedCount > 0 && Math.floor(timeSec * 3 + idx) % 3 === 0) {
      const hy = inst.y - 6 - Math.floor((timeSec * 8) % 5);
      px(ctx, inst.x + dim.w / 2 - 2, hy, 5, 4, '#fb7185');
    }
  });

  // =========================================================================
  // 6. CERCA FRONTAL E PORTÃO (desenhada na frente para sensação de profundidade 2.5D!)
  // =========================================================================
  const gateCenterX = ox + Math.floor(W / 2);
  const gateHalf = 18;
  // Trilho esquerdo da cerca frontal
  px(ctx, ox + 2, oy + H - 10, gateCenterX - gateHalf - (ox + 2), 7, INK);
  px(ctx, ox + 3, oy + H - 9, gateCenterX - gateHalf - (ox + 4), 5, fCol);
  px(ctx, ox + 3, oy + H - 9, gateCenterX - gateHalf - (ox + 4), 2, fLight);
  // Trilho direito da cerca frontal
  px(ctx, gateCenterX + gateHalf, oy + H - 10, ox + W - 2 - (gateCenterX + gateHalf), 7, INK);
  px(ctx, gateCenterX + gateHalf + 1, oy + H - 9, ox + W - 4 - (gateCenterX + gateHalf), 5, fCol);
  px(ctx, gateCenterX + gateHalf + 1, oy + H - 9, ox + W - 4 - (gateCenterX + gateHalf), 2, fLight);
  // Portão central com trave diagonal
  px(ctx, gateCenterX - gateHalf, oy + H - 12, gateHalf * 2, 10, INK);
  px(ctx, gateCenterX - gateHalf + 2, oy + H - 10, gateHalf * 2 - 4, 3, fLight);
  px(ctx, gateCenterX - gateHalf + 2, oy + H - 6, gateHalf * 2 - 4, 2, fDark);
  px(ctx, gateCenterX - 2, oy + H - 10, 4, 7, '#475569'); // trinco de ferro

  // Postes frontais
  for (let pxX = ox + 2; pxX <= ox + W - 10; pxX += 28) {
    if (Math.abs(pxX + 4 - gateCenterX) < gateHalf - 2) continue;
    px(ctx, pxX, oy + H - 14, 8, 12, INK);
    px(ctx, pxX + 1, oy + H - 13, 6, 10, fCol);
    px(ctx, pxX + 1, oy + H - 13, 6, 3, fLight);
  }

  // Balões de aviso / coleta pronta
  if (readyProducts > 0) {
    const prodColor =
      type === 'chicken'
        ? '#fef08a'
        : type === 'cow'
        ? '#bae6fd'
        : type === 'sheep'
        ? '#f8fafc'
        : '#57534e';
    drawThoughtBubble(ctx, shedX + Math.floor(shedW / 2), shedY + 6, prodColor, '#ffffff', timeSec);
  } else if (count > 0 && feedCount === 0) {
    drawThoughtBubble(
      ctx,
      rightAreaX + Math.floor(troughW / 2),
      oy + 18,
      '#ef4444',
      '#fca5a5',
      timeSec
    );
  }
}

// ============================================================================
// 8. EFEITOS DE AÇÃO NOS CANTEIROS & ANIMAÇÃO DE CONSTRUÇÃO/EVOLUÇÃO 32-BIT
// ============================================================================

export function drawPlotActionEffect(
  ctx: CanvasRenderingContext2D,
  eff: PlotActionEffect,
  nowSec: number
) {
  const elapsed = nowSec - eff.createdAt;
  if (elapsed < 0 || elapsed > eff.duration) return;
  const t = elapsed / eff.duration; // 0..1
  const cx = (eff.tx + 0.5) * TILE_PX;
  const cy = (eff.ty + 0.5) * TILE_PX;

  if (eff.type === 'plant') {
    // Sementes caindo e anel de terra fértil se abrindo
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + t * 2;
      const rad = 3 + t * 11;
      const pxX = cx + Math.cos(ang) * rad;
      const pxY = cy - 8 + t * 10 + Math.sin(ang) * 4;
      px(ctx, pxX, pxY, 3, 3, i % 2 === 0 ? '#fde047' : '#4ade80');
    }
  } else if (eff.type === 'water') {
    // Ondas e gotas de água espirrando em 32-bit
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const rad = 2 + t * 14;
      const pxX = cx + Math.cos(ang) * rad;
      const pxY = cy + Math.sin(ang) * rad * 0.6 - Math.sin(t * Math.PI) * 8;
      px(ctx, pxX, pxY, 3, 3, i % 2 === 0 ? '#38bdf8' : '#e0f2fe');
    }
  } else if (eff.type === 'harvest') {
    // Golpe de foice em meia-lua + folhas e estrelas saltando!
    const arcR = 6 + t * 10;
    for (let a = -1.2; a <= 1.2; a += 0.3) {
      px(
        ctx,
        cx + Math.cos(a) * arcR,
        cy - 4 + Math.sin(a) * arcR - t * 8,
        3,
        3,
        a > 0 ? '#fef08a' : '#ffffff'
      );
    }
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      px(
        ctx,
        cx + Math.cos(ang) * (4 + t * 14),
        cy - t * 14 + Math.sin(ang) * 6,
        3,
        3,
        i % 2 === 0 ? '#4ade80' : '#facc15'
      );
    }
  } else if (eff.type === 'fertilize') {
    // Explosão de brilho verde/dourado de super safra
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + t * 3;
      const rad = 3 + t * 13;
      px(
        ctx,
        cx + Math.cos(ang) * rad,
        cy + Math.sin(ang) * rad - t * 10,
        3,
        3,
        i % 2 === 0 ? '#facc15' : '#86efac'
      );
    }
  } else if (eff.type === 'feed') {
    // Grãos dourados e corações no cocho dos animais
    for (let i = 0; i < 6; i++) {
      const dx = (i - 2.5) * 6;
      const dy = -t * 16 - (i % 2) * 4;
      px(ctx, cx + dx, cy + dy, 4, 4, i % 2 === 0 ? '#f43f5e' : '#facc15');
    }
  } else if (eff.type === 'sell') {
    // Chuva de moedas douradas na Caixa de Vendas!
    for (let i = 0; i < 7; i++) {
      const dx = Math.sin(i * 1.7 + t * 4) * 14;
      const dy = -t * 22 - i * 2;
      px(ctx, cx + dx - 2, cy + dy - 2, 5, 5, INK);
      px(ctx, cx + dx - 1, cy + dy - 1, 3, 3, '#facc15');
    }
  }
}

export function drawConstructionScaffolding(
  ctx: CanvasRenderingContext2D,
  anim: ConstructionAnimEvent,
  nowSec: number
) {
  const elapsed = nowSec - anim.startedAt;
  if (elapsed < 0 || elapsed > anim.duration) return;
  const pct = Math.min(1, elapsed / anim.duration);

  const ox = anim.tx * TILE_PX;
  const oy = anim.ty * TILE_PX;
  const W = anim.w * TILE_PX;
  const H = anim.h * TILE_PX;

  // Poeira de obra subindo na base e nas bordas
  for (let i = 0; i < 10; i++) {
    const puffPhase = (nowSec * 4 + i * 0.7) % 1;
    const puffX = ox + 6 + ((i * 23) % Math.max(12, W - 18));
    const puffY = oy + H - 10 - puffPhase * (H * 0.55);
    const sz = 6 + (i % 3) * 3;
    px(ctx, puffX, puffY, sz, sz, i % 2 === 0 ? 'rgba(241, 245, 249, 0.85)' : 'rgba(214, 195, 165, 0.85)');
  }

  // Andaimes de madeira 32-bit (vigas verticais, horizontais e diagonais)
  for (let x = ox + 4; x <= ox + W - 8; x += 24) {
    px(ctx, x, oy + 4, 5, H - 8, INK);
    px(ctx, x + 1, oy + 5, 3, H - 10, '#c77f3c');
  }
  for (let y = oy + 10; y <= oy + H - 10; y += 20) {
    px(ctx, ox + 2, y, W - 4, 5, INK);
    px(ctx, ox + 3, y + 1, W - 6, 3, '#e3a154');
  }

  // Martelos animados batendo nos cantos da construção!
  const hammerSwing = Math.floor(Math.sin(nowSec * 24) * 5);
  const hx1 = ox + Math.floor(W * 0.28);
  const hy1 = oy + Math.floor(H * 0.42) + hammerSwing;
  px(ctx, hx1, hy1, 10, 6, INK);
  px(ctx, hx1 + 1, hy1 + 1, 8, 4, '#94a3b8');
  px(ctx, hx1 + 3, hy1 + 5, 4, 8, '#8c5024');
  px(ctx, hx1 + 11, hy1 - 2, 3, 3, '#fde047');

  const hx2 = ox + Math.floor(W * 0.68);
  const hy2 = oy + Math.floor(H * 0.52) - hammerSwing;
  px(ctx, hx2, hy2, 10, 6, INK);
  px(ctx, hx2 + 1, hy2 + 1, 8, 4, '#cbd5e1');
  px(ctx, hx2 + 3, hy2 + 5, 4, 8, '#8c5024');
  px(ctx, hx2 - 4, hy2 - 2, 3, 3, '#facc15');

  // Placa de Obra + Barra de Progresso 0% -> 100%
  const barW = Math.max(68, Math.min(W - 4, 116));
  const barX = ox + Math.floor((W - barW) / 2);
  const barY = oy - 16;
  px(ctx, barX, barY, barW, 18, INK);
  px(ctx, barX + 2, barY + 2, barW - 4, 14, '#fef3c7');
  const fillW = Math.round((barW - 8) * pct);
  px(ctx, barX + 4, barY + 10, barW - 8, 4, '#78350f');
  px(ctx, barX + 4, barY + 10, fillW, 4, '#22c55e');

  ctx.fillStyle = '#4e2a12';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${anim.label} ${Math.round(pct * 100)}%`,
    ox + W / 2,
    barY + 8
  );
}

export function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timeSec: number,
  color: string
) {
  const flap = Math.floor(timeSec * 10 + x) % 2 === 0;
  px(ctx, x, y, 1, 3, INK);
  if (flap) {
    px(ctx, x - 3, y - 1, 3, 3, color);
    px(ctx, x + 1, y - 1, 3, 3, color);
  } else {
    px(ctx, x - 2, y, 2, 3, color);
    px(ctx, x + 1, y, 2, 3, color);
  }
}

/**
 * Desenha a Carroça 32-bit do Mercador Viajante estacionada na estrada superior:
 * - Madeira esculpida, rodas raiadas, toldo listrado Roxo Real & Dourado
 * - Frascos de Adubo Alquímico, baú de Sementes Raras e NPC Mercador
 * - Balão flutuante com ícone e contador regressivo em segundos (ex: 60s)
 */
export function drawTravelingMerchantCart(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  remainingSec: number,
  timeSec: number,
  hasOffersAvailable = true
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 4 * TILE_PX; // 128px
  const H = 3 * TILE_PX; // 96px

  // Sombra da caravana na praça da estrada
  px(ctx, ox + 6, oy + H - 16, W - 12, 12, 'rgba(0,0,0,0.30)');

  // 1. Corpo de Madeira Esculpida da Caravana Real
  px(ctx, ox + 10, oy + 42, W - 20, 34, INK);
  px(ctx, ox + 12, oy + 44, W - 24, 30, '#6b3212');
  px(ctx, ox + 12, oy + 44, W - 24, 6, '#9a5220');
  // Molduras e filigranas douradas
  px(ctx, ox + 14, oy + 53, W - 28, 2, '#facc15');
  px(ctx, ox + 14, oy + 67, W - 28, 2, '#ca8a04');
  for (let vx = ox + 28; vx < ox + W - 24; vx += 24) {
    px(ctx, vx, oy + 55, 2, 12, '#431f09');
  }

  // Pilares de madeira esculpida segurando o toldo
  [ox + 14, ox + W - 18].forEach((pxX) => {
    px(ctx, pxX, oy + 20, 4, 24, INK);
    px(ctx, pxX + 1, oy + 21, 2, 22, '#b86f30');
  });

  // 2. NPC Mercador Viajante no Balcão + Produtos Raros
  const bob = Math.floor(Math.sin(timeSec * 3.5) * 1.5);
  const mx = ox + Math.floor(W / 2) - 4;
  const my = oy + 28 + bob;
  px(ctx, mx - 5, my + 6, 12, 12, INK);
  px(ctx, mx - 4, my + 7, 10, 10, '#6b21a8');
  px(ctx, mx - 3, my, 8, 7, '#f7c6a0');
  px(ctx, mx - 7, my - 3, 16, 4, INK);
  px(ctx, mx - 6, my - 2, 14, 2, '#7e22ce');
  px(ctx, mx - 3, my - 7, 8, 5, '#7e22ce');
  px(ctx, mx - 2, my - 3, 6, 1, '#facc15');

  // Frascos alquímicos, sacos de sementes exóticas e baú de relíquias
  px(ctx, ox + 22, oy + 37, 9, 8, INK);
  px(ctx, ox + 23, oy + 38, 7, 6, '#a855f7');
  px(ctx, ox + 25, oy + 36, 3, 2, '#fde047');

  px(ctx, ox + 34, oy + 38, 9, 7, INK);
  px(ctx, ox + 35, oy + 39, 7, 5, '#22c55e');

  px(ctx, ox + W - 44, oy + 36, 16, 10, INK);
  px(ctx, ox + W - 43, oy + 37, 14, 8, '#d97706');
  px(ctx, ox + W - 38, oy + 39, 4, 3, '#fef08a');

  // Lanterna balançando na ponta da caravana
  const lanternSwing = Math.round(Math.sin(timeSec * 4) * 1.5);
  px(ctx, ox + W - 12 + lanternSwing, oy + 26, 7, 9, INK);
  px(ctx, ox + W - 11 + lanternSwing, oy + 27, 5, 7, '#fde047');

  // 3. Toldo Listrado Roxo Real & Dourado (10 listras com franja)
  px(ctx, ox + 6, oy + 8, W - 12, 17, INK);
  const stripeCount = 10;
  const stripeW = Math.floor((W - 16) / stripeCount);
  for (let i = 0; i < stripeCount; i++) {
    const sx = ox + 8 + i * stripeW;
    const isPurple = i % 2 === 0;
    px(ctx, sx, oy + 10, stripeW, 13, isPurple ? '#7e22ce' : '#facc15');
    px(ctx, sx, oy + 10, stripeW, 3, isPurple ? '#a855f7' : '#fef08a');
    px(ctx, sx + 1, oy + 23, stripeW - 2, 3, isPurple ? '#581c87' : '#ca8a04');
  }

  // 4. Duas Grandes Rodas Raiadas de Madeira com Aro de Ferro
  const wheelCenters = [ox + 30, ox + W - 30];
  wheelCenters.forEach((wx) => {
    const wy = oy + 74;
    px(ctx, wx - 11, wy - 11, 22, 22, INK);
    px(ctx, wx - 9, wy - 9, 18, 18, '#475569');
    px(ctx, wx - 7, wy - 7, 14, 14, '#b4692e');
    px(ctx, wx - 1, wy - 7, 2, 14, '#431f09');
    px(ctx, wx - 7, wy - 1, 14, 2, '#431f09');
    px(ctx, wx - 3, wy - 3, 6, 6, INK);
    px(ctx, wx - 2, wy - 2, 4, 4, '#facc15');
  });

  // 5. Balão Flutuante com Contador Regressivo
  const floatY = oy - 8 + Math.sin(timeSec * 4.5) * 2;
  const badgeW = 98;
  const badgeX = ox + Math.floor((W - badgeW) / 2);
  const isUrgent = remainingSec <= 15;

  px(ctx, badgeX, floatY, badgeW, 16, INK);
  px(ctx, badgeX + 1, floatY + 1, badgeW - 2, 14, isUrgent ? '#ef4444' : '#facc15');
  px(ctx, badgeX + 2, floatY + 2, badgeW - 4, 12, isUrgent ? '#7f1d1d' : '#4c1d95');

  px(ctx, ox + W / 2 - 3, floatY + 16, 6, 3, INK);
  px(ctx, ox + W / 2 - 2, floatY + 15, 4, 3, isUrgent ? '#ef4444' : '#facc15');

  ctx.fillStyle = hasOffersAvailable ? '#fef08a' : '#e2e8f0';
  ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`★ MERCADOR ${Math.ceil(remainingSec)}s`, ox + W / 2, floatY + 11);
}

/**
 * Desenha um Corvo ativo pousado em um canteiro da horta:
 * - Anel circular de urgência (18s -> 0s) no chão do canteiro
 * - Animação de bicar a plantação (idle) + plaquinha de alerta com segundos restantes
 */
export function drawFieldCrow(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  remainingSec: number,
  maxSec: number,
  timeSec: number
) {
  const cx = (tx + 0.5) * TILE_PX;
  const cy = (ty + 0.52) * TILE_PX;
  const ratio = Math.max(0, Math.min(1, remainingSec / Math.max(1, maxSec)));

  // 1. Anel Circular de Urgência no chão do canteiro
  const ringRadius = 14;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy + 2, ringRadius, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.stroke();

  // Arco de progresso colorido (Verde -> Âmbar -> Vermelho Piscante)
  const ringColor =
    ratio > 0.5 ? '#22c55e' : ratio > 0.25 ? '#f59e0b' : '#ef4444';
  ctx.beginPath();
  ctx.arc(
    cx,
    cy + 2,
    ringRadius,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * ratio
  );
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = ringColor;
  ctx.stroke();
  ctx.restore();

  // 2. Animação de Bicar a Plantação (Pecking Loop)
  const peckCycle = Math.sin(timeSec * 9 + tx * 2.1 + ty);
  const isPecking = peckCycle > 0.35;
  const headDrop = isPecking ? 3 : 0;
  const hopY = Math.abs(Math.sin(timeSec * 4.5 + tx)) * 1.5;
  const bx = Math.round(cx);
  const by = Math.round(cy - hopY);

  // Sombra sob as patas
  px(ctx, bx - 6, by + 6, 12, 3, 'rgba(0,0,0,0.4)');

  // Patinhas amarelas
  px(ctx, bx - 3, by + 4, 2, 3, '#f59e0b');
  px(ctx, bx + 1, by + 4, 2, 3, '#f59e0b');

  // Cauda negra inclinada para a esquerda
  px(ctx, bx - 10, by - 2, 5, 4, INK);
  px(ctx, bx - 9, by - 1, 4, 2, '#1e1b4b');

  // Corpo do Corvo (Preto com brilho azul-noturno 32-bit)
  px(ctx, bx - 6, by - 4, 12, 9, INK);
  px(ctx, bx - 5, by - 3, 10, 7, '#0f172a');
  // Asa dobrada com reflexo índigo
  px(ctx, bx - 4, by - 2, 7, 4, '#312e81');
  px(ctx, bx - 3, by - 2, 5, 2, '#4338ca');

  // Cabeça do Corvo (desce ao bicar)
  const hx = bx + 3;
  const hy = by - 7 + headDrop;
  px(ctx, hx - 3, hy, 7, 6, INK);
  px(ctx, hx - 2, hy + 1, 5, 4, '#0f172a');
  // Olho brilhante vermelho/âmbar
  px(ctx, hx + 1, hy + 1, 2, 2, '#fbbf24');

  // Bico pontudo amarelo-ouro bicando a planta
  px(ctx, hx + 4, hy + 2, 5, 3, INK);
  px(ctx, hx + 4, hy + 2, 4, 2, '#facc15');

  // Partículas de folha bicada quando está bicando
  if (isPecking) {
    px(ctx, hx + 7, hy + 5, 2, 2, '#4ade80');
    px(ctx, hx + 5, hy - 1, 2, 2, '#fde047');
  }

  // 3. Plaquinha de Urgência acima do Corvo ("! 14s")
  const tagW = 28;
  const tagX = bx - tagW / 2;
  const tagY = by - 21;
  px(ctx, tagX, tagY, tagW, 11, INK);
  px(
    ctx,
    tagX + 1,
    tagY + 1,
    tagW - 2,
    9,
    ratio <= 0.3 ? '#dc2626' : '#f59e0b'
  );
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`! ${Math.ceil(remainingSec)}s`, bx, tagY + 8);
}

/**
 * Desenha o Corvo espantado batendo asas e voando para fora da tela
 */
export function drawScaredCrowFlight(
  ctx: CanvasRenderingContext2D,
  startTx: number,
  startTy: number,
  elapsedSec: number,
  durationSec: number,
  timeSec: number
) {
  const t = Math.min(1, Math.max(0, elapsedSec / Math.max(0.1, durationSec)));
  const startX = (startTx + 0.5) * TILE_PX;
  const startY = (startTy + 0.4) * TILE_PX;

  // Voa em diagonal para cima e para a direita/esquerda saindo do mapa
  const dirX = startTx % 2 === 0 ? 1 : -1;
  const curX = startX + dirX * t * 95;
  const curY = startY - t * 115 - Math.sin(t * Math.PI) * 18;

  // Penas negras caindo no local onde foi espantado
  for (let i = 0; i < 4; i++) {
    const fx = startX + (i - 1.5) * 7 + Math.sin(timeSec * 8 + i) * 3;
    const fy = startY - 4 + t * 14 + i * 3;
    px(ctx, fx, fy, 3, 2, '#1e1b4b');
  }

  // Bater de asas rápido (16 Hz)
  const wingUp = Math.floor(timeSec * 18) % 2 === 0;
  const bx = Math.round(curX);
  const by = Math.round(curY);

  // Corpo voando
  px(ctx, bx - 6, by - 3, 12, 6, INK);
  px(ctx, bx - 5, by - 2, 10, 4, '#0f172a');

  // Asas abertas batendo para cima ou para baixo
  if (wingUp) {
    px(ctx, bx - 5, by - 11, 10, 8, INK);
    px(ctx, bx - 4, by - 10, 8, 6, '#312e81');
  } else {
    px(ctx, bx - 5, by + 2, 10, 7, INK);
    px(ctx, bx - 4, by + 3, 8, 5, '#312e81');
  }

  // Bico na direção do voo
  const beakX = dirX > 0 ? bx + 6 : bx - 9;
  px(ctx, beakX, by - 2, 3, 2, '#facc15');
}

// ============================================================================
// 11. MINA / PEDREIRA, PÍER DE PESCA, OFICINA, ASPERSORES & AUTO-ALIMENTADOR
// ============================================================================

/**
 * Desenha a Entrada da Mina / Pedreira 32-Bit (4x4 tiles = 128x128px) na encosta rochosa
 */
export function drawMineEntrance(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  timeSec: number,
  pickaxeLevel = 1
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 4 * TILE_PX; // 128px
  const H = 4 * TILE_PX; // 128px

  // Sombra da encosta montanhosa
  px(ctx, ox + 4, oy + H - 16, W - 8, 14, 'rgba(15, 23, 42, 0.36)');

  // Maciço rochoso em camadas 32-bit com topo gramado e pedregulhos
  px(ctx, ox + 4, oy + 20, W - 8, H - 30, INK);
  px(ctx, ox + 6, oy + 22, W - 12, H - 34, '#475569');
  px(ctx, ox + 12, oy + 8, W - 24, 30, INK);
  px(ctx, ox + 14, oy + 10, W - 28, 26, '#64748b');
  px(ctx, ox + 16, oy + 12, W - 32, 10, '#94a3b8');
  // Vegetação alpina e musgo sobre o cume da montanha
  px(ctx, ox + 16, oy + 6, W - 32, 8, INK);
  px(ctx, ox + 18, oy + 8, W - 36, 5, '#15803d');
  px(ctx, ox + 22, oy + 8, W - 44, 3, '#22c55e');

  // Facetas de pedra cortada nas laterais
  for (let ry = oy + 32; ry < oy + H - 20; ry += 14) {
    px(ctx, ox + 10, ry, 14, 10, '#64748b');
    px(ctx, ox + 12, ry, 10, 3, '#94a3b8');
    px(ctx, ox + W - 24, ry + 4, 14, 10, '#334155');
  }

  // Veios brilhantes de Cobre, Ferro, Ouro e Esmeralda incrustados na rocha
  const glint = Math.floor(timeSec * 4) % 2 === 0;
  px(ctx, ox + 12, oy + 36, 8, 6, '#c2410c');
  px(ctx, ox + 14, oy + 37, 3, 3, glint ? '#fdba74' : '#fb923c');
  px(ctx, ox + W - 22, oy + 32, 9, 6, '#ca8a04');
  px(ctx, ox + W - 20, oy + 33, 3, 3, glint ? '#fef9c3' : '#facc15');
  px(ctx, ox + 14, oy + 66, 7, 6, '#10b981');
  px(ctx, ox + 16, oy + 67, 2, 2, glint ? '#a7f3d0' : '#34d399');

  // Portal de Toras de Madeira Reforçadas + Túnel Escuro
  px(ctx, ox + 30, oy + 40, 68, 72, INK);
  px(ctx, ox + 32, oy + 42, 64, 10, '#7c451c');
  px(ctx, ox + 32, oy + 42, 64, 3, '#c77f3c');
  // Pilares laterais com reforço diagonal
  px(ctx, ox + 32, oy + 52, 10, 60, '#7c451c');
  px(ctx, ox + 34, oy + 52, 4, 60, '#b86f30');
  px(ctx, ox + 86, oy + 52, 10, 60, '#7c451c');
  px(ctx, ox + 88, oy + 52, 4, 60, '#b86f30');
  // Interior profundo da galeria
  px(ctx, ox + 42, oy + 52, 44, 60, '#0f172a');
  px(ctx, ox + 46, oy + 56, 36, 52, '#020617');

  // Trilhos de aço saindo do túnel
  px(ctx, ox + 50, oy + 82, 3, 38, '#94a3b8');
  px(ctx, ox + 75, oy + 82, 3, 38, '#94a3b8');
  for (let ry = 86; ry <= 116; ry += 6) {
    px(ctx, ox + 46, oy + ry, 36, 2, '#5c2d10');
  }

  // Vagoneta carregada de minérios de ouro e ferro estacionada nos trilhos!
  px(ctx, ox + 51, oy + 92, 26, 16, INK);
  px(ctx, ox + 53, oy + 94, 22, 12, '#475569');
  px(ctx, ox + 53, oy + 94, 22, 3, '#94a3b8');
  px(ctx, ox + 55, oy + 89, 7, 5, '#facc15');
  px(ctx, ox + 63, oy + 88, 6, 6, '#38bdf8');
  px(ctx, ox + 69, oy + 90, 5, 4, '#ea580c');
  px(ctx, ox + 54, oy + 106, 5, 5, INK);
  px(ctx, ox + 69, oy + 106, 5, 5, INK);

  // Barril de ferramentas e picareta apoiada ao lado esquerdo do portal
  px(ctx, ox + 14, oy + 90, 14, 18, INK);
  px(ctx, ox + 16, oy + 92, 10, 14, '#8c5024');
  px(ctx, ox + 16, oy + 96, 10, 2, '#475569');
  px(ctx, ox + 16, oy + 102, 10, 2, '#475569');

  // Duas Lanternas de mineração piscando nas vigas
  const glow = Math.sin(timeSec * 6) > -0.3;
  [ox + 33, ox + 88].forEach((lx) => {
    px(ctx, lx, oy + 56, 7, 9, INK);
    px(ctx, lx + 1, oy + 57, 5, 7, glow ? '#fde047' : '#f59e0b');
    if (glow) {
      px(ctx, lx - 3, oy + 53, 13, 15, 'rgba(250, 204, 21, 0.22)');
    }
  });

  // Placa de madeira esculpida no topo do portal
  px(ctx, ox + 36, oy + 22, 56, 14, INK);
  px(ctx, ox + 37, oy + 23, 54, 12, '#fef3c7');
  ctx.fillStyle = '#4e2a12';
  ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`MINA Nv.${pickaxeLevel}`, ox + W / 2, oy + 31.5);
}

/**
 * Desenha o Píer de Pesca no Rio (4x3 tiles = 128x96px) avançando sobre a água
 */
export function drawFishingPier(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 4 * TILE_PX; // 128px
  const H = 3 * TILE_PX; // 96px

  // Vitória-régia com flor rosa flutuando ao lado do píer
  px(ctx, ox + 4, oy + 62, 14, 10, '#15803d');
  px(ctx, ox + 6, oy + 63, 10, 7, '#22c55e');
  px(ctx, ox + 9, oy + 64, 4, 4, '#f472b6');

  // Ondinhas animadas na água ao redor das estacas
  const wave = Math.round(Math.sin(timeSec * 3.5) * 2);
  px(ctx, ox + 16 + wave, oy + H - 10, 32, 2, '#bae6fd');
  px(ctx, ox + 74 - wave, oy + H - 8, 34, 2, '#e0f2fe');

  // Estacas submersas grossas
  [18, 58, 98].forEach((pxOff) => {
    px(ctx, ox + pxOff, oy + 56, 10, 30, INK);
    px(ctx, ox + pxOff + 2, oy + 57, 6, 28, '#5c2d10');
    px(ctx, ox + pxOff + 2, oy + 76, 6, 8, '#0369a1'); // reflexo da água
  });

  // Passarela de entrada ligando à margem superior
  px(ctx, ox + 36, oy + 2, 56, 22, INK);
  for (let py = 4; py < 22; py += 6) {
    px(ctx, ox + 38, oy + py, 52, 5, '#b86f30');
    px(ctx, ox + 38, oy + py, 52, 2, '#deb06d');
  }

  // Grande Tablado Principal do Píer em tábuas envelhecidas
  px(ctx, ox + 10, oy + 20, W - 20, 44, INK);
  for (let py = 22; py < 62; py += 7) {
    px(ctx, ox + 12, oy + py, W - 24, 6, py % 14 === 8 ? '#c47b39' : '#a86327');
    px(ctx, ox + 12, oy + py, W - 24, 2, '#deb06d');
    // Preguinhos nas pontas das tábuas
    px(ctx, ox + 15, oy + py + 2, 2, 2, '#4e260e');
    px(ctx, ox + W - 17, oy + py + 2, 2, 2, '#4e260e');
  }

  // Pilares de amarração com corda náutica + poste de lanterna
  [12, W - 22].forEach((pxOff) => {
    px(ctx, ox + pxOff, oy + 10, 10, 20, INK);
    px(ctx, ox + pxOff + 2, oy + 12, 6, 16, '#7c451c');
    px(ctx, ox + pxOff + 2, oy + 12, 6, 3, '#deb06d');
    px(ctx, ox + pxOff + 1, oy + 22, 8, 3, '#d6b676'); // corda enrolada
  });

  // Poste com lanterna marítima quente à esquerda
  px(ctx, ox + 15, oy + 2, 4, 14, INK);
  px(ctx, ox + 16, oy + 3, 2, 12, '#5c2d10');
  px(ctx, ox + 19, oy + 4, 7, 9, INK);
  px(ctx, ox + 20, oy + 5, 5, 7, '#fde047');

  // Barril de iscas + Caixa de apetrechos + Banco de madeira
  px(ctx, ox + 24, oy + 32, 13, 15, INK);
  px(ctx, ox + 26, oy + 34, 9, 11, '#64748b');
  px(ctx, ox + 27, oy + 35, 7, 4, '#38bdf8');

  px(ctx, ox + 44, oy + 36, 26, 10, INK);
  px(ctx, ox + 46, oy + 38, 22, 6, '#9c5a24');
  px(ctx, ox + 46, oy + 38, 22, 2, '#deb06d');

  // Vara de pesca de bambu inclinada sobre o rio com boia flutuando
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox + 82, oy + 42);
  ctx.lineTo(ox + 108, oy + 14);
  ctx.stroke();

  const bobY = oy + 78 + Math.sin(timeSec * 4.5) * 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ox + 108, oy + 14);
  ctx.lineTo(ox + 108, bobY);
  ctx.stroke();

  px(ctx, ox + 105, Math.round(bobY) - 3, 6, 6, INK);
  px(ctx, ox + 106, Math.round(bobY) - 2, 4, 2, '#ef4444');
  px(ctx, ox + 106, Math.round(bobY), 4, 2, '#ffffff');

  // Peixinhos nadando perto do píer
  const fishX = ox + 46 + Math.round(Math.sin(timeSec * 1.8) * 18);
  px(ctx, fishX, oy + 78, 9, 3, 'rgba(15, 23, 42, 0.42)');
  px(ctx, fishX - 2, oy + 77, 3, 5, 'rgba(15, 23, 42, 0.35)');

  // Plaquinha azul náutica "PÍER PESCA"
  px(ctx, ox + 38, oy + 8, 52, 12, INK);
  px(ctx, ox + 39, oy + 9, 50, 10, '#0284c7');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PÍER PESCA', ox + W / 2, oy + 16.5);
}

/**
 * Desenha a Oficina & Forja de Automação 32-Bit (3x3 tiles = 96x96px)
 */
export function drawWorkbenchBuilding(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 3 * TILE_PX; // 96px
  const H = 3 * TILE_PX; // 96px

  // Sombra e piso de pedra da oficina
  px(ctx, ox + 4, oy + H - 14, W - 8, 12, 'rgba(20, 12, 8, 0.30)');
  px(ctx, ox + 8, oy + 52, W - 16, H - 62, INK);
  px(ctx, ox + 10, oy + 54, W - 20, H - 66, '#64748b');

  // Chaminé de pedra da forja no canto esquerdo
  px(ctx, ox + 12, oy + 2, 16, 26, INK);
  px(ctx, ox + 14, oy + 4, 12, 22, '#475569');
  px(ctx, ox + 15, oy + 6, 10, 4, '#94a3b8');
  // Fagulhas suaves da forja
  const sparkRise = Math.floor((timeSec * 16) % 14);
  px(ctx, ox + 18, oy - 2 - sparkRise, 3, 3, sparkRise % 2 === 0 ? '#fb923c' : '#fde047');

  // Parede traseira de pedra e madeira + Forja acesa à esquerda
  px(ctx, ox + 10, oy + 30, W - 20, 34, INK);
  px(ctx, ox + 12, oy + 32, W - 24, 30, '#8c5024');
  // Fornalha de tijolos acesa
  px(ctx, ox + 14, oy + 38, 22, 22, INK);
  px(ctx, ox + 16, oy + 40, 18, 18, '#475569');
  px(ctx, ox + 18, oy + 46, 14, 10, '#ea580c');
  const flick = Math.floor(timeSec * 12) % 2 === 0 ? 2 : 0;
  px(ctx, ox + 20, oy + 48 - flick, 10, 6 + flick, '#fef08a');

  // Telhado escalonado 32-bit cobrindo a oficina
  drawShingledRoof(ctx, ox + 4, oy + 10, W - 8, 24, '#9a3412');

  // Pilares frontais de carvalho
  px(ctx, ox + 8, oy + 34, 6, 48, INK);
  px(ctx, ox + 9, oy + 35, 4, 46, '#8a5026');
  px(ctx, ox + W - 14, oy + 34, 6, 48, INK);
  px(ctx, ox + W - 13, oy + 35, 4, 46, '#8a5026');

  // Grande Bancada de Carvalho com Bigorna, Projeto e Engrenagem Dourada
  px(ctx, ox + 18, oy + 56, W - 36, 22, INK);
  px(ctx, ox + 20, oy + 58, W - 40, 18, '#b86f30');
  px(ctx, ox + 20, oy + 58, W - 40, 6, '#deb06d');

  // Bigorna de ferro sobre a bancada
  px(ctx, ox + 24, oy + 50, 16, 9, INK);
  px(ctx, ox + 25, oy + 51, 14, 7, '#475569');
  px(ctx, ox + 26, oy + 51, 12, 3, '#cbd5e1');

  // Pergaminho de projeto azul no centro
  px(ctx, ox + 44, oy + 53, 12, 8, INK);
  px(ctx, ox + 45, oy + 54, 10, 6, '#0284c7');
  px(ctx, ox + 47, oy + 56, 6, 2, '#e0f2fe');

  // Engrenagem / Aspersor de ouro brilhando na bancada
  const sparkle = Math.floor(timeSec * 5) % 2 === 0;
  px(ctx, ox + 60, oy + 50, 13, 10, INK);
  px(ctx, ox + 61, oy + 51, 11, 8, '#ca8a04');
  px(ctx, ox + 64, oy + 53, 5, 4, sparkle ? '#fef9c3' : '#facc15');

  // Placa "OFICINA" no frontão do telhado
  px(ctx, ox + 24, oy + 16, 48, 12, INK);
  px(ctx, ox + 25, oy + 17, 46, 10, '#fef3c7');
  ctx.fillStyle = '#4e2a12';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('OFICINA', ox + W / 2, oy + 24.5);
}

/**
 * Desenha um Aspersor Básico (Cobre/Ferro) ou de Ouro sobre o canteiro no mapa 2D com gotículas animadas!
 */
export function drawSprinklerOnPlot(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  tier: 'basic' | 'gold',
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const cx = ox + 25;
  const cy = oy + 7;

  const bodyColor = tier === 'gold' ? '#eab308' : '#c2410c';
  const hiColor = tier === 'gold' ? '#fef08a' : '#fdba74';
  const capColor = tier === 'gold' ? '#38bdf8' : '#94a3b8';

  px(ctx, cx - 4, cy - 4, 9, 9, INK);
  px(ctx, cx - 3, cy - 3, 7, 7, bodyColor);
  px(ctx, cx - 2, cy - 2, 5, 3, hiColor);
  px(ctx, cx - 1, cy - 1, 3, 3, capColor);

  // Jato de gotículas d'água suaves girando
  const angle = timeSec * 5;
  const dx = Math.round(Math.cos(angle) * 6);
  const dy = Math.round(Math.sin(angle) * 6);
  px(ctx, cx + dx, cy + dy, 2, 2, '#38bdf8');
  px(ctx, cx - dx, cy - dy, 2, 2, '#bae6fd');
}

/**
 * Desenha o silo/cocho metálico do Auto-Alimentador instalado em um Curral
 */
export function drawAutoFeederHopper(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number
) {
  const ox = tx * TILE_PX + 10;
  const oy = ty * TILE_PX + 10;
  // Telhadinho cônico metálico + funil com visor de grãos dourados
  px(ctx, ox - 2, oy - 4, 22, 6, INK);
  px(ctx, ox, oy - 2, 18, 3, '#94a3b8');
  px(ctx, ox, oy + 2, 18, 16, INK);
  px(ctx, ox + 2, oy + 4, 14, 12, '#475569');
  px(ctx, ox + 3, oy + 4, 4, 12, '#cbd5e1');
  px(ctx, ox + 4, oy + 9, 10, 5, '#facc15');
  px(ctx, ox + 5, oy + 9, 8, 2, '#fef08a');
  px(ctx, ox + 1, oy + 16, 16, 3, '#9a5824');
}

/**
 * Desenha a Porteira Rústica de Madeira da Fazenda atravessando a estrada de terra (2x4 tiles = 64x128 px).
 * Possui mourões grossos de aroeira com base de pedra, folhas abertas da porteira com dobradiças de ferro,
 * lanternas rurais e bandeirinhas festivas aos Domingos!
 */
export function drawFarmGate(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  timeSec: number,
  fenceColor = '#9c5a24',
  isSunday = false,
  isNight = false
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const fBase = fenceColor || '#9c5a24';
  const fLight = shadeHex(fBase, 1.24);
  const fHighlight = shadeHex(fBase, 1.42);
  const fDark = shadeHex(fBase, 0.72);

  // Marcas de pneu sutis na estrada de terra passando pela porteira (ty+1 e ty+2 -> oy+32..oy+96)
  px(ctx, ox - 8, oy + 44, 80, 4, 'rgba(92, 52, 22, 0.28)');
  px(ctx, ox - 8, oy + 80, 80, 4, 'rgba(92, 52, 22, 0.28)');
  px(ctx, ox + 2, oy + 46, 60, 2, 'rgba(255, 228, 176, 0.16)');
  px(ctx, ox + 2, oy + 82, 60, 2, 'rgba(255, 228, 176, 0.16)');

  // --- MOURÃO NORTE (Topo da porteira: oy+6..oy+34) ---
  // Base de pedra rústica
  px(ctx, ox + 5, oy + 26, 22, 10, INK);
  px(ctx, ox + 7, oy + 27, 18, 8, '#64748b');
  px(ctx, ox + 8, oy + 27, 12, 4, '#94a3b8');
  px(ctx, ox + 10, oy + 27, 5, 2, '#cbd5e1');
  // Mourão grosso de madeira
  px(ctx, ox + 9, oy - 6, 14, 34, INK);
  px(ctx, ox + 10, oy - 5, 12, 32, fBase);
  px(ctx, ox + 11, oy - 5, 4, 31, fLight);
  px(ctx, ox + 18, oy - 5, 3, 31, fDark);
  // Chapéu/topo do mourão + abraçadeira de ferro
  px(ctx, ox + 7, oy - 9, 18, 5, INK);
  px(ctx, ox + 8, oy - 8, 16, 3, fHighlight);
  px(ctx, ox + 10, oy + 14, 12, 3, '#334155');
  px(ctx, ox + 11, oy + 15, 3, 1, '#94a3b8');

  // Folha Norte da Porteira (aberta para o lado de fora da estrada, com travessa diagonal em X)
  px(ctx, ox + 22, oy + 11, 34, 21, INK);
  px(ctx, ox + 23, oy + 12, 32, 4, fLight);
  px(ctx, ox + 23, oy + 16, 32, 3, fDark);
  px(ctx, ox + 23, oy + 20, 32, 4, fBase);
  px(ctx, ox + 23, oy + 24, 32, 3, fDark);
  px(ctx, ox + 23, oy + 28, 32, 3, fBase);
  // Travessas verticais e diagonal da folha norte
  px(ctx, ox + 24, oy + 12, 4, 19, fHighlight);
  px(ctx, ox + 50, oy + 12, 5, 19, fBase);
  for (let i = 0; i < 16; i += 2) {
    px(ctx, ox + 27 + Math.round(i * 1.45), oy + 27 - i, 4, 3, fLight);
  }
  // Dobradiças de ferro batido
  px(ctx, ox + 20, oy + 14, 7, 3, '#1e293b');
  px(ctx, ox + 21, oy + 15, 2, 1, '#cbd5e1');
  px(ctx, ox + 20, oy + 25, 7, 3, '#1e293b');
  px(ctx, ox + 21, oy + 26, 2, 1, '#cbd5e1');

  // --- MOURÃO SUL (Base da porteira: oy+92..oy+124) ---
  px(ctx, ox + 5, oy + 114, 22, 10, INK);
  px(ctx, ox + 7, oy + 115, 18, 8, '#64748b');
  px(ctx, ox + 8, oy + 115, 12, 4, '#94a3b8');
  px(ctx, ox + 10, oy + 115, 5, 2, '#cbd5e1');
  px(ctx, ox + 9, oy + 82, 14, 34, INK);
  px(ctx, ox + 10, oy + 83, 12, 32, fBase);
  px(ctx, ox + 11, oy + 83, 4, 31, fLight);
  px(ctx, ox + 18, oy + 83, 3, 31, fDark);
  px(ctx, ox + 7, oy + 79, 18, 5, INK);
  px(ctx, ox + 8, oy + 80, 16, 3, fHighlight);
  px(ctx, ox + 10, oy + 101, 12, 3, '#334155');
  px(ctx, ox + 11, oy + 102, 3, 1, '#94a3b8');

  // Folha Sul da Porteira (aberta para o lado de fora da estrada)
  px(ctx, ox + 22, oy + 96, 34, 21, INK);
  px(ctx, ox + 23, oy + 97, 32, 4, fLight);
  px(ctx, ox + 23, oy + 101, 32, 3, fDark);
  px(ctx, ox + 23, oy + 105, 32, 4, fBase);
  px(ctx, ox + 23, oy + 109, 32, 3, fDark);
  px(ctx, ox + 23, oy + 113, 32, 3, fBase);
  px(ctx, ox + 24, oy + 97, 4, 19, fHighlight);
  px(ctx, ox + 50, oy + 97, 5, 19, fBase);
  for (let i = 0; i < 16; i += 2) {
    px(ctx, ox + 27 + Math.round(i * 1.45), oy + 99 + i, 4, 3, fLight);
  }
  px(ctx, ox + 20, oy + 99, 7, 3, '#1e293b');
  px(ctx, ox + 21, oy + 100, 2, 1, '#cbd5e1');
  px(ctx, ox + 20, oy + 110, 7, 3, '#1e293b');
  px(ctx, ox + 21, oy + 111, 2, 1, '#cbd5e1');

  // Lanternas rurais nos dois mourões (brilham à noite ou no Domingo)
  const lampGlow = isNight || isSunday;
  [oy - 14, oy + 74].forEach((ly) => {
    px(ctx, ox + 11, ly, 10, 8, INK);
    px(ctx, ox + 12, ly + 1, 8, 6, lampGlow ? '#fde047' : '#94a3b8');
    px(ctx, ox + 14, ly + 2, 4, 3, lampGlow ? '#fef9c3' : '#e2e8f0');
    px(ctx, ox + 10, ly - 2, 12, 3, '#1e293b');
    if (lampGlow) {
      ctx.save();
      ctx.fillStyle = isNight
        ? 'rgba(253, 224, 71, 0.24)'
        : 'rgba(253, 224, 71, 0.14)';
      ctx.beginPath();
      ctx.arc(ox + 16, ly + 4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  });

  // Plaquinha de madeira rústica na entrada ("ESTRADA DA FEIRA") fixada no mourão norte
  px(ctx, ox - 2, oy + 2, 36, 11, INK);
  px(ctx, ox - 1, oy + 3, 34, 9, '#f6dfad');
  px(ctx, ox - 1, oy + 3, 34, 2, '#fef3c7');
  ctx.fillStyle = '#4a250d';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PORTEIRA', ox + 16, oy + 10);

  // Bandeirinhas festivas estendidas sobre a porteira nos dias de Feira de Domingo!
  if (isSunday) {
    const colors = ['#ef4444', '#facc15', '#38bdf8', '#4ade80', '#f472b6'];
    const wave = Math.sin(timeSec * 4) * 1.5;
    for (let i = 0; i < 6; i++) {
      const fy = oy + 26 + i * 10;
      const fx = ox + 14 + Math.round(Math.sin(i * 0.9 + timeSec * 3) * 2 + wave);
      px(ctx, fx - 1, fy - 1, 7, 7, INK);
      px(ctx, fx, fy, 5, 5, colors[i % colors.length]);
      px(ctx, fx + 1, fy + 1, 2, 2, '#ffffff');
    }
  }
}

/**
 * Desenha a Caminhonete Vermelha 32-Bit super detalhada e estilizada estacionada junto à porteira!
 * Dimensão: 4x2 tiles (128x64 px), perfil clássico vintage voltado para a estrada da Feira de Domingo.
 */
export function drawSundayPickupTruck(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  isSunday: boolean,
  timeSec: number,
  isNight = false
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  // Vibração leve de motor ligado aos Domingos!
  const engineBob = isSunday ? (Math.floor(timeSec * 12) % 2 === 0 ? 0 : -1) : 0;
  const by = oy + engineBob;

  // Sombra projetada no chão de terra batida
  px(ctx, ox + 6, oy + 51, 116, 10, 'rgba(20, 12, 8, 0.34)');
  px(ctx, ox + 12, oy + 49, 104, 13, 'rgba(20, 12, 8, 0.22)');

  // Fumaça animada saindo do escapamento aos Domingos (motor ligado!)
  if (isSunday) {
    for (let i = 0; i < 3; i++) {
      const p = (timeSec * 1.6 + i * 0.33) % 1;
      const puffX = Math.round(ox + 2 - p * 16);
      const puffY = Math.round(oy + 45 - p * 11 + Math.sin(timeSec * 6 + i) * 2);
      const sz = Math.max(3, Math.round(7 - p * 3));
      ctx.fillStyle = `rgba(241, 245, 249, ${(0.72 * (1 - p)).toFixed(2)})`;
      ctx.fillRect(puffX, puffY, sz, sz);
    }
  }

  // Cano de escapamento cromado atrás da roda traseira
  px(ctx, ox + 3, by + 44, 9, 4, INK);
  px(ctx, ox + 4, by + 45, 7, 2, '#94a3b8');

  // --- CAÇAMBA TRASEIRA COM GRADE DE MADEIRA & CAIXOTES DA FEIRA ---
  // Caixotes de colheita frescos dentro da caçamba
  // Caixote esquerdo (Maçãs e Tomates vermelhos)
  px(ctx, ox + 12, by + 13, 18, 13, INK);
  px(ctx, ox + 13, by + 14, 16, 11, '#a16207');
  px(ctx, ox + 14, by + 15, 14, 4, '#ca8a04');
  px(ctx, ox + 14, by + 10, 5, 5, '#dc2626');
  px(ctx, ox + 15, by + 11, 2, 2, '#fca5a5');
  px(ctx, ox + 20, by + 9, 5, 6, '#ef4444');
  px(ctx, ox + 21, by + 10, 2, 2, '#fecaca');
  px(ctx, ox + 25, by + 11, 4, 4, '#16a34a');

  // Caixote central (Milho dourado & Abóboras)
  px(ctx, ox + 31, by + 11, 18, 15, INK);
  px(ctx, ox + 32, by + 12, 16, 13, '#92400e');
  px(ctx, ox + 33, by + 13, 14, 4, '#b45309');
  px(ctx, ox + 33, by + 7, 7, 6, '#f97316');
  px(ctx, ox + 35, by + 8, 3, 2, '#fdba74');
  px(ctx, ox + 41, by + 8, 6, 5, '#facc15');
  px(ctx, ox + 42, by + 9, 3, 2, '#fef08a');

  // Toalha xadrez / lona festiva de feira no fundo da caçamba
  px(ctx, ox + 49, by + 14, 10, 11, INK);
  px(ctx, ox + 50, by + 15, 8, 9, '#fef3c7');
  px(ctx, ox + 50, by + 15, 4, 4, '#dc2626');
  px(ctx, ox + 54, by + 19, 4, 4, '#dc2626');

  // Grade lateral de madeira rústica da caçamba (estacas + 2 tábuas horizontais)
  px(ctx, ox + 9, by + 13, 4, 15, INK);
  px(ctx, ox + 10, by + 14, 2, 13, '#b86f30');
  px(ctx, ox + 29, by + 13, 4, 15, INK);
  px(ctx, ox + 30, by + 14, 2, 13, '#b86f30');
  px(ctx, ox + 53, by + 13, 4, 15, INK);
  px(ctx, ox + 54, by + 14, 2, 13, '#b86f30');
  // Tábuas horizontais da grade
  px(ctx, ox + 8, by + 15, 50, 4, INK);
  px(ctx, ox + 9, by + 16, 48, 2, '#deb06d');
  px(ctx, ox + 8, by + 21, 50, 4, INK);
  px(ctx, ox + 9, by + 22, 48, 2, '#c27834');

  // --- CARROCERIA PRINCIPAL VERMELHA ESTILIZADA (Chassi, Caçamba, Cabine & Capô) ---
  // Contorno externo escuro da carroceria baixa (caçamba + porta + capô)
  px(ctx, ox + 8, by + 25, 112, 23, INK);
  // Preenchimento base vermelho cereja vibrante
  px(ctx, ox + 10, by + 27, 108, 19, '#dc2626');
  // Brilho superior metálico ao longo da caçamba e capô
  px(ctx, ox + 10, by + 27, 106, 4, '#ef4444');
  px(ctx, ox + 11, by + 27, 46, 2, '#f87171');
  // Capô dianteiro curvado e brilhante (x: 92..118)
  px(ctx, ox + 92, by + 24, 25, 6, INK);
  px(ctx, ox + 93, by + 25, 23, 5, '#dc2626');
  px(ctx, ox + 94, by + 25, 20, 3, '#ef4444');
  px(ctx, ox + 96, by + 26, 15, 1, '#fecaca');
  // Sombra inferior da saia da carroceria
  px(ctx, ox + 10, by + 42, 108, 4, '#991b1b');
  px(ctx, ox + 10, by + 44, 108, 2, '#7f1d1d');

  // Faixa estilizada vintage creme/branca de dois tons ao longo de toda a lateral!
  px(ctx, ox + 10, by + 34, 107, 5, '#7f1d1d');
  px(ctx, ox + 10, by + 35, 106, 3, '#fef3c7');
  px(ctx, ox + 10, by + 35, 106, 1, '#ffffff');

  // --- CABINE ARREDONDADA VINTAGE (x: 56..94, y: 6..28) ---
  px(ctx, ox + 59, by + 6, 30, 22, INK);
  px(ctx, ox + 56, by + 9, 38, 19, INK);
  // Teto arredondado creme/vermelho brilhante
  px(ctx, ox + 60, by + 7, 28, 4, '#ef4444');
  px(ctx, ox + 62, by + 7, 22, 2, '#fca5a5');
  px(ctx, ox + 58, by + 10, 34, 17, '#dc2626');
  // Coluna traseira e dianteira da cabine
  px(ctx, ox + 58, by + 11, 5, 16, '#b91c1c');
  px(ctx, ox + 88, by + 11, 5, 16, '#b91c1c');

  // Janela lateral panorâmica + para-brisa inclinado com reflexo azul céu
  px(ctx, ox + 63, by + 11, 25, 13, INK);
  px(ctx, ox + 64, by + 12, 23, 11, '#0284c7');
  px(ctx, ox + 64, by + 12, 21, 8, '#38bdf8');
  px(ctx, ox + 65, by + 12, 14, 5, '#7dd3fc');
  // Reflexos diagonais brancos no vidro
  px(ctx, ox + 67, by + 13, 3, 8, '#e0f2fe');
  px(ctx, ox + 71, by + 13, 2, 6, '#ffffff');
  // Divisória do vidro + volante estilizado dentro da cabine
  px(ctx, ox + 81, by + 12, 2, 11, '#1e293b');
  px(ctx, ox + 78, by + 19, 3, 4, '#334155');
  // Retrovisor cromado lateral
  px(ctx, ox + 87, by + 20, 5, 5, INK);
  px(ctx, ox + 88, by + 21, 3, 3, '#e2e8f0');

  // Recorte da porta, maçaneta cromada e estribo lateral
  px(ctx, ox + 58, by + 26, 2, 19, '#7f1d1d');
  px(ctx, ox + 89, by + 26, 2, 19, '#7f1d1d');
  // Maçaneta cromada brilhante
  px(ctx, ox + 62, by + 30, 7, 3, INK);
  px(ctx, ox + 63, by + 31, 5, 1, '#f8fafc');
  // Estribo cromado/escuro abaixo da porta
  px(ctx, ox + 52, by + 46, 36, 4, INK);
  px(ctx, ox + 53, by + 47, 34, 2, '#94a3b8');

  // --- GRADE FRONTAL CROMADA, FARÓIS & PARA-CHOQUES ---
  // Grade frontal cromada estilizada
  px(ctx, ox + 115, by + 29, 6, 15, INK);
  px(ctx, ox + 116, by + 30, 4, 13, '#cbd5e1');
  px(ctx, ox + 116, by + 32, 4, 1, '#475569');
  px(ctx, ox + 116, by + 35, 4, 1, '#475569');
  px(ctx, ox + 116, by + 38, 4, 1, '#475569');
  px(ctx, ox + 116, by + 41, 4, 1, '#475569');

  // Farol dianteiro redondo cromado (aceso no Domingo ou à noite!)
  const headlightOn = isSunday || isNight;
  px(ctx, ox + 114, by + 27, 7, 7, INK);
  px(ctx, ox + 115, by + 28, 5, 5, headlightOn ? '#fef08a' : '#e2e8f0');
  px(ctx, ox + 116, by + 29, 3, 3, '#ffffff');
  if (headlightOn) {
    ctx.save();
    ctx.fillStyle = isNight
      ? 'rgba(254, 240, 138, 0.28)'
      : 'rgba(254, 240, 138, 0.16)';
    ctx.beginPath();
    ctx.moveTo(ox + 121, by + 28);
    ctx.lineTo(ox + 148, by + 18);
    ctx.lineTo(ox + 148, by + 44);
    ctx.lineTo(ox + 121, by + 33);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Lanterna traseira vermelha
  px(ctx, ox + 8, by + 29, 4, 6, INK);
  px(ctx, ox + 9, by + 30, 2, 4, '#fca5a5');
  px(ctx, ox + 9, by + 31, 2, 2, '#ef4444');

  // Para-choques cromados dianteiro e traseiro
  px(ctx, ox + 5, by + 41, 7, 6, INK);
  px(ctx, ox + 6, by + 42, 5, 4, '#cbd5e1');
  px(ctx, ox + 6, by + 42, 5, 2, '#f8fafc');
  px(ctx, ox + 116, by + 41, 8, 6, INK);
  px(ctx, ox + 117, by + 42, 6, 4, '#cbd5e1');
  px(ctx, ox + 117, by + 42, 6, 2, '#f8fafc');

  // --- PARA-LAMAS ARQUEADOS & RODAS GRANDES ESTILIZADAS (Traseira & Dianteira) ---
  const drawWheel = (wcx: number, wcy: number) => {
    // Arco escuro da caixa de roda + vinco vermelho do para-lama
    px(ctx, wcx - 12, wcy - 10, 24, 12, '#450a0a');
    px(ctx, wcx - 13, wcy - 12, 26, 3, '#b91c1c');
    px(ctx, wcx - 11, wcy - 13, 22, 2, '#f87171');
    // Pneu robusto preto
    px(ctx, wcx - 10, wcy - 8, 20, 20, INK);
    px(ctx, wcx - 8, wcy - 10, 16, 24, INK);
    px(ctx, wcx - 9, wcy - 7, 18, 18, '#1f2937');
    px(ctx, wcx - 7, wcy - 9, 14, 22, '#1f2937');
    // Faixa branca estilo clássico (whitewall)
    px(ctx, wcx - 6, wcy - 5, 12, 14, '#e2e8f0');
    px(ctx, wcx - 7, wcy - 4, 14, 12, '#e2e8f0');
    // Calota prateada + miolo vermelho brilhante
    px(ctx, wcx - 4, wcy - 3, 8, 10, '#94a3b8');
    px(ctx, wcx - 5, wcy - 2, 10, 8, '#cbd5e1');
    px(ctx, wcx - 2, wcy - 1, 4, 6, '#dc2626');
    px(ctx, wcx - 3, wcy, 6, 4, '#ef4444');
    px(ctx, wcx - 1, wcy, 2, 2, '#fef08a');
  };

  drawWheel(ox + 32, oy + 46);
  drawWheel(ox + 100, oy + 46);

  // --- PLAQUINHA FLUTUANTE NO DOMINGO ("FEIRA HOJE!") ---
  if (isSunday) {
    const floatY = Math.round(Math.sin(timeSec * 4.5) * 2.5);
    const bx = ox + 64;
    const tagY = oy - 12 + floatY;
    px(ctx, bx - 44, tagY, 88, 14, INK);
    px(ctx, bx - 43, tagY + 1, 86, 12, '#b91c1c');
    px(ctx, bx - 43, tagY + 1, 86, 2, '#f87171');
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 8px "Pixelify Sans", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('★ FEIRA HOJE! ★', bx, tagY + 10);
  }
}



