import { AnimalType, GroveType, MachineType, WorldBiome, WorldConfig } from '../types';

export const WORLD_COLS = 50;
export const WORLD_ROWS = 34;
export const TILE_PX = 32; // Resolução 32-Bit nativa por tile
export const PIXEL_SCALE = 2; // Escala nítida (64px visuais por tile em zoom 1x)

// Praça reservada na estrada nordeste para a Caravana do Mercador Viajante
export const MERCHANT_SPAWN_TX = 38;
export const MERCHANT_SPAWN_TY = 2;
export const MERCHANT_W = 4;
export const MERCHANT_H = 3;

export type GroundTileType = 'grass' | 'dirt' | 'path' | 'water' | 'bridge';

export type PropType =
  | 'oak_tree'
  | 'pine_tree'
  | 'cherry_tree'
  | 'bush'
  | 'flower_bush'
  | 'stump'
  | 'rock'
  | 'wildflower'
  | 'fence_h'
  | 'fence_v'
  | 'fence_post'
  | 'scarecrow';

export const BIOME_INFO: Record<
  WorldBiome,
  { name: string; subtitle: string; description: string }
> = {
  classic: {
    name: 'Vale Verde Clássico',
    subtitle: 'Carvalhos, Pinheiros & Rio Calmo',
    description:
      'Campos férteis amplos cercados por floresta mista e um rio tranquilo no sul ideal para pescar.',
  },
  riverland: {
    name: 'Estância das Águas',
    subtitle: 'Lagoas Cristalinas & Ponte Rústica',
    description:
      'Margens alargadas, enseada abundante para pesca e riachos que embelezam os arredores da fazenda.',
  },
  blossom: {
    name: 'Bosque das Cerejeiras',
    subtitle: 'Pétalas Rosas & Jardins Floridos',
    description:
      'Cerejeiras floridas ao redor de toda a propriedade, arbustos em flor e clima acolhedor de primavera.',
  },
};

export interface WorldProp {
  tx: number;
  ty: number;
  type: PropType;
  variant: number;
}

export interface WorldBuilding {
  id: string;
  label: string;
  tx: number;
  ty: number;
  w: number;
  h: number;
  modalTarget?:
    | 'market'
    | 'barn'
    | 'tractor'
    | 'machine_windmill'
    | 'machine_dairy'
    | 'machine_bakery'
    | 'grove_orchard'
    | 'grove_apiary'
    | 'animal_chicken'
    | 'animal_cow'
    | 'animal_sheep'
    | 'animal_pig'
    | 'orders'
    | 'customize'
    | 'farmhouse_menu'
    | 'mine'
    | 'fishing'
    | 'workbench';
  animalType?: AnimalType;
  machineType?: MachineType;
  groveType?: GroveType;
}

export interface PlotCoord {
  plotId: number;
  lotIndex: number;
  tx: number;
  ty: number;
}

export interface GeneratedWorld {
  seed: number;
  biome: WorldBiome;
  tiles: GroundTileType[][];
  tileNoise: number[][];
  props: WorldProp[];
  buildings: WorldBuilding[];
  plotCoords: PlotCoord[];
  plotByCoord: Map<string, PlotCoord>;
  lotBounds: { lotIndex: number; tx: number; ty: number; w: number; h: number }[];
  spawnX: number;
  spawnY: number;
}

function createRng(seed: number) {
  let s = Math.abs(Math.floor(seed || 1337)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// 4 lotes de 3x3 canteiros centralizados no pátio agrícola abaixo da Casa
const LOT_ORIGINS = [
  { tx: 16, ty: 11 }, // Lote 1 (0..8)
  { tx: 21, ty: 11 }, // Lote 2 (9..17)
  { tx: 16, ty: 16 }, // Lote 3 (18..26)
  { tx: 21, ty: 16 }, // Lote 4 (27..35)
];

export function generateWorld(config: WorldConfig): GeneratedWorld {
  const seed = config?.seed || 1337;
  const biome: WorldBiome = config?.biome || 'classic';
  const rng = createRng(seed);

  const tiles: GroundTileType[][] = [];
  const tileNoise: number[][] = [];

  for (let y = 0; y < WORLD_ROWS; y++) {
    const row: GroundTileType[] = [];
    const noiseRow: number[] = [];
    for (let x = 0; x < WORLD_COLS; x++) {
      row.push('grass');
      noiseRow.push(rng());
    }
    tiles.push(row);
    tileNoise.push(noiseRow);
  }

  // 1. Rio panorâmico no Sul do Vale Verde + enseada de pesca (mais amplo no bioma riverland)
  const riverBaseRow = biome === 'riverland' ? 28 : 29;
  for (let x = 0; x < WORLD_COLS; x++) {
    const wave = Math.round(Math.sin(x * 0.22 + (seed % 7)) * 1.15);
    const isCove = x >= 16 && x <= 26;
    const riverStart = isCove ? 27 : Math.max(27, Math.min(31, riverBaseRow + wave));
    for (let y = riverStart; y < WORLD_ROWS; y++) {
      tiles[y][x] = 'water';
    }
  }

  // No bioma Estância das Águas, cria uma charmosa lagoa cristalina no canto sudeste sem invadir pastos
  if (biome === 'riverland') {
    for (let y = 24; y <= 27; y++) {
      for (let x = 42; x <= 48; x++) {
        tiles[y][x] = 'water';
      }
    }
    // Pequena ponte de madeira ligando a margem à trilha sul
    tiles[28][14] = 'bridge';
    tiles[29][14] = 'bridge';
  }

  // 2. Avenidas principais, caminhos de pedra e pátios rurais
  const setTile = (tx: number, ty: number, tile: GroundTileType) => {
    if (tx >= 0 && tx < WORLD_COLS && ty >= 0 && ty < WORLD_ROWS && tiles[ty][tx] !== 'water') {
      tiles[ty][tx] = tile;
    }
  };
  const fillRectTile = (x1: number, y1: number, x2: number, y2: number, tile: GroundTileType) => {
    for (let y = y1; y <= y2; y++) {
      for (let x = x1; x <= x2; x++) {
        setTile(x, y, tile);
      }
    }
  };

  // Avenida Leste-Oeste principal da Fazenda (ty 7..8)
  fillRectTile(2, 7, 47, 8, 'path');

  // Calçada/pátio principal sob Casa, Caixa de Correio, Celeiro, Empório e Praça do Mercador
  fillRectTile(16, 6, 29, 6, 'path');
  fillRectTile(31, 6, 42, 6, 'path');
  fillRectTile(
    MERCHANT_SPAWN_TX - 1,
    MERCHANT_SPAWN_TY,
    MERCHANT_SPAWN_TX + MERCHANT_W,
    MERCHANT_SPAWN_TY + MERCHANT_H,
    'dirt'
  );
  fillRectTile(
    MERCHANT_SPAWN_TX,
    MERCHANT_SPAWN_TY + MERCHANT_H,
    MERCHANT_SPAWN_TX + MERCHANT_W - 1,
    6,
    'path'
  );

  // Pátio Noroeste (Entrada da Mina, Garagem do Trator e Oficina)
  fillRectTile(2, 6, 14, 6, 'dirt');
  fillRectTile(10, 5, 14, 6, 'path');

  // Corredores do setor artesanal e bosque (Oeste)
  fillRectTile(7, 9, 8, 24, 'dirt');
  fillRectTile(13, 9, 14, 24, 'dirt');
  fillRectTile(2, 15, 13, 15, 'dirt');
  fillRectTile(8, 20, 13, 20, 'dirt');

  // Pátio e caminhos em cruz da Lavoura Central + Poço de Pedra
  fillRectTile(15, 9, 28, 20, 'grass');
  fillRectTile(19, 7, 20, 26, 'path'); // Eixo central Casa -> Lavoura -> Píer de Pesca
  fillRectTile(15, 14, 29, 15, 'dirt'); // Eixo horizontal cortando os 4 lotes até o Poço e Pastos
  fillRectTile(25, 13, 27, 15, 'path'); // Pracinha de pedra sob o Poço

  // Corredores dos Pastos dos Animais (Leste)
  fillRectTile(29, 9, 30, 23, 'dirt'); // Avenida oeste dos pastos
  fillRectTile(38, 9, 39, 23, 'dirt'); // Avenida central entre Galinheiro/Vaca e Ovelha/Porco
  fillRectTile(30, 15, 47, 16, 'dirt'); // Travessa horizontal entre os 4 pastos
  fillRectTile(30, 22, 47, 23, 'dirt'); // Passeio sul dos pastos

  // 3. Posicionamento das 4 Áreas de Plantio (36 canteiros no total)
  const plotCoords: PlotCoord[] = [];
  const plotByCoord = new Map<string, PlotCoord>();
  const lotBounds: { lotIndex: number; tx: number; ty: number; w: number; h: number }[] = [];

  LOT_ORIGINS.forEach((origin, lotIndex) => {
    lotBounds.push({ lotIndex, tx: origin.tx, ty: origin.ty, w: 3, h: 3 });
    for (let dy = 0; dy < 3; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        const plotId = lotIndex * 9 + dy * 3 + dx;
        const tx = origin.tx + dx;
        const ty = origin.ty + dy;
        tiles[ty][tx] = 'dirt';
        const pc: PlotCoord = { plotId, lotIndex, tx, ty };
        plotCoords.push(pc);
        plotByCoord.set(`${tx},${ty}`, pc);
      }
    }
  });

  // 4. Construções Interativas no Mundo (Proporções amplas e realistas!)
  const buildings: WorldBuilding[] = [
    // Zona Noroeste: Mineração & Maquinário
    {
      id: 'mine_entrance',
      label: 'Entrada da Mina / Pedreira',
      tx: 1,
      ty: 2,
      w: 4,
      h: 4,
      modalTarget: 'mine',
    },
    {
      id: 'tractor_garage',
      label: 'Garagem do Trator',
      tx: 6,
      ty: 2,
      w: 4,
      h: 4,
      modalTarget: 'tractor',
    },
    {
      id: 'workbench',
      label: 'Oficina & Automação',
      tx: 11,
      ty: 3,
      w: 3,
      h: 3,
      modalTarget: 'workbench',
    },

    // Zona Norte-Centro: Sede da Fazenda, Armazenagem & Comércio
    {
      id: 'farmhouse',
      label: 'Casa da Fazenda',
      tx: 16,
      ty: 2,
      w: 6,
      h: 4,
      modalTarget: 'farmhouse_menu',
    },
    {
      id: 'mailbox',
      label: 'Caixa de Correio (Encomendas)',
      tx: 22,
      ty: 5,
      w: 1,
      h: 1,
      modalTarget: 'orders',
    },
    {
      id: 'shipping_bin',
      label: 'Complexo Celeiro & Silo',
      tx: 24,
      ty: 2,
      w: 6,
      h: 4,
      modalTarget: 'barn',
    },
    {
      id: 'market_stall',
      label: 'Empório & Barraca do Vale',
      tx: 32,
      ty: 2,
      w: 4,
      h: 4,
      modalTarget: 'market',
    },

    // Zona Central: Poço de Pedra
    {
      id: 'well',
      label: 'Poço de Água (Recarregar)',
      tx: 25,
      ty: 13,
      w: 3,
      h: 3,
    },

    // Zona Sul: Píer de Pesca no Rio
    {
      id: 'fishing_pier',
      label: 'Píer de Pesca no Rio',
      tx: 19,
      ty: 26,
      w: 4,
      h: 3,
      modalTarget: 'fishing',
    },

    // Zona Oeste — Bosque Vivo (Pomar & Apiário)
    {
      id: 'orchard',
      label: 'Pomar de Macieiras',
      tx: 2,
      ty: 10,
      w: 5,
      h: 5,
      modalTarget: 'grove_orchard',
      groveType: 'orchard',
    },
    {
      id: 'apiary',
      label: 'Apiário Real',
      tx: 2,
      ty: 17,
      w: 5,
      h: 4,
      modalTarget: 'grove_apiary',
      groveType: 'apiary',
    },

    // Zona Oeste — Avenida Artesanal (Usinas)
    {
      id: 'windmill',
      label: 'Moinho de Vento',
      tx: 9,
      ty: 10,
      w: 4,
      h: 5,
      modalTarget: 'machine_windmill',
      machineType: 'windmill',
    },
    {
      id: 'dairy',
      label: 'Queijaria Artesanal',
      tx: 9,
      ty: 16,
      w: 4,
      h: 4,
      modalTarget: 'machine_dairy',
      machineType: 'dairy',
    },
    {
      id: 'bakery',
      label: 'Padaria do Vale',
      tx: 9,
      ty: 21,
      w: 4,
      h: 4,
      modalTarget: 'machine_bakery',
      machineType: 'bakery',
    },

    // Zona Leste — Grandes Pastos dos Animais (7x5 cada!)
    {
      id: 'pen_chicken',
      label: 'Galinheiro',
      tx: 31,
      ty: 10,
      w: 7,
      h: 5,
      modalTarget: 'animal_chicken',
      animalType: 'chicken',
    },
    {
      id: 'pen_cow',
      label: 'Estábulo das Vacas',
      tx: 40,
      ty: 10,
      w: 7,
      h: 5,
      modalTarget: 'animal_cow',
      animalType: 'cow',
    },
    {
      id: 'pen_sheep',
      label: 'Aprisco das Ovelhas',
      tx: 31,
      ty: 17,
      w: 7,
      h: 5,
      modalTarget: 'animal_sheep',
      animalType: 'sheep',
    },
    {
      id: 'pen_pig',
      label: 'Chiqueiro Gourmet',
      tx: 40,
      ty: 17,
      w: 7,
      h: 5,
      modalTarget: 'animal_pig',
      animalType: 'pig',
    },
  ];

  // Mapa de ocupação para não colocar árvores em cima de prédios, caminhos ou lotes
  const occupied = new Set<string>();
  buildings.forEach((b) => {
    for (let y = b.ty - 1; y <= b.ty + b.h; y++) {
      for (let x = b.tx - 1; x <= b.tx + b.w; x++) {
        occupied.add(`${x},${y}`);
      }
    }
  });
  // Área reservada para a Caravana do Mercador Viajante
  for (let y = MERCHANT_SPAWN_TY - 1; y <= MERCHANT_SPAWN_TY + MERCHANT_H + 1; y++) {
    for (let x = MERCHANT_SPAWN_TX - 1; x <= MERCHANT_SPAWN_TX + MERCHANT_W; x++) {
      occupied.add(`${x},${y}`);
    }
  }
  plotCoords.forEach((p) => {
    for (let y = p.ty - 1; y <= p.ty + 1; y++) {
      for (let x = p.tx - 1; x <= p.tx + 1; x++) {
        occupied.add(`${x},${y}`);
      }
    }
  });

  const props: WorldProp[] = [];
  const addProp = (tx: number, ty: number, type: PropType, variant = 0) => {
    if (tx < 0 || tx >= WORLD_COLS || ty < 0 || ty >= WORLD_ROWS) return;
    if (tiles[ty][tx] === 'water' || tiles[ty][tx] === 'bridge') return;
    props.push({ tx, ty, type, variant });
    occupied.add(`${tx},${ty}`);
  };

  const pickTreeType = (): PropType => {
    const r = rng();
    if (biome === 'blossom') {
      return r < 0.68 ? 'cherry_tree' : r < 0.88 ? 'oak_tree' : 'pine_tree';
    }
    if (biome === 'riverland') {
      return r < 0.58 ? 'oak_tree' : r < 0.82 ? 'pine_tree' : 'cherry_tree';
    }
    return r < 0.16 ? 'cherry_tree' : r < 0.58 ? 'pine_tree' : 'oak_tree';
  };

  // Cercas decorativas contornando o pátio da lavoura (sem bloquear caminhos)
  for (let x = 15; x <= 24; x++) {
    if (x === 19 || x === 20) continue;
    addProp(x, 10, 'fence_h', 0);
    addProp(x, 19, 'fence_h', 0);
  }
  for (let y = 11; y <= 18; y++) {
    if (y === 14 || y === 15) continue;
    addProp(15, y, 'fence_v', 0);
    addProp(24, y, 'fence_v', 0);
  }

  // Poste do Espantalho Guardião no cruzamento central entre os 4 Lotes de Plantio
  addProp(19, 14, 'scarecrow', 0);

  // Mourões decorativos marcando as entradas principais
  addProp(15, 6, 'fence_post', 0);
  addProp(23, 6, 'fence_post', 0);
  addProp(31, 6, 'fence_post', 0);
  addProp(37, 6, 'fence_post', 0);

  // Jardins floridos junto à Casa, Poço e Píer
  addProp(15, 5, 'flower_bush', 0);
  addProp(23, 4, 'flower_bush', 1);
  addProp(25, 16, 'flower_bush', 0);
  addProp(27, 16, 'flower_bush', 1);
  addProp(17, 25, 'flower_bush', 0);
  addProp(24, 25, 'flower_bush', 1);

  // Moldura de floresta ao Norte (ty = 0..1)
  for (let x = 0; x < WORLD_COLS; x++) {
    if (occupied.has(`${x},0`) || tiles[0][x] === 'water') continue;
    if (x % 2 === 0 || rng() < 0.65) {
      addProp(x, 0, pickTreeType(), Math.floor(rng() * 3));
    }
    if (x >= 43 && !occupied.has(`${x},1`) && rng() < 0.6) {
      addProp(x, 1, pickTreeType(), Math.floor(rng() * 3));
    }
  }

  // Moldura lateral Oeste (tx = 0) e Leste (tx = 48..49)
  for (let y = 1; y < WORLD_ROWS - 6; y++) {
    if (!occupied.has(`0,${y}`) && tiles[y][0] === 'grass') {
      if (y % 2 === 1 || rng() < 0.6) {
        addProp(0, y, pickTreeType(), Math.floor(rng() * 3));
      }
    }
    for (const ex of [48, 49]) {
      if (!occupied.has(`${ex},${y}`) && tiles[y][ex] === 'grass' && (y % 2 === 0 || rng() < 0.55)) {
        addProp(ex, y, pickTreeType(), Math.floor(rng() * 3));
      }
    }
  }

  // Bosque panorâmico no Sul (margem do rio e áreas livres)
  for (let y = 21; y <= 26; y++) {
    for (let x = 1; x <= 47; x++) {
      if (occupied.has(`${x},${y}`)) continue;
      if (tiles[y][x] !== 'grass') continue;
      const r = rng();
      if (r < 0.18) {
        addProp(x, y, pickTreeType(), Math.floor(rng() * 3));
      } else if (r < 0.25) {
        addProp(x, y, biome === 'blossom' ? 'flower_bush' : 'bush', Math.floor(rng() * 3));
      } else if (r < 0.31) {
        addProp(x, y, 'wildflower', Math.floor(rng() * 4));
      } else if (r < 0.34) {
        addProp(x, y, 'rock', Math.floor(rng() * 2));
      } else if (r < 0.355) {
        addProp(x, y, 'stump', 0);
      }
    }
  }

  // Detalhes naturais suaves nas bordas livres do resto do mapa
  for (let y = 2; y < 21; y++) {
    for (let x = 1; x < WORLD_COLS - 2; x++) {
      if (occupied.has(`${x},${y}`)) continue;
      if (tiles[y][x] !== 'grass') continue;
      const r = rng();
      if (r < 0.025) {
        addProp(x, y, biome === 'blossom' ? 'flower_bush' : 'bush', Math.floor(rng() * 3));
      } else if (r < 0.065) {
        addProp(x, y, 'wildflower', Math.floor(rng() * 4));
      } else if (r < 0.085 && x <= 14 && y <= 6) {
        addProp(x, y, 'rock', Math.floor(rng() * 2));
      }
    }
  }

  return {
    seed,
    biome,
    tiles,
    tileNoise,
    props,
    buildings,
    plotCoords,
    plotByCoord,
    lotBounds,
    spawnX: 19.65,
    spawnY: 6.9,
  };
}
