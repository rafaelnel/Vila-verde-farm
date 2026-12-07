import React, { useMemo } from 'react';
import {
  CROPS,
  CropId,
  GameState,
  PRODUCTS,
  ProductId,
  getSiloOccupancy,
  getStorageLevelDef,
} from '../../types';
import { getCalendarInfo } from '../../initialState';
import { ProductIcon } from '../Sprites';
import {
  Calendar,
  CheckCircle2,
  Coins,
  Package,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Truck,
} from 'lucide-react';

export type SundayFairOfferId = 'fair_seeds' | 'fair_agro_kit' | 'fair_materials';

interface SundayFairModalProps {
  state: GameState;
  onSellFairProduct: (productId: ProductId, amount: number | 'all') => void;
  onSellAllFair: () => void;
  onBuyFairOffer: (offerId: SundayFairOfferId) => void;
}

export function getSundayFairFeaturedSeed(state: GameState): CropId {
  const cal = getCalendarInfo(state.day);
  const unlocked = (Object.keys(CROPS) as CropId[]).filter(
    (cId) => state.level >= CROPS[cId].unlockLevel
  );
  const seasonal = unlocked.filter((cId) =>
    CROPS[cId].favoredSeasons.includes(cal.seasonName)
  );
  const pool = seasonal.length > 0 ? seasonal : unlocked;
  pool.sort((a, b) => CROPS[b].seedPrice - CROPS[a].seedPrice);
  return pool[0] || 'wheat';
}

export function getSundayFairUnitPrice(state: GameState, productId: ProductId): {
  unitPrice: number;
  isFeatured: boolean;
  bonusPct: number;
} {
  const isFeatured = (state.featuredFairItems || []).includes(productId);
  const fairMult = isFeatured ? 1.65 : 1.4;
  const marketMult = state.marketMultipliers[productId] || 1;
  const commerceBonus = 1 + (state.farmerSkills?.commerce || 0) * 0.08;
  const unitPrice = Math.round(
    PRODUCTS[productId].baseSellPrice * marketMult * commerceBonus * fairMult
  );
  return {
    unitPrice,
    isFeatured,
    bonusPct: isFeatured ? 65 : 40,
  };
}

export const SundayFairModal: React.FC<SundayFairModalProps> = ({
  state,
  onSellFairProduct,
  onSellAllFair,
  onBuyFairOffer,
}) => {
  const cal = getCalendarInfo(state.day);
  const isSunday = cal.dayOfWeekIndex === 6;
  const featuredItems = state.featuredFairItems || [];
  const boughtToday =
    state.sundayFair?.lastFairDay === state.day
      ? state.sundayFair.boughtOfferIds || []
      : [];

  const featuredSeedId = useMemo(() => getSundayFairFeaturedSeed(state), [state]);
  const featuredSeed = CROPS[featuredSeedId];
  const seedPackPrice = Math.max(25, Math.round(featuredSeed.seedPrice * 6 * 0.65));

  const storageDef = getStorageLevelDef(state.barnLevel);
  const siloOcc = getSiloOccupancy(state);

  const inventoryEntries = useMemo(() => {
    return (Object.keys(PRODUCTS) as ProductId[])
      .filter((pid) => (state.inventory[pid] || 0) > 0)
      .map((pid) => {
        const qty = state.inventory[pid] || 0;
        const { unitPrice, isFeatured, bonusPct } = getSundayFairUnitPrice(state, pid);
        const qEntry = state.qualityStock?.[pid] || { silver: 0, gold: 0 };
        const goldQty = Math.min(qty, qEntry.gold);
        const silverQty = Math.min(qty - goldQty, qEntry.silver);
        const normalQty = Math.max(0, qty - goldQty - silverQty);
        const totalValue = Math.round(
          normalQty * unitPrice + silverQty * unitPrice * 1.35 + goldQty * unitPrice * 1.8
        );
        return {
          pid,
          qty,
          unitPrice,
          isFeatured,
          bonusPct,
          goldQty,
          silverQty,
          totalValue,
        };
      })
      .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.totalValue - a.totalValue);
  }, [state]);

  const totalTruckLoadValue = useMemo(
    () => inventoryEntries.reduce((acc, item) => acc + item.totalValue, 0),
    [inventoryEntries]
  );

  const totalTruckItemCount = useMemo(
    () => inventoryEntries.reduce((acc, item) => acc + item.qty, 0),
    [inventoryEntries]
  );

  const offers: {
    id: SundayFairOfferId;
    title: string;
    subtitle: string;
    price: number;
    badge: string;
    siloNeeded: number;
  }[] = [
    {
      id: 'fair_seeds',
      title: `6x Sementes de ${featuredSeed.name}`,
      subtitle: `Safra em alta na estação ${cal.seasonName} com 35% de desconto da Feira`,
      price: seedPackPrice,
      badge: '-35% FEIRA',
      siloNeeded: 6,
    },
    {
      id: 'fair_agro_kit',
      title: 'Kit Agropecuário de Domingo',
      subtitle: '+5 Adubos Orgânicos e +8 Rações de Curral direto da cooperativa',
      price: 95,
      badge: 'COMBO RURAL',
      siloNeeded: 13,
    },
    {
      id: 'fair_materials',
      title: 'Caçamba de Materiais da Serra',
      subtitle: '+12 Madeiras de Lei, +10 Pedras Brutas e +4 Minérios de Cobre',
      price: 140,
      badge: 'OFICINA',
      siloNeeded: 0,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Banner da Caminhonete Vermelha & Status do Domingo */}
      <div
        className={`rounded-xl p-4 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isSunday
            ? 'bg-gradient-to-r from-[#7F1D1D] via-[#991B1B] to-[#B45309] border-[#FACC15] text-[#FFFBEB]'
            : 'bg-[#EFE5D4] border-[#C8B294] text-[#2C2219]'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-2 ${
              isSunday
                ? 'bg-[#450A0A] border-[#FACC15] text-[#FDE047]'
                : 'bg-[#B91C1C] border-[#7F1D1D] text-[#FEF3C7]'
            }`}
          >
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display font-bold text-base">
                {isSunday
                  ? 'Feira Livre de Domingo — Aberta Agora!'
                  : 'Caminhonete Pronta para o Domingo'}
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  isSunday
                    ? 'bg-[#FACC15] text-[#450A0A]'
                    : 'bg-[#3B2818] text-[#FEF3C7]'
                }`}
              >
                {cal.weekdayName} · Dia {cal.dayOfMonth}
              </span>
            </div>
            <p
              className={`text-xs mt-1 leading-relaxed ${
                isSunday ? 'text-[#FEF3C7]/95' : 'text-[#5C4738]'
              }`}
            >
              {isSunday
                ? 'Você pegou a estrada de terra pela porteira e estacionou sua caminhonete vermelha na praça da vila! Venda toda a safra com +40% de bônus (ou +65% nos destaques) e aproveite as bancas especiais.'
                : cal.daysUntilSunday === 1
                ? 'Amanhã é Domingo! Encha seu celeiro hoje e clique na caminhonete vermelha amanhã para ir à Feira de Domingo com lucros até +65% maiores.'
                : `A Feira de Domingo acontece todo Domingo (faltam ${cal.daysUntilSunday} dias). Aproveite a semana para produzir os itens em destaque abaixo!`}
            </p>
          </div>
        </div>

        <div
          className={`shrink-0 px-3 py-2 rounded-lg text-center border ${
            isSunday
              ? 'bg-[#450A0A]/70 border-[#FACC15]/60 text-[#FDE047]'
              : 'bg-[#FAF5EC] border-[#C8B294] text-[#3B2818]'
          }`}
        >
          <div className="text-[10px] uppercase font-bold opacity-80">
            {isSunday ? 'Seu Saldo' : 'Próxima Feira'}
          </div>
          <div className="font-mono-num font-bold text-base flex items-center justify-center gap-1">
            {isSunday ? (
              <>
                <Coins className="w-4 h-4 text-[#FACC15]" />
                <span>${state.coins}</span>
              </>
            ) : (
              <>
                <Calendar className="w-4 h-4 text-[#B91C1C]" />
                <span>
                  {cal.daysUntilSunday === 1 ? 'Amanhã' : `${cal.daysUntilSunday} dias`}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Destaques de +65% da Semana (visível em todos os dias para planejamento) */}
      <div className="rounded-xl bg-[#FAF5EC] border border-[#D4B074] p-3.5">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#78350F]">
            <Star className="w-4 h-4 text-[#D97706] fill-[#FACC15]" />
            <span>
              {isSunday
                ? 'Destaques de Hoje na Feira (+65% de Valorização!)'
                : 'Destaques do Próximo Domingo (+65% na Feira)'}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-[#6B5440]">
            Demais itens: +40% no Domingo
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {featuredItems.slice(0, 3).map((pid) => {
            const prod = PRODUCTS[pid];
            if (!prod) return null;
            const stock = state.inventory[pid] || 0;
            const { unitPrice } = getSundayFairUnitPrice(state, pid);
            return (
              <div
                key={pid}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#FFFBEB] border border-[#F59E0B]/50"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <ProductIcon productId={pid} className="w-7 h-7 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#2C2219] truncate">
                      {prod.name}
                    </div>
                    <div className="text-[10px] font-mono-num text-[#B45309] font-bold">
                      ${unitPrice}/un · Estoque: {stock}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FEF08A] text-[#92400E] shrink-0">
                  +65%
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Conteúdo exclusivo de Domingo: Barraca de Vendas + Bancas de Ofertas */}
      {isSunday ? (
        <>
          {/* 1. Venda Direta da Carga da Caminhonete */}
          <div className="rounded-xl bg-[#FAF5EC] border border-[#C8B294] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-[#B91C1C]" />
                <div>
                  <h4 className="font-display font-bold text-sm text-[#2C2219]">
                    Sua Barraca na Feira ({totalTruckItemCount} itens na caçamba)
                  </h4>
                  <p className="text-[11px] text-[#5C4738]">
                    Vendas na Feira rendem +40% a +65% de moedas, +XP e reputação com a vila!
                  </p>
                </div>
              </div>

              {inventoryEntries.length > 0 && (
                <button
                  type="button"
                  onClick={onSellAllFair}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold cursor-pointer shadow-sm"
                >
                  <Coins className="w-4 h-4 text-[#FDE047]" />
                  <span>Vender Toda a Carga (+${totalTruckLoadValue})</span>
                </button>
              )}
            </div>

            {inventoryEntries.length === 0 ? (
              <div className="p-5 rounded-lg bg-[#EFE5D4] border border-dashed border-[#BFA583] text-center text-xs text-[#5C4738]">
                <Package className="w-6 h-6 mx-auto mb-1.5 text-[#8A6D53]" />
                Sua caçamba está vazia no momento! Colha lavouras, ovos, leite, mel ou artesanatos na fazenda e volte com a caminhonete ainda hoje.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                {inventoryEntries.map((item) => {
                  const prod = PRODUCTS[item.pid];
                  return (
                    <div
                      key={item.pid}
                      className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${
                        item.isFeatured
                          ? 'bg-[#FFFBEB] border-[#F59E0B]'
                          : 'bg-white border-[#D6C3A8]'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ProductIcon productId={item.pid} className="w-8 h-8 shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-xs font-bold text-[#2C2219] truncate">
                              {prod.name}
                            </span>
                            <span className="text-[10px] font-mono-num font-bold text-[#6B5440]">
                              x{item.qty}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1 mt-0.5">
                            <span
                              className={`text-[10px] font-mono-num font-bold px-1.5 rounded ${
                                item.isFeatured
                                  ? 'bg-[#FEF08A] text-[#92400E]'
                                  : 'bg-[#DCFCE7] text-[#166534]'
                              }`}
                            >
                              ${item.unitPrice}/un (+{item.bonusPct}%)
                            </span>
                            {item.goldQty > 0 && (
                              <span className="text-[9px] font-bold text-[#B45309]">
                                ★{item.goldQty} Ouro
                              </span>
                            )}
                            {item.silverQty > 0 && (
                              <span className="text-[9px] font-bold text-[#475569]">
                                ★{item.silverQty} Prata
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSellFairProduct(item.pid, 1)}
                          className="px-2 py-1 rounded bg-[#EFE5D4] hover:bg-[#E2D2B8] border border-[#C8B294] text-[#3B2818] text-[11px] font-bold cursor-pointer"
                        >
                          1x
                        </button>
                        <button
                          type="button"
                          onClick={() => onSellFairProduct(item.pid, 'all')}
                          className="px-2.5 py-1 rounded bg-[#15803D] hover:bg-[#166534] text-white text-[11px] font-bold cursor-pointer font-mono-num"
                        >
                          +${item.totalValue}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Bancas de Ofertas Especiais da Feira de Domingo */}
          <div className="rounded-xl bg-[#FAF5EC] border border-[#C8B294] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#D97706]" />
                <h4 className="font-display font-bold text-sm text-[#2C2219]">
                  Bancas Especiais da Feira de Domingo
                </h4>
              </div>
              <span className="text-[11px] font-mono-num text-[#5C4738]">
                Silo: {siloOcc.total}/{storageDef.siloCapacity}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {offers.map((offer) => {
                const alreadyBought = boughtToday.includes(offer.id);
                const siloFull =
                  offer.siloNeeded > 0 &&
                  siloOcc.total + offer.siloNeeded > storageDef.siloCapacity;
                const canAfford = state.coins >= offer.price;
                const disabled = alreadyBought || !canAfford || siloFull;

                return (
                  <div
                    key={offer.id}
                    className={`p-3 rounded-xl border flex flex-col justify-between gap-2.5 ${
                      alreadyBought
                        ? 'bg-[#EFE5D4]/70 border-[#C8B294] opacity-75'
                        : 'bg-white border-[#D4B074]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] border border-[#F59E0B]/40">
                          {offer.badge}
                        </span>
                        <Sparkles className="w-3.5 h-3.5 text-[#D97706]" />
                      </div>
                      <div className="text-xs font-bold text-[#2C2219]">{offer.title}</div>
                      <p className="text-[11px] text-[#5C4738] mt-0.5 leading-snug">
                        {offer.subtitle}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onBuyFairOffer(offer.id)}
                      className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 ${
                        alreadyBought
                          ? 'bg-[#DCFCE7] text-[#166534] border border-[#86EFAC] cursor-default'
                          : disabled
                          ? 'bg-[#E5DEC9] text-[#8A7763] cursor-not-allowed'
                          : 'bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer'
                      }`}
                    >
                      {alreadyBought ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Comprado hoje</span>
                        </>
                      ) : siloFull ? (
                        <span>Silo sem espaço ({offer.siloNeeded})</span>
                      ) : (
                        <>
                          <Coins className="w-3.5 h-3.5 text-[#FDE047]" />
                          <span>Comprar por ${offer.price}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        /* Resumo das vantagens enquanto aguarda o Domingo */
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#C8B294]">
            <div className="text-xs font-bold text-[#991B1B] mb-1">
              1. Venda Direta (+40% a +65%)
            </div>
            <p className="text-[11px] text-[#5C4738] leading-relaxed">
              Leve toda a produção do Celeiro na caçamba da caminhonete vermelha para lucrar muito mais aos Domingos.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#C8B294]">
            <div className="text-xs font-bold text-[#92400E] mb-1">
              2. Bancas com Desconto
            </div>
            <p className="text-[11px] text-[#5C4738] leading-relaxed">
              Todo Domingo chegam pacotes promocionais de sementes da estação, adubo, ração e minérios.
            </p>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#C8B294]">
            <div className="text-xs font-bold text-[#166534] mb-1">
              3. Fama & Experiência
            </div>
            <p className="text-[11px] text-[#5C4738] leading-relaxed">
              Negociar na Feira Livre rende XP extra e ajuda a bater com folga a meta financeira da semana!
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
