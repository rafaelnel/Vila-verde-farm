import React from 'react';
import {
  ActiveModal,
  AnimalType,
  GameState,
  getSprinklerWateredPlotIds,
} from '../../types';
import { getCalendarInfo } from '../../initialState';
import { Droplets, Home, Moon, Sparkles, Sun } from 'lucide-react';

export interface SleepModalProps {
  state: GameState;
  onSleepUntilMorning: () => void;
  onNavigateModal: (modal: ActiveModal) => void;
  onClose: () => void;
}

export const SleepModal: React.FC<SleepModalProps> = ({
  state,
  onSleepUntilMorning,
  onNavigateModal,
  onClose,
}) => {
  const calNow = getCalendarInfo(state.day);
  const calNext = getCalendarInfo(state.day + 1);

  const unlockedPlots = state.plots.filter((p) => p.unlocked);
  const plantedPlots = unlockedPlots.filter((p) => p.cropId && p.growthProgress < 100);
  const wateredGrowingCount = plantedPlots.filter((p) => p.isWatered).length;
  const dryGrowingCount = plantedPlots.length - wateredGrowingCount;

  const sprinklerCoveredIds = getSprinklerWateredPlotIds(state.sprinklers);
  const placedSprinklersCount = state.sprinklers?.placed?.length || 0;
  const activeAutoFeedersCount = (['chicken', 'cow', 'sheep', 'pig'] as AnimalType[]).filter(
    (k) => state.sprinklers?.autoFeeders?.[k]
  ).length;

  const isSundayTonight = state.day % 7 === 0;

  return (
    <div className="space-y-4">
      {/* Card Principal de Descanso Noturno */}
      <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1e1b4b] via-[#1e293b] to-[#0f172a] text-white border-2 border-[#6366f1] shadow-lg space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-14 h-14 rounded-2xl bg-[#312e81] border-2 border-[#facc15] flex items-center justify-center shrink-0 shadow-inner">
            <Moon className="w-7 h-7 text-[#fde047]" />
          </div>
          <div>
            <span className="px-2 py-0.5 rounded bg-[#4338ca] text-[#fef08a] text-[10px] font-bold uppercase tracking-wider">
              Fim do Expediente · Dia {calNow.dayOfMonth}/28 de {calNow.seasonName} ({calNow.weekdayName})
            </span>
            <h3 className="text-lg font-display font-bold text-[#fef08a] mt-1">
              Dormir até o Amanhecer (06:00)?
            </h3>
            <p className="text-xs text-[#cbd5e1] mt-0.5">
              Amanhã será <strong>{calNext.weekdayName}, Dia {calNext.dayOfMonth}/28 de {calNext.seasonName}</strong>.
            </p>
          </div>
        </div>

        {/* Resumo de Crescimento Noturno e Automação das 06:00 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl bg-[#0f172a]/80 border border-[#334155]">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#93c5fd] uppercase">
              <Droplets className="w-3.5 h-3.5" />
              <span>Crescimento Noturno da Lavoura</span>
            </div>
            <div className="text-sm font-bold text-[#4ade80] mt-1">
              {wateredGrowingCount} canteiro(s) regado(s) prontos p/ crescer
            </div>
            {dryGrowingCount > 0 ? (
              <div className="text-xs text-[#fbbf24] mt-0.5 font-semibold">
                ⚠ {dryGrowingCount} canteiro(s) plantado(s) estão secos e não avançarão hoje!
              </div>
            ) : (
              <div className="text-xs text-[#cbd5e1] mt-0.5">
                ✓ Todas as culturas em crescimento estão regadas!
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-[#0f172a]/80 border border-[#334155]">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#fde047] uppercase">
              <Sun className="w-3.5 h-3.5" />
              <span>Automação Matinal (06:00)</span>
            </div>
            <div className="text-sm font-bold text-[#38bdf8] mt-1">
              {placedSprinklersCount > 0
                ? `${placedSprinklersCount} Aspersor(es) (${sprinklerCoveredIds.size} canteiros cobertos)`
                : 'Nenhum aspersor instalado'}
            </div>
            <div className="text-xs text-[#cbd5e1] mt-0.5">
              {activeAutoFeedersCount > 0
                ? `🌾 ${activeAutoFeedersCount} Auto-Alimentador(es) de curral ativos às 06:00`
                : '🐔 Currais abastecidos manualmente ou pelo Chico'}
            </div>
          </div>
        </div>

        {isSundayTonight && (
          <div className="p-3 rounded-xl bg-[#f59e0b]/20 border border-[#facc15]/60 text-xs text-[#fef3c7] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#fde047] shrink-0" />
            <span>
              <strong>Fechamento de Domingo:</strong> Ao dormir, o Balanço Semanal será liquidado e novas Encomendas Semanais chegarão às 06:00!
            </span>
          </div>
        )}

        {/* Ações Rápidas */}
        <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#334155] hover:bg-[#475569] text-white cursor-pointer"
          >
            Continuar Acordado
          </button>
          <button
            onClick={onSleepUntilMorning}
            className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#facc15] hover:bg-[#eab308] text-[#1e1b4b] shadow-md cursor-pointer inline-flex items-center gap-1.5"
          >
            <Moon className="w-4 h-4" />
            <span>Dormir Agora até 06:00</span>
          </button>
        </div>
      </div>

      {/* Link secundário para Pintura da Casa & Guarda-Roupa */}
      <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#D4B074] flex items-center justify-between gap-3">
        <span className="text-xs font-semibold text-[#5C4738]">
          Quer personalizar as cores da Sede, Cercas ou Roupas do Fazendeiro?
        </span>
        <button
          onClick={() => onNavigateModal('customize')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#3B2818] text-[#FAF6EE] hover:bg-[#2A1B0E] cursor-pointer shrink-0"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Pintura & Guarda-Roupa</span>
        </button>
      </div>
    </div>
  );
};
