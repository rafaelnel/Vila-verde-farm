import { AnimalType, GroveType, MachineType, WorldBiome, WorldConfig } from '../types';

export const WORLD_COLS = 64;
export const WORLD_ROWS = 38;
export const TILE_PX = 32; // Resolução 32-Bit nativa por tile
export const PIXEL_SCALE = 2; // Escala nítida (64px visuais por tile em zoom 1x)

// Deslocamento do miolo da fazenda para criar anel espesso de floresta ao redor
const OX = 4;
const OY = 3;

// Estrada de terra saindo da fazenda pela porteira até o limite leste da tela
export const EXIT_ROAD_TY_START = 7 + OY; // 10
export const EXIT_ROAD_TY_END = 8 + OY; // 11
export const FARM_GATE_TX = 49 + OX; // 53

// Praça reservada na estrada nordeste para a Caravana do Mercador Viajante
export const MERCHANT_SPAWN_TX = 38 + OX; // 42
export const MERCHANT_SPAWN_TY = 2 + OY; // 5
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
    | 'sunday_fair'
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
  { tx: 16 + OX, ty: 11 + OY }, // Lote 1 (0..8)
  { tx: 21 + OX, ty: 11 + OY }, // Lote 2 (9..17)
  { tx: 16 + OX, ty: 16 + OY }, // Lote 3 (18..26)
  { tx: 21 + OX, ty: 16 + OY }, // Lote 4 (27..35)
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
  const riverBaseRow = (biome === 'riverland' ? 28 : 29) + OY;
  for (let x = 0; x < WORLD_COLS; x++) {
    const wave = Math.round(Math.sin(x * 0.22 + (seed % 7)) * 1.15);
    const isCove = x >= 16 + OX && x <= 26 + OX;
    const riverStart = isCove
      ? 27 + OY
      : Math.max(27 + OY, Math.min(31 + OY, riverBaseRow + wave));
    for (let y = riverStart; y < WORLD_ROWS; y++) {
      tiles[y][x] = 'water';
    }
  }

  // No bioma Estância das Águas, cria uma charmosa lagoa cristalina no canto sudeste sem invadir pastos
  if (biome === 'riverland') {
    for (let y = 24 + OY; y <= 27 + OY; y++) {
      for (let x = 42 + OX; x <= 48 + OX; x++) {
        tiles[y][x] = 'water';
      }
    }
    // Pequena ponte de madeira ligando a margem à trilha sul
    tiles[28 + OY][14 + OX] = 'bridge';
    tiles[29 + OY][14 + OX] = 'bridge';
  }

  // 2. Avenidas principais, caminhos de pedra, pátios rurais e ESTRADA DE TERRA saindo pela porteira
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

  // Avenida Leste-Oeste principal da Fazenda (ty 10..11)
  fillRectTile(2 + OX, 7 + OY, 46 + OX, 8 + OY, 'path');

  // Estrada de terra rural saindo da fazenda, passando pela Porteira (x=53) e indo até o limite leste da tela!
  fillRectTile(46 + OX, EXIT_ROAD_TY_START, WORLD_COLS - 1, EXIT_ROAD_TY_END, 'dirt');

  // Recuo de terra batida junto à porteira para a Caminhonete Vermelha da Feira
  fillRectTile(43 + OX, 4 + OY, 48 + OX, 6 + OY, 'dirt');

  // Calçada/pátio principal sob Casa, Caixa de Correio, Celeiro, Empório e Praça do Mercador
  fillRectTile(16 + OX, 6 + OY, 29 + OX, 6 + OY, 'path');
  fillRectTile(31 + OX, 6 + OY, 42 + OX, 6 + OY, 'path');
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
    6 + OY,
    'path'
  );

  // Pátio Noroeste (Entrada da Mina, Garagem do Trator e Oficina)
  fillRectTile(2 + OX, 6 + OY, 14 + OX, 6 + OY, 'dirt');
  fillRectTile(10 + OX, 5 + OY, 14 + OX, 6 + OY, 'path');

  // Corredores do setor artesanal e bosque (Oeste)
  fillRectTile(7 + OX, 9 + OY, 8 + OX, 24 + OY, 'dirt');
  fillRectTile(13 + OX, 9 + OY, 14 + OX, 24 + OY, 'dirt');
  fillRectTile(2 + OX, 15 + OY, 13 + OX, 15 + OY, 'dirt');
  fillRectTile(8 + OX, 20 + OY, 13 + OX, 20 + OY, 'dirt');

  // Pátio e caminhos em cruz da Lavoura Central + Poço de Pedra
  fillRectTile(15 + OX, 9 + OY, 28 + OX, 20 + OY, 'grass');
  fillRectTile(19 + OX, 7 + OY, 20 + OX, 26 + OY, 'path'); // Eixo central Casa -> Lavoura -> Píer de Pesca
  fillRectTile(15 + OX, 14 + OY, 29 + OX, 15 + OY, 'dirt'); // Eixo horizontal cortando os 4 lotes até o Poço e Pastos
  fillRectTile(25 + OX, 13 + OY, 27 + OX, 15 + OY, 'path'); // Pracinha de pedra sob o Poço

  // Corredores dos Pastos dos Animais (Leste)
  fillRectTile(29 + OX, 9 + OY, 30 + OX, 23 + OY, 'dirt'); // Avenida oeste dos pastos
  fillRectTile(38 + OX, 9 + OY, 39 + OX, 23 + OY, 'dirt'); // Avenida central entre Galinheiro/Vaca e Ovelha/Porco
  fillRectTile(30 + OX, 15 + OY, 47 + OX, 16 + OY, 'dirt'); // Travessa horizontal entre os 4 pastos
  fillRectTile(30 + OX, 22 + OY, 47 + OX, 23 + OY, 'dirt'); // Passeio sul dos pastos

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
      tx: 1 + OX,
      ty: 2 + OY,
      w: 4,
      h: 4,
      modalTarget: 'mine',
    },
    {
      id: 'tractor_garage',
      label: 'Garagem do Trator',
      tx: 6 + OX,
      ty: 2 + OY,
      w: 4,
      h: 4,
      modalTarget: 'tractor',
    },
    {
      id: 'workbench',
      label: 'Oficina & Automação',
      tx: 11 + OX,
      ty: 3 + OY,
      w: 3,
      h: 3,
      modalTarget: 'workbench',
    },

    // Zona Norte-Centro: Sede da Fazenda, Armazenagem & Comércio
    {
      id: 'farmhouse',
      label: 'Casa da Fazenda',
      tx: 16 + OX,
      ty: 2 + OY,
      w: 6,
      h: 4,
      modalTarget: 'farmhouse_menu',
    },
    {
      id: 'mailbox',
      label: 'Caixa de Correio (Encomendas)',
      tx: 22 + OX,
      ty: 5 + OY,
      w: 1,
      h: 1,
      modalTarget: 'orders',
    },
    {
      id: 'shipping_bin',
      label: 'Complexo Celeiro & Silo',
      tx: 24 + OX,
      ty: 2 + OY,
      w: 6,
      h: 4,
      modalTarget: 'barn',
    },
    {
      id: 'market_stall',
      label: 'Empório & Barraca do Vale',
      tx: 32 + OX,
      ty: 2 + OY,
      w: 4,
      h: 4,
      modalTarget: 'market',
    },

    // Entrada Leste: Caminhonete Vermelha & Porteira da Estrada para a Feira de Domingo
    {
      id: 'sunday_truck',
      label: 'Caminhonete da Feira de Domingo',
      tx: 44 + OX,
      ty: 4 + OY,
      w: 4,
      h: 2,
      modalTarget: 'sunday_fair',
    },
    {
      id: 'farm_gate',
      label: 'Porteira da Fazenda',
      tx: FARM_GATE_TX,
      ty: EXIT_ROAD_TY_START - 1,
      w: 2,
      h: 4,
    },

    // Zona Central: Poço de Pedra
    {
      id: 'well',
      label: 'Poço de Água (Recarregar)',
      tx: 25 + OX,
      ty: 13 + OY,
      w: 3,
      h: 3,
    },

    // Zona Sul: Píer de Pesca no Rio
    {
      id: 'fishing_pier',
      label: 'Píer de Pesca no Rio',
      tx: 19 + OX,
      ty: 26 + OY,
      w: 4,
      h: 3,
      modalTarget: 'fishing',
    },

    // Zona Oeste — Bosque Vivo (Pomar & Apiário)
    {
      id: 'orchard',
      label: 'Pomar de Macieiras',
      tx: 2 + OX,
      ty: 10 + OY,
      w: 5,
      h: 5,
      modalTarget: 'grove_orchard',
      groveType: 'orchard',
    },
    {
      id: 'apiary',
      label: 'Apiário Real',
      tx: 2 + OX,
      ty: 17 + OY,
      w: 5,
      h: 4,
      modalTarget: 'grove_apiary',
      groveType: 'apiary',
    },

    // Zona Oeste — Avenida Artesanal (Usinas)
    {
      id: 'windmill',
      label: 'Moinho de Vento',
      tx: 9 + OX,
      ty: 10 + OY,
      w: 4,
      h: 5,
      modalTarget: 'machine_windmill',
      machineType: 'windmill',
    },
    {
      id: 'dairy',
      label: 'Queijaria Artesanal',
      tx: 9 + OX,
      ty: 16 + OY,
      w: 4,
      h: 4,
      modalTarget: 'machine_dairy',
      machineType: 'dairy',
    },
    {
      id: 'bakery',
      label: 'Padaria do Vale',
      tx: 9 + OX,
      ty: 21 + OY,
      w: 4,
      h: 4,
      modalTarget: 'machine_bakery',
      machineType: 'bakery',
    },

    // Zona Leste — Grandes Pastos dos Animais (7x5 cada!)
    {
      id: 'pen_chicken',
      label: 'Galinheiro',
      tx: 31 + OX,
      ty: 10 + OY,
      w: 7,
      h: 5,
      modalTarget: 'animal_chicken',
      animalType: 'chicken',
    },
    {
      id: 'pen_cow',
      label: 'Estábulo das Vacas',
      tx: 40 + OX,
      ty: 10 + OY,
      w: 7,
      h: 5,
      modalTarget: 'animal_cow',
      animalType: 'cow',
    },
    {
      id: 'pen_sheep',
      label: 'Aprisco das Ovelhas',
      tx: 31 + OX,
      ty: 17 + OY,
      w: 7,
      h: 5,
      modalTarget: 'animal_sheep',
      animalType: 'sheep',
    },
    {
      id: 'pen_pig',
      label: 'Chiqueiro Gourmet',
      tx: 40 + OX,
      ty: 17 + OY,
      w: 7,
      h: 5,
      modalTarget: 'animal_pig',
      animalType: 'pig',
    },
  ];

  // Mapa de ocupação para não colocar árvores em cima de prédios, caminhos ou lotes
  const occupied = new Set<string>();
  buildings.forEach((b) => {
    const padX = b.id === 'farm_gate' ? 0 : 1;
    const padYTop = b.id === 'farm_gate' ? 0 : 1;
    const padYBot = b.id === 'farm_gate' ? 0 : 1;
    for (let y = b.ty - padYTop; y <= b.ty + b.h - 1 + padYBot; y++) {
      for (let x = b.tx - padX; x <= b.tx + b.w - 1 + padX; x++) {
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
  // Faixa livre imediatamente adjacente à estrada de terra de saída (para visibilidade limpa da estrada)
  for (let x = 46 + OX; x < WORLD_COLS; x++) {
    occupied.add(`${x},${EXIT_ROAD_TY_START}`);
    occupied.add(`${x},${EXIT_ROAD_TY_END}`);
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
    if (occupied.has(`${tx},${ty}`)) return;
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
  for (let x = 15 + OX; x <= 24 + OX; x++) {
    if (x === 19 + OX || x === 20 + OX) continue;
    addProp(x, 10 + OY, 'fence_h', 0);
    addProp(x, 19 + OY, 'fence_h', 0);
  }
  for (let y = 11 + OY; y <= 18 + OY; y++) {
    if (y === 14 + OY || y === 15 + OY) continue;
    addProp(15 + OX, y, 'fence_v', 0);
    addProp(24 + OX, y, 'fence_v', 0);
  }

  // Cerca rústica delimitando a fronteira Leste da fazenda acima e abaixo da Porteira (x = FARM_GATE_TX)
  for (let y = 4 + OY; y < EXIT_ROAD_TY_START - 1; y++) {
    addProp(FARM_GATE_TX, y, 'fence_v', 0);
  }
  for (let y = EXIT_ROAD_TY_END + 2; y <= 24 + OY; y++) {
    addProp(FARM_GATE_TX, y, 'fence_v', 0);
  }

  // Poste do Espantalho Guardião no cruzamento central entre os 4 Lotes de Plantio
  occupied.delete(`${19 + OX},${14 + OY}`);
  addProp(19 + OX, 14 + OY, 'scarecrow', 0);

  // Mourões decorativos marcando as entradas principais
  addProp(15 + OX, 6 + OY, 'fence_post', 0);
  addProp(23 + OX, 6 + OY, 'fence_post', 0);
  addProp(31 + OX, 6 + OY, 'fence_post', 0);
  addProp(37 + OX, 6 + OY, 'fence_post', 0);

  // Jardins floridos junto à Casa, Poço, Píer e Porteira
  addProp(15 + OX, 5 + OY, 'flower_bush', 0);
  addProp(23 + OX, 4 + OY, 'flower_bush', 1);
  addProp(25 + OX, 16 + OY, 'flower_bush', 0);
  addProp(27 + OX, 16 + OY, 'flower_bush', 1);
  addProp(17 + OX, 25 + OY, 'flower_bush', 0);
  addProp(24 + OX, 25 + OY, 'flower_bush', 1);
  addProp(FARM_GATE_TX - 1, EXIT_ROAD_TY_START - 1, 'flower_bush', 0);
  addProp(FARM_GATE_TX - 1, EXIT_ROAD_TY_END + 1, 'flower_bush', 1);

  // Beira arborizada/florida da estrada de terra fora da porteira (evita cobrir a pista com troncos)
  for (let x = FARM_GATE_TX + 2; x < WORLD_COLS; x++) {
    if (x % 3 === 0) {
      addProp(x, EXIT_ROAD_TY_START - 1, biome === 'blossom' ? 'flower_bush' : 'bush', x % 2);
      addProp(x, EXIT_ROAD_TY_END + 1, 'wildflower', x % 4);
    } else if (x % 3 === 1) {
      addProp(x, EXIT_ROAD_TY_START - 1, 'wildflower', x % 4);
      addProp(x, EXIT_ROAD_TY_END + 1, biome === 'blossom' ? 'flower_bush' : 'bush', x % 2);
    }
  }

  // 5. FLORESTA DENSA NAS REGIÕES FORA DA FAZENDA (Norte, Oeste e Leste — mantendo a margem sul do rio livre de árvores!)
  const isInsideFarmCore = (x: number, y: number) =>
    x >= OX + 1 && x <= FARM_GATE_TX && y >= OY + 2 && y <= 24 + OY;

  const isSouthWaterfront = (x: number, y: number) => {
    if (y >= 24 + OY) return true;
    for (let dy = 1; dy <= 3; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (tiles[y + dy]?.[x + dx] === 'water') return true;
      }
    }
    return false;
  };

  // Floresta espessa no anel externo (Norte y<5, Oeste x<=4, Leste x>FARM_GATE_TX) sem invadir a beira da água ao Sul
  for (let y = 0; y < WORLD_ROWS; y++) {
    for (let x = 0; x < WORLD_COLS; x++) {
      if (isInsideFarmCore(x, y)) continue;
      if (occupied.has(`${x},${y}`)) continue;
      if (tiles[y][x] !== 'grass') continue;

      // Parte de baixo da floresta que dá direto para a água fica aberta (sem árvores na margem do rio)
      if (isSouthWaterfront(x, y)) {
        const rBank = rng();
        if (rBank < 0.08) {
          addProp(x, y, 'wildflower', Math.floor(rng() * 4));
        } else if (rBank < 0.11) {
          addProp(x, y, 'rock', Math.floor(rng() * 2));
        }
        continue;
      }

      // Margem da estrada de terra de saída (1 tile acima/abaixo) recebe vegetação baixa; além disso, floresta fechada!
      const isRoadShoulder =
        x >= FARM_GATE_TX + 1 &&
        (y === EXIT_ROAD_TY_START - 1 || y === EXIT_ROAD_TY_END + 1);
      if (isRoadShoulder) continue;

      // Padrão denso e natural de floresta (copas sobrepostas preenchem 100% do visual!)
      const staggered = (x + y * 2) % 2 === 0;
      const r = rng();
      if (staggered ? r < 0.84 : r < 0.42) {
        addProp(x, y, pickTreeType(), Math.floor(rng() * 3));
      } else if (r < 0.92) {
        addProp(x, y, biome === 'blossom' ? 'flower_bush' : 'bush', Math.floor(rng() * 3));
      } else if (r < 0.97) {
        addProp(x, y, 'wildflower', Math.floor(rng() * 4));
      } else {
        addProp(x, y, r < 0.985 ? 'stump' : 'rock', Math.floor(rng() * 2));
      }
    }
  }

  // Margem gramada no Sul da fazenda voltada para o rio (apenas flores, arbustos baixos e pedrinhas, sem árvores)
  for (let y = 21 + OY; y <= 26 + OY; y++) {
    for (let x = OX + 1; x <= FARM_GATE_TX - 1; x++) {
      if (occupied.has(`${x},${y}`)) continue;
      if (tiles[y][x] !== 'grass') continue;
      if (x >= 18 + OX && x <= 23 + OX && y >= 24 + OY) continue;

      const r = rng();
      if (r < 0.08) {
        addProp(x, y, biome === 'blossom' ? 'flower_bush' : 'bush', Math.floor(rng() * 3));
      } else if (r < 0.18) {
        addProp(x, y, 'wildflower', Math.floor(rng() * 4));
      } else if (r < 0.22) {
        addProp(x, y, 'rock', Math.floor(rng() * 2));
      }
    }
  }

  // Detalhes naturais suaves nas pequenas clareiras livres do pátio interno da fazenda
  for (let y = OY + 2; y < 21 + OY; y++) {
    for (let x = OX + 1; x < FARM_GATE_TX; x++) {
      if (occupied.has(`${x},${y}`)) continue;
      if (tiles[y][x] !== 'grass') continue;
      const r = rng();
      if (r < 0.03) {
        addProp(x, y, biome === 'blossom' ? 'flower_bush' : 'bush', Math.floor(rng() * 3));
      } else if (r < 0.075) {
        addProp(x, y, 'wildflower', Math.floor(rng() * 4));
      } else if (r < 0.095 && x <= 14 + OX && y <= 6 + OY) {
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
    spawnX: 19.65 + OX,
    spawnY: 6.9 + OY,
  };
}
