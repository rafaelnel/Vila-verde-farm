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
  skinColor = '#f7c6a0'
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
  // Complexo Celeiro & Silo ocupa 5x3 tiles = 160x96 pixels nativos 32-bit!
  const W = 5 * TILE_PX; // 160px
  const H = 3 * TILE_PX; // 96px
  const clampedBarn = Math.max(0, Math.min(1, barnFillRatio));
  const clampedSilo = Math.max(0, Math.min(1, siloFillRatio));

  // Sombra geral do Complexo Celeiro & Silo
  px(ctx, ox + 2, oy + H - 10, W - 4, 10, 'rgba(20, 12, 8, 0.3)');

  // ==========================================================================
  // 1. TORRE DO SILO (Esquerda: ox + 4 até ox + 54, largura = 50px)
  //    Possui Corte Frontal / Visor Panorâmico onde Ração, Sementes e Adubo
  //    aparecem fisicamente empilhados e enchendo a torre do Silo no mapa!
  // ==========================================================================
  const siloTop = barnLevel >= 4 ? oy + 8 : barnLevel >= 2 ? oy + 12 : oy + 18;
  const siloBaseY = oy + H - 8;
  const siloH = siloBaseY - siloTop;

  // Se Nível 4 ou 5, desenha a 2ª Torre Auxiliar (Silo Gêmeo) atrás à esquerda
  if (barnLevel >= 4) {
    px(ctx, ox, siloTop + 6, 16, siloH - 6, INK);
    px(ctx, ox + 2, siloTop + 8, 12, siloH - 10, barnLevel >= 5 ? '#cbd5e1' : '#94a3b8');
    px(ctx, ox, siloTop + 1, 16, 7, INK);
    px(ctx, ox + 2, siloTop + 3, 12, 4, barnLevel >= 5 ? '#eab308' : '#dc2626');
  }

  // Corpo Cilíndrico Principal do Silo
  const sX = ox + 8;
  const sW = 44;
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
  px(ctx, sX + 2, siloTop + 2, sW - 4, siloH - 4, siloBodyColor);
  px(ctx, sX + 4, siloTop + 2, 6, siloH - 4, siloHighlight);

  // Domo Arredondado do Silo + Claraboia Solar no topo
  px(ctx, sX - 1, siloTop - 10, sW + 2, 12, INK);
  const domeColor =
    barnLevel >= 5
      ? '#eab308'
      : barnLevel >= 3
      ? '#dc2626'
      : barnLevel === 2
      ? '#b45309'
      : '#78350f';
  px(ctx, sX + 1, siloTop - 8, sW - 2, 8, domeColor);
  px(ctx, sX + 14, siloTop - 11, 16, 4, INK);
  px(ctx, sX + 16, siloTop - 10, 12, 3, '#fef08a'); // Claraboia de Sol

  // Aros metálicos externos do Silo
  for (let sy = siloTop + 10; sy < siloBaseY - 6; sy += 14) {
    px(ctx, sX + 1, sy, sW - 2, 2, '#334155');
  }

  // CORTE FRONTAL / VISOR PANORÂMICO DO INTERIOR DO SILO (30px largura x siloWinH altura)
  const winX = sX + 7;
  const winW = 30;
  const winY = siloTop + 6;
  const winH = siloH - 12;
  px(ctx, winX - 2, winY - 2, winW + 4, winH + 4, INK);
  px(ctx, winX - 1, winY - 1, winW + 2, winH + 2, '#475569');
  px(ctx, winX, winY, winW, winH, '#111827');

  // Grade medidora de fundo dentro do Silo
  for (let gy = winY + 8; gy < winY + winH - 2; gy += 8) {
    px(ctx, winX + 1, gy, winW - 2, 1, '#1e293b');
  }

  // Calcula os itens reais que estão dentro do Silo e desenha cada camada e saquinho enchendo o Silo!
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

  // Altura total preenchida em pixels dentro do visor do Silo
  const feedH = Math.round((feedCount / safeSiloCap) * winH);
  const seedsH = Math.round((seedsTotal / safeSiloCap) * winH);
  const fertH = Math.round((fertCount / safeSiloCap) * winH);

  let currentBottomY = winY + winH;

  // Camada 1 (Base do Silo): Ração Nutritiva (Grãos dourados + sacos de ração)
  if (feedCount > 0 && feedH > 0) {
    const h = Math.max(4, Math.min(currentBottomY - winY, feedH));
    const topY = currentBottomY - h;
    px(ctx, winX + 1, topY, winW - 2, h, '#ca8a04');
    px(ctx, winX + 1, topY, winW - 2, Math.min(2, h), '#fde047');
    // Desenha mini-sacos de ração empilhados dentro da camada
    const sackCount = Math.min(12, Math.ceil(feedCount / 2));
    for (let i = 0; i < sackCount; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const sx = winX + 2 + col * 7;
      const sy = currentBottomY - 5 - row * 5;
      if (sy >= topY) {
        px(ctx, sx, sy, 6, 4, '#78350f');
        px(ctx, sx + 1, sy + 1, 4, 2, '#facc15');
      }
    }
    currentBottomY = topY;
  }

  // Camada 2 (Meio do Silo): Saquinhos Coloridos de Sementes por tipo de planta!
  if (seedsTotal > 0 && currentBottomY > winY) {
    const h = Math.max(5, Math.min(currentBottomY - winY, seedsH));
    const topY = currentBottomY - h;
    px(ctx, winX + 1, topY, winW - 2, h, '#14532d');
    px(ctx, winX + 1, topY, winW - 2, 1, '#4ade80');

    // Desenha cada saquinho de semente com a cor real da cultura guardada!
    const seedPouchColors: string[] = [];
    seedEntries.forEach((se) => {
      const pouches = Math.max(1, Math.min(8, Math.ceil(se.count / 2)));
      for (let k = 0; k < pouches; k++) {
        seedPouchColors.push(se.color);
      }
    });
    seedPouchColors.slice(0, 20).forEach((colHex, idx) => {
      const col = idx % 5;
      const row = Math.floor(idx / 5);
      const pxX = winX + 2 + col * 5.5;
      const pxY = currentBottomY - 5 - row * 5;
      if (pxY >= topY - 1) {
        px(ctx, pxX, pxY, 5, 4, INK);
        px(ctx, pxX + 1, pxY + 1, 3, 2, colHex);
      }
    });
    currentBottomY = topY;
  }

  // Camada 3 (Topo do estoque no Silo): Sacos de Adubo Super Safra brilhantes!
  if (fertCount > 0 && currentBottomY > winY) {
    const h = Math.max(4, Math.min(currentBottomY - winY, fertH));
    const topY = currentBottomY - h;
    px(ctx, winX + 1, topY, winW - 2, h, '#9a3412');
    const fertBags = Math.min(10, fertCount);
    for (let i = 0; i < fertBags; i++) {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const fx = winX + 2 + col * 7;
      const fy = currentBottomY - 5 - row * 4;
      if (fy >= winY) {
        px(ctx, fx, fy, 6, 4, INK);
        px(ctx, fx + 1, fy + 1, 4, 2, '#f97316');
        px(ctx, fx + 2, fy + 1, 2, 1, '#fef08a');
      }
    }
  }

  // Plaquinha superior do Silo com contador ao vivo (ex: SILO 21/35)
  px(ctx, sX - 1, oy + H - 8, sW + 2, 10, INK);
  px(
    ctx,
    sX,
    oy + H - 7,
    sW,
    8,
    clampedSilo >= 1 ? '#fecaca' : '#e0f2fe'
  );
  ctx.fillStyle = clampedSilo >= 1 ? '#991b1b' : '#0c4a6e';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`SILO ${siloTotal}/${siloCapacity}`, sX + sW / 2, oy + H - 1);

  // ==========================================================================
  // 2. GRANDE CELEIRO ABERTO (Direita: ox + 56 até ox + 158, largura = 102px)
  //    Possui 3 Prateleiras Abertas onde cada colheita, leite, ovo, queijo e
  //    pão adicionado ao estoque aparece fisicamente enchendo o Celeiro no mapa!
  // ==========================================================================
  const bX = ox + 56;
  const bW = 102;
  const barnTop = barnLevel >= 4 ? oy + 12 : oy + 16;
  const barnH = oy + H - 8 - barnTop;

  // Paredes do Celeiro
  px(ctx, bX, barnTop, bW, barnH, INK);
  const barnWallColor =
    barnLevel >= 5
      ? '#991b1b'
      : barnLevel >= 3
      ? '#b45309'
      : '#c26d2d';
  px(ctx, bX + 2, barnTop + 2, bW - 4, barnH - 4, barnWallColor);

  // Telhado em Duas Águas do Celeiro
  px(ctx, bX - 2, barnTop - 10, bW + 4, 12, INK);
  const barnRoofColor =
    barnLevel >= 5
      ? '#eab308'
      : barnLevel >= 3
      ? '#b91c1c'
      : '#d97706';
  px(ctx, bX, barnTop - 8, bW, 8, barnRoofColor);
  for (let rx = bX + 4; rx < bX + bW - 6; rx += 10) {
    px(ctx, rx, barnTop - 7, 6, 3, shadeHex(barnRoofColor, 1.22));
  }

  // Interior Aberto do Celeiro (3 Andares de Prateleiras Visíveis no Mapa: 90px x 54px)
  const inX = bX + 6;
  const inW = bW - 12; // 90px
  const inY = barnTop + 5;
  const inH = oy + H - 11 - inY;
  px(ctx, inX - 2, inY - 2, inW + 4, inH + 4, INK);
  px(ctx, inX, inY, inW, inH, '#261207');

  // Vigas verticais de sustentação do Celeiro
  px(ctx, inX + 28, inY, 2, inH, '#4e260e');
  px(ctx, inX + 60, inY, 2, inH, '#4e260e');

  // As 3 Prateleiras Horizontais (1º Andar = Base, 2º Andar = Meio, 3º Andar = Topo)
  const shelf3Y = inY + Math.floor(inH * 0.33);
  const shelf2Y = inY + Math.floor(inH * 0.66);
  const shelf1Y = inY + inH - 2;
  px(ctx, inX, shelf3Y, inW, 2, '#8a5026');
  px(ctx, inX, shelf2Y, inW, 2, '#8a5026');
  px(ctx, inX, shelf1Y, inW, 2, '#8a5026');

  // Distribuir os itens reais do inventory nas 3 prateleiras do Celeiro no mapa!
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
  const artisanIds: ProductId[] = ['flour', 'cheese', 'butter', 'bread', 'honey_bread', 'strawberry_pie'];

  // Montar fila de caixotes reais por andar (1 caixote a cada ~2-3 unidades para encher a prateleira conforme o estoque sobe)
  const buildShelfCrates = (ids: ProductId[], maxSlots: number): ProductId[] => {
    if (!inventory) return [];
    const list: ProductId[] = [];
    ids.forEach((id) => {
      const qty = inventory[id] || 0;
      if (qty > 0) {
        // Garante pelo menos 1 caixote visível para cada produto que você tem em estoque, e mais caixotes conforme a quantidade aumenta!
        const boxes = Math.max(1, Math.ceil(qty / Math.max(1, Math.ceil(barnCapacity / 24))));
        for (let i = 0; i < boxes; i++) {
          list.push(id);
        }
      }
    });
    return list.slice(0, maxSlots);
  };

  const shelf1Crates = buildShelfCrates(cropIds, 9);
  const shelf2Crates = buildShelfCrates(animalIds, 9);
  const shelf3Crates = buildShelfCrates(artisanIds, 9);

  // Desenhar 1º Andar (Base): Hortaliças, Frutas e Grãos colhidos
  shelf1Crates.forEach((prodId, idx) => {
    drawMiniBarnProductOnMap(ctx, inX + 2 + idx * 9.6, shelf1Y - 10, prodId);
  });

  // Desenhar 2º Andar (Meio): Ovos, Leite, Lã e Trufas
  shelf2Crates.forEach((prodId, idx) => {
    drawMiniBarnProductOnMap(ctx, inX + 2 + idx * 9.6, shelf2Y - 10, prodId);
  });

  // Desenhar 3º Andar (Topo): Farinha, Queijos, Manteiga, Pães e Tortas
  shelf3Crates.forEach((prodId, idx) => {
    drawMiniBarnProductOnMap(ctx, inX + 2 + idx * 9.6, shelf3Y - 10, prodId);
  });

  // Caso o jogador tenha muitas colheitas e os andares superiores estejam livres, empilha caixotes excedentes nas prateleiras livres!
  if (clampedBarn > 0.45 && shelf2Crates.length < 9 && shelf1Crates.length > 0) {
    const extraCount = Math.min(9 - shelf2Crates.length, Math.floor((clampedBarn - 0.35) * 12));
    for (let i = 0; i < extraCount; i++) {
      const slotIdx = shelf2Crates.length + i;
      const pId = shelf1Crates[i % shelf1Crates.length];
      drawMiniBarnProductOnMap(ctx, inX + 2 + slotIdx * 9.6, shelf2Y - 10, pId);
    }
  }

  // Plaquinha Superior do Celeiro com Nível (NV.X/5) e Contador de Ocupação
  const barnTotal = Math.round(clampedBarn * barnCapacity);
  px(ctx, bX + 6, barnTop - 21, bW - 12, 11, INK);
  px(
    ctx,
    bX + 7,
    barnTop - 20,
    bW - 14,
    9,
    clampedBarn >= 1 ? '#fecaca' : barnLevel >= 5 ? '#fde047' : '#fef3c7'
  );
  ctx.fillStyle = clampedBarn >= 1 ? '#991b1b' : '#4e2a12';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `CELEIRO NV.${barnLevel}/5 · ${barnTotal}/${barnCapacity}`,
    bX + bW / 2,
    barnTop - 13
  );

  // Barra inferior de ocupação do Celeiro
  px(ctx, bX + 4, oy + H - 7, bW - 8, 6, INK);
  const barnBarW = Math.min(bW - 12, Math.round(clampedBarn * (bW - 12)));
  px(
    ctx,
    bX + 6,
    oy + H - 6,
    barnBarW,
    4,
    clampedBarn >= 0.9 ? '#ef4444' : clampedBarn >= 0.65 ? '#f59e0b' : '#22c55e'
  );
}

export function drawStoneWell(ctx: CanvasRenderingContext2D, tx: number, ty: number) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  px(ctx, ox + 4, oy + 52, 56, 10, 'rgba(20, 12, 8, 0.28)');
  px(ctx, ox + 4, oy + 28, 56, 32, INK);
  px(ctx, ox + 6, oy + 30, 52, 28, '#64748b');
  for (let py = 32; py < 56; py += 7) {
    for (let pxX = 8; pxX < 52; pxX += 11) {
      const shift = py % 14 === 0 ? 4 : 0;
      px(ctx, ox + pxX + shift, oy + py, 8, 5, '#94a3b8');
      px(ctx, ox + pxX + shift, oy + py, 6, 2, '#cbd5e1');
    }
  }
  px(ctx, ox + 12, oy + 32, 40, 10, INK);
  px(ctx, ox + 14, oy + 34, 36, 6, '#0284c7');
  px(ctx, ox + 18, oy + 35, 24, 3, '#7dd3fc');
  px(ctx, ox + 8, oy + 12, 8, 22, INK);
  px(ctx, ox + 10, oy + 14, 4, 18, '#9c5a24');
  px(ctx, ox + 48, oy + 12, 8, 22, INK);
  px(ctx, ox + 50, oy + 14, 4, 18, '#9c5a24');
  px(ctx, ox + 30, oy + 18, 4, 16, '#eab308');
  px(ctx, ox + 2, oy, 60, 20, INK);
  px(ctx, ox + 4, oy + 2, 56, 16, '#b54624');
  for (let rx = 8; rx < 56; rx += 8) {
    px(ctx, ox + rx, oy + 4, 5, 12, '#de663a');
  }
}

export function drawMarketStall(ctx: CanvasRenderingContext2D, tx: number, ty: number) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  px(ctx, ox + 4, oy + 52, 88, 10, 'rgba(20, 12, 8, 0.28)');
  px(ctx, ox + 4, oy + 32, 88, 28, INK);
  px(ctx, ox + 6, oy + 34, 84, 24, '#b87232');
  px(ctx, ox + 12, oy + 26, 22, 14, INK);
  px(ctx, ox + 14, oy + 28, 18, 10, '#ef4444');
  px(ctx, ox + 36, oy + 26, 24, 14, INK);
  px(ctx, ox + 38, oy + 28, 20, 10, '#22c55e');
  px(ctx, ox + 62, oy + 26, 22, 14, INK);
  px(ctx, ox + 64, oy + 28, 18, 10, '#facc15');
  px(ctx, ox + 6, oy + 12, 8, 22, INK);
  px(ctx, ox + 82, oy + 12, 8, 22, INK);
  px(ctx, ox + 2, oy, 92, 24, INK);
  for (let x = 4; x < 90; x += 16) {
    px(ctx, ox + x, oy + 2, 8, 20, '#dc2626');
    px(ctx, ox + x + 8, oy + 2, 8, 20, '#fef3c7');
  }
}

export function drawTractorGarage(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  tractorLevel: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  px(ctx, ox + 2, oy + 84, 92, 10, 'rgba(20, 12, 8, 0.28)');
  px(ctx, ox + 2, oy + 26, 92, 62, INK);
  px(ctx, ox + 4, oy + 28, 88, 58, '#9a5824');
  px(ctx, ox + 14, oy + 36, 68, 50, INK);
  px(ctx, ox + 16, oy + 38, 64, 48, '#241207');
  px(ctx, ox, oy + 2, 96, 28, INK);
  px(ctx, ox + 2, oy + 4, 92, 24, '#64748b');
  for (let rx = 6; rx < 90; rx += 10) {
    px(ctx, ox + rx, oy + 6, 4, 20, '#94a3b8');
  }

  if (tractorLevel > 0) {
    drawPixelTractor(ctx, ox + 22, oy + 47, 1);
  } else {
    px(ctx, ox + 30, oy + 54, 36, 18, INK);
    px(ctx, ox + 32, oy + 56, 32, 14, '#f6dfad');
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
  progress = 0
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  // Vibração viva quando a máquina está em produção!
  const workBounce = isWorking ? Math.floor(Math.sin(timeSec * 16) * 1.5) : 0;

  if (!unlocked) {
    px(ctx, ox + 4, oy + 8, 56, 48, INK);
    px(ctx, ox + 6, oy + 10, 52, 44, '#c78c3a');
    px(ctx, ox + 18, oy + 22, 28, 20, INK);
    px(ctx, ox + 20, oy + 24, 24, 16, '#f6dfad');
    ctx.fillStyle = '#4e2a12';
    ctx.font = 'bold 7px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CONSTRUIR', ox + 32, oy + 35);
    return;
  }

  if (type === 'windmill') {
    px(ctx, ox + 8, oy + 84, 48, 10, 'rgba(20, 12, 8, 0.28)');
    px(ctx, ox + 10, oy + 24 + workBounce, 44, 64 - workBounce, INK);
    px(ctx, ox + 12, oy + 26 + workBounce, 40, 60 - workBounce, '#e8d5b0');
    px(ctx, ox + 14, oy + 26 + workBounce, 12, 60 - workBounce, '#f7ebd2');
    px(ctx, ox + 22, oy + 64, 20, 22, INK);
    px(ctx, ox + 24, oy + 66, 16, 20, '#6e3a14');
    px(ctx, ox + 8, oy + 4 + workBounce, 48, 22, INK);
    px(ctx, ox + 10, oy + 6 + workBounce, 44, 18, '#dc2626');

    // Partículas de farinha/grãos voando quando o moinho está moendo!
    if (isWorking) {
      const pShift = Math.floor((timeSec * 20) % 14);
      px(ctx, ox + 14 - pShift, oy + 52, 3, 3, '#fef3c7');
      px(ctx, ox + 48 + pShift, oy + 48, 3, 3, '#fde047');
      px(ctx, ox + 28, oy + 72 - (pShift % 8), 2, 2, '#ffffff');
    }

    ctx.save();
    ctx.translate(ox + 32, oy + 34 + workBounce);
    ctx.rotate(isWorking ? timeSec * 4.2 : timeSec * 0.45);
    px(ctx, -30, -4, 60, 8, INK);
    px(ctx, -4, -30, 8, 60, INK);
    px(ctx, -28, -2, 56, 4, isWorking ? '#fde047' : '#fef3c7');
    px(ctx, -2, -28, 4, 56, isWorking ? '#fde047' : '#fef3c7');
    ctx.restore();
  } else if (type === 'dairy') {
    px(ctx, ox + 4, oy + 52, 56, 10, 'rgba(20, 12, 8, 0.28)');
    px(ctx, ox + 4, oy + 20 + workBounce, 56, 38 - workBounce, INK);
    px(ctx, ox + 6, oy + 22 + workBounce, 52, 34 - workBounce, '#fef3c7');
    px(ctx, ox + 2, oy + 4 + workBounce, 60, 20, INK);
    px(ctx, ox + 4, oy + 6 + workBounce, 56, 16, '#0284c7');
    px(ctx, ox + 20, oy + 32 + workBounce, 24, 16, INK);
    px(ctx, ox + 22, oy + 34 + workBounce, 20, 12, '#facc15');
    if (isWorking) {
      // Batedor girando e bolhas de leite/queijo subindo!
      const bub = Math.floor((timeSec * 16) % 14);
      px(ctx, ox + 14, oy + 14 - bub, 4, 4, '#ffffff');
      px(ctx, ox + 46, oy + 18 - (bub % 10), 3, 3, '#fef08a');
      px(ctx, ox + 28 + Math.floor(Math.sin(timeSec * 15) * 4), oy + 37, 4, 6, '#ca8a04');
    }
  } else {
    px(ctx, ox + 4, oy + 52, 56, 10, 'rgba(20, 12, 8, 0.28)');
    px(ctx, ox + 42, oy + workBounce, 12, 16, INK);
    px(ctx, ox + 44, oy + 2 + workBounce, 8, 14, '#9a3412');
    // Fumaça quentinha saindo da chaminé da Padaria quando está assando!
    if (isWorking) {
      for (let s = 0; s < 3; s++) {
        const smokeRise = ((timeSec * 18 + s * 7) % 20);
        const smokeX = ox + 44 + Math.sin(timeSec * 4 + s) * 4;
        const smokeY = oy - 4 - smokeRise;
        const sz = 4 + Math.floor(smokeRise / 6);
        px(ctx, smokeX, smokeY, sz, sz, s % 2 === 0 ? 'rgba(248, 250, 252, 0.85)' : 'rgba(203, 213, 225, 0.75)');
      }
    }
    px(ctx, ox + 4, oy + 20 + workBounce, 56, 38 - workBounce, INK);
    px(ctx, ox + 6, oy + 22 + workBounce, 52, 34 - workBounce, '#fed7aa');
    px(ctx, ox + 2, oy + 4 + workBounce, 60, 20, INK);
    px(ctx, ox + 4, oy + 6 + workBounce, 56, 16, '#dc2626');
    px(ctx, ox + 18, oy + 32, 28, 24, INK);
    px(ctx, ox + 22, oy + 38, 20, 16, isWorking ? '#f97316' : '#6e280d');
    if (isWorking) {
      const flicker = Math.floor(timeSec * 14) % 2 === 0 ? 2 : 0;
      px(ctx, ox + 25, oy + 41 - flicker, 14, 9 + flicker, '#fef08a');
      px(ctx, ox + 28, oy + 43, 8, 5, '#ffffff');
    }
  }

  // Barra de Progresso de Produção ao vivo na frente da Usina!
  if (isWorking) {
    const barY = type === 'windmill' ? oy + 88 : oy + 56;
    px(ctx, ox + 8, barY, 48, 8, INK);
    px(ctx, ox + 9, barY + 1, 46, 6, '#291509');
    const fillW = Math.max(2, Math.min(44, Math.round((progress / 100) * 44)));
    px(ctx, ox + 10, barY + 2, fillW, 4, '#22c55e');
    px(ctx, ox + 10, barY + 2, fillW, 2, '#86efac');
  }

  if (hasReady) {
    drawThoughtBubble(ctx, ox + 32, oy + 4, '#f59e0b', '#fef08a', timeSec);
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
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 2 * TILE_PX; // 64px
  const H = (type === 'orchard' ? 3 : 2) * TILE_PX; // 96px or 64px

  if (!unlocked) {
    px(ctx, ox + 4, oy + 6, W - 8, H - 12, INK);
    px(ctx, ox + 6, oy + 8, W - 12, H - 16, type === 'orchard' ? '#4d7c0f' : '#b45309');
    px(ctx, ox + 8, oy + Math.floor(H / 2) - 10, W - 16, 20, INK);
    px(ctx, ox + 10, oy + Math.floor(H / 2) - 8, W - 20, 16, '#f6dfad');
    ctx.fillStyle = '#4e2a12';
    ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(type === 'orchard' ? 'POMAR' : 'APIÁRIO', ox + W / 2, oy + Math.floor(H / 2) - 1);
    ctx.fillText('CONSTRUIR', ox + W / 2, oy + Math.floor(H / 2) + 6);
    return;
  }

  if (type === 'orchard') {
    // Pomar Cercado de Macieiras Douradas (2x3 tiles = 64x96 px)
    px(ctx, ox + 2, oy + 4, W - 4, H - 8, INK);
    px(ctx, ox + 4, oy + 6, W - 8, H - 12, '#4d9e22');
    // Cerca baixa de madeira
    px(ctx, ox + 3, oy + 5, W - 6, 3, '#b86f30');
    px(ctx, ox + 3, oy + H - 8, W - 6, 3, '#b86f30');

    // Desenha até 2 árvores de macieira frondosas dentro do Pomar
    const treePositions = [
      { cx: ox + 20, cy: oy + 32 },
      { cx: ox + 44, cy: oy + 62 },
    ];
    treePositions.forEach((pos, idx) => {
      const sway = Math.floor(Math.sin(timeSec * 1.8 + idx) * 1);
      // Sombra e tronco
      px(ctx, pos.cx - 12, pos.cy + 14, 24, 5, 'rgba(20, 12, 8, 0.28)');
      px(ctx, pos.cx - 4, pos.cy + 2, 8, 15, INK);
      px(ctx, pos.cx - 2, pos.cy + 3, 4, 13, '#7c431b');
      // Copa da macieira
      px(ctx, pos.cx - 15 + sway, pos.cy - 18, 30, 22, INK);
      px(ctx, pos.cx - 13 + sway, pos.cy - 16, 26, 18, '#15803d');
      px(ctx, pos.cx - 11 + sway, pos.cy - 14, 22, 13, '#22c55e');
      px(ctx, pos.cx - 7 + sway, pos.cy - 12, 14, 7, '#4ade80');

      // Maçãs penduradas na copa (vermelhas e douradas quando prontas!)
      const appleOffsets = [
        { dx: -8, dy: -10 },
        { dx: 3, dy: -12 },
        { dx: -2, dy: -4 },
        { dx: 7, dy: -5 },
      ];
      const visibleApples = readyProducts > 0 ? 4 : progress >= 50 ? 2 : 0;
      for (let a = 0; a < visibleApples; a++) {
        const ao = appleOffsets[a];
        px(ctx, pos.cx + ao.dx + sway, pos.cy + ao.dy, 4, 4, INK);
        px(
          ctx,
          pos.cx + ao.dx + 1 + sway,
          pos.cy + ao.dy + 1,
          2,
          2,
          a === 3 && level >= 2 ? '#facc15' : '#ef4444'
        );
      }
    });

    // Cesto de maçãs colhidas na base do Pomar
    if (readyProducts > 0) {
      px(ctx, ox + 10, oy + 72, 16, 12, INK);
      px(ctx, ox + 12, oy + 75, 12, 7, '#9a5824');
      px(ctx, ox + 13, oy + 72, 4, 4, '#ef4444');
      px(ctx, ox + 18, oy + 72, 4, 4, '#facc15');
    }
  } else {
    // Apiário Real (2x2 tiles = 64x64 px) com colmeias de madeira e abelhas voando!
    px(ctx, ox + 2, oy + 4, W - 4, H - 8, INK);
    px(ctx, ox + 4, oy + 6, W - 8, H - 12, '#65a30d');
    // Flores silvestres ao redor das colmeias para polinização
    px(ctx, ox + 8, oy + 48, 3, 3, '#f472b6');
    px(ctx, ox + 50, oy + 14, 3, 3, '#fde047');
    px(ctx, ox + 48, oy + 48, 3, 3, '#60a5fa');

    // Colmeias de madeira (1 a 3 colmeias conforme o nível do Apiário)
    const hiveCoords = [
      { hx: ox + 10, hy: oy + 16 },
      { hx: ox + 34, hy: oy + 18 },
      { hx: ox + 22, hy: oy + 32 },
    ].slice(0, Math.max(2, level));

    hiveCoords.forEach((h) => {
      px(ctx, h.hx, h.hy, 18, 20, INK);
      px(ctx, h.hx + 2, h.hy + 2, 14, 16, '#eab308');
      px(ctx, h.hx + 2, h.hy + 6, 14, 2, '#ca8a04');
      px(ctx, h.hx + 2, h.hy + 12, 14, 2, '#ca8a04');
      // Telhadinho da colmeia
      px(ctx, h.hx - 2, h.hy - 3, 22, 5, INK);
      px(ctx, h.hx, h.hy - 2, 18, 3, '#d97706');
      // Entrada das abelhas + mel escorrendo se pronto
      px(ctx, h.hx + 6, h.hy + 14, 6, 4, INK);
      if (readyProducts > 0) {
        px(ctx, h.hx + 5, h.hy + 4, 8, 3, '#fef08a');
      }
    });

    // Abelhinhas pixeladas voando em órbita ao redor do Apiário!
    for (let b = 0; b < 3; b++) {
      const angle = timeSec * 4.2 + b * 2.1;
      const bx = ox + 32 + Math.cos(angle) * 18;
      const by = oy + 26 + Math.sin(angle * 1.4) * 12;
      px(ctx, bx, by, 4, 3, INK);
      px(ctx, bx + 1, by + 1, 2, 1, '#facc15');
      px(ctx, bx + 1, by - 1, 2, 1, '#ffffff');
    }
  }

  // Barra de progresso + nível
  const barY = oy + H - 10;
  px(ctx, ox + 8, barY, W - 16, 6, INK);
  const fillW = Math.max(2, Math.min(W - 20, Math.round((progress / 100) * (W - 20))));
  px(ctx, ox + 10, barY + 2, fillW, 2, type === 'orchard' ? '#4ade80' : '#facc15');

  if (readyProducts > 0) {
    drawThoughtBubble(
      ctx,
      ox + W / 2,
      oy + 4,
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
  const W = w * TILE_PX; // 160px
  const H = h * TILE_PX; // 128px
  const fCol = fenceColor || '#c77f3c';
  const fDark = shadeHex(fCol, 0.85);

  px(ctx, ox, oy, W, H, INK);
  px(ctx, ox + 4, oy + 4, W - 8, H - 8, unlocked ? '#6dbf2c' : '#539920');
  if (unlocked) {
    // Área de pasto/terra pisoteada pelos animais
    px(ctx, ox + 10, oy + 44, W - 20, H - 54, '#d99f42');
    px(ctx, ox + 14, oy + 48, W - 28, H - 62, '#e3ad54');
  } else {
    px(ctx, ox + 48, oy + 46, 64, 28, INK);
    px(ctx, ox + 50, oy + 48, 60, 24, '#f6dfad');
    ctx.fillStyle = '#4e2a12';
    ctx.font = 'bold 8px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('CONSTRUIR', ox + W / 2, oy + 63);
    return;
  }

  // Cercas 32-bit personalizáveis com postes nos cantos
  px(ctx, ox + 2, oy + 2, W - 4, 5, fCol);
  px(ctx, ox + 2, oy + H - 7, W - 4, 5, fCol);
  px(ctx, ox + 2, oy + 2, 5, H - 4, fDark);
  px(ctx, ox + W - 7, oy + 2, 5, H - 4, fDark);

  // Abrigo/Estábulo proporcional ao porte de cada espécie!
  const roofColor =
    type === 'chicken'
      ? '#d97706'
      : type === 'cow'
      ? '#c82323'
      : type === 'sheep'
      ? '#0284c7'
      : '#e11d48';
  const roofHighlight =
    type === 'chicken'
      ? '#f59e0b'
      : type === 'cow'
      ? '#ef4444'
      : type === 'sheep'
      ? '#38bdf8'
      : '#fb7185';

  const shedW = type === 'cow' ? 76 : type === 'chicken' ? 54 : 64;
  const shedH = type === 'cow' ? 46 : type === 'chicken' ? 38 : 42;
  const doorW = type === 'cow' ? 24 : type === 'chicken' ? 14 : 20;
  const doorH = type === 'cow' ? 24 : type === 'chicken' ? 16 : 20;
  const shedWall = type === 'cow' ? '#d9483b' : wallColor || '#e8c688';

  px(ctx, ox + 8, oy + 4, shedW, shedH, INK);
  px(ctx, ox + 10, oy + 18, shedW - 4, shedH - 16, shedWall);
  if (type === 'cow') {
    for (let sx = 16; sx < 8 + shedW - 6; sx += 8) {
      px(ctx, ox + sx, oy + 18, 2, shedH - 16, '#a32820');
    }
    px(ctx, ox + 10, oy + 18, shedW - 4, 2, '#f8fafc');
  }
  px(ctx, ox + 6, oy + 2, shedW + 4, 18, INK);
  px(ctx, ox + 8, oy + 4, shedW, 14, roofColor);
  px(ctx, ox + 8, oy + 4, shedW, 5, roofHighlight);
  const doorX = ox + 8 + Math.floor((shedW - doorW) / 2);
  const doorY = oy + 4 + shedH - doorH - 2;
  px(ctx, doorX, doorY, doorW, doorH, INK);
  px(ctx, doorX + 2, doorY + 2, doorW - 4, doorH - 2, '#2b1408');

  // Cocho de ração à direita do abrigo
  const troughX = ox + shedW + 18;
  const troughW = Math.min(50, W - shedW - 28);
  px(ctx, troughX, oy + 18, troughW, 18, INK);
  px(ctx, troughX + 3, oy + 21, troughW - 6, 12, feedCount > 0 ? '#facc15' : '#4a240c');
  if (feedCount > 0) {
    px(ctx, troughX + 5, oy + 22, troughW - 10, 4, '#fef08a');
  }

  // Barra de produção animal ativa quando alimentados
  if (count > 0 && feedCount > 0) {
    px(ctx, troughX, oy + 38, troughW, 6, INK);
    const pFill = Math.max(2, Math.min(troughW - 4, Math.round((progress / 100) * (troughW - 4))));
    px(ctx, troughX + 2, oy + 40, pFill, 2, '#4ade80');
  }

  // Animais passeando com bounds seguros para suas dimensões reais (ordenados por Y!)
  const dim = ANIMAL_SPRITE_DIMENSIONS[type];
  const minX = ox + 10;
  const maxX = Math.max(minX + 4, ox + W - dim.w - 10);
  const minY = oy + 46;
  const maxY = Math.max(minY + 4, oy + H - dim.h - 8);
  const spanX = maxX - minX;
  const spanY = maxY - minY;

  const instances: { x: number; y: number; facingRight: boolean }[] = [];
  for (let i = 0; i < count; i++) {
    const phase = timeSec * (type === 'cow' ? 0.55 : 0.85) + i * 2.2;
    const baseRatioX = count === 1 ? 0.5 : (i % 3) / Math.min(2, count - 1);
    const baseRatioY = count <= 2 ? 0.5 : Math.floor(i / 2) / Math.max(1, Math.ceil(count / 2) - 1);
    const rawX = minX + baseRatioX * spanX + Math.sin(phase) * Math.min(18, spanX * 0.28);
    const rawY = minY + baseRatioY * spanY + Math.cos(phase * 1.15) * Math.min(7, spanY * 0.25);
    instances.push({
      x: Math.max(minX, Math.min(maxX, rawX)),
      y: Math.max(minY, Math.min(maxY, rawY)),
      facingRight: Math.cos(phase) >= 0,
    });
  }
  instances.sort((a, b) => a.y - b.y);
  instances.forEach((inst, idx) => {
    draw32BitAnimal(ctx, inst.x, inst.y, type, inst.facingRight);
    // Animação de mastigação / coração quando estão produzindo com ração!
    if (feedCount > 0 && Math.floor(timeSec * 3 + idx) % 3 === 0) {
      const hy = inst.y - 6 - Math.floor((timeSec * 8) % 5);
      px(ctx, inst.x + dim.w / 2 - 2, hy, 5, 4, '#fb7185');
    }
  });

  if (readyProducts > 0) {
    const prodColor =
      type === 'chicken'
        ? '#fef08a'
        : type === 'cow'
        ? '#bae6fd'
        : type === 'sheep'
        ? '#f8fafc'
        : '#57534e';
    drawThoughtBubble(ctx, ox + 8 + Math.floor(shedW / 2), oy + 8, prodColor, '#ffffff', timeSec);
  } else if (count > 0 && feedCount === 0) {
    drawThoughtBubble(ctx, troughX + Math.floor(troughW / 2), oy + 16, '#ef4444', '#fca5a5', timeSec);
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
  const W = 3 * TILE_PX; // 96px
  const H = 3 * TILE_PX; // 96px

  // Sombra da carroça na estrada
  px(ctx, ox + 4, oy + H - 18, W - 8, 12, 'rgba(0,0,0,0.28)');

  // 1. Corpo de Madeira da Carroça
  px(ctx, ox + 8, oy + 42, W - 16, 32, INK);
  px(ctx, ox + 10, oy + 44, W - 20, 28, '#7c3f16');
  px(ctx, ox + 10, oy + 44, W - 20, 6, '#9a5220');
  // Frisos dourados na madeira
  px(ctx, ox + 12, oy + 54, W - 24, 2, '#facc15');
  px(ctx, ox + 12, oy + 66, W - 24, 2, '#b45309');

  // Hastes de madeira segurando o toldo
  px(ctx, ox + 12, oy + 22, 4, 24, INK);
  px(ctx, ox + 13, oy + 23, 2, 22, '#9a5220');
  px(ctx, ox + W - 16, oy + 22, 4, 24, INK);
  px(ctx, ox + W - 15, oy + 23, 2, 22, '#9a5220');

  // 2. NPC Mercador Viajante no Balcão + Produtos Raros
  const bob = Math.floor(Math.sin(timeSec * 3.5) * 1.5);
  const mx = ox + 42;
  const my = oy + 28 + bob;
  // Túnica roxa e chapéu místico
  px(ctx, mx - 5, my + 6, 12, 12, INK);
  px(ctx, mx - 4, my + 7, 10, 10, '#6b21a8');
  px(ctx, mx - 3, my, 8, 7, '#f7c6a0'); // rosto
  px(ctx, mx - 7, my - 3, 16, 4, INK);
  px(ctx, mx - 6, my - 2, 14, 2, '#7e22ce');
  px(ctx, mx - 3, my - 7, 8, 5, '#7e22ce');
  px(ctx, mx - 2, my - 3, 6, 1, '#facc15'); // fita dourada

  // Frascos de Adubo Alquímico e Sementes Raras sobre o balcão
  px(ctx, ox + 18, oy + 38, 8, 7, INK);
  px(ctx, ox + 19, oy + 39, 6, 5, '#a855f7'); // poção alquímica roxa
  px(ctx, ox + 21, oy + 37, 2, 2, '#fde047');

  px(ctx, ox + 28, oy + 39, 7, 6, INK);
  px(ctx, ox + 29, oy + 40, 5, 4, '#22c55e'); // bolsa de semente rara

  px(ctx, ox + 62, oy + 37, 12, 8, INK);
  px(ctx, ox + 63, oy + 38, 10, 6, '#d97706'); // baú dourado
  px(ctx, ox + 66, oy + 40, 4, 2, '#fef08a');

  // Lanterna pendurada brilhando
  const lanternSwing = Math.round(Math.sin(timeSec * 4) * 1.5);
  px(ctx, ox + W - 11 + lanternSwing, oy + 26, 6, 8, INK);
  px(ctx, ox + W - 10 + lanternSwing, oy + 27, 4, 6, '#fde047');

  // 3. Toldo Listrado Roxo & Dourado (8 listras)
  px(ctx, ox + 6, oy + 10, W - 12, 16, INK);
  const stripeCount = 8;
  const stripeW = Math.floor((W - 16) / stripeCount);
  for (let i = 0; i < stripeCount; i++) {
    const sx = ox + 8 + i * stripeW;
    const isPurple = i % 2 === 0;
    px(ctx, sx, oy + 12, stripeW, 12, isPurple ? '#7e22ce' : '#facc15');
    px(ctx, sx, oy + 12, stripeW, 3, isPurple ? '#a855f7' : '#fef08a');
    // Franja arredondada na base do toldo
    px(ctx, sx + 1, oy + 24, stripeW - 2, 3, isPurple ? '#581c87' : '#ca8a04');
  }

  // 4. Duas Rodas de Madeira Raiadas
  const wheelCenters = [ox + 24, ox + W - 24];
  wheelCenters.forEach((wx) => {
    const wy = oy + 72;
    px(ctx, wx - 10, wy - 10, 20, 20, INK);
    px(ctx, wx - 8, wy - 8, 16, 16, '#5c2d10');
    px(ctx, wx - 6, wy - 6, 12, 12, '#b4692e');
    // Raios da roda e cubo central dourado
    px(ctx, wx - 1, wy - 7, 2, 14, '#431f09');
    px(ctx, wx - 7, wy - 1, 14, 2, '#431f09');
    px(ctx, wx - 3, wy - 3, 6, 6, INK);
    px(ctx, wx - 2, wy - 2, 4, 4, '#facc15');
  });

  // 5. Balão Flutuante com Ícone e Contador Regressivo (ex: "★ MERCADOR · 58s")
  const floatY = oy - 6 + Math.sin(timeSec * 4.5) * 2;
  const badgeW = 92;
  const badgeX = ox + Math.floor((W - badgeW) / 2);
  const isUrgent = remainingSec <= 15;

  px(ctx, badgeX, floatY, badgeW, 16, INK);
  px(
    ctx,
    badgeX + 1,
    floatY + 1,
    badgeW - 2,
    14,
    isUrgent ? '#ef4444' : '#facc15'
  );
  px(
    ctx,
    badgeX + 2,
    floatY + 2,
    badgeW - 4,
    12,
    isUrgent ? '#7f1d1d' : '#4c1d95'
  );

  // Setinha do balão apontando para a carroça
  px(ctx, ox + W / 2 - 3, floatY + 16, 6, 3, INK);
  px(ctx, ox + W / 2 - 2, floatY + 15, 4, 3, isUrgent ? '#ef4444' : '#facc15');

  ctx.fillStyle = hasOffersAvailable ? '#fef08a' : '#e2e8f0';
  ctx.font = 'bold 7.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `★ MERCADOR ${Math.ceil(remainingSec)}s`,
    ox + W / 2,
    floatY + 11
  );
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
 * Desenha a Entrada da Mina / Pedreira 32-Bit (3x3 tiles = 96x96px) no canto rochoso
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
  const W = 3 * TILE_PX;
  const H = 3 * TILE_PX;

  // Sombra da encosta rochosa
  px(ctx, ox + 4, oy + H - 14, W - 8, 12, 'rgba(15, 23, 42, 0.35)');

  // Maciço rochoso em camadas 32-bit
  px(ctx, ox + 4, oy + 12, W - 8, H - 22, INK);
  px(ctx, ox + 6, oy + 14, W - 12, H - 26, '#475569');
  px(ctx, ox + 10, oy + 6, W - 20, 22, INK);
  px(ctx, ox + 12, oy + 8, W - 24, 18, '#64748b');
  px(ctx, ox + 14, oy + 10, W - 28, 8, '#94a3b8');

  // Veios brilhantes de Cobre, Ferro e Ouro incrustados na rocha!
  const glint = Math.floor(timeSec * 4) % 2 === 0;
  px(ctx, ox + 12, oy + 26, 6, 5, '#c2410c');
  px(ctx, ox + 14, oy + 27, 2, 2, glint ? '#fdba74' : '#fb923c');
  px(ctx, ox + W - 20, oy + 22, 7, 5, '#ca8a04');
  px(ctx, ox + W - 18, oy + 23, 3, 2, glint ? '#fef9c3' : '#facc15');
  px(ctx, ox + 16, oy + 14, 5, 4, '#cbd5e1');

  // Portal de Madeira da Mina + Túnel Escuro
  px(ctx, ox + 22, oy + 32, 52, 50, INK);
  px(ctx, ox + 24, oy + 34, 48, 8, '#7c451c');
  px(ctx, ox + 24, oy + 34, 48, 3, '#b86f30');
  // Pilares laterais
  px(ctx, ox + 24, oy + 42, 8, 40, '#7c451c');
  px(ctx, ox + 26, oy + 42, 3, 40, '#a86530');
  px(ctx, ox + 64, oy + 42, 8, 40, '#7c451c');
  px(ctx, ox + 66, oy + 42, 3, 40, '#a86530');
  // Interior escuro da galeria
  px(ctx, ox + 32, oy + 42, 32, 40, '#0f172a');
  px(ctx, ox + 36, oy + 46, 24, 34, '#020617');

  // Trilhos de vagoneta saindo do túnel
  px(ctx, ox + 38, oy + 66, 3, 24, '#94a3b8');
  px(ctx, ox + 55, oy + 66, 3, 24, '#94a3b8');
  for (let ry = 70; ry <= 86; ry += 5) {
    px(ctx, ox + 35, oy + ry, 26, 2, '#5c2d10');
  }

  // Lanterna piscando na viga da mina
  const glow = Math.sin(timeSec * 6) > -0.3;
  px(ctx, ox + 66, oy + 46, 6, 8, INK);
  px(ctx, ox + 67, oy + 47, 4, 6, glow ? '#fde047' : '#f59e0b');
  if (glow) {
    px(ctx, ox + 64, oy + 44, 12, 12, 'rgba(250, 204, 21, 0.22)');
  }

  // Placa da Mina
  px(ctx, ox + 24, oy + 18, 48, 12, INK);
  px(ctx, ox + 25, oy + 19, 46, 10, '#fef3c7');
  ctx.fillStyle = '#4e2a12';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`MINA Nv.${pickaxeLevel}`, ox + W / 2, oy + 26.5);
}

/**
 * Desenha o Píer de Pesca no Rio (3x2 tiles = 96x64px) avançando sobre a água
 */
export function drawFishingPier(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 3 * TILE_PX;
  const H = 2 * TILE_PX;

  // Ondinhas de água ao redor das estacas
  const wave = Math.round(Math.sin(timeSec * 3.5) * 2);
  px(ctx, ox + 10 + wave, oy + H - 6, 26, 2, '#bae6fd');
  px(ctx, ox + 56 - wave, oy + H - 4, 28, 2, '#e0f2fe');

  // Estacas submersas
  [12, 44, 76].forEach((pxOff) => {
    px(ctx, ox + pxOff, oy + 36, 8, 24, INK);
    px(ctx, ox + pxOff + 1, oy + 37, 6, 22, '#5c2d10');
  });

  // Tablado de madeira do Píer
  px(ctx, ox + 6, oy + 12, W - 12, 34, INK);
  for (let py = 14; py < 44; py += 6) {
    px(ctx, ox + 8, oy + py, W - 16, 5, py % 12 === 2 ? '#c47b39' : '#a86327');
    px(ctx, ox + 8, oy + py, W - 16, 2, '#deb06d');
  }

  // Pilares de amarração com corda
  [8, W - 16].forEach((pxOff) => {
    px(ctx, ox + pxOff, oy + 4, 8, 16, INK);
    px(ctx, ox + pxOff + 1, oy + 5, 6, 14, '#7c451c');
    px(ctx, ox + pxOff + 1, oy + 5, 6, 3, '#deb06d');
  });

  // Balde de iscas e Vara de Pesca apoiada com linha e boia flutuando na água!
  px(ctx, ox + 18, oy + 20, 10, 10, INK);
  px(ctx, ox + 19, oy + 21, 8, 8, '#64748b');
  px(ctx, ox + 20, oy + 22, 6, 3, '#38bdf8');

  // Vara inclinada para a água
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox + 64, oy + 26);
  ctx.lineTo(ox + 82, oy + 6);
  ctx.stroke();

  // Linha de pesca e boia vermelha/branca subindo e descendo
  const bobY = oy + 50 + Math.sin(timeSec * 4.5) * 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(ox + 82, oy + 6);
  ctx.lineTo(ox + 82, bobY);
  ctx.stroke();

  px(ctx, ox + 79, Math.round(bobY) - 3, 6, 6, INK);
  px(ctx, ox + 80, Math.round(bobY) - 2, 4, 2, '#ef4444');
  px(ctx, ox + 80, Math.round(bobY), 4, 2, '#ffffff');

  // Sombra de peixinho nadando perto do píer
  const fishX = ox + 36 + Math.round(Math.sin(timeSec * 1.8) * 14);
  px(ctx, fishX, oy + 52, 8, 3, 'rgba(15, 23, 42, 0.42)');
  px(ctx, fishX - 2, oy + 51, 3, 5, 'rgba(15, 23, 42, 0.35)');

  // Plaquinha "PESCA"
  px(ctx, ox + 28, oy + 2, 40, 11, INK);
  px(ctx, ox + 29, oy + 3, 38, 9, '#0284c7');
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 7px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PÍER PESCA', ox + 48, oy + 10);
}

/**
 * Desenha a Oficina / Bancada de Automação 32-Bit (2x2 tiles = 64x64px)
 */
export function drawWorkbenchBuilding(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  timeSec: number
) {
  const ox = tx * TILE_PX;
  const oy = ty * TILE_PX;
  const W = 2 * TILE_PX;
  const H = 2 * TILE_PX;

  px(ctx, ox + 4, oy + H - 10, W - 8, 8, 'rgba(20, 12, 8, 0.3)');

  // Telhadinho de cobertura da oficina
  px(ctx, ox + 4, oy + 6, W - 8, 16, INK);
  px(ctx, ox + 6, oy + 8, W - 12, 12, '#9a3412');
  px(ctx, ox + 6, oy + 8, W - 12, 4, '#ea580c');

  // Pilares de madeira
  px(ctx, ox + 8, oy + 22, 6, 34, INK);
  px(ctx, ox + 9, oy + 23, 4, 32, '#8a5026');
  px(ctx, ox + W - 14, oy + 22, 6, 34, INK);
  px(ctx, ox + W - 13, oy + 23, 4, 32, '#8a5026');

  // Bancada central com bigorna e lingotes de cobre/ouro
  px(ctx, ox + 12, oy + 32, W - 24, 18, INK);
  px(ctx, ox + 14, oy + 34, W - 28, 14, '#b86f30');
  px(ctx, ox + 14, oy + 34, W - 28, 5, '#deb06d');

  // Bigorna de ferro sobre a bancada
  px(ctx, ox + 18, oy + 28, 12, 7, INK);
  px(ctx, ox + 19, oy + 29, 10, 5, '#475569');
  px(ctx, ox + 20, oy + 29, 8, 2, '#cbd5e1');

  // Engrenagem / Aspersor brilhando na bancada
  const sparkle = Math.floor(timeSec * 5) % 2 === 0;
  px(ctx, ox + 36, oy + 28, 10, 8, INK);
  px(ctx, ox + 37, oy + 29, 8, 6, '#ca8a04');
  px(ctx, ox + 39, oy + 30, 4, 3, sparkle ? '#fef9c3' : '#facc15');

  // Placa "OFICINA"
  px(ctx, ox + 10, oy + 10, W - 20, 10, INK);
  px(ctx, ox + 11, oy + 11, W - 22, 8, '#fef3c7');
  ctx.fillStyle = '#4e2a12';
  ctx.font = 'bold 6.5px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('OFICINA', ox + W / 2, oy + 17.5);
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
  const ox = tx * TILE_PX + 8;
  const oy = ty * TILE_PX + 8;
  px(ctx, ox, oy, 16, 14, INK);
  px(ctx, ox + 1, oy + 1, 14, 12, '#475569');
  px(ctx, ox + 2, oy + 2, 12, 4, '#94a3b8');
  px(ctx, ox + 3, oy + 7, 10, 4, '#facc15');
  px(ctx, ox + 1, oy + 12, 14, 2, '#9a5824');
}


