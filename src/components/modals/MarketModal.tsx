import React, { useState } from 'react';
import {
  ANIMAL_PENS,
  AnimalType,
  CROPS,
  CropId,
  GROVE_DEFS,
  GameState,
  GroveType,
  LOT_PRICES,
  MAX_BARN_LEVEL,
  PRODUCTS,
  SCARECROW_PRICE,
  SICKLE_PRICES,
  STORAGE_LEVELS,
  TRACTOR_PRICES,
  WATERING_CAN_PRICES,
  getSiloOccupancy,
  getStorageLevelDef,
} from '../../types';
import { getCalendarInfo } from '../../initialState';
import { AnimalSprite, CropSprite, ProductIcon, TractorSprite } from '../Sprites';
import { Check, Lock, ShieldCheck, Wheat } from 'lucide-react';

interface MarketModalProps {
  state: GameState;
  onBuySeed: (cropId: CropId, amount: number) => void;
  onBuyFertilizer: (amount: number) => void;
  onBuyFeed: (amount: number) => void;
  onUpgradeTool: (type: 'wateringCan' | 'sickle' | 'tractor' | 'barn' | 'lot' | 'scarecrow') => void;
  onUnlockAnimalPen: (type: AnimalType) => void;
  onBuyAnimal: (type: AnimalType) => void;
  onUnlockOrUpgradeGrove: (groveType: GroveType) => void;
  onCollectGrove: (groveType: GroveType) => void;
}

export const MarketModal: React.FC<MarketModalProps> = ({
  state,
  onBuySeed,
  onBuyFertilizer,
  onBuyFeed,
  onUpgradeTool,
  onUnlockAnimalPen,
  onBuyAnimal,
  onUnlockOrUpgradeGrove,
  onCollectGrove,
}) => {
  const [marketCategory, setMarketCategory] = useState<
    'seeds' | 'tools' | 'animals' | 'expansion'
  >('seeds');

  const storageDef = getStorageLevelDef(state.barnLevel);
  const nextStorageDef =
    state.barnLevel < MAX_BARN_LEVEL ? STORAGE_LEVELS[state.barnLevel + 1] : null;
  const siloOcc = getSiloOccupancy(state);
  const siloFreeSpace = Math.max(0, storageDef.siloCapacity - siloOcc.total);
  const siloFillPct = Math.min(
    100,
    Math.round((siloOcc.total / Math.max(1, storageDef.siloCapacity)) * 100)
  );

  return (
    <div className="space-y-5">
      {/* Sub-abas da Loja */}
      <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#EFE5D4] rounded-xl w-fit">
        <button
          onClick={() => setMarketCategory('seeds')}
          className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            marketCategory === 'seeds'
              ? 'bg-[#3B2818] text-[#FAF6EE] shadow-xs'
              : 'text-[#5C4738] hover:text-[#2C2219]'
          }`}
        >
          Sementes & Insumos
        </button>
        <button
          onClick={() => setMarketCategory('tools')}
          className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            marketCategory === 'tools'
              ? 'bg-[#3B2818] text-[#FAF6EE] shadow-xs'
              : 'text-[#5C4738] hover:text-[#2C2219]'
          }`}
        >
          Ferramentas & Trator
        </button>
        <button
          onClick={() => setMarketCategory('animals')}
          className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            marketCategory === 'animals'
              ? 'bg-[#3B2818] text-[#FAF6EE] shadow-xs'
              : 'text-[#5C4738] hover:text-[#2C2219]'
          }`}
        >
          Animais & Currais
        </button>
        <button
          onClick={() => setMarketCategory('expansion')}
          className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            marketCategory === 'expansion'
              ? 'bg-[#3B2818] text-[#FAF6EE] shadow-xs'
              : 'text-[#5C4738] hover:text-[#2C2219]'
          }`}
        >
          Expansão & Silo
        </button>
      </div>

      {/* Sub-aba: Sementes & Insumos */}
      {marketCategory === 'seeds' && (
        <div className="space-y-5">
          {/* Barra de Capacidade Limitada do Silo para Sementes, Ração e Adubo */}
          <div className="p-3.5 rounded-xl bg-[#EFE5D4] border-2 border-[#C8B294] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Wheat className="w-5 h-5 text-[#B45309]" />
              <div>
                <div className="text-xs md:text-sm font-bold text-[#2C2219]">
                  Capacidade do Silo (Nível {state.barnLevel}/{MAX_BARN_LEVEL}):{' '}
                  <span className="font-mono-num text-[#9A3412]">
                    {siloOcc.total} / {storageDef.siloCapacity} insumos
                  </span>
                </div>
                <div className="text-[11px] text-[#5C4738]">
                  Sementes ({siloOcc.seedsTotal}) + Ração ({siloOcc.feedTotal}) + Adubo (
                  {siloOcc.fertilizerTotal}) · Espaço livre: <strong>{siloFreeSpace}</strong>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-28 h-2.5 bg-[#D8C5AA] rounded-full overflow-hidden border border-[#8A5026]">
                <div
                  className={`h-full transition-all ${
                    siloFillPct >= 95
                      ? 'bg-[#DC2626]'
                      : siloFillPct >= 75
                      ? 'bg-[#D97706]'
                      : 'bg-[#2E7D32]'
                  }`}
                  style={{ width: `${siloFillPct}%` }}
                />
              </div>
              {siloFreeSpace === 0 && (
                <button
                  onClick={() => setMarketCategory('expansion')}
                  className="px-2.5 py-1 rounded-lg bg-[#B45309] text-white text-[11px] font-bold cursor-pointer"
                >
                  Silo Cheio! Expandir
                </button>
              )}
            </div>
          </div>

          {/* Banner de Estação do Ano & Rotação de Culturas */}
          {(() => {
            const cal = getCalendarInfo(state.day);
            return (
              <div className="p-3.5 rounded-xl bg-[#ECFDF5] border-2 border-[#86EFAC] flex flex-wrap items-center justify-between gap-2 text-xs text-[#14532D]">
                <div>
                  <strong>Estação Atual: {cal.seasonName}</strong> — Sementes com selo{' '}
                  <span className="px-1.5 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] font-bold">
                    ★ Safra da Estação
                  </span>{' '}
                  têm maior chance de colher <strong>★★ Prata (+35%)</strong> ou{' '}
                  <strong>★★★ Ouro (+80%)</strong>!
                </div>
                <div className="font-semibold text-[#15803D]">
                  ♻ Dica: Alternar culturas diferentes no mesmo canteiro faz Rotação de Safra (+12% Fertilidade)!
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(Object.keys(CROPS) as CropId[]).map((cropId) => {
              const crop = CROPS[cropId];
              const isLocked = state.level < crop.unlockLevel;
              const currentStock = state.seeds[cropId] || 0;
              const marketMult = state.marketMultipliers[cropId] || 1;
              const currentSellPrice = Math.round(crop.baseSellPrice * marketMult);
              const currentSeason = getCalendarInfo(state.day).seasonName;
              const isFavoredSeason = crop.favoredSeasons.includes(currentSeason);

              return (
                <div
                  key={crop.id}
                  className={`flex flex-col justify-between p-4 rounded-xl border transition-all ${
                    isLocked
                      ? 'bg-[#F3ECE1]/70 border-[#E2D6C3] opacity-65'
                      : isFavoredSeason
                      ? 'bg-white border-2 border-[#16A34A] shadow-xs'
                      : 'bg-white border-[#E2D6C3]'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-14 h-14 rounded-xl bg-[#F5EFE4] flex items-center justify-center shrink-0">
                      <CropSprite cropId={crop.id} progress={100} className="w-11 h-11" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="font-bold text-base text-[#2C2219] truncate">
                            {crop.name}
                          </h3>
                          {isFavoredSeason && (
                            <span className="px-1.5 py-0.5 rounded bg-[#DCFCE7] border border-[#16A34A] text-[#14532D] font-bold text-[10px] whitespace-nowrap">
                              ★ Estação
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono-num text-[#6E5644] shrink-0">
                          No Silo: {currentStock}
                        </span>
                      </div>
                      <p className="text-xs text-[#6E5644] mt-0.5 line-clamp-2">
                        {crop.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs text-[#5C4738] font-mono-num">
                        <span>
                          Ciclo: {crop.growthDays} {crop.growthDays === 1 ? 'dia' : 'dias'}
                          {crop.regrowDays ? ` (contínua: +${crop.regrowDays}d)` : ''}
                        </span>
                        <span>·</span>
                        <span>Venda: ${currentSellPrice}</span>
                        <span>·</span>
                        <span className="text-[#92400E] font-semibold">
                          Estações: {crop.favoredSeasons.join(' / ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#F0E7D8]">
                    {isLocked ? (
                      <span className="text-xs font-semibold text-[#9A3412]">
                        Desbloqueia no Nível {crop.unlockLevel} da Fazenda
                      </span>
                    ) : (
                      <>
                        <span className="text-sm font-mono-num font-bold text-[#3B2818]">
                          ${crop.seedPrice} / semente
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onBuySeed(crop.id, 1)}
                            disabled={state.coins < crop.seedPrice || siloFreeSpace < 1}
                            title={
                              siloFreeSpace < 1
                                ? 'Silo cheio! Plante sementes ou expanda o Silo.'
                                : undefined
                            }
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {siloFreeSpace < 1 ? 'Silo Cheio' : `Comprar +1 ($${crop.seedPrice})`}
                          </button>
                          <button
                            onClick={() => onBuySeed(crop.id, 5)}
                            disabled={state.coins < crop.seedPrice * 5 || siloFreeSpace < 5}
                            title={
                              siloFreeSpace < 5
                                ? `Espaço insuficiente no Silo (livre: ${siloFreeSpace})`
                                : undefined
                            }
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#3B2818] text-[#FAF6EE] hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            +5 (${crop.seedPrice * 5})
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Insumos Rápidos: Fertilizante & Ração (Limitados pelo Silo!) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-sm text-[#2C2219]">
                  Adubo Super Safra (No Silo: {state.fertilizerStock})
                </h4>
                <p className="text-xs text-[#6E5644] mt-0.5">
                  Acelera o crescimento noturno em +25%, restaura +20% de solo e garante +1 unidade extra na colheita.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onBuyFertilizer(3)}
                  disabled={state.coins < 45 || siloFreeSpace < 1}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  {siloFreeSpace < 1 ? 'Silo Cheio' : '+3 Adubos ($45)'}
                </button>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex items-center justify-between gap-4">
              <div>
                <h4 className="font-bold text-sm text-[#2C2219]">
                  Ração Nutritiva (No Silo: {state.inventory.animal_feed})
                </h4>
                <p className="text-xs text-[#6E5644] mt-0.5">
                  Alimento para Galinhas, Vacas, Ovelhas e Porcos. Armazenada na torre do Silo.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onBuyFeed(5)}
                  disabled={state.coins < 60 || siloFreeSpace < 1}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  {siloFreeSpace < 1 ? 'Silo Cheio' : '+5 Rações ($60)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sub-aba: Ferramentas & Trator */}
      {marketCategory === 'tools' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Regador */}
          <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono-num text-[#0284C7] font-semibold">
                  Nível Atual: {state.wateringCanLevel}/3
                </span>
              </div>
              <h3 className="text-base font-bold text-[#2C2219] mt-1">
                {state.wateringCanLevel === 1 && 'Regador de Ferro (Linha 1x3)'}
                {state.wateringCanLevel === 2 && 'Aspersor Dourado (Área 3x3)'}
                {state.wateringCanLevel >= 3 && 'Aspersor Dourado 3x3 (Máximo)'}
              </h3>
              <p className="text-xs text-[#6E5644] mt-1.5">
                {state.wateringCanLevel === 1 &&
                  'Permite regar 3 canteiros adjacentes de uma só vez ao clicar ou arrastar.'}
                {state.wateringCanLevel === 2 &&
                  'Irriga um bloco inteiro de 9 canteiros (3x3) instantaneamente!'}
                {state.wateringCanLevel >= 3 &&
                  'Você já possui o sistema manual de irrigação mais avançado da região.'}
              </p>
            </div>
            <div className="mt-5 pt-3 border-t border-[#F0E7D8]">
              {state.wateringCanLevel < 3 ? (
                <button
                  onClick={() => onUpgradeTool('wateringCan')}
                  disabled={state.coins < WATERING_CAN_PRICES[state.wateringCanLevel]}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#0284C7] text-white hover:bg-[#0369A1] disabled:opacity-40 cursor-pointer"
                >
                  Melhorar Regador (${WATERING_CAN_PRICES[state.wateringCanLevel]})
                </button>
              ) : (
                <span className="block text-center text-xs font-semibold text-[#15803D]">
                  Melhoria Concluída
                </span>
              )}
            </div>
          </div>

          {/* Foice / Colheita */}
          <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between">
            <div>
              <span className="text-xs font-mono-num text-[#D97706] font-semibold">
                Nível Atual: {state.sickleLevel}/3
              </span>
              <h3 className="text-base font-bold text-[#2C2219] mt-1">
                {state.sickleLevel === 1 && 'Foice de Aço Temperado'}
                {state.sickleLevel === 2 && 'Colheitadeira Manual Mestre'}
                {state.sickleLevel >= 3 && 'Colheitadeira Mestre (Máximo)'}
              </h3>
              <p className="text-xs text-[#6E5644] mt-1.5">
                {state.sickleLevel === 1 &&
                  'Concede 40% de chance de colher +1 unidade extra em qualquer canteiro.'}
                {state.sickleLevel === 2 &&
                  'Garante +1 unidade extra em 100% das colheitas manuais e de trator!'}
                {state.sickleLevel >= 3 &&
                  'Rendimento máximo ativado em todas as colheitas da fazenda.'}
              </p>
            </div>
            <div className="mt-5 pt-3 border-t border-[#F0E7D8]">
              {state.sickleLevel < 3 ? (
                <button
                  onClick={() => onUpgradeTool('sickle')}
                  disabled={state.coins < SICKLE_PRICES[state.sickleLevel]}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-40 cursor-pointer"
                >
                  Melhorar Foice (${SICKLE_PRICES[state.sickleLevel]})
                </button>
              ) : (
                <span className="block text-center text-xs font-semibold text-[#15803D]">
                  Melhoria Concluída
                </span>
              )}
            </div>
          </div>

          {/* Trator Agrícola */}
          <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono-num text-[#DC2626] font-semibold">
                  Nível do Trator: {state.tractorLevel}/3
                </span>
                <TractorSprite className="w-9 h-9" />
              </div>
              <h3 className="text-base font-bold text-[#2C2219] mt-1">
                {state.tractorLevel === 0 && 'Comprar Trator Agrícola 1x3'}
                {state.tractorLevel === 1 && 'Super Trator Cabin 3x3'}
                {state.tractorLevel === 2 && 'Trator Turbo GPS (Lote Inteiro)'}
                {state.tractorLevel >= 3 && 'Frota Turbo GPS (Máximo)'}
              </h3>
              <p className="text-xs text-[#6E5644] mt-1.5">
                {state.tractorLevel === 0 &&
                  'Colhe, replanta a semente selecionada e já deixa regado em fileiras de 3 canteiros de uma só vez!'}
                {state.tractorLevel === 1 &&
                  'Opera em área 3x3 (9 canteiros simultâneos): colhe, planta e irriga num único clique.'}
                {state.tractorLevel === 2 &&
                  'Passa o trator em todos os canteiros desbloqueados da fazenda com 1 clique!'}
                {state.tractorLevel >= 3 &&
                  'Seu trator opera com capacidade total em toda a fazenda.'}
              </p>
            </div>
            <div className="mt-5 pt-3 border-t border-[#F0E7D8]">
              {state.tractorLevel < 3 ? (
                <button
                  onClick={() => onUpgradeTool('tractor')}
                  disabled={state.coins < TRACTOR_PRICES[state.tractorLevel]}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:opacity-40 cursor-pointer"
                >
                  {state.tractorLevel === 0 ? 'Comprar Trator' : 'Evoluir Trator'} ($
                  {TRACTOR_PRICES[state.tractorLevel]})
                </button>
              ) : (
                <span className="block text-center text-xs font-semibold text-[#15803D]">
                  Trator no Nível Máximo
                </span>
              )}
            </div>
          </div>

          {/* Espantalho Guardião */}
          {(() => {
            const hasScarecrow = Boolean(
              state.hasScarecrow || state.dynamicEvents?.hasScarecrow
            );
            const activeCrowsCount = state.dynamicEvents?.crows?.length || 0;
            return (
              <div
                className={`md:col-span-3 p-5 rounded-xl border-2 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                  hasScarecrow
                    ? 'bg-[#ECFDF5] border-[#16A34A]'
                    : 'bg-[#FEF3C7] border-[#D97706]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border-2 ${
                      hasScarecrow
                        ? 'bg-[#DCFCE7] border-[#16A34A] text-[#15803D]'
                        : 'bg-[#FDE68A] border-[#B45309] text-[#92400E]'
                    }`}
                  >
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          hasScarecrow
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-[#B45309] text-[#FEF3C7]'
                        }`}
                      >
                        {hasScarecrow
                          ? 'Lavoura 100% Protegida'
                          : 'Ameaça Inicial: Corvos na Lavoura'}
                      </span>
                      {!hasScarecrow && activeCrowsCount > 0 && (
                        <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white text-[10px] font-bold">
                          ! {activeCrowsCount} Corvo(s) bicando agora
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-[#2C2219] mt-1">
                      Espantalho Guardião do Vale
                    </h3>
                    <p className="text-xs text-[#5C4738] mt-0.5 max-w-2xl">
                      {hasScarecrow
                        ? 'Seu Espantalho Guardião está instalado ao lado da horta! Todos os corvos foram expulsos para sempre e suas plantações crescem em segurança.'
                        : 'No início do jogo, corvos pousam nos canteiros e bicam a safra se não forem espantados em 18s. Compre o Espantalho Guardião para expulsar imediatamente todos os corvos e impedir que voltem!'}
                    </p>
                  </div>
                </div>

                <div className="w-full md:w-auto shrink-0">
                  {!hasScarecrow ? (
                    <button
                      onClick={() => onUpgradeTool('scarecrow')}
                      disabled={state.coins < SCARECROW_PRICE}
                      className="w-full md:w-auto py-2.5 px-5 rounded-xl text-xs font-bold bg-[#B45309] text-white hover:bg-[#92400E] disabled:opacity-40 cursor-pointer whitespace-nowrap shadow-xs"
                    >
                      Comprar Espantalho (${SCARECROW_PRICE})
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-[#16A34A] text-xs font-bold text-[#15803D]">
                      <Check className="w-4 h-4" />
                      <span>Instalado · Corvos Expulsos</span>
                    </span>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Sub-aba: Animais & Currais */}
      {marketCategory === 'animals' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(Object.keys(ANIMAL_PENS) as AnimalType[]).map((animalId) => {
            const def = ANIMAL_PENS[animalId];
            const pen = state.animalPens[animalId];
            const isLockedLevel = state.level < def.unlockLevel;

            return (
              <div
                key={def.id}
                className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between"
              >
                <div className="flex items-start gap-3.5">
                  <div className="w-14 h-14 rounded-xl bg-[#F5EFE4] flex items-center justify-center shrink-0">
                    <AnimalSprite type={def.id} className="w-12 h-12" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-base text-[#2C2219]">
                        {def.buildingName} ({def.name})
                      </h3>
                      <span className="text-xs font-mono-num font-semibold text-[#5C4738]">
                        {pen.unlocked
                          ? `${pen.count}/${def.maxCapacity} animais`
                          : 'Não construído'}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5644] mt-1">{def.description}</p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-[#5C4738] font-mono-num">
                      <span>Produto: {def.productName}</span>
                      <span>·</span>
                      <span>Ciclo: {def.cycleHours}h do relógio</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#F0E7D8] flex items-center justify-between">
                  {isLockedLevel ? (
                    <span className="text-xs font-semibold text-[#9A3412]">
                      Requer Nível {def.unlockLevel} da Fazenda
                    </span>
                  ) : !pen.unlocked ? (
                    <button
                      onClick={() => onUnlockAnimalPen(def.id)}
                      disabled={state.coins < def.buildPrice}
                      className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-[#3B2818] text-white hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer"
                    >
                      Construir {def.buildingName} (${def.buildPrice})
                    </button>
                  ) : pen.count < def.maxCapacity ? (
                    <button
                      onClick={() => onBuyAnimal(def.id)}
                      disabled={state.coins < def.animalPrice}
                      className="w-full py-2 px-4 rounded-lg text-xs font-semibold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                    >
                      Comprar +1 {def.name} (${def.animalPrice})
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-[#15803D]">
                      Capacidade Máxima Atingida ({def.maxCapacity}/{def.maxCapacity})
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-aba: Expansão & Silo */}
      {marketCategory === 'expansion' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between">
              <div>
                <span className="text-xs font-mono-num text-[#2E7D32] font-semibold">
                  Lotes Ativos: {state.unlockedLots}/4 ({state.unlockedLots * 9} canteiros)
                </span>
                <h3 className="text-base font-bold text-[#2C2219] mt-1">
                  Expandir Lavoura (+9 Canteiros Férteis)
                </h3>
                <p className="text-xs text-[#6E5644] mt-1.5">
                  Adquire o próximo lote de terra arável ao redor da horta principal (limite máximo realista de 4 lotes / 36 canteiros).
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#F0E7D8]">
                {state.unlockedLots < 4 ? (
                  <button
                    onClick={() => onUpgradeTool('lot')}
                    disabled={state.coins < LOT_PRICES[state.unlockedLots]}
                    className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                  >
                    Comprar Lote #{state.unlockedLots + 1} (${LOT_PRICES[state.unlockedLots]})
                  </button>
                ) : (
                  <span className="block text-center text-xs font-semibold text-[#15803D]">
                    Expansão Máxima de Lavoura (36/36 Canteiros)
                  </span>
                )}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between">
              <div>
                <span className="text-xs font-mono-num text-[#B45309] font-semibold">
                  Nível Atual: {state.barnLevel}/{MAX_BARN_LEVEL} · {storageDef.name}
                </span>
                <h3 className="text-base font-bold text-[#2C2219] mt-1">
                  {nextStorageDef
                    ? `Evoluir para ${nextStorageDef.name}`
                    : 'Complexo Celeiro & Silo no Nível Máximo!'}
                </h3>
                <p className="text-xs text-[#6E5644] mt-1.5">
                  {nextStorageDef
                    ? `${nextStorageDef.architectureDesc} Aumenta Celeiro (${storageDef.barnCapacity} → ${nextStorageDef.barnCapacity}) e Silo (${storageDef.siloCapacity} → ${nextStorageDef.siloCapacity}).`
                    : 'Você atingiu o limite físico máximo da fazenda (Celeiro: 230 produtos | Silo: 165 insumos).'}
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-[#F0E7D8]">
                {nextStorageDef ? (
                  state.level < nextStorageDef.unlockFarmLevel ? (
                    <span className="block text-center text-xs font-semibold text-[#9A3412]">
                      Requer Nível {nextStorageDef.unlockFarmLevel} da Fazenda
                    </span>
                  ) : (
                    <button
                      onClick={() => onUpgradeTool('barn')}
                      disabled={state.coins < nextStorageDef.upgradeCost}
                      className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#B45309] text-white hover:bg-[#92400E] disabled:opacity-40 cursor-pointer"
                    >
                      Expandir para Nível {nextStorageDef.level}/{MAX_BARN_LEVEL} ($
                      {nextStorageDef.upgradeCost})
                    </button>
                  )
                ) : (
                  <span className="block text-center text-xs font-semibold text-[#15803D]">
                    ★ Expansão Máxima Atingida (Nível 5/5)
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* NOVAS CONSTRUÇÕES NO MAPA: POMAR DE MACIEIRAS & APIÁRIO REAL */}
          <div className="p-4 rounded-xl bg-[#FAF5EC] border-2 border-[#D4B074] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-display font-bold text-sm text-[#4e2a12]">
                Novas Construções Especiais no Mapa (Bosque Oeste: Pomar & Apiário)
              </h4>
              <span className="text-[11px] font-semibold text-[#15803D]">
                Produzem continuamente sem precisar replantar + Bônus Passivo na Lavoura!
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(['orchard', 'apiary'] as GroveType[]).map((gType) => {
                const gDef = GROVE_DEFS[gType];
                const grove = state.groves?.[gType] || {
                  id: gType,
                  unlocked: false,
                  level: 1,
                  progress: 0,
                  readyProducts: 0,
                };
                const isLockedLvl = state.level < gDef.unlockLevel;
                const nextCost = !grove.unlocked
                  ? gDef.buildPrice
                  : grove.level < gDef.maxLevel
                  ? gDef.upgradePrices[grove.level]
                  : 0;

                return (
                  <div
                    key={gType}
                    className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-12 h-12 rounded-xl bg-[#F5EFE4] flex items-center justify-center shrink-0">
                        <ProductIcon productId={gDef.productId} className="w-9 h-9" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="font-bold text-sm text-[#2C2219]">{gDef.name}</h5>
                          <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-mono-num font-bold text-[10px]">
                            {grove.unlocked ? `Nv.${grove.level}/${gDef.maxLevel}` : 'Bloqueado'}
                          </span>
                        </div>
                        <p className="text-xs text-[#6E5644] mt-1">{gDef.description}</p>
                        <div className="text-[11px] font-semibold text-[#15803D] mt-1">
                          ★ {gDef.passiveBonusText}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F0E7D8]">
                      {isLockedLvl ? (
                        <span className="text-xs font-semibold text-[#9A3412]">
                          Requer Nível {gDef.unlockLevel} da Fazenda
                        </span>
                      ) : !grove.unlocked ? (
                        <button
                          onClick={() => onUnlockOrUpgradeGrove(gType)}
                          disabled={state.coins < gDef.buildPrice}
                          className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                        >
                          Construir no Mapa (${gDef.buildPrice})
                        </button>
                      ) : (
                        <>
                          {grove.readyProducts > 0 ? (
                            <button
                              onClick={() => onCollectGrove(gType)}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] cursor-pointer"
                            >
                              Colher {grove.readyProducts}x {PRODUCTS[gDef.productId].name}
                            </button>
                          ) : (
                            <span className="text-xs font-mono-num text-[#5C4738]">
                              Produzindo: {Math.floor(grove.progress)}%
                            </span>
                          )}
                          {grove.level < gDef.maxLevel ? (
                            <button
                              onClick={() => onUnlockOrUpgradeGrove(gType)}
                              disabled={state.coins < nextCost}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#3B2818] text-white hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer"
                            >
                              Evoluir Nv.{grove.level + 1} (${nextCost})
                            </button>
                          ) : (
                            <span className="text-xs font-bold text-[#15803D]">
                              Nível Máximo
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tabela Visual dos 5 Níveis de Expansão Realista */}
          <div className="p-4 rounded-xl bg-[#FAF5EC] border border-[#E2D6C3]">
            <div className="text-xs font-bold text-[#4e2a12] mb-2.5 flex items-center justify-between">
              <span>Plano de Expansão Finita do Celeiro & Silo (5 Níveis — Sem Estoque Infinito)</span>
              <span className="font-mono-num text-[#9A3412]">
                Limite Máximo: 230 Produtos / 165 Insumos
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {([1, 2, 3, 4, 5] as const).map((lvl) => {
                const def = STORAGE_LEVELS[lvl];
                const isCurrent = state.barnLevel === lvl;
                const isReached = state.barnLevel >= lvl;
                return (
                  <div
                    key={lvl}
                    className={`p-2.5 rounded-lg border text-xs ${
                      isCurrent
                        ? 'bg-[#FEF3C7] border-[#D97706] ring-2 ring-[#D97706]/30'
                        : isReached
                        ? 'bg-[#ECFDF5] border-[#86EFAC]'
                        : 'bg-white/70 border-[#E2D6C3] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-[#3B2818]">
                      <span>Nv.{lvl}{lvl === 5 ? ' MÁX' : ''}</span>
                      {isReached ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      ) : (
                        <Lock className="w-3 h-3 text-[#9A3412]" />
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-[#5C4738] truncate mt-0.5">
                      {def.name}
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-[10px] font-mono-num text-[#6E5644]">
                      <div>Celeiro: <strong>{def.barnCapacity}</strong> un.</div>
                      <div>Silo: <strong>{def.siloCapacity}</strong> un.</div>
                      <div>
                        {lvl === 1 ? 'Inicial' : `Custo: $${def.upgradeCost}`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
