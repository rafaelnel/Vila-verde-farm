import {
  CROPS,
  CropId,
  DAY_START_HOUR,
  DailyOrder,
  DynamicEventsState,
  FISH_DEFS,
  FishId,
  FishingStatsState,
  GameState,
  MAX_BARN_LEVEL,
  MiningProgressState,
  OreStock,
  PRODUCTS,
  PlotState,
  ProductId,
  SaveSlotMeta,
  SeasonName,
  SprinklersState,
  TravelingMerchantOffer,
  UnlockedBuildingsState,
  WeatherType,
  WorkerRulesState,
  WorldConfig,
  getStorageLevelDef,
} from './types';

export const STORAGE_KEY = 'fazendinha_vale_verde_world_v2';
export const SAVES_LIST_KEY = 'fazendinha_vale_verde_saves_v3';
export const LEGACY_SAVES_LIST_KEY = 'fazendinha_vale_verde_saves_list_v1';
export const ACTIVE_SLOT_KEY = 'fazendinha_vale_verde_active_slot_v1';
export const DAYS_PER_MONTH = 28; // Cada mês agrícola possui 28 dias (4 semanas / feiras)

export const DEFAULT_DYNAMIC_EVENTS: DynamicEventsState = {
  merchant: null,
  crows: [],
  lastMerchantDaySpawned: -1,
  crowsScaredTotal: 0,
  alchemicalFertilizerCharges: 0,
  hasScarecrow: false,
};

export const DEFAULT_ORES: OreStock = {
  wood: 10,
  stone: 6,
  copper: 0,
  iron: 0,
  gold: 0,
};

export const DEFAULT_FISH_INVENTORY: Record<FishId, number> = {
  river_carp: 0,
  golden_trout: 0,
  rain_catfish: 0,
  sun_perch: 0,
  crystal_salmon: 0,
  frost_sturgeon: 0,
};

export const DEFAULT_SPRINKLERS: SprinklersState = {
  placed: [],
  autoFeeders: {
    chicken: false,
    cow: false,
    sheep: false,
    pig: false,
  },
};

export const DEFAULT_MINING_PROGRESS: MiningProgressState = {
  pickaxeLevel: 1,
  maxDepthUnlocked: 1,
  totalExpeditions: 0,
  totalOresMined: 0,
};

export const DEFAULT_FISHING_STATS: FishingStatsState = {
  totalCaught: 0,
  bestFishId: null,
  caughtBySpecies: {},
};

export const DEFAULT_WORKER_RULES: WorkerRulesState = {
  farmerMode: 'most_expensive',
  harvesterMinStock: {
    flour: 2,
    animal_feed: 5,
  },
  merchantProtectOrders: true,
};

export const DEFAULT_UNLOCKED_BUILDINGS: UnlockedBuildingsState = {
  fieldCabin: false,
  commercialOffice: false,
  workbench: true,
  mineEntrance: true,
  fishingPier: true,
};

const MONTH_NAMES = [
  'Mês 1 · Primavera',
  'Mês 2 · Verão',
  'Mês 3 · Outono',
  'Mês 4 · Inverno',
];

const WEEKDAY_NAMES = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
];

const WEEKDAY_SHORTS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export function getCalendarInfo(day: number): {
  monthNumber: number;
  dayOfMonth: number;
  monthLabel: string;
  seasonName: SeasonName;
  weekNumber: number;
  dayOfWeekIndex: number; // 0 = Segunda .. 6 = Domingo
  weekdayName: string;
  weekdayShort: string;
  daysUntilSunday: number;
  sundayDeadlineDay: number;
} {
  const safeDay = Math.max(1, day);
  const monthNumber = Math.floor((safeDay - 1) / DAYS_PER_MONTH) + 1;
  const dayOfMonth = ((safeDay - 1) % DAYS_PER_MONTH) + 1;
  const seasonName = MONTH_NAMES[(monthNumber - 1) % MONTH_NAMES.length].split('· ')[1] as SeasonName;
  const weekNumber = Math.floor((safeDay - 1) / 7) + 1;
  const dayOfWeekIndex = (safeDay - 1) % 7;
  const weekdayName = WEEKDAY_NAMES[dayOfWeekIndex];
  const weekdayShort = WEEKDAY_SHORTS[dayOfWeekIndex];
  const daysUntilSunday = 6 - dayOfWeekIndex;
  const sundayDeadlineDay = weekNumber * 7;

  return {
    monthNumber,
    dayOfMonth,
    monthLabel: `Mês ${monthNumber} (${seasonName})`,
    seasonName,
    weekNumber,
    dayOfWeekIndex,
    weekdayName,
    weekdayShort,
    daysUntilSunday,
    sundayDeadlineDay,
  };
}

function migrateGameState(rawState: GameState): GameState {
  const clampedLvl = Math.max(1, Math.min(MAX_BARN_LEVEL, rawState.barnLevel || 1));
  const stDef = getStorageLevelDef(clampedLvl);
  const existingDyn = rawState.dynamicEvents;
  const hasScarecrow = Boolean(rawState.hasScarecrow ?? existingDyn?.hasScarecrow ?? false);

  const migratedFishInv: Record<FishId, number> = {
    ...DEFAULT_FISH_INVENTORY,
    ...(rawState.fishInventory || {}),
  };

  const baseInventory: Record<ProductId, number> = {
    lettuce: 0,
    carrot: 0,
    wheat: 0,
    corn: 0,
    tomato: 0,
    strawberry: 0,
    pumpkin: 0,
    sunflower: 0,
    apple: 0,
    egg: 0,
    milk: 0,
    wool: 0,
    truffle: 0,
    honey: 0,
    flour: 0,
    animal_feed: 0,
    cheese: 0,
    butter: 0,
    bread: 0,
    honey_bread: 0,
    strawberry_pie: 0,
    ...migratedFishInv,
  };

  const migratedInventory: Record<ProductId, number> = {
    ...baseInventory,
    ...(rawState.inventory || {}),
  };

  // Fonte única para peixes: state.inventory[fishId] (migra saves antigos que tinham fishInventory)
  (Object.keys(FISH_DEFS) as FishId[]).forEach((fId) => {
    const qty = Math.max(migratedFishInv[fId] || 0, migratedInventory[fId] || 0);
    migratedInventory[fId] = qty;
  });

  // Migrar canteiros antigos sem daysGrown para o novo ritmo em DIAS preservando o progresso atual!
  const migratedPlots: PlotState[] = (rawState.plots || []).map((p) => {
    if (!p.cropId) {
      return {
        ...p,
        daysGrown: 0,
        isRegrowing: false,
        alchemicalBoost: false,
      };
    }
    const cDef = CROPS[p.cropId];
    const targetDays = p.isRegrowing && cDef.regrowDays ? cDef.regrowDays : cDef.growthDays;
    const derivedDays =
      typeof p.daysGrown === 'number'
        ? p.daysGrown
        : Number((((p.growthProgress || 0) / 100) * targetDays).toFixed(2));
    return {
      ...p,
      daysGrown: derivedDays,
      isRegrowing: Boolean(p.isRegrowing),
      alchemicalBoost: Boolean(p.alchemicalBoost),
      growthProgress: Math.min(100, Math.round((derivedDays / Math.max(1, targetDays)) * 100)),
    };
  });

  const existingSprinklers = rawState.sprinklers;
  const migratedSprinklers: SprinklersState = {
    placed: Array.isArray(existingSprinklers?.placed) ? existingSprinklers.placed : [],
    autoFeeders: {
      chicken: Boolean(existingSprinklers?.autoFeeders?.chicken),
      cow: Boolean(existingSprinklers?.autoFeeders?.cow),
      sheep: Boolean(existingSprinklers?.autoFeeders?.sheep),
      pig: Boolean(existingSprinklers?.autoFeeders?.pig),
    },
  };

  const existingRules = rawState.workerRules;
  const migratedRules: WorkerRulesState = {
    farmerMode: existingRules?.farmerMode || 'most_expensive',
    harvesterMinStock: {
      flour: existingRules?.harvesterMinStock?.flour ?? 2,
      animal_feed: existingRules?.harvesterMinStock?.animal_feed ?? 5,
    },
    merchantProtectOrders: existingRules?.merchantProtectOrders ?? true,
  };

  const existingUnlocks = rawState.unlockedBuildings;
  const migratedUnlocks: UnlockedBuildingsState = {
    fieldCabin: Boolean(existingUnlocks?.fieldCabin || rawState.staff?.farmer?.hired),
    commercialOffice: Boolean(existingUnlocks?.commercialOffice || rawState.staff?.merchant?.hired),
    workbench: existingUnlocks?.workbench ?? true,
    mineEntrance: existingUnlocks?.mineEntrance ?? true,
    fishingPier: existingUnlocks?.fishingPier ?? true,
  };

  const freshMults = generateMarketMultipliers(rawState.day || 1);

  return {
    ...rawState,
    gameSpeed: 1, // Relógio fixo de 24h em 5 minutos por dia
    hour: Math.max(0, Math.min(23.95, rawState.hour ?? DAY_START_HOUR)),
    hoursAwake:
      typeof rawState.hoursAwake === 'number' && !Number.isNaN(rawState.hoursAwake)
        ? Math.max(0, rawState.hoursAwake)
        : 0,
    barnLevel: clampedLvl,
    barnCapacity: stDef.barnCapacity,
    siloCapacity: stDef.siloCapacity,
    world: { ...DEFAULT_WORLD_CONFIG, ...(rawState.world || {}) },
    inventory: migratedInventory,
    marketMultipliers: {
      ...freshMults.multipliers,
      ...(rawState.marketMultipliers || {}),
    },
    plots: migratedPlots,
    groves: rawState.groves || {
      orchard: { id: 'orchard', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
      apiary: { id: 'apiary', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
    },
    farmerSkills: rawState.farmerSkills || {
      skillPoints: Math.max(0, (rawState.level || 1) - 1),
      agronomy: 0,
      artisan: 0,
      commerce: 0,
    },
    clientReputation: rawState.clientReputation || {
      'Seu Joaquim': 2,
      'Dona Helena': 2,
      'Chef Rodrigo': 1,
      'Vovó Clara': 1,
      'Mestre Bento': 1,
    },
    qualityStock: rawState.qualityStock || {},
    weeklyFinance: rawState.weeklyFinance || {
      weekEarned: 0,
      weekOrdersDelivered: 0,
      weeklyGoalCoins: 950,
      lastWeekReport: null,
    },
    hasScarecrow,
    dynamicEvents: {
      merchant: existingDyn?.merchant ?? null,
      crows: hasScarecrow
        ? []
        : Array.isArray(existingDyn?.crows)
        ? existingDyn.crows
        : [],
      lastMerchantDaySpawned: existingDyn?.lastMerchantDaySpawned ?? -1,
      crowsScaredTotal: existingDyn?.crowsScaredTotal ?? 0,
      alchemicalFertilizerCharges: existingDyn?.alchemicalFertilizerCharges ?? 0,
      hasScarecrow,
    },
    ores: {
      ...DEFAULT_ORES,
      ...(rawState.ores || {}),
    },
    sprinklers: migratedSprinklers,
    miningProgress: {
      ...DEFAULT_MINING_PROGRESS,
      ...(rawState.miningProgress || {}),
    },
    fishingStats: {
      ...DEFAULT_FISHING_STATS,
      ...(rawState.fishingStats || {}),
      caughtBySpecies: { ...(rawState.fishingStats?.caughtBySpecies || {}) },
    },
    workerRules: migratedRules,
    unlockedBuildings: migratedUnlocks,
    stats: {
      totalHarvested: rawState.stats?.totalHarvested ?? 0,
      totalEarned: rawState.stats?.totalEarned ?? 0,
      ordersCompleted: rawState.stats?.ordersCompleted ?? 0,
      vipOrdersCompleted: rawState.stats?.vipOrdersCompleted ?? 0,
      goldHarvests: rawState.stats?.goldHarvests ?? 0,
      silverHarvests: rawState.stats?.silverHarvests ?? 0,
    },
  };
}

export function getActiveSaveSlotId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_SLOT_KEY);
  } catch {
    return null;
  }
}

export function setActiveSaveSlotId(slotId: string | null): void {
  try {
    if (slotId) {
      localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
    } else {
      localStorage.removeItem(ACTIVE_SLOT_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function loadAllSaveSlots(): SaveSlotMeta[] {
  try {
    // Lê preservando a chave legada fazendinha_vale_verde_saves_list_v1 e a lista v3
    const rawPrimary = localStorage.getItem(LEGACY_SAVES_LIST_KEY);
    const rawV3 = localStorage.getItem(SAVES_LIST_KEY);
    const listPrimary: SaveSlotMeta[] = rawPrimary ? JSON.parse(rawPrimary) : [];
    const listV3: SaveSlotMeta[] = rawV3 ? JSON.parse(rawV3) : [];

    // Mescla sem duplicar nem apagar nenhum slot salvo anteriormente!
    const mergedMap = new Map<string, SaveSlotMeta>();
    [...(Array.isArray(listPrimary) ? listPrimary : []), ...(Array.isArray(listV3) ? listV3 : [])].forEach(
      (slot) => {
        if (!slot || !slot.slotId || !slot.state || !Array.isArray(slot.state.plots)) return;
        const prev = mergedMap.get(slot.slotId);
        if (
          !prev ||
          new Date(slot.savedAt || 0).getTime() >= new Date(prev.savedAt || 0).getTime()
        ) {
          mergedMap.set(slot.slotId, slot);
        }
      }
    );

    const validList: SaveSlotMeta[] = Array.from(mergedMap.values()).map((s) => ({
      ...s,
      state: migrateGameState(s.state),
    }));

    // Migrar save legado se existir e a lista estiver vazia
    if (validList.length === 0) {
      const legacy = localStorage.getItem(STORAGE_KEY);
      if (legacy) {
        const parsed = JSON.parse(legacy) as GameState;
        if (parsed && Array.isArray(parsed.plots) && parsed.plots.length === 36) {
          const slotId = parsed.saveSlotId || 'slot_principal';
          const cal = getCalendarInfo(parsed.day || 1);
          const migratedState = migrateGameState({ ...parsed, saveSlotId: slotId });
          const migrated: SaveSlotMeta = {
            slotId,
            farmName: migratedState.world.farmName,
            farmerName: migratedState.world.farmerName,
            day: migratedState.day || 1,
            month: cal.monthNumber,
            level: migratedState.level || 1,
            coins: migratedState.coins ?? 280,
            biome: migratedState.world.biome || 'classic',
            savedAt: new Date().toISOString(),
            isAutoSave: false,
            state: migratedState,
          };
          localStorage.setItem(SAVES_LIST_KEY, JSON.stringify([migrated]));
          localStorage.setItem(LEGACY_SAVES_LIST_KEY, JSON.stringify([migrated]));
          localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
          return [migrated];
        }
      }
    }

    return validList.sort(
      (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
    );
  } catch {
    return [];
  }
}

export function saveGameToSlot(
  gameState: GameState,
  isAutoSave = false,
  customSlotId?: string
): { slots: SaveSlotMeta[]; savedSlot: SaveSlotMeta } {
  const slotId = customSlotId || gameState.saveSlotId || `save_${Date.now()}`;
  const stateWithSlot: GameState = { ...gameState, saveSlotId: slotId, gameSpeed: 1 };
  const cal = getCalendarInfo(stateWithSlot.day);

  const entry: SaveSlotMeta = {
    slotId,
    farmName: stateWithSlot.world.farmName,
    farmerName: stateWithSlot.world.farmerName,
    day: stateWithSlot.day,
    month: cal.monthNumber,
    level: stateWithSlot.level,
    coins: stateWithSlot.coins,
    biome: stateWithSlot.world.biome,
    savedAt: new Date().toISOString(),
    isAutoSave,
    state: stateWithSlot,
  };

  try {
    const existing = loadAllSaveSlots().filter((s) => s.slotId !== slotId);
    const updated = [entry, ...existing].slice(0, 8);
    localStorage.setItem(SAVES_LIST_KEY, JSON.stringify(updated));
    localStorage.setItem(LEGACY_SAVES_LIST_KEY, JSON.stringify(updated));
    localStorage.setItem(ACTIVE_SLOT_KEY, slotId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stateWithSlot));
    return { slots: updated, savedSlot: entry };
  } catch {
    return { slots: [entry], savedSlot: entry };
  }
}

export function deleteSaveSlot(slotId: string): SaveSlotMeta[] {
  try {
    const existing = loadAllSaveSlots().filter((s) => s.slotId !== slotId);
    localStorage.setItem(SAVES_LIST_KEY, JSON.stringify(existing));
    localStorage.setItem(LEGACY_SAVES_LIST_KEY, JSON.stringify(existing));
    if (existing.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existing[0].state));
      localStorage.setItem(ACTIVE_SLOT_KEY, existing[0].slotId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(ACTIVE_SLOT_KEY);
    }
    return existing;
  } catch {
    return [];
  }
}

export const DEFAULT_WORLD_CONFIG: WorldConfig = {
  farmName: 'Fazenda Vale Verde',
  farmerName: 'Lucas',
  biome: 'classic',
  seed: 202642,
  shirtColor: '#d9483b',
  overallColor: '#2d5fa8',
  hatColor: '#d49a42',
  skinColor: '#f7c6a0',
  wallColor: '#de9747',
  roofColor: '#bf3b21',
  fenceColor: '#b86f30',
};

const ORDER_CLIENTS = [
  { name: 'Seu Joaquim', title: 'Quitanda da Praça' },
  { name: 'Dona Helena', title: 'Pousada do Vale' },
  { name: 'Chef Rodrigo', title: 'Bistrô Campestre' },
  { name: 'Vovó Clara', title: 'Confeitaria da Vila' },
  { name: 'Mestre Bento', title: 'Cooperativa Agrícola' },
];

export function generateDailyOrders(
  level: number,
  day: number,
  clientReputation: Record<string, number> = {},
  commerceSkillLevel = 0
): DailyOrder[] {
  const cal = getCalendarInfo(day);
  const weekNum = cal.weekNumber;
  const deadlineDay = cal.sundayDeadlineDay;

  const unlockedCrops = (Object.keys(CROPS) as CropId[]).filter(
    (id) => CROPS[id].unlockLevel <= level
  );

  // Peixes da estação podem aparecer nas encomendas semanais!
  const seasonalFish = (Object.keys(FISH_DEFS) as FishId[]).filter((fId) =>
    FISH_DEFS[fId].seasons.includes(cal.seasonName)
  );

  const possibleProducts: ProductId[] = [...unlockedCrops];
  if (level >= 1) possibleProducts.push('egg', seasonalFish[0] || 'river_carp');
  if (level >= 2) possibleProducts.push('milk', 'flour', 'apple', 'honey', seasonalFish[1] || 'golden_trout');
  if (level >= 3) possibleProducts.push('cheese', 'bread', 'wool', 'honey_bread');
  if (level >= 4) possibleProducts.push('strawberry_pie', 'truffle');

  // 3 Contratos Semanais Regulares + 1 Contrato Especial VIP de Alta Recompensa
  return [0, 1, 2, 3].map((idx) => {
    const isVip = idx === 3;
    const client = ORDER_CLIENTS[(weekNum + idx) % ORDER_CLIENTS.length];
    const repPoints = clientReputation[client.name] ?? 1;
    const repHearts = Math.min(5, Math.max(1, Math.ceil(repPoints / 2)));

    const item1 = possibleProducts[(weekNum * 3 + idx) % possibleProducts.length];
    const item2 =
      possibleProducts[(weekNum * 3 + idx + 2) % possibleProducts.length];

    const isFish1 = PRODUCTS[item1].category === 'fish';
    const count1 = isVip
      ? isFish1
        ? 2
        : 4 + (weekNum % 3)
      : isFish1 || item1 === 'strawberry_pie' || item1 === 'truffle' || item1 === 'honey_bread'
      ? 1 + (idx % 2)
      : 3 + ((weekNum + idx) % 4);
    const requirements: { itemId: ProductId; count: number }[] = [
      { itemId: item1, count: count1 },
    ];

    if (item2 !== item1) {
      const isFish2 = PRODUCTS[item2].category === 'fish';
      const count2 = isVip
        ? isFish2
          ? 2
          : 3 + (weekNum % 2)
        : isFish2 || item2 === 'cheese' || item2 === 'bread' || item2 === 'strawberry_pie' || item2 === 'honey_bread'
        ? 1 + (idx > 1 ? 1 : 0)
        : 2 + (idx % 3);
      requirements.push({
        itemId: item2,
        count: count2,
      });
    }

    const baseValue = requirements.reduce(
      (acc, req) => acc + PRODUCTS[req.itemId].baseSellPrice * req.count,
      0
    );

    const repMult = 1 + (repHearts - 1) * 0.06;
    const skillMult = 1 + commerceSkillLevel * 0.08;
    const vipMult = isVip ? 2.15 : 1.65;

    return {
      id: `order_w${weekNum}_${idx}_${Date.now()}`,
      clientName: client.name,
      clientTitle: isVip ? `★ VIP · ${client.title}` : client.title,
      requirements,
      coinReward: Math.round(baseValue * vipMult * repMult * skillMult),
      xpReward: Math.round((65 + idx * 38 + level * 18) * (isVip ? 1.5 : 1)),
      fertilizerBonus: isVip ? 5 : idx === 2 ? 3 : 2,
      completed: false,
      weekNumber: weekNum,
      deadlineDay,
      isVip,
      reputationGain: isVip ? 2 : 1,
    };
  });
}

export function generateMarketMultipliers(day: number): {
  multipliers: Record<ProductId, number>;
  featured: ProductId[];
} {
  const allProducts = Object.keys(PRODUCTS) as ProductId[];
  const isFairDay = day % 7 === 0;
  const multipliers = {} as Record<ProductId, number>;

  const featured: ProductId[] = [
    allProducts[(day * 2) % allProducts.length],
    allProducts[(day * 3 + 4) % allProducts.length],
    allProducts[(day * 5 + 7) % allProducts.length],
  ];

  allProducts.forEach((id, idx) => {
    if (isFairDay) {
      const isArtisan = PRODUCTS[id].category === 'artisan';
      const isFeat = featured.includes(id);
      multipliers[id] = isArtisan || isFeat ? 1.5 : 1.2;
    } else if (featured.includes(id)) {
      multipliers[id] = 1.35;
    } else {
      const wave = Math.sin(day * 1.7 + idx * 2.3);
      multipliers[id] = Number((1 + wave * 0.18).toFixed(2));
    }
  });

  return { multipliers, featured };
}

export function pickRandomWeather(day: number): WeatherType {
  if (day === 1) return 'sunny';
  const roll = (day * 37 + Math.floor(Math.random() * 100)) % 100;
  if (roll < 42) return 'sunny';
  if (roll < 66) return 'rainy';
  if (roll < 84) return 'breezy';
  return 'harvest_sun';
}

export function createInitialGameState(worldConfig?: Partial<WorldConfig>): GameState {
  const world: WorldConfig = {
    ...DEFAULT_WORLD_CONFIG,
    ...worldConfig,
  };

  // Lote 0 começa desbloqueado com 3 maduros, 3 em crescimento (em dias) e 3 livres para plantio
  const plots: PlotState[] = Array.from({ length: 36 }, (_, i) => {
    const lotIndex = Math.floor(i / 9);
    const unlocked = lotIndex === 0;
    let cropId: CropId | null = null;
    let growthProgress = 0;
    let daysGrown = 0;
    let isWatered = false;

    if (i === 0 || i === 1) {
      cropId = 'lettuce';
      daysGrown = CROPS.lettuce.growthDays;
      growthProgress = 100;
      isWatered = true;
    } else if (i === 2) {
      cropId = 'wheat';
      daysGrown = CROPS.wheat.growthDays;
      growthProgress = 100;
      isWatered = true;
    } else if (i === 3 || i === 4) {
      cropId = 'carrot';
      daysGrown = 2;
      growthProgress = 50;
      isWatered = true;
    } else if (i === 5) {
      cropId = 'wheat';
      daysGrown = 1;
      growthProgress = 33;
      isWatered = false;
    }

    return {
      id: i,
      lotIndex,
      unlocked,
      cropId,
      growthProgress,
      daysGrown,
      isRegrowing: false,
      alchemicalBoost: false,
      isWatered,
      fertilized: false,
      regrowCount: 0,
      fertility: 100,
      lastCropId: cropId,
    };
  });

  const initialMarket = generateMarketMultipliers(1);
  const initialReputation: Record<string, number> = {
    'Seu Joaquim': 2,
    'Dona Helena': 2,
    'Chef Rodrigo': 1,
    'Vovó Clara': 1,
    'Mestre Bento': 1,
  };

  return {
    world,
    coins: 280,
    xp: 0,
    level: 1,
    day: 1,
    hour: DAY_START_HOUR, // 06:00 da manhã (ciclo contínuo de 24h em 5 minutos reais)
    hoursAwake: 0,
    weather: 'sunny',
    gameSpeed: 1,
    selectedTool: 'harvest',
    selectedSeed: 'wheat',
    fertilizerStock: 4,
    barnLevel: 1,
    barnCapacity: 40,
    siloCapacity: 35,
    wateringCanLevel: 1,
    sickleLevel: 1,
    tractorLevel: 0,
    hasScarecrow: false,
    unlockedLots: 1,
    seeds: {
      lettuce: 4,
      carrot: 4,
      wheat: 5,
      corn: 0,
      tomato: 0,
      strawberry: 0,
      pumpkin: 0,
      sunflower: 0,
    },
    inventory: {
      lettuce: 2,
      carrot: 1,
      wheat: 2,
      corn: 0,
      tomato: 0,
      strawberry: 0,
      pumpkin: 0,
      sunflower: 0,
      apple: 0,
      honey: 0,
      egg: 1,
      milk: 0,
      wool: 0,
      truffle: 0,
      flour: 0,
      animal_feed: 4,
      cheese: 0,
      butter: 0,
      bread: 0,
      honey_bread: 0,
      strawberry_pie: 0,
      ...DEFAULT_FISH_INVENTORY,
    },
    ores: { ...DEFAULT_ORES },
    sprinklers: {
      placed: [],
      autoFeeders: { chicken: false, cow: false, sheep: false, pig: false },
    },
    miningProgress: { ...DEFAULT_MINING_PROGRESS },
    fishingStats: { ...DEFAULT_FISHING_STATS, caughtBySpecies: {} },
    workerRules: {
      farmerMode: 'most_expensive',
      harvesterMinStock: { flour: 2, animal_feed: 5 },
      merchantProtectOrders: true,
    },
    unlockedBuildings: { ...DEFAULT_UNLOCKED_BUILDINGS },
    marketMultipliers: initialMarket.multipliers,
    featuredFairItems: initialMarket.featured,
    plots,
    animalPens: {
      chicken: {
        id: 'chicken',
        unlocked: true,
        count: 1,
        feedCount: 3,
        progress: 75,
        readyProducts: 1,
      },
      cow: {
        id: 'cow',
        unlocked: false,
        count: 0,
        feedCount: 0,
        progress: 0,
        readyProducts: 0,
      },
      sheep: {
        id: 'sheep',
        unlocked: false,
        count: 0,
        feedCount: 0,
        progress: 0,
        readyProducts: 0,
      },
      pig: {
        id: 'pig',
        unlocked: false,
        count: 0,
        feedCount: 0,
        progress: 0,
        readyProducts: 0,
      },
    },
    machines: {
      windmill: {
        id: 'windmill',
        name: 'Moinho de Vento',
        unlocked: true,
        buildPrice: 240,
        unlockLevel: 1,
        activeRecipeId: null,
        progress: 0,
        readyOutputId: null,
        readyCount: 0,
      },
      dairy: {
        id: 'dairy',
        name: 'Queijaria Artesanal',
        unlocked: false,
        buildPrice: 450,
        unlockLevel: 2,
        activeRecipeId: null,
        progress: 0,
        readyOutputId: null,
        readyCount: 0,
      },
      bakery: {
        id: 'bakery',
        name: 'Padaria do Vale',
        unlocked: false,
        buildPrice: 780,
        unlockLevel: 3,
        activeRecipeId: null,
        progress: 0,
        readyOutputId: null,
        readyCount: 0,
      },
    },
    groves: {
      orchard: {
        id: 'orchard',
        unlocked: false,
        level: 1,
        progress: 0,
        readyProducts: 0,
      },
      apiary: {
        id: 'apiary',
        unlocked: false,
        level: 1,
        progress: 0,
        readyProducts: 0,
      },
    },
    staff: {
      farmer: { id: 'farmer', hired: false, active: true, level: 1 },
      harvester: { id: 'harvester', hired: false, active: true, level: 1 },
      rancher: { id: 'rancher', hired: false, active: true, level: 1 },
      merchant: { id: 'merchant', hired: false, active: true, level: 1 },
    },
    farmerSkills: {
      skillPoints: 1,
      agronomy: 0,
      artisan: 0,
      commerce: 0,
    },
    clientReputation: initialReputation,
    qualityStock: {
      lettuce: { silver: 1, gold: 0 },
    },
    weeklyFinance: {
      weekEarned: 0,
      weekOrdersDelivered: 0,
      weeklyGoalCoins: 950,
      lastWeekReport: null,
    },
    dynamicEvents: { ...DEFAULT_DYNAMIC_EVENTS },
    orders: generateDailyOrders(1, 1, initialReputation, 0),
    stats: {
      totalHarvested: 0,
      totalEarned: 0,
      ordersCompleted: 0,
      vipOrdersCompleted: 0,
      silverHarvests: 1,
      goldHarvests: 0,
    },
  };
}

export function generateMerchantOffers(day: number, level: number): TravelingMerchantOffer[] {
  const cal = getCalendarInfo(day);
  const rareCandidates: CropId[] = ['strawberry', 'pumpkin', 'sunflower', 'tomato', 'corn'];
  const offSeasonCrops = rareCandidates.filter(
    (cId) => !CROPS[cId].favoredSeasons.includes(cal.seasonName)
  );
  const chosenCropId: CropId =
    offSeasonCrops.length > 0
      ? offSeasonCrops[(day + level) % offSeasonCrops.length]
      : rareCandidates[day % rareCandidates.length];
  const cropDef = CROPS[chosenCropId];
  const seedBundlePrice = Math.max(45, Math.round(cropDef.seedPrice * 3 * 0.78));

  const artisanCandidates: ProductId[] =
    level >= 3
      ? ['cheese', 'honey_bread', 'strawberry_pie', 'bread', 'butter']
      : level >= 2
      ? ['cheese', 'butter', 'bread', 'flour']
      : ['flour', 'egg', 'bread'];
  const chosenArtisanId = artisanCandidates[(day * 3 + level) % artisanCandidates.length];
  const artisanDef = PRODUCTS[chosenArtisanId];
  const urgentQty = 2;
  const urgentPayout = artisanDef.baseSellPrice * 2 * urgentQty;

  return [
    {
      id: `merchant_seed_${day}`,
      kind: 'rare_seed',
      title: `Lote Raro: 3x Sementes de ${cropDef.name}`,
      description: `Semente rara/fora de estação (${cropDef.favoredSeasons.join(' & ')}) com desconto de caravana. Vai direto para o Silo!`,
      cropId: chosenCropId,
      quantity: 3,
      priceCoins: seedBundlePrice,
      purchased: false,
    },
    {
      id: `merchant_alchemy_${day}`,
      kind: 'alchemical_fertilizer',
      title: '2x Adubo Alquímico (+50% Solo & +25% Dias)',
      description: 'Fórmula secreta do Mercador: restaura +50% de fertilidade do solo e acelera o crescimento em dias em +25%!',
      quantity: 2,
      priceCoins: 95,
      purchased: false,
    },
    {
      id: `merchant_urgent_${day}`,
      kind: 'urgent_buy',
      title: `Encomenda Urgente: 2x ${artisanDef.name} (2x Preço!)`,
      description: `O Mercador paga o DOBRO do preço base ($${artisanDef.baseSellPrice * 2}/un) por ${urgentQty}x ${artisanDef.name} do seu Celeiro agora!`,
      productId: chosenArtisanId,
      quantity: urgentQty,
      priceCoins: urgentPayout,
      purchased: false,
    },
  ];
}
