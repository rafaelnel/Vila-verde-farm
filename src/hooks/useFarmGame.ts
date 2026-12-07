import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { sound } from '../audio';
import {
  ANIMAL_PENS,
  ActiveModal,
  AnimalType,
  CRAFTING_COSTS,
  CROPS,
  CharacterActionType,
  ConstructionAnimEvent,
  CropId,
  DAY_END_HOUR,
  DAY_START_HOUR,
  FARMER_SKILL_DEFS,
  FISH_DEFS,
  FishId,
  FloatingTextItem,
  GROVE_DEFS,
  GameState,
  GroveType,
  LOT_PRICES,
  MAX_BARN_LEVEL,
  MachineType,
  OreId,
  OreStock,
  PICKAXE_UPGRADES,
  PRODUCTS,
  PlotActionEffect,
  ProductId,
  RECIPES,
  SCARECROW_PRICE,
  SICKLE_PRICES,
  STAFF_MEMBERS,
  STORAGE_LEVELS,
  SaveSlotMeta,
  StaffId,
  TRACTOR_PRICES,
  WATERING_CAN_PRICES,
  WorkerRulesState,
  WorldConfig,
  getBarnOccupancy,
  getReservedOrderQuantities,
  getSiloOccupancy,
  getSprinklerWateredPlotIds,
  getStaffTrainCost,
  getStaffUnlockStatus,
  getStorageLevelDef,
  pickAutoRecipeForMachine,
  pickSeedForFarmerRule,
  rollQualityStars,
} from '../types';
import {
  DEFAULT_DYNAMIC_EVENTS,
  DEFAULT_FISHING_STATS,
  DEFAULT_MINING_PROGRESS,
  DEFAULT_ORES,
  DEFAULT_SPRINKLERS,
  DEFAULT_UNLOCKED_BUILDINGS,
  DEFAULT_WORKER_RULES,
  createInitialGameState,
  deleteSaveSlot,
  getActiveSaveSlotId,
  getCalendarInfo,
  loadAllSaveSlots,
  saveGameToSlot,
  setActiveSaveSlotId,
} from '../initialState';
import { WorldBuilding, generateWorld } from '../game/worldMap';
import {
  addHarvestWithQuality,
  addXpAndCoins,
  advanceClockHours,
  getTargetPlotIds,
  performOvernightRollover,
  stepDaySimulationTick,
} from '../game/simulation';
import {
  SundayFairOfferId,
  getSundayFairFeaturedSeed,
  getSundayFairUnitPrice,
} from '../components/modals/SundayFairModal';

const AUTO_SAVE_THROTTLE_MS = 5000;

export function useFarmGame() {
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

  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isTopHudMinimized, setIsTopHudMinimized] = useState<boolean>(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingTextItem[]>([]);
  const [tractorAnimPlot, setTractorAnimPlot] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSleeping, setIsSleeping] = useState<boolean>(false);
  const [sleepSequenceId, setSleepSequenceId] = useState<number>(0);

  // Estados de animação de ação nos canteiros/prédios, no jogador e nas construções
  const [plotEffects, setPlotEffects] = useState<PlotActionEffect[]>([]);
  const [constructionAnims, setConstructionAnims] = useState<ConstructionAnimEvent[]>([]);
  const [playerAction, setPlayerAction] = useState<{
    type: CharacterActionType;
    label?: string;
  } | null>(null);
  const playerActionTimeoutRef = useRef<number | null>(null);

  // Snapshot de checkpoint para "Sair sem Salvar" poder descartar alterações da sessão
  const checkpointSnapshotRef = useRef<GameState>(state);
  const latestStateRef = useRef<GameState>(state);
  latestStateRef.current = state;

  // Controle de Throttle/Debounce de Auto-Save (no máximo a cada 5s + imediato em ações críticas)
  const lastAutoSaveAtRef = useRef<number>(0);
  const pendingAutoSaveTimerRef = useRef<number | null>(null);

  const generatedWorld = useMemo(
    () => generateWorld(state.world),
    [state.world.biome, state.world.seed, state.world.farmName]
  );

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

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2000);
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
      const x = customX ?? 0;
      const y = customY ?? 0;
      setFloatingTexts((prev) => [...prev.slice(-2), { id, text, subtext, x, y, color }]);
      setTimeout(() => {
        setFloatingTexts((prev) => prev.filter((item) => item.id !== id));
      }, 850);
    },
    []
  );

  // Salva imediatamente no slot ativo (usado em ações críticas sem atualizar checkpointSnapshotRef, exceto quando for manualSave/sleep mensal)
  const flushAutoSaveNow = useCallback((targetState?: GameState) => {
    if (pendingAutoSaveTimerRef.current) {
      window.clearTimeout(pendingAutoSaveTimerRef.current);
      pendingAutoSaveTimerRef.current = null;
    }
    const snap = targetState || latestStateRef.current;
    saveGameToSlot(snap, true, snap.saveSlotId);
    lastAutoSaveAtRef.current = Date.now();
  }, []);

  // Auto-Save com Throttle de 5 segundos (elimina JSON.stringify a cada 250ms do relógio!)
  useEffect(() => {
    if (!isCurrentlyPlaying || worldCreatorOpen) return;

    const now = Date.now();
    const elapsed = now - lastAutoSaveAtRef.current;

    if (elapsed >= AUTO_SAVE_THROTTLE_MS) {
      saveGameToSlot(latestStateRef.current, true, latestStateRef.current.saveSlotId);
      lastAutoSaveAtRef.current = now;
      return;
    }

    if (!pendingAutoSaveTimerRef.current) {
      const remaining = Math.max(250, AUTO_SAVE_THROTTLE_MS - elapsed);
      pendingAutoSaveTimerRef.current = window.setTimeout(() => {
        pendingAutoSaveTimerRef.current = null;
        saveGameToSlot(latestStateRef.current, true, latestStateRef.current.saveSlotId);
        lastAutoSaveAtRef.current = Date.now();
      }, remaining);
    }
  }, [state, isCurrentlyPlaying, worldCreatorOpen]);

  // Garante persistência caso o usuário feche ou recarregue a aba durante o intervalo de 5s
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isCurrentlyPlaying && !worldCreatorOpen) {
        saveGameToSlot(latestStateRef.current, true, latestStateRef.current.saveSlotId);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (pendingAutoSaveTimerRef.current) {
        window.clearTimeout(pendingAutoSaveTimerRef.current);
      }
    };
  }, [isCurrentlyPlaying, worldCreatorOpen]);

  // Atalhos de teclado 1 a 5 para trocar rapidamente de ferramenta na Hotbar
  useEffect(() => {
    if (worldCreatorOpen || isSleeping) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === '1') {
        setState((p) => ({ ...p, selectedTool: 'harvest' }));
      } else if (e.key === '2') {
        setState((p) => ({ ...p, selectedTool: 'water' }));
      } else if (e.key === '3') {
        setState((p) => ({ ...p, selectedTool: 'fertilize' }));
      } else if (e.key === '4') {
        const cur = latestStateRef.current;
        if (cur.tractorLevel === 0) {
          setActiveModal('tractor');
          showToast('Compre o Trator na Garagem do Trator!');
        } else {
          setState((p) => ({ ...p, selectedTool: 'tractor' }));
        }
      } else if (e.key === '5') {
        setState((p) => ({ ...p, selectedTool: 'shovel' }));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [worldCreatorOpen, isSleeping, showToast]);

  // Salvar Jogo Manualmente
  const handleManualSave = useCallback(() => {
    sound.playUpgrade();
    const current = latestStateRef.current;
    const { slots, savedSlot } = saveGameToSlot(current, false, current.saveSlotId);
    checkpointSnapshotRef.current = savedSlot.state;
    lastAutoSaveAtRef.current = Date.now();
    setSaveSlots(slots);
    if (current.saveSlotId !== savedSlot.slotId) {
      setState((prev) => ({ ...prev, saveSlotId: savedSlot.slotId }));
    }
    const cal = getCalendarInfo(current.day);
    spawnFloatingText('Jogo Salvo!', 'emerald', `${cal.monthLabel} · Dia ${cal.dayOfMonth}`);
    showToast(`Progresso de "${current.world.farmName}" salvo manualmente!`);
  }, [showToast, spawnFloatingText]);

  // Salvar o Jogo Atual e Sair para a Página Inicial
  const handleSaveAndExitToHome = useCallback(() => {
    sound.playUpgrade();
    const current = latestStateRef.current;
    const { slots, savedSlot } = saveGameToSlot(current, false, current.saveSlotId);
    checkpointSnapshotRef.current = savedSlot.state;
    lastAutoSaveAtRef.current = Date.now();
    setSaveSlots(slots);
    if (current.saveSlotId !== savedSlot.slotId) {
      setState((prev) => ({ ...prev, saveSlotId: savedSlot.slotId }));
    }
    setActiveModal(null);
    setIsSleeping(false);
    setIsCurrentlyPlaying(false);
    setWorldCreatorOpen(true);
    showToast(`Jogo "${current.world.farmName}" salvo! Retornou à Página Inicial.`);
  }, [showToast]);

  // Sair sem Salvar para a Página Inicial (restaura o último checkpoint salvo manualmente ou no início da sessão)
  const handleExitWithoutSavingToHome = useCallback(() => {
    if (pendingAutoSaveTimerRef.current) {
      window.clearTimeout(pendingAutoSaveTimerRef.current);
      pendingAutoSaveTimerRef.current = null;
    }
    const snapshot = checkpointSnapshotRef.current;
    if (snapshot) {
      const { slots, savedSlot } = saveGameToSlot(
        snapshot,
        false,
        snapshot.saveSlotId || latestStateRef.current.saveSlotId
      );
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
    setIsSleeping(false);
    setIsCurrentlyPlaying(false);
    setWorldCreatorOpen(true);
    showToast('Saiu da partida sem salvar. Retornou à Página Inicial.');
  }, [showToast]);

  // Loop Principal de Simulação (Relógio Fixo de 5 Minutos Reais por Dia: 06:00 às 22:00)
  useEffect(() => {
    if (worldCreatorOpen || isSleeping) return;

    const interval = setInterval(() => {
      setState((prev) =>
        stepDaySimulationTick(prev, 0.25, generatedWorld, {
          onShowToast: showToast,
          onPlayCoinSound: () => sound.playCoin(),
          onMonthlyAutoSave: (slots, savedState) => {
            checkpointSnapshotRef.current = savedState;
            lastAutoSaveAtRef.current = Date.now();
            setSaveSlots(slots);
          },
        })
      );
    }, 250);

    return () => clearInterval(interval);
  }, [worldCreatorOpen, isSleeping, showToast, generatedWorld]);

  // Dormir até amanhã (06:00): inicia animação do fazendeiro entrando na casa, anoitecendo e amanhecendo!
  const handleSleepUntilMorning = useCallback(() => {
    if (isSleeping) return;
    setActiveModal(null);
    setIsSleeping(true);
    setSleepSequenceId((n) => n + 1);
  }, [isSleeping]);

  // Executado à meia-noite durante a animação de sono para virar o dia e salvar no localStorage
  const handleCommitSleepRollover = useCallback(() => {
    setState((prev) => {
      const hoursUntilMorning =
        prev.hour < DAY_START_HOUR
          ? Math.max(1, DAY_START_HOUR - prev.hour)
          : DAY_END_HOUR - prev.hour + DAY_START_HOUR;
      const rolled = performOvernightRollover(prev, hoursUntilMorning, true, {
        onShowToast: showToast,
        onMonthlyAutoSave: (slots, savedState) => {
          checkpointSnapshotRef.current = savedState;
          lastAutoSaveAtRef.current = Date.now();
          setSaveSlots(slots);
        },
      });
      setTimeout(() => flushAutoSaveNow(rolled), 0);
      return rolled;
    });
  }, [flushAutoSaveNow, showToast]);

  // Executado quando o fazendeiro sai da casa pela manhã (06:00) e devolve o controle ao jogador
  const handleSleepAnimationComplete = useCallback(() => {
    setIsSleeping(false);
    spawnFloatingText('Bom dia! 06:00', 'amber', 'Lavouras regadas avançaram durante a noite!');
  }, [spawnFloatingText]);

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

          // 2. Se está plantado e seco, Tonho REGA somente a partir do Nv. 2
          const farmerLvl = prev.staff.farmer.level || 1;
          if (farmerLvl >= 2 && p.cropId && !p.isWatered) {
            nextPlots[target] = { ...p, isWatered: true };
            if (pc) spawnPlotEffect(pc.tx, pc.ty, 'water');
            return { ...prev, plots: nextPlots };
          }

          // 3. Se o canteiro está vazio, Tonho PLANTA seguindo a Regra Inteligente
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
          showToast('Compre o Trator Agrícola na Garagem do Trator!');
          setActiveModal('tractor');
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

      // Colheita Inteligente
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
          const cId = current.cropId;
          if (!cId) return prev;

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

      // Regar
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

      // Adubar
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
      storageDef.barnCapacity,
      generatedWorld,
      totalInventoryCount,
      showToast,
      spawnFloatingText,
      triggerPlayerAction,
      spawnPlotEffect,
    ]
  );

  const handleCollectAnimalPen = useCallback(
    (animalId: AnimalType) => {
      const pen = state.animalPens[animalId];
      const def = ANIMAL_PENS[animalId];
      if (!pen.unlocked || pen.readyProducts <= 0) return;

      if (totalInventoryCount + pen.readyProducts > storageDef.barnCapacity) {
        showToast('Celeiro cheio! Venda produtos antes de recolher.');
        setActiveModal('barn');
        return;
      }

      const bld = generatedWorld.buildings.find((b) => b.animalType === animalId);
      sound.playHarvest();
      triggerPlayerAction('harvest', 'Recolhendo');
      if (bld) spawnPlotEffect(bld.tx + bld.w * 0.5 - 0.5, bld.ty + bld.h * 0.5, 'harvest');
      spawnFloatingText(
        `+${pen.readyProducts} ${def.productName}`,
        'emerald',
        `+${pen.readyProducts * 15} XP`
      );

      setState((prev) => {
        const currentPen = prev.animalPens[animalId];
        const qty = currentPen.readyProducts;
        if (qty <= 0) return prev;
        const barnCap = getStorageLevelDef(prev.barnLevel).barnCapacity;
        if (getBarnOccupancy(prev.inventory) + qty > barnCap) return prev;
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
    },
    [
      state.animalPens,
      storageDef.barnCapacity,
      totalInventoryCount,
      generatedWorld.buildings,
      showToast,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
    ]
  );

  const handleFeedAnimalPen = useCallback(
    (animalId: AnimalType) => {
      const pen = state.animalPens[animalId];
      const def = ANIMAL_PENS[animalId];
      if (!pen.unlocked || pen.count <= 0) return;

      const feedAvail = state.inventory.animal_feed || 0;
      if (feedAvail <= 0) {
        showToast('Sem Ração Nutritiva! Produza no Moinho ou compre na Loja.');
        return;
      }

      const bld = generatedWorld.buildings.find((b) => b.animalType === animalId);
      sound.playAnimal();
      triggerPlayerAction('feed', 'Alimentando');
      if (bld) spawnPlotEffect(bld.tx + bld.w * 0.5 - 0.5, bld.ty + bld.h * 0.5, 'feed');
      spawnFloatingText(`Alimentou ${def.name}`, 'amber', '+Ração no cocho');

      setState((prev) => {
        const curFeed = prev.inventory.animal_feed || 0;
        const curPen = prev.animalPens[animalId];
        if (curFeed <= 0 || !curPen.unlocked || curPen.count <= 0) return prev;
        const give = Math.min(Math.max(1, curPen.count), curFeed);
        return {
          ...prev,
          inventory: {
            ...prev.inventory,
            animal_feed: curFeed - give,
          },
          animalPens: {
            ...prev.animalPens,
            [animalId]: {
              ...curPen,
              feedCount: curPen.feedCount + give,
            },
          },
        };
      });
    },
    [
      state.animalPens,
      state.inventory.animal_feed,
      generatedWorld.buildings,
      showToast,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
    ]
  );

  const handleCollectMachine = useCallback(
    (type: MachineType) => {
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
    },
    [
      state.machines,
      siloOccupancy.total,
      storageDef.siloCapacity,
      storageDef.barnCapacity,
      totalInventoryCount,
      generatedWorld.buildings,
      showToast,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
    ]
  );

  const handleCollectGrove = useCallback(
    (groveType: GroveType, clientX?: number, clientY?: number) => {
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
    },
    [
      state.groves,
      state.farmerSkills?.artisan,
      totalInventoryCount,
      storageDef.barnCapacity,
      generatedWorld.buildings,
      showToast,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
    ]
  );

  // Interação ao clicar em qualquer construção do mundo 2D — cada construção abre seu próprio modal dedicado!
  const handleBuildingClick = useCallback(
    (building: WorldBuilding, clientX: number, clientY: number) => {
      if (building.id === 'mailbox') {
        setActiveModal('orders');
        return;
      }
      if (building.id === 'shipping_bin') {
        setActiveModal('barn');
        return;
      }
      if (building.id === 'market_stall') {
        setActiveModal('market');
        return;
      }
      if (building.id === 'tractor_garage') {
        setActiveModal('tractor');
        return;
      }
      if (building.id === 'farmhouse') {
        setActiveModal('house');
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
      if (building.id === 'sunday_truck') {
        setActiveModal('sunday_fair');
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
        const modalByMachine: Record<MachineType, ActiveModal> = {
          windmill: 'machine_windmill',
          dairy: 'machine_dairy',
          bakery: 'machine_bakery',
        };
        setActiveModal(modalByMachine[building.machineType]);
        return;
      }
      if (building.groveType) {
        setActiveModal(building.groveType === 'orchard' ? 'grove_orchard' : 'grove_apiary');
        return;
      }
      if (building.animalType) {
        const modalByAnimal: Record<AnimalType, ActiveModal> = {
          chicken: 'animal_chicken',
          cow: 'animal_cow',
          sheep: 'animal_sheep',
          pig: 'animal_pig',
        };
        setActiveModal(modalByAnimal[building.animalType]);
      }
    },
    [
      state.plots,
      generatedWorld.plotCoords,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
      showToast,
    ]
  );

  const handleUpgradeTool = useCallback(
    (type: 'wateringCan' | 'sickle' | 'tractor' | 'barn' | 'lot' | 'scarecrow') => {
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
        const scProp = generatedWorld.props.find((pr) => pr.type === 'scarecrow');
        sound.playUpgrade();
        spawnConstructionAnim(
          scProp ? scProp.tx : 19,
          scProp ? scProp.ty : 14,
          1,
          1,
          'Instalando Espantalho Guardião'
        );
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
          const next = {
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
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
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
          const next = {
            ...prev,
            coins: prev.coins - targetTier.upgradeCost,
            barnLevel: targetTier.level,
            barnCapacity: targetTier.barnCapacity,
            siloCapacity: targetTier.siloCapacity,
          };
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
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
          const cost = WATERING_CAN_PRICES[prev.wateringCanLevel];
          if (cost === undefined || prev.coins < cost || prev.wateringCanLevel >= 3) return prev;
          const next = {
            ...prev,
            coins: prev.coins - cost,
            wateringCanLevel: prev.wateringCanLevel + 1,
          };
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        }
        if (type === 'sickle') {
          const cost = SICKLE_PRICES[prev.sickleLevel];
          if (cost === undefined || prev.coins < cost || prev.sickleLevel >= 3) return prev;
          const next = { ...prev, coins: prev.coins - cost, sickleLevel: prev.sickleLevel + 1 };
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        }
        if (type === 'tractor') {
          const cost = TRACTOR_PRICES[prev.tractorLevel];
          if (cost === undefined || prev.coins < cost || prev.tractorLevel >= 3) return prev;
          const next: GameState = {
            ...prev,
            coins: prev.coins - cost,
            tractorLevel: prev.tractorLevel + 1,
            selectedTool: 'tractor',
          };
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        }
        if (type === 'lot') {
          const cost = LOT_PRICES[prev.unlockedLots];
          if (cost === undefined || prev.coins < cost || prev.unlockedLots >= 4) return prev;
          const nextLotIdx = prev.unlockedLots;
          const nextPlots = prev.plots.map((p) =>
            p.lotIndex === nextLotIdx ? { ...p, unlocked: true } : p
          );
          const next = {
            ...prev,
            coins: prev.coins - cost,
            unlockedLots: prev.unlockedLots + 1,
            plots: nextPlots,
          };
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        }
        return prev;
      });
    },
    [
      state.hasScarecrow,
      state.dynamicEvents,
      state.coins,
      state.barnLevel,
      state.level,
      state.tractorLevel,
      state.unlockedLots,
      generatedWorld.buildings,
      generatedWorld.lotBounds,
      showToast,
      spawnConstructionAnim,
      triggerPlayerAction,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  const handleUnlockLotFromMap = useCallback(
    (lotIndex: number) => {
      if (lotIndex !== state.unlockedLots) {
        showToast(`Desbloqueie o Lote #${state.unlockedLots + 1} primeiro!`);
        return;
      }
      const cost = LOT_PRICES[lotIndex] ?? 1500;
      if (state.coins < cost) {
        showToast(`Precisa de $${cost} para comprar o Lote #${lotIndex + 1}!`);
        return;
      }
      handleUpgradeTool('lot');
      spawnFloatingText(`Lote #${lotIndex + 1} Desbloqueado!`, 'emerald', '+9 Canteiros Férteis');
    },
    [state.unlockedLots, state.coins, showToast, handleUpgradeTool, spawnFloatingText]
  );

  // =========================================================================
  // ATIVIDADE 1: A MINA / PEDREIRA (Gasta 2h por descida para extrair minérios)
  // =========================================================================
  const handleRunMineExpedition = useCallback(
    (depthTier: 1 | 2 | 3): Partial<OreStock> | null => {
      const mp = state.miningProgress || DEFAULT_MINING_PROGRESS;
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
        const advanced = advanceClockHours(prev, 2, {
          onShowToast: showToast,
          onMonthlyAutoSave: (slots, savedState) => {
            checkpointSnapshotRef.current = savedState;
            lastAutoSaveAtRef.current = Date.now();
            setSaveSlots(slots);
          },
        });
        return {
          ...advanced,
          xp: lvl.xp,
          level: lvl.level,
          ores: nextOres,
          farmerSkills: advanced.farmerSkills
            ? {
                ...advanced.farmerSkills,
                skillPoints: advanced.farmerSkills.skillPoints + lvl.gainedSkillPoints,
              }
            : advanced.farmerSkills,
          miningProgress: {
            ...prevMp,
            totalExpeditions: (prevMp.totalExpeditions || 0) + 1,
            totalOresMined: (prevMp.totalOresMined || 0) + totalMined,
          },
        };
      });

      return loot;
    },
    [state.miningProgress, showToast, triggerPlayerAction, spawnFloatingText]
  );

  const handleUpgradePickaxe = useCallback(() => {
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
      if (
        prev.coins < def.coins ||
        prevOres.copper < def.copper ||
        prevOres.iron < def.iron ||
        prevOres.gold < def.gold
      ) {
        return prev;
      }
      prevOres.copper = Math.max(0, prevOres.copper - def.copper);
      prevOres.iron = Math.max(0, prevOres.iron - def.iron);
      prevOres.gold = Math.max(0, prevOres.gold - def.gold);
      const prevMp = prev.miningProgress || DEFAULT_MINING_PROGRESS;
      const next = {
        ...prev,
        coins: prev.coins - def.coins,
        ores: prevOres,
        miningProgress: {
          ...prevMp,
          pickaxeLevel: nextLvl,
          maxDepthUnlocked: Math.max(prevMp.maxDepthUnlocked, Math.min(3, nextLvl)),
        },
      };
      setTimeout(() => flushAutoSaveNow(next), 0);
      return next;
    });
  }, [state.miningProgress, state.ores, state.coins, showToast, spawnFloatingText, flushAutoSaveNow]);

  // =========================================================================
  // ATIVIDADE 2: PÍER DE PESCA NO RIO (Fonte Única: state.inventory[fishId])
  // =========================================================================
  const handleSpendFishingTime = useCallback((): boolean => {
    sound.playWater();
    setState((prev) =>
      advanceClockHours(prev, 0.5, {
        onShowToast: showToast,
        onMonthlyAutoSave: (slots, savedState) => {
          checkpointSnapshotRef.current = savedState;
          lastAutoSaveAtRef.current = Date.now();
          setSaveSlots(slots);
        },
      })
    );
    return true;
  }, [showToast]);

  const handleCatchFish = useCallback(
    (fishId: FishId) => {
      const fDef = FISH_DEFS[fishId];
      if (totalInventoryCount + 1 > storageDef.barnCapacity) {
        showToast(
          `Celeiro cheio (${totalInventoryCount}/${storageDef.barnCapacity})! Venda itens para guardar peixes.`
        );
        return;
      }
      sound.playHarvest();
      triggerPlayerAction('harvest', `Pescou ${fDef.name}!`);
      spawnFloatingText(`Pescou ${fDef.name}!`, 'sky', `+${fDef.xpReward} XP`);
      setState((prev) => {
        const barnCap = getStorageLevelDef(prev.barnLevel).barnCapacity;
        if (getBarnOccupancy(prev.inventory) + 1 > barnCap) return prev;
        const nextQty = (prev.inventory[fishId] || 0) + 1;
        const lvl = addXpAndCoins(prev, fDef.xpReward, 0);
        const prevStats = prev.fishingStats || DEFAULT_FISHING_STATS;
        const prevBest = prevStats.bestFishId ? FISH_DEFS[prevStats.bestFishId] : null;
        const newBestId =
          !prevBest || fDef.baseSellPrice >= prevBest.baseSellPrice
            ? fishId
            : prevStats.bestFishId;
        return {
          ...prev,
          xp: lvl.xp,
          level: lvl.level,
          inventory: {
            ...prev.inventory,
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
    },
    [
      totalInventoryCount,
      storageDef.barnCapacity,
      showToast,
      triggerPlayerAction,
      spawnFloatingText,
    ]
  );

  const handleSellProduct = useCallback(
    (productId: ProductId, amount: number | 'all') => {
      const currentCount = state.inventory[productId] || 0;
      if (currentCount <= 0) return;
      const qty = amount === 'all' ? currentCount : Math.min(amount, currentCount);
      const mult = state.marketMultipliers[productId] || 1;
      const commerceBonus = 1 + (state.farmerSkills?.commerce || 0) * 0.08;
      const unitPrice = Math.round(PRODUCTS[productId].baseSellPrice * mult * commerceBonus);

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
        const curQty = prev.inventory[productId] || 0;
        if (curQty <= 0) return prev;
        const sellQty = amount === 'all' ? curQty : Math.min(amount, curQty);
        const prevQ = prev.qualityStock?.[productId] || { silver: 0, gold: 0 };
        const gSold = Math.min(sellQty, prevQ.gold);
        const sSold = Math.min(sellQty - gSold, prevQ.silver);
        const nextProdQty = Math.max(0, curQty - sellQty);
        const next: GameState = {
          ...prev,
          coins: prev.coins + totalEarned,
          inventory: { ...prev.inventory, [productId]: nextProdQty },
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
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [
      state.inventory,
      state.marketMultipliers,
      state.farmerSkills?.commerce,
      state.qualityStock,
      generatedWorld.buildings,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  const handleSellFish = useCallback(
    (fishId: FishId) => {
      handleSellProduct(fishId, 1);
    },
    [handleSellProduct]
  );

  const handleGiftFishForReputation = useCallback(
    (fishId: FishId, clientName: string) => {
      if ((state.inventory[fishId] || 0) <= 0) return;
      const fDef = FISH_DEFS[fishId];
      sound.playUpgrade();
      spawnFloatingText(`+1 ❤ com ${clientName}!`, 'emerald', `Presenteou ${fDef.name}`);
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
          clientReputation: {
            ...prevRep,
            [clientName]: nextRepVal,
          },
        };
      });
    },
    [state.inventory, spawnFloatingText, showToast]
  );

  // =========================================================================
  // ATIVIDADE 3: OFICINA MECÂNICA (Aspersores, Auto-Alimentadores & Cabanas)
  // =========================================================================
  const handleCraftBasicSprinkler = useCallback(
    (plotId: number) => {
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
        const prevOres = prev.ores || DEFAULT_ORES;
        if (
          prev.coins < cost.coins ||
          prevOres.copper < cost.copper ||
          prevOres.iron < cost.iron
        ) {
          return prev;
        }
        const prevSp = prev.sprinklers || DEFAULT_SPRINKLERS;
        if ((prevSp.placed || []).some((sp) => sp.tier === 'basic' && sp.plotId === plotId)) {
          return prev;
        }
        const nextPlaced = [
          ...(prevSp.placed || []),
          { id: `sp_basic_${plotId}_${Date.now()}`, tier: 'basic' as const, plotId },
        ];
        const nextSprinklers = { ...prevSp, placed: nextPlaced };
        const covered = getSprinklerWateredPlotIds(nextSprinklers);
        const next = {
          ...prev,
          coins: prev.coins - cost.coins,
          ores: {
            ...prevOres,
            copper: prevOres.copper - cost.copper,
            iron: prevOres.iron - cost.iron,
          },
          sprinklers: nextSprinklers,
          plots: prev.plots.map((p) =>
            p.unlocked && covered.has(p.id) ? { ...p, isWatered: true } : p
          ),
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [
      state.ores,
      state.coins,
      state.sprinklers?.placed,
      generatedWorld.plotCoords,
      showToast,
      spawnPlotEffect,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  const handleCraftGoldSprinkler = useCallback(
    (lotIndex: number) => {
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
        const prevOres = prev.ores || DEFAULT_ORES;
        if (
          lotIndex >= prev.unlockedLots ||
          prev.coins < cost.coins ||
          prevOres.iron < cost.iron ||
          prevOres.gold < cost.gold
        ) {
          return prev;
        }
        const prevSp = prev.sprinklers || DEFAULT_SPRINKLERS;
        if ((prevSp.placed || []).some((sp) => sp.tier === 'gold' && sp.lotIndex === lotIndex)) {
          return prev;
        }
        const nextPlaced = [
          ...(prevSp.placed || []),
          { id: `sp_gold_${lotIndex}_${Date.now()}`, tier: 'gold' as const, lotIndex },
        ];
        const nextSprinklers = { ...prevSp, placed: nextPlaced };
        const covered = getSprinklerWateredPlotIds(nextSprinklers);
        const next = {
          ...prev,
          coins: prev.coins - cost.coins,
          ores: {
            ...prevOres,
            iron: prevOres.iron - cost.iron,
            gold: prevOres.gold - cost.gold,
          },
          sprinklers: nextSprinklers,
          plots: prev.plots.map((p) =>
            p.unlocked && covered.has(p.id) ? { ...p, isWatered: true } : p
          ),
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [
      state.ores,
      state.unlockedLots,
      state.coins,
      state.sprinklers?.placed,
      generatedWorld.plotCoords,
      showToast,
      spawnPlotEffect,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  const handleCraftAutoFeeder = useCallback(
    (animalType: AnimalType) => {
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
        const prevOres = prev.ores || DEFAULT_ORES;
        const prevSp = prev.sprinklers || DEFAULT_SPRINKLERS;
        if (
          prevSp.autoFeeders?.[animalType] ||
          prev.coins < cost.coins ||
          prevOres.iron < cost.iron ||
          prevOres.wood < cost.wood
        ) {
          return prev;
        }
        const next = {
          ...prev,
          coins: prev.coins - cost.coins,
          ores: {
            ...prevOres,
            iron: prevOres.iron - cost.iron,
            wood: prevOres.wood - cost.wood,
          },
          sprinklers: {
            ...prevSp,
            autoFeeders: {
              ...(prevSp.autoFeeders || DEFAULT_SPRINKLERS.autoFeeders),
              [animalType]: true,
            },
          },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [
      state.ores,
      state.animalPens,
      state.sprinklers?.autoFeeders,
      state.coins,
      showToast,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  const handleBuildStaffFacility = useCallback(
    (facility: 'fieldCabin' | 'commercialOffice') => {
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
        setState((prev) => {
          const prevOres = prev.ores || DEFAULT_ORES;
          if (
            prev.coins < c.coins ||
            prevOres.copper < c.copper ||
            prevOres.iron < c.iron ||
            prevOres.stone < c.stone
          ) {
            return prev;
          }
          const next = {
            ...prev,
            coins: prev.coins - c.coins,
            ores: {
              ...prevOres,
              copper: prevOres.copper - c.copper,
              iron: prevOres.iron - c.iron,
              stone: prevOres.stone - c.stone,
            },
            unlockedBuildings: {
              ...(prev.unlockedBuildings || DEFAULT_UNLOCKED_BUILDINGS),
              fieldCabin: true,
            },
          };
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        });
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
      setState((prev) => {
        const prevOres = prev.ores || DEFAULT_ORES;
        if (
          prev.coins < c.coins ||
          prevOres.gold < c.gold ||
          prevOres.iron < c.iron ||
          prevOres.wood < c.wood
        ) {
          return prev;
        }
        const next = {
          ...prev,
          coins: prev.coins - c.coins,
          ores: {
            ...prevOres,
            gold: prevOres.gold - c.gold,
            iron: prevOres.iron - c.iron,
            wood: prevOres.wood - c.wood,
          },
          unlockedBuildings: {
            ...(prev.unlockedBuildings || DEFAULT_UNLOCKED_BUILDINGS),
            commercialOffice: true,
          },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [
      state.unlockedBuildings,
      state.ores,
      state.coins,
      showToast,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  const handleUpdateWorkerRules = useCallback((updates: Partial<WorkerRulesState>) => {
    setState((prev) => ({
      ...prev,
      workerRules: {
        ...(prev.workerRules || DEFAULT_WORKER_RULES),
        ...updates,
      },
    }));
  }, []);

  // Handlers de Loja, Celeiro, Artesanal, Equipe e Encomendas (com limites físicos reais do Silo e do Celeiro!)
  const handleBuySeed = useCallback(
    (cropId: CropId, amount: number) => {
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
      setState((prev) => {
        const cap = getStorageLevelDef(prev.barnLevel).siloCapacity;
        const occ = getSiloOccupancy({
          seeds: prev.seeds,
          fertilizerStock: prev.fertilizerStock,
          inventory: prev.inventory,
        }).total;
        const qty = Math.min(amount, Math.max(0, cap - occ));
        const totalCost = CROPS[cropId].seedPrice * qty;
        if (qty <= 0 || prev.coins < totalCost) return prev;
        return {
          ...prev,
          coins: prev.coins - totalCost,
          selectedSeed: cropId,
          selectedTool: 'plant',
          seeds: {
            ...prev.seeds,
            [cropId]: (prev.seeds[cropId] || 0) + qty,
          },
        };
      });
      showToast(
        `Guardou +${buyQty} sementes de ${CROPS[cropId].name} no Silo (${
          siloOccupancy.total + buyQty
        }/${siloCap})!`
      );
    },
    [storageDef.siloCapacity, siloOccupancy.total, state.coins, showToast]
  );

  const handleBuyFertilizer = useCallback(
    (amount: number) => {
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
      setState((prev) => {
        const cap = getStorageLevelDef(prev.barnLevel).siloCapacity;
        const occ = getSiloOccupancy({
          seeds: prev.seeds,
          fertilizerStock: prev.fertilizerStock,
          inventory: prev.inventory,
        }).total;
        const qty = Math.min(amount, Math.max(0, cap - occ));
        const totalCost = Math.round((45 / 3) * qty);
        if (qty <= 0 || prev.coins < totalCost) return prev;
        return {
          ...prev,
          coins: prev.coins - totalCost,
          fertilizerStock: prev.fertilizerStock + qty,
        };
      });
      showToast(
        `Guardou +${buyQty} Adubo Super Safra no Silo (${siloOccupancy.total + buyQty}/${siloCap})!`
      );
    },
    [storageDef.siloCapacity, siloOccupancy.total, state.coins, showToast]
  );

  const handleBuyFeed = useCallback(
    (amount: number) => {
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
      setState((prev) => {
        const cap = getStorageLevelDef(prev.barnLevel).siloCapacity;
        const occ = getSiloOccupancy({
          seeds: prev.seeds,
          fertilizerStock: prev.fertilizerStock,
          inventory: prev.inventory,
        }).total;
        const qty = Math.min(amount, Math.max(0, cap - occ));
        const totalCost = Math.round((60 / 5) * qty);
        if (qty <= 0 || prev.coins < totalCost) return prev;
        return {
          ...prev,
          coins: prev.coins - totalCost,
          inventory: {
            ...prev.inventory,
            animal_feed: (prev.inventory.animal_feed || 0) + qty,
          },
        };
      });
      showToast(
        `Guardou +${buyQty} Rações Nutritivas no Silo (${siloOccupancy.total + buyQty}/${siloCap})!`
      );
    },
    [storageDef.siloCapacity, siloOccupancy.total, state.coins, showToast]
  );

  const handleUnlockAnimalPen = useCallback(
    (type: AnimalType) => {
      const def = ANIMAL_PENS[type];
      if (state.coins < def.buildPrice) return;
      sound.playUpgrade();

      const bld = generatedWorld.buildings.find((b) => b.animalType === type);
      if (bld) {
        spawnConstructionAnim(bld.tx, bld.ty, bld.w, bld.h, `Construindo ${def.buildingName}`);
      }
      triggerPlayerAction('build', 'Construindo');

      setState((prev) => {
        if (prev.animalPens[type].unlocked || prev.coins < def.buildPrice) return prev;
        const next = {
          ...prev,
          coins: prev.coins - def.buildPrice,
          animalPens: {
            ...prev.animalPens,
            [type]: { ...prev.animalPens[type], unlocked: true, count: 1, feedCount: 2 },
          },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
      showToast(`${def.buildingName} em construção no seu mundo!`);
    },
    [
      state.coins,
      generatedWorld.buildings,
      spawnConstructionAnim,
      triggerPlayerAction,
      showToast,
      flushAutoSaveNow,
    ]
  );

  const handleBuyAnimal = useCallback(
    (type: AnimalType) => {
      const def = ANIMAL_PENS[type];
      const pen = state.animalPens[type];
      if (!pen.unlocked || pen.count >= def.maxCapacity || state.coins < def.animalPrice) return;
      sound.playAnimal();
      const bld = generatedWorld.buildings.find((b) => b.animalType === type);
      if (bld) {
        spawnPlotEffect(bld.tx + bld.w * 0.5, bld.ty + bld.h * 0.5, 'feed');
      }
      setState((prev) => {
        const curPen = prev.animalPens[type];
        if (!curPen.unlocked || curPen.count >= def.maxCapacity || prev.coins < def.animalPrice) {
          return prev;
        }
        return {
          ...prev,
          coins: prev.coins - def.animalPrice,
          animalPens: {
            ...prev.animalPens,
            [type]: {
              ...curPen,
              count: curPen.count + 1,
              feedCount: curPen.feedCount + 1,
            },
          },
        };
      });
      showToast(`Nova ${def.name} solta no ${def.buildingName}!`);
    },
    [state.animalPens, state.coins, generatedWorld.buildings, spawnPlotEffect, showToast]
  );

  const handleSellAllBarn = useCallback(() => {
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
    setState((prev) => {
      const next: GameState = {
        ...prev,
        coins: prev.coins + earned,
        inventory: nextInv,
        qualityStock: {},
        weeklyFinance: prev.weeklyFinance
          ? {
              ...prev.weeklyFinance,
              weekEarned: prev.weeklyFinance.weekEarned + earned,
            }
          : prev.weeklyFinance,
        stats: { ...prev.stats, totalEarned: prev.stats.totalEarned + earned },
      };
      setTimeout(() => flushAutoSaveNow(next), 0);
      return next;
    });
  }, [
    state.inventory,
    state.farmerSkills?.commerce,
    state.marketMultipliers,
    state.qualityStock,
    generatedWorld.buildings,
    triggerPlayerAction,
    spawnPlotEffect,
    spawnFloatingText,
    flushAutoSaveNow,
  ]);

  const handleUnlockMachine = useCallback(
    (type: MachineType) => {
      const mac = state.machines[type];
      if (state.coins < mac.buildPrice) return;
      sound.playUpgrade();

      const bld = generatedWorld.buildings.find((b) => b.machineType === type);
      if (bld) {
        spawnConstructionAnim(bld.tx, bld.ty, bld.w, bld.h, `Construindo ${mac.name}`);
      }
      triggerPlayerAction('build', 'Construindo Usina');

      setState((prev) => {
        if (prev.machines[type].unlocked || prev.coins < prev.machines[type].buildPrice) {
          return prev;
        }
        const next = {
          ...prev,
          coins: prev.coins - prev.machines[type].buildPrice,
          machines: { ...prev.machines, [type]: { ...prev.machines[type], unlocked: true } },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
      showToast(`${mac.name} sendo construído no oeste da fazenda!`);
    },
    [
      state.machines,
      state.coins,
      generatedWorld.buildings,
      spawnConstructionAnim,
      triggerPlayerAction,
      showToast,
      flushAutoSaveNow,
    ]
  );

  const handleStartRecipe = useCallback(
    (recipeId: string) => {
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
        const curMac = prev.machines[recipe.machine];
        if (!curMac.unlocked || curMac.activeRecipeId || curMac.readyOutputId) return prev;
        const canCraft = recipe.ingredients.every(
          (ing) => (prev.inventory[ing.itemId] || 0) >= ing.count
        );
        if (!canCraft) return prev;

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
              ...curMac,
              activeRecipeId: recipe.id,
              progress: 0,
            },
          },
        };
      });
    },
    [state.machines, state.inventory, generatedWorld.buildings, spawnPlotEffect]
  );

  const handleHireStaff = useCallback(
    (staffId: StaffId) => {
      const def = STAFF_MEMBERS[staffId];
      const unlock = getStaffUnlockStatus(staffId, state);
      if (!unlock.canHire) {
        showToast(`Conclua todos os requisitos de infraestrutura e progressão para contratar ${def.name}!`);
        return;
      }
      if (state.coins < def.hireCost) return;
      sound.playUpgrade();
      setState((prev) => {
        const u = getStaffUnlockStatus(staffId, prev);
        if (!u.canHire || prev.coins < def.hireCost) return prev;
        const nextOres = { ...(prev.ores || DEFAULT_ORES) };
        if (u.oreCost) {
          Object.entries(u.oreCost).forEach(([oId, qty]) => {
            nextOres[oId as OreId] = Math.max(0, (nextOres[oId as OreId] || 0) - (qty || 0));
          });
        }
        const next = {
          ...prev,
          coins: prev.coins - def.hireCost,
          ores: nextOres,
          staff: { ...prev.staff, [staffId]: { id: staffId, hired: true, active: true, level: 1 } },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
      showToast(`${def.name} chegou à fazenda e já está indo trabalhar no campo!`);
    },
    [state, showToast, flushAutoSaveNow]
  );

  const handleToggleStaff = useCallback((staffId: StaffId) => {
    setState((prev) => ({
      ...prev,
      staff: {
        ...prev.staff,
        [staffId]: { ...prev.staff[staffId], active: !prev.staff[staffId].active },
      },
    }));
  }, []);

  const handleTrainStaff = useCallback(
    (staffId: StaffId) => {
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
        const next = {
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
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
      showToast(`${def.name} evoluiu para o Nível ${currentLvl + 1}/5!`);
    },
    [state.staff, state.coins, showToast, spawnFloatingText, flushAutoSaveNow]
  );

  const handleLearnSkill = useCallback(
    (skillId: 'agronomy' | 'artisan' | 'commerce') => {
      const skills = state.farmerSkills || { skillPoints: 0, agronomy: 0, artisan: 0, commerce: 0 };
      const def = FARMER_SKILL_DEFS[skillId];
      const currentLvl = skills[skillId] || 0;
      if (skills.skillPoints <= 0 || currentLvl >= def.maxLevel) return;
      sound.playUpgrade();
      spawnFloatingText(`${def.name} Nv.${currentLvl + 1}!`, 'amber', def.bonusPerLevel);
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
    },
    [state.farmerSkills, spawnFloatingText]
  );

  const handleUnlockOrUpgradeGrove = useCallback(
    (groveType: GroveType) => {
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
        showToast(
          `Precisa de $${cost} para ${!currentGrove.unlocked ? 'construir' : 'evoluir'} o ${def.name}!`
        );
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
      triggerPlayerAction(
        'build',
        !currentGrove.unlocked ? `Construindo ${def.name}` : `Evoluindo ${def.name}`
      );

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
        const next = {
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
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
      showToast(
        !currentGrove.unlocked
          ? `${def.name} construído no bosque oeste! (${def.passiveBonusText})`
          : `${def.name} evoluído para o Nível ${currentGrove.level + 1}/${def.maxLevel}!`
      );
    },
    [
      state.groves,
      state.level,
      state.coins,
      generatedWorld.buildings,
      showToast,
      spawnConstructionAnim,
      triggerPlayerAction,
      flushAutoSaveNow,
    ]
  );

  const handleCompleteOrder = useCallback(
    (orderId: string) => {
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
        const curOrder = prev.orders.find((o) => o.id === orderId);
        if (!curOrder || curOrder.completed) return prev;
        const ok = curOrder.requirements.every(
          (req) => (prev.inventory[req.itemId] || 0) >= req.count
        );
        if (!ok) return prev;

        const nextInv = { ...prev.inventory };
        curOrder.requirements.forEach((req) => {
          nextInv[req.itemId] = Math.max(0, (nextInv[req.itemId] || 0) - req.count);
        });
        const stDef = getStorageLevelDef(prev.barnLevel);
        const currentSilo = getSiloOccupancy({
          seeds: prev.seeds,
          fertilizerStock: prev.fertilizerStock,
          inventory: nextInv,
        });
        const addedFert = Math.max(
          0,
          Math.min(curOrder.fertilizerBonus, stDef.siloCapacity - currentSilo.total)
        );
        const lvl = addXpAndCoins(prev, curOrder.xpReward, curOrder.coinReward);
        const prevRep = prev.clientReputation || {};
        const nextClientRep = Math.min(10, (prevRep[curOrder.clientName] ?? 1) + repGain);

        const next: GameState = {
          ...prev,
          coins: lvl.coins,
          xp: lvl.xp,
          level: lvl.level,
          fertilizerStock: prev.fertilizerStock + addedFert,
          inventory: nextInv,
          farmerSkills: prev.farmerSkills
            ? {
                ...prev.farmerSkills,
                skillPoints: prev.farmerSkills.skillPoints + lvl.gainedSkillPoints,
              }
            : prev.farmerSkills,
          clientReputation: {
            ...prevRep,
            [curOrder.clientName]: nextClientRep,
          },
          weeklyFinance: prev.weeklyFinance
            ? {
                ...prev.weeklyFinance,
                weekEarned: prev.weeklyFinance.weekEarned + curOrder.coinReward,
                weekOrdersDelivered: prev.weeklyFinance.weekOrdersDelivered + 1,
              }
            : prev.weeklyFinance,
          orders: prev.orders.map((o) => (o.id === orderId ? { ...o, completed: true } : o)),
          stats: {
            ...prev.stats,
            totalEarned: prev.stats.totalEarned + curOrder.coinReward,
            ordersCompleted: prev.stats.ordersCompleted + 1,
            vipOrdersCompleted:
              (prev.stats.vipOrdersCompleted || 0) + (curOrder.isVip ? 1 : 0),
          },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [state.orders, state.inventory, triggerPlayerAction, spawnFloatingText, flushAutoSaveNow]
  );

  // Interação com a Carroça do Mercador Viajante no Canvas
  const handleMerchantClick = useCallback(() => {
    const merch = state.dynamicEvents?.merchant;
    if (!merch || !merch.active) return;
    sound.playCoin();
    setActiveModal('merchant');
  }, [state.dynamicEvents]);

  // Espantar um Corvo clicando nele diretamente no Canvas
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
  const handleMerchantDeal = useCallback(
    (offerId: string) => {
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

        const cId = offer.cropId;
        sound.playCoin();
        triggerPlayerAction('plant', 'Comprando Semente Rara');
        spawnFloatingText(
          `+${offer.quantity} Sementes de ${CROPS[cId].name}`,
          'emerald',
          `Oferta do Mercador (-$${offer.priceCoins})`
        );

        setState((prev) => {
          const m = prev.dynamicEvents?.merchant;
          if (!m || prev.coins < offer.priceCoins) return prev;
          const next = {
            ...prev,
            coins: prev.coins - offer.priceCoins,
            seeds: {
              ...prev.seeds,
              [cId]: (prev.seeds[cId] || 0) + offer.quantity,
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
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        });
        showToast(
          `Comprou ${offer.quantity}x Sementes Raras de ${CROPS[cId].name} no Mercador Viajante!`
        );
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
          const next = {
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
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        });
        showToast(
          'Adubo Alquímico adquirido! As próximas aplicações de adubo restauram +50% de fertilidade do solo!'
        );
        return;
      }

      if (offer.kind === 'urgent_buy' && offer.productId) {
        const pId = offer.productId;
        const currentQty = state.inventory[pId] || 0;
        if (currentQty < offer.quantity) {
          showToast(
            `Você precisa de ${offer.quantity}x ${PRODUCTS[pId].name} no Celeiro para esta venda urgente!`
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
          if (!m || (prev.inventory[pId] || 0) < offer.quantity) return prev;
          const lvl = addXpAndCoins(prev, 45, offer.priceCoins);
          const next: GameState = {
            ...prev,
            coins: lvl.coins,
            xp: lvl.xp,
            level: lvl.level,
            inventory: {
              ...prev.inventory,
              [pId]: prev.inventory[pId] - offer.quantity,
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
          setTimeout(() => flushAutoSaveNow(next), 0);
          return next;
        });
        showToast(
          `Vendeu ${offer.quantity}x ${PRODUCTS[pId].name} pelo DOBRO do preço (+$${offer.priceCoins})!`
        );
      }
    },
    [
      state.dynamicEvents,
      state.barnLevel,
      state.coins,
      state.inventory,
      siloOccupancy.total,
      showToast,
      triggerPlayerAction,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  // Criar Novo Jogo na Página Inicial
  const handleCreateNewWorld = useCallback(
    (config: WorldConfig) => {
      sound.playUpgrade();
      const freshSlotId = `slot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const fresh = createInitialGameState(config);
      fresh.saveSlotId = freshSlotId;
      const { slots, savedSlot } = saveGameToSlot(fresh, false, freshSlotId);
      fresh.saveSlotId = savedSlot.slotId;
      setActiveSaveSlotId(savedSlot.slotId);
      checkpointSnapshotRef.current = fresh;
      lastAutoSaveAtRef.current = Date.now();
      setSaveSlots(slots);
      setState(fresh);
      setIsCurrentlyPlaying(true);
      setWorldCreatorOpen(false);
      showToast(`Novo jogo criado! Bem-vindo à ${config.farmName}, ${config.farmerName}!`);
    },
    [showToast]
  );

  // Carregar Jogo Existente na Página Inicial
  const handleLoadSaveSlot = useCallback(
    (slot: SaveSlotMeta) => {
      sound.playUpgrade();
      const loadedState: GameState = {
        ...slot.state,
        saveSlotId: slot.slotId,
      };
      setActiveSaveSlotId(slot.slotId);
      checkpointSnapshotRef.current = loadedState;
      lastAutoSaveAtRef.current = Date.now();
      setState(loadedState);
      setIsCurrentlyPlaying(true);
      setWorldCreatorOpen(false);
      const cal = getCalendarInfo(slot.day);
      showToast(`Jogo "${slot.farmName}" (${cal.monthLabel}, Dia ${cal.dayOfMonth}) carregado!`);
    },
    [showToast]
  );

  // Excluir Jogo Salvo na Página Inicial
  const handleDeleteSaveSlot = useCallback(
    (slotId: string) => {
      const updated = deleteSaveSlot(slotId);
      setSaveSlots(updated);
      showToast('Jogo salvo excluído.');
    },
    [showToast]
  );

  // Atualizar Pintura da Casa, Cercas e Guarda-Roupa durante o jogo
  const handleUpdateCustomization = useCallback(
    (updates: Partial<WorldConfig>) => {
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

      setState((prev) => {
        const next = {
          ...prev,
          world: {
            ...prev.world,
            ...updates,
          },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
      spawnFloatingText(
        houseChanged ? 'Casa & Cercas Pintadas!' : 'Visual Atualizado!',
        'emerald',
        'Personalização aplicada'
      );
      showToast('Personalização da fazenda atualizada com sucesso!');
    },
    [
      state.world.wallColor,
      state.world.roofColor,
      state.world.fenceColor,
      generatedWorld.buildings,
      spawnConstructionAnim,
      triggerPlayerAction,
      spawnFloatingText,
      showToast,
      flushAutoSaveNow,
    ]
  );

  const handleSundayFairSell = useCallback(
    (productId: ProductId, amount: number | 'all') => {
      const cal = getCalendarInfo(state.day);
      if (cal.dayOfWeekIndex !== 6) {
        showToast('A Feira de Domingo só abre aos Domingos!');
        return;
      }
      const currentCount = state.inventory[productId] || 0;
      if (currentCount <= 0) return;

      const qty = amount === 'all' ? currentCount : Math.min(amount, currentCount);
      const { unitPrice, isFeatured } = getSundayFairUnitPrice(state, productId);
      const qEntry = state.qualityStock?.[productId] || { silver: 0, gold: 0 };
      const goldSold = Math.min(qty, qEntry.gold);
      const silverSold = Math.min(qty - goldSold, qEntry.silver);
      const normalSold = Math.max(0, qty - goldSold - silverSold);
      const totalEarned = Math.round(
        normalSold * unitPrice + silverSold * unitPrice * 1.35 + goldSold * unitPrice * 1.8
      );
      const xpGain = Math.max(4, Math.round(qty * (isFeatured ? 5 : 3)));

      sound.playCoin();
      triggerPlayerAction('sell', 'Feira de Domingo');
      const truck = generatedWorld.buildings.find((b) => b.id === 'sunday_truck');
      if (truck) spawnPlotEffect(truck.tx + 2, truck.ty + 1, 'sell');
      spawnFloatingText(
        `+$${totalEarned}`,
        'amber',
        isFeatured
          ? `Feira ★ Destaque! ${qty}x ${PRODUCTS[productId].name} (+${xpGain} XP)`
          : `Feira de Domingo: ${qty}x ${PRODUCTS[productId].name} (+${xpGain} XP)`
      );

      setState((prev) => {
        const curQty = prev.inventory[productId] || 0;
        if (curQty <= 0) return prev;
        const sellQty = amount === 'all' ? curQty : Math.min(amount, curQty);
        const prevQ = prev.qualityStock?.[productId] || { silver: 0, gold: 0 };
        const gSold = Math.min(sellQty, prevQ.gold);
        const sSold = Math.min(sellQty - gSold, prevQ.silver);
        const prog = addXpAndCoins(prev, xpGain, totalEarned);
        const prevFair = prev.sundayFair || {
          lastFairDay: prev.day,
          boughtOfferIds: [],
          totalFairSales: 0,
        };
        const next: GameState = {
          ...prev,
          coins: prog.coins,
          xp: prog.xp,
          level: prog.level,
          farmerSkills: prev.farmerSkills
            ? {
                ...prev.farmerSkills,
                skillPoints: prev.farmerSkills.skillPoints + prog.gainedSkillPoints,
              }
            : prev.farmerSkills,
          inventory: { ...prev.inventory, [productId]: Math.max(0, curQty - sellQty) },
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
          sundayFair: {
            lastFairDay: prev.day,
            boughtOfferIds: prevFair.lastFairDay === prev.day ? prevFair.boughtOfferIds : [],
            totalFairSales: prevFair.totalFairSales + totalEarned,
          },
          stats: { ...prev.stats, totalEarned: prev.stats.totalEarned + totalEarned },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [
      state,
      generatedWorld.buildings,
      showToast,
      triggerPlayerAction,
      spawnPlotEffect,
      spawnFloatingText,
      flushAutoSaveNow,
    ]
  );

  const handleSundayFairSellAll = useCallback(() => {
    const cal = getCalendarInfo(state.day);
    if (cal.dayOfWeekIndex !== 6) {
      showToast('A Feira de Domingo só abre aos Domingos!');
      return;
    }

    let totalEarned = 0;
    let totalSoldItems = 0;
    let totalXpGain = 0;
    const nextInv = { ...state.inventory };
    const nextQuality = { ...(state.qualityStock || {}) };

    (Object.keys(PRODUCTS) as ProductId[]).forEach((pid) => {
      const qty = state.inventory[pid] || 0;
      if (qty <= 0) return;
      const { unitPrice, isFeatured } = getSundayFairUnitPrice(state, pid);
      const qEntry = state.qualityStock?.[pid] || { silver: 0, gold: 0 };
      const goldSold = Math.min(qty, qEntry.gold);
      const silverSold = Math.min(qty - goldSold, qEntry.silver);
      const normalSold = Math.max(0, qty - goldSold - silverSold);
      totalEarned += Math.round(
        normalSold * unitPrice + silverSold * unitPrice * 1.35 + goldSold * unitPrice * 1.8
      );
      totalSoldItems += qty;
      totalXpGain += Math.max(3, Math.round(qty * (isFeatured ? 5 : 3)));
      nextInv[pid] = 0;
      nextQuality[pid] = { gold: 0, silver: 0 };
    });

    if (totalSoldItems === 0 || totalEarned <= 0) {
      showToast('Sua caçamba está vazia! Colha itens na fazenda para vender na Feira.');
      return;
    }

    sound.playCoin();
    triggerPlayerAction('sell', 'Feira de Domingo');
    const truck = generatedWorld.buildings.find((b) => b.id === 'sunday_truck');
    if (truck) spawnPlotEffect(truck.tx + 2, truck.ty + 1, 'sell');
    spawnFloatingText(
      `+$${totalEarned}`,
      'amber',
      `Feira de Domingo: ${totalSoldItems} itens vendidos (+${totalXpGain} XP)`
    );

    setState((prev) => {
      const prog = addXpAndCoins(prev, totalXpGain, totalEarned);
      const prevFair = prev.sundayFair || {
        lastFairDay: prev.day,
        boughtOfferIds: [],
        totalFairSales: 0,
      };
      const next: GameState = {
        ...prev,
        coins: prog.coins,
        xp: prog.xp,
        level: prog.level,
        farmerSkills: prev.farmerSkills
          ? {
              ...prev.farmerSkills,
              skillPoints: prev.farmerSkills.skillPoints + prog.gainedSkillPoints,
            }
          : prev.farmerSkills,
        inventory: nextInv,
        qualityStock: nextQuality,
        weeklyFinance: prev.weeklyFinance
          ? {
              ...prev.weeklyFinance,
              weekEarned: prev.weeklyFinance.weekEarned + totalEarned,
            }
          : prev.weeklyFinance,
        sundayFair: {
          lastFairDay: prev.day,
          boughtOfferIds: prevFair.lastFairDay === prev.day ? prevFair.boughtOfferIds : [],
          totalFairSales: prevFair.totalFairSales + totalEarned,
        },
        stats: { ...prev.stats, totalEarned: prev.stats.totalEarned + totalEarned },
      };
      setTimeout(() => flushAutoSaveNow(next), 0);
      return next;
    });
  }, [
    state,
    generatedWorld.buildings,
    showToast,
    triggerPlayerAction,
    spawnPlotEffect,
    spawnFloatingText,
    flushAutoSaveNow,
  ]);

  const handleSundayFairBuyOffer = useCallback(
    (offerId: SundayFairOfferId) => {
      const cal = getCalendarInfo(state.day);
      if (cal.dayOfWeekIndex !== 6) {
        showToast('As bancas especiais só abrem aos Domingos!');
        return;
      }

      const boughtToday =
        state.sundayFair?.lastFairDay === state.day
          ? state.sundayFair.boughtOfferIds || []
          : [];
      if (boughtToday.includes(offerId)) {
        showToast('Você já garantiu essa oferta na Feira de hoje!');
        return;
      }

      const featuredSeedId = getSundayFairFeaturedSeed(state);
      const featuredSeed = CROPS[featuredSeedId];
      const seedPackPrice = Math.max(25, Math.round(featuredSeed.seedPrice * 6 * 0.65));

      const price =
        offerId === 'fair_seeds'
          ? seedPackPrice
          : offerId === 'fair_agro_kit'
          ? 95
          : 140;
      const siloNeeded =
        offerId === 'fair_seeds' ? 6 : offerId === 'fair_agro_kit' ? 13 : 0;

      if (state.coins < price) {
        showToast(`Moedas insuficientes! Você precisa de $${price}.`);
        return;
      }

      const stDef = getStorageLevelDef(state.barnLevel);
      const siloOcc = getSiloOccupancy(state);
      if (siloNeeded > 0 && siloOcc.total + siloNeeded > stDef.siloCapacity) {
        showToast(`Silo cheio! Precisa de ${siloNeeded} espaços livres no Silo.`);
        return;
      }

      sound.playUpgrade();
      const label =
        offerId === 'fair_seeds'
          ? `+6x Sementes de ${featuredSeed.name}`
          : offerId === 'fair_agro_kit'
          ? '+5 Adubos e +8 Rações'
          : '+12 Madeira, +10 Pedra, +4 Cobre';

      spawnFloatingText('Feira de Domingo!', 'emerald', label);

      setState((prev) => {
        const prevFair = prev.sundayFair || {
          lastFairDay: prev.day,
          boughtOfferIds: [],
          totalFairSales: 0,
        };
        const prevIds = prevFair.lastFairDay === prev.day ? prevFair.boughtOfferIds : [];
        const baseOres = prev.ores || { ...DEFAULT_ORES };
        const next: GameState = {
          ...prev,
          coins: prev.coins - price,
          seeds:
            offerId === 'fair_seeds'
              ? { ...prev.seeds, [featuredSeedId]: (prev.seeds[featuredSeedId] || 0) + 6 }
              : prev.seeds,
          fertilizerStock:
            offerId === 'fair_agro_kit' ? prev.fertilizerStock + 5 : prev.fertilizerStock,
          inventory:
            offerId === 'fair_agro_kit'
              ? {
                  ...prev.inventory,
                  animal_feed: (prev.inventory.animal_feed || 0) + 8,
                }
              : prev.inventory,
          ores:
            offerId === 'fair_materials'
              ? {
                  ...baseOres,
                  wood: baseOres.wood + 12,
                  stone: baseOres.stone + 10,
                  copper: baseOres.copper + 4,
                }
              : prev.ores,
          sundayFair: {
            lastFairDay: prev.day,
            boughtOfferIds: [...prevIds, offerId],
            totalFairSales: prevFair.totalFairSales,
          },
        };
        setTimeout(() => flushAutoSaveNow(next), 0);
        return next;
      });
    },
    [state, showToast, spawnFloatingText, flushAutoSaveNow]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      sound.muted = next;
      return next;
    });
  }, []);

  return {
    state,
    setState,
    saveSlots,
    worldCreatorOpen,
    setWorldCreatorOpen,
    isCurrentlyPlaying,
    activeModal,
    setActiveModal,
    isMuted,
    toggleMute,
    isTopHudMinimized,
    setIsTopHudMinimized,
    floatingTexts,
    tractorAnimPlot,
    toastMessage,
    plotEffects,
    constructionAnims,
    playerAction,
    generatedWorld,
    storageDef,
    totalInventoryCount,
    siloOccupancy,
    showToast,
    isSleeping,
    sleepSequenceId,
    handleManualSave,
    handleSaveAndExitToHome,
    handleExitWithoutSavingToHome,
    handleSleepUntilMorning,
    handleCommitSleepRollover,
    handleSleepAnimationComplete,
    handleStaffExecuteTask,
    handlePlotAction,
    handleBuildingClick,
    handleUnlockLotFromMap,
    handleRunMineExpedition,
    handleUpgradePickaxe,
    handleSpendFishingTime,
    handleCatchFish,
    handleSellFish,
    handleGiftFishForReputation,
    handleCraftBasicSprinkler,
    handleCraftGoldSprinkler,
    handleCraftAutoFeeder,
    handleBuildStaffFacility,
    handleUpdateWorkerRules,
    handleBuySeed,
    handleBuyFertilizer,
    handleBuyFeed,
    handleUpgradeTool,
    handleUnlockAnimalPen,
    handleBuyAnimal,
    handleFeedAnimalPen,
    handleCollectAnimalPen,
    handleSellProduct,
    handleSellAllBarn,
    handleUnlockMachine,
    handleStartRecipe,
    handleCollectMachine,
    handleHireStaff,
    handleToggleStaff,
    handleTrainStaff,
    handleLearnSkill,
    handleUnlockOrUpgradeGrove,
    handleCollectGrove,
    handleCompleteOrder,
    handleMerchantClick,
    handleScareCrow,
    handleMerchantDeal,
    handleSundayFairSell,
    handleSundayFairSellAll,
    handleSundayFairBuyOffer,
    handleCreateNewWorld,
    handleLoadSaveSlot,
    handleDeleteSaveSlot,
    handleUpdateCustomization,
  };
}
