import React from 'react';
import { GROVE_DEFS, GameState, GroveType, PRODUCTS } from '../../types';
import { ProductIcon } from '../Sprites';
import { ArrowUpCircle, Lock, Sparkles } from 'lucide-react';

interface GroveBuildingModalProps {
  state: GameState;
  groveType: GroveType;
  onUnlockOrUpgradeGrove: (groveType: GroveType) => void;
  onCollectGrove: (groveType: GroveType) => void;
}

export const GroveBuildingModal: React.FC<GroveBuildingModalProps> = ({
  state,
  groveType,
  onUnlockOrUpgradeGrove,
  onCollectGrove,
}) => {
  const gDef = GROVE_DEFS[groveType];
  const grove = state.groves?.[groveType] || {
    id: groveType,
    unlocked: false,
    level: 1,
    progress: 0,
    readyProducts: 0,
  };
  const productDef = PRODUCTS[gDef.productId];
  const isLockedLevel = state.level < gDef.unlockLevel;
  const nextCost = !grove.unlocked
    ? gDef.buildPrice
    : grove.level < gDef.maxLevel
    ? gDef.upgradePrices[grove.level]
    : 0;
  const maxStock = grove.level * 2 + 2;

  // Fase 1: Ainda não construído — mostra apenas a tela de compra/construção deste local
  if (!grove.unlocked) {
    return (
      <div className="space-y-4">
        <div className="p-5 rounded-xl bg-white border-2 border-[#D4B074] flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-[#FAF4E8] border-2 border-[#C8B294] flex items-center justify-center">
            <ProductIcon productId={gDef.productId} className="w-14 h-14" />
          </div>

          <div className="space-y-1.5 max-w-md">
            <span className="inline-block px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] text-[11px] font-bold">
              Terreno no Bosque Oeste
            </span>
            <h3 className="font-display font-bold text-xl text-[#2C2219]">
              Construir {gDef.name}
            </h3>
            <p className="text-xs text-[#5C4738] leading-relaxed">{gDef.description}</p>
          </div>

          <div className="w-full max-w-md p-3 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] text-xs text-[#14532D] flex items-center justify-center gap-2 font-semibold">
            <Sparkles className="w-4 h-4 text-[#16A34A] shrink-0" />
            <span>Bônus Passivo: {gDef.passiveBonusText}</span>
          </div>

          <div className="w-full max-w-sm pt-1">
            {isLockedLevel ? (
              <div className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#9A3412]">
                <Lock className="w-4 h-4" />
                <span>Requer Nível {gDef.unlockLevel} da Fazenda</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onUnlockOrUpgradeGrove(groveType)}
                  disabled={state.coins < gDef.buildPrice}
                  className="w-full py-3 px-5 rounded-xl text-sm font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer shadow-sm"
                >
                  Construir {gDef.name} (${gDef.buildPrice})
                </button>
                {state.coins < gDef.buildPrice && (
                  <p className="text-[11px] text-[#B91C1C] font-semibold mt-1.5">
                    Faltam ${gDef.buildPrice - state.coins} moedas para construir.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Fase 2: Já construído — mostra somente informações e ações deste local
  return (
    <div className="space-y-4">
      <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0E7D8] pb-3.5">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-xl bg-[#F5EFE4] border border-[#D4B074] flex items-center justify-center shrink-0">
              <ProductIcon productId={gDef.productId} className="w-11 h-11" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-lg text-[#2C2219]">{gDef.name}</h3>
                <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] font-mono-num font-bold text-[10px]">
                  Nv.{grove.level}/{gDef.maxLevel}
                </span>
              </div>
              <p className="text-xs text-[#6E5644] mt-0.5">{gDef.description}</p>
            </div>
          </div>

          {grove.readyProducts > 0 && (
            <button
              type="button"
              onClick={() => onCollectGrove(groveType)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] cursor-pointer animate-pulse shadow-sm"
            >
              Colher {grove.readyProducts}x {productDef.name}
            </button>
          )}
        </div>

        <div className="p-3 rounded-xl bg-[#ECFDF5] border border-[#86EFAC] text-xs text-[#14532D] flex items-center gap-2 font-semibold">
          <Sparkles className="w-4 h-4 text-[#16A34A] shrink-0" />
          <span>Bônus Ativo na Fazenda: {gDef.passiveBonusText}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-[#3B2818]">
              <span>Produção Contínua ({productDef.name})</span>
              <span className="font-mono-num">{Math.floor(grove.progress)}%</span>
            </div>
            <div className="w-full h-2.5 bg-[#E6DAC6] rounded-full overflow-hidden border border-[#C8B294]">
              <div
                className="h-full bg-[#2E7D32] transition-all"
                style={{ width: `${Math.min(100, Math.round(grove.progress))}%` }}
              />
            </div>
            <div className="text-[11px] font-mono-num text-[#5C4738]">
              Pronto para colher: <strong>{grove.readyProducts}</strong> / {maxStock} un. (Ciclo: {gDef.cycleHours}h)
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] flex flex-col justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-[#3B2818]">
                {grove.level < gDef.maxLevel
                  ? `Evoluir para Nível ${grove.level + 1}/${gDef.maxLevel}`
                  : 'Capacidade Máxima Atingida'}
              </div>
              <div className="text-[11px] text-[#6E5644] mt-0.5">
                {grove.level < gDef.maxLevel
                  ? 'Aumenta a velocidade de produção e o limite de estoque local.'
                  : `${gDef.name} já está operando no nível máximo.`}
              </div>
            </div>

            {grove.level < gDef.maxLevel ? (
              <button
                type="button"
                onClick={() => onUnlockOrUpgradeGrove(groveType)}
                disabled={state.coins < nextCost}
                className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-[#3B2818] text-white hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <ArrowUpCircle className="w-3.5 h-3.5" />
                <span>Evoluir Nv.{grove.level + 1} (${nextCost})</span>
              </button>
            ) : (
              <span className="text-center py-1.5 rounded-lg bg-[#DCFCE7] border border-[#16A34A] text-xs font-bold text-[#15803D]">
                ★ Nível Máximo
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
