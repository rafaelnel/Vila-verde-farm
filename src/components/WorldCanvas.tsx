import React, { useEffect, useRef, useState } from 'react';
import {
  ANIMAL_PENS,
  AnimalType,
  CROPS,
  CharacterActionType,
  ConstructionAnimEvent,
  CropId,
  GROVE_DEFS,
  GameState,
  GroveType,
  LOT_PRICES,
  MachineType,
  PRODUCTS,
  PlotActionEffect,
  SCARECROW_PRICE,
  StaffId,
  getPlayerFatigueSpeedMultiplier,
  getReservedOrderQuantities,
  getSiloOccupancy,
  getStorageLevelDef,
  pickAutoRecipeForMachine,
  pickSeedForFarmerRule,
} from '../types';
import { getCalendarInfo } from '../initialState';
import {
  EXIT_ROAD_TY_END,
  EXIT_ROAD_TY_START,
  GeneratedWorld,
  MERCHANT_H,
  MERCHANT_SPAWN_TX,
  MERCHANT_SPAWN_TY,
  MERCHANT_W,
  PIXEL_SCALE,
  TILE_PX,
  WORLD_COLS,
  WORLD_ROWS,
  WorldBuilding,
} from '../game/worldMap';
import {
  drawAnimalPen,
  drawArtisanBuilding,
  drawAutoFeederHopper,
  drawButterfly,
  drawConstructionScaffolding,
  drawFarmGate,
  drawFarmPlot,
  drawFarmhouse,
  drawFieldCrow,
  drawFishingPier,
  drawGroundTile,
  drawGroveBuilding,
  drawMailbox,
  drawMarketStall,
  drawMineEntrance,
  drawPixelFarmer,
  drawPixelTractor,
  drawPlotActionEffect,
  drawScaredCrowFlight,
  drawShippingBin,
  drawSprinklerOnPlot,
  drawStoneWell,
  drawSundayPickupTruck,
  drawTractorGarage,
  drawTravelingMerchantCart,
  drawWorkbenchBuilding,
  drawWorldProp,
} from '../game/pixelSprites';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';
import { sound } from '../audio';

interface WorldCanvasProps {
  world: GeneratedWorld;
  state: GameState;
  totalInventoryCount: number;
  tractorAnimPlot: number | null;
  plotEffects: PlotActionEffect[];
  constructionAnims: ConstructionAnimEvent[];
  playerAction: { type: CharacterActionType; label?: string } | null;
  onHoverCaptionChange?: (caption: string | null) => void;
  isSleeping?: boolean;
  sleepSequenceId?: number;
  onSleepMidnightRollover?: () => void;
  onSleepAnimationComplete?: () => void;
  onPlotAction: (plotId: number, clientX: number, clientY: number) => void;
  onUnlockLot: (lotIndex: number) => void;
  onBuildingClick: (building: WorldBuilding, clientX: number, clientY: number) => void;
  onMerchantClick: (clientX: number, clientY: number) => void;
  onScareCrow: (crowId: string, clientX: number, clientY: number) => void;
  onBuyScarecrow: () => void;
  onStaffExecuteTask: (
    staffId: StaffId,
    targetId: number | AnimalType | MachineType | GroveType | 'sell'
  ) => void;
}

interface HoverInfo {
  title: string;
  subtitle: string;
  tx: number;
  ty: number;
  w: number;
  h: number;
}

interface StaffAgent {
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  targetX: number;
  targetY: number;
  dir: 'down' | 'up' | 'left' | 'right';
  isMoving: boolean;
  actionType: CharacterActionType;
  actionLabel?: string;
  taskTarget: number | AnimalType | MachineType | GroveType | 'sell' | null;
  actionTimer: number;
  cooldownTimer: number;
  shirt: string;
  hat: string;
  label: string;
}

function isPointBlocked(
  x: number,
  y: number,
  w: GeneratedWorld,
  st: GameState
): boolean {
  if (x < 0.8 || x > WORLD_COLS - 0.8 || y < 1.2 || y > WORLD_ROWS - 0.8) {
    return true;
  }

  const ty = Math.floor(y);
  const txLeft = Math.floor(x - 0.16);
  const txRight = Math.floor(x + 0.16);
  if (
    w.tiles[ty]?.[txLeft] === 'water' ||
    w.tiles[ty]?.[txRight] === 'water'
  ) {
    return true;
  }

  // Colisão sólida com todas as construções da fazenda (a Porteira mantém a estrada aberta no meio!)
  for (let i = 0; i < w.buildings.length; i++) {
    const b = w.buildings[i];
    if (b.id === 'farm_gate') {
      const inGateX = x > b.tx + 0.1 && x < b.tx + b.w - 0.1;
      const inNorthPost = y > b.ty + 0.1 && y < b.ty + 0.95;
      const inSouthPost = y > b.ty + 3.05 && y < b.ty + 3.95;
      if (inGateX && (inNorthPost || inSouthPost)) {
        return true;
      }
      continue;
    }
    if (
      x > b.tx - 0.12 &&
      x < b.tx + b.w + 0.12 &&
      y > b.ty + 0.12 &&
      y < b.ty + b.h + 0.05
    ) {
      return true;
    }
  }

  // Colisão com a carroça do Mercador Viajante quando presente
  if (st.dynamicEvents?.merchant?.active) {
    if (
      x > MERCHANT_SPAWN_TX - 0.12 &&
      x < MERCHANT_SPAWN_TX + MERCHANT_W + 0.12 &&
      y > MERCHANT_SPAWN_TY + 0.12 &&
      y < MERCHANT_SPAWN_TY + MERCHANT_H + 0.05
    ) {
      return true;
    }
  }

  return false;
}

function isLineClear(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  w: GeneratedWorld,
  st: GameState
): boolean {
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(1, Math.ceil(dist / 0.2));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (isPointBlocked(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w, st)) {
      return false;
    }
  }
  return true;
}

function findWalkPath(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  w: GeneratedWorld,
  st: GameState
): { x: number; y: number }[] {
  if (isLineClear(fromX, fromY, toX, toY, w, st)) {
    return [{ x: toX, y: toY }];
  }

  const startTx = Math.max(0, Math.min(WORLD_COLS - 1, Math.floor(fromX)));
  const startTy = Math.max(0, Math.min(WORLD_ROWS - 1, Math.floor(fromY)));
  const goalTx = Math.max(0, Math.min(WORLD_COLS - 1, Math.floor(toX)));
  const goalTy = Math.max(0, Math.min(WORLD_ROWS - 1, Math.floor(toY)));

  const total = WORLD_COLS * WORLD_ROWS;
  const visited = new Uint8Array(total);
  const parent = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);

  const startIdx = startTy * WORLD_COLS + startTx;
  const goalIdx = goalTy * WORLD_COLS + goalTx;
  let head = 0;
  let tail = 0;
  queue[tail++] = startIdx;
  visited[startIdx] = 1;

  const isTileOpen = (tx: number, ty: number) => {
    if (tx < 1 || tx >= WORLD_COLS - 1 || ty < 1 || ty >= WORLD_ROWS - 1) return false;
    if (w.tiles[ty]?.[tx] === 'water') return false;
    return !isPointBlocked(tx + 0.5, ty + 0.5, w, st);
  };

  let found = false;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (head < tail) {
    const cur = queue[head++];
    if (cur === goalIdx) {
      found = true;
      break;
    }
    const cx = cur % WORLD_COLS;
    const cy = Math.floor(cur / WORLD_COLS);
    for (let d = 0; d < dirs.length; d++) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx < 0 || nx >= WORLD_COLS || ny < 0 || ny >= WORLD_ROWS) continue;
      const nIdx = ny * WORLD_COLS + nx;
      if (visited[nIdx]) continue;
      if (nIdx !== goalIdx && !isTileOpen(nx, ny)) continue;
      visited[nIdx] = 1;
      parent[nIdx] = cur;
      queue[tail++] = nIdx;
    }
  }

  if (!found) {
    return [{ x: toX, y: toY }];
  }

  const rawPoints: { x: number; y: number }[] = [];
  let cur = goalIdx;
  while (cur !== -1 && cur !== startIdx) {
    const cx = cur % WORLD_COLS;
    const cy = Math.floor(cur / WORLD_COLS);
    rawPoints.push({ x: cx + 0.5, y: cy + 0.5 });
    cur = parent[cur];
  }
  rawPoints.reverse();
  if (rawPoints.length > 0) {
    rawPoints[rawPoints.length - 1] = { x: toX, y: toY };
  } else {
    rawPoints.push({ x: toX, y: toY });
  }

  // Suavizar pontos em linha reta livre de obstáculos
  const smoothed: { x: number; y: number }[] = [];
  let anchorX = fromX;
  let anchorY = fromY;
  let idx = 0;
  while (idx < rawPoints.length) {
    let furthest = idx;
    for (let j = rawPoints.length - 1; j > idx; j--) {
      if (isLineClear(anchorX, anchorY, rawPoints[j].x, rawPoints[j].y, w, st)) {
        furthest = j;
        break;
      }
    }
    smoothed.push(rawPoints[furthest]);
    anchorX = rawPoints[furthest].x;
    anchorY = rawPoints[furthest].y;
    idx = furthest + 1;
  }

  return smoothed;
}

export const WorldCanvas: React.FC<WorldCanvasProps> = ({
  world,
  state,
  totalInventoryCount,
  tractorAnimPlot,
  plotEffects,
  constructionAnims,
  playerAction,
  onHoverCaptionChange,
  isSleeping = false,
  sleepSequenceId = 0,
  onSleepMidnightRollover,
  onSleepAnimationComplete,
  onPlotAction,
  onUnlockLot,
  onBuildingClick,
  onMerchantClick,
  onScareCrow,
  onBuyScarecrow,
  onStaffExecuteTask,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(state);
  const worldRef = useRef<GeneratedWorld>(world);
  const totalInvRef = useRef<number>(totalInventoryCount);
  const tractorAnimRef = useRef<number | null>(tractorAnimPlot);
  const plotEffectsRef = useRef<PlotActionEffect[]>(plotEffects);
  const constructionAnimsRef = useRef<ConstructionAnimEvent[]>(constructionAnims);
  const playerActionRef = useRef<{ type: CharacterActionType; label?: string } | null>(playerAction);
  const onStaffExecuteRef = useRef(onStaffExecuteTask);
  const isSleepingRef = useRef<boolean>(isSleeping);
  const onSleepMidnightRolloverRef = useRef(onSleepMidnightRollover);
  const onSleepAnimationCompleteRef = useRef(onSleepAnimationComplete);
  const sleepCutsceneRef = useRef<{
    active: boolean;
    phase: 'walk_to_door' | 'open_door_enter' | 'night_pass' | 'open_door_exit';
    phaseTime: number;
    doorOpen: number;
    windowsLit: boolean;
    farmerAlpha: number;
    farmerHidden: boolean;
    rolledOver: boolean;
    startHour: number;
    displayHour: number;
    enterDoorPlayed: boolean;
    exitDoorPlayed: boolean;
    morningPlayed: boolean;
    walkSpeed: number;
  }>({
    active: false,
    phase: 'walk_to_door',
    phaseTime: 0,
    doorOpen: 0,
    windowsLit: false,
    farmerAlpha: 1,
    farmerHidden: false,
    rolledOver: false,
    startHour: 18,
    displayHour: 18,
    enterDoorPlayed: false,
    exitDoorPlayed: false,
    morningPlayed: false,
    walkSpeed: 7.5,
  });
  const scaredCrowsRef = useRef<
    { id: string; tx: number; ty: number; startedAt: number; duration: number }[]
  >([]);
  const prevCrowsRef = useRef(state.dynamicEvents?.crows || []);

  // Se o jogador comprou o Espantalho Guardião enquanto havia corvos ativos, faz todos voarem batendo asas!
  useEffect(() => {
    const hasScarecrow = Boolean(state.hasScarecrow || state.dynamicEvents?.hasScarecrow);
    if (hasScarecrow && prevCrowsRef.current.length > 0) {
      const nowSec = performance.now() / 1000;
      prevCrowsRef.current.forEach((c) => {
        scaredCrowsRef.current.push({
          id: `${c.id}_expelled_${Date.now()}`,
          tx: c.tx,
          ty: c.ty,
          startedAt: nowSec,
          duration: 1.15,
        });
      });
    }
    prevCrowsRef.current = state.dynamicEvents?.crows || [];
  }, [state.hasScarecrow, state.dynamicEvents?.hasScarecrow, state.dynamicEvents?.crows]);

  stateRef.current = state;
  worldRef.current = world;
  totalInvRef.current = totalInventoryCount;
  tractorAnimRef.current = tractorAnimPlot;
  plotEffectsRef.current = plotEffects;
  constructionAnimsRef.current = constructionAnims;
  playerActionRef.current = playerAction;
  onStaffExecuteRef.current = onStaffExecuteTask;
  isSleepingRef.current = isSleeping;
  onSleepMidnightRolloverRef.current = onSleepMidnightRollover;
  onSleepAnimationCompleteRef.current = onSleepAnimationComplete;

  const [zoom, setZoom] = useState<number>(0.75);
  const zoomRef = useRef<number>(0.75);
  zoomRef.current = zoom;

  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);
  const onHoverCaptionChangeRef = useRef(onHoverCaptionChange);
  onHoverCaptionChangeRef.current = onHoverCaptionChange;

  useEffect(() => {
    const text = hoverInfo
      ? hoverInfo.subtitle
        ? `${hoverInfo.title} · ${hoverInfo.subtitle}`
        : hoverInfo.title
      : null;
    onHoverCaptionChangeRef.current?.(text);
  }, [hoverInfo]);

  const clampZoom = (val: number) => Math.max(0.18, Math.min(2.2, Number(val.toFixed(2))));

  const handleFitWholeWorld = () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      setZoom(0.38);
      return;
    }
    const fitW = canvas.clientWidth / (WORLD_COLS * TILE_PX * PIXEL_SCALE);
    const fitH = canvas.clientHeight / (WORLD_ROWS * TILE_PX * PIXEL_SCALE);
    setZoom(clampZoom(Math.min(fitW, fitH) * 0.96));
  };

  // Posição e movimento do personagem fazendeiro (em coordenadas de tile float)
  const playerRef = useRef({
    x: world.spawnX,
    y: world.spawnY,
    targetX: null as number | null,
    targetY: null as number | null,
    waypoints: [] as { x: number; y: number }[],
    dir: 'down' as 'down' | 'up' | 'left' | 'right',
    isMoving: false,
  });

  // Agentes físicos dos funcionários contratados que caminham até o local exato da tarefa
  const staffAgentsRef = useRef<Record<StaffId, StaffAgent>>({
    farmer: {
      x: 19.5,
      y: 12.2,
      homeX: 19.5,
      homeY: 12.2,
      targetX: 19.5,
      targetY: 12.2,
      dir: 'down',
      isMoving: false,
      actionType: 'idle',
      taskTarget: null,
      actionTimer: 0,
      cooldownTimer: 0.3,
      shirt: '#22c55e',
      hat: '#eab308',
      label: 'Tonho',
    },
    harvester: {
      x: 13.5,
      y: 15.5,
      homeX: 13.5,
      homeY: 15.5,
      targetX: 13.5,
      targetY: 15.5,
      dir: 'left',
      isMoving: false,
      actionType: 'idle',
      taskTarget: null,
      actionTimer: 0,
      cooldownTimer: 0.4,
      shirt: '#f97316',
      hat: '#fde047',
      label: 'Marina',
    },
    rancher: {
      x: 38.5,
      y: 15.5,
      homeX: 38.5,
      homeY: 15.5,
      targetX: 38.5,
      targetY: 15.5,
      dir: 'down',
      isMoving: false,
      actionType: 'idle',
      taskTarget: null,
      actionTimer: 0,
      cooldownTimer: 0.5,
      shirt: '#8b5cf6',
      hat: '#d97706',
      label: 'Chico',
    },
    merchant: {
      x: 27.0,
      y: 7.2,
      homeX: 27.0,
      homeY: 7.2,
      targetX: 27.0,
      targetY: 7.2,
      dir: 'down',
      isMoving: false,
      actionType: 'idle',
      taskTarget: null,
      actionTimer: 0,
      cooldownTimer: 0.6,
      shirt: '#ec4899',
      hat: '#fef08a',
      label: 'D. Benta',
    },
  });

  // Resetar posição ao trocar de mundo e sincronizar bases dos funcionários com os prédios do mapa
  useEffect(() => {
    playerRef.current.x = world.spawnX;
    playerRef.current.y = world.spawnY;
    playerRef.current.targetX = null;
    playerRef.current.targetY = null;
    playerRef.current.waypoints = [];
    sleepCutsceneRef.current.active = false;
    sleepCutsceneRef.current.doorOpen = 0;
    sleepCutsceneRef.current.windowsLit = false;
    sleepCutsceneRef.current.farmerAlpha = 1;
    sleepCutsceneRef.current.farmerHidden = false;

    const bin = world.buildings.find((b) => b.id === 'shipping_bin');
    const windmill = world.buildings.find((b) => b.id === 'windmill');
    const chickenPen = world.buildings.find((b) => b.id === 'pen_chicken');
    const firstLot = world.lotBounds[0];

    const homes: Record<StaffId, { x: number; y: number }> = {
      farmer: firstLot ? { x: firstLot.tx + 3.5, y: firstLot.ty + 1.5 } : { x: 19.5, y: 12.2 },
      harvester: windmill
        ? { x: windmill.tx + windmill.w + 0.6, y: windmill.ty + windmill.h + 0.5 }
        : { x: 13.5, y: 15.5 },
      rancher: chickenPen
        ? { x: chickenPen.tx + chickenPen.w + 0.6, y: chickenPen.ty + chickenPen.h + 0.5 }
        : { x: 38.5, y: 15.5 },
      merchant: bin ? { x: bin.tx + bin.w * 0.5, y: bin.ty + bin.h + 1.2 } : { x: 27.0, y: 7.2 },
    };
    (['farmer', 'harvester', 'rancher', 'merchant'] as StaffId[]).forEach((sId) => {
      const ag = staffAgentsRef.current[sId];
      ag.homeX = homes[sId].x;
      ag.homeY = homes[sId].y;
      ag.x = homes[sId].x;
      ag.y = homes[sId].y;
      ag.targetX = homes[sId].x;
      ag.targetY = homes[sId].y;
    });
  }, [world]);

  // Disparar a sequência cinematográfica de dormir (andar até a porta -> abrir e entrar -> anoitecer/amanhecer -> sair de manhã)
  useEffect(() => {
    if (!sleepSequenceId) return;
    const fh = worldRef.current.buildings.find((b) => b.id === 'farmhouse') || { tx: 16, ty: 2 };
    const doorX = fh.tx + 117 / TILE_PX;
    const porchY = fh.ty + 3.85;
    const dist = Math.hypot(doorX - playerRef.current.x, porchY - playerRef.current.y);
    const startH = stateRef.current.hour;

    keysRef.current.clear();
    isPointerDownRef.current = false;
    lastDragPlotRef.current = null;
    hoverTileRef.current = null;
    setHoverInfo(null);
    playerRef.current.targetX = null;
    playerRef.current.targetY = null;
    playerRef.current.waypoints = [];

    sleepCutsceneRef.current = {
      active: true,
      phase: 'walk_to_door',
      phaseTime: 0,
      doorOpen: 0,
      windowsLit: false,
      farmerAlpha: 1,
      farmerHidden: false,
      rolledOver: false,
      startHour: startH,
      displayHour: startH,
      enterDoorPlayed: false,
      exitDoorPlayed: false,
      morningPlayed: false,
      walkSpeed: Math.max(7.2, Math.min(22, dist / 1.05)),
    };
  }, [sleepSequenceId]);

  const cameraRef = useRef({ x: 0, y: 0 });
  const keysRef = useRef<Set<string>>(new Set());
  const hoverTileRef = useRef<{ tx: number; ty: number } | null>(null);
  const clickedTileRef = useRef<{ tx: number; ty: number } | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');
  const isPointerDownRef = useRef<boolean>(false);
  const lastDragPlotRef = useRef<number | null>(null);

  // Capturar teclado WASD / Setas para andar livremente pelo mundo e +/- para Zoom
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => clampZoom(z + 0.12));
        return;
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setZoom((z) => clampZoom(z - 0.12));
        return;
      }

      if (sleepCutsceneRef.current.active || isSleepingRef.current) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysRef.current.add(k);
        playerRef.current.targetX = null;
        playerRef.current.targetY = null;
        playerRef.current.waypoints = [];
      }
      if (k === ' ' || k === 'e') {
        const p = playerRef.current;
        const offsetX = p.dir === 'left' ? -0.9 : p.dir === 'right' ? 0.9 : 0;
        const offsetY = p.dir === 'up' ? -0.9 : p.dir === 'down' ? 0.9 : 0;
        const tx = Math.floor(p.x + offsetX);
        const ty = Math.floor(p.y + offsetY);
        const plotCoord = worldRef.current.plotByCoord.get(`${tx},${ty}`);
        if (plotCoord) {
          onPlotAction(plotCoord.plotId, window.innerWidth / 2, window.innerHeight / 2);
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onPlotAction]);

  // Suporte robusto de Zoom por Scroll do Mouse / Trackpad e Pinça (Touch) no Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const step = Math.abs(e.deltaY) < 20 ? 0.05 : 0.1;
      const delta = e.deltaY > 0 ? -step : step;
      setZoom((z) => clampZoom(z + delta));
    };

    let lastPinchDist: number | null = null;
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        e.preventDefault();
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        if (lastPinchDist !== null) {
          const diff = (dist - lastPinchDist) * 0.004;
          if (Math.abs(diff) > 0.005) {
            setZoom((z) => clampZoom(z + diff));
          }
        }
        lastPinchDist = dist;
      }
    };
    const onTouchEnd = () => {
      lastPinchDist = null;
    };

    canvas.addEventListener('wheel', onNativeWheel, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);
    canvas.addEventListener('touchcancel', onTouchEnd);
    return () => {
      canvas.removeEventListener('wheel', onNativeWheel);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('touchcancel', onTouchEnd);
    };
  }, []);

  // Converter coordenadas de mouse para tile do mundo
  const screenToTile = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scale = PIXEL_SCALE * zoomRef.current;
    const screenX = clientX - rect.left;
    const screenY = clientY - rect.top;
    const worldPxX = screenX / scale + cameraRef.current.x;
    const worldPxY = screenY / scale + cameraRef.current.y;
    const tx = Math.floor(worldPxX / TILE_PX);
    const ty = Math.floor(worldPxY / TILE_PX);
    if (tx < 0 || ty < 0 || tx >= WORLD_COLS || ty >= WORLD_ROWS) return null;
    return { tx, ty, worldTileX: worldPxX / TILE_PX, worldTileY: worldPxY / TILE_PX };
  };

  const findBuildingAt = (tx: number, ty: number): WorldBuilding | undefined => {
    return worldRef.current.buildings.find(
      (b) => tx >= b.tx && tx < b.tx + b.w && ty >= b.ty && ty < b.ty + b.h
    );
  };

  const computeHoverInfo = (tx: number, ty: number): HoverInfo | null => {
    const st = stateRef.current;
    const w = worldRef.current;

    // Prioridade 1 no Hover: Corvo ativo pousado em canteiro
    const activeCrow = st.dynamicEvents?.crows?.find((c) => c.tx === tx && c.ty === ty);
    if (activeCrow) {
      return {
        title: `Corvo Bicando a Lavoura! (${Math.ceil(activeCrow.remainingSec)}s restantes)`,
        subtitle:
          'CLIQUE AGORA para espantar o corvo antes que estrague a safra (+$15 Moedas e chance de Semente Bônus!)',
        tx: activeCrow.tx,
        ty: activeCrow.ty,
        w: 1,
        h: 1,
      };
    }

    // Prioridade 2 no Hover: Carroça do Mercador Viajante na estrada superior
    const merch = st.dynamicEvents?.merchant;
    if (merch && merch.active) {
      const mTx = MERCHANT_SPAWN_TX;
      const mTy = MERCHANT_SPAWN_TY;
      const mW = MERCHANT_W;
      const mH = MERCHANT_H;
      if (tx >= mTx && tx < mTx + mW && ty >= mTy && ty < mTy + mH) {
        const availableCount = merch.offers.filter((o) => !o.purchased).length;
        return {
          title: `Caravana do Mercador Viajante (${Math.ceil(merch.remainingSec)}s restantes)`,
          subtitle: `Clique para negociar (${availableCount}/3 ofertas disponíveis: Semente Rara, Adubo Alquímico +50% Solo e Compra 2x!)`,
          tx: mTx,
          ty: mTy,
          w: mW,
          h: mH,
        };
      }
    }

    // Prioridade 2.5 no Hover: Poste ou Espantalho Guardião ao lado da horta inicial
    const scarecrowProp = w.props.find((pr) => pr.type === 'scarecrow' && pr.tx === tx && pr.ty === ty);
    if (scarecrowProp) {
      const hasScarecrow = Boolean(st.hasScarecrow || st.dynamicEvents?.hasScarecrow);
      return {
        title: hasScarecrow
          ? 'Espantalho Guardião Ativo (100% Protegido)'
          : `Poste do Espantalho Guardião ($${SCARECROW_PRICE})`,
        subtitle: hasScarecrow
          ? 'Os corvos do início do jogo foram expulsos permanentemente de toda a sua fazenda!'
          : `Clique aqui ou vá na Loja (Ferramentas) para comprar o Espantalho ($${SCARECROW_PRICE}) e expulsar todos os corvos!`,
        tx: scarecrowProp.tx,
        ty: scarecrowProp.ty,
        w: 1,
        h: 1,
      };
    }

    const plotCoord = w.plotByCoord.get(`${tx},${ty}`);
    if (plotCoord) {
      const plot = st.plots[plotCoord.plotId];
      if (!plot.unlocked) {
        const lotPrices = [0, 320, 750, 1500];
        const lotBound = w.lotBounds[plotCoord.lotIndex];
        return {
          title: `Lote Agrícola #${plotCoord.lotIndex + 1} (+9 Canteiros)`,
          subtitle:
            plotCoord.lotIndex === st.unlockedLots
              ? `Clique para expandir por $${lotPrices[plotCoord.lotIndex]}`
              : `Desbloqueie o Lote #${plotCoord.lotIndex} primeiro`,
          tx: lotBound.tx,
          ty: lotBound.ty,
          w: 3,
          h: 3,
        };
      }
      const fert = plot.fertility ?? 100;
      const cal = getCalendarInfo(st.day);
      if (plot.cropId) {
        const crop = CROPS[plot.cropId];
        const pct = Math.floor(plot.growthProgress);
        const inSeason = crop.favoredSeasons.includes(cal.seasonName);
        const targetDays =
          plot.isRegrowing && crop.regrowDays ? crop.regrowDays : crop.growthDays;
        const daysShown = Number((plot.daysGrown ?? (pct / 100) * targetDays).toFixed(1));
        return {
          title: `${crop.name} · Dia ${daysShown}/${targetDays} · Solo ${fert}%${
            inSeason ? ' · ★ Estação Favorita' : ''
          }`,
          subtitle:
            pct >= 100
              ? `Pronto para colher!${
                  crop.regrowDays ? ` (Contínua: rebrota a cada ${crop.regrowDays} dias!)` : ''
                }`
              : `${
                  plot.isWatered
                    ? 'Regado hoje (cresce na virada da noite!)'
                    : 'Solo Seco — Regue hoje ou use Aspersor para crescer à noite!'
                }${plot.alchemicalBoost ? ' · Adubo Alquímico (+25%)' : plot.fertilized ? ' · Adubado' : ''}`,
          tx,
          ty,
          w: 1,
          h: 1,
        };
      }
      const selectedCrop = CROPS[st.selectedSeed];
      const isRotation = plot.lastCropId && plot.lastCropId !== st.selectedSeed;
      const isSameCrop = plot.lastCropId && plot.lastCropId === st.selectedSeed;
      return {
        title: `Canteiro Fértil (Solo ${fert}%)`,
        subtitle: `Plantar ${selectedCrop.name} (${selectedCrop.growthDays} dias${
          selectedCrop.regrowDays ? `, contínua ${selectedCrop.regrowDays}d` : ''
        })${
          isRotation
            ? ' · ♻ Rotação de Safra (+12% Fertilidade!)'
            : isSameCrop
            ? ' · Repetir mesma cultura (-10% Fertilidade)'
            : ''
        }`,
        tx,
        ty,
        w: 1,
        h: 1,
      };
    }

    const bld = findBuildingAt(tx, ty);
    if (bld) {
      let subtitle = 'Clique para interagir';
      if (bld.id === 'mailbox')
        subtitle = 'Quadro de Encomendas Semanais, Contratos VIP & Meta de Domingo';
      if (bld.id === 'shipping_bin') {
        const stDef = getStorageLevelDef(st.barnLevel);
        const siloOcc = getSiloOccupancy(st);
        subtitle = `Celeiro Nv.${st.barnLevel}/5 (${totalInvRef.current}/${stDef.barnCapacity} produtos) · Silo (${siloOcc.total}/${stDef.siloCapacity} insumos) · Ver estoque interno`;
      }
      if (bld.id === 'market_stall') subtitle = 'Comprar Sementes, Insumos, Ferramentas e Lotes/Silo';
      if (bld.id === 'tractor_garage')
        subtitle =
          st.tractorLevel > 0
            ? `Trator Nv.${st.tractorLevel}/3 pronto! Clique para abrir a Garagem`
            : 'Clique para comprar o Trator Agrícola ($650)';
      if (bld.id === 'well') subtitle = 'Poço de Água — Clique para regar a lavoura próxima';
      if (bld.id === 'farmhouse')
        subtitle = `${st.world.farmName} · Clique para Ir Dormir ou Mexer na Casa`;
      if (bld.id === 'mine_entrance') {
        const pickLvl = st.miningProgress?.pickaxeLevel || 1;
        subtitle = `Expedição de 2h para extrair Pedra, Cobre, Ferro e Ouro (Picareta Nv.${pickLvl}/4)`;
      }
      if (bld.id === 'workbench') {
        subtitle =
          'Oficina Mecânica: Fabrique Aspersores (Cobre/Ouro), Auto-Alimentadores e Cabanas de Equipe';
      }
      if (bld.id === 'fishing_pier') {
        const calNow = getCalendarInfo(st.day);
        subtitle = `Pescar no Rio (${calNow.seasonName}) — Mini-game de barra! Venda, entregue pedidos ou presenteie moradores (+❤)`;
      }
      if (bld.id === 'sunday_truck') {
        const calNow = getCalendarInfo(st.day);
        subtitle =
          calNow.dayOfWeekIndex === 6
            ? '★ HOJE É DOMINGO! Clique para levar sua safra à Feira de Domingo (+40% a +65% de lucro!)'
            : calNow.daysUntilSunday === 1
            ? 'Amanhã é Domingo! Clique para ver os destaques e ofertas da próxima Feira'
            : `Feira de Domingo em ${calNow.daysUntilSunday} dias · Clique para ver os destaques da Feira`;
      }
      if (bld.id === 'farm_gate') {
        subtitle = 'Estrada de terra que sai da fazenda rumo à cidade e à Feira de Domingo';
      }
      if (bld.machineType) {
        const mac = st.machines[bld.machineType];
        subtitle = !mac.unlocked
          ? `Clique para construir ${mac.name} por $${mac.buildPrice} (Nível ${mac.unlockLevel})`
          : mac.readyOutputId
          ? `Pronto: ${mac.readyCount}x ${PRODUCTS[mac.readyOutputId].name}! Clique para recolher`
          : mac.activeRecipeId
          ? `Em produção (${Math.floor(mac.progress)}%) · Clique para ver`
          : `Clique para gerenciar ${mac.name}`;
      }
      if (bld.groveType) {
        const grove = st.groves?.[bld.groveType];
        const gDef = GROVE_DEFS[bld.groveType];
        subtitle = !grove?.unlocked
          ? `Clique para construir ${gDef.name} ($${gDef.buildPrice} · Nível ${gDef.unlockLevel})`
          : grove.readyProducts > 0
          ? `Pronto: ${grove.readyProducts}x ${PRODUCTS[gDef.productId].name} (Nv.${grove.level}/3) · Clique para abrir`
          : `Nv.${grove.level}/3 · Produzindo ${PRODUCTS[gDef.productId].name} (${Math.floor(grove.progress)}%) · Clique para abrir`;
      }
      if (bld.animalType) {
        const pen = st.animalPens[bld.animalType];
        const def = ANIMAL_PENS[bld.animalType];
        subtitle = !pen.unlocked
          ? `Clique para construir ${def.buildingName} ($${def.buildPrice})`
          : pen.readyProducts > 0
          ? `Pronto: ${pen.readyProducts}x ${def.productName}! Clique para abrir`
          : `${pen.count}/${def.maxCapacity} animais · Produção (${Math.floor(pen.progress)}%) · Clique para abrir`;
      }

      return {
        title: bld.label,
        subtitle,
        tx: bld.tx,
        ty: bld.ty,
        w: bld.w,
        h: bld.h,
      };
    }

    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (sleepCutsceneRef.current.active || isSleepingRef.current) return;
    const hit = screenToTile(e.clientX, e.clientY);
    if (!hit) return;

    lastPointerTypeRef.current = e.pointerType || 'mouse';
    isPointerDownRef.current = true;
    const { tx, ty, worldTileX, worldTileY } = hit;
    clickedTileRef.current = { tx, ty };
    hoverTileRef.current = { tx, ty };

    const setWalkTarget = (destX: number, destY: number) => {
      const p = playerRef.current;
      const path = findWalkPath(p.x, p.y, destX, destY, worldRef.current, stateRef.current);
      if (path.length > 0) {
        p.targetX = path[0].x;
        p.targetY = path[0].y;
        p.waypoints = path.slice(1);
      } else {
        p.targetX = destX;
        p.targetY = destY;
        p.waypoints = [];
      }
    };

    // PRIORIDADE 0.1: Verificar PRIMEIRO se o clique atingiu a hitbox generosa de um Corvo ativo!
    const activeCrows = stateRef.current.dynamicEvents?.crows || [];
    const hitCrow = activeCrows.find(
      (c) =>
        (c.tx === tx && c.ty === ty) ||
        Math.hypot(worldTileX - (c.tx + 0.5), worldTileY - (c.ty + 0.5)) <= 0.95
    );
    if (hitCrow) {
      isPointerDownRef.current = false;
      scaredCrowsRef.current.push({
        id: `${hitCrow.id}_${Date.now()}`,
        tx: hitCrow.tx,
        ty: hitCrow.ty,
        startedAt: performance.now() / 1000,
        duration: 1.05,
      });
      setWalkTarget(hitCrow.tx + 0.5, hitCrow.ty + 0.85);
      onScareCrow(hitCrow.id, e.clientX, e.clientY);
      return;
    }

    // PRIORIDADE 0.2: Verificar SEGUNDO se o clique atingiu a Carroça do Mercador Viajante!
    const merch = stateRef.current.dynamicEvents?.merchant;
    if (
      merch &&
      merch.active &&
      worldTileX >= MERCHANT_SPAWN_TX - 0.35 &&
      worldTileX <= MERCHANT_SPAWN_TX + MERCHANT_W + 0.35 &&
      worldTileY >= MERCHANT_SPAWN_TY - 0.35 &&
      worldTileY <= MERCHANT_SPAWN_TY + MERCHANT_H + 0.35
    ) {
      isPointerDownRef.current = false;
      setWalkTarget(
        MERCHANT_SPAWN_TX + MERCHANT_W / 2,
        Math.min(WORLD_ROWS - 2, MERCHANT_SPAWN_TY + MERCHANT_H + 0.4)
      );
      onMerchantClick(e.clientX, e.clientY);
      return;
    }

    // PRIORIDADE 0.3: Clicar no poste do Espantalho Guardião (tx: 12, ty: 10) para comprá-lo e expulsar os corvos!
    const scarecrowProp = worldRef.current.props.find(
      (pr) => pr.type === 'scarecrow' && pr.tx === tx && pr.ty === ty
    );
    if (scarecrowProp) {
      isPointerDownRef.current = false;
      setWalkTarget(scarecrowProp.tx + 0.5, scarecrowProp.ty + 0.85);
      onBuyScarecrow();
      return;
    }

    // 1. Checar se clicou em um canteiro da horta
    const plotCoord = worldRef.current.plotByCoord.get(`${tx},${ty}`);
    if (plotCoord) {
      const plot = stateRef.current.plots[plotCoord.plotId];
      if (!plot.unlocked) {
        onUnlockLot(plotCoord.lotIndex);
        return;
      }
      lastDragPlotRef.current = plotCoord.plotId;
      setWalkTarget(tx + 0.5, ty + 0.8);
      onPlotAction(plotCoord.plotId, e.clientX, e.clientY);
      return;
    }

    // 2. Checar se clicou em algum prédio/estrutura interativa
    const bld = findBuildingAt(tx, ty);
    if (bld) {
      if (bld.id === 'farm_gate') {
        if (!isPointBlocked(worldTileX, worldTileY, worldRef.current, stateRef.current)) {
          setWalkTarget(worldTileX, worldTileY);
        }
        return;
      }
      const destX = bld.tx + bld.w / 2;
      const destY =
        bld.id === 'fishing_pier'
          ? bld.ty - 0.35
          : Math.min(WORLD_ROWS - 2, bld.ty + bld.h + 0.4);
      setWalkTarget(destX, destY);
      onBuildingClick(bld, e.clientX, e.clientY);
      return;
    }

    // 3. Caso contrário, anda com o personagem fazendeiro até o ponto clicado no mapa!
    if (!isPointBlocked(worldTileX, worldTileY, worldRef.current, stateRef.current)) {
      setWalkTarget(worldTileX, worldTileY);
    } else {
      clickedTileRef.current = null;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (sleepCutsceneRef.current.active || isSleepingRef.current) {
      hoverTileRef.current = null;
      clickedTileRef.current = null;
      return;
    }
    lastPointerTypeRef.current = e.pointerType || 'mouse';
    if (e.pointerType !== 'mouse' && !isPointerDownRef.current) {
      return;
    }
    const hit = screenToTile(e.clientX, e.clientY);
    if (!hit) {
      hoverTileRef.current = null;
      setHoverInfo(null);
      return;
    }

    hoverTileRef.current = { tx: hit.tx, ty: hit.ty };
    setHoverInfo(computeHoverInfo(hit.tx, hit.ty));

    // Arrastar sobre vários canteiros continuamente (Drag-to-Plant/Water/Harvest)
    if (isPointerDownRef.current) {
      const plotCoord = worldRef.current.plotByCoord.get(`${hit.tx},${hit.ty}`);
      if (plotCoord && lastDragPlotRef.current !== plotCoord.plotId) {
        const plot = stateRef.current.plots[plotCoord.plotId];
        if (plot.unlocked) {
          lastDragPlotRef.current = plotCoord.plotId;
          clickedTileRef.current = { tx: hit.tx, ty: hit.ty };
          const path = findWalkPath(
            playerRef.current.x,
            playerRef.current.y,
            hit.tx + 0.5,
            hit.ty + 0.8,
            worldRef.current,
            stateRef.current
          );
          if (path.length > 0) {
            playerRef.current.targetX = path[0].x;
            playerRef.current.targetY = path[0].y;
            playerRef.current.waypoints = path.slice(1);
          } else {
            playerRef.current.targetX = hit.tx + 0.5;
            playerRef.current.targetY = hit.ty + 0.8;
            playerRef.current.waypoints = [];
          }
          onPlotAction(plotCoord.plotId, e.clientX, e.clientY);
        }
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = false;
    lastDragPlotRef.current = null;
    if (e.pointerType !== 'mouse' && playerRef.current.targetX === null) {
      hoverTileRef.current = null;
      clickedTileRef.current = null;
      setHoverInfo(null);
    }
  };

  const handlePointerLeave = () => {
    isPointerDownRef.current = false;
    lastDragPlotRef.current = null;
    hoverTileRef.current = null;
    clickedTileRef.current = null;
    setHoverInfo(null);
  };

  // Loop de renderização 60fps no Canvas 2D
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const butterflies = [
      { bx: 9.5, by: 19.5, color: '#ffffff', speed: 0.7 },
      { bx: 24.5, by: 18.0, color: '#fde047', speed: 0.9 },
      { bx: 39.5, by: 12.2, color: '#f9a8d4', speed: 0.8 },
      { bx: 25.4, by: 27.6, color: '#93c5fd', speed: 0.6 },
      { bx: 46.5, by: 26.2, color: '#fde047', speed: 0.75 },
      { bx: 55.5, by: 10.6, color: '#fca5a5', speed: 0.85 },
    ];

    // Localiza a próxima tarefa real para cada funcionário contratado caminhar até lá
    const findNextStaffTask = (
      sId: StaffId,
      agent: StaffAgent,
      st: GameState,
      w: GeneratedWorld
    ): {
      targetId: number | AnimalType | MachineType | GroveType | 'sell';
      tx: number;
      ty: number;
      actionType: CharacterActionType;
      actionLabel: string;
    } | null => {
      const stDef = getStorageLevelDef(st.barnLevel);
      const siloOcc = getSiloOccupancy(st);

      if (sId === 'farmer') {
        // Tonho Lavrador: Colhe plantas maduras, Planta seguindo a Regra Inteligente, e no Nv.1 NÃO rega (use Aspersores!)
        const cal = getCalendarInfo(st.day);
        const farmerLvl = st.staff.farmer.level || 1;
        const canWaterPlots = farmerLvl >= 2;

        let bestPlot: {
          id: number;
          tx: number;
          ty: number;
          dist: number;
          taskKind: 'harvest' | 'water' | 'plant';
        } | null = null;

        for (const pc of w.plotCoords) {
          const p = st.plots[pc.plotId];
          if (!p || !p.unlocked) continue;
          const isHarvestTask = Boolean(
            p.cropId && p.growthProgress >= 100 && totalInvRef.current < stDef.barnCapacity
          );
          const isWaterTask = Boolean(
            canWaterPlots && p.cropId && !p.isWatered && p.growthProgress < 100
          );
          const isPlantTask = Boolean(
            !p.cropId && pickSeedForFarmerRule(st, p, cal.seasonName) !== null
          );

          if (!isHarvestTask && !isWaterTask && !isPlantTask) continue;

          const taskKind: 'harvest' | 'water' | 'plant' = isHarvestTask
            ? 'harvest'
            : isWaterTask
            ? 'water'
            : 'plant';

          const priorityBonus = isHarvestTask ? 10 : isWaterTask ? 5 : 0;
          const dist = Math.hypot(pc.tx + 0.5 - agent.x, pc.ty + 0.65 - agent.y) - priorityBonus;
          if (!bestPlot || dist < bestPlot.dist) {
            bestPlot = {
              id: pc.plotId,
              tx: pc.tx + 0.5,
              ty: pc.ty + 0.65,
              dist,
              taskKind,
            };
          }
        }

        if (bestPlot) {
          return {
            targetId: bestPlot.id,
            tx: bestPlot.tx,
            ty: bestPlot.ty,
            actionType: bestPlot.taskKind,
            actionLabel:
              bestPlot.taskKind === 'harvest'
                ? 'Colhendo'
                : bestPlot.taskKind === 'water'
                ? 'Regando'
                : 'Plantando',
          };
        }

        // Se a lavoura estiver em dia, Tonho também recolhe Maçãs do Pomar ou Mel do Apiário!
        for (const gType of ['orchard', 'apiary'] as GroveType[]) {
          const grove = st.groves?.[gType];
          if (
            grove?.unlocked &&
            grove.readyProducts > 0 &&
            totalInvRef.current + grove.readyProducts <= stDef.barnCapacity
          ) {
            const bld = w.buildings.find((b) => b.groveType === gType);
            if (bld) {
              return {
                targetId: gType,
                tx: bld.tx + bld.w + 0.25,
                ty: bld.ty + bld.h * 0.6,
                actionType: 'harvest',
                actionLabel: gType === 'orchard' ? 'Colhendo Maçãs' : 'Colhendo Mel',
              };
            }
          }
        }
      } else if (sId === 'harvester') {
        // Marina Mão-na-Massa: Produz automaticamente 1 produto em cada local (Moinho, Queijaria e Padaria)!
        const machineTypes: MachineType[] = ['windmill', 'dairy', 'bakery'];
        for (const mType of machineTypes) {
          const mac = st.machines[mType];
          if (!mac || !mac.unlocked) continue;

          const canCollect =
            Boolean(mac.readyOutputId) &&
            (mac.readyOutputId === 'animal_feed'
              ? siloOcc.total + mac.readyCount <= stDef.siloCapacity
              : totalInvRef.current + mac.readyCount <= stDef.barnCapacity);

          const nextRecipe =
            !mac.activeRecipeId && !mac.readyOutputId
              ? pickAutoRecipeForMachine(mType, st)
              : null;

          if (!canCollect && !nextRecipe) continue;

          const bld = w.buildings.find((b) => b.machineType === mType);
          if (bld) {
            return {
              targetId: mType,
              tx: bld.tx + bld.w + 0.35,
              ty: bld.ty + bld.h * 0.65,
              actionType: canCollect ? 'harvest' : 'build',
              actionLabel: canCollect
                ? `Recolhendo ${mac.readyOutputId ? PRODUCTS[mac.readyOutputId].name.split(' ')[0] : ''}`
                : `Produzindo ${nextRecipe ? PRODUCTS[nextRecipe.outputId].name.split(' ')[0] : ''}`,
            };
          }
        }
      } else if (sId === 'rancher') {
        const animalTypes: AnimalType[] = ['chicken', 'cow', 'sheep', 'pig'];
        for (const aType of animalTypes) {
          const pen = st.animalPens[aType];
          if (!pen || !pen.unlocked || pen.count <= 0) continue;
          const canCollect =
            pen.readyProducts > 0 && totalInvRef.current + pen.readyProducts <= st.barnCapacity;
          const canFeed = pen.feedCount < pen.count && (st.inventory.animal_feed || 0) > 0;
          if (!canCollect && !canFeed) continue;

          const bld = w.buildings.find((b) => b.animalType === aType);
          if (bld) {
            return {
              targetId: aType,
              tx: bld.tx + bld.w * 0.5,
              ty: bld.ty + bld.h - 0.35,
              actionType: canCollect ? 'harvest' : 'feed',
              actionLabel: canCollect ? 'Recolhendo' : 'Alimentando',
            };
          }
        }

        // Chico também pode colher Maçãs do Pomar ou Mel do Apiário quando os animais estão cuidados!
        for (const gType of ['orchard', 'apiary'] as GroveType[]) {
          const grove = st.groves?.[gType];
          if (
            grove?.unlocked &&
            grove.readyProducts > 0 &&
            totalInvRef.current + grove.readyProducts <= stDef.barnCapacity
          ) {
            const bld = w.buildings.find((b) => b.groveType === gType);
            if (bld) {
              return {
                targetId: gType,
                tx: bld.tx + bld.w + 0.25,
                ty: bld.ty + bld.h * 0.6,
                actionType: 'harvest',
                actionLabel: gType === 'orchard' ? 'Colhendo Maçãs' : 'Colhendo Mel',
              };
            }
          }
        }
      } else if (sId === 'merchant') {
        if (totalInvRef.current >= Math.floor(st.barnCapacity * 0.8)) {
          const protectOrders = st.workerRules?.merchantProtectOrders ?? true;
          const reserved = protectOrders ? getReservedOrderQuantities(st.orders) : {};
          const hasSurplus = Object.entries(st.inventory).some(([k, qty]) => {
            if (k === 'animal_feed') return false;
            const res = reserved[k as keyof typeof reserved] || 0;
            return (qty || 0) - res > 2;
          });
          if (hasSurplus) {
            const bin = w.buildings.find((b) => b.id === 'shipping_bin');
            return {
              targetId: 'sell',
              tx: bin ? bin.tx + 2.5 : 20.5,
              ty: bin ? bin.ty + bin.h + 0.2 : 5.2,
              actionType: 'sell',
              actionLabel: 'Vendendo',
            };
          }
        }
      }

      return null;
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const viewW = canvas.clientWidth;
      const viewH = canvas.clientHeight;
      if (canvas.width !== Math.floor(viewW * dpr) || canvas.height !== Math.floor(viewH * dpr)) {
        canvas.width = Math.floor(viewW * dpr);
        canvas.height = Math.floor(viewH * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const st = stateRef.current;
      const w = worldRef.current;
      const p = playerRef.current;
      const sc = sleepCutsceneRef.current;
      const fh = w.buildings.find((b) => b.id === 'farmhouse') || { tx: 16, ty: 2, w: 6, h: 4 };
      const fhDoorX = fh.tx + 117 / TILE_PX;
      const fhPorchY = fh.ty + 3.85;
      const fhInsideY = fh.ty + 3.05;
      const fhExitY = fh.ty + 4.65;

      // 1. Atualizar movimento do fazendeiro (Cutscene de Sono ou Teclado/Clique)
      if (sc.active) {
        sc.phaseTime += dt;
        if (sc.phase === 'walk_to_door') {
          const dx = fhDoorX - p.x;
          const dy = fhPorchY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.12) {
            const step = Math.min(dist, sc.walkSpeed * dt);
            p.x += (dx / dist) * step;
            p.y += (dy / dist) * step;
            p.isMoving = true;
            if (Math.abs(dx) > Math.abs(dy)) {
              p.dir = dx < 0 ? 'left' : 'right';
            } else {
              p.dir = dy < 0 ? 'up' : 'down';
            }
          } else {
            p.x = fhDoorX;
            p.y = fhPorchY;
            p.dir = 'up';
            p.isMoving = false;
            sc.phase = 'open_door_enter';
            sc.phaseTime = 0;
          }
        } else if (sc.phase === 'open_door_enter') {
          if (!sc.enterDoorPlayed) {
            sc.enterDoorPlayed = true;
            sound.playDoor();
          }
          if (sc.phaseTime < 0.34) {
            sc.doorOpen = Math.min(1, sc.phaseTime / 0.34);
            p.dir = 'up';
            p.isMoving = false;
          } else if (sc.phaseTime < 0.76) {
            sc.doorOpen = 1;
            const u = (sc.phaseTime - 0.34) / 0.42;
            p.x = fhDoorX;
            p.y = fhPorchY + (fhInsideY - fhPorchY) * u;
            p.dir = 'up';
            p.isMoving = true;
            sc.farmerAlpha = Math.max(0, 1 - Math.max(0, (u - 0.3) / 0.7));
          } else if (sc.phaseTime < 1.08) {
            sc.farmerHidden = true;
            sc.farmerAlpha = 0;
            p.isMoving = false;
            const closeU = (sc.phaseTime - 0.76) / 0.28;
            sc.doorOpen = Math.max(0, 1 - closeU);
            if (sc.phaseTime >= 0.9) {
              sc.windowsLit = true;
            }
          } else {
            sc.doorOpen = 0;
            sc.farmerHidden = true;
            sc.windowsLit = true;
            sc.phase = 'night_pass';
            sc.phaseTime = 0;
          }
        } else if (sc.phase === 'night_pass') {
          const nightDuration = 3.0;
          const t = Math.min(1, sc.phaseTime / nightDuration);
          const totalHours = sc.startHour < 6 ? 6 - sc.startHour : 24 - sc.startHour + 6;
          sc.displayHour = (sc.startHour + t * totalHours) % 24;

          if (t >= 0.5 && !sc.rolledOver) {
            sc.rolledOver = true;
            onSleepMidnightRolloverRef.current?.();
          }
          if (t >= 0.76 && !sc.morningPlayed) {
            sc.morningPlayed = true;
            sc.windowsLit = false;
            sound.playMorning();
          }
          if (t >= 1) {
            p.x = fhDoorX;
            p.y = fhInsideY;
            p.dir = 'down';
            p.isMoving = false;
            sc.farmerHidden = false;
            sc.farmerAlpha = 0;
            sc.windowsLit = false;
            sc.phase = 'open_door_exit';
            sc.phaseTime = 0;
          }
        } else if (sc.phase === 'open_door_exit') {
          if (!sc.exitDoorPlayed) {
            sc.exitDoorPlayed = true;
            sound.playDoor();
          }
          if (sc.phaseTime < 0.32) {
            sc.doorOpen = Math.min(1, sc.phaseTime / 0.32);
            p.x = fhDoorX;
            p.y = fhInsideY;
            p.dir = 'down';
            p.isMoving = false;
            sc.farmerAlpha = 0;
          } else if (sc.phaseTime < 0.88) {
            sc.doorOpen = 1;
            const u = (sc.phaseTime - 0.32) / 0.56;
            p.x = fhDoorX;
            p.y = fhInsideY + (fhExitY - fhInsideY) * u;
            p.dir = 'down';
            p.isMoving = true;
            sc.farmerAlpha = Math.min(1, u / 0.42);
          } else if (sc.phaseTime < 1.18) {
            p.x = fhDoorX;
            p.y = fhExitY;
            p.dir = 'down';
            p.isMoving = false;
            sc.farmerAlpha = 1;
            sc.doorOpen = Math.max(0, 1 - (sc.phaseTime - 0.88) / 0.28);
          } else {
            sc.active = false;
            sc.doorOpen = 0;
            sc.windowsLit = false;
            sc.farmerAlpha = 1;
            sc.farmerHidden = false;
            p.x = fhDoorX;
            p.y = fhExitY;
            p.dir = 'down';
            p.isMoving = false;
            onSleepAnimationCompleteRef.current?.();
          }
        }
      } else {
        let vx = 0;
        let vy = 0;
        const keys = keysRef.current;
        if (keys.has('w') || keys.has('arrowup')) vy -= 1;
        if (keys.has('s') || keys.has('arrowdown')) vy += 1;
        if (keys.has('a') || keys.has('arrowleft')) vx -= 1;
        if (keys.has('d') || keys.has('arrowright')) vx += 1;

        const moveSpeed = 5.4 * getPlayerFatigueSpeedMultiplier(st.hoursAwake || 0);

        const clearClickTarget = () => {
          p.targetX = null;
          p.targetY = null;
          p.waypoints = [];
          p.isMoving = false;
          if (
            lastPointerTypeRef.current !== 'mouse' ||
            (hoverTileRef.current &&
              clickedTileRef.current &&
              hoverTileRef.current.tx === clickedTileRef.current.tx &&
              hoverTileRef.current.ty === clickedTileRef.current.ty)
          ) {
            hoverTileRef.current = null;
            setHoverInfo(null);
          }
          clickedTileRef.current = null;
        };

        if (vx !== 0 || vy !== 0) {
          const len = Math.hypot(vx, vy);
          vx /= len;
          vy /= len;
          p.isMoving = true;
        } else if (p.targetX !== null && p.targetY !== null) {
          const dx = p.targetX - p.x;
          const dy = p.targetY - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0.14) {
            vx = dx / dist;
            vy = dy / dist;
            p.isMoving = true;
          } else if (p.waypoints.length > 0) {
            const nextWp = p.waypoints.shift()!;
            p.targetX = nextWp.x;
            p.targetY = nextWp.y;
            const ndx = nextWp.x - p.x;
            const ndy = nextWp.y - p.y;
            const ndist = Math.hypot(ndx, ndy);
            if (ndist > 0.05) {
              vx = ndx / ndist;
              vy = ndy / ndist;
              p.isMoving = true;
            }
          } else {
            clearClickTarget();
          }
        } else {
          p.isMoving = false;
        }

        if (p.isMoving) {
          if (Math.abs(vx) > Math.abs(vy)) {
            p.dir = vx < 0 ? 'left' : 'right';
          } else {
            p.dir = vy < 0 ? 'up' : 'down';
          }

          const nextX = Math.max(0.9, Math.min(WORLD_COLS - 0.9, p.x + vx * moveSpeed * dt));
          const nextY = Math.max(1.3, Math.min(WORLD_ROWS - 0.9, p.y + vy * moveSpeed * dt));
          const wasBlocked = isPointBlocked(p.x, p.y, w, st);

          if (!isPointBlocked(nextX, nextY, w, st)) {
            p.x = nextX;
            p.y = nextY;
          } else if (
            wasBlocked &&
            w.tiles[Math.floor(nextY)]?.[Math.floor(nextX)] !== 'water'
          ) {
            // Permite sair caso tenha iniciado sobreposto a uma borda
            p.x = nextX;
            p.y = nextY;
          } else {
            let slid = false;
            if (Math.abs(vx) > 0.01 && !isPointBlocked(nextX, p.y, w, st)) {
              p.x = nextX;
              slid = true;
            }
            if (Math.abs(vy) > 0.01 && !isPointBlocked(p.x, nextY, w, st)) {
              p.y = nextY;
              slid = true;
            }
            if (!slid && keys.size === 0 && p.targetX !== null) {
              clearClickTarget();
            }
          }
        }
      }

      // 1.5 Atualizar IA de deslocamento e ação dos Funcionários Contratados (pausados durante cutscene de sono)
      const baseStaffSpeed = 3.9;
      if (!sc.active) {
        (['farmer', 'harvester', 'rancher', 'merchant'] as StaffId[]).forEach((sId, idx) => {
          const stf = st.staff[sId];
          const agent = staffAgentsRef.current[sId];
          if (!stf.hired || !stf.active) {
            agent.taskTarget = null;
            agent.actionType = 'idle';
            agent.actionLabel = undefined;
            agent.isMoving = false;
            return;
          }

          const staffLvl = stf.level || 1;
          const trainSpeedMult = 1 + (staffLvl - 1) * 0.16;
          const staffSpeed = baseStaffSpeed * trainSpeedMult;

          // Se está executando a animação da ação no local
          if (agent.actionTimer > 0) {
            agent.actionTimer -= dt * trainSpeedMult;
            agent.isMoving = false;
            if (agent.actionTimer <= 0 && agent.taskTarget !== null) {
              const completedTarget = agent.taskTarget;
              agent.taskTarget = null;
              agent.actionType = 'idle';
              agent.actionLabel = undefined;
              agent.cooldownTimer = Math.max(0.1, 0.25 / trainSpeedMult);
              onStaffExecuteRef.current(sId, completedTarget);
            }
            return;
          }

          if (agent.cooldownTimer > 0) {
            agent.cooldownTimer -= dt;
          }

          // Se não tem tarefa ativa, procurar uma tarefa real no mapa
          if (agent.taskTarget === null && agent.cooldownTimer <= 0) {
            const nextTask = findNextStaffTask(sId, agent, st, w);
            if (nextTask) {
              agent.taskTarget = nextTask.targetId;
              agent.targetX = nextTask.tx;
              agent.targetY = nextTask.ty;
              agent.actionType = nextTask.actionType;
              agent.actionLabel = `Indo: ${nextTask.actionLabel}`;
            } else {
              agent.cooldownTimer = 0.6;
              // Passeio suave perto da estação base quando não há serviço pendente
              const idleAngle = timeSec * 0.55 + idx * 1.7;
              agent.targetX = agent.homeX + Math.cos(idleAngle) * 1.1;
              agent.targetY = agent.homeY + Math.sin(idleAngle) * 0.65;
              agent.actionType = 'idle';
              agent.actionLabel = undefined;
            }
          }

          // Caminhar até (targetX, targetY)
          const dx = agent.targetX - agent.x;
          const dy = agent.targetY - agent.y;
          const dist = Math.hypot(dx, dy);

          if (dist > 0.18) {
            const step = Math.min(dist, staffSpeed * dt);
            agent.x += (dx / dist) * step;
            agent.y += (dy / dist) * step;
            agent.isMoving = true;
            if (Math.abs(dx) > Math.abs(dy)) {
              agent.dir = dx < 0 ? 'left' : 'right';
            } else {
              agent.dir = dy < 0 ? 'up' : 'down';
            }
          } else {
            agent.isMoving = false;
            // Chegou no destino da tarefa! Iniciar animação da ação no local
            if (agent.taskTarget !== null) {
              agent.actionTimer = 0.88 / trainSpeedMult;
              if (agent.actionLabel?.startsWith('Indo: ')) {
                agent.actionLabel = agent.actionLabel.replace('Indo: ', '');
              }
            }
          }
        });
      }

      // 2. Câmera suave acompanhando o fazendeiro (ou enquadrando a Casa durante a passagem da noite)
      const scale = PIXEL_SCALE * zoomRef.current;
      const visibleWorldW = viewW / scale;
      const visibleWorldH = viewH / scale;
      const worldTotalW = WORLD_COLS * TILE_PX;
      const worldTotalH = WORLD_ROWS * TILE_PX;

      const camFocusX = sc.active && sc.phase === 'night_pass' ? fh.tx + fh.w / 2 : p.x;
      const camFocusY = sc.active && sc.phase === 'night_pass' ? fh.ty + fh.h / 2 + 0.4 : p.y;
      let desiredCamX = camFocusX * TILE_PX - visibleWorldW / 2;
      let desiredCamY = camFocusY * TILE_PX - visibleWorldH / 2;

      if (visibleWorldW >= worldTotalW) {
        desiredCamX = (worldTotalW - visibleWorldW) / 2;
      } else {
        desiredCamX = Math.max(0, Math.min(worldTotalW - visibleWorldW, desiredCamX));
      }

      if (visibleWorldH >= worldTotalH) {
        desiredCamY = (worldTotalH - visibleWorldH) / 2;
      } else {
        desiredCamY = Math.max(0, Math.min(worldTotalH - visibleWorldH, desiredCamY));
      }

      cameraRef.current.x += (desiredCamX - cameraRef.current.x) * Math.min(1, dt * 8);
      cameraRef.current.y += (desiredCamY - cameraRef.current.y) * Math.min(1, dt * 8);

      // 3. Configurar transformação Pixel-Perfect 32-Bit
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;

      ctx.fillStyle = '#3b7a1e';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(-Math.round(cameraRef.current.x), -Math.round(cameraRef.current.y));

      // 4. Desenhar Terreno Base + Extensão Contínua da Estrada de Terra e Floresta até o limite da tela!
      const minVisTx = Math.floor(cameraRef.current.x / TILE_PX) - 2;
      const maxVisTx = Math.ceil((cameraRef.current.x + visibleWorldW) / TILE_PX) + 2;
      const minVisTy = Math.floor(cameraRef.current.y / TILE_PX) - 2;
      const maxVisTy = Math.ceil((cameraRef.current.y + visibleWorldH) / TILE_PX) + 2;

      // Estender chão, rio e a estrada de terra de saída caso o zoom revele áreas além dos limites do grid
      for (let ty = minVisTy; ty <= maxVisTy; ty++) {
        for (let tx = minVisTx; tx <= maxVisTx; tx++) {
          if (tx >= 0 && tx < WORLD_COLS && ty >= 0 && ty < WORLD_ROWS) continue;
          const isRiverOut = ty >= WORLD_ROWS - 6;
          const isExitRoadOut =
            tx >= WORLD_COLS && ty >= EXIT_ROAD_TY_START && ty <= EXIT_ROAD_TY_END;
          const outTile = isRiverOut ? 'water' : isExitRoadOut ? 'dirt' : 'grass';
          const outNoise = Math.abs(Math.sin(tx * 12.9898 + ty * 78.233)) % 1;
          drawGroundTile(ctx, tx, ty, outTile, outNoise, w.tiles, timeSec);
        }
      }

      for (let ty = 0; ty < WORLD_ROWS; ty++) {
        for (let tx = 0; tx < WORLD_COLS; tx++) {
          drawGroundTile(ctx, tx, ty, w.tiles[ty][tx], w.tileNoise[ty][tx], w.tiles, timeSec);
        }
      }

      // Árvores contínuas fora dos limites do grid quando o zoom afasta muito (mantendo a estrada e a margem sul da água livres)
      for (let ty = minVisTy; ty <= maxVisTy; ty++) {
        if (ty >= WORLD_ROWS - 11) continue;
        for (let tx = minVisTx; tx <= maxVisTx; tx++) {
          if (tx >= 0 && tx < WORLD_COLS && ty >= 0 && ty < WORLD_ROWS) continue;
          if (
            tx >= WORLD_COLS &&
            ty >= EXIT_ROAD_TY_START - 1 &&
            ty <= EXIT_ROAD_TY_END + 1
          ) {
            continue;
          }
          if ((tx + ty * 2) % 2 === 0) {
            const hash = Math.abs(tx * 31 + ty * 17 + w.seed) % 10;
            const treeKind =
              w.biome === 'blossom'
                ? hash < 6
                  ? 'cherry_tree'
                  : 'oak_tree'
                : hash < 5
                ? 'pine_tree'
                : hash < 9
                ? 'oak_tree'
                : 'cherry_tree';
            drawWorldProp(ctx, tx, ty, treeKind, hash % 3, timeSec, st.world.fenceColor, false);
          }
        }
      }

      // 5. Desenhar os 36 Canteiros da Horta
      w.plotCoords.forEach((pc) => {
        const plot = st.plots[pc.plotId];
        drawFarmPlot(
          ctx,
          pc.tx,
          pc.ty,
          plot.unlocked,
          plot.cropId,
          plot.growthProgress,
          plot.isWatered,
          plot.fertilized,
          timeSec,
          plot.fertility ?? 100
        );
      });

      // 5.2 Desenhar Aspersores Mecânicos (Básico e Ouro) instalados nos canteiros
      if (st.sprinklers?.placed?.length) {
        st.sprinklers.placed.forEach((sp) => {
          if (sp.tier === 'basic' && typeof sp.plotId === 'number') {
            const pc = w.plotCoords[sp.plotId];
            if (pc) {
              drawSprinklerOnPlot(ctx, pc.tx, pc.ty, 'basic', timeSec);
            }
          } else if (sp.tier === 'gold' && typeof sp.lotIndex === 'number') {
            const centerPlotId = sp.lotIndex * 9 + 4;
            const pc = w.plotCoords[centerPlotId];
            if (pc) {
              drawSprinklerOnPlot(ctx, pc.tx, pc.ty, 'gold', timeSec);
            }
          }
        });
      }

      // 5.5 Desenhar efeitos visuais animados nos canteiros (plantar, regar, colher, adubar, alimentar, vender)
      plotEffectsRef.current.forEach((eff) => {
        drawPlotActionEffect(ctx, eff, timeSec);
      });

      // 5.6 Desenhar Corvos Ativos pousados nos canteiros (com anel circular de urgência de 18s!)
      const activeCrows = st.dynamicEvents?.crows || [];
      activeCrows.forEach((crow) => {
        drawFieldCrow(
          ctx,
          crow.tx,
          crow.ty,
          crow.remainingSec,
          crow.maxSec || 18,
          timeSec
        );
      });

      // 5.7 Desenhar Corvos Espantados batendo asas e voando para fora do mapa!
      scaredCrowsRef.current = scaredCrowsRef.current.filter(
        (sc) => timeSec - sc.startedAt < sc.duration
      );
      scaredCrowsRef.current.forEach((sc) => {
        drawScaredCrowFlight(
          ctx,
          sc.tx,
          sc.ty,
          timeSec - sc.startedAt,
          sc.duration,
          timeSec
        );
      });

      // Plaquinha "Lote #X" nos lotes bloqueados clicáveis
      w.lotBounds.forEach((lb) => {
        if (lb.lotIndex >= st.unlockedLots) {
          const cx = (lb.tx + 1.5) * TILE_PX;
          const cy = (lb.ty + 1.5) * TILE_PX;
          ctx.fillStyle = '#4e260e';
          ctx.fillRect(cx - 36, cy - 13, 72, 26);
          ctx.fillStyle = lb.lotIndex === st.unlockedLots ? '#f6dfad' : '#cbb289';
          ctx.fillRect(cx - 34, cy - 11, 68, 22);
          ctx.fillStyle = '#3b210e';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`$${LOT_PRICES[lb.lotIndex]}`, cx, cy + 3.5);
        }
      });

      // 6. Desenhar Estruturas e Prédios Interativos (com evolução visual do Armazém/Silo e animações de produção)
      const readyOrders = st.orders.some(
        (o) =>
          !o.completed &&
          o.requirements.every((r) => (st.inventory[r.itemId] || 0) >= r.count)
      );
      const stDef = getStorageLevelDef(st.barnLevel);
      const siloOcc = getSiloOccupancy(st);
      const barnFillRatio = totalInvRef.current / Math.max(1, stDef.barnCapacity);
      const siloFillRatio = siloOcc.total / Math.max(1, stDef.siloCapacity);

      const calNowRender = getCalendarInfo(st.day);
      const isSundayRender = calNowRender.dayOfWeekIndex === 6;
      const isNightRender = st.hour >= 19 || st.hour < 5.5;

      w.buildings.forEach((b) => {
        if (b.id === 'farmhouse') {
          drawFarmhouse(
            ctx,
            b.tx,
            b.ty,
            st.world.wallColor,
            st.world.roofColor,
            sc.active ? sc.doorOpen : 0,
            sc.active ? sc.windowsLit : isNightRender,
            sc.active && sc.phase === 'night_pass' && sc.phaseTime < 2.25 ? sc.phaseTime : 0
          );
        } else if (b.id === 'mailbox') {
          drawMailbox(ctx, b.tx, b.ty, readyOrders, timeSec);
        } else if (b.id === 'shipping_bin') {
          drawShippingBin(
            ctx,
            b.tx,
            b.ty,
            barnFillRatio,
            st.barnLevel,
            siloFillRatio,
            st.inventory,
            st.seeds,
            st.fertilizerStock,
            stDef.barnCapacity,
            stDef.siloCapacity
          );
        } else if (b.id === 'well') {
          drawStoneWell(ctx, b.tx, b.ty);
        } else if (b.id === 'market_stall') {
          drawMarketStall(ctx, b.tx, b.ty);
        } else if (b.id === 'sunday_truck') {
          drawSundayPickupTruck(ctx, b.tx, b.ty, isSundayRender, timeSec, isNightRender);
        } else if (b.id === 'farm_gate') {
          drawFarmGate(
            ctx,
            b.tx,
            b.ty,
            timeSec,
            st.world.fenceColor,
            isSundayRender,
            isNightRender
          );
        } else if (b.id === 'tractor_garage') {
          drawTractorGarage(ctx, b.tx, b.ty, st.tractorLevel);
        } else if (b.id === 'mine_entrance') {
          drawMineEntrance(ctx, b.tx, b.ty, timeSec, st.miningProgress?.pickaxeLevel || 1);
        } else if (b.id === 'workbench') {
          drawWorkbenchBuilding(ctx, b.tx, b.ty, timeSec);
        } else if (b.id === 'fishing_pier') {
          drawFishingPier(ctx, b.tx, b.ty, timeSec);
        } else if (b.machineType) {
          const mac = st.machines[b.machineType];
          drawArtisanBuilding(
            ctx,
            b.tx,
            b.ty,
            b.machineType,
            mac.unlocked,
            Boolean(mac.activeRecipeId),
            Boolean(mac.readyOutputId),
            timeSec,
            mac.progress,
            b.w,
            b.h
          );
        } else if (b.groveType) {
          const grove = st.groves?.[b.groveType] || {
            id: b.groveType,
            unlocked: false,
            level: 1,
            progress: 0,
            readyProducts: 0,
          };
          drawGroveBuilding(
            ctx,
            b.tx,
            b.ty,
            b.groveType,
            grove.unlocked,
            grove.level || 1,
            grove.readyProducts || 0,
            grove.progress || 0,
            timeSec,
            b.w,
            b.h
          );
        } else if (b.animalType) {
          const pen = st.animalPens[b.animalType];
          drawAnimalPen(
            ctx,
            b.tx,
            b.ty,
            b.w,
            b.h,
            b.animalType,
            pen.unlocked,
            pen.count,
            pen.feedCount,
            pen.readyProducts,
            timeSec,
            pen.progress,
            st.world.fenceColor,
            st.world.wallColor
          );
          if (pen.unlocked && st.sprinklers?.autoFeeders?.[b.animalType]) {
            drawAutoFeederHopper(ctx, b.tx, b.ty);
          }
        }
      });

      // 6.2 Desenhar a Carroça do Mercador Viajante estacionada na estrada superior quando ativa!
      const activeMerchant = st.dynamicEvents?.merchant;
      if (activeMerchant && activeMerchant.active) {
        drawTravelingMerchantCart(
          ctx,
          MERCHANT_SPAWN_TX,
          MERCHANT_SPAWN_TY,
          activeMerchant.remainingSec,
          timeSec,
          activeMerchant.offers.some((o) => !o.purchased)
        );
      }

      // 6.5 Desenhar Andaimes, Poeira e Martelos das Construções / Evoluções em andamento
      constructionAnimsRef.current.forEach((anim) => {
        drawConstructionScaffolding(ctx, anim, timeSec);
      });

      // 7. Desenhar Cercas, Árvores, Cerejeiras, Arbustos e Espantalho (ordenados por Y)
      const hasScarecrow = Boolean(st.hasScarecrow || st.dynamicEvents?.hasScarecrow);
      const sortedProps = [...w.props].sort((a, b) => a.ty - b.ty);
      sortedProps.forEach((prop) => {
        if (prop.ty <= Math.floor(p.y)) {
          drawWorldProp(
            ctx,
            prop.tx,
            prop.ty,
            prop.type,
            prop.variant,
            timeSec,
            st.world.fenceColor,
            hasScarecrow
          );
        }
      });

      // 8. Desenhar Funcionários Contratados caminhando até cada tarefa e executando a animação!
      (['farmer', 'harvester', 'rancher', 'merchant'] as StaffId[]).forEach((sId) => {
        const stf = st.staff[sId];
        if (!stf.hired || !stf.active) return;
        const agent = staffAgentsRef.current[sId];
        const activeAnimType: CharacterActionType =
          agent.actionTimer > 0
            ? agent.actionType
            : agent.isMoving
            ? 'walk'
            : 'idle';
        const staffLvl = stf.level || 1;

        drawPixelFarmer(
          ctx,
          agent.x * TILE_PX,
          agent.y * TILE_PX,
          agent.shirt,
          '#1e3a8a',
          agent.hat,
          agent.isMoving,
          agent.dir,
          timeSec,
          staffLvl > 1 ? `${agent.label} Nv.${staffLvl}` : agent.label,
          activeAnimType,
          agent.actionLabel
        );
      });

      // 9. Desenhar o Personagem Principal (Fazendeiro do Jogador com Animação de Ação ou Cutscene de Sono!)
      if (!(sc.active && sc.farmerHidden)) {
        const pAct = sc.active ? null : playerActionRef.current;
        const isPlayerSleepy = !sc.active && (st.hoursAwake || 0) >= 18;
        ctx.save();
        ctx.globalAlpha = sc.active ? sc.farmerAlpha : 1;
        drawPixelFarmer(
          ctx,
          p.x * TILE_PX,
          p.y * TILE_PX,
          st.world.shirtColor,
          st.world.overallColor,
          st.world.hatColor || '#d49a42',
          p.isMoving,
          p.dir,
          timeSec,
          st.world.farmerName,
          pAct ? pAct.type : p.isMoving ? 'walk' : 'idle',
          pAct?.label,
          st.world.skinColor || '#f7c6a0',
          isPlayerSleepy
        );
        ctx.restore();
      }

      // Animação do Trator 32-bit passando sobre a lavoura!
      if (tractorAnimRef.current !== null) {
        const pc = w.plotCoords[tractorAnimRef.current];
        if (pc) {
          const jitter = Math.sin(timeSec * 30) * 1.5;
          drawPixelTractor(ctx, pc.tx * TILE_PX - 10, pc.ty * TILE_PX - 6 + jitter, 1);
        }
      }

      // Props à frente do jogador (profundidade correta)
      sortedProps.forEach((prop) => {
        if (prop.ty > Math.floor(p.y)) {
          drawWorldProp(
            ctx,
            prop.tx,
            prop.ty,
            prop.type,
            prop.variant,
            timeSec,
            st.world.fenceColor,
            hasScarecrow
          );
        }
      });

      // 10. Borboletas voando pelo campo
      butterflies.forEach((bf, i) => {
        const bx = (bf.bx + Math.sin(timeSec * bf.speed + i) * 2.2) * TILE_PX;
        const by = (bf.by + Math.cos(timeSec * bf.speed * 1.3 + i) * 1.4) * TILE_PX;
        drawButterfly(ctx, bx, by, timeSec, bf.color);
      });

      // 11. Realce do Tile / Construção sob o cursor do mouse
      if (hoverTileRef.current) {
        const ht = hoverTileRef.current;
        const bld = findBuildingAt(ht.tx, ht.ty);
        const hx = (bld ? bld.tx : ht.tx) * TILE_PX;
        const hy = (bld ? bld.ty : ht.ty) * TILE_PX;
        const hw = (bld ? bld.w : 1) * TILE_PX;
        const hh = (bld ? bld.h : 1) * TILE_PX;

        ctx.strokeStyle = '#fff3b0';
        ctx.lineWidth = 2;
        ctx.strokeRect(hx + 1, hy + 1, hw - 2, hh - 2);
      }

      ctx.restore();

      // 12. Iluminação Dinâmica do Ciclo Dia/Tarde/Pôr-do-Sol, Chuva e Cutscene de Anoitecer -> Amanhecer
      if (sc.active && sc.phase === 'night_pass') {
        const t = Math.min(1, sc.phaseTime / 3.0);

        // Pôr-do-sol quente no início da noite (0.0 -> 0.28)
        let sunsetAlpha = 0;
        if (t < 0.28) {
          sunsetAlpha = Math.sin((t / 0.28) * Math.PI) * 0.36;
        }
        if (sunsetAlpha > 0.01) {
          ctx.fillStyle = `rgba(217, 95, 28, ${sunsetAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, viewW, viewH);
        }

        // Noite estrelada profunda (0.12 -> 0.84)
        let nightAlpha = 0;
        if (t > 0.12 && t < 0.84) {
          if (t < 0.32) {
            nightAlpha = ((t - 0.12) / 0.2) * 0.72;
          } else if (t < 0.64) {
            nightAlpha = 0.72;
          } else {
            nightAlpha = (1 - (t - 0.64) / 0.2) * 0.72;
          }
        }
        if (nightAlpha > 0.01) {
          ctx.fillStyle = `rgba(9, 16, 44, ${nightAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, viewW, viewH);

          // Brilho aconchegante das janelas iluminadas da Casa na escuridão
          if (sc.windowsLit) {
            const fhWinX = (fh.tx * TILE_PX + 72 - cameraRef.current.x) * scale;
            const fhWinY = (fh.ty * TILE_PX + 84 - cameraRef.current.y) * scale;
            const glowRadius = 92 * scale;
            const grad = ctx.createRadialGradient(
              fhWinX,
              fhWinY,
              6 * scale,
              fhWinX,
              fhWinY,
              glowRadius
            );
            grad.addColorStop(0, `rgba(253, 224, 71, ${(0.38 * (nightAlpha / 0.72)).toFixed(3)})`);
            grad.addColorStop(0.55, `rgba(245, 158, 11, ${(0.14 * (nightAlpha / 0.72)).toFixed(3)})`);
            grad.addColorStop(1, 'rgba(245, 158, 11, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(fhWinX - glowRadius, fhWinY - glowRadius, glowRadius * 2, glowRadius * 2);
          }

          // Estrelas cintilando no céu superior
          const starVis = Math.max(0, (nightAlpha - 0.2) / 0.52);
          if (starVis > 0.02) {
            for (let i = 0; i < 38; i++) {
              const sx = ((i * 197 + 43) % Math.max(1, Math.floor(viewW - 24))) + 12;
              const sy = ((i * 89 + 19) % Math.max(1, Math.floor(viewH * 0.45))) + 14;
              const twinkle = 0.45 + 0.55 * Math.sin(timeSec * 5.2 + i * 1.9);
              const size = i % 5 === 0 ? 3 : 2;
              ctx.fillStyle = `rgba(254, 249, 195, ${(starVis * twinkle).toFixed(3)})`;
              ctx.fillRect(sx, sy, size, size);
            }

            // Lua crescente percorrendo o céu noturno
            const moonProg = Math.max(0, Math.min(1, (t - 0.16) / 0.64));
            const moonX = viewW * (0.18 + moonProg * 0.64);
            const moonY = viewH * (0.24 - Math.sin(moonProg * Math.PI) * 0.1);
            ctx.save();
            ctx.globalAlpha = starVis;
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(moonX, moonY, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0c1538';
            ctx.beginPath();
            ctx.arc(moonX + 6, moonY - 4, 13, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }

        // Nascer do sol dourado/rosado (0.68 -> 1.0)
        if (t > 0.68) {
          const dawnU = (t - 0.68) / 0.32;
          const dawnAlpha = Math.sin(dawnU * Math.PI) * 0.36;
          ctx.fillStyle = `rgba(251, 146, 60, ${dawnAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, viewW, viewH);

          // Sol nascendo suavemente no topo
          const sunY = viewH * (0.26 - dawnU * 0.08);
          const sunX = viewW * 0.78;
          ctx.save();
          ctx.globalAlpha = Math.sin(dawnU * Math.PI) * 0.85;
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(sunX, sunY, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Placa central animada com o relógio correndo durante a noite
        const dispH = Math.floor(sc.displayHour) % 24;
        const dispM = Math.floor(((sc.displayHour - Math.floor(sc.displayHour)) * 60) / 10) * 10;
        const clockStr = `${String(dispH).padStart(2, '0')}:${String(dispM).padStart(2, '0')}`;
        const phaseLabel =
          t < 0.24
            ? 'Anoitecendo...'
            : t < 0.72
            ? 'Dormindo... Zzz'
            : 'Amanhecendo! Novo dia';

        const boxW = 216;
        const boxH = 54;
        const boxX = Math.floor((viewW - boxW) / 2);
        const boxY = 82;
        ctx.save();
        ctx.fillStyle = 'rgba(26, 20, 48, 0.88)';
        ctx.fillRect(boxX, boxY, boxW, boxH);
        ctx.strokeStyle = t >= 0.72 ? '#fde047' : '#818cf8';
        ctx.lineWidth = 2;
        ctx.strokeRect(boxX + 1, boxY + 1, boxW - 2, boxH - 2);
        ctx.fillStyle = t >= 0.72 ? '#fef08a' : '#e0e7ff';
        ctx.font = 'bold 18px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(clockStr, viewW / 2, boxY + 25);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(phaseLabel, viewW / 2, boxY + 44);
        ctx.restore();
      } else {
        // Ciclo ambiente de 24h (Pôr-do-sol 17:30..19:30 -> Noite 19:30..05:00 -> Amanhecer 05:00..06:00)
        if (st.hour >= 17.5 && st.hour < 19.5) {
          const eveningAlpha = Math.sin(((st.hour - 17.5) / 2) * Math.PI * 0.5) * 0.28;
          ctx.fillStyle = `rgba(180, 72, 24, ${eveningAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, viewW, viewH);
        } else if (st.hour >= 19.5 || st.hour < 5.0) {
          let nightAlpha = 0.36;
          if (st.hour >= 19.5 && st.hour < 21.0) {
            nightAlpha = 0.16 + ((st.hour - 19.5) / 1.5) * 0.22;
          } else if (st.hour >= 4.0 && st.hour < 5.0) {
            nightAlpha = 0.38 - (st.hour - 4.0) * 0.18;
          }
          ctx.fillStyle = `rgba(10, 18, 48, ${nightAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, viewW, viewH);
        } else if (st.hour >= 5.0 && st.hour < 6.0) {
          const dawnAlpha = (1 - (st.hour - 5.0)) * 0.2;
          ctx.fillStyle = `rgba(251, 146, 60, ${dawnAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, viewW, viewH);
        }

        if (st.weather === 'rainy') {
          ctx.fillStyle = 'rgba(20, 58, 92, 0.16)';
          ctx.fillRect(0, 0, viewW, viewH);
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.58)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          for (let i = 0; i < 42; i++) {
            const rx = ((i * 97 + timeSec * 160) % (viewW + 100)) - 50;
            const ry = ((i * 63 + timeSec * 480) % (viewH + 60)) - 30;
            ctx.moveTo(rx, ry);
            ctx.lineTo(rx - 5, ry + 14);
          }
          ctx.stroke();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className="w-full h-full block pixel-canvas cursor-pointer touch-none"
      />

      {/* Controles de Zoom sempre acessíveis e desobstruídos na lateral direita */}
      <div className="fixed right-3 top-1/2 -translate-y-1/2 z-30 pointer-events-auto">
        <div className="wood-panel-dark rounded-xl p-1.5 flex flex-col items-center gap-1 bg-[#2E1C0E]/95 border-2 border-[#8A5026] text-[#FAF6EE] shadow-xl">
          <button
            onClick={() => setZoom((z) => clampZoom(z + 0.15))}
            disabled={zoom >= 2.2}
            className="p-1.5 rounded-lg hover:bg-[#5C3A1E] disabled:opacity-35 text-[#FEF3C7] cursor-pointer"
            title="Aproximar Zoom (+)"
            aria-label="Aproximar câmera"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            onClick={() => setZoom(0.75)}
            className="text-[10px] font-mono-num font-bold text-[#FACC15] px-1 py-0.5 rounded hover:bg-[#5C3A1E] cursor-pointer"
            title="Restaurar Zoom Padrão (75%)"
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            onClick={() => setZoom((z) => clampZoom(z - 0.15))}
            disabled={zoom <= 0.25}
            className="p-1.5 rounded-lg hover:bg-[#5C3A1E] disabled:opacity-35 text-[#FEF3C7] cursor-pointer"
            title="Afastar Zoom (-)"
            aria-label="Afastar câmera"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <div className="w-5 h-px bg-[#6B3B1A] my-0.5" />

          <button
            onClick={handleFitWholeWorld}
            className="p-1.5 rounded-lg bg-[#5C3A1E] hover:bg-[#784B27] text-[#FEF3C7] cursor-pointer"
            title="Ver Mapa Inteiro"
            aria-label="Ver mapa inteiro"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
