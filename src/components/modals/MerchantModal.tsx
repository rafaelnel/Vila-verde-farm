import React from 'react';
import {
  CROPS,
  GameState,
  PRODUCTS,
  getBarnOccupancy,
  getSiloOccupancy,
  getStorageLevelDef,
} from '../../types';
import { CropSprite, ProductIcon } from '../Sprites';
import { Check, Clock, Sparkles, Tent } from 'lucide-react';

export interface MerchantModalProps {
  state: GameState;
  onMerchantDeal: (offerId: string) => void;
  onClose: () => void;
}

export const MerchantModal: React.FC<MerchantModalProps> = ({
  state,
  onMerchantDeal,
  onClose,
}) => {
  const merchant = state.dynamicEvents?.merchant;
  const storageDef = getStorageLevelDef(state.barnLevel);
  const siloOcc = getSiloOccupancy(state);
  const barnOcc = getBarnOccupancy(state.inventory);

  if (!merchant || !merchant.active) {
    return (
      <div className="p-6 rounded-xl bg-[#FAF5EC] border border-[#E2D6C3] text-center space-y-3">
        <Tent className="w-10 h-10 text-[#B45309] mx-auto" />
        <h3 className="text-base font-bold text-[#2C2219]">
          O Mercador Viajante já seguiu viagem pela estrada!
        </h3>
        <p className="text-xs text-[#5C4738]">
          A caravana estaciona na estrada superior às Terças e Sextas-feiras entre 09:00 e 16:00.
        </p>
        <button
          onClick={onClose}
          className="px-4 py-2 rounded-lg text-xs font-bold bg-[#3B2818] text-white cursor-pointer"
        >
          Voltar à Fazenda
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Banner da Caravana */}
      <div className="p-4 rounded-xl bg-gradient-to-r from-[#4c1d95] to-[#6d28d9] text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-xl bg-[#2e1065] border-2 border-[#facc15] flex items-center justify-center text-2xl shrink-0">
            ⛺
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[#facc15] text-[#2e1065] text-[10px] font-bold uppercase">
                Caravana Exótica · Terças & Sextas
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#dc2626] text-white text-xs font-mono-num font-bold animate-pulse">
                <Clock className="w-3.5 h-3.5" />
                <span>Parte em {Math.ceil(merchant.remainingSec)}s</span>
              </span>
            </div>
            <h3 className="text-base font-bold text-[#fef08a] mt-1">
              Bazar Itinerante de Baltazar
            </h3>
            <p className="text-xs text-[#e9d5ff]">
              "Sementes raras fora de estação, Adubo Alquímico (+50% solo) e pagamento em dobro por iguarias!"
            </p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1 text-xs font-mono-num text-[#fef3c7] shrink-0">
          <span>
            Silo: {siloOcc.total}/{storageDef.siloCapacity}
          </span>
          <span>
            Celeiro: {barnOcc}/{storageDef.barnCapacity}
          </span>
        </div>
      </div>

      {/* 3 Ofertas Exclusivas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {merchant.offers.map((offer) => {
          const isRareSeed = offer.kind === 'rare_seed' && offer.cropId;
          const isAlchemyFert = offer.kind === 'alchemical_fertilizer';
          const isUrgentBuy = offer.kind === 'urgent_buy' && offer.productId;

          const hasCoins = state.coins >= offer.priceCoins;
          const playerStock =
            isUrgentBuy && offer.productId ? state.inventory[offer.productId] || 0 : 0;
          const hasProduct = isUrgentBuy && playerStock >= offer.quantity;
          const siloFits =
            isUrgentBuy || siloOcc.total + offer.quantity <= storageDef.siloCapacity;

          const canDeal =
            !offer.purchased && (isUrgentBuy ? hasProduct : hasCoins && siloFits);

          return (
            <div
              key={offer.id}
              className={`p-4 rounded-xl border-2 flex flex-col justify-between gap-4 ${
                offer.purchased
                  ? 'bg-[#F5EFE4]/70 border-[#E2D6C3] opacity-65'
                  : isUrgentBuy
                  ? 'bg-white border-[#16A34A]'
                  : 'bg-white border-[#D97706]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F0E7D8]">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      isRareSeed
                        ? 'bg-[#7e22ce] text-white'
                        : isAlchemyFert
                        ? 'bg-[#0f766e] text-white'
                        : 'bg-[#15803d] text-white'
                    }`}
                  >
                    {isRareSeed
                      ? 'Semente Fora de Época'
                      : isAlchemyFert
                      ? 'Adubo Alquímico (+50%)'
                      : 'Compra Urgente (2x Preço)'}
                  </span>
                  {offer.purchased && (
                    <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#15803D]">
                      <Check className="w-3.5 h-3.5" /> Concluído
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 mt-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] flex items-center justify-center shrink-0">
                    {isRareSeed && offer.cropId ? (
                      <CropSprite cropId={offer.cropId} progress={100} className="w-9 h-9" />
                    ) : isUrgentBuy && offer.productId ? (
                      <ProductIcon productId={offer.productId} className="w-9 h-9" />
                    ) : (
                      <Sparkles className="w-7 h-7 text-[#D97706]" />
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-[#2C2219]">{offer.title}</h4>
                    <span className="text-xs font-mono-num font-bold text-[#B45309]">
                      Lote: {offer.quantity}x unidades
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[#6E5644] mt-3 leading-relaxed">
                  {offer.description}
                </p>

                {isUrgentBuy && offer.productId && (
                  <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#E6DAC6] flex items-center justify-between text-xs">
                    <span className="text-[#5C4738]">Seu estoque no Celeiro:</span>
                    <span
                      className={`font-mono-num font-bold ${
                        hasProduct ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {playerStock} / {offer.quantity} {PRODUCTS[offer.productId].name}
                    </span>
                  </div>
                )}

                {isRareSeed && offer.cropId && (
                  <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#E6DAC6] flex items-center justify-between text-xs">
                    <span className="text-[#5C4738]">No Silo atualmente:</span>
                    <span className="font-mono-num font-bold text-[#3B2818]">
                      {state.seeds[offer.cropId] || 0}x {CROPS[offer.cropId].name}
                    </span>
                  </div>
                )}

                {isAlchemyFert && (
                  <div className="mt-2.5 px-3 py-1.5 rounded-lg bg-[#ECFDF5] border border-[#86EFAC] text-[11px] font-semibold text-[#14532D]">
                    Cargas Alquímicas Ativas:{' '}
                    {state.dynamicEvents?.alchemicalFertilizerCharges || 0}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#F0E7D8] flex items-center justify-between gap-2">
                <span
                  className={`text-sm font-mono-num font-bold ${
                    isUrgentBuy ? 'text-[#15803D]' : 'text-[#3B2818]'
                  }`}
                >
                  {isUrgentBuy ? `+$${offer.priceCoins}` : `$${offer.priceCoins}`}
                </span>

                {offer.purchased ? (
                  <span className="px-3 py-1.5 rounded-lg bg-[#EFE5D4] text-[#6E5644] text-xs font-bold">
                    Negociado
                  </span>
                ) : (
                  <button
                    onClick={() => onMerchantDeal(offer.id)}
                    disabled={!canDeal}
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold text-white cursor-pointer disabled:opacity-40 ${
                      isUrgentBuy
                        ? 'bg-[#2E7D32] hover:bg-[#1B5E20]'
                        : 'bg-[#D97706] hover:bg-[#B45309]'
                    }`}
                  >
                    {isUrgentBuy
                      ? hasProduct
                        ? `Vender (+$${offer.priceCoins})`
                        : 'Estoque Insuficiente'
                      : !siloFits
                      ? 'Silo Cheio'
                      : hasCoins
                      ? `Comprar ($${offer.priceCoins})`
                      : 'Sem Moedas'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
