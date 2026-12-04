import {
  ANIMAL_PENS,
  AnimalType,
  CROPS,
  DAY_END_HOUR,
  DAY_START_HOUR,
  DynamicEventsState,
  FieldCrowEvent,
  GAME_HOURS_PER_REAL_SECOND,
  GROVE_DEFS,
  GameState,
  GroveType,
  MachineType,
  PlotState,
  ProductId,
  RECIPES,
  SCARECROW_PRICE,
  STAFF_MEMBERS,
  SaveSlotMeta,
  StaffId,
  WEATHER_INFO,
  calculateWeeklyMaintenanceTax,
  getSprinklerWateredPlotIds,
  getXpForNextLevel,
  rollQualityStars,
} from '../types';
import {
  DAYS_PER_MONTH,
  DEFAULT_DYNAMIC_EVENTS,
  generateDailyOrders,
  generateMarketMultipliers,
  generateMerchantOffers,
  getCalendarInfo,
  pickRandomWeather,
  saveGameToSlot,
} from '../initialState';
import {
  GeneratedWorld,
  MERCHANT_H,
  MERCHANT_SPAWN_TX,
  MERCHANT_SPAWN_TY,
  MERCHANT_W,
} from './worldMap';

export function addXpAndCoins(
  prev: GameState,
  addedXp: number,
  addedCoins: number
): {
  xp: number;
  level: number;
  coins: number;
  leveledUp: boolean;
  gainedSkillPoints: number;
} {
  let xp = prev.xp + addedXp;
  let level = prev.level;
  let leveledUp = false;
  let gainedSkillPoints = 0;
  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    leveledUp = true;
    gainedSkillPoints += 1;
  }
  return {
    xp,
    level,
    coins: prev.coins + addedCoins,
    leveledUp,
    gainedSkillPoints,
  };
}

export function addHarvestWithQuality(
  prevQuality: GameState['qualityStock'],
  prevStats: GameState['stats'],
  prodId: ProductId,
  qty: number,
  opts: {
    fertility?: number;
    fertilized?: boolean;
    inFavoredSeason?: boolean;
    agronomyLevel?: number;
    artisanLevel?: number;
    staffLevel?: number;
  }
) {
  const nextQuality = { ...(prevQuality || {}) };
  const entry = { ...(nextQuality[prodId] || { silver: 0, gold: 0 }) };
  let silverAdded = 0;
  let goldAdded = 0;
  for (let i = 0; i < qty; i++) {
    const stars = rollQualityStars(opts);
    if (stars === 3) {
      entry.gold += 1;
      goldAdded += 1;
    } else if (stars === 2) {
      entry.silver += 1;
      silverAdded += 1;
    }
  }
  nextQuality[prodId] = entry;
  return {
    qualityStock: nextQuality,
    silverAdded,
    goldAdded,
    stats: {
      ...prevStats,
      silverHarvests: (prevStats.silverHarvests || 0) + silverAdded,
      goldHarvests: (prevStats.goldHarvests || 0) + goldAdded,
    },
  };
}

export function getTargetPlotIds(
  centerId: number,
  level: number,
  unlockedPlots: PlotState[]
): number[] {
  const lotStart = Math.floor(centerId / 9) * 9;
  const localIdx = centerId - lotStart;
  const row = Math.floor(localIdx / 3);

  if (level <= 1) {
    return [0, 1, 2].map((c) => lotStart + row * 3 + c);
  }
  if (level === 2) {
    return Array.from({ length: 9 }, (_, i) => lotStart + i);
  }
  return unlockedPlots.filter((p) => p.unlocked).map((p) => p.id);
}

export function advanceProductionByHours(
  prev: GameState,
  deltaHours: number,
  weatherNow: GameState['weather'],
  artisanLvl: number
) {
  const isHarvestSun = weatherNow === 'harvest_sun';
  const isBreezy = weatherNow === 'breezy';

  const nextGroves = {
    orchard: {
      ...(prev.groves?.orchard || {
        id: 'orchard' as const,
        unlocked: false,
        level: 1,
        progress: 0,
        readyProducts: 0,
      }),
    },
    apiary: {
      ...(prev.groves?.apiary || {
        id: 'apiary' as const,
        unlocked: false,
        level: 1,
        progress: 0,
        readyProducts: 0,
      }),
    },
  };

  (['orchard', 'apiary'] as GroveType[]).forEach((gId) => {
    const g = nextGroves[gId];
    if (!g.unlocked) return;
    const gDef = GROVE_DEFS[gId];
    const maxReady = (g.level + 1) * 3;
    if (g.readyProducts < maxReady) {
      const groveSpeed = (1 + artisanLvl * 0.12) * (isHarvestSun ? 1.25 : 1);
      g.progress += (deltaHours / Math.max(1, gDef.cycleHours)) * 100 * groveSpeed;
      while (g.progress >= 100 && g.readyProducts < maxReady) {
        g.progress -= 100;
        g.readyProducts = Math.min(maxReady, g.readyProducts + 1 + g.level);
      }
      if (g.readyProducts >= maxReady) g.progress = 0;
    }
  });

  const nextAnimalPens = { ...prev.animalPens };
  (Object.keys(nextAnimalPens) as AnimalType[]).forEach((aId) => {
    const pen = { ...nextAnimalPens[aId] };
    if (!pen.unlocked || pen.count === 0) return;
    const def = ANIMAL_PENS[aId];
    if (pen.feedCount > 0 && pen.readyProducts < def.maxCapacity * 2) {
      const speed = 1 + (pen.count - 1) * 0.3;
      pen.progress += (deltaHours / Math.max(1, def.cycleHours)) * 100 * speed;
      while (
        pen.progress >= 100 &&
        pen.feedCount > 0 &&
        pen.readyProducts < def.maxCapacity * 2
      ) {
        pen.progress -= 100;
        pen.feedCount = Math.max(0, pen.feedCount - 1);
        pen.readyProducts = Math.min(def.maxCapacity * 2, pen.readyProducts + pen.count);
      }
      if (pen.feedCount <= 0 || pen.readyProducts >= def.maxCapacity * 2) {
        pen.progress = Math.min(99, pen.progress);
      }
    }
    nextAnimalPens[aId] = pen;
  });

  const nextMachines = { ...prev.machines };
  (['windmill', 'dairy', 'bakery'] as MachineType[]).forEach((mId) => {
    const mac = { ...nextMachines[mId] };
    if (!mac.unlocked || !mac.activeRecipeId) return;
    const recipe = RECIPES.find((r) => r.id === mac.activeRecipeId);
    if (!recipe) return;
    const windBoost = (isBreezy ? 1.35 : 1.0) * (1 + artisanLvl * 0.12);
    mac.progress += (deltaHours / Math.max(1, recipe.processHours)) * 100 * windBoost;
    if (mac.progress >= 100) {
      mac.progress = 0;
      mac.activeRecipeId = null;
      mac.readyOutputId = recipe.outputId;
      mac.readyCount = recipe.outputCount;
    }
    nextMachines[mId] = mac;
  });

  return { nextGroves, nextAnimalPens, nextMachines };
}

export interface OvernightRolloverCallbacks {
  onShowToast?: (msg: string) => void;
  onMonthlyAutoSave?: (slots: SaveSlotMeta[], savedState: GameState) => void;
}

export function performOvernightRollover(
  prev: GameState,
  hoursSlept: number,
  wokeUpManually = false,
  callbacks?: OvernightRolloverCallbacks
): GameState {
  // Se o jogador já atravessou a meia-noite acordado (00:00..05:59) e foi dormir até as 06:00 do mesmo dia:
  if (wokeUpManually && prev.hour < DAY_START_HOUR) {
    const restHours = Math.max(0.5, DAY_START_HOUR - prev.hour);
    const { nextGroves, nextAnimalPens, nextMachines } = advanceProductionByHours(
      prev,
      restHours,
      prev.weather,
      prev.farmerSkills?.artisan || 0
    );
    const nextState: GameState = {
      ...prev,
      gameSpeed: 1,
      hour: DAY_START_HOUR,
      hoursAwake: 0,
      groves: nextGroves,
      animalPens: nextAnimalPens,
      machines: nextMachines,
    };
    if (callbacks?.onShowToast) {
      const toastFn = callbacks.onShowToast;
      const cal = getCalendarInfo(prev.day);
      setTimeout(() => {
        toastFn(`Bom dia! ${cal.weekdayName}, Dia ${cal.dayOfMonth} (06:00) · Energia restaurada!`);
      }, 0);
    }
    return nextState;
  }

  const nextDay = prev.day + 1;
  const nextHour = wokeUpManually
    ? DAY_START_HOUR
    : Math.max(0, Number(((prev.hour + hoursSlept) % DAY_END_HOUR).toFixed(4)));
  const nextHoursAwake = wokeUpManually ? 0 : prev.hoursAwake ?? 0;
  const nextWeather = pickRandomWeather(nextDay);
  let nextOrders = prev.orders;
  let nextCoins = prev.coins;
  let nextFarmerSkills = prev.farmerSkills || {
    skillPoints: 0,
    agronomy: 0,
    artisan: 0,
    commerce: 0,
  };
  let nextWeeklyFinance = prev.weeklyFinance || {
    weekEarned: 0,
    weekOrdersDelivered: 0,
    weeklyGoalCoins: 950,
    lastWeekReport: null,
  };

  // Fechamento de Domingo -> Segunda
  if ((nextDay - 1) % 7 === 0 || prev.orders.length === 0) {
    const closingWeekNum = Math.floor((prev.day - 1) / 7) + 1;
    const taxPaid = calculateWeeklyMaintenanceTax(prev);
    const goalMet =
      nextWeeklyFinance.weekEarned >= nextWeeklyFinance.weeklyGoalCoins ||
      nextWeeklyFinance.weekOrdersDelivered >= 3;
    const goalBonusCoins = goalMet ? 200 + closingWeekNum * 75 : 0;

    nextCoins = Math.max(0, nextCoins + goalBonusCoins - taxPaid);
    if (goalMet) {
      nextFarmerSkills = {
        ...nextFarmerSkills,
        skillPoints: nextFarmerSkills.skillPoints + 1,
      };
    }

    nextWeeklyFinance = {
      weekEarned: 0,
      weekOrdersDelivered: 0,
      weeklyGoalCoins: 950 + closingWeekNum * 280,
      lastWeekReport: {
        weekNumber: closingWeekNum,
        earned: nextWeeklyFinance.weekEarned,
        taxPaid,
        goalBonus: goalBonusCoins,
        goalMet,
      },
    };

    nextOrders = generateDailyOrders(
      prev.level,
      nextDay,
      prev.clientReputation || {},
      nextFarmerSkills.commerce
    );
    if (callbacks?.onShowToast) {
      const toastFn = callbacks.onShowToast;
      setTimeout(() => {
        toastFn(
          goalMet
            ? `Fechamento de Domingo: Meta Batida (+$${goalBonusCoins} e +1 Ponto de Talento) | Manutenção: -$${taxPaid}!`
            : `Nova Semana iniciada! Manutenção de Domingo paga (-$${taxPaid}). Novas Encomendas disponíveis!`
        );
      }, 0);
    }
  }

  const marketUpdate = generateMarketMultipliers(nextDay);
  const nextMarketMultipliers = marketUpdate.multipliers;
  const nextFeatured = marketUpdate.featured;

  // Salários diários dos funcionários ativos
  (Object.keys(prev.staff) as StaffId[]).forEach((sId) => {
    if (prev.staff[sId].hired && prev.staff[sId].active) {
      const wage = STAFF_MEMBERS[sId].dailyWage;
      if (nextCoins >= wage) {
        nextCoins -= wage;
      }
    }
  });

  // 1. Crescimento Noturno das Lavouras em DIAS (somente canteiros regados!)
  const wasHarvestSun = prev.weather === 'harvest_sun';
  const wasRainy = prev.weather === 'rainy';
  const sprinklerCovered = getSprinklerWateredPlotIds(prev.sprinklers);
  const apiaryUnlocked = Boolean(prev.groves?.apiary?.unlocked);
  let maturedCount = 0;

  const nextPlots = prev.plots.map((plot) => {
    if (!plot.unlocked) return plot;

    let fertility = plot.fertility ?? 100;
    if (apiaryUnlocked && fertility < 105) {
      fertility = Math.min(105, Number((fertility + 3).toFixed(1)));
    }

    let daysGrown = plot.daysGrown ?? 0;
    let growthProgress = plot.growthProgress;

    if (plot.cropId && growthProgress < 100) {
      const wasWatered = plot.isWatered || wasRainy;
      if (wasWatered) {
        const cDef = CROPS[plot.cropId];
        const targetDays =
          plot.isRegrowing && cDef.regrowDays ? cDef.regrowDays : cDef.growthDays;
        const dayGain =
          1 +
          (wasHarvestSun ? 1 : 0) +
          (plot.alchemicalBoost || plot.fertilized ? 0.25 : 0);
        daysGrown = Number((daysGrown + dayGain).toFixed(2));
        growthProgress = Math.min(100, Math.round((daysGrown / Math.max(1, targetDays)) * 100));
        if (growthProgress >= 100) {
          maturedCount += 1;
        }
      }
    }

    // Às 06:00 da manhã seguinte: Chuva ou Aspersores regam automaticamente!
    const morningWatered = nextWeather === 'rainy' || sprinklerCovered.has(plot.id);

    return {
      ...plot,
      daysGrown,
      growthProgress,
      isWatered: morningWatered,
      fertility,
    };
  });

  // 2. Avançar Usinas, Pomar/Apiário e Currais durante as horas de sono
  const { nextGroves, nextAnimalPens, nextMachines } = advanceProductionByHours(
    prev,
    hoursSlept,
    prev.weather,
    nextFarmerSkills.artisan || 0
  );

  // 3. Auto-Alimentadores de Curral puxam Ração do Silo às 06:00!
  const nextInventory = { ...prev.inventory };
  const autoFeeders = prev.sprinklers?.autoFeeders;
  let autoFedCount = 0;
  if (autoFeeders) {
    (Object.keys(nextAnimalPens) as AnimalType[]).forEach((aId) => {
      const pen = nextAnimalPens[aId];
      if (pen.unlocked && pen.count > 0 && autoFeeders[aId]) {
        const avail = nextInventory.animal_feed || 0;
        const targetFeed = pen.count * 2;
        const needed = Math.min(Math.max(0, targetFeed - pen.feedCount), avail);
        if (needed > 0) {
          nextInventory.animal_feed = avail - needed;
          nextAnimalPens[aId] = { ...pen, feedCount: pen.feedCount + needed };
          autoFedCount += 1;
        }
      }
    });
  }

  const prevDyn = prev.dynamicEvents || DEFAULT_DYNAMIC_EVENTS;
  const nextDyn: DynamicEventsState = {
    ...prevDyn,
    merchant: null, // Mercador da véspera partiu durante a noite
  };

  const nextState: GameState = {
    ...prev,
    gameSpeed: 1,
    hour: nextHour,
    hoursAwake: nextHoursAwake,
    day: nextDay,
    weather: nextWeather,
    orders: nextOrders,
    marketMultipliers: nextMarketMultipliers,
    featuredFairItems: nextFeatured,
    coins: nextCoins,
    inventory: nextInventory,
    plots: nextPlots,
    groves: nextGroves,
    animalPens: nextAnimalPens,
    machines: nextMachines,
    farmerSkills: nextFarmerSkills,
    weeklyFinance: nextWeeklyFinance,
    dynamicEvents: nextDyn,
  };

  const prevMonth = Math.floor((prev.day - 1) / DAYS_PER_MONTH);
  const newMonth = Math.floor((nextDay - 1) / DAYS_PER_MONTH);
  if (newMonth > prevMonth) {
    const { slots, savedSlot } = saveGameToSlot(nextState, true, nextState.saveSlotId);
    nextState.saveSlotId = savedSlot.slotId;
    setTimeout(() => {
      callbacks?.onMonthlyAutoSave?.(slots, savedSlot.state);
      const cal = getCalendarInfo(nextDay);
      callbacks?.onShowToast?.(`Autosave Mensal concluído (${cal.monthLabel})!`);
    }, 0);
  } else if (wokeUpManually && callbacks?.onShowToast) {
    const toastFn = callbacks.onShowToast;
    const cal = getCalendarInfo(nextDay);
    const notes: string[] = [];
    if (maturedCount > 0) notes.push(`${maturedCount} planta(s) pronta(s)!`);
    if (sprinklerCovered.size > 0) notes.push(`${sprinklerCovered.size} canteiros regados por Aspersor`);
    if (autoFedCount > 0) notes.push(`${autoFedCount} curral(is) auto-alimentado(s)`);
    setTimeout(() => {
      toastFn(
        `Bom dia! ${cal.weekdayName}, Dia ${cal.dayOfMonth} (06:00) · ${WEATHER_INFO[nextWeather].label}${
          notes.length > 0 ? ` · ${notes.join(' · ')}` : ''
        }`
      );
    }, 0);
  }

  return nextState;
}

export interface SimulationTickCallbacks extends OvernightRolloverCallbacks {
  onPlayCoinSound?: () => void;
}

export function advanceClockHours(
  prev: GameState,
  deltaHours: number,
  callbacks?: OvernightRolloverCallbacks
): GameState {
  const prevAwake = prev.hoursAwake ?? 0;
  const nextAwake = Number((prevAwake + deltaHours).toFixed(3));
  if (prevAwake < 24 && nextAwake >= 24 && callbacks?.onShowToast) {
    const toastFn = callbacks.onShowToast;
    setTimeout(() => {
      toastFn('Mais de 24h sem dormir! Seu personagem está ficando lento — vá dormir na Casa.');
    }, 0);
  }

  const rawHour = prev.hour + deltaHours;
  if (rawHour >= DAY_END_HOUR) {
    return performOvernightRollover(
      { ...prev, hoursAwake: nextAwake },
      deltaHours,
      false,
      callbacks
    );
  }

  const prod = advanceProductionByHours(
    prev,
    deltaHours,
    prev.weather,
    prev.farmerSkills?.artisan || 0
  );
  return {
    ...prev,
    hour: rawHour,
    hoursAwake: nextAwake,
    groves: prod.nextGroves,
    animalPens: prod.nextAnimalPens,
    machines: prod.nextMachines,
  };
}

export function stepDaySimulationTick(
  prev: GameState,
  dtRealSec: number,
  generatedWorld: GeneratedWorld,
  callbacks?: SimulationTickCallbacks
): GameState {
  const dtGameHours = dtRealSec * GAME_HOURS_PER_REAL_SECOND;
  const prevHoursAwake = prev.hoursAwake ?? 0;
  const nextHoursAwake = Number((prevHoursAwake + dtGameHours).toFixed(4));
  const nextHour = prev.hour + dtGameHours;

  if (prevHoursAwake < 24 && nextHoursAwake >= 24 && callbacks?.onShowToast) {
    const toastFn = callbacks.onShowToast;
    setTimeout(() => {
      toastFn('Mais de 24h sem dormir! Seu personagem está ficando lento — vá dormir na Casa.');
    }, 0);
  }

  // Virada natural da meia-noite (24:00 -> 00:00 do próximo dia) sem forçar o sono
  if (nextHour >= DAY_END_HOUR) {
    return performOvernightRollover(
      { ...prev, hoursAwake: nextHoursAwake },
      dtGameHours,
      false,
      callbacks
    );
  }

  const isRaining = prev.weather === 'rainy';
  const calNow = getCalendarInfo(prev.day);
  const apiaryUnlocked = Boolean(prev.groves?.apiary?.unlocked);
  const artisanLvl = prev.farmerSkills?.artisan || 0;

  // 1. Durante o dia: Chuva rega os canteiros e Apiário mantém fertilidade (crescimento de lavouras ocorre na virada da noite!)
  let plotsChanged = false;
  const nextPlots = prev.plots.map((plot) => {
    if (!plot.unlocked) return plot;
    let isWatered = plot.isWatered;
    let fertility = plot.fertility ?? 100;
    if (isRaining && !isWatered) {
      isWatered = true;
      plotsChanged = true;
    }
    if (apiaryUnlocked && fertility < 105) {
      fertility = Math.min(105, Number((fertility + dtRealSec * 0.08).toFixed(1)));
      plotsChanged = true;
    }
    if (isWatered === plot.isWatered && fertility === (plot.fertility ?? 100)) {
      return plot;
    }
    return { ...plot, isWatered, fertility };
  });

  // 2. Avançar Usinas, Pomar/Apiário e Currais em Horas Internas
  const { nextGroves, nextAnimalPens, nextMachines } = advanceProductionByHours(
    prev,
    dtGameHours,
    prev.weather,
    artisanLvl
  );

  let nextXp = prev.xp;
  let nextLevel = prev.level;
  let nextFarmerSkills = prev.farmerSkills || {
    skillPoints: 0,
    agronomy: 0,
    artisan: 0,
    commerce: 0,
  };
  while (nextXp >= getXpForNextLevel(nextLevel)) {
    nextXp -= getXpForNextLevel(nextLevel);
    nextLevel += 1;
    nextFarmerSkills = {
      ...nextFarmerSkills,
      skillPoints: nextFarmerSkills.skillPoints + 1,
    };
  }

  // 3. SISTEMA DE EVENTOS DINÂMICOS NO MAPA (Mercador Viajante & Corvos Iniciais até comprar Espantalho)
  const prevDyn = prev.dynamicEvents || DEFAULT_DYNAMIC_EVENTS;
  const nextDyn: DynamicEventsState = {
    merchant: prevDyn.merchant ? { ...prevDyn.merchant } : null,
    crows: (prevDyn.crows || []).map((c) => ({ ...c })),
    lastMerchantDaySpawned: prevDyn.lastMerchantDaySpawned ?? -1,
    crowsScaredTotal: prevDyn.crowsScaredTotal ?? 0,
    alchemicalFertilizerCharges: prevDyn.alchemicalFertilizerCharges ?? 0,
    hasScarecrow: Boolean(prev.hasScarecrow || prevDyn.hasScarecrow),
  };

  // 3.1 Mercador Viajante (Terças e Sextas, 09:00 às 16:00, por 60s reais)
  const isMerchantWeekday = calNow.dayOfWeekIndex === 1 || calNow.dayOfWeekIndex === 4;
  if (
    isMerchantWeekday &&
    nextHour >= 9 &&
    nextHour <= 16 &&
    nextDyn.lastMerchantDaySpawned !== prev.day &&
    !nextDyn.merchant
  ) {
    nextDyn.merchant = {
      active: true,
      spawnedDay: prev.day,
      remainingSec: 60,
      tx: MERCHANT_SPAWN_TX,
      ty: MERCHANT_SPAWN_TY,
      w: MERCHANT_W,
      h: MERCHANT_H,
      offers: generateMerchantOffers(prev.day, nextLevel),
    };
    nextDyn.lastMerchantDaySpawned = prev.day;
    setTimeout(() => {
      callbacks?.onPlayCoinSound?.();
      callbacks?.onShowToast?.(
        '★ Caravana do Mercador Viajante estacionou na estrada superior por 60s! Clique na carroça para ver 3 ofertas exclusivas!'
      );
    }, 0);
  } else if (nextDyn.merchant && nextDyn.merchant.active) {
    const nextRem = Number((nextDyn.merchant.remainingSec - dtRealSec).toFixed(2));
    if (nextRem <= 0) {
      nextDyn.merchant = null;
      setTimeout(() => {
        callbacks?.onShowToast?.(
          'A Caravana do Mercador Viajante partiu da estrada! Ele voltará na próxima Terça ou Sexta-feira.'
        );
      }, 0);
    } else {
      nextDyn.merchant.remainingSec = nextRem;
      nextDyn.merchant.tx = MERCHANT_SPAWN_TX;
      nextDyn.merchant.ty = MERCHANT_SPAWN_TY;
      nextDyn.merchant.w = MERCHANT_W;
      nextDyn.merchant.h = MERCHANT_H;
    }
  }

  // 3.2 Corvos nos Canteiros (SOMENTE no início do jogo, antes de comprar o Espantalho Guardião!)
  const hasScarecrow = Boolean(prev.hasScarecrow || nextDyn.hasScarecrow);
  let finalPlots = plotsChanged ? nextPlots : prev.plots;

  if (hasScarecrow) {
    if (nextDyn.crows.length > 0) {
      nextDyn.crows = [];
    }
  } else {
    const updatedCrows: FieldCrowEvent[] = [];
    nextDyn.crows.forEach((crow) => {
      const plot = finalPlots[crow.plotId];
      if (!plot || !plot.unlocked || !plot.cropId || plot.growthProgress >= 100) {
        return;
      }
      const rem = Number((crow.remainingSec - dtRealSec).toFixed(2));
      if (rem <= 0) {
        if (finalPlots === prev.plots) finalPlots = [...prev.plots];
        const oldFert = plot.fertility ?? 100;
        const cDef = CROPS[plot.cropId];
        const targetDays =
          plot.isRegrowing && cDef.regrowDays ? cDef.regrowDays : cDef.growthDays;
        const nextDaysGrown = Math.max(0, Number(((plot.daysGrown ?? 0) - 0.5).toFixed(2)));
        const damagedCropName = cDef.name;
        finalPlots[crow.plotId] = {
          ...plot,
          daysGrown: nextDaysGrown,
          growthProgress: Math.min(100, Math.round((nextDaysGrown / Math.max(1, targetDays)) * 100)),
          fertility: Math.max(50, oldFert - 20),
          fertilized: false,
        };
        setTimeout(() => {
          callbacks?.onShowToast?.(
            `Um corvo bicou sua plantação de ${damagedCropName}! Compre o Espantalho Guardião ($${SCARECROW_PRICE}) na Loja para expulsá-los de vez!`
          );
        }, 0);
      } else {
        updatedCrows.push({
          ...crow,
          remainingSec: rem,
        });
      }
    });
    nextDyn.crows = updatedCrows;

    if (nextDyn.crows.length < 2) {
      const eligiblePlots = finalPlots.filter((p) => {
        if (!p.unlocked || !p.cropId || p.growthProgress >= 95) {
          return false;
        }
        if (nextDyn.crows.some((c) => c.plotId === p.id)) return false;
        return Boolean(generatedWorld.plotCoords[p.id]);
      });

      if (eligiblePlots.length > 0 && Math.random() < 0.012) {
        const targetPlot =
          eligiblePlots[Math.floor(Math.random() * eligiblePlots.length)];
        const pc = generatedWorld.plotCoords[targetPlot.id];
        if (pc && targetPlot.cropId) {
          const cropName = CROPS[targetPlot.cropId].name;
          nextDyn.crows.push({
            id: `crow_${Date.now()}_${targetPlot.id}`,
            plotId: targetPlot.id,
            tx: pc.tx,
            ty: pc.ty,
            remainingSec: 18,
            maxSec: 18,
          });
          setTimeout(() => {
            callbacks?.onShowToast?.(
              `Corvo pousou no canteiro de ${cropName}! Clique nele em até 18s ou compre o Espantalho ($${SCARECROW_PRICE}) para expulsar os corvos!`
            );
          }, 0);
        }
      }
    }
  }

  return {
    ...prev,
    gameSpeed: 1,
    hour: nextHour,
    hoursAwake: nextHoursAwake,
    xp: nextXp,
    level: nextLevel,
    plots: finalPlots,
    groves: nextGroves,
    animalPens: nextAnimalPens,
    machines: nextMachines,
    farmerSkills: nextFarmerSkills,
    dynamicEvents: nextDyn,
  };
}
