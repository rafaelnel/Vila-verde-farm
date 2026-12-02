import React, { useState } from 'react';
import {
  ANIMAL_PENS,
  AnimalType,
  CRAFTING_COSTS,
  GameState,
  ORE_DEFS,
  OreId,
  OreStock,
  getSprinklerWateredPlotIds,
} from '../types';
import { Building2, Check, Droplets, Hammer, Sparkles, Wrench, X } from 'lucide-react';

interface WorkbenchModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onCraftBasicSprinkler: (plotId: number) => void;
  onCraftGoldSprinkler: (lotIndex: number) => void;
  onCraftAutoFeeder: (animalType: AnimalType) => void;
  onBuildStaffFacility: (facility: 'fieldCabin' | 'commercialOffice') => void;
}

export const WorkbenchModal: React.FC<WorkbenchModalProps> = ({
  isOpen,
  onClose,
  state,
  onCraftBasicSprinkler,
  onCraftGoldSprinkler,
  onCraftAutoFeeder,
  onBuildStaffFacility,
}) => {
  const [selectedBasicPlotId, setSelectedBasicPlotId] = useState<number>(4); // Centro do Lote 1 (3x3)
  const [selectedGoldLot, setSelectedGoldLot] = useState<number>(0);

  if (!isOpen) return null;

  const ores: OreStock = state.ores || { wood: 0, stone: 0, copper: 0, iron: 0, gold: 0 };
  const sprinklers = state.sprinklers || {
    placed: [],
    autoFeeders: { chicken: false, cow: false, sheep: false, pig: false },
  };
  const unlockedBld = state.unlockedBuildings || {
    fieldCabin: false,
    commercialOffice: false,
    workbench: true,
    mineEntrance: true,
    fishingPier: true,
  };

  const coveredPlots = getSprinklerWateredPlotIds(sprinklers);
  const unlockedPlots = state.plots.filter((p) => p.unlocked);
  const validBasicPlot = unlockedPlots.some((p) => p.id === selectedBasicPlotId)
    ? selectedBasicPlotId
    : unlockedPlots[0]?.id ?? 0;

  const canBasic =
    state.coins >= CRAFTING_COSTS.basicSprinkler.coins &&
    ores.copper >= CRAFTING_COSTS.basicSprinkler.copper &&
    ores.iron >= CRAFTING_COSTS.basicSprinkler.iron &&
    !sprinklers.placed.some((sp) => sp.tier === 'basic' && sp.plotId === validBasicPlot);

  const canGold =
    state.coins >= CRAFTING_COSTS.goldSprinkler.coins &&
    ores.iron >= CRAFTING_COSTS.goldSprinkler.iron &&
    ores.gold >= CRAFTING_COSTS.goldSprinkler.gold &&
    selectedGoldLot < state.unlockedLots &&
    !sprinklers.placed.some((sp) => sp.tier === 'gold' && sp.lotIndex === selectedGoldLot);

  const canAutoFeederCost =
    state.coins >= CRAFTING_COSTS.autoFeeder.coins &&
    ores.iron >= CRAFTING_COSTS.autoFeeder.iron &&
    ores.wood >= CRAFTING_COSTS.autoFeeder.wood;

  const canFieldCabin =
    !unlockedBld.fieldCabin &&
    state.coins >= CRAFTING_COSTS.fieldCabin.coins &&
    ores.copper >= CRAFTING_COSTS.fieldCabin.copper &&
    ores.iron >= CRAFTING_COSTS.fieldCabin.iron &&
    ores.stone >= CRAFTING_COSTS.fieldCabin.stone;

  const canCommercialOffice =
    !unlockedBld.commercialOffice &&
    state.coins >= CRAFTING_COSTS.commercialOffice.coins &&
    ores.gold >= CRAFTING_COSTS.commercialOffice.gold &&
    ores.iron >= CRAFTING_COSTS.commercialOffice.iron &&
    ores.wood >= CRAFTING_COSTS.commercialOffice.wood;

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
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#9a3412] border-b-2 border-[#451a03] text-white">
          <div className="flex items-center gap-3">
            <Wrench className="w-6 h-6 text-[#fde047]" />
            <div>
              <h2 className="text-lg md:text-xl font-display font-bold text-[#fef3c7]">
                Oficina de Automação & Estruturas
              </h2>
              <p className="text-[11px] text-[#fed7aa]">
                Fabrique Aspersores, Auto-Alimentadores e Alojamentos usando Moedas + Minérios da Mina!
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-white hover:bg-[#7c2d12] cursor-pointer"
            aria-label="Fechar Oficina"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#faf6ee]">
          {/* Barra de Recursos da Mina */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#efe5d4] border border-[#c8b294] text-xs font-mono-num font-bold">
            <span className="text-[#92400e]">Moedas: ${state.coins.toLocaleString('pt-BR')}</span>
            <div className="flex flex-wrap items-center gap-2">
              {(['wood', 'stone', 'copper', 'iron', 'gold'] as OreId[]).map((oId) => (
                <span
                  key={oId}
                  className="px-2 py-0.5 rounded bg-white border border-[#d6c7b2] text-[#3b2818]"
                >
                  {ORE_DEFS[oId].name.split(' ').pop()}: {ores[oId] || 0}
                </span>
              ))}
            </div>
          </div>

          {/* 1. ASPERSORES AUTOMÁTICOS (06:00) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Aspersor Básico */}
            <div className="p-4 rounded-xl bg-white border-2 border-[#c2410c] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#ffedd5] text-[#9a3412] text-[10px] font-bold">
                    AUTOMAÇÃO BÁSICA (06:00)
                  </span>
                  <Droplets className="w-5 h-5 text-[#0284c7]" />
                </div>
                <h3 className="font-display font-bold text-base text-[#2c2219] mt-1.5">
                  Aspersor Básico (Cruz de 5 canteiros)
                </h3>
                <p className="text-xs text-[#5c4738] mt-1">
                  Rega automaticamente o canteiro instalado + os <strong>4 canteiros adjacentes</strong> toda manhã às 06:00. Essencial enquanto o Tonho Nv.1 não rega!
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2.5 text-[11px] font-mono-num font-bold">
                  <span className="px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e]">
                    ${CRAFTING_COSTS.basicSprinkler.coins}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#ffedd5] text-[#9a3412]">
                    {ores.copper}/{CRAFTING_COSTS.basicSprinkler.copper} Cobre
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#e2e8f0] text-[#334155]">
                    {ores.iron}/{CRAFTING_COSTS.basicSprinkler.iron} Ferro
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#f0e7d8]">
                <label className="block text-[11px] font-bold text-[#4e2a12]">
                  Escolher Canteiro Central (Cobertos hoje: {coveredPlots.size}/{unlockedPlots.length}):
                </label>
                <select
                  value={validBasicPlot}
                  onChange={(e) => setSelectedBasicPlotId(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#faf6ee] border border-[#d6c7b2] text-xs font-semibold"
                >
                  {unlockedPlots.map((p) => {
                    const localNum = (p.id % 9) + 1;
                    const alreadyHas = sprinklers.placed.some(
                      (sp) => sp.tier === 'basic' && sp.plotId === p.id
                    );
                    return (
                      <option key={p.id} value={p.id}>
                        Lote #{p.lotIndex + 1} · Canteiro {localNum}{' '}
                        {localNum === 5 ? '(Centro — cobre 5 canteiros!)' : ''}
                        {alreadyHas ? ' [Já possui]' : ''}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => onCraftBasicSprinkler(validBasicPlot)}
                  disabled={!canBasic}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#c2410c] hover:bg-[#9a3412] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Fabricar & Instalar Aspersor Básico
                </button>
              </div>
            </div>

            {/* Aspersor de Ouro */}
            <div className="p-4 rounded-xl bg-[#fffdf5] border-2 border-[#ca8a04] flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-[#fef9c3] text-[#854d0e] text-[10px] font-bold">
                    AUTOMAÇÃO DE OURO (06:00)
                  </span>
                  <Sparkles className="w-5 h-5 text-[#ca8a04]" />
                </div>
                <h3 className="font-display font-bold text-base text-[#2c2219] mt-1.5">
                  Aspersor de Ouro (Lote Agrícola Inteiro!)
                </h3>
                <p className="text-xs text-[#5c4738] mt-1">
                  Irriga automaticamente <strong>todo um lote inteiro</strong> de canteiros às 06:00 sem precisar de trabalho manual!
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2.5 text-[11px] font-mono-num font-bold">
                  <span className="px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e]">
                    ${CRAFTING_COSTS.goldSprinkler.coins}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#e2e8f0] text-[#334155]">
                    {ores.iron}/{CRAFTING_COSTS.goldSprinkler.iron} Ferro
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#fef9c3] text-[#854d0e]">
                    {ores.gold}/{CRAFTING_COSTS.goldSprinkler.gold} Ouro
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#f0e7d8]">
                <label className="block text-[11px] font-bold text-[#4e2a12]">
                  Escolher Lote Agrícola para Irrigação Total:
                </label>
                <select
                  value={selectedGoldLot}
                  onChange={(e) => setSelectedGoldLot(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[#faf6ee] border border-[#d6c7b2] text-xs font-semibold"
                >
                  {Array.from({ length: state.unlockedLots }, (_, idx) => {
                    const hasGold = sprinklers.placed.some(
                      (sp) => sp.tier === 'gold' && sp.lotIndex === idx
                    );
                    return (
                      <option key={idx} value={idx}>
                        Lote Agrícola #{idx + 1} (9 canteiros) {hasGold ? '[Já Protegido]' : ''}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => onCraftGoldSprinkler(selectedGoldLot)}
                  disabled={!canGold}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#ca8a04] hover:bg-[#a16207] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                >
                  Fabricar & Instalar Aspersor de Ouro
                </button>
              </div>
            </div>
          </div>

          {/* 2. AUTO-ALIMENTADOR DE CURRAL (FERRO + MADEIRA) */}
          <div className="p-4 rounded-xl bg-white border-2 border-[#475569] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display font-bold text-base text-[#1e293b] flex items-center gap-2">
                  <Hammer className="w-4 h-4 text-[#475569]" />
                  <span>Auto-Alimentador de Curral (Puxa Ração do Silo às 06:00)</span>
                </h3>
                <p className="text-xs text-[#475569]">
                  Custo por curral: <strong>${CRAFTING_COSTS.autoFeeder.coins}</strong> ·{' '}
                  <strong>{CRAFTING_COSTS.autoFeeder.iron} Ferro</strong> ·{' '}
                  <strong>{CRAFTING_COSTS.autoFeeder.wood} Madeira</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
              {(['chicken', 'cow', 'sheep', 'pig'] as AnimalType[]).map((aId) => {
                const def = ANIMAL_PENS[aId];
                const pen = state.animalPens[aId];
                const installed = Boolean(sprinklers.autoFeeders[aId]);
                return (
                  <div
                    key={aId}
                    className={`p-3 rounded-xl border flex flex-col justify-between gap-2 ${
                      installed
                        ? 'bg-[#ecfdf5] border-[#16a34a]'
                        : 'bg-[#faf6ee] border-[#d6c7b2]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold text-[#2c2219]">{def.buildingName}</div>
                      <div className="text-[10px] text-[#6e5644]">
                        {installed
                          ? 'Auto-Alimentador Ativo!'
                          : pen.unlocked
                          ? `${pen.count} animal(is)`
                          : 'Curral não construído'}
                      </div>
                    </div>
                    {installed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#15803d]">
                        <Check className="w-3.5 h-3.5" /> Instalado
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onCraftAutoFeeder(aId)}
                        disabled={!pen.unlocked || !canAutoFeederCost}
                        className="w-full py-1.5 px-2.5 rounded-lg bg-[#334155] hover:bg-[#1e293b] text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                      >
                        Instalar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. ALOJAMENTOS & ESTRUTURAS PARA DESBLOQUEAR FUNCIONÁRIOS */}
          <div className="p-4 rounded-xl bg-[#fffdf7] border-2 border-[#d4b074] space-y-3">
            <h3 className="font-display font-bold text-base text-[#4e2a12] flex items-center gap-2">
              <Building2 className="w-5 h-5 text-[#d97706]" />
              <span>Infraestrutura para Funcionários (Exigida na Aba Equipe)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Cabana do Campo (Tonho) */}
              <div className="p-4 rounded-xl bg-white border border-[#e2d6c3] flex flex-col justify-between gap-3">
                <div>
                  <h4 className="font-bold text-sm text-[#2c2219]">
                    Cabana do Campo (Alojamento do Tonho)
                  </h4>
                  <p className="text-xs text-[#6e5644] mt-0.5">
                    Pré-requisito estrutural para contratar o Tonho Lavrador (junto com 60 colheitas manuais).
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2 text-[11px] font-mono-num font-bold">
                    <span className="px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e]">
                      ${CRAFTING_COSTS.fieldCabin.coins}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#ffedd5] text-[#9a3412]">
                      {ores.copper}/{CRAFTING_COSTS.fieldCabin.copper} Cobre
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#e2e8f0] text-[#334155]">
                      {ores.iron}/{CRAFTING_COSTS.fieldCabin.iron} Ferro
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#f1f5f9] text-[#475569]">
                      {ores.stone}/{CRAFTING_COSTS.fieldCabin.stone} Pedra
                    </span>
                  </div>
                </div>
                {unlockedBld.fieldCabin ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803d]">
                    <Check className="w-4 h-4" /> Cabana do Campo Construída!
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onBuildStaffFacility('fieldCabin')}
                    disabled={!canFieldCabin}
                    className="w-full py-2 px-4 rounded-xl bg-[#2e7d32] hover:bg-[#1b5e20] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Construir Cabana do Campo
                  </button>
                )}
              </div>

              {/* Escritório Comercial (Dona Benta) */}
              <div className="p-4 rounded-xl bg-white border border-[#e2d6c3] flex flex-col justify-between gap-3">
                <div>
                  <h4 className="font-bold text-sm text-[#2c2219]">
                    Escritório Comercial (Para Dona Benta)
                  </h4>
                  <p className="text-xs text-[#6e5644] mt-0.5">
                    Pré-requisito estrutural para contratar Dona Benta (junto com 10 Contratos VIP Semanais).
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2 text-[11px] font-mono-num font-bold">
                    <span className="px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e]">
                      ${CRAFTING_COSTS.commercialOffice.coins}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#fef9c3] text-[#854d0e]">
                      {ores.gold}/{CRAFTING_COSTS.commercialOffice.gold} Ouro
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#e2e8f0] text-[#334155]">
                      {ores.iron}/{CRAFTING_COSTS.commercialOffice.iron} Ferro
                    </span>
                    <span className="px-2 py-0.5 rounded bg-[#efe5d4] text-[#5c4738]">
                      {ores.wood}/{CRAFTING_COSTS.commercialOffice.wood} Madeira
                    </span>
                  </div>
                </div>
                {unlockedBld.commercialOffice ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#15803d]">
                    <Check className="w-4 h-4" /> Escritório Comercial Construído!
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onBuildStaffFacility('commercialOffice')}
                    disabled={!canCommercialOffice}
                    className="w-full py-2 px-4 rounded-xl bg-[#ca8a04] hover:bg-[#a16207] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Construir Escritório Comercial
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
