import React from 'react';
import { ANIMAL_PENS, AnimalType, GameState } from '../../types';
import { AnimalSprite } from '../Sprites';
import { Lock, PlusCircle, Sparkles, Utensils } from 'lucide-react';

interface AnimalPenModalProps {
  state: GameState;
  animalType: AnimalType;
  onUnlockAnimalPen: (type: AnimalType) => void;
  onBuyAnimal: (type: AnimalType) => void;
  onFeedAnimalPen: (type: AnimalType) => void;
  onCollectAnimalPen: (type: AnimalType) => void;
}

export const AnimalPenModal: React.FC<AnimalPenModalProps> = ({
  state,
  animalType,
  onUnlockAnimalPen,
  onBuyAnimal,
  onFeedAnimalPen,
  onCollectAnimalPen,
}) => {
  const def = ANIMAL_PENS[animalType];
  const pen = state.animalPens[animalType];
  const isLockedLevel = state.level < def.unlockLevel;
  const feedInSilo = state.inventory.animal_feed || 0;
  const hasAutoFeeder = Boolean(state.sprinklers?.autoFeeders?.[animalType]);

  // Fase 1: Pasto/curral ainda não construído — mostra somente a tela de compra/construção deste local
  if (!pen.unlocked) {
    return (
      <div className="space-y-4">
        <div className="p-5 rounded-xl bg-white border-2 border-[#D4B074] flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-[#FAF4E8] border-2 border-[#C8B294] flex items-center justify-center">
            <AnimalSprite type={def.id} className="w-14 h-14" />
          </div>

          <div className="space-y-1.5 max-w-md">
            <span className="inline-block px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] text-[11px] font-bold">
              Terreno de Pasto Disponível
            </span>
            <h3 className="font-display font-bold text-xl text-[#2C2219]">
              Construir {def.buildingName}
            </h3>
            <p className="text-xs text-[#5C4738] leading-relaxed">{def.description}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono-num text-[#4E2A12]">
            <span className="px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#E6DAC6]">
              Capacidade: até {def.maxCapacity} {def.name}s
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#E6DAC6]">
              Produz: {def.productName}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#E6DAC6]">
              Ciclo: {def.cycleHours}h
            </span>
          </div>

          <div className="w-full max-w-sm pt-1">
            {isLockedLevel ? (
              <div className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#9A3412]">
                <Lock className="w-4 h-4" />
                <span>Requer Nível {def.unlockLevel} da Fazenda</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onUnlockAnimalPen(def.id)}
                  disabled={state.coins < def.buildPrice}
                  className="w-full py-3 px-5 rounded-xl text-sm font-bold bg-[#3B2818] text-white hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer shadow-sm"
                >
                  Construir {def.buildingName} (${def.buildPrice})
                </button>
                {state.coins < def.buildPrice && (
                  <p className="text-[11px] text-[#B91C1C] font-semibold mt-1.5">
                    Faltam ${def.buildPrice - state.coins} moedas para construir.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Fase 2: Pasto/curral já construído — mostra somente informações e ações deste lugar
  return (
    <div className="space-y-4">
      <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0E7D8] pb-3.5">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-xl bg-[#F5EFE4] border border-[#D4B074] flex items-center justify-center shrink-0">
              <AnimalSprite type={def.id} className="w-12 h-12" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-lg text-[#2C2219]">{def.buildingName}</h3>
                <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] font-mono-num font-bold text-[10px]">
                  {pen.count}/{def.maxCapacity} {def.name}s
                </span>
                {hasAutoFeeder && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DCFCE7] border border-[#15803D] text-[#14532D] font-bold text-[10px]">
                    <Sparkles className="w-3 h-3" />
                    Auto-Cocho
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6E5644] mt-0.5">{def.description}</p>
            </div>
          </div>

          {pen.readyProducts > 0 && (
            <button
              type="button"
              onClick={() => onCollectAnimalPen(def.id)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] cursor-pointer animate-pulse shadow-sm"
            >
              Recolher {pen.readyProducts}x {def.productName}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Produção Atual */}
          <div className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-[#3B2818]">
                <span>Produção ({def.productName})</span>
                <span className="font-mono-num">{Math.floor(pen.progress)}%</span>
              </div>
              <div className="w-full h-2.5 bg-[#E6DAC6] rounded-full overflow-hidden border border-[#C8B294] mt-2">
                <div
                  className="h-full bg-[#2E7D32] transition-all"
                  style={{ width: `${Math.min(100, Math.round(pen.progress))}%` }}
                />
              </div>
              <div className="text-[11px] font-mono-num text-[#5C4738] mt-2">
                Prontos para recolher: <strong>{pen.readyProducts}</strong> un.
              </div>
            </div>
            <button
              type="button"
              onClick={() => onCollectAnimalPen(def.id)}
              disabled={pen.readyProducts <= 0}
              className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-40 cursor-pointer"
            >
              {pen.readyProducts > 0
                ? `Recolher ${pen.readyProducts}x ${def.productName}`
                : `Ciclo: ${def.cycleHours}h`}
            </button>
          </div>

          {/* Cocho & Ração */}
          <div className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] flex flex-col justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#3B2818]">Cocho de Ração</div>
              <div className="text-[11px] font-mono-num text-[#5C4738] mt-1">
                No cocho: <strong>{pen.feedCount}</strong> porções
              </div>
              <div className="text-[11px] font-mono-num text-[#6E5644]">
                No Silo: <strong>{feedInSilo}</strong> Rações Nutritivas
              </div>
            </div>
            <button
              type="button"
              onClick={() => onFeedAnimalPen(def.id)}
              disabled={feedInSilo <= 0 || pen.count <= 0}
              className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-[#B45309] text-white hover:bg-[#92400E] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Utensils className="w-3.5 h-3.5" />
              <span>{feedInSilo > 0 ? 'Colocar Ração no Cocho' : 'Sem Ração no Silo'}</span>
            </button>
          </div>

          {/* Comprar Mais Animais */}
          <div className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] flex flex-col justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#3B2818]">Lotação do Pasto</div>
              <div className="text-[11px] font-mono-num text-[#5C4738] mt-1">
                Animais ativos: <strong>{pen.count}</strong> / {def.maxCapacity}
              </div>
              <div className="text-[11px] text-[#6E5644]">
                Mais animais aceleram a produção de {def.productName}.
              </div>
            </div>
            {pen.count < def.maxCapacity ? (
              <button
                type="button"
                onClick={() => onBuyAnimal(def.id)}
                disabled={state.coins < def.animalPrice}
                className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Comprar +1 {def.name} (${def.animalPrice})</span>
              </button>
            ) : (
              <span className="text-center py-2 rounded-lg bg-[#DCFCE7] border border-[#16A34A] text-xs font-bold text-[#15803D]">
                Lotação Máxima ({def.maxCapacity}/{def.maxCapacity})
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
