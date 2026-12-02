import React from 'react';
import { GameState } from '../../types';
import { getCalendarInfo } from '../../initialState';
import { FarmerPreviewSprite } from '../Sprites';
import { FolderOpen, LogOut, Save, ShieldCheck, Volume2, VolumeX } from 'lucide-react';

export interface SettingsModalProps {
  state: GameState;
  isMuted: boolean;
  onToggleMute: () => void;
  onManualSave: () => void;
  onSaveAndExitToHome: () => void;
  onExitWithoutSavingToHome: () => void;
  onOpenWorldManager: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  state,
  isMuted,
  onToggleMute,
  onManualSave,
  onSaveAndExitToHome,
  onExitWithoutSavingToHome,
  onOpenWorldManager,
  onClose,
}) => {
  const cal = getCalendarInfo(state.day);

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      {/* Resumo da Partida Atual */}
      <div className="p-4 rounded-xl bg-[#FAF5EC] border-2 border-[#D4B074] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-xl bg-[#EFE5D4] border-2 border-[#C8B294] flex items-center justify-center shrink-0">
            <FarmerPreviewSprite
              shirtColor={state.world.shirtColor}
              overallColor={state.world.overallColor}
              hatColor={state.world.hatColor}
              skinColor={state.world.skinColor}
              className="w-14 h-14"
            />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#3B2818] text-[#FEF3C7]">
              Partida em Andamento
            </span>
            <h4 className="text-lg font-bold text-[#2C2219] leading-tight mt-1">
              {state.world.farmName}
            </h4>
            <p className="text-xs font-semibold text-[#5C4738]">
              Fazendeiro(a): {state.world.farmerName} · Nível {state.level} · {cal.monthLabel} (Dia{' '}
              {cal.dayOfMonth}/28) · ${state.coins}
            </p>
          </div>
        </div>

        <button
          onClick={onOpenWorldManager}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#3B2818] text-[#FAF6EE] hover:bg-[#2A1B0E] cursor-pointer shrink-0"
        >
          <FolderOpen className="w-4 h-4" />
          <span>Gerenciar Mundos</span>
        </button>
      </div>

      {/* Opções de Áudio */}
      <div className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex items-center justify-between gap-4">
        <div>
          <h4 className="font-bold text-sm text-[#2C2219]">
            Efeitos Sonoros (8-Bit Retro Audio)
          </h4>
          <p className="text-xs text-[#6E5644]">
            Sons ao plantar, regar, colher, pescar, minerar e negociar produtos.
          </p>
        </div>
        <button
          onClick={onToggleMute}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${
            !isMuted
              ? 'bg-[#2E7D32] text-white hover:bg-[#1B5E20]'
              : 'bg-[#EFE5D4] text-[#5C4738] hover:bg-[#E2D3BC]'
          }`}
        >
          {!isMuted ? (
            <>
              <Volume2 className="w-4 h-4" />
              <span>Som Ativado</span>
            </>
          ) : (
            <>
              <VolumeX className="w-4 h-4" />
              <span>Som Mudo</span>
            </>
          )}
        </button>
      </div>

      {/* Sistema de Salvamento Automático (Throttle 5s + Virada Mensal) e Manual */}
      <div className="p-4 rounded-xl bg-white border-2 border-[#C8B294] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0E7D8] pb-2">
          <h4 className="font-bold text-sm text-[#2C2219] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#15803D]" />
            <span>Salvamento & Retorno ao Menu Inicial</span>
          </h4>
          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded bg-[#ECFDF5] text-[#15803D] border border-[#86EFAC]">
            Auto-Save Otimizado (a cada 5s) + Virada Mensal (28d)
          </span>
        </div>

        <p className="text-xs text-[#5C4738] leading-relaxed">
          O progresso é salvo automaticamente no navegador com debounce de <strong>5 segundos</strong> (sem travamentos de relógio) e imediatamente ao dormir, comprar, vender ou evoluir. Se escolher <strong>Sair sem Salvar</strong>, sua fazenda restaurará o último checkpoint salvo manualmente ou na virada do mês.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <button
            onClick={onSaveAndExitToHome}
            className="p-3 rounded-xl text-xs font-bold bg-[#2E7D32] hover:bg-[#1B5E20] text-white flex flex-col items-center justify-center gap-1 cursor-pointer shadow-xs"
          >
            <span className="inline-flex items-center gap-1.5 text-sm">
              <Save className="w-4 h-4" />
              <span>Salvar e Sair para o Início</span>
            </span>
            <span className="text-[10px] opacity-90">
              Grava todo o progresso atual e volta à tela de mundos
            </span>
          </button>

          <button
            onClick={onExitWithoutSavingToHome}
            className="p-3 rounded-xl text-xs font-bold bg-[#DC2626] hover:bg-[#B91C1C] text-white flex flex-col items-center justify-center gap-1 cursor-pointer shadow-xs"
          >
            <span className="inline-flex items-center gap-1.5 text-sm">
              <LogOut className="w-4 h-4" />
              <span>Sair sem Salvar</span>
            </span>
            <span className="text-[10px] opacity-90">
              Restaura o último checkpoint salvo manualmente/mensal
            </span>
          </button>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            onClick={() => {
              onManualSave();
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#D97706] hover:bg-[#B45309] text-white cursor-pointer"
          >
            Apenas Salvar Agora e Continuar Jogando
          </button>
        </div>
      </div>
    </div>
  );
};
