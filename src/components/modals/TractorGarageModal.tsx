import React from 'react';
import { GameState, TRACTOR_PRICES } from '../../types';
import { TractorSprite } from '../Sprites';
import { Check, Wrench } from 'lucide-react';

interface TractorGarageModalProps {
  state: GameState;
  onBuyOrUpgradeTractor: () => void;
  onEquipTractor: () => void;
}

export const TractorGarageModal: React.FC<TractorGarageModalProps> = ({
  state,
  onBuyOrUpgradeTractor,
  onEquipTractor,
}) => {
  const level = state.tractorLevel;
  const isPurchased = level > 0;
  const nextPrice = level < 3 ? TRACTOR_PRICES[level] : 0;

  if (!isPurchased) {
    return (
      <div className="space-y-4">
        <div className="p-5 rounded-xl bg-white border-2 border-[#D4B074] flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-[#FAF4E8] border-2 border-[#C8B294] flex items-center justify-center">
            <TractorSprite className="w-16 h-16" />
          </div>

          <div className="space-y-1.5 max-w-md">
            <span className="inline-block px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] text-[11px] font-bold">
              Garagem Ainda Sem Trator
            </span>
            <h3 className="font-display font-bold text-xl text-[#2C2219]">
              Comprar Trator Agrícola 1x3
            </h3>
            <p className="text-xs text-[#5C4738] leading-relaxed">
              Mecanize sua lavoura! Com um clique, o Trator colhe safras maduras, replanta a semente selecionada e já deixa regados <strong>3 canteiros (1x3)</strong> de uma só vez.
            </p>
          </div>

          <div className="w-full max-w-sm pt-2">
            <button
              type="button"
              onClick={onBuyOrUpgradeTractor}
              disabled={state.coins < nextPrice}
              className="w-full py-3 px-5 rounded-xl text-sm font-bold bg-[#DC2626] hover:bg-[#B91C1C] text-white disabled:opacity-40 cursor-pointer shadow-sm"
            >
              Comprar Trator Agrícola (${nextPrice})
            </button>
            {state.coins < nextPrice && (
              <p className="text-[11px] text-[#B91C1C] font-semibold mt-1.5">
                Faltam ${nextPrice - state.coins} moedas para comprar o Trator.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0E7D8] pb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-xl bg-[#F5EFE4] border border-[#D4B074] flex items-center justify-center shrink-0">
              <TractorSprite className="w-12 h-12" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-[#2C2219]">
                  {level === 1 && 'Trator Agrícola (Linha 1x3)'}
                  {level === 2 && 'Super Trator Cabin (Área 3x3)'}
                  {level >= 3 && 'Trator Turbo GPS (Lote Inteiro)'}
                </h3>
                <span className="px-2 py-0.5 rounded bg-[#FEE2E2] border border-[#DC2626] text-[#991B1B] font-mono-num font-bold text-[10px]">
                  Nv.{level}/3
                </span>
              </div>
              <p className="text-xs text-[#6E5644] mt-0.5">
                {level === 1 && 'Colhe, replanta e irriga 3 canteiros adjacentes por clique.'}
                {level === 2 && 'Opera em blocos de 9 canteiros (3x3) num único clique.'}
                {level >= 3 && 'Opera em todos os canteiros desbloqueados da fazenda de uma vez!'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEquipTractor}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              state.selectedTool === 'tractor'
                ? 'bg-[#15803D] text-white'
                : 'bg-[#3B2818] hover:bg-[#2A1B0E] text-[#FAF6EE]'
            }`}
          >
            {state.selectedTool === 'tractor' ? (
              <>
                <Check className="w-4 h-4" />
                <span>Equipado na Mão</span>
              </>
            ) : (
              <>
                <Wrench className="w-4 h-4" />
                <span>Equipar Trator</span>
              </>
            )}
          </button>
        </div>

        <div className="p-3.5 rounded-xl bg-[#FAF5EC] border border-[#E2D6C3] flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-[#3B2818]">
              {level < 3
                ? level === 1
                  ? 'Próxima Melhoria: Super Trator Cabin 3x3'
                  : 'Próxima Melhoria: Trator Turbo GPS (Fazenda Inteira)'
                : 'Frota no Nível Máximo!'}
            </div>
            <div className="text-[11px] text-[#6E5644] mt-0.5">
              {level < 3
                ? level === 1
                  ? 'Expande o alcance simultâneo de 3 para 9 canteiros (3x3).'
                  : 'Expande o alcance para todos os canteiros desbloqueados em 1 clique.'
                : 'Seu trator já opera com a capacidade máxima da Garagem.'}
            </div>
          </div>

          {level < 3 ? (
            <button
              type="button"
              onClick={onBuyOrUpgradeTractor}
              disabled={state.coins < nextPrice}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#DC2626] hover:bg-[#B91C1C] text-white disabled:opacity-40 cursor-pointer shrink-0"
            >
              Evoluir Trator (${nextPrice})
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-lg bg-[#DCFCE7] border border-[#16A34A] text-[#15803D] text-xs font-bold">
              ★ Nível Máximo
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
