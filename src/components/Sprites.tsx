import React from 'react';
import { AnimalType, CropId, MachineType, ProductId } from '../types';
import {
  CHICKEN_32,
  CHICKEN_32_PALETTE,
  COW_32,
  COW_32_PALETTE,
  FARMER_32_IDLE,
  getFarmer32Palette,
  PIG_32,
  PIG_32_PALETTE,
  SHEEP_32,
  SHEEP_32_PALETTE,
  TRACTOR_32,
  TRACTOR_32_PALETTE,
} from '../game/pixelSprites';

const K = '#1a0f0c';

// Renderizador de matriz pixel-art 32-bit em SVG com bordas quadradas nítidas (crispEdges)
const PixelMatrixSvg: React.FC<{
  rows: string[];
  palette: Record<string, string>;
  className?: string;
}> = ({ rows, palette, className = 'w-10 h-10' }) => {
  const h = rows.length;
  const w = rows[0]?.length || 1;
  const rects: React.ReactNode[] = [];

  for (let r = 0; r < h; r++) {
    const line = rows[r];
    for (let c = 0; c < w; c++) {
      const ch = line[c];
      if (ch === '.' || ch === ' ') continue;
      const fill = palette[ch];
      if (!fill) continue;
      rects.push(<rect key={`${r}_${c}`} x={c} y={r} width={1} height={1} fill={fill} />);
    }
  }

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className={className}
      shapeRendering="crispEdges"
      style={{ imageRendering: 'pixelated' }}
    >
      {rects}
    </svg>
  );
};

// Retrato vivo do Fazendeiro 32-Bit (24x30 pixels, fiel à imagem de referência!) para o Criador de Mundos
export const FarmerPreviewSprite: React.FC<{
  shirtColor: string;
  overallColor: string;
  hatColor?: string;
  skinColor?: string;
  className?: string;
}> = ({
  shirtColor,
  overallColor,
  hatColor = '#d49a42',
  skinColor = '#f7c6a0',
  className = 'w-24 h-24',
}) => {
  return (
    <PixelMatrixSvg
      rows={FARMER_32_IDLE}
      palette={getFarmer32Palette(shirtColor, overallColor, hatColor, skinColor)}
      className={className}
    />
  );
};

const CROP_SPRITES: Record<CropId, { rows: string[]; palette: Record<string, string> }> = {
  carrot: {
    rows: [
      '..KKKK.KKKK..',
      '.KGGKKKGGGK..',
      '.KGLGKGLLGK..',
      '..KGGKGGGK...',
      '...KKGGKK....',
      '...KOOOOOK...',
      '..KOlWlOOOK..',
      '..KOllOOOOK..',
      '..KOODDOOOK..',
      '...KOOOOOK...',
      '...KOODDOK...',
      '....KOOOK....',
      '.....KKK.....',
    ],
    palette: { K, G: '#358c1b', L: '#78e038', O: '#f2781d', l: '#ffa84c', W: '#ffe0a8', D: '#bd4c0c' },
  },
  lettuce: {
    rows: [
      '....KKKKKK....',
      '..KKGLLGGKK...',
      '.KGLGGGGLLGK..',
      'KGGLLLLGGGGGK.',
      'KGLGLLLGGLGGK.',
      'KGDDGGGLLGGDK.',
      '.KGDDDGGDDDK..',
      '..KKDDDDDKK...',
      '....KKKKK.....',
    ],
    palette: { K, L: '#98eb46', G: '#52b823', D: '#2c7812' },
  },
  wheat: {
    rows: [
      '.KK...KK...KK.',
      'KYYK.KLYK.KYYK',
      'KLYK.KYYK.KLYK',
      'KYYK.KLYK.KYYK',
      'KDYK.KDYK.KDYK',
      '.KDK..KDK..KDK',
      '.KDK..KDK..KDK',
      '..KDK.KDK.KDK.',
      '...KDKDKDKDK..',
      '....KKKKKKK...',
    ],
    palette: { K, L: '#fff282', Y: '#f2be22', D: '#b57b12' },
  },
  corn: {
    rows: [
      '.....KKKK.....',
      '....KGLLGK....',
      '.KK.KGGGGK.KK.',
      'KGGKKYYYYKKGGK',
      'KGLGKYLLYKGLGK',
      '.KGGKYYYYKGGK.',
      '..KKKYYDYKKK..',
      '.KGGKGGGGKGGK.',
      '..KK.KGGK.KK..',
      '.....KKKK.....',
    ],
    palette: { K, L: '#85e038', G: '#3ea31a', Y: '#f5c527', D: '#b45309' },
  },
  tomato: {
    rows: [
      '....KKKK....',
      '..KKGLLGKK..',
      '.KRRRRRRRRK.',
      'KRLLRRRRRRRK',
      'KRLRRRRRRRRK',
      'KRRRRRRRRDRK',
      'KRRRRRRRDRRK',
      '.KRRRRRDDRK.',
      '..KDDDDDDK..',
      '...KKKKKK...',
    ],
    palette: { K, L: '#fca5a5', G: '#3ea31a', R: '#e32b2b', D: '#9c1616' },
  },
  strawberry: {
    rows: [
      '...KKKKKK...',
      '..KGGLLGGK..',
      '.KRRRRRRRRK.',
      'KRRYRRRRRYRK',
      'KRRRRRYRRRRK',
      'KRYRRRRRRDRK',
      '.KRRRRYRDRK.',
      '..KRRDDRRK..',
      '...KDDDDK...',
      '....KKKK....',
    ],
    palette: { K, L: '#6cd132', G: '#2a8516', R: '#e8254f', D: '#9e1132', Y: '#fef08a' },
  },
  pumpkin: {
    rows: [
      '.....KKK.....',
      '....KGGK.....',
      '..KKKKKKKKK..',
      '.KOOKLLKOOOK.',
      'KODKOOOOODOK.',
      'KOOKOLOOOKOK.',
      'KOOKOOOOOKOK.',
      'KODKOOOOODOK.',
      '.KDKDDDDKDK..',
      '..KKKKKKKKK..',
    ],
    palette: { K, G: '#367d16', L: '#ffb057', O: '#eb6c17', D: '#a83c0c' },
  },
  sunflower: {
    rows: [
      '....KKKKKK....',
      '..KKYYYYYYKK..',
      '.KYYKKBBKKYYK.',
      'KYYKBBBBBBKYYK',
      'KYYKBBDDBBKYYK',
      '.KYYKKBBKKYYK.',
      '..KKYYYYYYKK..',
      '....KKGGKK....',
      '..KKG.KG.GKK..',
      '......KK......',
    ],
    palette: { K, Y: '#facc15', B: '#7a4114', D: '#4a2408', G: '#3ea31a' },
  },
};

export const CropSprite: React.FC<{
  cropId: CropId;
  progress: number;
  className?: string;
}> = ({ cropId, className = 'w-10 h-10' }) => {
  const spec = CROP_SPRITES[cropId];
  return <PixelMatrixSvg rows={spec.rows} palette={spec.palette} className={className} />;
};

const PRODUCT_SPRITES: Record<
  Exclude<ProductId, CropId>,
  { rows: string[]; palette: Record<string, string> }
> = {
  apple: {
    rows: [
      '.....KKG....',
      '....K.KGG...',
      '..KKKK.KKKK.',
      '.KRRRRRRRRRK',
      'KRLLRRRRRRRRK',
      'KRLRRRRRRRRRK',
      'KRRRRRRRRDDRK',
      '.KRRRRRRDDRK.',
      '..KRRDDDDRK..',
      '...KKKKKKK...',
    ],
    palette: { K, G: '#3ea31a', R: '#dc2626', L: '#fca5a5', D: '#991b1b' },
  },
  egg: {
    rows: [
      '....KKKK....',
      '...KWWWWK...',
      '..KWWLWWWK..',
      '.KWWLWWWWWK.',
      '.KWWWWWWWWK.',
      '.KWWWWWWDDK.',
      '..KWWDDDDK..',
      '...KKKKKK...',
    ],
    palette: { K, W: '#fef3c7', L: '#ffffff', D: '#d97706' },
  },
  milk: {
    rows: [
      '...KKKKKK...',
      '...KBBBBK...',
      '..KWWWWWWK..',
      '.KWWWWWWWWK.',
      '.KBBBBBBBBK.',
      '.KBBWWWWBBK.',
      '.KWWWWWWWWK.',
      '.KWWWWWWDDK.',
      '..KKKKKKKK..',
    ],
    palette: { K, W: '#ffffff', B: '#38bdf8', D: '#cbd5e1' },
  },
  wool: {
    rows: [
      '...KKKKKK...',
      '..KWWWWWWK..',
      '.KWWWWWWWWK.',
      'KWWKRRRRKWWK',
      'KWWKRRRRKWWK',
      '.KWWDDDDWWK.',
      '..KKKKKKKK..',
    ],
    palette: { K, W: '#f8fafc', D: '#cbd5e1', R: '#ef4444' },
  },
  truffle: {
    rows: [
      '...KKKKKK...',
      '..KBBBBBBK..',
      '.KBBLLBBBBK.',
      'KBBBBBBBBBBK',
      'KBBBBDDDBBBK',
      '.KBBDDDDDBK.',
      '..KKKKKKKK..',
    ],
    palette: { K, B: '#57534e', L: '#a8a29e', D: '#292524' },
  },
  honey: {
    rows: [
      '...KKKKKK...',
      '..KDDDDDDK..',
      '..KKKKKKKK..',
      '.KYYYYYYYYK.',
      '.KYYLLYYYYK.',
      '.KYYYYOYYYK.',
      '.KYYOOOOYYK.',
      '..KKKKKKKK..',
    ],
    palette: { K, D: '#92400e', Y: '#facc15', L: '#fef08a', O: '#d97706' },
  },
  flour: {
    rows: [
      '...KKKKKK...',
      '....KYYK....',
      '..KKKKKKKK..',
      '.KWWWWWWWWK.',
      '.KWWYYYYWWK.',
      '.KWWYWWYWWK.',
      '.KWWWWWWDDK.',
      '..KKKKKKKK..',
    ],
    palette: { K, W: '#fef3c7', Y: '#d97706', D: '#cbd5e1' },
  },
  animal_feed: {
    rows: [
      '..KKKKKKKK..',
      '.KOOOOOOOOK.',
      '.KOYYYYYYOK.',
      '.KOYOYYOYOK.',
      '.KOYYYYYYOK.',
      '.KOOOOODDOK.',
      '..KKKKKKKK..',
    ],
    palette: { K, O: '#c26d1f', Y: '#fde047', D: '#78350f' },
  },
  cheese: {
    rows: [
      '......KKKK..',
      '....KKYYYYK.',
      '..KKYYDYYYYK',
      'KKYYYYYYYYYK',
      'KYYYYDYYYYDK',
      'KYYYYYYYDDDK',
      'KKKKKKKKKKKK',
    ],
    palette: { K, Y: '#facc15', D: '#ca8a04' },
  },
  butter: {
    rows: [
      '............',
      '..KKKKKKKK..',
      '.KYYYYYYYYK.',
      '.KYYLLYYYYK.',
      'KKYYYYYYYYKK',
      'KWWWWWWWWWWK',
      '.KKKKKKKKKK.',
    ],
    palette: { K, Y: '#fde047', L: '#fef9c3', W: '#e2e8f0' },
  },
  bread: {
    rows: [
      '...KKKKKK...',
      '..KOOOOOOK..',
      '.KOOLLOOLLK.',
      'KOOOOOOOOOOK',
      'KOOOOOOOODDK',
      '.KDDDDDDDDK.',
      '..KKKKKKKK..',
    ],
    palette: { K, O: '#d97706', L: '#fef3c7', D: '#92400e' },
  },
  honey_bread: {
    rows: [
      '...KKKKKK...',
      '..KYYYYYYK..',
      '.KYYLLYYLLK.',
      'KOOOOOOOOOOK',
      'KOYYYYYYYDDK',
      '.KDDDDDDDDK.',
      '..KKKKKKKK..',
    ],
    palette: { K, Y: '#facc15', L: '#fef9c3', O: '#b45309', D: '#78350f' },
  },
  strawberry_pie: {
    rows: [
      '....KKKK....',
      '..KKRRRRKK..',
      '.KPPKRRKPPK.',
      'KPPPPPPPPPPK',
      'KOOOOOOOOOOK',
      '.KOOODDDDOK.',
      '..KKKKKKKK..',
    ],
    palette: { K, R: '#e11d48', P: '#fda4af', O: '#d97706', D: '#92400e' },
  },
  river_carp: {
    rows: [
      '....KKKKK...',
      '..KKOOLLOK..',
      'KKOOOOOOKOK.',
      'KOOOKOOOOOOK',
      'KKOOOOOODDK.',
      '..KKDDDDKK..',
      '....KKKK....',
    ],
    palette: { K, O: '#ea580c', L: '#fdba74', D: '#9a3412' },
  },
  golden_trout: {
    rows: [
      '....KKKKK...',
      '..KKYYLLYK..',
      'KKYYYYYYKYK.',
      'KYYYKYYYYYYK',
      'KKYYYYYYDDK.',
      '..KKDDDDKK..',
      '....KKKK....',
    ],
    palette: { K, Y: '#eab308', L: '#fef08a', D: '#a16207' },
  },
  rain_catfish: {
    rows: [
      '....KKKKK...',
      '..KKBBLLBK..',
      'KKBBBBBBKBK.',
      'KBBBKBBBBBBK',
      'KKBBBBBBDDK.',
      '..KKDDDDKK..',
      '....KKKK....',
    ],
    palette: { K, B: '#2563eb', L: '#93c5fd', D: '#1e3a8a' },
  },
  sun_perch: {
    rows: [
      '....KKKKK...',
      '..KKYYOYYK..',
      'KKYOOYOYKYK.',
      'KOOOKYYYYYYK',
      'KKOYYOYYDDK.',
      '..KKDDDDKK..',
      '....KKKK....',
    ],
    palette: { K, Y: '#facc15', O: '#ea580c', D: '#9a3412' },
  },
  crystal_salmon: {
    rows: [
      '....KKKKK...',
      '..KKPPLLPK..',
      'KKPPPPPPKPK.',
      'KPPPKPPPPPPK',
      'KKPPPPPPDDK.',
      '..KKDDDDKK..',
      '....KKKK....',
    ],
    palette: { K, P: '#ec4899', L: '#fbcfe8', D: '#9d174d' },
  },
  frost_sturgeon: {
    rows: [
      '...KKKKKK...',
      '.KKCCLLCCK..',
      'KKCCCCCCKCK.',
      'KCCCKCCCCWWK',
      'KKCCCCCCDDK.',
      '.KKDDDDDKK..',
      '...KKKKKK...',
    ],
    palette: { K, C: '#06b6d4', L: '#a5f3fc', W: '#e0f2fe', D: '#155e75' },
  },
};

export const ProductIcon: React.FC<{
  productId: ProductId;
  className?: string;
}> = ({ productId, className = 'w-8 h-8' }) => {
  if (productId in CROP_SPRITES) {
    return <CropSprite cropId={productId as CropId} progress={100} className={className} />;
  }
  const spec = PRODUCT_SPRITES[productId as Exclude<ProductId, CropId>];
  return <PixelMatrixSvg rows={spec.rows} palette={spec.palette} className={className} />;
};

export const AnimalSprite: React.FC<{
  type: AnimalType;
  className?: string;
}> = ({ type, className = 'w-12 h-12' }) => {
  if (type === 'chicken') {
    return (
      <PixelMatrixSvg rows={CHICKEN_32} palette={CHICKEN_32_PALETTE} className={className} />
    );
  }
  if (type === 'cow') {
    return <PixelMatrixSvg rows={COW_32} palette={COW_32_PALETTE} className={className} />;
  }
  if (type === 'sheep') {
    return <PixelMatrixSvg rows={SHEEP_32} palette={SHEEP_32_PALETTE} className={className} />;
  }
  return <PixelMatrixSvg rows={PIG_32} palette={PIG_32_PALETTE} className={className} />;
};

export const MachineSprite: React.FC<{
  type: MachineType;
  isWorking: boolean;
  className?: string;
}> = ({ type, className = 'w-12 h-12' }) => {
  if (type === 'windmill') {
    return (
      <PixelMatrixSvg
        rows={[
          '....KKKK....',
          '...KRRRRK...',
          '..KKKKKKKK..',
          '.KWKWWWWKWK.',
          '..KWWWWWWK..',
          '..KWWKKWWK..',
          '..KWWDDWWK..',
          '..KKKKKKKK..',
        ]}
        palette={{ K, R: '#dc2626', W: '#fef3c7', D: '#78350f' }}
        className={className}
      />
    );
  }
  if (type === 'dairy') {
    return (
      <PixelMatrixSvg
        rows={[
          '..KKKKKKKK..',
          '.KBBBBBBBBK.',
          'KKKKKKKKKKKK',
          '.KWWWWWWWWK.',
          '.KWWYYYYWWK.',
          '.KWWYYYYWWK.',
          '.KWWWWWWWWK.',
          '.KKKKKKKKKK.',
        ]}
        palette={{ K, B: '#0284c7', W: '#fef3c7', Y: '#facc15' }}
        className={className}
      />
    );
  }
  return (
    <PixelMatrixSvg
      rows={[
        '.......KK...',
        '..KKKKKKKK..',
        '.KRRRRRRRRK.',
        'KKKKKKKKKKKK',
        '.KPPPPPPPPK.',
        '.KPPKKKKPPK.',
        '.KPPKFFKPPK.',
        '.KKKKKKKKKK.',
      ]}
      palette={{ K, R: '#dc2626', P: '#fed7aa', F: '#f97316' }}
      className={className}
    />
  );
};

export const TractorSprite: React.FC<{ className?: string }> = ({ className = 'w-12 h-12' }) => (
  <PixelMatrixSvg rows={TRACTOR_32} palette={TRACTOR_32_PALETTE} className={className} />
);
