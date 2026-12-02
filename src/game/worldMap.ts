import { AnimalType, GroveType, MachineType, WorldBiome, WorldConfig } from '../types';

export const WORLD_COLS = 36;
export const WORLD_ROWS = 24;
export const TILE_PX = 32; // 32x32 native 32-bit pixel art tile density
export const PIXEL_SCALE = 2; // 64px per tile at 1.0x zoom (crisp integer scaling)

export type GroundTileType = 'grass' | 'dirt' | 'path' | 'water' | 'bridge';

export type PropType =
  | 'oak_tree'
  | 'cherry_tree'
  | 'pine_tree'
  | 'bush'
  | 'flower_bush'
  | 'stump'
  | 'rock'
  | 'wildflower'
  | 'scarecrow'
  | 'fence_h'
  | 'fence_v'
  | 'fence_post';

export interface WorldProp {
  tx: number;
  ty: number;
  type: PropType;
  variant: number;
}

export type InteractiveZoneType =
  | 'farmhouse'
  | 'mailbox'
  | 'shipping_bin'
  | 'well'
  | 'market_stall'
  | 'tractor_garage'
  | 'windmill'
  | 'dairy'
  | 'bakery'
  | 'orchard'
  | 'apiary'
  | 'pen_chicken'
  | 'pen_cow'
  | 'pen_sheep'
  | 'pen_pig'
  | 'mine_entrance'
  | 'fishing_pier'
  | 'workbench';

export interface WorldBuilding {
  id: InteractiveZoneType;
  label: string;
  tx: number;
  ty: number;
  w: number;
  h: number;
  machineType?: MachineType;
  animalType?: AnimalType;
  groveType?: GroveType;
}

export interface PlotTileCoord {
  plotId: number;
  lotIndex: number;
  tx: number;
  ty: number;
}

export interface GeneratedWorld {
  config: WorldConfig;
  tiles: GroundTileType[][]; // [ty][tx]
  tileNoise: number[][]; // 0..1 deterministic detail per tile
  props: WorldProp[];
  buildings: WorldBuilding[];
  plotCoords: PlotTileCoord[];
  plotByCoord: Map<string, PlotTileCoord>;
  lotBounds: { lotIndex: number; tx: number; ty: number; w: number; h: number }[];
  spawnX: number; // in tile units
  spawnY: number;
}

// Seeded PRNG (Mulberry32)
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Fixed strategic layout for buildings so everything is walkable, well-proportioned and resembles Stardew Valley
export const WORLD_BUILDINGS: WorldBuilding[] = [
  // Top-center Farmhouse (matching the reference!)
  { id: 'farmhouse', label: 'Casa da Fazenda', tx: 10, ty: 2, w: 6, h: 4 },
  // Mailbox right beside the porch (Orders)
  { id: 'mailbox', label: 'Correio & Encomendas', tx: 16, ty: 5, w: 1, h: 1 },
  // Barn & Silo Complex to the upper right of the farmhouse (5x3 tiles = 160x96 px so interior stock is clearly visible!)
  { id: 'shipping_bin', label: 'Celeiro & Silo da Fazenda', tx: 18, ty: 2, w: 5, h: 3 },
  // Stone water well to the right of the crops (matching reference!)
  { id: 'well', label: 'Poço de Água', tx: 18, ty: 9, w: 2, h: 2 },
  // Market Stall / Village Road Shop
  { id: 'market_stall', label: 'Mercadinho da Vila', tx: 24, ty: 2, w: 3, h: 3 },
  // Tractor Garage (west side of farm)
  { id: 'tractor_garage', label: 'Garagem do Trator', tx: 4, ty: 3, w: 3, h: 3 },
  // Rocky Mine / Quarry Entrance (North-West rocky corner)
  { id: 'mine_entrance', label: 'Mina & Pedreira do Vale', tx: 1, ty: 2, w: 3, h: 3 },
  // Automation & Crafting Workbench (right between garage and farmhouse)
  { id: 'workbench', label: 'Oficina de Automação', tx: 7, ty: 3, w: 2, h: 2 },
  // River Fishing Pier (Southern water bank)
  { id: 'fishing_pier', label: 'Píer de Pesca do Rio', tx: 11, ty: 18, w: 3, h: 2 },

  // Artisan Yard (West & North-West, like beehives & artisan machines)
  { id: 'windmill', label: 'Moinho de Vento', tx: 4, ty: 7, w: 2, h: 3, machineType: 'windmill' },
  { id: 'dairy', label: 'Queijaria Artesanal', tx: 4, ty: 11, w: 2, h: 2, machineType: 'dairy' },
  { id: 'bakery', label: 'Padaria do Vale', tx: 4, ty: 14, w: 2, h: 2, machineType: 'bakery' },

  // Pomar de Macieiras & Apiário Real (Bosque Oeste, ao lado das usinas!)
  { id: 'orchard', label: 'Pomar de Macieiras', tx: 1, ty: 7, w: 2, h: 3, groveType: 'orchard' },
  { id: 'apiary', label: 'Apiário Real', tx: 1, ty: 11, w: 2, h: 2, groveType: 'apiary' },

  // Fenced Animal Pastures (East Side)
  { id: 'pen_chicken', label: 'Galinheiro', tx: 23, ty: 7, w: 5, h: 4, animalType: 'chicken' },
  { id: 'pen_cow', label: 'Estábulo das Vacas', tx: 29, ty: 7, w: 5, h: 4, animalType: 'cow' },
  { id: 'pen_sheep', label: 'Aprisco das Ovelhas', tx: 23, ty: 13, w: 5, h: 4, animalType: 'sheep' },
  { id: 'pen_pig', label: 'Chiqueiro Gourmet', tx: 29, ty: 13, w: 5, h: 4, animalType: 'pig' },
];

// 4 Farm Lots of 3x3 plots each (36 plots total) right below the farmhouse!
const LOT_ORIGINS = [
  { lotIndex: 0, tx: 9, ty: 8 },   // Top-left 3x3 (starts unlocked!)
  { lotIndex: 1, tx: 13, ty: 8 },  // Top-right 3x3
  { lotIndex: 2, tx: 9, ty: 12 },  // Bottom-left 3x3
  { lotIndex: 3, tx: 13, ty: 12 }, // Bottom-right 3x3
];

export function generateWorld(config: WorldConfig): GeneratedWorld {
  const rng = createRng(config.seed + (config.biome === 'riverland' ? 101 : config.biome === 'blossom' ? 202 : 0));

  const tiles: GroundTileType[][] = [];
  const tileNoise: number[][] = [];

  for (let ty = 0; ty < WORLD_ROWS; ty++) {
    const row: GroundTileType[] = [];
    const nRow: number[] = [];
    for (let tx = 0; tx < WORLD_COLS; tx++) {
      // Base: warm golden ochre farm dirt inside the main fenced yard, vibrant green grass around the edges
      const inMainYard =
        tx >= 3 && tx <= 21 && ty >= 5 && ty <= 17;
      const inAnimalYard =
        tx >= 22 && tx <= 34 && ty >= 5 && ty <= 18;

      let type: GroundTileType = 'grass';
      if (inMainYard) {
        type = 'dirt';
      } else if (inAnimalYard) {
        type = 'grass';
      }

      // Grass strip right under farmhouse porch (just like reference image!)
      if (tx >= 9 && tx <= 17 && ty === 6) {
        type = 'grass';
      }

      // Main east-west path leading from porch to Celeiro & Silo, Market, Traveling Merchant Road & pastures
      if (
        (ty === 6 && tx >= 18 && tx <= 33) ||
        (ty === 5 && tx >= 18 && tx <= 32) ||
        (tx === 21 && ty >= 5 && ty <= 16) ||
        (ty === 11 && tx >= 7 && tx <= 21) ||
        (tx === 12 && ty >= 6 && ty <= 16)
      ) {
        type = 'path';
      }

      // Biome-specific water features
      if (config.biome === 'classic') {
        // Classic cozy farm pond at the south-west/south
        const dx = (tx - 12) / 4.2;
        const dy = (ty - 20.5) / 2.2;
        if (dx * dx + dy * dy <= 1.05) {
          type = 'water';
        }
      } else if (config.biome === 'riverland') {
        // Flowing creek winding along the southern valley + eastern inlet with wooden bridge
        const creekY = 19.5 + Math.sin(tx * 0.35 + config.seed % 5) * 1.1;
        if (Math.abs(ty - creekY) <= 1.35 && tx >= 2 && tx <= 33) {
          type = 'water';
        }
        // Wooden bridge across the creek at tx 12..13
        if ((tx === 12 || tx === 13) && ty >= 18 && ty <= 21 && type === 'water') {
          type = 'bridge';
        }
      } else if (config.biome === 'blossom') {
        // Small serene flower pond on the bottom right + fishing cove under the southern pier
        const dx = (tx - 27) / 3.2;
        const dy = (ty - 20.5) / 1.9;
        const dxPier = (tx - 12.5) / 3.4;
        const dyPier = (ty - 20.6) / 1.8;
        if (dx * dx + dy * dy <= 1.0 || dxPier * dxPier + dyPier * dyPier <= 1.0) {
          type = 'water';
        }
      }

      row.push(type);
      nRow.push(rng());
    }
    tiles.push(row);
    tileNoise.push(nRow);
  }

  // Register 36 plot coordinates
  const plotCoords: PlotTileCoord[] = [];
  const plotByCoord = new Map<string, PlotTileCoord>();
  const lotBounds = LOT_ORIGINS.map((l) => ({
    lotIndex: l.lotIndex,
    tx: l.tx,
    ty: l.ty,
    w: 3,
    h: 3,
  }));

  LOT_ORIGINS.forEach((origin) => {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const plotId = origin.lotIndex * 9 + r * 3 + c;
        const tx = origin.tx + c;
        const ty = origin.ty + r;
        const entry: PlotTileCoord = {
          plotId,
          lotIndex: origin.lotIndex,
          tx,
          ty,
        };
        plotCoords.push(entry);
        plotByCoord.set(`${tx},${ty}`, entry);
        // Ensure ground under plots is warm dirt
        tiles[ty][tx] = 'dirt';
      }
    }
  });

  // Helper to check if a tile is occupied by a building, plot, path, or water
  const occupied = new Set<string>();
  WORLD_BUILDINGS.forEach((b) => {
    for (let y = b.ty - 1; y <= b.ty + b.h; y++) {
      for (let x = b.tx - 1; x <= b.tx + b.w; x++) {
        occupied.add(`${x},${y}`);
      }
    }
  });
  // Reserve upper road clearing for the Traveling Merchant Cart (tx: 28..30, ty: 2..4)
  for (let y = 1; y <= 5; y++) {
    for (let x = 27; x <= 32; x++) {
      occupied.add(`${x},${y}`);
    }
  }
  plotCoords.forEach((p) => occupied.add(`${p.tx},${p.ty}`));
  // Keep spawn area clear
  for (let y = 6; y <= 8; y++) {
    for (let x = 11; x <= 14; x++) {
      occupied.add(`${x},${y}`);
    }
  }

  const props: WorldProp[] = [];

  // Place classic Stardew-style wooden fence bordering the main farm yard (left & bottom!)
  for (let ty = 6; ty <= 17; ty++) {
    props.push({ tx: 3, ty, type: 'fence_v', variant: 0 });
  }
  for (let tx = 3; tx <= 20; tx++) {
    if (tx === 12 || tx === 13) continue; // Gate opening to southern pond/woods
    props.push({ tx, ty: 17, type: 'fence_h', variant: 0 });
  }

  // Classic Scarecrow standing guard in the middle of the crop lots!
  props.push({ tx: 12, ty: 10, type: 'scarecrow', variant: 0 });

  // Neat flower hedge beside the stone well (just like the reference!)
  for (let ty = 9; ty <= 15; ty++) {
    if (tiles[ty][20] !== 'water' && !occupied.has(`20,${ty}`)) {
      props.push({ tx: 20, ty, type: 'flower_bush', variant: ty % 2 });
    }
  }

  // Procedural trees, cherry blossoms, stumps, rocks, bushes and wildflowers
  const cherryChance =
    config.biome === 'blossom' ? 0.62 : config.biome === 'classic' ? 0.28 : 0.2;

  for (let ty = 1; ty < WORLD_ROWS - 1; ty++) {
    for (let tx = 1; tx < WORLD_COLS - 1; tx++) {
      const key = `${tx},${ty}`;
      if (occupied.has(key)) continue;
      if (tiles[ty][tx] === 'water' || tiles[ty][tx] === 'bridge' || tiles[ty][tx] === 'path') {
        continue;
      }
      // Keep inner farm yard tidy except edges
      const isPerimeter =
        tx <= 2 || tx >= 34 || ty <= 1 || ty >= 18 || (tx >= 20 && ty <= 2);

      const roll = rng();

      if (isPerimeter) {
        if (roll < 0.26) {
          const isCherry = rng() < cherryChance;
          props.push({
            tx,
            ty,
            type: isCherry ? 'cherry_tree' : rng() < 0.72 ? 'oak_tree' : 'pine_tree',
            variant: Math.floor(rng() * 3),
          });
          // Avoid overlapping tree canopies tightly
          occupied.add(`${tx + 1},${ty}`);
          occupied.add(`${tx},${ty + 1}`);
        } else if (roll < 0.42) {
          props.push({
            tx,
            ty,
            type: rng() < 0.55 ? 'flower_bush' : 'bush',
            variant: Math.floor(rng() * 2),
          });
        } else if (roll < 0.56) {
          props.push({ tx, ty, type: 'wildflower', variant: Math.floor(rng() * 4) });
        } else if (roll < 0.6) {
          props.push({ tx, ty, type: rng() < 0.5 ? 'stump' : 'rock', variant: 0 });
        }
      } else if (tiles[ty][tx] === 'grass' && roll < 0.16) {
        props.push({ tx, ty, type: 'wildflower', variant: Math.floor(rng() * 4) });
      } else if (tiles[ty][tx] === 'dirt' && ty === 16 && tx === 18 && roll < 0.9) {
        props.push({ tx, ty, type: 'stump', variant: 0 });
      }
    }
  }

  return {
    config,
    tiles,
    tileNoise,
    props,
    buildings: WORLD_BUILDINGS,
    plotCoords,
    plotByCoord,
    lotBounds,
    spawnX: 12.5,
    spawnY: 7.0,
  };
}

export const BIOME_INFO: Record<
  WorldBiome,
  { name: string; subtitle: string; description: string; accent: string }
> = {
  classic: {
    name: 'Vale Clássico',
    subtitle: 'Equilibrado & Aconchegante',
    description:
      'Campos ensolarados, lago cristalino ao sul, cerejeiras nas margens e muito espaço para expandir sua lavoura.',
    accent: '#4d8b31',
  },
  riverland: {
    name: 'Beira-Rio Dourado',
    subtitle: 'Riacho & Ponte de Madeira',
    description:
      'Um riacho sinuoso corta o vale sul com ponte rústica de madeira, cercado por carvalhos e brisa fresca.',
    accent: '#0284c7',
  },
  blossom: {
    name: 'Bosque das Cerejeiras',
    subtitle: 'Flores Rosas & Borboletas',
    description:
      'Rodeado por cerejeiras floridas em plena primavera, arbustos de flores e um pequeno lago sereno ao sudeste.',
    accent: '#db2777',
  },
};
