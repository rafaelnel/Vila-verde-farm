import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sound } from './audio';
import {
  ANIMAL_PENS,
  AnimalType,
  CRAFTING_COSTS,
  CROPS,
  CharacterActionType,
  ConstructionAnimEvent,
  CropId,
  DAY_END_HOUR,
  DAY_START_HOUR,
  DynamicEventsState,
  FARMER_SKILL_DEFS,
  FISH_DEFS,
  FieldCrowEvent,
  FishId,
  FloatingTextItem,
  GAME_HOURS_PER_REAL_SECOND,
  GROVE_DEFS,
  GameState,
  GroveType,
  MAX_BARN_LEVEL,
  MachineType,
  ORE_DEFS,
  OreId,
  OreStock,
  PICKAXE_UPGRADES,
  PRODUCTS,
  PlotActionEffect,
  PlotState,
  ProductId,
  RECIPES,
  SCARECROW_PRICE,
  STAFF_MEMBERS,
  STORAGE_LEVELS,
  SaveSlotMeta,
  StaffId,
  WEATHER_INFO,
  WorkerRulesState,
  WorldConfig,
  calculateWeeklyMaintenanceTax,
  getBarnOccupancy,
  getReservedOrderQuantities,
  getSiloOccupancy,
  getSprinklerWateredPlotIds,
  getStaffTrainCost,
  getStaffUnlockStatus,
  getStorageLevelDef,
  getXpForNextLevel,
  pickAutoRecipeForMachine,
  pickSeedForFarmerRule,
  rollQualityStars,
} from './types';
import {
  DAYS_PER_MONTH,
  DEFAULT_DYNAMIC_EVENTS,
  DEFAULT_FISH_INVENTORY,
  DEFAULT_FISHING_STATS,
  DEFAULT_MINING_PROGRESS,
  DEFAULT_ORES,
  DEFAULT_SPRINKLERS,
  DEFAULT_UNLOCKED_BUILDINGS,
  DEFAULT_WORKER_RULES,
  createInitialGameState,
  deleteSaveSlot,
  generateDailyOrders,
  generateMarketMultipliers,
  generateMerchantOffers,
  getActiveSaveSlotId,
  getCalendarInfo,
  loadAllSaveSlots,
  pickRandomWeather,
  saveGameToSlot,
  setActiveSaveSlotId,
} from './initialState';
import { WorldBuilding, generateWorld } from './game/worldMap';
import { WorldCanvas } from './components/WorldCanvas';
import { WorldCreatorModal } from './components/WorldCreatorModal';
import { CropSprite } from './components/Sprites';
import { GameModals, ModalTab } from './components/GameModals';
import { MineModal } from './components/MineModal';
import { FishingModal } from './components/FishingModal';
import { WorkbenchModal } from './components/WorkbenchModal';
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  CloudRain,
  Coins,
  Droplets,
  Factory,
  Fish,
  Hammer,
  Hand,
  Moon,
  Mountain,
  Package,
  Palette,
  Save,
  Settings,
  ShoppingBag,
  Sparkles,
  Sun,
  Tractor,
  Trash2,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  Wind,
} from 'lucide-react';

export default function App() {
  const [saveSlots, setSaveSlots] = useState<SaveSlotMeta[]>(() => loadAllSaveSlots());

  const [state, setState] = useState<GameState>(() => {
    const initialSlots = loadAllSaveSlots();
    if (initialSlots.length === 0) return createInitialGameState();
    const activeId = getActiveSaveSlotId();
    const preferred = activeId ? initialSlots.find((s) => s.slotId === activeId) : null;
    return (preferred || initialSlots[0]).state;
  });

  // Sempre abre na Página Inicial (Novo Jogo / Carregar Jogo) ao abrir o app
  const [worldCreatorOpen, setWorldCreatorOpen] = useState<boolean>(true);
  const [isCurrentlyPlaying, setIsCurrentlyPlaying] = useState<boolean>(false);

  const [activeModal, setActiveModal] = useState<ModalTab>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isTopHudMinimized, setIsTopHudMinimized] = useState<boolean>(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextItem[]>([]);
  const [tractorAnimPlot, setTractorAnimPlot] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Estados de animação de ação nos canteiros/prédios, no jogador e nas construções
  const [plotEffects, setPlotEffects] = useState<PlotActionEffect[]>([]);
  const [constructionAnims, setConstructionAnims] = useState<ConstructionAnimEvent[]>([]);
  const [playerAction, setPlayerAction] = useState<{
    type: CharacterActionType;
    label?: string;
  } | null>(null);
  const playerActionTimeoutRef = useRef<number | null>(null);

  // Gera o mundo 2D completo de forma determinística a partir de state.world (seed + bioma)
  const generatedWorld = useMemo(
    () => generateWorld(state.world),
    [state.world.biome, state.world.seed, state.world.farmName]
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  }, []);

  const triggerPlayerAction = useCallback((type: CharacterActionType, label?: string) => {
    if (playerActionTimeoutRef.current) {
      window.clearTimeout(playerActionTimeoutRef.current);
    }
    setPlayerAction({ type, label });
    playerActionTimeoutRef.current = window.setTimeout(() => {
      setPlayerAction(null);
    }, 780);
  }, []);

  const spawnPlotEffect = useCallback(
    (tx: number, ty: number, type: PlotActionEffect['type']) => {
      const nowSec = performance.now() / 1000;
      const id = `eff_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const duration = 0.85;
      setPlotEffects((prev) => [
        ...prev.filter((e) => nowSec - e.createdAt < e.duration),
        { id, tx, ty, type, createdAt: nowSec, duration },
      ]);
    },
    []
  );

  const spawnConstructionAnim = useCallback(
    (tx: number, ty: number, w: number, h: number, label: string, targetId = 'building') => {
      const nowSec = performance.now() / 1000;
      const id = `build_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const duration = 2.6;
      setConstructionAnims((prev) => [
        ...prev.filter((c) => nowSec - c.startedAt < c.duration),
        { id, targetId, tx, ty, w, h, label, startedAt: nowSec, duration },
      ]);
    },
    []
  );

  const spawnFloatingText = useCallback(
    (
      text: string,
      color: FloatingTextItem['color'] = 'amber',
      subtext?: string,
      customX?: number,
      customY?: number
    ) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const x = customX ?? 38 + Math.random() * 24;
      const y = customY ?? 36 + Math.random() * 22;
      setFloatingTexts((prev) => [...prev.slice(-14), { id, text, subtext, x, y, color }]);
      setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
      }, 1250);
    },
    []
  );

  // Snapshot de checkpoint para "Sair sem Salvar" poder descartar alterações da sessão enquanto o Auto-Save contínuo protege contra fechamento de aba
  const checkpointSnapshotRef = useRef<GameState>(state);

  // Auto-Save contínuo no localStorage sempre que o estado muda durante a partida
  useEffect(() => {
    if (!isCurrentlyPlaying || worldCreatorOpen) return;
    saveGameToSlot(state, true, state.saveSlotId);
  }, [state, isCurrentlyPlaying, worldCreatorOpen]);

  // Salvar Jogo Manualmente
  const handleManualSave = useCallback(() => {
    sound.playUpgrade();
    const { slots, savedSlot } = saveGameToSlot(state, false, state.saveSlotId);
    checkpointSnapshotRef.current = savedSlot.state;
    setSaveSlots(slots);
    if (state.saveSlotId !== savedSlot.slotId) {
      setState((prev) => ({ ...prev, saveSlotId: savedSlot.slotId }));
    }
    const cal = getCalendarInfo(state.day);
    spawnFloatingText('Jogo Salvo!', 'emerald', `${cal.monthLabel} · Dia ${cal.dayOfMonth}`);
    showToast(`Progresso de "${state.world.farmName}" salvo manualmente!`);
  }, [state, showToast, spawnFloatingText]);

  // Salvar o Jogo Atual e Sair para a Página Inicial
  const handleSaveAndExitToHome = useCallback(() => {
    sound.playUpgrade();
    const { slots, savedSlot } = saveGameToSlot(state, false, state.saveSlotId);
    checkpointSnapshotRef.current = savedSlot.state;
    setSaveSlots(slots);
    if (state.saveSlotId !== savedSlot.slotId) {
      setState((prev) => ({ ...prev, saveSlotId: savedSlot.slotId }));
    }
    setActiveModal(null);
    setIsCurrentlyPlaying(false);
    setWorldCreatorOpen(true);
    showToast(`Jogo "${state.world.farmName}" salvo! Retornou à Página Inicial.`);
  }, [state, showToast]);

  // Sair sem Salvar para a Página Inicial (restaura o último checkpoint salvo manualmente ou no início da sessão)
  const handleExitWithoutSavingToHome = useCallback(() => {
    const snapshot = checkpointSnapshotRef.current;
    if (snapshot) {
      const { slots, savedSlot } = saveGameToSlot(snapshot, false, snapshot.saveSlotId || state.saveSlotId);
      setSaveSlots(slots);
      setState({
        ...savedSlot.state,
        saveSlotId: savedSlot.slotId,
      });
    } else {
      const freshSlots = loadAllSaveSlots();
      setSaveSlots(freshSlots);
    }
    setActiveModal(null);
    setIsCurrentlyPlaying(false);
    setWorldCreatorOpen(true);
    showToast('Saiu da partida sem salvar. Retornou à Página Inicial.');
  }, [state.saveSlotId, showToast]);

  const storageDef = useMemo(() => getStorageLevelDef(state.barnLevel), [state.barnLevel]);
  const totalInventoryCount = useMemo(() => getBarnOccupancy(state.inventory), [state.inventory]);
  const siloOccupancy = useMemo(
    () =>
      getSiloOccupancy({
        seeds: state.seeds,
        fertilizerStock: state.fertilizerStock,
        inventory: state.inventory,
      }),
    [state.seeds, state.fertilizerStock, state.inventory]
  );

  const addXpAndCoins = (
    prev: GameState,
    addedXp: number,
    addedCoins: number
  ): {
    xp: number;
    level: number;
    coins: number;
    leveledUp: boolean;
    gainedSkillPoints: number;
  } => {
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
  };

  // Sorteia estrelas de qualidade (1★ Normal, 2★ Prata +35%, 3★ Ouro +80%) para unidades colhidas
  const addHarvestWithQuality = (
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
  ) => {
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
  };

  // Executa a tarefa real do funcionário contratado quando ele CHEGA fisicamente no local e conclui a animação!
  const handleStaffExecuteTask = useCallback(
    (staffId: StaffId, target: number | AnimalType | MachineType | GroveType | 'sell') => {
      if (staffId === 'farmer' && typeof target === 'number') {
        const pc = generatedWorld.plotCoords[target];
        setState((prev) => {
          const p = prev.plots[target];
          if (!p || !p.unlocked) return prev;
          const nextPlots = [...prev.plots];
          const nextSeeds = { ...prev.seeds };
          const barnCap = getStorageLevelDef(prev.barnLevel).barnCapacity;
          const currentInvTotal = getBarnOccupancy(prev.inventory);

          // 1. Se a planta está madura (100%), Tonho COLHE e guarda no Celeiro!
          if (p.cropId && p.growthProgress >= 100) {
            const cropDef = CROPS[p.cropId];
            const bonusFromSickle =
              prev.sickleLevel >= 3 ? 1 : prev.sickleLevel === 2 && Math.random() < 0.4 ? 1 : 0;
            const bonusFromFert = p.fertilized ? 1 : 0;
            const yieldAmount = cropDef.baseYield + bonusFromSickle + bonusFromFert;

            if (currentInvTotal + yieldAmount > barnCap) return prev;

            const nextInventory = {
              ...prev.inventory,
              [p.cropId]: (prev.inventory[p.cropId] || 0) + yieldAmount,
            };

            const sprinklerSet = getSprinklerWateredPlotIds(prev.sprinklers);
            if (cropDef.regrows && cropDef.regrowDays) {
              nextPlots[target] = {
                ...p,
                growthProgress: 0,
                daysGrown: 0,
                isRegrowing: true,
                regrowCount: (p.regrowCount || 0) + 1,
                isWatered: prev.weather === 'rainy' || sprinklerSet.has(target),
              };
            } else {
              nextPlots[target] = {
                ...p,
                cropId: null,
                growthProgress: 0,
                daysGrown: 0,
                isRegrowing: false,
                alchemicalBoost: false,
                isWatered: prev.weather === 'rainy' || sprinklerSet.has(target),
                fertilized: false,
                regrowCount: 0,
              };
            }

            if (pc) spawnPlotEffect(pc.tx, pc.ty, 'harvest');
            const cal = getCalendarInfo(prev.day);
            const qual = addHarvestWithQuality(
              prev.qualityStock,
              prev.stats,
              p.cropId,
              yieldAmount,
              {
                fertility: p.fertility ?? 100,
                fertilized: p.fertilized,
                inFavoredSeason: cropDef.favoredSeasons.includes(cal.seasonName),
                agronomyLevel: prev.farmerSkills?.agronomy || 0,
                staffLevel: prev.staff.farmer.level || 1,
              }
            );
            const lvl = addXpAndCoins(prev, cropDef.xpReward, 0);

            return {
              ...prev,
              plots: nextPlots,
              inventory: nextInventory,
              qualityStock: qual.qualityStock,
              xp: lvl.xp,
              level: lvl.level,
              farmerSkills: prev.farmerSkills
                ? {
                    ...prev.farmerSkills,
                    skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
                  }
                : prev.farmerSkills,
              stats: {
                ...qual.stats,
                totalHarvested: prev.stats.totalHarvested + yieldAmount,
              },
            };
          }

          // 2. Se está plantado e seco, Tonho REGA somente a partir do Nv. 2 (no Nv. 1 use Aspersores!)
          const farmerLvl = prev.staff.farmer.level || 1;
          if (farmerLvl >= 2 && p.cropId && !p.isWatered) {
            nextPlots[target] = { ...p, isWatered: true };
            if (pc) spawnPlotEffect(pc.tx, pc.ty, 'water');
            return { ...prev, plots: nextPlots };
          }

          // 3. Se o canteiro está vazio, Tonho PLANTA seguindo a Regra Inteligente (Mais Cara / Estação Atual / Modo Agrônomo)!
          if (!p.cropId) {
            const calNow = getCalendarInfo(prev.day);
            const seedIdToPlant = pickSeedForFarmerRule(prev, p, calNow.seasonName);
            if (seedIdToPlant && (nextSeeds[seedIdToPlant] || 0) > 0) {
              nextSeeds[seedIdToPlant] -= 1;
              const prevFert = p.fertility ?? 100;
              const agronomyBonus = (prev.farmerSkills?.agronomy || 0) * 2;
              const nextFert =
                p.lastCropId && p.lastCropId !== seedIdToPlant
                  ? Math.min(125, prevFert + 12 + agronomyBonus)
                  : p.lastCropId === seedIdToPlant
                  ? Math.max(55, prevFert - 10)
                  : prevFert;
              const sprinklerSet = getSprinklerWateredPlotIds(prev.sprinklers);
              nextPlots[target] = {
                ...p,
                cropId: seedIdToPlant,
                growthProgress: 0,
                daysGrown: 0,
                isRegrowing: false,
                alchemicalBoost: false,
                // No Nv. 1 Tonho NÃO rega (apenas Chuva ou Aspersor mantém regado)!
                isWatered:
                  farmerLvl >= 2 || prev.weather === 'rainy' || sprinklerSet.has(target),
                fertilized: false,
                regrowCount: 0,
                fertility: nextFert,
                lastCropId: seedIdToPlant,
              };
              if (pc) spawnPlotEffect(pc.tx, pc.ty, 'plant');
              return { ...prev, plots: nextPlots, seeds: nextSeeds };
            }
          }

          return prev;
        });
        return;
      }

      // Colheita automática do Pomar de Macieiras ou Apiário Real por Tonho ou Chico!
      if (target === 'orchard' || target === 'apiary') {
        const bld = generatedWorld.buildings.find((b) => b.groveType === target);
        setState((prev) => {
          const grove = prev.groves?.[target];
          if (!grove?.unlocked || grove.readyProducts <= 0) return prev;
          const gDef = GROVE_DEFS[target];
          const barnCap = getStorageLevelDef(prev.barnLevel).barnCapacity;
          const currentInv = getBarnOccupancy(prev.inventory);
          if (currentInv + grove.readyProducts > barnCap) return prev;

          const qty = grove.readyProducts;
          const qual = addHarvestWithQuality(
            prev.qualityStock,
            prev.stats,
            gDef.productId,
            qty,
            {
              artisanLevel: prev.farmerSkills?.artisan || 0,
              staffLevel: prev.staff[staffId]?.level || 1,
            }
          );
          if (bld) spawnPlotEffect(bld.tx + 1, bld.ty + 1, 'harvest');
          const lvl = addXpAndCoins(prev, qty * 20, 0);
          return {
            ...prev,
            xp: lvl.xp,
            level: lvl.level,
            qualityStock: qual.qualityStock,
            stats: qual.stats,
            inventory: {
              ...prev.inventory,
              [gDef.productId]: (prev.inventory[gDef.productId] || 0) + qty,
            },
            groves: {
              ...(prev.groves || {
                orchard: { id: 'orchard', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
                apiary: { id: 'apiary', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
              }),
              [target]: {
                ...grove,
                readyProducts: 0,
              },
            },
          };
        });
        return;
      }

      // Marina Mão-na-Massa: Recolhe e inicia automaticamente 1 produto em cada local (Moinho, Queijaria e Padaria)!
      if (
        staffId === 'harvester' &&
        (target === 'windmill' || target === 'dairy' || target === 'bakery')
      ) {
        const bld = generatedWorld.buildings.find((b) => b.machineType === target);
        setState((prev) => {
          const mac = { ...prev.machines[target] };
          if (!mac || !mac.unlocked) return prev;

          const stDef = getStorageLevelDef(prev.barnLevel);
          const nextInventory = { ...prev.inventory };
          let gainedXp = 0;
          let didSomething = false;

          // 1. Se há um produto pronto na usina, Marina recolhe para o Silo (Ração) ou Celeiro (demais)!
          if (mac.readyOutputId) {
            const outId = mac.readyOutputId;
            const qty = mac.readyCount;
            const currentBarnOcc = getBarnOccupancy(nextInventory);
            const currentSiloOcc = getSiloOccupancy({
              seeds: prev.seeds,
              fertilizerStock: prev.fertilizerStock,
              inventory: nextInventory,
            });

            const fits =
              outId === 'animal_feed'
                ? currentSiloOcc.total + qty <= stDef.siloCapacity
                : currentBarnOcc + qty <= stDef.barnCapacity;

            if (fits) {
              nextInventory[outId] = (nextInventory[outId] || 0) + qty;
              mac.readyOutputId = null;
              mac.readyCount = 0;
              gainedXp += 25;
              didSomething = true;
            }
          }

          // 2. Se a usina está livre agora, Marina junta os ingredientes e inicia automaticamente 1 produto neste local respeitando o Estoque Mínimo!
          if (!mac.activeRecipeId && !mac.readyOutputId) {
            const autoRecipe = pickAutoRecipeForMachine(target, {
              inventory: nextInventory,
              seeds: prev.seeds,
              fertilizerStock: prev.fertilizerStock,
              barnLevel: prev.barnLevel,
              workerRules: prev.workerRules,
            });
            if (autoRecipe) {
              autoRecipe.ingredients.forEach((ing) => {
                nextInventory[ing.itemId] = Math.max(0, (nextInventory[ing.itemId] || 0) - ing.count);
              });
              mac.activeRecipeId = autoRecipe.id;
              mac.progress = 0;
              didSomething = true;
            }
          }

          if (!didSomething) return prev;

          if (bld) {
            spawnPlotEffect(bld.tx + bld.w * 0.5, bld.ty + bld.h * 0.5, 'build');
          }

          const lvl = addXpAndCoins(prev, gainedXp, 0);
          return {
            ...prev,
            xp: lvl.xp,
            level: lvl.level,
            inventory: nextInventory,
            machines: {
              ...prev.machines,
              [target]: mac,
            },
          };
        });
        return;
      }

      if (
        staffId === 'rancher' &&
        (target === 'chicken' || target === 'cow' || target === 'sheep' || target === 'pig')
      ) {
        const bld = generatedWorld.buildings.find((b) => b.animalType === target);
        setState((prev) => {
          const pen = { ...prev.animalPens[target] };
          if (!pen.unlocked || pen.count <= 0) return prev;

          const def = ANIMAL_PENS[target];
          const nextInventory = { ...prev.inventory };
          let currentInvTotal = getBarnOccupancy(nextInventory);
          const barnCap = getStorageLevelDef(prev.barnLevel).barnCapacity;
          let gainedXp = 0;
          let didCollect = false;
          let didFeed = false;

          if (pen.readyProducts > 0 && currentInvTotal + pen.readyProducts <= barnCap) {
            nextInventory[def.productId] =
              (nextInventory[def.productId] || 0) + pen.readyProducts;
            currentInvTotal += pen.readyProducts;
            gainedXp += pen.readyProducts * 15;
            pen.readyProducts = 0;
            didCollect = true;
          }

          if (pen.feedCount < pen.count && (nextInventory.animal_feed || 0) > 0) {
            const needed = Math.min(
              pen.count * 2 - pen.feedCount,
              nextInventory.animal_feed || 0
            );
            if (needed > 0) {
              pen.feedCount += needed;
              nextInventory.animal_feed -= needed;
              didFeed = true;
            }
          }

          if (!didCollect && !didFeed) return prev;

          if (bld) {
            spawnPlotEffect(
              bld.tx + bld.w * 0.5 - 0.5,
              bld.ty + bld.h * 0.5,
              didCollect ? 'harvest' : 'feed'
            );
          }

          const lvl = addXpAndCoins(prev, gainedXp, 0);
          return {
            ...prev,
            xp: lvl.xp,
            level: lvl.level,
            inventory: nextInventory,
            animalPens: {
              ...prev.animalPens,
              [target]: pen,
            },
          };
        });
        return;
      }

      if (staffId === 'merchant' && target === 'sell') {
        const bin = generatedWorld.buildings.find((b) => b.id === 'shipping_bin');
        setState((prev) => {
          const nextInventory = { ...prev.inventory };
          const nextFishInv: Record<FishId, number> = {
            ...DEFAULT_FISH_INVENTORY,
            ...(prev.fishInventory || {}),
          };
          const merchantLvl = prev.staff.merchant.level || 1;
          const commerceLvl = prev.farmerSkills?.commerce || 0;
          const merchantMult = 1.1 + (merchantLvl - 1) * 0.05 + commerceLvl * 0.08;
          const protectOrders = prev.workerRules?.merchantProtectOrders ?? true;
          const reserved = protectOrders ? getReservedOrderQuantities(prev.orders) : {};
          let earned = 0;
          (Object.keys(nextInventory) as ProductId[]).forEach((prodId) => {
            if (prodId === 'animal_feed') return;
            const qty = nextInventory[prodId] || 0;
            const keepFloor = Math.max(2, reserved[prodId] || 0);
            if (qty > keepFloor) {
              const sellQty = qty - keepFloor;
              const mult = prev.marketMultipliers[prodId] || 1;
              const price = Math.round(PRODUCTS[prodId].baseSellPrice * mult * merchantMult);
              nextInventory[prodId] -= sellQty;
              if (prodId in FISH_DEFS) {
                nextFishInv[prodId as FishId] = nextInventory[prodId];
              }
              earned += sellQty * price;
            }
          });

          if (earned <= 0) return prev;
          if (bin) {
            spawnPlotEffect(bin.tx + 0.5, bin.ty + 0.3, 'sell');
          }
          sound.playCoin();
          spawnFloatingText(
            `+$${earned}`,
            'amber',
            `Venda da D. Benta (+${Math.round((merchantMult - 1) * 100)}%)`
          );

          return {
            ...prev,
            coins: prev.coins + earned,
            inventory: nextInventory,
            fishInventory: nextFishInv,
            weeklyFinance: prev.weeklyFinance
              ? {
                  ...prev.weeklyFinance,
                  weekEarned: prev.weeklyFinance.weekEarned + earned,
                }
              : prev.weeklyFinance,
            stats: {
              ...prev.stats,
              totalEarned: prev.stats.totalEarned + earned,
            },
          };
        });
      }
    },
    [generatedWorld, spawnFloatingText, spawnPlotEffect]
  );

  // Helper que avança máquinas, pomar/apiário e currais por um delta em HORAS INTERNAS do relógio
  const advanceProductionByHours = (
    prev: GameState,
    deltaHours: number,
    weatherNow: GameState['weather'],
    artisanLvl: number
  ) => {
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
  };

  // Virada da Noite (ao chegar às 22:00 ou ao Dormir na Casa):
  // - Cresce lavouras regadas por DIAS (Sol de Safra = +1 dia extra; Adubo Alquímico = +25%)
  // - Ativa Aspersores e Auto-Alimentadores automaticamente às 06:00
  // - Fecha semana de Domingo, paga salários, atualiza mercado e faz autosave mensal
  const performOvernightRollover = useCallback(
    (prev: GameState, hoursSlept: number, wokeUpManually = false): GameState => {
      const nextDay = prev.day + 1;
      const nextHour = DAY_START_HOUR;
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
        setTimeout(() => {
          showToast(
            goalMet
              ? `Fechamento de Domingo: Meta Batida (+$${goalBonusCoins} e +1 Ponto de Talento) | Manutenção: -$${taxPaid}!`
              : `Nova Semana iniciada! Manutenção de Domingo paga (-$${taxPaid}). Novas Encomendas disponíveis!`
          );
        }, 0);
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
            // +1 dia base; Clima Sol de Safra reduz em 1 dia (+1 extra); Adubo Alquímico acelera +25%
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
        checkpointSnapshotRef.current = savedSlot.state;
        setTimeout(() => {
          setSaveSlots(slots);
          const cal = getCalendarInfo(nextDay);
          showToast(`Autosave Mensal concluído (${cal.monthLabel})!`);
        }, 0);
      } else if (wokeUpManually) {
        const cal = getCalendarInfo(nextDay);
        const notes: string[] = [];
        if (maturedCount > 0) notes.push(`${maturedCount} planta(s) pronta(s)!`);
        if (sprinklerCovered.size > 0) notes.push(`${sprinklerCovered.size} canteiros regados por Aspersor`);
        if (autoFedCount > 0) notes.push(`${autoFedCount} curral(is) auto-alimentado(s)`);
        setTimeout(() => {
          showToast(
            `Bom dia! ${cal.weekdayName}, Dia ${cal.dayOfMonth} (06:00) · ${WEATHER_INFO[nextWeather].label}${
              notes.length > 0 ? ` · ${notes.join(' · ')}` : ''
            }`
          );
        }, 0);
      }

      return nextState;
    },
    [showToast]
  );

  // Loop Principal de Simulação (Relógio Fixo de 5 Minutos Reais por Dia: 06:00 às 22:00)
  useEffect(() => {
    if (worldCreatorOpen) return;

    const interval = setInterval(() => {
      setState((prev) => {
        const dtRealSec = 0.25;
        const dtGameHours = dtRealSec * GAME_HOURS_PER_REAL_SECOND;
        const nextHour = prev.hour + dtGameHours;

        // Virada natural da noite às 22:00
        if (nextHour >= DAY_END_HOUR) {
          return performOvernightRollover(prev, 8, false);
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

        // 2. Avançar Usinas (4-6h Moinho/Queijaria, 1 dia Padaria nobre), Pomar/Apiário e Currais em Horas Internas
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
        const isMerchantWeekday =
          calNow.dayOfWeekIndex === 1 || calNow.dayOfWeekIndex === 4;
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
            tx: 28,
            ty: 2,
            w: 3,
            h: 3,
            offers: generateMerchantOffers(prev.day, nextLevel),
          };
          nextDyn.lastMerchantDaySpawned = prev.day;
          setTimeout(() => {
            sound.playCoin();
            showToast(
              '★ Caravana do Mercador Viajante estacionou na estrada superior por 60s! Clique na carroça para ver 3 ofertas exclusivas!'
            );
          }, 0);
        } else if (nextDyn.merchant && nextDyn.merchant.active) {
          const nextRem = Number((nextDyn.merchant.remainingSec - dtRealSec).toFixed(2));
          if (nextRem <= 0) {
            nextDyn.merchant = null;
            setTimeout(() => {
              showToast(
                'A Caravana do Mercador Viajante partiu da estrada! Ele voltará na próxima Terça ou Sexta-feira.'
              );
            }, 0);
          } else {
            nextDyn.merchant.remainingSec = nextRem;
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
                showToast(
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
                  showToast(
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
          xp: nextXp,
          level: nextLevel,
          plots: finalPlots,
          groves: nextGroves,
          animalPens: nextAnimalPens,
          machines: nextMachines,
          farmerSkills: nextFarmerSkills,
          dynamicEvents: nextDyn,
        };
      });
    }, 250);

    return () => clearInterval(interval);
  }, [worldCreatorOpen, showToast, generatedWorld, performOvernightRollover]);

  const getTargetPlotIds = (
    centerId: number,
    level: number,
    unlockedPlots: PlotState[]
  ): number[] => {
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
  };

  // Ação ao clicar ou arrastar sobre um canteiro no mapa 2D
  const handlePlotAction = useCallback(
    (plotId: number, clientX: number, clientY: number) => {
      const plot = state.plots[plotId];
      if (!plot || !plot.unlocked) return;

      const pc = generatedWorld.plotCoords[plotId];
      const floatX = Math.min(88, Math.max(12, (clientX / window.innerWidth) * 100));
      const floatY = Math.min(80, Math.max(18, (clientY / window.innerHeight) * 100));

      // Trator em Área
      if (state.selectedTool === 'tractor') {
        if (state.tractorLevel === 0) {
          showToast('Compre o Trator Agrícola no Mercado para usar a mecanização!');
          setActiveModal('market');
          return;
        }

        const targets =
          state.tractorLevel === 1
            ? getTargetPlotIds(plotId, 1, state.plots)
            : state.tractorLevel === 2
            ? getTargetPlotIds(plotId, 2, state.plots)
            : state.plots.filter((p) => p.unlocked).map((p) => p.id);

        setTractorAnimPlot(plotId);
        setTimeout(() => setTractorAnimPlot(null), 650);
        sound.playTractor();

        targets.slice(0, 9).forEach((tId) => {
          const tCoord = generatedWorld.plotCoords[tId];
          if (tCoord) spawnPlotEffect(tCoord.tx, tCoord.ty, 'water');
        });

        setState((prev) => {
          const nextPlots = [...prev.plots];
          const nextInventory = { ...prev.inventory };
          const nextSeeds = { ...prev.seeds };
          let currentInv = getBarnOccupancy(nextInventory);
          const barnCap = getStorageLevelDef(prev.barnLevel).barnCapacity;
          let harvestedTotal = 0;
          let plantedTotal = 0;
          let wateredTotal = 0;
          let gainedXp = 0;

          targets.forEach((tId) => {
            const p = { ...nextPlots[tId] };
            if (!p.unlocked) return;

            if (p.cropId && p.growthProgress >= 100) {
              const cDef = CROPS[p.cropId];
              const bonus = prev.sickleLevel >= 2 ? 1 : 0;
              const qty = cDef.baseYield + bonus + (p.fertilized ? 1 : 0);
              if (currentInv + qty <= barnCap) {
                nextInventory[p.cropId] = (nextInventory[p.cropId] || 0) + qty;
                currentInv += qty;
                harvestedTotal += qty;
                gainedXp += cDef.xpReward;
                if (cDef.regrows && cDef.regrowDays) {
                  p.daysGrown = 0;
                  p.growthProgress = 0;
                  p.isRegrowing = true;
                  p.regrowCount = (p.regrowCount || 0) + 1;
                } else {
                  p.cropId = null;
                  p.daysGrown = 0;
                  p.growthProgress = 0;
                  p.isRegrowing = false;
                  p.alchemicalBoost = false;
                  p.fertilized = false;
                  p.regrowCount = 0;
                }
              }
            }

            if (!p.cropId && (nextSeeds[prev.selectedSeed] || 0) > 0) {
              p.cropId = prev.selectedSeed;
              nextSeeds[prev.selectedSeed] -= 1;
              p.daysGrown = 0;
              p.isRegrowing = false;
              p.alchemicalBoost = false;
              p.growthProgress = 0;
              p.lastCropId = prev.selectedSeed;
              plantedTotal += 1;
            }

            if (p.cropId && !p.isWatered) {
              p.isWatered = true;
              wateredTotal += 1;
            }

            nextPlots[tId] = p;
          });

          const lvlInfo = addXpAndCoins(prev, gainedXp, 0);
          if (harvestedTotal > 0 || plantedTotal > 0 || wateredTotal > 0) {
            spawnFloatingText(
              `Trator: ${harvestedTotal} colhidos · ${plantedTotal} plantados`,
              'amber',
              gainedXp > 0 ? `+${gainedXp} XP` : 'Irrigado!',
              floatX,
              floatY
            );
          }

          return {
            ...prev,
            plots: nextPlots,
            inventory: nextInventory,
            seeds: nextSeeds,
            xp: lvlInfo.xp,
            level: lvlInfo.level,
            stats: {
              ...prev.stats,
              totalHarvested: prev.stats.totalHarvested + harvestedTotal,
            },
          };
        });
        return;
      }

      // Colheita Inteligente (com Animação de Colher!)
      if (
        plot.cropId &&
        plot.growthProgress >= 100 &&
        (state.selectedTool === 'harvest' || state.selectedTool === 'plant')
      ) {
        const cropDef = CROPS[plot.cropId];
        const bonusFromSickle =
          state.sickleLevel >= 3
            ? 1
            : state.sickleLevel === 2 && Math.random() < 0.45
            ? 1
            : 0;
        const bonusFromFert = plot.fertilized ? 1 : 0;
        const yieldQty = cropDef.baseYield + bonusFromSickle + bonusFromFert;

        if (totalInventoryCount + yieldQty > storageDef.barnCapacity) {
          showToast(
            `Celeiro cheio (${totalInventoryCount}/${storageDef.barnCapacity})! Venda produtos ou expanda até o Nível 5.`
          );
          setActiveModal('barn');
          return;
        }

        const cal = getCalendarInfo(state.day);
        const inFavSeason = cropDef.favoredSeasons.includes(cal.seasonName);
        const starRoll = rollQualityStars({
          fertility: plot.fertility ?? 100,
          fertilized: plot.fertilized,
          inFavoredSeason: inFavSeason,
          agronomyLevel: state.farmerSkills?.agronomy || 0,
        });
        const starLabel =
          starRoll === 3 ? ' ★★★ Ouro (+80%!)' : starRoll === 2 ? ' ★★ Prata (+35%!)' : '';

        sound.playHarvest();
        triggerPlayerAction('harvest', 'Colhendo');
        if (pc) spawnPlotEffect(pc.tx, pc.ty, 'harvest');
        spawnFloatingText(
          `+${yieldQty} ${cropDef.name}${starLabel}`,
          starRoll >= 2 ? 'amber' : 'emerald',
          `+${cropDef.xpReward} XP`,
          floatX,
          floatY
        );

        setState((prev) => {
          const nextPlots = [...prev.plots];
          const current = { ...nextPlots[plotId] };
          const cId = current.cropId!;

          const sprinklerSet = getSprinklerWateredPlotIds(prev.sprinklers);
          if (cropDef.regrows && cropDef.regrowDays) {
            current.daysGrown = 0;
            current.growthProgress = 0;
            current.isRegrowing = true;
            current.regrowCount = (current.regrowCount || 0) + 1;
            current.isWatered = prev.weather === 'rainy' || sprinklerSet.has(plotId);
          } else {
            current.cropId = null;
            current.daysGrown = 0;
            current.growthProgress = 0;
            current.isRegrowing = false;
            current.alchemicalBoost = false;
            current.isWatered = prev.weather === 'rainy' || sprinklerSet.has(plotId);
            current.fertilized = false;
            current.regrowCount = 0;
          }
          nextPlots[plotId] = current;

          const nextQuality = { ...(prev.qualityStock || {}) };
          const qEntry = { ...(nextQuality[cId] || { silver: 0, gold: 0 }) };
          if (starRoll === 3) qEntry.gold += yieldQty;
          else if (starRoll === 2) qEntry.silver += yieldQty;
          nextQuality[cId] = qEntry;

          const lvl = addXpAndCoins(prev, cropDef.xpReward, 0);

          return {
            ...prev,
            plots: nextPlots,
            xp: lvl.xp,
            level: lvl.level,
            qualityStock: nextQuality,
            farmerSkills: prev.farmerSkills
              ? {
                  ...prev.farmerSkills,
                  skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
                }
              : prev.farmerSkills,
            inventory: {
              ...prev.inventory,
              [cId]: (prev.inventory[cId] || 0) + yieldQty,
            },
            stats: {
              ...prev.stats,
              totalHarvested: prev.stats.totalHarvested + yieldQty,
              silverHarvests: (prev.stats.silverHarvests || 0) + (starRoll === 2 ? yieldQty : 0),
              goldHarvests: (prev.stats.goldHarvests || 0) + (starRoll === 3 ? yieldQty : 0),
            },
          };
        });
        return;
      }

      // Plantar Semente (com Rotação de Safra & Fertilidade do Solo!)
      if (!plot.cropId && (state.selectedTool === 'plant' || state.selectedTool === 'harvest')) {
        const seedId = state.selectedSeed;
        const seedCount = state.seeds[seedId] || 0;
        if (seedCount <= 0) {
          showToast(`Sem sementes de ${CROPS[seedId].name}! Compre no Mercadinho.`);
          return;
        }

        const isRotation = Boolean(plot.lastCropId && plot.lastCropId !== seedId);
        const isSameCrop = Boolean(plot.lastCropId && plot.lastCropId === seedId);

        sound.playPlant();
        triggerPlayerAction('plant', 'Plantando');
        if (pc) spawnPlotEffect(pc.tx, pc.ty, 'plant');
        spawnFloatingText(
          `Plantou ${CROPS[seedId].name}`,
          'emerald',
          isRotation
            ? '♻ Rotação de Safra (+Fertilidade!)'
            : isSameCrop
            ? 'Solo repetido (-10% Fertilidade)'
            : undefined,
          floatX,
          floatY
        );

        setState((prev) => {
          if ((prev.seeds[seedId] || 0) <= 0) return prev;
          const nextPlots = [...prev.plots];
          const oldPlot = nextPlots[plotId];
          const prevFert = oldPlot.fertility ?? 100;
          const agronomyBonus = (prev.farmerSkills?.agronomy || 0) * 2;
          const nextFert =
            oldPlot.lastCropId && oldPlot.lastCropId !== seedId
              ? Math.min(125, prevFert + 12 + agronomyBonus)
              : oldPlot.lastCropId === seedId
              ? Math.max(50, prevFert - 10)
              : prevFert;
          const sprinklerSet = getSprinklerWateredPlotIds(prev.sprinklers);
          nextPlots[plotId] = {
            ...oldPlot,
            cropId: seedId,
            daysGrown: 0,
            isRegrowing: false,
            alchemicalBoost: false,
            growthProgress: 0,
            isWatered: prev.weather === 'rainy' || sprinklerSet.has(plotId),
            fertilized: false,
            regrowCount: 0,
            fertility: nextFert,
            lastCropId: seedId,
          };
          return {
            ...prev,
            plots: nextPlots,
            seeds: {
              ...prev.seeds,
              [seedId]: prev.seeds[seedId] - 1,
            },
          };
        });
        return;
      }

      // Regar (com Animação de Regador + Gotas!)
      if (
        state.selectedTool === 'water' ||
        (plot.cropId && !plot.isWatered && plot.growthProgress < 100 && state.selectedTool === 'harvest')
      ) {
        const targets =
          state.wateringCanLevel === 1
            ? [plotId]
            : state.wateringCanLevel === 2
            ? getTargetPlotIds(plotId, 1, state.plots)
            : getTargetPlotIds(plotId, 2, state.plots);

        const anyDry = targets.some((id) => state.plots[id]?.unlocked && !state.plots[id]?.isWatered);
        if (!anyDry) return;

        sound.playWater();
        triggerPlayerAction('water', 'Regando');
        targets.forEach((id) => {
          const tCoord = generatedWorld.plotCoords[id];
          if (tCoord && state.plots[id]?.unlocked) {
            spawnPlotEffect(tCoord.tx, tCoord.ty, 'water');
          }
        });
        spawnFloatingText(
          state.wateringCanLevel > 1 ? 'Irrigação em Área!' : 'Solo Regado!',
          'sky',
          'Crescerá na virada da noite!',
          floatX,
          floatY
        );

        setState((prev) => {
          const nextPlots = [...prev.plots];
          targets.forEach((id) => {
            if (nextPlots[id] && nextPlots[id].unlocked) {
              nextPlots[id] = { ...nextPlots[id], isWatered: true };
            }
          });
          return { ...prev, plots: nextPlots };
        });
        return;
      }

      // Adubar (com Animação de Adubo + +20% Fertilidade ou +50% com Adubo Alquímico do Mercador e +25% aceleração!)
      if (state.selectedTool === 'fertilize') {
        if (!plot.cropId || plot.fertilized || plot.growthProgress >= 100) return;
        if (state.fertilizerStock <= 0) {
          showToast('Sem Adubo Super Safra! Compre na Loja, Mercador Viajante ou entregue Encomendas.');
          return;
        }

        const hasAlchemyCharge =
          (state.dynamicEvents?.alchemicalFertilizerCharges || 0) > 0;
        const fertGain = hasAlchemyCharge ? 50 : 20;

        sound.playUpgrade();
        triggerPlayerAction('fertilize', hasAlchemyCharge ? 'Adubo Alquímico!' : 'Adubando');
        if (pc) spawnPlotEffect(pc.tx, pc.ty, 'fertilize');
        spawnFloatingText(
          hasAlchemyCharge ? 'Adubo Alquímico Dourado!' : 'Adubo Super Safra!',
          'amber',
          `+${fertGain}% Fertilidade & +25% Velocidade em Dias`,
          floatX,
          floatY
        );

        setState((prev) => {
          if (prev.fertilizerStock <= 0) return prev;
          const prevCharges = prev.dynamicEvents?.alchemicalFertilizerCharges || 0;
          const useAlchemy = prevCharges > 0;
          const gain = useAlchemy ? 50 : 20;
          const nextPlots = [...prev.plots];
          const curPlot = nextPlots[plotId];
          const oldFert = curPlot.fertility ?? 100;
          const cDef = curPlot.cropId ? CROPS[curPlot.cropId] : null;
          const targetDays =
            cDef && curPlot.isRegrowing && cDef.regrowDays
              ? cDef.regrowDays
              : cDef?.growthDays || 3;
          const boostedDays = Number(((curPlot.daysGrown ?? 0) + (useAlchemy ? 0.5 : 0.25)).toFixed(2));
          nextPlots[plotId] = {
            ...curPlot,
            fertilized: true,
            alchemicalBoost: useAlchemy || Boolean(curPlot.alchemicalBoost),
            fertility: Math.min(125, oldFert + gain),
            daysGrown: boostedDays,
            growthProgress: Math.min(100, Math.round((boostedDays / Math.max(1, targetDays)) * 100)),
          };
          return {
            ...prev,
            plots: nextPlots,
            fertilizerStock: prev.fertilizerStock - 1,
            dynamicEvents: prev.dynamicEvents
              ? {
                  ...prev.dynamicEvents,
                  alchemicalFertilizerCharges: useAlchemy
                    ? Math.max(0, prevCharges - 1)
                    : prevCharges,
                }
              : prev.dynamicEvents,
          };
        });
        return;
      }

      // Limpar Canteiro
      if (state.selectedTool === 'shovel' && plot.cropId) {
        sound.playPlant();
        triggerPlayerAction('harvest', 'Limpando');
        if (pc) spawnPlotEffect(pc.tx, pc.ty, 'harvest');
        setState((prev) => {
          const nextPlots = [...prev.plots];
          nextPlots[plotId] = {
            ...nextPlots[plotId],
            cropId: null,
            daysGrown: 0,
            isRegrowing: false,
            alchemicalBoost: false,
            growthProgress: 0,
            isWatered: false,
            fertilized: false,
            regrowCount: 0,
          };
          return { ...prev, plots: nextPlots };
        });
      }
    },
    [
      state,
      generatedWorld,
      totalInventoryCount,
      showToast,
      spawnFloatingText,
      triggerPlayerAction,
      spawnPlotEffect,
    ]
  );

  const handleAnimalPenInteract = (animalId: AnimalType, clientX: number, clientY: number) => {
    const pen = state.animalPens[animalId];
    const def = ANIMAL_PENS[animalId];
    const bld = generatedWorld.buildings.find((b) => b.animalType === animalId);

    if (!pen.unlocked) {
      setActiveModal('market');
      showToast(`Construa o ${def.buildingName} na aba Animais & Currais!`);
      return;
    }

    const floatX = Math.min(88, Math.max(12, (clientX / window.innerWidth) * 100));
    const floatY = Math.min(80, Math.max(18, (clientY / window.innerHeight) * 100));

    if (pen.readyProducts > 0) {
      if (totalInventoryCount + pen.readyProducts > state.barnCapacity) {
        showToast('Celeiro cheio! Venda produtos antes de recolher.');
        setActiveModal('barn');
        return;
      }
      sound.playHarvest();
      triggerPlayerAction('harvest', 'Recolhendo');
      if (bld) spawnPlotEffect(bld.tx + bld.w * 0.5 - 0.5, bld.ty + bld.h * 0.5, 'harvest');
      spawnFloatingText(
        `+${pen.readyProducts} ${def.productName}`,
        'emerald',
        `+${pen.readyProducts * 15} XP`,
        floatX,
        floatY
      );
      setState((prev) => {
        const currentPen = prev.animalPens[animalId];
        const qty = currentPen.readyProducts;
        if (qty <= 0) return prev;
        const lvl = addXpAndCoins(prev, qty * 15, 0);
        return {
          ...prev,
          xp: lvl.xp,
          level: lvl.level,
          inventory: {
            ...prev.inventory,
            [def.productId]: (prev.inventory[def.productId] || 0) + qty,
          },
          animalPens: {
            ...prev.animalPens,
            [animalId]: {
              ...currentPen,
              readyProducts: 0,
            },
          },
        };
      });
      return;
    }

    if ((state.inventory.animal_feed || 0) > 0 && pen.count > 0) {
      sound.playAnimal();
      triggerPlayerAction('feed', 'Alimentando');
      if (bld) spawnPlotEffect(bld.tx + bld.w * 0.5 - 0.5, bld.ty + bld.h * 0.5, 'feed');
      spawnFloatingText(`Alimentou ${def.name}`, 'amber', '+Ração no cocho', floatX, floatY);
      setState((prev) => {
        const feedAvail = prev.inventory.animal_feed || 0;
        if (feedAvail <= 0) return prev;
        const give = Math.min(2, feedAvail);
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            animal_feed: feedAvail - give,
          },
          animalPens: {
            ...prev.animalPens,
            [animalId]: {
              ...prev.animalPens[animalId],
              feedCount: prev.animalPens[animalId].feedCount + give,
            },
          },
        };
      });
    } else if (pen.count === 0) {
      setActiveModal('market');
      showToast(`Compre sua primeira ${def.name} na Loja!`);
    } else {
      showToast('Sem Ração Nutritiva! Produza no Moinho ou compre no Mercado.');
    }
  };

  // Interação ao clicar em qualquer construção do mundo 2D!
  const handleBuildingClick = (
    building: WorldBuilding,
    clientX: number,
    clientY: number
  ) => {
    if (building.id === 'mailbox') {
      setActiveModal('orders');
      return;
    }
    if (building.id === 'shipping_bin') {
      setActiveModal('barn');
      return;
    }
    if (building.id === 'market_stall' || building.id === 'tractor_garage') {
      setActiveModal('market');
      return;
    }
    if (building.id === 'farmhouse') {
      setActiveModal('customize');
      return;
    }
    if (building.id === 'mine_entrance') {
      setActiveModal('mine');
      return;
    }
    if (building.id === 'workbench') {
      setActiveModal('workbench');
      return;
    }
    if (building.id === 'fishing_pier') {
      setActiveModal('fishing');
      return;
    }
    if (building.id === 'well') {
      const dryPlots = state.plots.filter((p) => p.unlocked && p.cropId && !p.isWatered);
      if (dryPlots.length > 0) {
        sound.playWater();
        triggerPlayerAction('water', 'Regando Poço');
        dryPlots.slice(0, 9).forEach((p) => {
          const pc = generatedWorld.plotCoords[p.id];
          if (pc) spawnPlotEffect(pc.tx, pc.ty, 'water');
        });
        const floatX = Math.min(88, Math.max(12, (clientX / window.innerWidth) * 100));
        const floatY = Math.min(80, Math.max(18, (clientY / window.innerHeight) * 100));
        spawnFloatingText(
          'Água do Poço!',
          'sky',
          `Irrigou ${dryPlots.length} canteiros`,
          floatX,
          floatY
        );
        setState((prev) => ({
          ...prev,
          plots: prev.plots.map((p) =>
            p.unlocked && p.cropId ? { ...p, isWatered: true } : p
          ),
        }));
      } else {
        sound.playWater();
        showToast('Poço cristalino! Todas as suas plantações já estão bem regadas.');
      }
      return;
    }
    if (building.machineType) {
      const mac = state.machines[building.machineType];
      if (mac.readyOutputId) {
        handleCollectMachine(building.machineType);
      } else {
        setActiveModal('artisan');
      }
      return;
    }
    if (building.groveType) {
      const grove = state.groves?.[building.groveType];
      if (!grove?.unlocked) {
        setActiveModal('market');
        showToast(
          `Construa o ${GROVE_DEFS[building.groveType].name} na aba Expansão & Pomar da Loja!`
        );
      } else if (grove.readyProducts > 0) {
        handleCollectGrove(building.groveType, clientX, clientY);
      } else {
        showToast(
          `${GROVE_DEFS[building.groveType].name} Nv.${grove.level}/3 em produção (${Math.floor(
            grove.progress
          )}%). ${GROVE_DEFS[building.groveType].passiveBonusText}`
        );
      }
      return;
    }
    if (building.animalType) {
      handleAnimalPenInteract(building.animalType, clientX, clientY);
    }
  };

  const handleUnlockLotFromMap = (lotIndex: number) => {
    if (lotIndex !== state.unlockedLots) {
      showToast(`Desbloqueie o Lote #${state.unlockedLots + 1} primeiro!`);
      return;
    }
    const lotPrices = [0, 320, 750, 1500];
    const cost = lotPrices[lotIndex];
    if (state.coins < cost) {
      showToast(`Precisa de $${cost} para comprar o Lote #${lotIndex + 1}!`);
      return;
    }
    handleUpgradeTool('lot');
    spawnFloatingText(`Lote #${lotIndex + 1} Desbloqueado!`, 'emerald', '+9 Canteiros Férteis');
  };

  // Dormir na Casa da Fazenda: única forma de pular para o dia seguinte (06:00) mais cedo!
  const handleSleepUntilMorning = useCallback(() => {
    sound.playUpgrade();
    spawnFloatingText('Dormindo até 06:00...', 'sky', 'Lavouras regadas crescem durante a noite!');
    setState((prev) => {
      const hoursUntilMorning = Math.max(8, DAY_END_HOUR - prev.hour + 8);
      return performOvernightRollover(prev, hoursUntilMorning, true);
    });
  }, [performOvernightRollover, spawnFloatingText]);

  // =========================================================================
  // ATIVIDADE 1: A MINA / PEDREIRA (Gasta 2h por descida para extrair minérios)
  // =========================================================================
  const handleRunMineExpedition = (depthTier: 1 | 2 | 3): Partial<OreStock> | null => {
    const mp = state.miningProgress || DEFAULT_MINING_PROGRESS;
    if (state.hour + 2 > DAY_END_HOUR) {
      showToast('Tarde demais para descer à Mina! Vá dormir na Casa para amanhecer às 06:00.');
      return null;
    }
    if (mp.pickaxeLevel < depthTier) {
      showToast(`Evolua sua Picareta para o Nível ${depthTier} para explorar esta galeria!`);
      return null;
    }

    const pickBonus = mp.pickaxeLevel - 1;
    const loot: Partial<OreStock> = {};
    if (depthTier === 1) {
      loot.stone = 3 + Math.floor(Math.random() * 4) + pickBonus;
      loot.wood = 2 + Math.floor(Math.random() * 3);
      loot.copper = 2 + Math.floor(Math.random() * 3) + Math.floor(pickBonus * 0.7);
    } else if (depthTier === 2) {
      loot.stone = 2 + Math.floor(Math.random() * 3);
      loot.copper = 2 + Math.floor(Math.random() * 3) + Math.floor(pickBonus * 0.5);
      loot.iron = 2 + Math.floor(Math.random() * 3) + Math.floor(pickBonus * 0.6);
    } else {
      loot.iron = 2 + Math.floor(Math.random() * 3);
      loot.gold = 2 + Math.floor(Math.random() * 3) + Math.floor(pickBonus * 0.5);
      loot.stone = 1 + Math.floor(Math.random() * 2);
    }

    const totalMined = Object.values(loot).reduce((sum, v) => sum + (v || 0), 0);
    const xpGain = depthTier * 22;

    sound.playHarvest();
    triggerPlayerAction('build', 'Minerando');
    spawnFloatingText(
      `Expedição Nv.${depthTier} Concluída!`,
      'amber',
      `+${totalMined} minérios · +${xpGain} XP (-2h)`
    );

    setState((prev) => {
      const prevOres = prev.ores || { ...DEFAULT_ORES };
      const nextOres: OreStock = {
        wood: prevOres.wood + (loot.wood || 0),
        stone: prevOres.stone + (loot.stone || 0),
        copper: prevOres.copper + (loot.copper || 0),
        iron: prevOres.iron + (loot.iron || 0),
        gold: prevOres.gold + (loot.gold || 0),
      };
      const prevMp = prev.miningProgress || { ...DEFAULT_MINING_PROGRESS };
      const lvl = addXpAndCoins(prev, xpGain, 0);
      const prod = advanceProductionByHours(
        prev,
        2,
        prev.weather,
        prev.farmerSkills?.artisan || 0
      );
      return {
        ...prev,
        hour: Math.min(DAY_END_HOUR - 0.05, prev.hour + 2),
        xp: lvl.xp,
        level: lvl.level,
        ores: nextOres,
        groves: prod.nextGroves,
        animalPens: prod.nextAnimalPens,
        machines: prod.nextMachines,
        farmerSkills: prev.farmerSkills
          ? {
              ...prev.farmerSkills,
              skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
            }
          : prev.farmerSkills,
        miningProgress: {
          ...prevMp,
          totalExpeditions: (prevMp.totalExpeditions || 0) + 1,
          totalOresMined: (prevMp.totalOresMined || 0) + totalMined,
        },
      };
    });

    return loot;
  };

  const handleUpgradePickaxe = () => {
    const mp = state.miningProgress || DEFAULT_MINING_PROGRESS;
    const nextLvl = mp.pickaxeLevel + 1;
    const def = PICKAXE_UPGRADES.find((p) => p.level === nextLvl);
    if (!def) return;
    const ores = state.ores || DEFAULT_ORES;
    if (state.coins < def.coins) {
      showToast(`Precisa de $${def.coins} para forjar a ${def.name}!`);
      return;
    }
    if (
      ores.copper < def.copper ||
      ores.iron < def.iron ||
      ores.gold < def.gold
    ) {
      showToast(`Minérios insuficientes para forjar a ${def.name}!`);
      return;
    }

    sound.playUpgrade();
    spawnFloatingText(`${def.name} Forjada!`, 'emerald', `Picareta Nv.${nextLvl}/4`);
    setState((prev) => {
      const prevOres = { ...(prev.ores || DEFAULT_ORES) };
      prevOres.copper = Math.max(0, prevOres.copper - def.copper);
      prevOres.iron = Math.max(0, prevOres.iron - def.iron);
      prevOres.gold = Math.max(0, prevOres.gold - def.gold);
      const prevMp = prev.miningProgress || DEFAULT_MINING_PROGRESS;
      return {
        ...prev,
        coins: prev.coins - def.coins,
        ores: prevOres,
        miningProgress: {
          ...prevMp,
          pickaxeLevel: nextLvl,
          maxDepthUnlocked: Math.max(prevMp.maxDepthUnlocked, Math.min(3, nextLvl)),
        },
      };
    });
  };

  // =========================================================================
  // ATIVIDADE 2: PÍER DE PESCA NO RIO (Mini-game, Venda & Presentear Moradores)
  // =========================================================================
  const handleSpendFishingTime = (): boolean => {
    if (state.hour + 0.5 > DAY_END_HOUR) {
      showToast('Já escureceu no rio! Vá dormir na Casa para pescar amanhã.');
      return false;
    }
    sound.playWater();
    setState((prev) => {
      const prod = advanceProductionByHours(
        prev,
        0.5,
        prev.weather,
        prev.farmerSkills?.artisan || 0
      );
      return {
        ...prev,
        hour: Math.min(DAY_END_HOUR - 0.05, prev.hour + 0.5),
        groves: prod.nextGroves,
        animalPens: prod.nextAnimalPens,
        machines: prod.nextMachines,
      };
    });
    return true;
  };

  const handleCatchFish = (fishId: FishId) => {
    const fDef = FISH_DEFS[fishId];
    if (totalInventoryCount + 1 > storageDef.barnCapacity) {
      showToast(`Celeiro cheio (${totalInventoryCount}/${storageDef.barnCapacity})! Venda itens para guardar peixes.`);
      return;
    }
    sound.playHarvest();
    triggerPlayerAction('harvest', `Pescou ${fDef.name}!`);
    spawnFloatingText(`Pescou ${fDef.name}!`, 'sky', `+${fDef.xpReward} XP`);
    setState((prev) => {
      const nextQty = (prev.inventory[fishId] || 0) + 1;
      const lvl = addXpAndCoins(prev, fDef.xpReward, 0);
      const prevStats = prev.fishingStats || DEFAULT_FISHING_STATS;
      const prevBest = prevStats.bestFishId ? FISH_DEFS[prevStats.bestFishId] : null;
      const newBestId = !prevBest || fDef.baseSellPrice >= prevBest.baseSellPrice ? fishId : prevStats.bestFishId;
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: {
          ...prev.inventory,
          [fishId]: nextQty,
        },
        fishInventory: {
          ...DEFAULT_FISH_INVENTORY,
          ...(prev.fishInventory || {}),
          [fishId]: nextQty,
        },
        fishingStats: {
          totalCaught: (prevStats.totalCaught || 0) + 1,
          bestFishId: newBestId,
          caughtBySpecies: {
            ...(prevStats.caughtBySpecies || {}),
            [fishId]: ((prevStats.caughtBySpecies || {})[fishId] || 0) + 1,
          },
        },
        farmerSkills: prev.farmerSkills
          ? {
              ...prev.farmerSkills,
              skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
            }
          : prev.farmerSkills,
      };
    });
  };

  const handleSellFish = (fishId: FishId) => {
    handleSellProduct(fishId, 1);
  };

  const handleGiftFishForReputation = (fishId: FishId, clientName: string) => {
    if ((state.inventory[fishId] || 0) <= 0) return;
    const fDef = FISH_DEFS[fishId];
    sound.playUpgrade();
    spawnFloatingText(
      `+1 ❤ com ${clientName}!`,
      'emerald',
      `Presenteou ${fDef.name}`
    );
    showToast(`${clientName} adorou o ${fDef.name} fresco! Sua reputação subiu (+1 ❤)!`);
    setState((prev) => {
      const curQty = prev.inventory[fishId] || 0;
      if (curQty <= 0) return prev;
      const nextQty = curQty - 1;
      const prevRep = prev.clientReputation || {};
      const nextRepVal = Math.min(10, (prevRep[clientName] ?? 1) + 2);
      return {
        ...prev,
        inventory: {
          ...prev.inventory,
          [fishId]: nextQty,
        },
        fishInventory: {
          ...DEFAULT_FISH_INVENTORY,
          ...(prev.fishInventory || {}),
          [fishId]: nextQty,
        },
        clientReputation: {
          ...prevRep,
          [clientName]: nextRepVal,
        },
      };
    });
  };

  // =========================================================================
  // ATIVIDADE 3: OFICINA MECÂNICA (Aspersores, Auto-Alimentadores & Cabanas)
  // =========================================================================
  const handleCraftBasicSprinkler = (plotId: number) => {
    const cost = CRAFTING_COSTS.basicSprinkler;
    const ores = state.ores || DEFAULT_ORES;
    if (
      state.coins < cost.coins ||
      ores.copper < cost.copper ||
      ores.iron < cost.iron
    ) {
      showToast('Recursos insuficientes para fabricar o Aspersor Básico!');
      return;
    }
    const existing = state.sprinklers?.placed || [];
    if (existing.some((sp) => sp.tier === 'basic' && sp.plotId === plotId)) {
      showToast('Já existe um Aspersor Básico neste canteiro!');
      return;
    }
    sound.playUpgrade();
    const pc = generatedWorld.plotCoords[plotId];
    if (pc) spawnPlotEffect(pc.tx, pc.ty, 'water');
    spawnFloatingText('Aspersor Básico Instalado!', 'sky', 'Rega 5 canteiros todo dia às 06:00!');
    setState((prev) => {
      const prevSp = prev.sprinklers || DEFAULT_SPRINKLERS;
      const nextPlaced = [
        ...(prevSp.placed || []),
        { id: `sp_basic_${plotId}_${Date.now()}`, tier: 'basic' as const, plotId },
      ];
      const nextSprinklers = { ...prevSp, placed: nextPlaced };
      const covered = getSprinklerWateredPlotIds(nextSprinklers);
      return {
        ...prev,
        coins: prev.coins - cost.coins,
        ores: {
          ...(prev.ores || DEFAULT_ORES),
          copper: (prev.ores?.copper || 0) - cost.copper,
          iron: (prev.ores?.iron || 0) - cost.iron,
        },
        sprinklers: nextSprinklers,
        plots: prev.plots.map((p) =>
          p.unlocked && covered.has(p.id) ? { ...p, isWatered: true } : p
        ),
      };
    });
  };

  const handleCraftGoldSprinkler = (lotIndex: number) => {
    const cost = CRAFTING_COSTS.goldSprinkler;
    const ores = state.ores || DEFAULT_ORES;
    if (
      lotIndex >= state.unlockedLots ||
      state.coins < cost.coins ||
      ores.iron < cost.iron ||
      ores.gold < cost.gold
    ) {
      showToast('Recursos insuficientes ou lote bloqueado para o Aspersor de Ouro!');
      return;
    }
    const existing = state.sprinklers?.placed || [];
    if (existing.some((sp) => sp.tier === 'gold' && sp.lotIndex === lotIndex)) {
      showToast(`O Lote #${lotIndex + 1} já possui um Aspersor de Ouro!`);
      return;
    }
    sound.playUpgrade();
    const pc = generatedWorld.plotCoords[lotIndex * 9 + 4];
    if (pc) spawnPlotEffect(pc.tx, pc.ty, 'water');
    spawnFloatingText(
      `Aspersor de Ouro no Lote #${lotIndex + 1}!`,
      'amber',
      'Rega todo o lote automaticamente às 06:00!'
    );
    setState((prev) => {
      const prevSp = prev.sprinklers || DEFAULT_SPRINKLERS;
      const nextPlaced = [
        ...(prevSp.placed || []),
        { id: `sp_gold_${lotIndex}_${Date.now()}`, tier: 'gold' as const, lotIndex },
      ];
      const nextSprinklers = { ...prevSp, placed: nextPlaced };
      const covered = getSprinklerWateredPlotIds(nextSprinklers);
      return {
        ...prev,
        coins: prev.coins - cost.coins,
        ores: {
          ...(prev.ores || DEFAULT_ORES),
          iron: (prev.ores?.iron || 0) - cost.iron,
          gold: (prev.ores?.gold || 0) - cost.gold,
        },
        sprinklers: nextSprinklers,
        plots: prev.plots.map((p) =>
          p.unlocked && covered.has(p.id) ? { ...p, isWatered: true } : p
        ),
      };
    });
  };

  const handleCraftAutoFeeder = (animalType: AnimalType) => {
    const cost = CRAFTING_COSTS.autoFeeder;
    const ores = state.ores || DEFAULT_ORES;
    const pen = state.animalPens[animalType];
    if (!pen?.unlocked) {
      showToast(`Construa o ${ANIMAL_PENS[animalType].buildingName} primeiro!`);
      return;
    }
    if (state.sprinklers?.autoFeeders?.[animalType]) return;
    if (
      state.coins < cost.coins ||
      ores.iron < cost.iron ||
      ores.wood < cost.wood
    ) {
      showToast('Recursos insuficientes para o Auto-Alimentador de Curral!');
      return;
    }
    sound.playUpgrade();
    spawnFloatingText(
      `Auto-Alimentador no ${ANIMAL_PENS[animalType].buildingName}!`,
      'emerald',
      'Puxa Ração do Silo automaticamente às 06:00!'
    );
    setState((prev) => {
      const prevSp = prev.sprinklers || DEFAULT_SPRINKLERS;
      return {
        ...prev,
        coins: prev.coins - cost.coins,
        ores: {
          ...(prev.ores || DEFAULT_ORES),
          iron: (prev.ores?.iron || 0) - cost.iron,
          wood: (prev.ores?.wood || 0) - cost.wood,
        },
        sprinklers: {
          ...prevSp,
          autoFeeders: {
            ...(prevSp.autoFeeders || DEFAULT_SPRINKLERS.autoFeeders),
            [animalType]: true,
          },
        },
      };
    });
  };

  const handleBuildStaffFacility = (facility: 'fieldCabin' | 'commercialOffice') => {
    const unlockedBld = state.unlockedBuildings || DEFAULT_UNLOCKED_BUILDINGS;
    if (unlockedBld[facility]) return;
    const ores = state.ores || DEFAULT_ORES;

    if (facility === 'fieldCabin') {
      const c = CRAFTING_COSTS.fieldCabin;
      if (
        state.coins < c.coins ||
        ores.copper < c.copper ||
        ores.iron < c.iron ||
        ores.stone < c.stone
      ) {
        showToast('Recursos insuficientes para construir a Cabana do Campo!');
        return;
      }
      sound.playUpgrade();
      spawnFloatingText('Cabana do Campo Construída!', 'emerald', 'Infraestrutura do Tonho pronta!');
      setState((prev) => ({
        ...prev,
        coins: prev.coins - c.coins,
        ores: {
          ...(prev.ores || DEFAULT_ORES),
          copper: (prev.ores?.copper || 0) - c.copper,
          iron: (prev.ores?.iron || 0) - c.iron,
          stone: (prev.ores?.stone || 0) - c.stone,
        },
        unlockedBuildings: {
          ...(prev.unlockedBuildings || DEFAULT_UNLOCKED_BUILDINGS),
          fieldCabin: true,
        },
      }));
      return;
    }

    const c = CRAFTING_COSTS.commercialOffice;
    if (
      state.coins < c.coins ||
      ores.gold < c.gold ||
      ores.iron < c.iron ||
      ores.wood < c.wood
    ) {
      showToast('Recursos insuficientes para construir o Escritório Comercial!');
      return;
    }
    sound.playUpgrade();
    spawnFloatingText(
      'Escritório Comercial Construído!',
      'amber',
      'Infraestrutura da Dona Benta pronta!'
    );
    setState((prev) => ({
      ...prev,
      coins: prev.coins - c.coins,
      ores: {
        ...(prev.ores || DEFAULT_ORES),
        gold: (prev.ores?.gold || 0) - c.gold,
        iron: (prev.ores?.iron || 0) - c.iron,
        wood: (prev.ores?.wood || 0) - c.wood,
      },
      unlockedBuildings: {
        ...(prev.unlockedBuildings || DEFAULT_UNLOCKED_BUILDINGS),
        commercialOffice: true,
      },
    }));
  };

  const handleUpdateWorkerRules = (updates: Partial<WorkerRulesState>) => {
    setState((prev) => ({
      ...prev,
      workerRules: {
        ...(prev.workerRules || DEFAULT_WORKER_RULES),
        ...updates,
      },
    }));
  };

  // Handlers de Loja, Celeiro, Artesanal, Equipe e Encomendas (com limites físicos reais do Silo e do Celeiro!)
  const handleBuySeed = (cropId: CropId, amount: number) => {
    const siloCap = storageDef.siloCapacity;
    const siloFree = Math.max(0, siloCap - siloOccupancy.total);
    if (siloFree <= 0) {
      showToast(
        `Silo cheio (${siloOccupancy.total}/${siloCap})! Plante sementes ou expanda o Silo (Máx Nv.5).`
      );
      return;
    }
    const buyQty = Math.min(amount, siloFree);
    const cost = CROPS[cropId].seedPrice * buyQty;
    if (state.coins < cost) return;
    sound.playCoin();
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      selectedSeed: cropId,
      selectedTool: 'plant',
      seeds: {
        ...prev.seeds,
        [cropId]: (prev.seeds[cropId] || 0) + buyQty,
      },
    }));
    showToast(
      `Guardou +${buyQty} sementes de ${CROPS[cropId].name} no Silo (${
        siloOccupancy.total + buyQty
      }/${siloCap})!`
    );
  };

  const handleBuyFertilizer = (amount: number) => {
    const siloCap = storageDef.siloCapacity;
    const siloFree = Math.max(0, siloCap - siloOccupancy.total);
    if (siloFree <= 0) {
      showToast(
        `Silo cheio (${siloOccupancy.total}/${siloCap})! Use adubo na lavoura ou expanda o Silo.`
      );
      return;
    }
    const buyQty = Math.min(amount, siloFree);
    const cost = Math.round((45 / 3) * buyQty);
    if (state.coins < cost) return;
    sound.playCoin();
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      fertilizerStock: prev.fertilizerStock + buyQty,
    }));
    showToast(
      `Guardou +${buyQty} Adubo Super Safra no Silo (${siloOccupancy.total + buyQty}/${siloCap})!`
    );
  };

  const handleBuyFeed = (amount: number) => {
    const siloCap = storageDef.siloCapacity;
    const siloFree = Math.max(0, siloCap - siloOccupancy.total);
    if (siloFree <= 0) {
      showToast(
        `Silo cheio (${siloOccupancy.total}/${siloCap})! Alimente os animais ou expanda o Silo.`
      );
      return;
    }
    const buyQty = Math.min(amount, siloFree);
    const cost = Math.round((60 / 5) * buyQty);
    if (state.coins < cost) return;
    sound.playCoin();
    setState((prev) => ({
      ...prev,
      coins: prev.coins - cost,
      inventory: {
        ...prev.inventory,
        animal_feed: (prev.inventory.animal_feed || 0) + buyQty,
      },
    }));
    showToast(
      `Guardou +${buyQty} Rações Nutritivas no Silo (${siloOccupancy.total + buyQty}/${siloCap})!`
    );
  };

  const handleUpgradeTool = (
    type: 'wateringCan' | 'sickle' | 'tractor' | 'barn' | 'lot' | 'scarecrow'
  ) => {
    if (type === 'scarecrow') {
      const alreadyHas = Boolean(state.hasScarecrow || state.dynamicEvents?.hasScarecrow);
      if (alreadyHas) {
        showToast('O Espantalho Guardião já está instalado e protegendo toda a sua lavoura!');
        return;
      }
      if (state.coins < SCARECROW_PRICE) {
        showToast(
          `Precisa de $${SCARECROW_PRICE} para comprar o Espantalho Guardião e expulsar os corvos!`
        );
        setActiveModal('market');
        return;
      }

      const activeCrowsCount = state.dynamicEvents?.crows?.length || 0;
      sound.playUpgrade();
      spawnConstructionAnim(12, 10, 1, 1, 'Instalando Espantalho Guardião');
      triggerPlayerAction('build', 'Instalando Espantalho');
      spawnFloatingText(
        'Espantalho Guardião Instalado!',
        'emerald',
        activeCrowsCount > 0
          ? `${activeCrowsCount} corvo(s) expulso(s) · Lavoura 100% protegida!`
          : 'Corvos expulsos da fazenda para sempre!'
      );
      showToast(
        'Espantalho Guardião instalado! Todos os corvos foram expulsos e não voltarão mais à fazenda!'
      );

      setState((prev) => {
        if (prev.hasScarecrow || prev.dynamicEvents?.hasScarecrow || prev.coins < SCARECROW_PRICE) {
          return prev;
        }
        const prevDyn = prev.dynamicEvents || DEFAULT_DYNAMIC_EVENTS;
        const expelled = prevDyn.crows?.length || 0;
        return {
          ...prev,
          coins: prev.coins - SCARECROW_PRICE,
          hasScarecrow: true,
          dynamicEvents: {
            ...prevDyn,
            hasScarecrow: true,
            crows: [],
            crowsScaredTotal: (prevDyn.crowsScaredTotal || 0) + expelled,
          },
        };
      });
      return;
    }

    if (type === 'barn') {
      if (state.barnLevel >= MAX_BARN_LEVEL) {
        showToast('O Complexo Celeiro & Silo já atingiu a Expansão Máxima (Nível 5/5)!');
        return;
      }
      const nextTier = STORAGE_LEVELS[state.barnLevel + 1];
      if (!nextTier) return;
      if (state.level < nextTier.unlockFarmLevel) {
        showToast(`Requer Nível ${nextTier.unlockFarmLevel} da Fazenda para esta expansão!`);
        return;
      }
      if (state.coins < nextTier.upgradeCost) {
        showToast(`Precisa de $${nextTier.upgradeCost} para evoluir o Celeiro & Silo!`);
        return;
      }

      sound.playUpgrade();
      const bin = generatedWorld.buildings.find((b) => b.id === 'shipping_bin');
      if (bin) {
        spawnConstructionAnim(
          bin.tx,
          bin.ty - 0.5,
          bin.w + 0.5,
          bin.h + 0.5,
          `Expandindo p/ Nv.${nextTier.level}/${MAX_BARN_LEVEL}`
        );
      }
      triggerPlayerAction('build', 'Ampliando Celeiro & Silo');
      showToast(
        `Evoluído para ${nextTier.name} (Celeiro: ${nextTier.barnCapacity} | Silo: ${nextTier.siloCapacity})!`
      );

      setState((prev) => {
        if (prev.barnLevel >= MAX_BARN_LEVEL) return prev;
        const targetTier = STORAGE_LEVELS[prev.barnLevel + 1];
        if (!targetTier || prev.coins < targetTier.upgradeCost) return prev;
        return {
          ...prev,
          coins: prev.coins - targetTier.upgradeCost,
          barnLevel: targetTier.level,
          barnCapacity: targetTier.barnCapacity,
          siloCapacity: targetTier.siloCapacity,
        };
      });
      return;
    }

    sound.playUpgrade();

    if (type === 'tractor') {
      const gar = generatedWorld.buildings.find((b) => b.id === 'tractor_garage');
      if (gar) {
        spawnConstructionAnim(
          gar.tx,
          gar.ty,
          gar.w,
          gar.h,
          `Oficina do Trator Nv.${state.tractorLevel + 1}`
        );
      }
      triggerPlayerAction('build', 'Montando Trator');
    } else if (type === 'lot') {
      const lb = generatedWorld.lotBounds[state.unlockedLots];
      if (lb) {
        spawnConstructionAnim(
          lb.tx,
          lb.ty,
          lb.w,
          lb.h,
          `Preparando Lote Agrícola #${state.unlockedLots + 1}`
        );
      }
      triggerPlayerAction('build', 'Expandindo');
    }

    setState((prev) => {
      if (type === 'wateringCan') {
        const prices = [0, 180, 480];
        const cost = prices[prev.wateringCanLevel];
        if (prev.coins < cost || prev.wateringCanLevel >= 3) return prev;
        return { ...prev, coins: prev.coins - cost, wateringCanLevel: prev.wateringCanLevel + 1 };
      }
      if (type === 'sickle') {
        const prices = [0, 220, 560];
        const cost = prices[prev.sickleLevel];
        if (prev.coins < cost || prev.sickleLevel >= 3) return prev;
        return { ...prev, coins: prev.coins - cost, sickleLevel: prev.sickleLevel + 1 };
      }
      if (type === 'tractor') {
        const prices = [650, 1400, 2800];
        const cost = prices[prev.tractorLevel];
        if (prev.coins < cost || prev.tractorLevel >= 3) return prev;
        return {
          ...prev,
          coins: prev.coins - cost,
          tractorLevel: prev.tractorLevel + 1,
          selectedTool: 'tractor',
        };
      }
      if (type === 'lot') {
        const prices = [0, 320, 750, 1500];
        const cost = prices[prev.unlockedLots];
        if (prev.coins < cost || prev.unlockedLots >= 4) return prev;
        const nextLotIdx = prev.unlockedLots;
        const nextPlots = prev.plots.map((p) =>
          p.lotIndex === nextLotIdx ? { ...p, unlocked: true } : p
        );
        return {
          ...prev,
          coins: prev.coins - cost,
          unlockedLots: prev.unlockedLots + 1,
          plots: nextPlots,
        };
      }
      return prev;
    });
  };

  const handleUnlockAnimalPen = (type: AnimalType) => {
    const def = ANIMAL_PENS[type];
    if (state.coins < def.buildPrice) return;
    sound.playUpgrade();

    const bld = generatedWorld.buildings.find((b) => b.animalType === type);
    if (bld) {
      spawnConstructionAnim(bld.tx, bld.ty, bld.w, bld.h, `Construindo ${def.buildingName}`);
    }
    triggerPlayerAction('build', 'Construindo');

    setState((prev) => ({
      ...prev,
      coins: prev.coins - def.buildPrice,
      animalPens: {
        ...prev.animalPens,
        [type]: { ...prev.animalPens[type], unlocked: true, count: 1, feedCount: 2 },
      },
    }));
    showToast(`${def.buildingName} em construção no seu mundo!`);
  };

  const handleBuyAnimal = (type: AnimalType) => {
    const def = ANIMAL_PENS[type];
    const pen = state.animalPens[type];
    if (!pen.unlocked || pen.count >= def.maxCapacity || state.coins < def.animalPrice) return;
    sound.playAnimal();
    const bld = generatedWorld.buildings.find((b) => b.animalType === type);
    if (bld) {
      spawnPlotEffect(bld.tx + bld.w * 0.5, bld.ty + bld.h * 0.5, 'feed');
    }
    setState((prev) => ({
      ...prev,
      coins: prev.coins - def.animalPrice,
      animalPens: {
        ...prev.animalPens,
        [type]: {
          ...prev.animalPens[type],
          count: prev.animalPens[type].count + 1,
          feedCount: prev.animalPens[type].feedCount + 1,
        },
      },
    }));
    showToast(`Nova ${def.name} solta no ${def.buildingName}!`);
  };

  const handleSellProduct = (productId: ProductId, amount: number | 'all') => {
    const currentCount = state.inventory[productId] || 0;
    if (currentCount <= 0) return;
    const qty = amount === 'all' ? currentCount : Math.min(amount, currentCount);
    const mult = state.marketMultipliers[productId] || 1;
    const commerceBonus = 1 + (state.farmerSkills?.commerce || 0) * 0.08;
    const unitPrice = Math.round(PRODUCTS[productId].baseSellPrice * mult * commerceBonus);

    // Calcular Bônus de Estrelas de Qualidade (3★ Ouro = +80%, 2★ Prata = +35%)
    const qEntry = state.qualityStock?.[productId] || { silver: 0, gold: 0 };
    const goldSold = Math.min(qty, qEntry.gold);
    const silverSold = Math.min(qty - goldSold, qEntry.silver);
    const normalSold = Math.max(0, qty - goldSold - silverSold);
    const totalEarned = Math.round(
      normalSold * unitPrice + silverSold * unitPrice * 1.35 + goldSold * unitPrice * 1.8
    );

    sound.playCoin();
    triggerPlayerAction('sell', 'Vendendo');
    const bin = generatedWorld.buildings.find((b) => b.id === 'shipping_bin');
    if (bin) spawnPlotEffect(bin.tx + 0.5, bin.ty + 0.3, 'sell');
    spawnFloatingText(
      `+$${totalEarned}`,
      'amber',
      goldSold > 0 || silverSold > 0
        ? `Vendeu ${qty}x ${PRODUCTS[productId].name} (★ Bônus Qualidade!)`
        : `Vendeu ${qty}x ${PRODUCTS[productId].name}`
    );

    setState((prev) => {
      const prevQ = prev.qualityStock?.[productId] || { silver: 0, gold: 0 };
      const gSold = Math.min(qty, prevQ.gold);
      const sSold = Math.min(qty - gSold, prevQ.silver);
      const nextProdQty = Math.max(0, (prev.inventory[productId] || 0) - qty);
      const nextFishInv: Record<FishId, number> | undefined =
        productId in FISH_DEFS
          ? {
              ...DEFAULT_FISH_INVENTORY,
              ...(prev.fishInventory || {}),
              [productId]: nextProdQty,
            }
          : prev.fishInventory;
      return {
        ...prev,
        coins: prev.coins + totalEarned,
        inventory: { ...prev.inventory, [productId]: nextProdQty },
        fishInventory: nextFishInv,
        qualityStock: {
          ...(prev.qualityStock || {}),
          [productId]: {
            gold: Math.max(0, prevQ.gold - gSold),
            silver: Math.max(0, prevQ.silver - sSold),
          },
        },
        weeklyFinance: prev.weeklyFinance
          ? {
              ...prev.weeklyFinance,
              weekEarned: prev.weeklyFinance.weekEarned + totalEarned,
            }
          : prev.weeklyFinance,
        stats: { ...prev.stats, totalEarned: prev.stats.totalEarned + totalEarned },
      };
    });
  };

  const handleSellAllBarn = () => {
    let earned = 0;
    const nextInv = { ...state.inventory };
    const commerceBonus = 1 + (state.farmerSkills?.commerce || 0) * 0.08;
    (Object.keys(nextInv) as ProductId[]).forEach((id) => {
      if (id === 'animal_feed') return;
      const qty = nextInv[id] || 0;
      if (qty > 0) {
        const mult = state.marketMultipliers[id] || 1;
        const unitPrice = Math.round(PRODUCTS[id].baseSellPrice * mult * commerceBonus);
        const qEntry = state.qualityStock?.[id] || { silver: 0, gold: 0 };
        const goldSold = Math.min(qty, qEntry.gold);
        const silverSold = Math.min(qty - goldSold, qEntry.silver);
        const normalSold = Math.max(0, qty - goldSold - silverSold);
        earned += Math.round(
          normalSold * unitPrice + silverSold * unitPrice * 1.35 + goldSold * unitPrice * 1.8
        );
        nextInv[id] = 0;
      }
    });

    if (earned <= 0) return;
    sound.playCoin();
    triggerPlayerAction('sell', 'Vendendo Safra');
    const bin = generatedWorld.buildings.find((b) => b.id === 'shipping_bin');
    if (bin) spawnPlotEffect(bin.tx + 0.5, bin.ty + 0.3, 'sell');
    spawnFloatingText(`+$${earned}`, 'amber', 'Safra Vendida com Bônus de Estrelas!');
    setState((prev) => ({
      ...prev,
      coins: prev.coins + earned,
      inventory: nextInv,
      fishInventory: { ...DEFAULT_FISH_INVENTORY },
      qualityStock: {},
      weeklyFinance: prev.weeklyFinance
        ? {
            ...prev.weeklyFinance,
            weekEarned: prev.weeklyFinance.weekEarned + earned,
          }
        : prev.weeklyFinance,
      stats: { ...prev.stats, totalEarned: prev.stats.totalEarned + earned },
    }));
  };

  const handleUnlockMachine = (type: MachineType) => {
    const mac = state.machines[type];
    if (state.coins < mac.buildPrice) return;
    sound.playUpgrade();

    const bld = generatedWorld.buildings.find((b) => b.machineType === type);
    if (bld) {
      spawnConstructionAnim(bld.tx, bld.ty, bld.w, bld.h, `Construindo ${mac.name}`);
    }
    triggerPlayerAction('build', 'Construindo Usina');

    setState((prev) => ({
      ...prev,
      coins: prev.coins - mac.buildPrice,
      machines: { ...prev.machines, [type]: { ...prev.machines[type], unlocked: true } },
    }));
    showToast(`${mac.name} sendo construído no oeste da fazenda!`);
  };

  const handleStartRecipe = (recipeId: string) => {
    const recipe = RECIPES.find((r) => r.id === recipeId);
    if (!recipe) return;
    const mac = state.machines[recipe.machine];
    if (!mac.unlocked || mac.activeRecipeId || mac.readyOutputId) return;

    const hasAll = recipe.ingredients.every(
      (ing) => (state.inventory[ing.itemId] || 0) >= ing.count
    );
    if (!hasAll) return;

    sound.playPlant();
    const bld = generatedWorld.buildings.find((b) => b.machineType === recipe.machine);
    if (bld) spawnPlotEffect(bld.tx + 1, bld.ty + 1, 'fertilize');
    setState((prev) => {
      const nextInv = { ...prev.inventory };
      recipe.ingredients.forEach((ing) => {
        nextInv[ing.itemId] -= ing.count;
      });
      return {
        ...prev,
        inventory: nextInv,
        machines: {
          ...prev.machines,
          [recipe.machine]: {
            ...prev.machines[recipe.machine],
            activeRecipeId: recipe.id,
            progress: 0,
          },
        },
      };
    });
  };

  const handleCollectMachine = (type: MachineType) => {
    const mac = state.machines[type];
    if (!mac.readyOutputId || mac.readyCount <= 0) return;

    if (mac.readyOutputId === 'animal_feed') {
      if (siloOccupancy.total + mac.readyCount > storageDef.siloCapacity) {
        showToast(
          `Silo cheio (${siloOccupancy.total}/${storageDef.siloCapacity})! Alimente os animais nos currais ou expanda o Silo.`
        );
        setActiveModal('barn');
        return;
      }
    } else if (totalInventoryCount + mac.readyCount > storageDef.barnCapacity) {
      showToast(
        `Celeiro cheio (${totalInventoryCount}/${storageDef.barnCapacity})! Venda produtos antes de recolher.`
      );
      setActiveModal('barn');
      return;
    }

    const prodName = PRODUCTS[mac.readyOutputId].name;
    sound.playHarvest();
    triggerPlayerAction('harvest', 'Recolhendo');
    const bld = generatedWorld.buildings.find((b) => b.machineType === type);
    if (bld) spawnPlotEffect(bld.tx + 1, bld.ty + 1, 'harvest');
    spawnFloatingText(`+${mac.readyCount} ${prodName}`, 'emerald', '+45 XP Artesanal');

    setState((prev) => {
      const m = prev.machines[type];
      if (!m.readyOutputId) return prev;
      const outId = m.readyOutputId;
      const outQty = m.readyCount;
      const lvl = addXpAndCoins(prev, 45, 0);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        inventory: { ...prev.inventory, [outId]: (prev.inventory[outId] || 0) + outQty },
        machines: { ...prev.machines, [type]: { ...m, readyOutputId: null, readyCount: 0 } },
      };
    });
  };

  const handleHireStaff = (staffId: StaffId) => {
    const def = STAFF_MEMBERS[staffId];
    const unlock = getStaffUnlockStatus(staffId, state);
    if (!unlock.canHire) {
      showToast(`Conclua todos os requisitos de infraestrutura e progressão para contratar ${def.name}!`);
      return;
    }
    if (state.coins < def.hireCost) return;
    sound.playUpgrade();
    setState((prev) => {
      const nextOres = { ...(prev.ores || DEFAULT_ORES) };
      if (unlock.oreCost) {
        Object.entries(unlock.oreCost).forEach(([oId, qty]) => {
          nextOres[oId as OreId] = Math.max(0, (nextOres[oId as OreId] || 0) - (qty || 0));
        });
      }
      return {
        ...prev,
        coins: prev.coins - def.hireCost,
        ores: nextOres,
        staff: { ...prev.staff, [staffId]: { id: staffId, hired: true, active: true, level: 1 } },
      };
    });
    showToast(`${def.name} chegou à fazenda e já está indo trabalhar no campo!`);
  };

  const handleToggleStaff = (staffId: StaffId) => {
    setState((prev) => ({
      ...prev,
      staff: {
        ...prev.staff,
        [staffId]: { ...prev.staff[staffId], active: !prev.staff[staffId].active },
      },
    }));
  };

  const handleTrainStaff = (staffId: StaffId) => {
    const stf = state.staff[staffId];
    const def = STAFF_MEMBERS[staffId];
    const currentLvl = stf.level || 1;
    if (!stf.hired || currentLvl >= 5) return;
    const cost = getStaffTrainCost(staffId, currentLvl);
    if (state.coins < cost) {
      showToast(`Precisa de $${cost} para treinar ${def.name} para o Nível ${currentLvl + 1}!`);
      return;
    }
    sound.playUpgrade();
    spawnFloatingText(
      `${def.name} Nv.${currentLvl + 1}/5!`,
      'emerald',
      '+16% Velocidade & +Qualidade ★'
    );
    setState((prev) => {
      const s = prev.staff[staffId];
      const lvl = s.level || 1;
      if (!s.hired || lvl >= 5) return prev;
      const c = getStaffTrainCost(staffId, lvl);
      if (prev.coins < c) return prev;
      return {
        ...prev,
        coins: prev.coins - c,
        staff: {
          ...prev.staff,
          [staffId]: {
            ...s,
            level: lvl + 1,
          },
        },
      };
    });
    showToast(`${def.name} evoluiu para o Nível ${currentLvl + 1}/5!`);
  };

  const handleLearnSkill = (skillId: 'agronomy' | 'artisan' | 'commerce') => {
    const skills = state.farmerSkills || { skillPoints: 0, agronomy: 0, artisan: 0, commerce: 0 };
    const def = FARMER_SKILL_DEFS[skillId];
    const currentLvl = skills[skillId] || 0;
    if (skills.skillPoints <= 0 || currentLvl >= def.maxLevel) return;
    sound.playUpgrade();
    spawnFloatingText(
      `${def.name} Nv.${currentLvl + 1}!`,
      'amber',
      def.bonusPerLevel
    );
    setState((prev) => {
      const sk = prev.farmerSkills || { skillPoints: 0, agronomy: 0, artisan: 0, commerce: 0 };
      if (sk.skillPoints <= 0 || sk[skillId] >= def.maxLevel) return prev;
      return {
        ...prev,
        farmerSkills: {
          ...sk,
          skillPoints: sk.skillPoints - 1,
          [skillId]: sk[skillId] + 1,
        },
      };
    });
  };

  const handleUnlockOrUpgradeGrove = (groveType: GroveType) => {
    const def = GROVE_DEFS[groveType];
    const currentGrove = state.groves?.[groveType] || {
      id: groveType,
      unlocked: false,
      level: 1,
      progress: 0,
      readyProducts: 0,
    };
    if (state.level < def.unlockLevel) {
      showToast(`Requer Nível ${def.unlockLevel} da Fazenda para o ${def.name}!`);
      return;
    }

    const cost = !currentGrove.unlocked
      ? def.buildPrice
      : currentGrove.level < def.maxLevel
      ? def.upgradePrices[currentGrove.level]
      : 0;

    if (currentGrove.unlocked && currentGrove.level >= def.maxLevel) return;
    if (state.coins < cost) {
      showToast(`Precisa de $${cost} para ${!currentGrove.unlocked ? 'construir' : 'evoluir'} o ${def.name}!`);
      return;
    }

    sound.playUpgrade();
    const bld = generatedWorld.buildings.find((b) => b.groveType === groveType);
    if (bld) {
      spawnConstructionAnim(
        bld.tx,
        bld.ty,
        bld.w,
        bld.h,
        !currentGrove.unlocked
          ? `Construindo ${def.name}`
          : `Evoluindo ${def.name} Nv.${currentGrove.level + 1}`
      );
    }
    triggerPlayerAction('build', !currentGrove.unlocked ? `Construindo ${def.name}` : `Evoluindo ${def.name}`);

    setState((prev) => {
      const g = prev.groves?.[groveType] || {
        id: groveType,
        unlocked: false,
        level: 1,
        progress: 0,
        readyProducts: 0,
      };
      const c = !g.unlocked
        ? def.buildPrice
        : g.level < def.maxLevel
        ? def.upgradePrices[g.level]
        : 0;
      if (prev.coins < c) return prev;
      return {
        ...prev,
        coins: prev.coins - c,
        groves: {
          ...(prev.groves || {
            orchard: { id: 'orchard', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
            apiary: { id: 'apiary', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
          }),
          [groveType]: {
            ...g,
            unlocked: true,
            level: !g.unlocked ? 1 : Math.min(def.maxLevel, g.level + 1),
            readyProducts: !g.unlocked ? 2 : g.readyProducts,
          },
        },
      };
    });
    showToast(
      !currentGrove.unlocked
        ? `${def.name} construído no bosque oeste! (${def.passiveBonusText})`
        : `${def.name} evoluído para o Nível ${currentGrove.level + 1}/${def.maxLevel}!`
    );
  };

  const handleCollectGrove = (groveType: GroveType, clientX?: number, clientY?: number) => {
    const grove = state.groves?.[groveType];
    if (!grove?.unlocked || grove.readyProducts <= 0) return;
    const def = GROVE_DEFS[groveType];

    if (totalInventoryCount + grove.readyProducts > storageDef.barnCapacity) {
      showToast('Celeiro cheio! Venda produtos antes de colher do Pomar/Apiário.');
      setActiveModal('barn');
      return;
    }

    const floatX = clientX ? Math.min(88, Math.max(12, (clientX / window.innerWidth) * 100)) : 35;
    const floatY = clientY ? Math.min(80, Math.max(18, (clientY / window.innerHeight) * 100)) : 45;
    const starRoll = rollQualityStars({
      artisanLevel: state.farmerSkills?.artisan || 0,
    });
    const starLabel =
      starRoll === 3 ? ' ★★★ Ouro!' : starRoll === 2 ? ' ★★ Prata!' : '';

    sound.playHarvest();
    triggerPlayerAction('harvest', `Colhendo ${PRODUCTS[def.productId].name}`);
    const bld = generatedWorld.buildings.find((b) => b.groveType === groveType);
    if (bld) spawnPlotEffect(bld.tx + 1, bld.ty + 1, 'harvest');
    spawnFloatingText(
      `+${grove.readyProducts} ${PRODUCTS[def.productId].name}${starLabel}`,
      starRoll >= 2 ? 'amber' : 'emerald',
      `+${grove.readyProducts * 20} XP`,
      floatX,
      floatY
    );

    setState((prev) => {
      const g = prev.groves?.[groveType];
      if (!g?.unlocked || g.readyProducts <= 0) return prev;
      const qty = g.readyProducts;
      const nextQuality = { ...(prev.qualityStock || {}) };
      const qEntry = { ...(nextQuality[def.productId] || { silver: 0, gold: 0 }) };
      if (starRoll === 3) qEntry.gold += qty;
      else if (starRoll === 2) qEntry.silver += qty;
      nextQuality[def.productId] = qEntry;

      const lvl = addXpAndCoins(prev, qty * 20, 0);
      return {
        ...prev,
        xp: lvl.xp,
        level: lvl.level,
        qualityStock: nextQuality,
        farmerSkills: prev.farmerSkills
          ? {
              ...prev.farmerSkills,
              skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
            }
          : prev.farmerSkills,
        inventory: {
          ...prev.inventory,
          [def.productId]: (prev.inventory[def.productId] || 0) + qty,
        },
        groves: {
          ...(prev.groves || {
            orchard: { id: 'orchard', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
            apiary: { id: 'apiary', unlocked: false, level: 1, progress: 0, readyProducts: 0 },
          }),
          [groveType]: {
            ...g,
            readyProducts: 0,
          },
        },
      };
    });
  };

  const handleCompleteOrder = (orderId: string) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.completed) return;
    const canFulfill = order.requirements.every(
      (req) => (state.inventory[req.itemId] || 0) >= req.count
    );
    if (!canFulfill) return;

    const repGain = order.reputationGain || (order.isVip ? 2 : 1);
    sound.playCoin();
    triggerPlayerAction('sell', 'Entregando Pedido');
    spawnFloatingText(
      `+$${order.coinReward}`,
      'amber',
      `+${order.xpReward} XP · +${order.fertilizerBonus} Adubo · +❤ Reputação`
    );

    setState((prev) => {
      const nextInv = { ...prev.inventory };
      const nextFishInv: Record<FishId, number> = {
        ...DEFAULT_FISH_INVENTORY,
        ...(prev.fishInventory || {}),
      };
      order.requirements.forEach((req) => {
        nextInv[req.itemId] = Math.max(0, (nextInv[req.itemId] || 0) - req.count);
        if (req.itemId in FISH_DEFS) {
          nextFishInv[req.itemId as FishId] = nextInv[req.itemId];
        }
      });
      const stDef = getStorageLevelDef(prev.barnLevel);
      const currentSilo = getSiloOccupancy({
        seeds: prev.seeds,
        fertilizerStock: prev.fertilizerStock,
        inventory: nextInv,
      });
      const addedFert = Math.max(
        0,
        Math.min(order.fertilizerBonus, stDef.siloCapacity - currentSilo.total)
      );
      const lvl = addXpAndCoins(prev, order.xpReward, order.coinReward);
      const prevRep = prev.clientReputation || {};
      const nextClientRep = Math.min(10, (prevRep[order.clientName] ?? 1) + repGain);

      return {
        ...prev,
        coins: lvl.coins,
        xp: lvl.xp,
        level: lvl.level,
        fertilizerStock: prev.fertilizerStock + addedFert,
        inventory: nextInv,
        fishInventory: nextFishInv,
        farmerSkills: prev.farmerSkills
          ? {
              ...prev.farmerSkills,
              skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
            }
          : prev.farmerSkills,
        clientReputation: {
          ...prevRep,
          [order.clientName]: nextClientRep,
        },
        weeklyFinance: prev.weeklyFinance
          ? {
              ...prev.weeklyFinance,
              weekEarned: prev.weeklyFinance.weekEarned + order.coinReward,
              weekOrdersDelivered: prev.weeklyFinance.weekOrdersDelivered + 1,
            }
          : prev.weeklyFinance,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, completed: true } : o)),
        stats: {
          ...prev.stats,
          totalEarned: prev.stats.totalEarned + order.coinReward,
          ordersCompleted: prev.stats.ordersCompleted + 1,
          vipOrdersCompleted:
            (prev.stats.vipOrdersCompleted || 0) + (order.isVip ? 1 : 0),
        },
      };
    });
  };

  // Interação com a Carroça do Mercador Viajante no Canvas
  const handleMerchantClick = useCallback(() => {
    const merch = state.dynamicEvents?.merchant;
    if (!merch || !merch.active) return;
    sound.playCoin();
    setActiveModal('merchant');
  }, [state.dynamicEvents]);

  // Espantar um Corvo clicando nele diretamente no Canvas (Hitbox prioritária)
  const handleScareCrow = useCallback(
    (crowId: string, clientX: number, clientY: number) => {
      const targetCrow = state.dynamicEvents?.crows?.find((c) => c.id === crowId);
      if (!targetCrow) return;

      const floatX = Math.min(88, Math.max(12, (clientX / window.innerWidth) * 100));
      const floatY = Math.min(80, Math.max(18, (clientY / window.innerHeight) * 100));

      const plot = state.plots[targetCrow.plotId];
      const bonusSeedId: CropId = plot?.cropId || state.selectedSeed;
      const stDef = getStorageLevelDef(state.barnLevel);
      const canFitSeed = siloOccupancy.total + 1 <= stDef.siloCapacity;
      const grantsBonusSeed = canFitSeed && Math.random() < 0.55;
      const coinReward = 15;

      sound.playHarvest();
      triggerPlayerAction('harvest', 'Espantando Corvo!');
      spawnPlotEffect(targetCrow.tx, targetCrow.ty, 'harvest');
      spawnFloatingText(
        `Corvo Espantado! +$${coinReward}`,
        'amber',
        grantsBonusSeed
          ? `+18 XP · +1 Semente de ${CROPS[bonusSeedId].name} (Pena da Sorte!)`
          : '+18 XP · Lavoura Protegida!',
        floatX,
        floatY
      );

      setState((prev) => {
        const dyn = prev.dynamicEvents || DEFAULT_DYNAMIC_EVENTS;
        if (!dyn.crows.some((c) => c.id === crowId)) return prev;

        const lvl = addXpAndCoins(prev, 18, coinReward);
        const nextSeeds = { ...prev.seeds };
        if (grantsBonusSeed) {
          nextSeeds[bonusSeedId] = (nextSeeds[bonusSeedId] || 0) + 1;
        }

        return {
          ...prev,
          coins: lvl.coins,
          xp: lvl.xp,
          level: lvl.level,
          seeds: nextSeeds,
          farmerSkills: prev.farmerSkills
            ? {
                ...prev.farmerSkills,
                skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
              }
            : prev.farmerSkills,
          dynamicEvents: {
            ...dyn,
            crows: dyn.crows.filter((c) => c.id !== crowId),
            crowsScaredTotal: (dyn.crowsScaredTotal || 0) + 1,
          },
        };
      });
    },
    [
      state.dynamicEvents,
      state.plots,
      state.selectedSeed,
      state.barnLevel,
      siloOccupancy.total,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
    ]
  );

  // Negociar uma das 3 ofertas exclusivas do Mercador Viajante
  const handleMerchantDeal = (offerId: string) => {
    const merch = state.dynamicEvents?.merchant;
    if (!merch || !merch.active) return;
    const offer = merch.offers.find((o) => o.id === offerId);
    if (!offer || offer.purchased) return;

    const stDef = getStorageLevelDef(state.barnLevel);

    if (offer.kind === 'rare_seed' && offer.cropId) {
      if (state.coins < offer.priceCoins) {
        showToast(`Moedas insuficientes! Precisa de $${offer.priceCoins}.`);
        return;
      }
      if (siloOccupancy.total + offer.quantity > stDef.siloCapacity) {
        showToast('Silo sem espaço suficiente para o lote de Sementes Raras!');
        return;
      }

      sound.playCoin();
      triggerPlayerAction('plant', 'Comprando Semente Rara');
      spawnFloatingText(
        `+${offer.quantity} Sementes de ${CROPS[offer.cropId].name}`,
        'emerald',
        `Oferta do Mercador (-$${offer.priceCoins})`
      );

      setState((prev) => {
        const m = prev.dynamicEvents?.merchant;
        if (!m || prev.coins < offer.priceCoins) return prev;
        return {
          ...prev,
          coins: prev.coins - offer.priceCoins,
          seeds: {
            ...prev.seeds,
            [offer.cropId!]: (prev.seeds[offer.cropId!] || 0) + offer.quantity,
          },
          dynamicEvents: {
            ...(prev.dynamicEvents || DEFAULT_DYNAMIC_EVENTS),
            merchant: {
              ...m,
              offers: m.offers.map((o) =>
                o.id === offerId ? { ...o, purchased: true } : o
              ),
            },
          },
        };
      });
      showToast(`Comprou ${offer.quantity}x Sementes Raras de ${CROPS[offer.cropId].name} no Mercador Viajante!`);
      return;
    }

    if (offer.kind === 'alchemical_fertilizer') {
      if (state.coins < offer.priceCoins) {
        showToast(`Moedas insuficientes! Precisa de $${offer.priceCoins}.`);
        return;
      }
      if (siloOccupancy.total + offer.quantity > stDef.siloCapacity) {
        showToast('Silo sem espaço suficiente para o Adubo Alquímico!');
        return;
      }

      sound.playUpgrade();
      triggerPlayerAction('fertilize', 'Adubo Alquímico!');
      spawnFloatingText(
        `+${offer.quantity} Adubo Alquímico (+50% Solo)`,
        'amber',
        `Restaura +50% fertilidade ao adubar!`
      );

      setState((prev) => {
        const m = prev.dynamicEvents?.merchant;
        if (!m || prev.coins < offer.priceCoins) return prev;
        const prevDyn = prev.dynamicEvents || DEFAULT_DYNAMIC_EVENTS;
        return {
          ...prev,
          coins: prev.coins - offer.priceCoins,
          fertilizerStock: prev.fertilizerStock + offer.quantity,
          dynamicEvents: {
            ...prevDyn,
            alchemicalFertilizerCharges:
              (prevDyn.alchemicalFertilizerCharges || 0) + offer.quantity,
            merchant: {
              ...m,
              offers: m.offers.map((o) =>
                o.id === offerId ? { ...o, purchased: true } : o
              ),
            },
          },
        };
      });
      showToast('Adubo Alquímico adquirido! As próximas aplicações de adubo restauram +50% de fertilidade do solo!');
      return;
    }

    if (offer.kind === 'urgent_buy' && offer.productId) {
      const currentQty = state.inventory[offer.productId] || 0;
      if (currentQty < offer.quantity) {
        showToast(
          `Você precisa de ${offer.quantity}x ${PRODUCTS[offer.productId].name} no Celeiro para esta venda urgente!`
        );
        return;
      }

      sound.playCoin();
      triggerPlayerAction('sell', 'Venda Urgente 2x!');
      spawnFloatingText(
        `+$${offer.priceCoins}`,
        'amber',
        `Venda Urgente 2x ao Mercador (+45 XP)`
      );

      setState((prev) => {
        const m = prev.dynamicEvents?.merchant;
        if (!m || (prev.inventory[offer.productId!] || 0) < offer.quantity) return prev;
        const lvl = addXpAndCoins(prev, 45, offer.priceCoins);
        return {
          ...prev,
          coins: lvl.coins,
          xp: lvl.xp,
          level: lvl.level,
          inventory: {
            ...prev.inventory,
            [offer.productId!]: prev.inventory[offer.productId!] - offer.quantity,
          },
          farmerSkills: prev.farmerSkills
            ? {
                ...prev.farmerSkills,
                skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
              }
            : prev.farmerSkills,
          weeklyFinance: prev.weeklyFinance
            ? {
                ...prev.weeklyFinance,
                weekEarned: prev.weeklyFinance.weekEarned + offer.priceCoins,
              }
            : prev.weeklyFinance,
          stats: {
            ...prev.stats,
            totalEarned: prev.stats.totalEarned + offer.priceCoins,
          },
          dynamicEvents: {
            ...(prev.dynamicEvents || DEFAULT_DYNAMIC_EVENTS),
            merchant: {
              ...m,
              offers: m.offers.map((o) =>
                o.id === offerId ? { ...o, purchased: true } : o
              ),
            },
          },
        };
      });
      showToast(
        `Vendeu ${offer.quantity}x ${PRODUCTS[offer.productId].name} pelo DOBRO do preço (+$${offer.priceCoins})!`
      );
    }
  };

  // Criar Novo Jogo na Página Inicial
  const handleCreateNewWorld = (config: WorldConfig) => {
    sound.playUpgrade();
    const freshSlotId = `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const fresh = createInitialGameState(config);
    fresh.saveSlotId = freshSlotId;
    const { slots, savedSlot } = saveGameToSlot(fresh, false, freshSlotId);
    fresh.saveSlotId = savedSlot.slotId;
    setActiveSaveSlotId(savedSlot.slotId);
    checkpointSnapshotRef.current = fresh;
    setSaveSlots(slots);
    setState(fresh);
    setIsCurrentlyPlaying(true);
    setWorldCreatorOpen(false);
    showToast(`Novo jogo criado! Bem-vindo à ${config.farmName}, ${config.farmerName}!`);
  };

  // Carregar Jogo Existente na Página Inicial
  const handleLoadSaveSlot = (slot: SaveSlotMeta) => {
    sound.playUpgrade();
    const loadedState: GameState = {
      ...slot.state,
      saveSlotId: slot.slotId,
    };
    setActiveSaveSlotId(slot.slotId);
    checkpointSnapshotRef.current = loadedState;
    setState(loadedState);
    setIsCurrentlyPlaying(true);
    setWorldCreatorOpen(false);
    const cal = getCalendarInfo(slot.day);
    showToast(`Jogo "${slot.farmName}" (${cal.monthLabel}, Dia ${cal.dayOfMonth}) carregado!`);
  };

  // Excluir Jogo Salvo na Página Inicial
  const handleDeleteSaveSlot = (slotId: string) => {
    const updated = deleteSaveSlot(slotId);
    setSaveSlots(updated);
    showToast('Jogo salvo excluído.');
  };

  // Atualizar Pintura da Casa, Cercas e Guarda-Roupa durante o jogo quando o jogador quiser!
  const handleUpdateCustomization = (updates: Partial<WorldConfig>) => {
    sound.playUpgrade();
    const houseChanged =
      (updates.wallColor && updates.wallColor !== state.world.wallColor) ||
      (updates.roofColor && updates.roofColor !== state.world.roofColor) ||
      (updates.fenceColor && updates.fenceColor !== state.world.fenceColor);

    if (houseChanged) {
      const fh = generatedWorld.buildings.find((b) => b.id === 'farmhouse');
      if (fh) {
        spawnConstructionAnim(fh.tx, fh.ty, fh.w, fh.h, 'Pintando Casa & Cercas', 'farmhouse');
      }
      triggerPlayerAction('build', 'Pintando Casa');
    }

    setState((prev) => ({
      ...prev,
      world: {
        ...prev.world,
        ...updates,
      },
    }));
    spawnFloatingText(
      houseChanged ? 'Casa & Cercas Pintadas!' : 'Visual Atualizado!',
      'emerald',
      'Personalização aplicada'
    );
    showToast('Personalização da fazenda atualizada com sucesso!');
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    sound.muted = next;
  };

  const weatherMeta = WEATHER_INFO[state.weather];
  const calendarInfo = getCalendarInfo(state.day);
  const xpRequired = getXpForNextLevel(state.level);
  const xpPercent = Math.min(100, Math.round((state.xp / xpRequired) * 100));
  const totalMins = Math.floor((state.hour - Math.floor(state.hour)) * 60);
  const roundedMins = Math.floor(totalMins / 10) * 10;
  const formattedHour = `${String(Math.floor(state.hour)).padStart(2, '0')}:${String(roundedMins).padStart(2, '0')}`;
  const readyOrdersCount = state.orders.filter(
    (o) =>
      !o.completed &&
      o.requirements.every((r) => (state.inventory[r.itemId] || 0) >= r.count)
  ).length;
  const readyMachinesCount = (['windmill', 'dairy', 'bakery'] as MachineType[]).filter((m) =>
    Boolean(state.machines[m].readyOutputId)
  ).length;

  return (
    <div className="w-screen h-screen relative overflow-hidden bg-[#2b4c1d]">
      {/* 1. MUNDO INTERATIVO 32-BITS EM TELA CHEIA */}
      <WorldCanvas
        world={generatedWorld}
        state={state}
        totalInventoryCount={totalInventoryCount}
        tractorAnimPlot={tractorAnimPlot}
        plotEffects={plotEffects}
        constructionAnims={constructionAnims}
        playerAction={playerAction}
        onPlotAction={handlePlotAction}
        onUnlockLot={handleUnlockLotFromMap}
        onBuildingClick={handleBuildingClick}
        onMerchantClick={handleMerchantClick}
        onScareCrow={handleScareCrow}
        onBuyScarecrow={() => handleUpgradeTool('scarecrow')}
        onStaffExecuteTask={handleStaffExecuteTask}
      />

      {/* 1.5 ALERTA RÁPIDO DE EVENTOS DINÂMICOS ATIVOS NO MAPA (MERCADOR VIAJANTE & CORVOS INICIAIS) */}
      {(state.dynamicEvents?.merchant?.active ||
        (!state.hasScarecrow &&
          !state.dynamicEvents?.hasScarecrow &&
          state.dynamicEvents?.crows &&
          state.dynamicEvents.crows.length > 0)) && (
        <div className="fixed top-14 left-3 z-30 flex flex-col gap-1.5">
          {state.dynamicEvents?.merchant?.active && (
            <button
              type="button"
              onClick={() => setActiveModal('merchant')}
              className="px-3 py-1.5 rounded-xl bg-[#4c1d95] hover:bg-[#3b0764] border-2 border-[#facc15] text-[#fef08a] text-xs font-bold flex items-center gap-2 shadow-lg cursor-pointer"
              title="Clique para abrir as 3 ofertas exclusivas do Mercador Viajante"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#facc15]" />
              <span>
                ★ Mercador Viajante na Estrada ({Math.ceil(state.dynamicEvents.merchant.remainingSec)}s)
              </span>
            </button>
          )}

          {!state.hasScarecrow &&
            !state.dynamicEvents?.hasScarecrow &&
            state.dynamicEvents?.crows &&
            state.dynamicEvents.crows.length > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-[#7f1d1d] border-2 border-[#f59e0b] text-[#fef08a] text-xs font-bold flex flex-wrap items-center gap-2 shadow-lg">
                <span>
                  ! {state.dynamicEvents.crows.length} Corvo(s) na Lavoura (
                  {Math.ceil(
                    Math.min(...state.dynamicEvents.crows.map((c) => c.remainingSec))
                  )}
                  s) — Clique neles no mapa!
                </span>
                <button
                  type="button"
                  onClick={() => handleUpgradeTool('scarecrow')}
                  className="px-2 py-0.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-[11px] font-bold border border-[#fde047] cursor-pointer"
                  title="Compre o Espantalho Guardião para expulsar todos os corvos permanentemente!"
                >
                  Comprar Espantalho (${SCARECROW_PRICE})
                </button>
              </div>
            )}
        </div>
      )}

      {/* 2. CAMADA DE TEXTOS FLUTUANTES (+MOEDAS, +COLHEITA, +XP) */}
      <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
        {floatingTexts.map((ft) => (
          <div
            key={ft.id}
            style={{ left: `${ft.x}%`, top: `${ft.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 animate-float-up flex flex-col items-center"
          >
            <span
              className={`px-3 py-1 rounded-lg font-display font-bold text-sm shadow-lg border-2 whitespace-nowrap ${
                ft.color === 'amber'
                  ? 'bg-[#fef3c7] text-[#78350f] border-[#b45309]'
                  : ft.color === 'emerald'
                  ? 'bg-[#dcfce7] text-[#14532d] border-[#15803d]'
                  : 'bg-[#e0f2fe] text-[#0c4a6e] border-[#0284c7]'
              }`}
            >
              {ft.text}
            </span>
            {ft.subtext && (
              <span className="text-xs font-mono-num font-bold text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] mt-0.5">
                {ft.subtext}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* Notificação Toast Rústica */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 wood-panel-dark text-[#fff9eb] px-4 py-2 rounded-xl text-xs font-semibold max-w-xs">
          {toastMessage}
        </div>
      )}

      {/* 3 & 4. MENU SUPERIOR COMPACTO E MINIMIZÁVEL */}
      {isTopHudMinimized ? (
        <div className="fixed top-2 left-2 z-30 flex items-center gap-1.5 pointer-events-auto">
          <div className="wood-panel rounded-xl px-2.5 py-1 flex items-center gap-2 shadow-md text-[11px] font-mono-num font-bold text-[#4e2a12]">
            <span className="font-display text-xs text-[#4e2a12] truncate max-w-[120px]">
              {state.world.farmName}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#e8c688] text-[#4e2a12]">
              {calendarInfo.weekdayShort} · D{calendarInfo.dayOfMonth}
            </span>
            <button
              onClick={() => setActiveModal('market')}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#fff3c9] border border-[#b45309] text-[#92400e] cursor-pointer"
              title="Abrir Loja"
            >
              <Coins className="w-3 h-3 text-[#d97706]" />
              <span>${state.coins.toLocaleString('pt-BR')}</span>
            </button>
            <button
              onClick={() => setActiveModal('barn')}
              className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#e8c688] border border-[#8a5026] text-[#4e2a12] cursor-pointer"
              title="Celeiro & Silo"
            >
              <Package className="w-3 h-3 text-[#78350f]" />
              <span>
                {totalInventoryCount}/{storageDef.barnCapacity}
              </span>
            </button>
            <button
              onClick={() => setActiveModal('settings')}
              className="p-1 rounded bg-[#4e2a12] text-[#fde047] hover:bg-[#3b1f0d] cursor-pointer"
              title="Configurações (Salvar e Sair)"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setIsTopHudMinimized(false)}
              className="px-2 py-0.5 rounded bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] flex items-center gap-1 cursor-pointer"
              title="Expandir Menu Superior"
            >
              <span>Expandir</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="fixed top-2 inset-x-2 z-30 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
          {/* BARRA COMPACTA ESQUERDA: FAZENDA, NÍVEL, SALVAR, CASA & CONFIGURAÇÕES */}
          <div className="wood-panel rounded-xl px-2.5 py-1 flex flex-wrap items-center gap-1.5 pointer-events-auto shadow-md">
            <div className="flex items-center gap-1.5 pr-1 border-r border-[#c9934c]">
              <span className="font-display font-bold text-xs md:text-sm text-[#4e2a12] truncate max-w-[140px]">
                {state.world.farmName}
              </span>
              <span className="px-1.5 py-0.5 rounded bg-[#dcfce7] border border-[#15803d] font-mono-num font-bold text-[10px] text-[#14532d]">
                Nv.{state.level}
              </span>
              <div
                className="w-10 h-1.5 bg-[#d4b074] rounded-full overflow-hidden border border-[#8a5026] hidden sm:block"
                title={`XP: ${state.xp}/${xpRequired}`}
              >
                <div
                  className="h-full bg-[#2e8b22] transition-all duration-300"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
            </div>

            <button
              onClick={handleManualSave}
              className="px-2 py-1 rounded-lg bg-[#2e7d32] text-white hover:bg-[#1b5e20] border border-[#14532d] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Salvar Jogo Agora (Autosave mensal padrão)"
            >
              <Save className="w-3 h-3" />
              <span>Salvar</span>
            </button>

            <button
              onClick={() => setActiveModal('customize')}
              className="px-2 py-1 rounded-lg bg-[#d97706] text-white hover:bg-[#b45309] border border-[#78350f] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Pintar Paredes da Casa, Telhado, Cercas e Trocar Roupas"
            >
              <Palette className="w-3 h-3" />
              <span>Casa</span>
            </button>

            <button
              onClick={() => setActiveModal('settings')}
              className="px-2 py-1 rounded-lg bg-[#4e2a12] text-[#fde047] hover:bg-[#3b1f0d] border border-[#9a5d2e] text-[11px] font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Configurações: Salvar e Sair ou Sair sem Salvar"
            >
              <Settings className="w-3 h-3" />
              <span>Config.</span>
            </button>
          </div>

          {/* BARRA COMPACTA DIREITA: DIA DA SEMANA, HORA, VELOCIDADE, MOEDAS, ESTOQUE & BOTÃO MINIMIZAR */}
          <div className="wood-panel rounded-xl px-2.5 py-1 flex flex-wrap items-center gap-1.5 pointer-events-auto shadow-md">
            {/* Semana, Dia, Hora e Clima */}
            <div
              className="flex items-center gap-1 text-[11px] font-mono-num font-bold text-[#4e2a12]"
              title={`${calendarInfo.monthLabel} · Semana ${calendarInfo.weekNumber} (${calendarInfo.weekdayName}) · Entrega das encomendas até Domingo!`}
            >
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] ${
                  calendarInfo.dayOfWeekIndex === 6
                    ? 'bg-[#b91c1c] text-[#fef08a]'
                    : 'bg-[#e8c688] text-[#4e2a12]'
                }`}
              >
                {calendarInfo.weekdayShort} · Dia {calendarInfo.dayOfMonth}
              </span>
              <span>{formattedHour}</span>
              <span title={weatherMeta.effectText} className="inline-flex items-center">
                {state.weather === 'sunny' && <Sun className="w-3.5 h-3.5 text-[#d97706]" />}
                {state.weather === 'rainy' && <CloudRain className="w-3.5 h-3.5 text-[#0284c7]" />}
                {state.weather === 'breezy' && <Wind className="w-3.5 h-3.5 text-[#0d9488]" />}
                {state.weather === 'harvest_sun' && <Sparkles className="w-3.5 h-3.5 text-[#ea580c]" />}
              </span>
            </div>

            {/* Casa / Dormir (Relógio Fixo de 5 min/dia — Sem botões de acelerar tempo!) */}
            <div className="flex items-center gap-1 border-l border-[#c9934c] pl-1.5">
              <button
                onClick={() => setActiveModal('customize')}
                className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#312e81] text-[#fef08a] hover:bg-[#1e1b4b] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                title="Ir para a Casa dormir até amanhã (06:00) e fazer as lavouras regadas crescerem!"
              >
                <Moon className="w-3 h-3" />
                <span>Dormir</span>
              </button>
            </div>

            {/* Moedas + Celeiro & Silo + Som + Minimizar */}
            <div className="flex items-center gap-1 border-l border-[#c9934c] pl-1.5">
              <button
                onClick={() => setActiveModal('market')}
                className="flex items-center gap-1 px-1.5 py-0.5 rounded-lg bg-[#fff3c9] border border-[#b45309] font-mono-num font-bold text-[11px] text-[#92400e] cursor-pointer"
              >
                <Coins className="w-3 h-3 text-[#d97706]" />
                <span>${state.coins.toLocaleString('pt-BR')}</span>
              </button>

              <button
                onClick={() => setActiveModal('barn')}
                className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#e8c688] border border-[#8a5026] font-mono-num font-bold text-[11px] text-[#4e2a12] cursor-pointer"
                title={`Celeiro & Silo Nv.${state.barnLevel}/${MAX_BARN_LEVEL} (Celeiro: ${totalInventoryCount}/${storageDef.barnCapacity} | Silo: ${siloOccupancy.total}/${storageDef.siloCapacity})`}
              >
                <Package className="w-3 h-3 text-[#78350f]" />
                <span>
                  {totalInventoryCount}/{storageDef.barnCapacity}
                </span>
                <span className="text-[#8a5026]">|</span>
                <Wheat className="w-3 h-3 text-[#b45309]" />
                <span>
                  {siloOccupancy.total}/{storageDef.siloCapacity}
                </span>
              </button>

              <button
                onClick={toggleMute}
                className="p-1 rounded-lg hover:bg-[#e8c688] text-[#4e2a12] cursor-pointer"
                title={isMuted ? 'Ativar Som' : 'Mudo'}
                aria-label="Alternar som"
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>

              <button
                onClick={() => setIsTopHudMinimized(true)}
                className="px-1.5 py-0.5 rounded-lg bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] text-[10px] font-bold flex items-center gap-0.5 cursor-pointer"
                title="Minimizar Menu Superior para liberar mais espaço na tela"
              >
                <ChevronUp className="w-3 h-3" />
                <span className="hidden sm:inline">Minimizar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. HOTBAR DE MADEIRA CENTRALIZADA NO RODAPÉ (FERRAMENTAS, SEMENTES & MENUS) */}
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[97vw]">
        <div className="wood-panel rounded-2xl px-2.5 py-2 flex items-center gap-2 overflow-x-auto">
          {/* Ferramentas */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setState((p) => ({ ...p, selectedTool: 'harvest' }))}
              className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                state.selectedTool === 'harvest' ? 'wood-slot-active text-[#7f1d1d]' : 'wood-slot text-[#4e2a12]'
              }`}
              title="Mão Inteligente: Colhe maduros, rega secos ou planta em vazios"
            >
              <Hand className="w-4 h-4" />
              <span className="hidden md:inline">Mão</span>
            </button>

            <button
              onClick={() => setState((p) => ({ ...p, selectedTool: 'water' }))}
              className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                state.selectedTool === 'water' ? 'wood-slot-active text-[#0369a1]' : 'wood-slot text-[#4e2a12]'
              }`}
              title={`Regador Nível ${state.wateringCanLevel}`}
            >
              <Droplets className="w-4 h-4" />
              <span className="hidden md:inline">Regar</span>
            </button>

            <button
              onClick={() => setState((p) => ({ ...p, selectedTool: 'fertilize' }))}
              className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
                state.selectedTool === 'fertilize' ? 'wood-slot-active text-[#b45309]' : 'wood-slot text-[#4e2a12]'
              }`}
              title="Aplicar Adubo Super Safra"
            >
              <Sparkles className="w-4 h-4" />
              <span className="font-mono-num">({state.fertilizerStock})</span>
            </button>

            <button
              onClick={() => {
                if (state.tractorLevel === 0) {
                  setActiveModal('market');
                  showToast('Compre o Trator na aba Ferramentas & Trator!');
                } else {
                  setState((p) => ({ ...p, selectedTool: 'tractor' }));
                }
              }}
              className={`px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap ${
                state.selectedTool === 'tractor' ? 'wood-slot-active text-[#b91c1c]' : 'wood-slot text-[#4e2a12]'
              }`}
              title="Usar Trator em Área"
            >
              <Tractor className="w-4 h-4" />
              <span className="hidden md:inline">
                {state.tractorLevel > 0 ? `Trator ${state.tractorLevel}` : 'Trator'}
              </span>
            </button>

            <button
              onClick={() => setState((p) => ({ ...p, selectedTool: 'shovel' }))}
              className={`p-1.5 rounded-xl cursor-pointer ${
                state.selectedTool === 'shovel' ? 'wood-slot-active text-[#7f1d1d]' : 'wood-slot text-[#4e2a12]'
              }`}
              title="Pá / Limpar Canteiro"
              aria-label="Limpar canteiro"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="w-0.5 h-7 bg-[#9a5d2e]/50 shrink-0" />

          {/* Seletor de Sementes */}
          <div className="flex items-center gap-1 shrink-0">
            {(Object.keys(CROPS) as CropId[])
              .filter((cId) => CROPS[cId].unlockLevel <= state.level)
              .map((cropId) => {
                const count = state.seeds[cropId] || 0;
                const selected =
                  state.selectedSeed === cropId && state.selectedTool === 'plant';
                return (
                  <button
                    key={cropId}
                    onClick={() =>
                      setState((p) => ({ ...p, selectedSeed: cropId, selectedTool: 'plant' }))
                    }
                    className={`px-2 py-1 rounded-xl flex items-center gap-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
                      selected ? 'wood-slot-active text-[#4e2a12]' : 'wood-slot text-[#4e2a12]'
                    }`}
                    title={`Plantar ${CROPS[cropId].name}`}
                  >
                    <CropSprite cropId={cropId} progress={100} className="w-5 h-5" />
                    <span className="font-mono-num">{count}</span>
                  </button>
                );
              })}
          </div>

          <div className="w-0.5 h-7 bg-[#9a5d2e]/50 shrink-0" />

          {/* Botões de Menu Rápido */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setActiveModal('market')}
              className="px-2.5 py-1.5 rounded-xl bg-[#d97706] text-white hover:bg-[#b45309] border border-[#78350f] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Loja</span>
            </button>

            <button
              onClick={() => setActiveModal('barn')}
              className="px-2.5 py-1.5 rounded-xl bg-[#2e7d32] text-white hover:bg-[#1b5e20] border border-[#14532d] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Package className="w-3.5 h-3.5" />
              <span>Celeiro & Silo</span>
            </button>

            <button
              onClick={() => setActiveModal('artisan')}
              className="px-2.5 py-1.5 rounded-xl bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Factory className="w-3.5 h-3.5" />
              <span>
                Usinas{readyMachinesCount > 0 ? ` (${readyMachinesCount})` : ''}
              </span>
            </button>

            <button
              onClick={() => setActiveModal('staff')}
              className="px-2.5 py-1.5 rounded-xl bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Equipe</span>
            </button>

            <button
              onClick={() => setActiveModal('orders')}
              className="px-2.5 py-1.5 rounded-xl bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>
                Pedidos{readyOrdersCount > 0 ? ` (${readyOrdersCount})` : ''}
              </span>
            </button>

            <button
              onClick={() => setActiveModal('mine')}
              className="px-2.5 py-1.5 rounded-xl bg-[#334155] text-[#fde047] hover:bg-[#1e293b] border border-[#64748b] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="A Mina / Pedreira: gaste 2h para minerar Pedra, Cobre, Ferro e Ouro"
            >
              <Mountain className="w-3.5 h-3.5" />
              <span>Mina</span>
            </button>

            <button
              onClick={() => setActiveModal('fishing')}
              className="px-2.5 py-1.5 rounded-xl bg-[#0369a1] text-white hover:bg-[#075985] border border-[#38bdf8] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Píer de Pesca no Rio: mini-game de pesca por Estação e Clima"
            >
              <Fish className="w-3.5 h-3.5" />
              <span>Pesca</span>
            </button>

            <button
              onClick={() => setActiveModal('workbench')}
              className="px-2.5 py-1.5 rounded-xl bg-[#9a3412] text-[#fef3c7] hover:bg-[#7c2d12] border border-[#ea580c] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Oficina Mecânica: Aspersores, Auto-Alimentadores e Cabanas de Equipe"
            >
              <Hammer className="w-3.5 h-3.5" />
              <span>Oficina</span>
            </button>

            <button
              onClick={() => setActiveModal('settings')}
              className="px-2.5 py-1.5 rounded-xl bg-[#4e2a12] text-[#fde047] hover:bg-[#3b1f0d] border border-[#9a5d2e] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
              title="Configurações: Salvar e Sair ou Sair sem Salvar"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Configurações</span>
            </button>
          </div>
        </div>
      </div>

      {/* 6. PÁGINA INICIAL: NOVO JOGO OU CARREGAR JOGO SALVO */}
      <WorldCreatorModal
        isOpen={worldCreatorOpen}
        isCurrentlyPlaying={isCurrentlyPlaying}
        activeSlotId={state.saveSlotId}
        saveSlots={saveSlots}
        onResumeCurrent={() => setWorldCreatorOpen(false)}
        onLoadSaveSlot={handleLoadSaveSlot}
        onDeleteSaveSlot={handleDeleteSaveSlot}
        onCreateWorld={handleCreateNewWorld}
      />

      {/* 7. MODAIS DE LOJA, CELEIRO, USINAS ARTESANAIS, EQUIPE, ENCOMENDAS E PINTURA DA CASA */}
      <GameModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        state={state}
        totalInventoryCount={totalInventoryCount}
        onBuySeed={handleBuySeed}
        onBuyFertilizer={handleBuyFertilizer}
        onBuyFeed={handleBuyFeed}
        onUpgradeTool={handleUpgradeTool}
        onUnlockAnimalPen={handleUnlockAnimalPen}
        onBuyAnimal={handleBuyAnimal}
        onSellProduct={handleSellProduct}
        onSellAllBarn={handleSellAllBarn}
        onUnlockMachine={handleUnlockMachine}
        onStartRecipe={handleStartRecipe}
        onCollectMachine={handleCollectMachine}
        onUnlockOrUpgradeGrove={handleUnlockOrUpgradeGrove}
        onCollectGrove={handleCollectGrove}
        onHireStaff={handleHireStaff}
        onToggleStaff={handleToggleStaff}
        onTrainStaff={handleTrainStaff}
        onLearnSkill={handleLearnSkill}
        onCompleteOrder={handleCompleteOrder}
        onMerchantDeal={handleMerchantDeal}
        onUpdateCustomization={handleUpdateCustomization}
        onSleepUntilMorning={handleSleepUntilMorning}
        onUpdateWorkerRules={handleUpdateWorkerRules}
        onOpenWorkbench={() => setActiveModal('workbench')}
        onOpenMine={() => setActiveModal('mine')}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        onSaveGame={handleManualSave}
        onSaveAndExitToHome={handleSaveAndExitToHome}
        onExitWithoutSavingToHome={handleExitWithoutSavingToHome}
      />

      {/* 8. MODAIS DE MINERAÇÃO, PESCA NO RIO E OFICINA MECÂNICA */}
      <MineModal
        isOpen={activeModal === 'mine'}
        onClose={() => setActiveModal(null)}
        state={state}
        onRunExpedition={handleRunMineExpedition}
        onUpgradePickaxe={handleUpgradePickaxe}
      />

      <FishingModal
        isOpen={activeModal === 'fishing'}
        onClose={() => setActiveModal(null)}
        state={state}
        onSpendFishingTime={handleSpendFishingTime}
        onCatchFish={handleCatchFish}
        onSellFish={handleSellFish}
        onGiftFishForReputation={handleGiftFishForReputation}
      />

      <WorkbenchModal
        isOpen={activeModal === 'workbench'}
        onClose={() => setActiveModal(null)}
        state={state}
        onCraftBasicSprinkler={handleCraftBasicSprinkler}
        onCraftGoldSprinkler={handleCraftGoldSprinkler}
        onCraftAutoFeeder={handleCraftAutoFeeder}
        onBuildStaffFacility={handleBuildStaffFacility}
      />
    </div>
  );
}
