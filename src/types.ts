export type CropId =
  | 'lettuce'
  | 'carrot'
  | 'wheat'
  | 'corn'
  | 'tomato'
  | 'strawberry'
  | 'pumpkin'
  | 'sunflower';

export type FishId =
  | 'river_carp'
  | 'golden_trout'
  | 'rain_catfish'
  | 'sun_perch'
  | 'crystal_salmon'
  | 'frost_sturgeon';

export type OreId = 'wood' | 'stone' | 'copper' | 'iron' | 'gold';

export type ProductId =
  | CropId
  | FishId
  | 'apple'
  | 'egg'
  | 'milk'
  | 'wool'
  | 'truffle'
  | 'honey'
  | 'flour'
  | 'animal_feed'
  | 'cheese'
  | 'butter'
  | 'bread'
  | 'honey_bread'
  | 'strawberry_pie';

export type SeasonName = 'Primavera' | 'Verão' | 'Outono' | 'Inverno';

export type GroveType = 'orchard' | 'apiary';

export type ToolType =
  | 'harvest'
  | 'water'
  | 'plant'
  | 'fertilize'
  | 'tractor'
  | 'shovel';

export type WeatherType = 'sunny' | 'rainy' | 'breezy' | 'harvest_sun';

export type AnimalType = 'chicken' | 'cow' | 'sheep' | 'pig';

export type MachineType = 'windmill' | 'dairy' | 'bakery';

export type StaffId = 'farmer' | 'harvester' | 'rancher' | 'merchant';

export type FarmerRuleMode = 'most_expensive' | 'current_season' | 'agronomist';

export interface OreStock {
  wood: number;
  stone: number;
  copper: number;
  iron: number;
  gold: number;
}

export interface SprinklerPlacement {
  id: string;
  tier: 'basic' | 'gold';
  plotId?: number; // Para Aspersor Básico (rega o canteiro + 4 adjacentes às 06:00)
  lotIndex?: number; // Para Aspersor de Ouro (rega o lote inteiro às 06:00)
}

export interface SprinklersState {
  placed: SprinklerPlacement[];
  autoFeeders: Record<AnimalType, boolean>;
}

export interface MiningProgressState {
  pickaxeLevel: number; // 1 = Pedra/Madeira, 2 = Cobre, 3 = Ferro, 4 = Ouro
  maxDepthUnlocked: number; // 1 = Raso (Cobre), 2 = Médio (Ferro), 3 = Profundo (Ouro)
  totalExpeditions: number;
  totalOresMined: number;
}

export interface FishingStatsState {
  totalCaught: number;
  bestFishId?: FishId | null;
  caughtBySpecies: Partial<Record<FishId, number>>;
}

export interface WorkerRulesState {
  farmerMode: FarmerRuleMode;
  harvesterMinStock: {
    flour: number;
    animal_feed: number;
  };
  merchantProtectOrders: boolean;
}

export interface UnlockedBuildingsState {
  fieldCabin: boolean; // Cabana do Campo (exigida para Tonho)
  commercialOffice: boolean; // Escritório Comercial (exigido para Dona Benta)
  workbench: boolean;
  mineEntrance: boolean;
  fishingPier: boolean;
}

export interface FishDef {
  id: FishId;
  name: string;
  baseSellPrice: number;
  difficulty: number; // 1 (calmo) a 5 (muito ágil)
  seasons: SeasonName[];
  weathers: WeatherType[];
  xpReward: number;
  color: string;
  description: string;
}

export interface CropDef {
  id: CropId;
  name: string;
  seedPrice: number;
  baseSellPrice: number;
  growthDays: number; // Dias regados necessários até a primeira colheita (Estilo Stardew Valley)
  regrowDays?: number; // Para plantas contínuas: dias entre novas colheitas sem replantar
  growthTimeSec: number; // Mantido para retrocompatibilidade de UI legada
  xpReward: number;
  unlockLevel: number;
  regrows?: boolean; // Tomate, Milho e Morango produzem continuamente!
  baseYield: number;
  favoredSeasons: SeasonName[];
  description: string;
  color: string;
}

export interface ProductDef {
  id: ProductId;
  name: string;
  category: 'crop' | 'animal' | 'artisan' | 'fish';
  baseSellPrice: number;
  description: string;
}

export interface PlotState {
  id: number;
  lotIndex: number; // 0 = inicial (9 canteiros), 1 = Lote Leste (+9), 2 = Lote Sul (+9), 3 = Lote Oeste (+9)
  unlocked: boolean;
  cropId: CropId | null;
  growthProgress: number; // 0 a 100 (sincronizado com daysGrown / growthDays)
  daysGrown?: number; // Dias efetivos de crescimento acumulados na virada da noite
  isRegrowing?: boolean; // True após a primeira colheita de cultura contínua (Tomate, Milho, Morango)
  alchemicalBoost?: boolean; // True quando recebeu Adubo Alquímico (+25% aceleração por dia)
  isWatered: boolean;
  fertilized: boolean;
  regrowCount: number;
  fertility?: number; // 50 a 125 (100 = solo equilibrado; sobe com rotação de culturas e adubo)
  lastCropId?: CropId | null; // Última semente colhida para bônus de Rotação de Safra
}

export interface AnimalPenDef {
  id: AnimalType;
  name: string;
  buildingName: string;
  animalPrice: number;
  buildPrice: number;
  productId: ProductId;
  productName: string;
  cycleTimeSec: number;
  cycleHours: number; // Horas do relógio interno para produzir
  unlockLevel: number;
  maxCapacity: number;
  description: string;
}

export interface AnimalPenState {
  id: AnimalType;
  unlocked: boolean;
  count: number;
  feedCount: number; // Unidades de ração disponíveis no cocho
  progress: number; // 0 a 100
  readyProducts: number;
}

export interface RecipeDef {
  id: string;
  machine: MachineType;
  name: string;
  outputId: ProductId;
  outputCount: number;
  ingredients: { itemId: ProductId; count: number }[];
  processTimeSec: number;
  processHours: number; // Horas do relógio interno (4-6h Moinho/Queijaria, 16h = 1 dia inteiro Padaria nobre)
  xpReward: number;
  description: string;
}

export interface MachineState {
  id: MachineType;
  name: string;
  unlocked: boolean;
  buildPrice: number;
  unlockLevel: number;
  activeRecipeId: string | null;
  progress: number; // 0 a 100
  readyOutputId: ProductId | null;
  readyCount: number;
}

export interface StaffDef {
  id: StaffId;
  name: string;
  role: string;
  hireCost: number;
  dailyWage: number;
  unlockLevel: number;
  description: string;
  specialty: string;
}

export interface StaffState {
  id: StaffId;
  hired: boolean;
  active: boolean;
  level?: number; // 1 a 5 (Treinamento do funcionário)
}

export interface GroveStationDef {
  id: GroveType;
  name: string;
  buildPrice: number;
  upgradeCostBase: number;
  upgradePrices: number[];
  productId: ProductId;
  productName: string;
  cycleTimeSec: number;
  cycleHours: number;
  unlockLevel: number;
  maxLevel: number;
  passiveBonusText: string;
  description: string;
}

export interface GroveStationState {
  id: GroveType;
  unlocked: boolean;
  level: number; // 1 a 3
  progress: number; // 0 a 100
  readyProducts: number;
}

export interface FarmerSkillsState {
  skillPoints: number;
  agronomy: number; // 0 a 5 (Mestre Agrônomo)
  artisan: number;  // 0 a 5 (Mestre Artesão & Apicultor)
  commerce: number; // 0 a 5 (Magnata do Vale)
}

export interface WeeklyFinanceState {
  weekEarned: number;
  weekOrdersDelivered: number;
  weeklyGoalCoins: number;
  lastWeekReport?: {
    weekNumber: number;
    earned: number;
    taxPaid: number;
    goalMet: boolean;
    goalBonus: number;
    bonusCoins?: number;
  } | null;
}

export interface DailyOrder {
  id: string;
  clientName: string;
  clientTitle: string;
  requirements: { itemId: ProductId; count: number }[];
  coinReward: number;
  xpReward: number;
  fertilizerBonus: number;
  completed: boolean;
  weekNumber?: number;
  deadlineDay?: number; // Dia do Domingo limite da semana (ex: Dia 7, 14, 21, 28...)
  isVip?: boolean; // Contrato Especial VIP de Alta Reputação
  reputationGain?: number;
}

export interface FloatingTextItem {
  id: string;
  text: string;
  subtext?: string;
  x: number; // % ou px
  y: number;
  color: 'amber' | 'emerald' | 'sky' | 'rose';
}

export type WorldBiome = 'classic' | 'riverland' | 'blossom';

export interface WorldConfig {
  farmName: string;
  farmerName: string;
  biome: WorldBiome;
  seed: number;
  shirtColor: string;
  overallColor: string;
  hatColor?: string;
  skinColor?: string;
  wallColor?: string;
  roofColor?: string;
  fenceColor?: string;
}

export interface SaveSlotMeta {
  slotId: string;
  farmName: string;
  farmerName: string;
  day: number;
  month: number;
  level: number;
  coins: number;
  biome: WorldBiome;
  savedAt: string; // ISO string
  isAutoSave?: boolean;
  state: GameState;
}

export type CharacterActionType =
  | 'idle'
  | 'walk'
  | 'plant'
  | 'water'
  | 'harvest'
  | 'fertilize'
  | 'feed'
  | 'sell'
  | 'build';

export interface PlotActionEffect {
  id: string;
  tx: number;
  ty: number;
  type: 'plant' | 'water' | 'harvest' | 'fertilize' | 'feed' | 'sell' | 'build';
  createdAt: number; // performance.now() / 1000
  duration: number;
  label?: string;
}

export interface ConstructionAnimEvent {
  id: string;
  targetId: string;
  tx: number;
  ty: number;
  w: number;
  h: number;
  label: string;
  startedAt: number; // performance.now() / 1000
  duration: number;
}

export interface TravelingMerchantOffer {
  id: string;
  kind: 'rare_seed' | 'alchemical_fertilizer' | 'urgent_buy';
  title: string;
  description: string;
  cropId?: CropId;
  productId?: ProductId;
  quantity: number;
  priceCoins: number;
  purchased: boolean;
}

export interface TravelingMerchantEvent {
  active: boolean;
  spawnedDay: number;
  remainingSec: number; // 60 segundos reais
  tx: number;
  ty: number;
  w: number;
  h: number;
  offers: TravelingMerchantOffer[];
}

export interface FieldCrowEvent {
  id: string;
  plotId: number;
  tx: number;
  ty: number;
  remainingSec: number; // 18 segundos reais
  maxSec: number;
}

export interface DynamicEventsState {
  merchant: TravelingMerchantEvent | null;
  crows: FieldCrowEvent[];
  lastMerchantDaySpawned: number;
  crowsScaredTotal: number;
  alchemicalFertilizerCharges?: number; // Cargas de Adubo Alquímico (+50% fertilidade e +25% velocidade em dias)
  hasScarecrow?: boolean; // Quando comprado, expulsa todos os corvos e impede que voltem
}

export interface GameState {
  saveSlotId?: string;
  world: WorldConfig;
  coins: number;
  xp: number;
  level: number;
  day: number;
  hour: number; // 0.0 a 24.0 (ciclo completo de 24h em 300 segundos reais)
  hoursAwake?: number; // Horas seguidas sem dormir (>24h deixa o personagem progressivamente mais lento)
  weather: WeatherType;
  gameSpeed: 1 | 2 | 5; // Mantido sempre em 1 no relógio fixo de 5 minutos
  selectedTool: ToolType;
  selectedSeed: CropId;
  fertilizerStock: number;
  barnLevel: number; // 1 a 5 (MAX_BARN_LEVEL = 5)
  barnCapacity: number;
  siloCapacity?: number;
  wateringCanLevel: number;
  sickleLevel: number;
  tractorLevel: number;
  hasScarecrow?: boolean;
  unlockedLots: number; // 1 a 4 (9, 18, 27, 36 canteiros)
  seeds: Record<CropId, number>;
  inventory: Record<ProductId, number>;
  marketMultipliers: Record<ProductId, number>;
  featuredFairItems: ProductId[];
  plots: PlotState[];
  animalPens: Record<AnimalType, AnimalPenState>;
  machines: Record<MachineType, MachineState>;
  staff: Record<StaffId, StaffState>;
  orders: DailyOrder[];
  groves?: Record<GroveType, GroveStationState>;
  farmerSkills?: FarmerSkillsState;
  clientReputation?: Record<string, number>;
  qualityStock?: Partial<Record<ProductId, { silver: number; gold: number }>>;
  weeklyFinance?: WeeklyFinanceState;
  dynamicEvents?: DynamicEventsState;
  // Novos sistemas estruturais de progressão (com migração retrocompatível)
  ores?: OreStock;
  fishInventory?: Record<FishId, number>;
  sprinklers?: SprinklersState;
  miningProgress?: MiningProgressState;
  fishingStats?: FishingStatsState;
  workerRules?: WorkerRulesState;
  unlockedBuildings?: UnlockedBuildingsState;
  sundayFair?: {
    lastFairDay: number;
    boughtOfferIds: string[];
    totalFairSales: number;
  };
  stats: {
    totalHarvested: number;
    totalEarned: number;
    ordersCompleted: number;
    vipOrdersCompleted?: number;
    goldHarvests?: number;
    silverHarvests?: number;
  };
}

// Constantes do Relógio Fixo de 24 Horas por Dia (00:00 -> 24:00 = 24h em 300s reais)
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 24;
export const REAL_SECONDS_PER_DAY = 300; // 5 minutos exatos por dia de 24h
export const GAME_HOURS_PER_REAL_SECOND = DAY_END_HOUR / REAL_SECONDS_PER_DAY; // 24 / 300 = 0.08 h/s (4.8 min/s)

export function getPlayerFatigueSpeedMultiplier(hoursAwake = 0): number {
  if (hoursAwake <= 24) return 1;
  const overtime = hoursAwake - 24;
  return Math.max(0.25, Number((1 - overtime * 0.055).toFixed(2)));
}

export const SCARECROW_PRICE = 240;
export const MAX_BARN_LEVEL = 5;
export const MAX_STAFF_LEVEL = 5;
export const MAX_SKILL_LEVEL = 5;

export const ORE_DEFS: Record<
  OreId,
  { id: OreId; name: string; color: string; accent: string; description: string }
> = {
  wood: {
    id: 'wood',
    name: 'Madeira de Lei',
    color: '#9a5824',
    accent: '#deb06d',
    description: 'Usada em Auto-Alimentadores de Curral e estruturas rurais.',
  },
  stone: {
    id: 'stone',
    name: 'Pedra Bruta',
    color: '#64748b',
    accent: '#cbd5e1',
    description: 'Extraída na Pedreira para alicerces e melhorias da Mina.',
  },
  copper: {
    id: 'copper',
    name: 'Minério de Cobre',
    color: '#c2410c',
    accent: '#fb923c',
    description: 'Essencial para Aspersores Básicos e a Cabana do Campo do Tonho.',
  },
  iron: {
    id: 'iron',
    name: 'Minério de Ferro',
    color: '#475569',
    accent: '#e2e8f0',
    description: 'Obrigatório para Aspersores, Auto-Alimentadores e contratar o Chico.',
  },
  gold: {
    id: 'gold',
    name: 'Minério de Ouro',
    color: '#ca8a04',
    accent: '#fef08a',
    description: 'Metal nobre das galerias profundas para Aspersores de Ouro, Marina e Escritório Comercial.',
  },
};

export const FISH_DEFS: Record<FishId, FishDef> = {
  river_carp: {
    id: 'river_carp',
    name: 'Carpa do Vale',
    baseSellPrice: 55,
    difficulty: 1,
    seasons: ['Primavera', 'Verão', 'Outono', 'Inverno'],
    weathers: ['sunny', 'breezy', 'harvest_sun', 'rainy'],
    xpReward: 22,
    color: '#f97316',
    description: 'Peixe dócil encontrado o ano inteiro nas águas calmas do píer.',
  },
  golden_trout: {
    id: 'golden_trout',
    name: 'Truta Dourada',
    baseSellPrice: 95,
    difficulty: 2,
    seasons: ['Primavera', 'Outono'],
    weathers: ['sunny', 'breezy', 'harvest_sun'],
    xpReward: 34,
    color: '#eab308',
    description: 'Prefere manhãs ensolaradas de Primavera e Outono. Muito apreciada na vila.',
  },
  rain_catfish: {
    id: 'rain_catfish',
    name: 'Bagre da Chuva',
    baseSellPrice: 145,
    difficulty: 3,
    seasons: ['Primavera', 'Verão', 'Outono'],
    weathers: ['rainy'],
    xpReward: 48,
    color: '#3b82f6',
    description: 'Só morde o anzol em dias de Chuva Fértil! Forte e valioso.',
  },
  sun_perch: {
    id: 'sun_perch',
    name: 'Perca Solar',
    baseSellPrice: 125,
    difficulty: 3,
    seasons: ['Verão', 'Primavera'],
    weathers: ['sunny', 'harvest_sun'],
    xpReward: 42,
    color: '#f59e0b',
    description: 'Brilha sob o sol forte do Verão e em dias de Sol de Safra.',
  },
  crystal_salmon: {
    id: 'crystal_salmon',
    name: 'Salmão Cristalino',
    baseSellPrice: 165,
    difficulty: 4,
    seasons: ['Outono', 'Inverno'],
    weathers: ['sunny', 'breezy', 'rainy', 'harvest_sun'],
    xpReward: 56,
    color: '#ec4899',
    description: 'Peixe veloz que sobe o rio nas águas frias de Outono e Inverno.',
  },
  frost_sturgeon: {
    id: 'frost_sturgeon',
    name: 'Esturjão Real',
    baseSellPrice: 240,
    difficulty: 5,
    seasons: ['Inverno', 'Outono', 'Primavera'],
    weathers: ['rainy', 'breezy', 'harvest_sun'],
    xpReward: 85,
    color: '#06b6d4',
    description: 'Peixe lendário do Vale Verde! Exige reflexos afiados na barra de pesca.',
  },
};

export const CRAFTING_COSTS = {
  basicSprinkler: { coins: 120, copper: 4, iron: 2 },
  goldSprinkler: { coins: 380, iron: 5, gold: 4 },
  autoFeeder: { coins: 260, iron: 5, wood: 8 },
  fieldCabin: { coins: 350, copper: 8, iron: 5, stone: 6 },
  commercialOffice: { coins: 950, gold: 8, iron: 6, wood: 10 },
};

export const PICKAXE_UPGRADES = [
  { level: 1, name: 'Picareta de Pedra', coins: 0, copper: 0, iron: 0, gold: 0, desc: 'Alcança Galerias Rasas (Pedra, Madeira e Cobre).' },
  { level: 2, name: 'Picareta de Cobre', coins: 260, copper: 8, iron: 0, gold: 0, desc: 'Abre Veios de Ferro (Nível 6–12) e +30% minérios.' },
  { level: 3, name: 'Picareta de Ferro', coins: 580, copper: 4, iron: 10, gold: 0, desc: 'Abre Câmara Dourada (Nível 13–20) e +60% minérios.' },
  { level: 4, name: 'Picareta de Ouro Mestre', coins: 1200, copper: 0, iron: 6, gold: 10, desc: 'Rendimento máximo (2x minérios) em qualquer profundidade!' },
];

export interface StorageLevelDef {
  level: number;
  name: string;
  subtitle: string;
  barnCapacity: number;
  siloCapacity: number;
  upgradeCost: number;
  unlockFarmLevel: number;
  architectureDesc: string;
}

export const STORAGE_LEVELS: Record<number, StorageLevelDef> = {
  1: {
    level: 1,
    name: 'Celeiro Rústico & Barril de Silo',
    subtitle: 'Estrutura Inicial Compacta',
    barnCapacity: 40,
    siloCapacity: 35,
    upgradeCost: 0,
    unlockFarmLevel: 1,
    architectureDesc: 'Galpão simples de madeira com 3 bancadas e barril externo para insumos.',
  },
  2: {
    level: 2,
    name: 'Celeiro de Pinho & Torre de Silo',
    subtitle: '1ª Expansão Estrutural',
    barnCapacity: 75,
    siloCapacity: 60,
    upgradeCost: 320,
    unlockFarmLevel: 1,
    architectureDesc: 'Adiciona a primeira torre cilíndrica do Silo com visor de nível e reforça as prateleiras.',
  },
  3: {
    level: 3,
    name: 'Armazém Colonial & Silo Galvanizado',
    subtitle: '2ª Expansão Estrutural',
    barnCapacity: 120,
    siloCapacity: 90,
    upgradeCost: 680,
    unlockFarmLevel: 2,
    architectureDesc: 'Silo metálico de alta vedação contra umidade e mezanino extra para queijos e pães.',
  },
  4: {
    level: 4,
    name: 'Grande Celeiro & Silo Gêmeo',
    subtitle: '3ª Expansão Estrutural',
    barnCapacity: 170,
    siloCapacity: 125,
    upgradeCost: 1250,
    unlockFarmLevel: 3,
    architectureDesc: 'Duas torres de silo interligadas e câmara fria dedicada para laticínios e trufas.',
  },
  5: {
    level: 5,
    name: 'Complexo Imperial Vale Verde (Máx)',
    subtitle: 'Expansão Física Máxima da Fazenda',
    barnCapacity: 230,
    siloCapacity: 165,
    upgradeCost: 2100,
    unlockFarmLevel: 4,
    architectureDesc: 'Capacidade máxima absoluta do terreno: galpão mestre de 3 andares e silo duplo imperial.',
  },
};

export function getStorageLevelDef(level: number): StorageLevelDef {
  const clamped = Math.max(1, Math.min(MAX_BARN_LEVEL, Math.floor(level || 1)));
  return STORAGE_LEVELS[clamped];
}

export function getBarnOccupancy(inventory: Record<ProductId, number>): number {
  return (Object.keys(inventory) as ProductId[]).reduce(
    (sum, key) => (key === 'animal_feed' ? sum : sum + (inventory[key] || 0)),
    0
  );
}

export function getSiloOccupancy(state: {
  seeds: Record<CropId, number>;
  fertilizerStock: number;
  inventory: Record<ProductId, number>;
}): {
  total: number;
  seedsTotal: number;
  feedTotal: number;
  fertilizerTotal: number;
  grainsInBarn: number;
} {
  const seedsTotal = (Object.keys(state.seeds) as CropId[]).reduce(
    (sum, k) => sum + (state.seeds[k] || 0),
    0
  );
  const feedTotal = state.inventory.animal_feed || 0;
  const fertilizerTotal = state.fertilizerStock || 0;
  const grainsInBarn = (state.inventory.wheat || 0) + (state.inventory.corn || 0);
  return {
    total: seedsTotal + feedTotal + fertilizerTotal,
    seedsTotal,
    feedTotal,
    fertilizerTotal,
    grainsInBarn,
  };
}

// ============================================================================
// CULTURAS COM CRESCIMENTO EM DIAS (AVANÇA NA VIRADA DA NOITE SE REGADO!)
// Trigo: 3d | Cenoura: 4d | Tomate: 6d (rebrota 3d) | Milho: 7d (rebrota 3d)
// Morango: 8d (rebrota 4d) | Abóbora: 10d
// ============================================================================
export const CROPS: Record<CropId, CropDef> = {
  lettuce: {
    id: 'lettuce',
    name: 'Alface Crespa',
    seedPrice: 8,
    baseSellPrice: 24,
    growthDays: 2,
    growthTimeSec: 600,
    xpReward: 16,
    unlockLevel: 1,
    baseYield: 1,
    favoredSeasons: ['Primavera', 'Outono'],
    description: '2 dias regados. Hortaliça rápida para caixa inicial na Primavera e Outono.',
    color: '#4ade80',
  },
  wheat: {
    id: 'wheat',
    name: 'Trigo Dourado',
    seedPrice: 20,
    baseSellPrice: 60,
    growthDays: 3,
    growthTimeSec: 900,
    xpReward: 28,
    unlockLevel: 1,
    baseYield: 1,
    favoredSeasons: ['Verão', 'Outono'],
    description: '3 dias regados. Essencial para moer Farinha e Ração no Moinho.',
    color: '#facc15',
  },
  carrot: {
    id: 'carrot',
    name: 'Cenoura Doce',
    seedPrice: 16,
    baseSellPrice: 48,
    growthDays: 4,
    growthTimeSec: 1200,
    xpReward: 26,
    unlockLevel: 1,
    baseYield: 1,
    favoredSeasons: ['Primavera', 'Inverno'],
    description: '4 dias regados. Cresce forte na Primavera e resiste ao frio do Inverno.',
    color: '#fb923c',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomate Rubi',
    seedPrice: 52,
    baseSellPrice: 82,
    growthDays: 6,
    regrowDays: 3,
    growthTimeSec: 1800,
    xpReward: 48,
    unlockLevel: 2,
    regrows: true,
    baseYield: 2,
    favoredSeasons: ['Verão', 'Outono'],
    description: '6 dias (contínua: produz novamente a cada 3 dias sem replantar!).',
    color: '#ef4444',
  },
  corn: {
    id: 'corn',
    name: 'Milho Verde',
    seedPrice: 42,
    baseSellPrice: 92,
    growthDays: 7,
    regrowDays: 3,
    growthTimeSec: 2100,
    xpReward: 44,
    unlockLevel: 2,
    regrows: true,
    baseYield: 1,
    favoredSeasons: ['Verão', 'Primavera'],
    description: '7 dias (contínua: rebrota a cada 3 dias sem replantar!). Rende Ração Premium.',
    color: '#eab308',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Morango Silvestre',
    seedPrice: 80,
    baseSellPrice: 138,
    growthDays: 8,
    regrowDays: 4,
    growthTimeSec: 2400,
    xpReward: 65,
    unlockLevel: 3,
    regrows: true,
    baseYield: 2,
    favoredSeasons: ['Primavera', 'Inverno'],
    description: '8 dias (contínua: produz novamente a cada 4 dias sem replantar!).',
    color: '#f43f5e',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Abóbora Imperial',
    seedPrice: 115,
    baseSellPrice: 340,
    growthDays: 10,
    growthTimeSec: 3000,
    xpReward: 110,
    unlockLevel: 4,
    baseYield: 1,
    favoredSeasons: ['Outono', 'Inverno'],
    description: '10 dias regados. Safra nobre de ciclo longo com altíssimo lucro no Outono.',
    color: '#ea580c',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Girassol Solar',
    seedPrice: 150,
    baseSellPrice: 440,
    growthDays: 8,
    growthTimeSec: 2400,
    xpReward: 130,
    unlockLevel: 5,
    baseYield: 1,
    favoredSeasons: ['Verão', 'Primavera'],
    description: '8 dias regados. Flor de prestígio muito valorizada na Feira de Domingo.',
    color: '#f59e0b',
  },
};

export const PRODUCTS: Record<ProductId, ProductDef> = {
  lettuce: { id: 'lettuce', name: 'Alface Crespa', category: 'crop', baseSellPrice: 24, description: 'Folhas frescas colhidas na horta.' },
  carrot: { id: 'carrot', name: 'Cenoura Doce', category: 'crop', baseSellPrice: 48, description: 'Cenoura laranja recém-colhida.' },
  wheat: { id: 'wheat', name: 'Trigo Dourado', category: 'crop', baseSellPrice: 60, description: 'Feixe de trigo pronto para venda ou moagem.' },
  corn: { id: 'corn', name: 'Milho Verde', category: 'crop', baseSellPrice: 92, description: 'Espiga de milho suculenta.' },
  tomato: { id: 'tomato', name: 'Tomate Rubi', category: 'crop', baseSellPrice: 82, description: 'Tomates vermelhos maduros.' },
  strawberry: { id: 'strawberry', name: 'Morango Silvestre', category: 'crop', baseSellPrice: 138, description: 'Morangos doces e perfumados.' },
  pumpkin: { id: 'pumpkin', name: 'Abóbora Imperial', category: 'crop', baseSellPrice: 340, description: 'Abóbora gigante premiada.' },
  sunflower: { id: 'sunflower', name: 'Girassol Solar', category: 'crop', baseSellPrice: 440, description: 'Girassol dourado de exportação.' },
  apple: { id: 'apple', name: 'Maçã Dourada', category: 'crop', baseSellPrice: 95, description: 'Fruta crocante e aromática colhida nas árvores do Pomar.' },

  // Peixes do Rio (Píer de Pesca)
  river_carp: { id: 'river_carp', name: 'Carpa do Vale', category: 'fish', baseSellPrice: 55, description: 'Peixe fresco pescado no píer do rio.' },
  golden_trout: { id: 'golden_trout', name: 'Truta Dourada', category: 'fish', baseSellPrice: 95, description: 'Truta brilhante da Primavera e Outono.' },
  rain_catfish: { id: 'rain_catfish', name: 'Bagre da Chuva', category: 'fish', baseSellPrice: 145, description: 'Pescado exclusivamente sob Chuva Fértil.' },
  sun_perch: { id: 'sun_perch', name: 'Perca Solar', category: 'fish', baseSellPrice: 125, description: 'Peixe dourado que surge em dias de sol quente.' },
  crystal_salmon: { id: 'crystal_salmon', name: 'Salmão Cristalino', category: 'fish', baseSellPrice: 165, description: 'Salmão nobre das águas frias de Outono e Inverno.' },
  frost_sturgeon: { id: 'frost_sturgeon', name: 'Esturjão Real', category: 'fish', baseSellPrice: 240, description: 'Raridade lendária pescada no rio do Vale Verde.' },

  // Produtos Animais & Apiário
  egg: { id: 'egg', name: 'Ovos Caipiras', category: 'animal', baseSellPrice: 65, description: 'Cesta de ovos frescos do galinheiro.' },
  milk: { id: 'milk', name: 'Leite Fresco', category: 'animal', baseSellPrice: 120, description: 'Galão de leite puro do estábulo.' },
  wool: { id: 'wool', name: 'Lã Macia', category: 'animal', baseSellPrice: 175, description: 'Fardo de lã nobre das ovelhas.' },
  truffle: { id: 'truffle', name: 'Trufa Negra', category: 'animal', baseSellPrice: 290, description: 'Iguaria rara encontrada pelos porcos.' },
  honey: { id: 'honey', name: 'Mel Silvestre', category: 'animal', baseSellPrice: 165, description: 'Pote de mel puro produzido pelas abelhas do Apiário Real.' },

  // Produtos Artesanais (Moinho, Queijaria e Padaria)
  flour: { id: 'flour', name: 'Farinha de Trigo', category: 'artisan', baseSellPrice: 135, description: 'Farinha fina moída no Moinho de Vento.' },
  animal_feed: { id: 'animal_feed', name: 'Ração Nutritiva', category: 'artisan', baseSellPrice: 40, description: 'Alimento completo para manter os animais produzindo.' },
  cheese: { id: 'cheese', name: 'Queijo Maturado', category: 'artisan', baseSellPrice: 290, description: 'Roda de queijo artesanal da Queijaria.' },
  butter: { id: 'butter', name: 'Manteiga da Fazenda', category: 'artisan', baseSellPrice: 245, description: 'Manteiga cremosa batida na Queijaria.' },
  bread: { id: 'bread', name: 'Pão Caseiro Quentinho', category: 'artisan', baseSellPrice: 350, description: 'Pão rústico assado na Padaria com Farinha e Ovos.' },
  honey_bread: { id: 'honey_bread', name: 'Pão de Mel Real', category: 'artisan', baseSellPrice: 540, description: 'Iguaria nobre de 1 dia inteiro na Padaria (Farinha, Ovos e Mel).' },
  strawberry_pie: { id: 'strawberry_pie', name: 'Torta Real de Morango', category: 'artisan', baseSellPrice: 720, description: 'A joia gastronômica de 1 dia inteiro na Padaria (Farinha, Ovos, Leite e Morango).' },
};

export const GROVE_DEFS: Record<GroveType, GroveStationDef> = {
  orchard: {
    id: 'orchard',
    name: 'Pomar de Macieiras',
    buildPrice: 320,
    upgradeCostBase: 420,
    upgradePrices: [320, 420, 680],
    productId: 'apple',
    productName: 'Maçã Dourada',
    cycleTimeSec: 150,
    cycleHours: 12,
    unlockLevel: 1,
    maxLevel: 3,
    passiveBonusText: 'Produz Maçãs Douradas continuamente a cada 12h sem consumir sementes.',
    description: 'Bosque de macieiras selecionadas no mapa 2D que frutificam continuamente.',
  },
  apiary: {
    id: 'apiary',
    name: 'Apiário Real',
    buildPrice: 440,
    upgradeCostBase: 540,
    upgradePrices: [440, 540, 860],
    productId: 'honey',
    productName: 'Mel Silvestre',
    cycleTimeSec: 180,
    cycleHours: 14,
    unlockLevel: 2,
    maxLevel: 3,
    passiveBonusText: 'Polinização Ativa: regenera fertilidade do solo e eleva qualidade ★ na horta!',
    description: 'Colmeias reais cujas abelhas polinizam os canteiros e produzem Mel Silvestre para a Padaria.',
  },
};

export const ANIMAL_PENS: Record<AnimalType, AnimalPenDef> = {
  chicken: {
    id: 'chicken',
    name: 'Galinha Caipira',
    buildingName: 'Galinheiro',
    animalPrice: 90,
    buildPrice: 160,
    productId: 'egg',
    productName: 'Ovos Caipiras',
    cycleTimeSec: 112,
    cycleHours: 6,
    unlockLevel: 1,
    maxCapacity: 4,
    description: 'Produz Ovos Caipiras a cada 6h do jogo quando alimentada com Ração.',
  },
  cow: {
    id: 'cow',
    name: 'Vaca Leiteira',
    buildingName: 'Estábulo',
    animalPrice: 220,
    buildPrice: 380,
    productId: 'milk',
    productName: 'Leite Fresco',
    cycleTimeSec: 150,
    cycleHours: 8,
    unlockLevel: 2,
    maxCapacity: 4,
    description: 'Fornece Leite Fresco a cada 8h, essencial para a Queijaria e Padaria.',
  },
  sheep: {
    id: 'sheep',
    name: 'Ovelha Lanuda',
    buildingName: 'Aprisco',
    animalPrice: 340,
    buildPrice: 550,
    productId: 'wool',
    productName: 'Lã Macia',
    cycleTimeSec: 188,
    cycleHours: 10,
    unlockLevel: 3,
    maxCapacity: 4,
    description: 'Produz fardos de Lã Macia a cada 10h, valorizados na Feira Semanal.',
  },
  pig: {
    id: 'pig',
    name: 'Porco Farejador',
    buildingName: 'Chiqueiro Gourmet',
    animalPrice: 520,
    buildPrice: 850,
    productId: 'truffle',
    productName: 'Trufa Negra',
    cycleTimeSec: 225,
    cycleHours: 12,
    unlockLevel: 4,
    maxCapacity: 4,
    description: 'Encontra Trufas Negras raras a cada 12h que rendem fortunas no mercado.',
  },
};

// Tempo das Usinas baseado no relógio do jogo:
// Moinho & Queijaria: 4 a 6 horas internas (coloca de manhã, recolhe à tarde!)
// Padaria: 1 dia inteiro (16h) para receitas nobres (Torta Real / Pão de Mel Real)
export const RECIPES: RecipeDef[] = [
  {
    id: 'mill_flour',
    machine: 'windmill',
    name: 'Moer Farinha de Trigo',
    outputId: 'flour',
    outputCount: 1,
    ingredients: [{ itemId: 'wheat', count: 2 }],
    processHours: 5,
    processTimeSec: 94,
    xpReward: 30,
    description: '5h do jogo: transforma 2 Trigos em 1 saco de Farinha de Trigo fina.',
  },
  {
    id: 'mill_feed_wheat',
    machine: 'windmill',
    name: 'Preparar Ração (Trigo)',
    outputId: 'animal_feed',
    outputCount: 3,
    ingredients: [{ itemId: 'wheat', count: 1 }],
    processHours: 4,
    processTimeSec: 75,
    xpReward: 18,
    description: '4h do jogo: produz 3 pacotes de Ração Nutritiva a partir de 1 Trigo.',
  },
  {
    id: 'mill_feed_corn',
    machine: 'windmill',
    name: 'Ração Premium (Milho)',
    outputId: 'animal_feed',
    outputCount: 5,
    ingredients: [{ itemId: 'corn', count: 1 }],
    processHours: 4,
    processTimeSec: 75,
    xpReward: 25,
    description: '4h do jogo: produz 5 pacotes de Ração Nutritiva a partir de 1 Milho Verde.',
  },
  {
    id: 'dairy_cheese',
    machine: 'dairy',
    name: 'Maturar Queijo Artesanal',
    outputId: 'cheese',
    outputCount: 1,
    ingredients: [{ itemId: 'milk', count: 2 }],
    processHours: 6,
    processTimeSec: 112,
    xpReward: 48,
    description: '6h do jogo: transforma 2 galões de Leite Fresco em 1 Queijo Maturado.',
  },
  {
    id: 'dairy_butter',
    machine: 'dairy',
    name: 'Bater Manteiga Cremosa',
    outputId: 'butter',
    outputCount: 1,
    ingredients: [{ itemId: 'milk', count: 1 }],
    processHours: 5,
    processTimeSec: 94,
    xpReward: 32,
    description: '5h do jogo: transforma 1 Leite Fresco em Manteiga da Fazenda.',
  },
  {
    id: 'bakery_bread',
    machine: 'bakery',
    name: 'Assar Pão Caseiro',
    outputId: 'bread',
    outputCount: 1,
    ingredients: [
      { itemId: 'flour', count: 1 },
      { itemId: 'egg', count: 1 },
    ],
    processHours: 6,
    processTimeSec: 112,
    xpReward: 65,
    description: '6h do jogo: combina Farinha e Ovos Caipiras em um Pão Caseiro quentinho.',
  },
  {
    id: 'bakery_honey_bread',
    machine: 'bakery',
    name: 'Assar Pão de Mel Real',
    outputId: 'honey_bread',
    outputCount: 1,
    ingredients: [
      { itemId: 'flour', count: 1 },
      { itemId: 'egg', count: 1 },
      { itemId: 'honey', count: 1 },
    ],
    processHours: 16,
    processTimeSec: 300,
    xpReward: 95,
    description: '1 dia inteiro (16h): receita nobre combinando Farinha, Ovos e Mel Silvestre.',
  },
  {
    id: 'bakery_pie',
    machine: 'bakery',
    name: 'Assar Torta Real de Morango',
    outputId: 'strawberry_pie',
    outputCount: 1,
    ingredients: [
      { itemId: 'flour', count: 1 },
      { itemId: 'egg', count: 1 },
      { itemId: 'milk', count: 1 },
      { itemId: 'strawberry', count: 2 },
    ],
    processHours: 16,
    processTimeSec: 300,
    xpReward: 120,
    description: '1 dia inteiro (16h): joia gastronômica com Farinha, Ovos, Leite e Morangos.',
  },
];

export const STAFF_MEMBERS: Record<StaffId, StaffDef> = {
  farmer: {
    id: 'farmer',
    name: 'Tonho Lavrador',
    role: 'Mestre de Plantio & Colheita',
    hireCost: 320,
    dailyWage: 35,
    unlockLevel: 1,
    specialty: 'No Nv. 1 planta e colhe automaticamente (NÃO rega — combine com Aspersores!). Possui 3 modos de plantio.',
    description: 'Exige construir a Cabana do Campo (Cobre + Ferro) e ter colhido 60 culturas manualmente.',
  },
  rancher: {
    id: 'rancher',
    name: 'Chico Pastoreio',
    role: 'Cuidador de Animais',
    hireCost: 450,
    dailyWage: 45,
    unlockLevel: 2,
    specialty: 'Abastece os cochos com ração do Silo e recolhe Ovos, Leite, Lã e Trufas automaticamente.',
    description: 'Exige 2 currais ativos, 6 Minérios de Ferro e 2 corações de reputação na vila.',
  },
  harvester: {
    id: 'harvester',
    name: 'Marina Mão-na-Massa',
    role: 'Mestre de Produção Artesanal',
    hireCost: 620,
    dailyWage: 50,
    unlockLevel: 2,
    specialty: 'Opera Moinho, Queijaria e Padaria respeitando o Estoque Mínimo de Segurança de Farinha e Ração.',
    description: 'Exige as 3 usinas construídas, 6 Minérios de Ouro e 3 corações de reputação na vila.',
  },
  merchant: {
    id: 'merchant',
    name: 'Dona Benta Feirante',
    role: 'Gerente Comercial',
    hireCost: 850,
    dailyWage: 65,
    unlockLevel: 3,
    specialty: 'Vende excedentes com bônus de negociação protegendo itens reservados para Encomendas e Contratos VIP.',
    description: 'Exige o Escritório Comercial (Ouro) construído e 10 Contratos VIP Semanais concluídos.',
  },
};

export function getClientHearts(points: number): number {
  return Math.min(5, Math.max(1, Math.ceil((points || 1) / 2)));
}

export function getMaxVillageHearts(clientReputation?: Record<string, number>): number {
  if (!clientReputation) return 1;
  const vals = Object.values(clientReputation);
  if (vals.length === 0) return 1;
  return Math.max(...vals.map((pts) => getClientHearts(pts)));
}

export interface StaffUnlockStatus {
  canHire: boolean;
  checks: { label: string; met: boolean; currentText: string }[];
  oreCost?: Partial<OreStock>;
}

export function getStaffUnlockStatus(staffId: StaffId, state: GameState): StaffUnlockStatus {
  const ores: OreStock = state.ores || { wood: 0, stone: 0, copper: 0, iron: 0, gold: 0 };
  const unlockedBld = state.unlockedBuildings || {
    fieldCabin: false,
    commercialOffice: false,
    workbench: true,
    mineEntrance: true,
    fishingPier: true,
  };
  const maxHearts = getMaxVillageHearts(state.clientReputation);
  const activePensCount = (Object.keys(state.animalPens) as AnimalType[]).filter(
    (k) => state.animalPens[k].unlocked
  ).length;
  const unlockedMachinesCount = (['windmill', 'dairy', 'bakery'] as MachineType[]).filter(
    (k) => state.machines[k].unlocked
  ).length;
  const totalHarvested = state.stats.totalHarvested || 0;
  const vipDone = state.stats.vipOrdersCompleted || 0;

  if (staffId === 'farmer') {
    const checks = [
      {
        label: 'Construir Cabana do Campo (Oficina: 8 Cobre + 5 Ferro)',
        met: unlockedBld.fieldCabin,
        currentText: unlockedBld.fieldCabin ? 'Construída' : 'Falta construir',
      },
      {
        label: 'Colher ao menos 60 culturas manualmente',
        met: totalHarvested >= 60,
        currentText: `${Math.min(60, totalHarvested)}/60`,
      },
    ];
    return { canHire: checks.every((c) => c.met), checks };
  }

  if (staffId === 'rancher') {
    const checks = [
      {
        label: 'Ter ao menos 2 currais ativos',
        met: activePensCount >= 2,
        currentText: `${activePensCount}/2 currais`,
      },
      {
        label: '6 Minérios de Ferro da Mina (consumidos na contratação)',
        met: ores.iron >= 6,
        currentText: `${ores.iron}/6 Ferro`,
      },
      {
        label: 'Alcançar 2 Corações de Reputação na vila',
        met: maxHearts >= 2,
        currentText: `${maxHearts}/2 ❤`,
      },
    ];
    return { canHire: checks.every((c) => c.met), checks, oreCost: { iron: 6 } };
  }

  if (staffId === 'harvester') {
    const checks = [
      {
        label: 'Construir as 3 Usinas (Moinho, Queijaria e Padaria)',
        met: unlockedMachinesCount >= 3,
        currentText: `${unlockedMachinesCount}/3 usinas`,
      },
      {
        label: '6 Minérios de Ouro da Mina (consumidos na contratação)',
        met: ores.gold >= 6,
        currentText: `${ores.gold}/6 Ouro`,
      },
      {
        label: 'Alcançar 3 Corações de Reputação na vila',
        met: maxHearts >= 3,
        currentText: `${maxHearts}/3 ❤`,
      },
    ];
    return { canHire: checks.every((c) => c.met), checks, oreCost: { gold: 6 } };
  }

  // merchant (Dona Benta)
  const checks = [
    {
      label: 'Construir Escritório Comercial (Oficina: 8 Ouro + 6 Ferro)',
      met: unlockedBld.commercialOffice,
      currentText: unlockedBld.commercialOffice ? 'Construído' : 'Falta construir',
    },
    {
      label: 'Concluir 10 Contratos VIP Semanais',
      met: vipDone >= 10,
      currentText: `${Math.min(10, vipDone)}/10 VIPs`,
    },
  ];
  return { canHire: checks.every((c) => c.met), checks };
}

/**
 * Calcula todos os canteiros protegidos/regados automaticamente pelos Aspersores às 06:00.
 * - Aspersor Básico: rega o canteiro onde foi instalado + os 4 adjacentes (cima, baixo, esquerda, direita dentro do lote).
 * - Aspersor de Ouro: rega um lote inteiro (todos os canteiros daquele lote!).
 */
export function getSprinklerWateredPlotIds(sprinklers?: SprinklersState): Set<number> {
  const covered = new Set<number>();
  if (!sprinklers?.placed) return covered;

  sprinklers.placed.forEach((sp) => {
    if (sp.tier === 'basic' && typeof sp.plotId === 'number') {
      const lotStart = Math.floor(sp.plotId / 9) * 9;
      const local = sp.plotId - lotStart;
      const r = Math.floor(local / 3);
      const c = local % 3;
      covered.add(sp.plotId);
      if (r > 0) covered.add(lotStart + (r - 1) * 3 + c);
      if (r < 2) covered.add(lotStart + (r + 1) * 3 + c);
      if (c > 0) covered.add(lotStart + r * 3 + (c - 1));
      if (c < 2) covered.add(lotStart + r * 3 + (c + 1));
    } else if (sp.tier === 'gold' && typeof sp.lotIndex === 'number') {
      const lotStart = sp.lotIndex * 9;
      for (let i = 0; i < 9; i++) {
        covered.add(lotStart + i);
      }
    }
  });

  return covered;
}

/**
 * Calcula o estoque reservado por todas as encomendas semanais e contratos VIP ainda não concluídos.
 */
export function getReservedOrderQuantities(orders: DailyOrder[]): Partial<Record<ProductId, number>> {
  const reserved: Partial<Record<ProductId, number>> = {};
  orders.forEach((o) => {
    if (o.completed) return;
    o.requirements.forEach((req) => {
      reserved[req.itemId] = (reserved[req.itemId] || 0) + req.count;
    });
  });
  return reserved;
}

/**
 * Escolhe a semente para o Tonho plantar seguindo as Regras Inteligentes:
 * 1. most_expensive: semente mais cara disponível no Silo
 * 2. current_season: apenas sementes favorecidas pela Estação Atual
 * 3. agronomist: nunca repete a mesma cultura seguida no mesmo canteiro (lastCropId)
 */
export function pickSeedForFarmerRule(
  state: Pick<GameState, 'seeds' | 'level' | 'selectedSeed' | 'workerRules'>,
  plot: PlotState,
  currentSeason: SeasonName
): CropId | null {
  const mode: FarmerRuleMode = state.workerRules?.farmerMode || 'most_expensive';
  const available = (Object.keys(CROPS) as CropId[]).filter(
    (cId) => CROPS[cId].unlockLevel <= state.level && (state.seeds[cId] || 0) > 0
  );
  if (available.length === 0) return null;

  if (mode === 'current_season') {
    const seasonal = available.filter((cId) => CROPS[cId].favoredSeasons.includes(currentSeason));
    if (seasonal.length === 0) return null;
    seasonal.sort((a, b) => CROPS[b].seedPrice - CROPS[a].seedPrice);
    return seasonal[0];
  }

  if (mode === 'agronomist') {
    const rotated = available.filter((cId) => cId !== plot.lastCropId);
    if (rotated.length === 0) return null; // Nunca repete a mesma semente seguida!
    // Prioriza as da estação atual e depois as mais valiosas
    rotated.sort((a, b) => {
      const aSeas = CROPS[a].favoredSeasons.includes(currentSeason) ? 1 : 0;
      const bSeas = CROPS[b].favoredSeasons.includes(currentSeason) ? 1 : 0;
      if (bSeas !== aSeas) return bSeas - aSeas;
      return CROPS[b].seedPrice - CROPS[a].seedPrice;
    });
    return rotated[0];
  }

  // Modo padrão: 'most_expensive' (Mais Cara)
  available.sort((a, b) => CROPS[b].seedPrice - CROPS[a].seedPrice);
  return available[0];
}

/**
 * Escolhe automaticamente a melhor receita disponível para uma usina (Moinho, Queijaria ou Padaria)
 * respeitando o Estoque Mínimo de Segurança da Marina (workerRules.harvesterMinStock).
 */
export function pickAutoRecipeForMachine(
  machineType: MachineType,
  state: Pick<GameState, 'inventory' | 'seeds' | 'fertilizerStock' | 'barnLevel' | 'workerRules'>
): RecipeDef | null {
  const stDef = getStorageLevelDef(state.barnLevel);
  const barnOcc = getBarnOccupancy(state.inventory);
  const siloOcc = getSiloOccupancy(state);
  const minFlour = state.workerRules?.harvesterMinStock?.flour ?? 2;
  const minFeed = state.workerRules?.harvesterMinStock?.animal_feed ?? 5;

  const candidates = RECIPES.filter((rec) => {
    if (rec.machine !== machineType) return false;
    if (rec.outputId === 'animal_feed') {
      if (siloOcc.total + rec.outputCount > stDef.siloCapacity) return false;
    } else {
      const ingredientsInBarn = rec.ingredients.reduce(
        (sum, ing) => sum + (ing.itemId === 'animal_feed' ? 0 : ing.count),
        0
      );
      if (barnOcc - ingredientsInBarn + rec.outputCount > stDef.barnCapacity) return false;
    }

    // Respeita o Estoque Mínimo de Segurança de Farinha na Padaria!
    const respectsReserve = rec.ingredients.every((ing) => {
      const have = state.inventory[ing.itemId] || 0;
      if (ing.itemId === 'flour') {
        return have - ing.count >= minFlour;
      }
      return have >= ing.count;
    });
    return respectsReserve;
  });

  if (candidates.length === 0) return null;

  // No Moinho: se Ração ou Farinha estiver abaixo do Estoque Mínimo de Segurança, prioriza repor imediatamente!
  if (machineType === 'windmill') {
    const curFeed = state.inventory.animal_feed || 0;
    const curFlour = state.inventory.flour || 0;
    if (curFeed < minFeed) {
      const feedRec = candidates.find((c) => c.outputId === 'animal_feed');
      if (feedRec) return feedRec;
    }
    if (curFlour < minFlour) {
      const flourRec = candidates.find((c) => c.outputId === 'flour');
      if (flourRec) return flourRec;
    }
  }

  candidates.sort((a, b) => {
    const stockA = state.inventory[a.outputId] || 0;
    const stockB = state.inventory[b.outputId] || 0;
    const normA = a.outputId === 'animal_feed' ? stockA / 3 : stockA;
    const normB = b.outputId === 'animal_feed' ? stockB / 3 : stockB;
    return normA - normB;
  });

  return candidates[0];
}

export const WEATHER_INFO: Record<
  WeatherType,
  { label: string; effectText: string; badgeColor: string }
> = {
  sunny: {
    label: 'Ensolarado',
    effectText: 'Clima agradável · Trutas e Percas ativas no rio',
    badgeColor: '#f59e0b',
  },
  rainy: {
    label: 'Chuva Fértil',
    effectText: 'Rega todos os canteiros automaticamente e atrai Bagre da Chuva!',
    badgeColor: '#0284c7',
  },
  breezy: {
    label: 'Vento Fresco',
    effectText: 'Moinho e Usinas Artesanais 35% mais rápidos!',
    badgeColor: '#0d9488',
  },
  harvest_sun: {
    label: 'Sol de Safra',
    effectText: 'Reduz em 1 dia extra o tempo de crescimento de todas as plantações regadas!',
    badgeColor: '#ea580c',
  },
};

export function getXpForNextLevel(level: number): number {
  return Math.floor(120 * Math.pow(1.38, level - 1));
}

export const FARMER_SKILL_DEFS: Record<
  'agronomy' | 'artisan' | 'commerce',
  {
    id: 'agronomy' | 'artisan' | 'commerce';
    name: string;
    subtitle: string;
    maxLevel: number;
    bonusPerLevel: string;
    perLevelBonus: string;
    description: string;
  }
> = {
  agronomy: {
    id: 'agronomy',
    name: 'Mestre Agrônomo',
    subtitle: 'Solo, Estações & Colheitas Ouro',
    maxLevel: 5,
    bonusPerLevel: '+10% chance ★ Prata/Ouro e +4% Rotação de Solo/nível',
    perLevelBonus: '+10% chance de Estrela (2★/3★) e +4% bônus de Rotação de Solo por nível',
    description: 'Aprimora o manejo de fertilidade dos canteiros e multiplica safras Prata e Ouro.',
  },
  artisan: {
    id: 'artisan',
    name: 'Mestre Artesão & Apicultor',
    subtitle: 'Usinas, Pomar & Apiário Real',
    maxLevel: 5,
    bonusPerLevel: '+12% veloc. Usinas/Pomar/Apiário e +8% valor artesanal/nível',
    perLevelBonus: '+12% velocidade no Moinho, Queijaria, Padaria, Pomar e Apiário por nível',
    description: 'Acelera todas as receitas e colmeias, aumentando o lucro de Queijos, Pães, Tortas e Mel.',
  },
  commerce: {
    id: 'commerce',
    name: 'Magnata do Vale',
    subtitle: 'Contratos, Impostos & Negociação',
    maxLevel: 5,
    bonusPerLevel: '+10% moedas nas Encomendas e -12% Imposto de Domingo/nível',
    perLevelBonus: '+10% recompensa nas Encomendas Semanais e -12% na Taxa de Manutenção de Domingo por nível',
    description: 'Maximiza o retorno dos contratos semanais e reduz os custos fixos de manutenção rural.',
  },
};

export const CLIENT_PERK_DEFS: Record<
  string,
  { clientName: string; clientTitle: string; perkSummary: string; perkText: string }
> = {
  'Seu Joaquim': {
    clientName: 'Seu Joaquim',
    clientTitle: 'Quitanda da Praça',
    perkSummary: '+4% de bônus na venda de Verduras e Frutas por Coração de Reputação',
    perkText: '+4% Verduras/Frutas por ❤',
  },
  'Dona Helena': {
    clientName: 'Dona Helena',
    clientTitle: 'Pousada do Vale',
    perkSummary: '+5% de valor em Ovos, Leite, Lã, Mel e Trufas por Coração de Reputação',
    perkText: '+5% Laticínios/Mel por ❤',
  },
  'Chef Rodrigo': {
    clientName: 'Chef Rodrigo',
    clientTitle: 'Bistrô Campestre',
    perkSummary: '+5% de valor em Queijos, Peixes, Pães e Tortas por Coração de Reputação',
    perkText: '+5% Artesanais/Peixes por ❤',
  },
  'Vovó Clara': {
    clientName: 'Vovó Clara',
    clientTitle: 'Confeitaria da Vila',
    perkSummary: '+10% de XP extra em todas as entregas semanais por Coração de Reputação',
    perkText: '+10% XP Contratos por ❤',
  },
  'Mestre Bento': {
    clientName: 'Mestre Bento',
    clientTitle: 'Cooperativa Agrícola',
    perkSummary: 'Desbloqueia e valoriza o Contrato Especial VIP da Semana (+25% moedas)',
    perkText: '+25% Contrato VIP',
  },
};

export function getStaffTrainCost(staffId: StaffId, currentLevel = 1): number {
  const base = STAFF_MEMBERS[staffId].hireCost;
  return Math.round(base * 0.75 * currentLevel);
}

export function calculateWeeklyMaintenanceTax(state: GameState): number {
  const unlockedPlotsTax = state.unlockedLots * 35;
  const activePensCount = (Object.keys(state.animalPens) as AnimalType[]).filter(
    (k) => state.animalPens[k].unlocked
  ).length;
  const activeMachinesCount = (['windmill', 'dairy', 'bakery'] as MachineType[]).filter(
    (k) => state.machines[k].unlocked
  ).length;
  const grovesCount = state.groves
    ? (['orchard', 'apiary'] as GroveType[]).filter((k) => state.groves?.[k]?.unlocked).length
    : 0;
  const barnTax = (state.barnLevel - 1) * 30;

  const rawTax =
    unlockedPlotsTax +
    activePensCount * 28 +
    activeMachinesCount * 32 +
    grovesCount * 25 +
    barnTax;

  const commerceLvl = state.farmerSkills?.commerce || 0;
  const discountFactor = Math.max(0.3, 1 - commerceLvl * 0.12);
  return Math.round(rawTax * discountFactor);
}

export function rollQualityStars(params: {
  fertility?: number;
  fertilized?: boolean;
  isFavoredSeason?: boolean;
  inFavoredSeason?: boolean;
  agronomyLevel?: number;
  artisanLevel?: number;
  staffLevel?: number;
}): 1 | 2 | 3 {
  const fertBonus = Math.max(0, ((params.fertility ?? 100) - 90) * 0.006);
  const fertItemBonus = params.fertilized ? 0.22 : 0;
  const seasonBonus = params.isFavoredSeason || params.inFavoredSeason ? 0.16 : 0;
  const skillBonus =
    (params.agronomyLevel || 0) * 0.06 +
    (params.artisanLevel || 0) * 0.05 +
    Math.max(0, (params.staffLevel || 1) - 1) * 0.07;

  const totalScore = fertBonus + fertItemBonus + seasonBonus + skillBonus;
  const roll = Math.random();

  const goldChance = Math.min(0.65, 0.08 + totalScore * 0.55);
  const silverChance = Math.min(0.85, 0.24 + totalScore * 0.9);

  if (roll < goldChance) return 3;
  if (roll < silverChance) return 2;
  return 1;
}

// ============================================================================
// CONSTANTES CENTRALIZADAS DE PREÇOS, PALETAS E NAVEGAÇÃO DE MODAIS
// ============================================================================

export type GameModalTab =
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
  | 'staff'
  | 'orders'
  | 'customize'
  | 'house'
  | 'settings'
  | 'merchant'
  | 'sunday_fair'
  | 'sleep';

export type ActiveModal = GameModalTab | 'mine' | 'fishing' | 'workbench' | null;

export const WATERING_CAN_PRICES = [0, 180, 480] as const;
export const SICKLE_PRICES = [0, 220, 560] as const;
export const TRACTOR_PRICES = [650, 1400, 2800] as const;
export const LOT_PRICES = [0, 320, 750, 1500] as const;

export const WALL_COLORS = [
  { hex: '#de9747', name: 'Cedro Dourado' },
  { hex: '#d8c5a3', name: 'Creme Colonial' },
  { hex: '#8fb493', name: 'Verde Sálvia' },
  { hex: '#83a4c4', name: 'Azul Fazenda' },
  { hex: '#c87264', name: 'Terracota' },
  { hex: '#a47d55', name: 'Nogueira' },
] as const;

export const ROOF_COLORS = [
  { hex: '#bf3b21', name: 'Telha Vermelha' },
  { hex: '#2e6f56', name: 'Verde Musgo' },
  { hex: '#385682', name: 'Azul Ardósia' },
  { hex: '#634632', name: 'Castanho Rústico' },
  { hex: '#7a4264', name: 'Vinho Imperial' },
  { hex: '#434a54', name: 'Grafite Escuro' },
] as const;

export const FENCE_COLORS = [
  { hex: '#b86f30', name: 'Pinho Clássico' },
  { hex: '#e2d7c5', name: 'Branco Fazenda' },
  { hex: '#6e4726', name: 'Carvalho Escuro' },
  { hex: '#9c4332', name: 'Celeiro Vermelho' },
] as const;

export const SHIRT_COLORS = [
  { hex: '#d9483b', name: 'Vermelho Celeiro' },
  { hex: '#3b82f6', name: 'Azul Céu' },
  { hex: '#16a34a', name: 'Verde Musgo' },
  { hex: '#eab308', name: 'Amarelo Trigo' },
  { hex: '#9333ea', name: 'Roxo Uva' },
  { hex: '#ea580c', name: 'Laranja Abóbora' },
  { hex: '#ec4899', name: 'Rosa Morango' },
  { hex: '#334155', name: 'Cinza Carvão' },
] as const;

export const OVERALL_COLORS = [
  { hex: '#2d5fa8', name: 'Jeans Clássico' },
  { hex: '#1e3a8a', name: 'Índigo Escuro' },
  { hex: '#573a24', name: 'Couro Marrom' },
  { hex: '#374151', name: 'Grafite' },
  { hex: '#166534', name: 'Verde Floresta' },
  { hex: '#7c2d12', name: 'Terracota' },
] as const;

export const HAT_COLORS = [
  { hex: '#d49a42', name: 'Palha Dourada' },
  { hex: '#e5c07b', name: 'Palha Clara' },
  { hex: '#854d0e', name: 'Couro Cowboy' },
  { hex: '#451a03', name: 'Castanho Escuro' },
  { hex: '#991b1b', name: 'Feltro Carmesim' },
  { hex: '#1e40af', name: 'Azul Marinho' },
] as const;

export const SKIN_COLORS = [
  { hex: '#fde2c8', name: 'Tom 1' },
  { hex: '#f7c6a0', name: 'Tom 2' },
  { hex: '#e0a375', name: 'Tom 3' },
  { hex: '#c68252', name: 'Tom 4' },
  { hex: '#8d5524', name: 'Tom 5' },
  { hex: '#5c3818', name: 'Tom 6' },
] as const;

