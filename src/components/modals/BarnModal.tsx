import React from 'react';
import {
  CROPS,
  CropId,
  GameState,
  MAX_BARN_LEVEL,
  PRODUCTS,
  ProductId,
  STORAGE_LEVELS,
  getSiloOccupancy,
  getStorageLevelDef,
} from '../../types';
import { CropSprite, ProductIcon } from '../Sprites';
import {
  Check,
  Layers,
  Lock,
  Package,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';

interface BarnModalProps {
  state: GameState;
  totalInventoryCount: number;
  onUpgradeTool: (type: 'wateringCan' | 'sickle' | 'tractor' | 'barn' | 'lot' | 'scarecrow') => void;
  onSellProduct: (productId: ProductId, amount: number | 'all') => void;
  onSellAllBarn: () => void;
}

export const BarnModal: React.FC<BarnModalProps> = ({
  state,
  totalInventoryCount,
  onUpgradeTool,
  onSellProduct,
  onSellAllBarn,
}) => {
  const isFairDay = state.day % 7 === 0;
  const storageDef = getStorageLevelDef(state.barnLevel);
  const nextStorageDef =
    state.barnLevel < MAX_BARN_LEVEL ? STORAGE_LEVELS[state.barnLevel + 1] : null;
  const siloOcc = getSiloOccupancy(state);
  const siloFreeSpace = Math.max(0, storageDef.siloCapacity - siloOcc.total);
  const barnFreeSpace = Math.max(0, storageDef.barnCapacity - totalInventoryCount);
  const barnFillPct = Math.min(
    100,
    Math.round((totalInventoryCount / Math.max(1, storageDef.barnCapacity)) * 100)
  );
  const siloFillPct = Math.min(
    100,
    Math.round((siloOcc.total / Math.max(1, storageDef.siloCapacity)) * 100)
  );

  const cropProducts = (Object.keys(PRODUCTS) as ProductId[]).filter(
    (id) => PRODUCTS[id].category === 'crop' && (state.inventory[id] || 0) > 0
  );
  const animalProducts = (Object.keys(PRODUCTS) as ProductId[]).filter(
    (id) =>
      (PRODUCTS[id].category === 'animal' || PRODUCTS[id].category === 'fish') &&
      (state.inventory[id] || 0) > 0
  );
  const artisanProducts = (Object.keys(PRODUCTS) as ProductId[]).filter(
    (id) =>
      PRODUCTS[id].category === 'artisan' &&
      id !== 'animal_feed' &&
      (state.inventory[id] || 0) > 0
  );
  const seedEntries = (Object.keys(CROPS) as CropId[]).filter(
    (id) => (state.seeds[id] || 0) > 0
  );

  const UNIT_PER_CRATE = 5;
  const maxCratesTotal = Math.ceil(STORAGE_LEVELS[MAX_BARN_LEVEL].barnCapacity / UNIT_PER_CRATE);
  const unlockedCratesCount = Math.ceil(storageDef.barnCapacity / UNIT_PER_CRATE);

  const cropSum = cropProducts.reduce((s, id) => s + (state.inventory[id] || 0), 0);
  const animalSum = animalProducts.reduce((s, id) => s + (state.inventory[id] || 0), 0);
  const artisanSum = artisanProducts.reduce((s, id) => s + (state.inventory[id] || 0), 0);

  const cropCrates = Math.ceil(cropSum / UNIT_PER_CRATE);
  const animalCrates = Math.ceil(animalSum / UNIT_PER_CRATE);
  const artisanCrates = Math.ceil(artisanSum / UNIT_PER_CRATE);

  return (
    <div className="space-y-5">
      {/* 2.1 CABEÇALHO DE EXPANSÃO REALISTA (NÍVEL 1 AO NÍVEL 5 MÁXIMO) */}
      <div className="p-4 rounded-xl bg-[#EFE5D4] border-2 border-[#C8B294] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-[#3B2818] text-[#FEF3C7] font-mono-num font-bold text-xs">
                NÍVEL {state.barnLevel}/{MAX_BARN_LEVEL}
                {state.barnLevel >= MAX_BARN_LEVEL ? ' (EXPANSÃO MÁXIMA)' : ''}
              </span>
              <h3 className="font-display font-bold text-base text-[#2C2219]">
                {storageDef.name}
              </h3>
            </div>
            <p className="text-xs text-[#5C4738] mt-0.5">
              {storageDef.architectureDesc} O estoque é limitado fisicamente para maior realismo estratégico.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {nextStorageDef ? (
              <button
                onClick={() => onUpgradeTool('barn')}
                disabled={
                  state.coins < nextStorageDef.upgradeCost ||
                  state.level < nextStorageDef.unlockFarmLevel
                }
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#B45309] text-white hover:bg-[#92400E] disabled:opacity-40 cursor-pointer whitespace-nowrap shadow-xs"
              >
                {state.level < nextStorageDef.unlockFarmLevel
                  ? `Expandir Nv.${nextStorageDef.level} (Req. Nível ${nextStorageDef.unlockFarmLevel})`
                  : `Expandir p/ Nv.${nextStorageDef.level} (+${
                      nextStorageDef.barnCapacity - storageDef.barnCapacity
                    } Celeiro / +${
                      nextStorageDef.siloCapacity - storageDef.siloCapacity
                    } Silo) · $${nextStorageDef.upgradeCost}`}
              </button>
            ) : (
              <span className="px-3 py-1.5 rounded-xl bg-[#DCFCE7] border border-[#15803D] text-[#14532D] text-xs font-bold">
                ★ Limite Máximo do Terreno Atingido (Nv. 5/5)
              </span>
            )}

            <button
              onClick={onSellAllBarn}
              disabled={totalInventoryCount === 0}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              Vender Toda a Safra
            </button>
          </div>
        </div>

        {/* Trilha dos 5 Níveis de Expansão */}
        <div className="grid grid-cols-5 gap-1.5 pt-1">
          {([1, 2, 3, 4, 5] as const).map((lvl) => {
            const def = STORAGE_LEVELS[lvl];
            const active = state.barnLevel === lvl;
            const unlocked = state.barnLevel >= lvl;
            return (
              <div
                key={lvl}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex flex-col justify-between ${
                  active
                    ? 'bg-[#FEF3C7] border-[#D97706] font-bold text-[#78350F]'
                    : unlocked
                    ? 'bg-[#F0FDF4] border-[#86EFAC] text-[#14532D]'
                    : 'bg-[#F5EFE4]/70 border-[#D6C7B2] text-[#786554] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-num font-bold">
                    Nv.{lvl}{lvl === 5 ? ' MÁX' : ''}
                  </span>
                  {unlocked ? (
                    <Check className="w-3 h-3 text-[#15803D]" />
                  ) : (
                    <Lock className="w-3 h-3 text-[#9A3412]" />
                  )}
                </div>
                <div className="font-mono-num text-[10px] mt-0.5">
                  C:{def.barnCapacity} · S:{def.siloCapacity}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2.2 VISUALIZAÇÃO FÍSICA DO ESTOQUE: INTERIOR DO CELEIRO (ESQUERDA) & INTERIOR DO SILO (DIREITA) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ESQUERDA (7 COLUNAS): CORTE INTERIOR DO CELEIRO COM PRATELEIRAS E CAIXOTES REAIS */}
        <div className="lg:col-span-7 rounded-2xl border-2 border-[#78350F] bg-[#3E1F0D] text-[#FFF9EB] overflow-hidden flex flex-col justify-between shadow-md">
          <div className="px-4 py-2.5 bg-gradient-to-b from-[#7C2D12] to-[#5C200C] border-b-2 border-[#9A5D2E] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-[#FDE047]" />
              <span className="font-display font-bold text-sm text-[#FEF3C7]">
                Interior do Celeiro (Prateleiras de Safra & Artesanato)
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded font-mono-num text-xs font-bold ${
                barnFillPct >= 95
                  ? 'bg-[#DC2626] text-white'
                  : barnFillPct >= 75
                  ? 'bg-[#D97706] text-white'
                  : 'bg-[#15803D] text-white'
              }`}
            >
              {totalInventoryCount} / {storageDef.barnCapacity} ({barnFillPct}%)
            </span>
          </div>

          <div className="p-3.5 space-y-3 bg-[#2B1407]">
            {/* 3º Andar: Sótão Artesanal */}
            <div className="rounded-xl bg-[#43220E] border-b-4 border-[#8A5026] p-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#FDE68A] font-semibold mb-1.5">
                <span>3º Andar · Sótão de Iguarias Artesanais (Moinho, Queijaria & Padaria)</span>
                <span className="font-mono-num">{artisanSum} un.</span>
              </div>
              {artisanProducts.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {artisanProducts.map((prodId) => {
                    const qty = state.inventory[prodId] || 0;
                    return (
                      <div
                        key={prodId}
                        className="px-2.5 py-1.5 rounded-lg bg-[#5C3116] border border-[#B45309] flex items-center gap-2 shadow-xs"
                        title={`${PRODUCTS[prodId].name}: ${qty} unidades estocadas no Celeiro`}
                      >
                        <ProductIcon productId={prodId} className="w-7 h-7 shrink-0" />
                        <div>
                          <div className="text-[11px] font-bold text-[#FEF3C7] leading-tight">
                            {PRODUCTS[prodId].name}
                          </div>
                          <div className="text-[10px] font-mono-num font-bold text-[#FDE047]">
                            x{qty} no caixote
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px] text-[#A8896C] italic py-1">
                  Prateleira artesanal vazia — produza Farinha, Queijos, Manteiga ou Pães nas Usinas.
                </div>
              )}
            </div>

            {/* 2º Andar: Câmara de Laticínios, Currais & Pesca */}
            <div className="rounded-xl bg-[#43220E] border-b-4 border-[#8A5026] p-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#BAE6FD] font-semibold mb-1.5">
                <span>2º Andar · Currais & Pesca do Rio (Ovos, Leite, Lã, Trufas & Peixes)</span>
                <span className="font-mono-num">{animalSum} un.</span>
              </div>
              {animalProducts.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {animalProducts.map((prodId) => {
                    const qty = state.inventory[prodId] || 0;
                    return (
                      <div
                        key={prodId}
                        className="px-2.5 py-1.5 rounded-lg bg-[#5C3116] border border-[#0284C7] flex items-center gap-2 shadow-xs"
                        title={`${PRODUCTS[prodId].name}: ${qty} unidades estocadas`}
                      >
                        <ProductIcon productId={prodId} className="w-7 h-7 shrink-0" />
                        <div>
                          <div className="text-[11px] font-bold text-[#FEF3C7] leading-tight">
                            {PRODUCTS[prodId].name}
                          </div>
                          <div className="text-[10px] font-mono-num font-bold text-[#7DD3FC]">
                            x{qty} estocados
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px] text-[#A8896C] italic py-1">
                  Bancada vazia — recolha Ovos, Leite, Lã, Trufas nos currais ou pesque no Rio.
                </div>
              )}
            </div>

            {/* 1º Andar: Piso de Safra & Hortaliças */}
            <div className="rounded-xl bg-[#43220E] border-b-4 border-[#8A5026] p-2.5">
              <div className="flex items-center justify-between text-[11px] text-[#86EFAC] font-semibold mb-1.5">
                <span>1º Andar · Caixotes de Safra Agrícola (Hortaliças, Frutas & Grãos)</span>
                <span className="font-mono-num">{cropSum} un.</span>
              </div>
              {cropProducts.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {cropProducts.map((prodId) => {
                    const qty = state.inventory[prodId] || 0;
                    return (
                      <div
                        key={prodId}
                        className="px-2.5 py-1.5 rounded-lg bg-[#5C3116] border border-[#16A34A] flex items-center gap-2 shadow-xs"
                        title={`${PRODUCTS[prodId].name}: ${qty} unidades colhidas`}
                      >
                        <ProductIcon productId={prodId} className="w-7 h-7 shrink-0" />
                        <div>
                          <div className="text-[11px] font-bold text-[#FEF3C7] leading-tight">
                            {PRODUCTS[prodId].name}
                          </div>
                          <div className="text-[10px] font-mono-num font-bold text-[#86EFAC]">
                            x{qty} na saca
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[11px] text-[#A8896C] italic py-1">
                  Caixotes de safra vazios — colha suas plantações na lavoura para preencher o Celeiro!
                </div>
              )}
            </div>
          </div>

          <div className="px-3.5 py-2.5 bg-[#361909] border-t border-[#6B3B1A]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-[#E2D6C3] mb-1.5">
              <span className="font-bold">
                Ocupação Física dos Compartimentos (1 baia = {UNIT_PER_CRATE} itens · Máx 230 no Nv.5):
              </span>
              <span className="font-mono-num">
                Livre no Nv.{state.barnLevel}: <strong>{barnFreeSpace} vagas</strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {Array.from({ length: maxCratesTotal }, (_, idx) => {
                const isLockedTier = idx >= unlockedCratesCount;
                const isCrop = idx < cropCrates;
                const isAnimal = !isCrop && idx < cropCrates + animalCrates;
                const isArtisan =
                  !isCrop && !isAnimal && idx < cropCrates + animalCrates + artisanCrates;

                return (
                  <div
                    key={idx}
                    title={
                      isLockedTier
                        ? 'Baia bloqueada (Expanda o Celeiro até o Nível 5 para liberar)'
                        : isCrop
                        ? 'Baia ocupada por Safra Agrícola'
                        : isAnimal
                        ? 'Baia ocupada por Produtos Animais / Peixes'
                        : isArtisan
                        ? 'Baia ocupada por Iguarias Artesanais'
                        : 'Baia livre no seu Celeiro atual'
                    }
                    className={`w-3.5 h-3.5 rounded-xs border flex items-center justify-center text-[8px] ${
                      isLockedTier
                        ? 'bg-[#1F1209] border-[#4A2C18] text-[#6E503B] opacity-55'
                        : isCrop
                        ? 'bg-[#22C55E] border-[#14532D]'
                        : isAnimal
                        ? 'bg-[#38BDF8] border-[#0369A1]'
                        : isArtisan
                        ? 'bg-[#F59E0B] border-[#78350F]'
                        : 'bg-[#4E2A12]/60 border-[#8A5026] border-dashed'
                    }`}
                  >
                    {isLockedTier ? '×' : ''}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* DIREITA (5 COLUNAS): CORTE VERTICAL DA TORRE DO SILO & CLARABOIA SOLAR */}
        <div className="lg:col-span-5 rounded-2xl border-2 border-[#475569] bg-[#1E293B] text-[#F8FAFC] overflow-hidden flex flex-col justify-between shadow-md">
          <div className="px-4 py-2.5 bg-gradient-to-b from-[#475569] to-[#334155] border-b-2 border-[#64748B] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sun className="w-4 h-4 text-[#FACC15]" />
              <span className="font-display font-bold text-sm text-[#FEF08A]">
                Interior da Torre do Silo (Insumos & Grãos)
              </span>
            </div>
            <span
              className={`px-2 py-0.5 rounded font-mono-num text-xs font-bold ${
                siloFillPct >= 95
                  ? 'bg-[#DC2626] text-white'
                  : siloFillPct >= 75
                  ? 'bg-[#D97706] text-white'
                  : 'bg-[#0284C7] text-white'
              }`}
            >
              {siloOcc.total} / {storageDef.siloCapacity} ({siloFillPct}%)
            </span>
          </div>

          <div className="p-3.5 flex gap-3.5 flex-1 bg-[#0F172A]">
            <div className="w-16 shrink-0 flex flex-col items-center">
              <div className="text-[9px] font-mono-num text-[#94A3B8] mb-1">VISOR</div>
              <div className="relative w-12 flex-1 min-h-[190px] rounded-t-full rounded-b-lg border-2 border-[#94A3B8] bg-[#1E293B] overflow-hidden flex flex-col justify-end shadow-inner">
                <div
                  className="absolute top-0 inset-x-0 h-10 bg-gradient-to-b from-[#FEF08A]/35 to-transparent pointer-events-none flex justify-center pt-1"
                  title="Claraboia Solar do Silo: mantém sementes e grãos secos"
                >
                  <Sun className="w-4 h-4 text-[#FDE047] opacity-80" />
                </div>

                <div className="absolute inset-y-2 left-1.5 w-1.5 flex flex-col justify-between pointer-events-none opacity-35">
                  {Array.from({ length: 10 }, (_, i) => (
                    <div key={i} className="w-full h-0.5 bg-white" />
                  ))}
                </div>

                {siloOcc.fertilizerTotal > 0 && (
                  <div
                    style={{
                      height: `${Math.max(
                        8,
                        Math.round(
                          (siloOcc.fertilizerTotal / Math.max(1, storageDef.siloCapacity)) * 100
                        )
                      )}%`,
                    }}
                    className="w-full bg-[#D97706] border-t border-[#FDE047] flex items-center justify-center text-[9px] font-mono-num font-bold text-white"
                    title={`Adubo Super Safra: ${siloOcc.fertilizerTotal} un.`}
                  >
                    {siloOcc.fertilizerTotal}
                  </div>
                )}

                {siloOcc.seedsTotal > 0 && (
                  <div
                    style={{
                      height: `${Math.max(
                        10,
                        Math.round(
                          (siloOcc.seedsTotal / Math.max(1, storageDef.siloCapacity)) * 100
                        )
                      )}%`,
                    }}
                    className="w-full bg-[#16A34A] border-t border-[#86EFAC] flex items-center justify-center text-[9px] font-mono-num font-bold text-white"
                    title={`Sacos de Sementes: ${siloOcc.seedsTotal} un.`}
                  >
                    {siloOcc.seedsTotal}
                  </div>
                )}

                {siloOcc.feedTotal > 0 && (
                  <div
                    style={{
                      height: `${Math.max(
                        10,
                        Math.round(
                          (siloOcc.feedTotal / Math.max(1, storageDef.siloCapacity)) * 100
                        )
                      )}%`,
                    }}
                    className="w-full bg-[#EAB308] border-t border-[#FEF08A] flex items-center justify-center text-[9px] font-mono-num font-bold text-[#422006]"
                    title={`Ração Nutritiva: ${siloOcc.feedTotal} un.`}
                  >
                    {siloOcc.feedTotal}
                  </div>
                )}
              </div>
              <div className="text-[9px] font-mono-num text-[#CBD5E1] mt-1">
                Livre: {siloFreeSpace}
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[235px] pr-1">
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2 rounded-xl bg-[#1E293B] border border-[#EAB308]/60 flex items-center gap-2">
                  <ProductIcon productId="animal_feed" className="w-7 h-7 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#FEF08A] truncate">
                      Ração Animal
                    </div>
                    <div className="text-xs font-mono-num font-bold text-white">
                      x{siloOcc.feedTotal} un.
                    </div>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-[#1E293B] border border-[#D97706]/60 flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#78350F] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-[#FDE047]" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#FDBA74] truncate">
                      Adubo Safra
                    </div>
                    <div className="text-xs font-mono-num font-bold text-white">
                      x{siloOcc.fertilizerTotal} sacos
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#1E293B] border border-[#334155]">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#86EFAC] mb-1.5">
                  <span>Sacos de Sementes no Silo</span>
                  <span className="font-mono-num">{siloOcc.seedsTotal} un.</span>
                </div>
                {seedEntries.length > 0 ? (
                  <div className="grid grid-cols-2 gap-1.5">
                    {seedEntries.map((cId) => (
                      <div
                        key={cId}
                        className="px-2 py-1 rounded-lg bg-[#0F172A] border border-[#1E293B] flex items-center justify-between gap-1.5"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <CropSprite cropId={cId} progress={100} className="w-4 h-4 shrink-0" />
                          <span className="text-[10px] text-[#E2E8F0] truncate">
                            {CROPS[cId].name.split(' ')[0]}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono-num font-bold text-[#86EFAC]">
                          x{state.seeds[cId]}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-[11px] text-[#94A3B8] italic">
                    Nenhuma semente guardada no Silo.
                  </div>
                )}
              </div>

              <div className="p-2 rounded-xl bg-[#1E293B]/80 border border-[#475569] flex items-center justify-between text-[11px]">
                <span className="text-[#CBD5E1]">Grãos p/ Moinho (Trigo + Milho):</span>
                <span className="font-mono-num font-bold text-[#FDE047]">
                  {state.inventory.wheat || 0} Trigo · {state.inventory.corn || 0} Milho
                </span>
              </div>
            </div>
          </div>

          <div className="px-3.5 py-2 bg-[#1E293B] border-t border-[#334155] text-[10px] text-[#CBD5E1] flex items-center justify-between">
            <span>Aeração Solar Ativa · Conservação 100%</span>
            <span className="font-mono-num">
              Máx Nv.5: {STORAGE_LEVELS[MAX_BARN_LEVEL].siloCapacity} insumos
            </span>
          </div>
        </div>
      </div>

      {/* 2.3 LISTA COMERCIAL DE PRODUTOS PARA VENDA DIRETA OU NA FEIRA DE DOMINGO */}
      <div className="pt-1">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="font-display font-bold text-base text-[#4e2a12] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#9a5d2e]" />
            <span>Balcão de Comércio do Celeiro (Venda Itens para Liberar Espaço)</span>
          </h3>
          <span className="text-xs text-[#5C4738]">
            {isFairDay
              ? '★ Hoje é Domingo de Feira! Todos os produtos com bônus especial!'
              : `Próxima Grande Feira Semanal no Dia ${Math.ceil(state.day / 7) * 7}`}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {(Object.keys(PRODUCTS) as ProductId[]).map((prodId) => {
            const prod = PRODUCTS[prodId];
            const count = state.inventory[prodId] || 0;
            const mult = state.marketMultipliers[prodId] || 1;
            const commerceBonus = 1 + (state.farmerSkills?.commerce || 0) * 0.08;
            const unitPrice = Math.round(prod.baseSellPrice * mult * commerceBonus);
            const isHigh = mult >= 1.15;
            const isLow = mult <= 0.9;
            const storedInSilo = prodId === 'animal_feed';
            const qEntry = state.qualityStock?.[prodId] || { silver: 0, gold: 0 };
            const goldCnt = Math.min(count, qEntry.gold);
            const silverCnt = Math.min(Math.max(0, count - goldCnt), qEntry.silver);
            const normalCnt = Math.max(0, count - goldCnt - silverCnt);
            const totalBatchValue = Math.round(
              normalCnt * unitPrice +
                silverCnt * unitPrice * 1.35 +
                goldCnt * unitPrice * 1.8
            );

            return (
              <div
                key={prod.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  count > 0
                    ? 'bg-white border-[#E2D6C3]'
                    : 'bg-[#F5EFE4]/60 border-[#E5DAC8] opacity-65'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl bg-[#F5EFE4] flex items-center justify-center shrink-0">
                    <ProductIcon productId={prod.id} className="w-9 h-9" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="font-bold text-sm text-[#2C2219] truncate">
                        {prod.name}
                      </h4>
                      <span className="text-xs font-mono-num font-bold text-[#3B2818]">
                        x{count}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          storedInSilo
                            ? 'bg-[#E0F2FE] text-[#0369A1]'
                            : 'bg-[#FEF3C7] text-[#92400E]'
                        }`}
                      >
                        {storedInSilo ? 'Silo' : 'Celeiro'}
                      </span>
                      {goldCnt > 0 && (
                        <span
                          className="px-1.5 py-0.5 rounded bg-[#FEF08A] border border-[#CA8A04] text-[#854D0E] text-[9px] font-mono-num font-bold"
                          title="Qualidade 3 Estrelas Ouro: rende +80% moedas na venda!"
                        >
                          ★★★ {goldCnt} (+80%)
                        </span>
                      )}
                      {silverCnt > 0 && (
                        <span
                          className="px-1.5 py-0.5 rounded bg-[#E2E8F0] border border-[#64748B] text-[#1E293B] text-[9px] font-mono-num font-bold"
                          title="Qualidade 2 Estrelas Prata: rende +35% moedas na venda!"
                        >
                          ★★ {silverCnt} (+35%)
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs font-mono-num">
                      <span className="font-bold text-[#2E7D32]">${unitPrice}/un base</span>
                      {isHigh && (
                        <span className="inline-flex items-center gap-0.5 text-[#15803D] font-semibold">
                          <TrendingUp className="w-3.5 h-3.5" /> Alta ({Math.round(mult * 100)}%)
                        </span>
                      )}
                      {isLow && (
                        <span className="inline-flex items-center gap-0.5 text-[#B45309]">
                          <TrendingDown className="w-3.5 h-3.5" /> Baixa ({Math.round(mult * 100)}%)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onSellProduct(prod.id, 1)}
                    disabled={count < 1}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#EFE5D4] text-[#3B2818] hover:bg-[#E2D3BC] disabled:opacity-40 cursor-pointer"
                  >
                    Vender 1
                  </button>
                  <button
                    onClick={() => onSellProduct(prod.id, 'all')}
                    disabled={count < 1}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Tudo (${totalBatchValue})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
