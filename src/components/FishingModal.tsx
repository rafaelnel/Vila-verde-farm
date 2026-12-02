import React, { useEffect, useRef, useState } from 'react';
import {
  CLIENT_PERK_DEFS,
  DAY_END_HOUR,
  FISH_DEFS,
  FishId,
  GameState,
  WEATHER_INFO,
  getClientHearts,
} from '../types';
import { getCalendarInfo } from '../initialState';
import { ProductIcon } from './Sprites';
import { Anchor, Fish, Gift, Heart, Sparkles, X } from 'lucide-react';

interface FishingModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onSpendFishingTime: () => boolean;
  onCatchFish: (fishId: FishId) => void;
  onSellFish: (fishId: FishId) => void;
  onGiftFishForReputation: (fishId: FishId, clientName: string) => void;
}

export const FishingModal: React.FC<FishingModalProps> = ({
  isOpen,
  onClose,
  state,
  onSpendFishingTime,
  onCatchFish,
  onSellFish,
  onGiftFishForReputation,
}) => {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'caught' | 'escaped'>('idle');
  const [activeFishId, setActiveFishId] = useState<FishId>('river_carp');
  const [barPos, setBarPos] = useState<number>(35); // 0 (bottom) to 100 - barHeight (top)
  const [fishPos, setFishPos] = useState<number>(45); // 0..92
  const [capturePct, setCapturePct] = useState<number>(30); // 0..100
  const [selectedClient, setSelectedClient] = useState<string>('Seu Joaquim');

  const isHoldingRef = useRef<boolean>(false);
  const barPosRef = useRef<number>(35);
  const barVelRef = useRef<number>(0);
  const fishPosRef = useRef<number>(45);
  const fishTargetRef = useRef<number>(50);
  const fishTimerRef = useRef<number>(0);
  const captureRef = useRef<number>(30);
  const onCatchRef = useRef(onCatchFish);
  onCatchRef.current = onCatchFish;

  const cal = getCalendarInfo(state.day);
  const availableSpecies = (Object.keys(FISH_DEFS) as FishId[]).filter(
    (fId) =>
      FISH_DEFS[fId].seasons.includes(cal.seasonName) &&
      FISH_DEFS[fId].weathers.includes(state.weather)
  );
  const pool: FishId[] = availableSpecies.length > 0 ? availableSpecies : ['river_carp'];

  const barHeight = 28; // 28% da altura da coluna de água

  // Reset ao fechar
  useEffect(() => {
    if (!isOpen) {
      setPhase('idle');
      isHoldingRef.current = false;
    }
  }, [isOpen]);

  // Suporte à barra de espaço durante o mini-game
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        isHoldingRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        isHoldingRef.current = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isOpen, phase]);

  // Loop 60fps do Mini-Game de Barra Vertical
  useEffect(() => {
    if (!isOpen || phase !== 'playing') return;

    const fishDef = FISH_DEFS[activeFishId];
    const diff = fishDef.difficulty;
    let rafId = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      // 1. Física da barra verde (segurar sobe, soltar desce)
      const accel = isHoldingRef.current ? 165 : -145;
      barVelRef.current = Math.max(-95, Math.min(95, barVelRef.current + accel * dt));
      barPosRef.current += barVelRef.current * dt;
      if (barPosRef.current < 0) {
        barPosRef.current = 0;
        barVelRef.current = Math.max(0, -barVelRef.current * 0.25);
      } else if (barPosRef.current > 100 - barHeight) {
        barPosRef.current = 100 - barHeight;
        barVelRef.current = Math.min(0, -barVelRef.current * 0.25);
      }

      // 2. Movimento do peixe na coluna vertical (mais rápido conforme dificuldade)
      fishTimerRef.current -= dt;
      if (fishTimerRef.current <= 0) {
        fishTargetRef.current = 6 + Math.random() * 82;
        fishTimerRef.current = Math.max(0.55, 1.5 - diff * 0.18) + Math.random() * 0.45;
      }
      const fishSpeed = 24 + diff * 12;
      const fDiff = fishTargetRef.current - fishPosRef.current;
      fishPosRef.current += Math.sign(fDiff) * Math.min(Math.abs(fDiff), fishSpeed * dt);

      // 3. Checar sobreposição da barra verde com o centro do peixe
      const fishCenter = fishPosRef.current + 4;
      const inZone =
        fishCenter >= barPosRef.current - 2 &&
        fishCenter <= barPosRef.current + barHeight + 2;

      const fillRate = inZone ? 30 : -(13 + diff * 2.2);
      captureRef.current = Math.max(0, Math.min(100, captureRef.current + fillRate * dt));

      setBarPos(barPosRef.current);
      setFishPos(fishPosRef.current);
      setCapturePct(captureRef.current);

      if (captureRef.current >= 100) {
        isHoldingRef.current = false;
        setPhase('caught');
        onCatchRef.current(activeFishId);
        return;
      }
      if (captureRef.current <= 0) {
        isHoldingRef.current = false;
        setPhase('escaped');
        return;
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen, phase, activeFishId]);

  if (!isOpen) return null;

  const hoursLeft = Math.max(0, DAY_END_HOUR - state.hour);
  const fishInv = state.fishInventory || ({} as Record<FishId, number>);
  const caughtSpeciesList = (Object.keys(FISH_DEFS) as FishId[]).filter(
    (id) => (state.inventory[id] || fishInv[id] || 0) > 0
  );

  const startCasting = () => {
    if (!onSpendFishingTime()) return;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    setActiveFishId(chosen);
    barPosRef.current = 35;
    barVelRef.current = 0;
    fishPosRef.current = 45;
    fishTargetRef.current = 20 + Math.random() * 60;
    fishTimerRef.current = 0.7;
    captureRef.current = 30;
    setBarPos(35);
    setFishPos(45);
    setCapturePct(30);
    setPhase('playing');
  };

  const activeFish = FISH_DEFS[activeFishId];
  const fishCenter = fishPos + 4;
  const isAligned = fishCenter >= barPos - 2 && fishCenter <= barPos + barHeight + 2;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl wood-panel text-[#3a2312] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#0369a1] border-b-2 border-[#0c4a6e] text-white">
          <div className="flex items-center gap-3">
            <Anchor className="w-6 h-6 text-[#fde047]" />
            <div>
              <h2 className="text-lg md:text-xl font-display font-bold text-[#fef9c3]">
                Píer de Pesca do Rio · {cal.seasonName} ({WEATHER_INFO[state.weather].label})
              </h2>
              <p className="text-[11px] text-[#bae6fd]">
                Mantenha a barra verde sobre o peixe! Peixes variam por Estação e Clima (Sol vs. Chuva).
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-white hover:bg-[#0284c7] cursor-pointer"
            aria-label="Fechar Pesca"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-[#f0f9ff] grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* ESQUERDA (5 COLS): MINI-GAME DE BARRA VERTICAL */}
          <div className="md:col-span-5 p-4 rounded-2xl bg-[#0c4a6e] border-2 border-[#0284c7] text-white flex flex-col items-center justify-between gap-4">
            <div className="text-center">
              <div className="text-xs font-mono-num text-[#7dd3fc] font-bold">
                {phase === 'playing'
                  ? `FISGADO: ${activeFish.name} (Dificuldade ${'★'.repeat(activeFish.difficulty)})`
                  : `Pesca Rápida · 30 min por lance (${state.fishingStats?.totalCaught || 0} peixes pescados)`}
              </div>
              <p className="text-[11px] text-[#e0f2fe] mt-1">
                {phase === 'playing'
                  ? 'SEGURE o botão abaixo (ou Espaço) para subir a barra verde!'
                  : 'Clique em Lançar Linha para pescar no rio.'}
              </p>
            </div>

            {/* Coluna de Água + Barra Verde + Barra de Progresso */}
            <div className="flex items-stretch gap-4 h-64">
              {/* Coluna do Rio */}
              <div className="relative w-16 h-full rounded-xl bg-gradient-to-b from-[#38bdf8] via-[#0284c7] to-[#075985] border-2 border-[#bae6fd] overflow-hidden shadow-inner">
                {/* Zona Verde Controlada pelo Jogador */}
                <div
                  style={{
                    bottom: `${barPos}%`,
                    height: `${barHeight}%`,
                  }}
                  className={`absolute inset-x-1 rounded-lg border-2 transition-colors ${
                    isAligned
                      ? 'bg-[#22c55e]/75 border-[#bbf7d0] shadow-[0_0_12px_rgba(74,222,128,0.85)]'
                      : 'bg-[#16a34a]/45 border-[#86efac]'
                  }`}
                />

                {/* Ícone do Peixe */}
                <div
                  style={{ bottom: `${fishPos}%` }}
                  className="absolute inset-x-0 flex items-center justify-center pointer-events-none"
                >
                  <div className="w-9 h-9 rounded-full bg-[#0f172a]/55 border border-white/60 flex items-center justify-center">
                    <ProductIcon productId={activeFishId} className="w-7 h-7" />
                  </div>
                </div>
              </div>

              {/* Medidor de Captura */}
              <div className="flex flex-col items-center justify-between">
                <span className="text-[10px] font-mono-num font-bold text-[#fde047]">100%</span>
                <div className="relative w-6 flex-1 my-1 rounded-full bg-[#1e293b] border-2 border-[#64748b] overflow-hidden">
                  <div
                    style={{ height: `${capturePct}%` }}
                    className={`absolute bottom-0 inset-x-0 transition-all ${
                      capturePct >= 65
                        ? 'bg-[#22c55e]'
                        : capturePct >= 30
                        ? 'bg-[#facc15]'
                        : 'bg-[#ef4444]'
                    }`}
                  />
                </div>
                <span className="text-[10px] font-mono-num font-bold text-[#cbd5e1]">
                  {Math.round(capturePct)}%
                </span>
              </div>
            </div>

            {/* Controles do Mini-Game */}
            <div className="w-full space-y-2">
              {phase === 'playing' ? (
                <button
                  type="button"
                  onPointerDown={() => {
                    isHoldingRef.current = true;
                  }}
                  onPointerUp={() => {
                    isHoldingRef.current = false;
                  }}
                  onPointerLeave={() => {
                    isHoldingRef.current = false;
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-[#22c55e] active:bg-[#16a34a] text-[#052e16] font-display font-bold text-sm shadow-md select-none cursor-pointer"
                >
                  SEGURAR PARA SUBIR (ou Espaço)
                </button>
              ) : (
                <div className="space-y-2">
                  {phase === 'caught' && (
                    <div className="p-2.5 rounded-xl bg-[#dcfce7] text-[#14532d] text-xs font-bold text-center flex items-center justify-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#16a34a]" />
                      <span>Pescou 1x {activeFish.name} (+{activeFish.xpReward} XP)!</span>
                    </div>
                  )}
                  {phase === 'escaped' && (
                    <div className="p-2.5 rounded-xl bg-[#fee2e2] text-[#991b1b] text-xs font-bold text-center">
                      O peixe escapou da linha! Tente novamente.
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={startCasting}
                    disabled={hoursLeft < 0.5}
                    className="w-full py-3 px-4 rounded-xl bg-[#facc15] hover:bg-[#eab308] text-[#422006] font-display font-bold text-sm disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Fish className="w-4 h-4" />
                    <span>
                      {hoursLeft < 0.5
                        ? 'Tarde demais (Durma na Casa)'
                        : 'Lançar Linha no Rio (-30 min)'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* DIREITA (7 COLS): PEIXES ATIVOS NO CLIMA/ESTAÇÃO + CESTO DE PEIXES (VENDER / PRESENTEAR REPUTAÇÃO) */}
          <div className="md:col-span-7 space-y-4">
            {/* Espécies ativas agora */}
            <div className="p-4 rounded-xl bg-white border border-[#bae6fd]">
              <h3 className="font-display font-bold text-sm text-[#0c4a6e] mb-2">
                Peixes Ativos Agora ({cal.seasonName} · {WEATHER_INFO[state.weather].label})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {pool.map((fId) => {
                  const def = FISH_DEFS[fId];
                  return (
                    <div
                      key={fId}
                      className="p-2.5 rounded-lg bg-[#f0f9ff] border border-[#bae6fd] flex items-center gap-2.5"
                    >
                      <ProductIcon productId={fId} className="w-8 h-8 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#0c4a6e] truncate">
                            {def.name}
                          </span>
                          <span className="text-[11px] font-mono-num font-bold text-[#15803d]">
                            ${def.baseSellPrice}
                          </span>
                        </div>
                        <div className="text-[10px] text-[#0369a1] truncate">{def.description}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cesto de Peixes & Presente de Reputação */}
            <div className="p-4 rounded-xl bg-white border border-[#bae6fd] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm text-[#0c4a6e] flex items-center gap-1.5">
                  <Gift className="w-4 h-4 text-[#e11d48]" />
                  <span>Cesto de Peixes (Vender ou Presentear para Reputação ❤)</span>
                </h3>
                <select
                  value={selectedClient}
                  onChange={(e) => setSelectedClient(e.target.value)}
                  className="px-2.5 py-1 rounded-lg bg-[#f0f9ff] border border-[#0284c7] text-xs font-bold text-[#0c4a6e]"
                >
                  {Object.keys(CLIENT_PERK_DEFS).map((cName) => {
                    const hearts = getClientHearts(state.clientReputation?.[cName] ?? 1);
                    return (
                      <option key={cName} value={cName}>
                        {cName} ({hearts}/5 ❤)
                      </option>
                    );
                  })}
                </select>
              </div>

              {caughtSpeciesList.length === 0 ? (
                <p className="text-xs text-[#64748b] italic py-2">
                  Nenhum peixe no cesto ainda. Lance a linha no píer para pescar e usar em vendas, encomendas ou presentes de reputação!
                </p>
              ) : (
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {caughtSpeciesList.map((fId) => {
                    const qty = state.inventory[fId] || 0;
                    const def = FISH_DEFS[fId];
                    return (
                      <div
                        key={fId}
                        className="p-2.5 rounded-lg bg-[#f8fafc] border border-[#e2e8f0] flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <ProductIcon productId={fId} className="w-8 h-8" />
                          <div>
                            <div className="text-xs font-bold text-[#0f172a]">
                              {def.name} <span className="font-mono-num text-[#0284c7]">x{qty}</span>
                            </div>
                            <div className="text-[10px] font-mono-num text-[#475569]">
                              Venda: ${def.baseSellPrice} · Presente: +2 pts (+1 ❤)
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSellFish(fId)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[11px] font-bold cursor-pointer"
                          >
                            Vender 1 (${def.baseSellPrice})
                          </button>
                          <button
                            type="button"
                            onClick={() => onGiftFishForReputation(fId, selectedClient)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#e11d48] hover:bg-[#be123c] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            title={`Entregar 1x ${def.name} para ${selectedClient} (+1 Coração de Reputação!)`}
                          >
                            <Heart className="w-3 h-3" />
                            <span>Dar a {selectedClient.split(' ')[0]}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
