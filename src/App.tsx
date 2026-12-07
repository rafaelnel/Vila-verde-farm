import React, { useState } from 'react';
import {
  CROPS,
  CropId,
  ORE_DEFS,
  OreId,
  ToolType,
  WEATHER_INFO,
  getPlayerFatigueSpeedMultiplier,
  getXpForNextLevel,
} from './types';
import { getCalendarInfo } from './initialState';
import { WorldCanvas } from './components/WorldCanvas';
import { GameModals } from './components/GameModals';
import { MineModal } from './components/MineModal';
import { FishingModal } from './components/FishingModal';
import { WorkbenchModal } from './components/WorkbenchModal';
import { WorldCreatorModal } from './components/WorldCreatorModal';
import { CropSprite, TractorSprite } from './components/Sprites';
import { useFarmGame } from './hooks/useFarmGame';
import {
  Anchor,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  CloudRain,
  Coins,
  Droplets,
  Home,
  Moon,
  Mountain,
  Package,
  Save,
  Settings,
  Shovel,
  Sparkles,
  Sprout,
  Store,
  Sun,
  Tent,
  Users,
  Wind,
  Wrench,
} from 'lucide-react';

export function App() {
  const {
    state,
    setState,
    saveSlots,
    worldCreatorOpen,
    setWorldCreatorOpen,
    isCurrentlyPlaying,
    activeModal,
    setActiveModal,
    isMuted,
    toggleMute,
    isTopHudMinimized,
    setIsTopHudMinimized,
    floatingTexts,
    tractorAnimPlot,
    toastMessage,
    plotEffects,
    constructionAnims,
    playerAction,
    generatedWorld,
    storageDef,
    totalInventoryCount,
    siloOccupancy,
    showToast,
    isSleeping,
    sleepSequenceId,
    handleManualSave,
    handleSaveAndExitToHome,
    handleExitWithoutSavingToHome,
    handleSleepUntilMorning,
    handleCommitSleepRollover,
    handleSleepAnimationComplete,
    handleStaffExecuteTask,
    handlePlotAction,
    handleBuildingClick,
    handleUnlockLotFromMap,
    handleRunMineExpedition,
    handleUpgradePickaxe,
    handleSpendFishingTime,
    handleCatchFish,
    handleSellFish,
    handleGiftFishForReputation,
    handleCraftBasicSprinkler,
    handleCraftGoldSprinkler,
    handleCraftAutoFeeder,
    handleBuildStaffFacility,
    handleUpdateWorkerRules,
    handleBuySeed,
    handleBuyFertilizer,
    handleBuyFeed,
    handleUpgradeTool,
    handleUnlockAnimalPen,
    handleBuyAnimal,
    handleFeedAnimalPen,
    handleCollectAnimalPen,
    handleSellProduct,
    handleSellAllBarn,
    handleUnlockMachine,
    handleStartRecipe,
    handleCollectMachine,
    handleHireStaff,
    handleToggleStaff,
    handleTrainStaff,
    handleLearnSkill,
    handleUnlockOrUpgradeGrove,
    handleCollectGrove,
    handleCompleteOrder,
    handleMerchantClick,
    handleScareCrow,
    handleMerchantDeal,
    handleSundayFairSell,
    handleSundayFairSellAll,
    handleSundayFairBuyOffer,
    handleCreateNewWorld,
    handleLoadSaveSlot,
    handleDeleteSaveSlot,
    handleUpdateCustomization,
  } = useFarmGame();

  const [hoverCaption, setHoverCaption] = useState<string | null>(null);
  const bottomCaption = hoverCaption || toastMessage;

  const cal = getCalendarInfo(state.day);
  const xpForNext = getXpForNextLevel(state.level);
  const xpPct = Math.min(100, Math.round((state.xp / Math.max(1, xpForNext)) * 100));
  const pendingOrdersCount = state.orders.filter((o) => !o.completed).length;
  const hiredStaffCount = Object.values(state.staff).filter((s) => s.hired && s.active).length;
  const hoursAwake = state.hoursAwake || 0;
  const fatigueMult = getPlayerFatigueSpeedMultiplier(hoursAwake);
  const isSleepy = hoursAwake >= 18;
  const isFatigued = hoursAwake > 24 && fatigueMult < 1;

  const formatHour = (h: number) => {
    const hrs = Math.floor(h) % 24;
    const mins = Math.floor(((h - Math.floor(h)) * 60) / 10) * 10;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  const selectTool = (tool: ToolType) => {
    if (tool === 'tractor' && state.tractorLevel === 0) {
      setActiveModal('tractor');
      showToast('Compre o Trator na Garagem do Trator!');
      return;
    }
    setState((p) => ({ ...p, selectedTool: tool }));
  };

  const selectSeed = (cropId: CropId) => {
    setState((p) => ({
      ...p,
      selectedSeed: cropId,
      selectedTool: 'plant',
    }));
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-[#2b4c1c]">
      {/* Interactive 2D World Canvas */}
      <WorldCanvas
        world={generatedWorld}
        state={state}
        totalInventoryCount={totalInventoryCount}
        tractorAnimPlot={tractorAnimPlot}
        plotEffects={plotEffects}
        constructionAnims={constructionAnims}
        playerAction={playerAction}
        onHoverCaptionChange={setHoverCaption}
        isSleeping={isSleeping}
        sleepSequenceId={sleepSequenceId}
        onSleepMidnightRollover={handleCommitSleepRollover}
        onSleepAnimationComplete={handleSleepAnimationComplete}
        onPlotAction={handlePlotAction}
        onUnlockLot={handleUnlockLotFromMap}
        onBuildingClick={handleBuildingClick}
        onMerchantClick={handleMerchantClick}
        onScareCrow={handleScareCrow}
        onBuyScarecrow={() => handleUpgradeTool('scarecrow')}
        onStaffExecuteTask={handleStaffExecuteTask}
      />

      {/* Avisos curtos e bem pequenos no cantinho inferior esquerdo (somem rápido sem cobrir o mapa) */}
      {floatingTexts.length > 0 && (
        <div className="fixed bottom-32 left-2.5 pointer-events-none z-20 flex flex-col-reverse items-start gap-1 max-w-[220px]">
          {floatingTexts.map((ft) => (
            <div
              key={ft.id}
              className={`px-2 py-0.5 rounded-md border text-[10px] leading-tight font-semibold shadow-sm whitespace-nowrap opacity-90 ${
                ft.color === 'emerald'
                  ? 'bg-[#14532D]/90 border-[#4ADE80]/70 text-[#ECFDF5]'
                  : ft.color === 'sky'
                  ? 'bg-[#0C4A6E]/90 border-[#38BDF8]/70 text-[#F0F9FF]'
                  : ft.color === 'rose'
                  ? 'bg-[#881337]/90 border-[#FB7185]/70 text-[#FFF1F2]'
                  : 'bg-[#78350F]/90 border-[#FACC15]/70 text-[#FEF9C3]'
              }`}
            >
              <span>{ft.text}</span>
              {ft.subtext && <span className="opacity-80 font-normal ml-1">· {ft.subtext}</span>}
            </div>
          ))}
        </div>
      )}

      {/* TOP HUD — Componente Único Compacto & Responsivo */}
      <header className="fixed top-2 left-2 right-2 z-20 pointer-events-none flex justify-center">
        {isTopHudMinimized ? (
          <div className="wood-panel-dark rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 pointer-events-auto shadow-lg bg-[#2E1C0E]/95 border-2 border-[#8A5026] text-[#FAF6EE]">
            {/* Dinheiro */}
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1F1309] border border-[#6B3B1A] text-xs font-mono-num font-bold text-[#FACC15]">
              <Coins className="w-3.5 h-3.5 text-[#FACC15]" />
              <span>${state.coins}</span>
            </span>

            {/* Dia e Horário */}
            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1F1309] border border-[#6B3B1A] text-[11px] font-bold">
              <span className="font-mono-num text-[#FACC15]">
                D.{cal.dayOfMonth} ({cal.weekdayShort})
              </span>
              <span className="font-mono-num text-white bg-[#5C3A1E] px-1.5 rounded">
                {formatHour(state.hour)}
              </span>
            </div>

            {isSleepy && (
              <button
                onClick={() => setActiveModal('sleep')}
                disabled={isSleeping}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
                  isFatigued
                    ? 'bg-[#7F1D1D] hover:bg-[#991B1B] border-[#F87171] text-[#FECACA]'
                    : 'bg-[#312E81] hover:bg-[#3730A3] border-[#818CF8] text-[#FEF08A]'
                }`}
                title={
                  isFatigued
                    ? `Sonolento (${Math.floor(hoursAwake)}h acordado · Velocidade ${Math.round(
                        fatigueMult * 100
                      )}%). Clique para dormir!`
                    : `Sonolento (${Math.floor(hoursAwake)}h acordado). Clique para dormir!`
                }
              >
                <Moon className="w-3 h-3" />
                <span>
                  {isFatigued
                    ? `Sonolento ${Math.round(fatigueMult * 100)}%`
                    : 'Sonolento'}
                </span>
              </button>
            )}

            {/* Logo de Save */}
            <button
              onClick={handleManualSave}
              className="p-1.5 rounded-lg bg-[#2E7D32] hover:bg-[#1B5E20] text-white cursor-pointer"
              title="Salvar progresso manualmente agora"
              aria-label="Salvar jogo"
            >
              <Save className="w-3.5 h-3.5" />
            </button>

            {/* Casa */}
            <button
              onClick={() => setActiveModal('customize')}
              className="p-1.5 rounded-lg bg-[#5C3A1E] hover:bg-[#784B27] text-[#FEF3C7] cursor-pointer"
              title="Pintura da Casa, Cercas & Guarda-Roupa"
              aria-label="Casa e personalização"
            >
              <Home className="w-3.5 h-3.5" />
            </button>

            {/* Config. */}
            <button
              onClick={() => setActiveModal('settings')}
              className="p-1.5 rounded-lg bg-[#5C3A1E] hover:bg-[#784B27] text-[#FEF3C7] cursor-pointer"
              title="Configurações, Áudio e Menu Inicial"
              aria-label="Configurações"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>

            {/* Expandir HUD */}
            <button
              onClick={() => setIsTopHudMinimized(false)}
              className="p-1.5 rounded-lg bg-[#4A2C18] hover:bg-[#6B3B1A] text-[#FACC15] cursor-pointer"
              title="Expandir HUD Superior"
              aria-label="Expandir HUD Superior"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="wood-panel-dark w-full max-w-7xl rounded-xl px-2.5 sm:px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 pointer-events-auto shadow-lg bg-[#2E1C0E]/95 border-2 border-[#8A5026] text-[#FAF6EE]">
            {/* Grupo Esquerdo: Nível/XP, Fazenda, Moedas, Silo, Celeiro & Minérios */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[#D97706] text-white font-mono-num font-bold text-xs shadow-xs">
                  NV.{state.level}
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold text-xs sm:text-sm text-[#FFFBEB] truncate max-w-[130px] sm:max-w-[175px]">
                    {state.world.farmName}
                  </div>
                  <div className="hidden sm:flex items-center gap-1.5">
                    <div className="w-16 h-1.5 bg-[#1B1007] rounded-full overflow-hidden border border-[#6B3B1A]/60">
                      <div
                        className="h-full bg-[#FACC15] transition-all"
                        style={{ width: `${xpPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-mono-num font-semibold text-[#F5E6CC]">
                      {state.xp}/{xpForNext}
                    </span>
                  </div>
                </div>
              </div>

              {/* Moedas */}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1F1309] border border-[#6B3B1A] font-mono-num font-bold text-xs sm:text-sm text-[#FACC15]">
                <Coins className="w-4 h-4 text-[#FACC15]" />
                <span>${state.coins}</span>
              </div>

              {/* Capacidades: Silo & Celeiro */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setActiveModal('market')}
                  className="px-2 py-1 rounded-lg bg-[#1F1309] hover:bg-[#4A2C18] border border-[#6B3B1A] text-[11px] font-mono-num font-bold flex items-center gap-1 cursor-pointer"
                  title="Capacidade da Torre do Silo (Sementes + Ração + Adubo)"
                >
                  <Sprout className="w-3.5 h-3.5 text-[#4ADE80]" />
                  <span
                    className={
                      siloOccupancy.total >= storageDef.siloCapacity
                        ? 'text-[#F87171]'
                        : 'text-[#F5E6CC]'
                    }
                  >
                    {siloOccupancy.total}/{storageDef.siloCapacity}
                  </span>
                </button>

                <button
                  onClick={() => setActiveModal('barn')}
                  className="px-2 py-1 rounded-lg bg-[#1F1309] hover:bg-[#4A2C18] border border-[#6B3B1A] text-[11px] font-mono-num font-bold flex items-center gap-1 cursor-pointer"
                  title="Capacidade do Celeiro (Colheitas + Produtos + Peixes)"
                >
                  <Package className="w-3.5 h-3.5 text-[#FBBF24]" />
                  <span
                    className={
                      totalInventoryCount >= storageDef.barnCapacity
                        ? 'text-[#F87171]'
                        : 'text-[#F5E6CC]'
                    }
                  >
                    {totalInventoryCount}/{storageDef.barnCapacity}
                  </span>
                </button>
              </div>

              {/* Resumo Compacto de Minérios (Visível em telas grandes) */}
              {state.ores && (
                <button
                  onClick={() => setActiveModal('workbench')}
                  className="hidden xl:flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#1F1309] hover:bg-[#4A2C18] border border-[#6B3B1A] text-[11px] font-mono-num cursor-pointer"
                  title="Estoque de Recursos da Mina (Clique para abrir a Oficina)"
                >
                  {(Object.keys(ORE_DEFS) as OreId[]).map((oId) => (
                    <span key={oId} className="inline-flex items-center gap-1">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: ORE_DEFS[oId].accent }}
                      />
                      <span className="text-[#F5E6CC] font-bold">
                        {state.ores?.[oId] || 0}
                      </span>
                    </span>
                  ))}
                </button>
              )}
            </div>

            {/* Grupo Direito: Clima, Calendário, Relógio, Dormir, Casa, Salvar, Config. e Minimizar */}
            <div className="flex flex-wrap items-center gap-1.5">
              <div
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1F1309] border border-[#6B3B1A] text-[11px] font-bold"
                title={WEATHER_INFO[state.weather].effectText}
              >
                {state.weather === 'rainy' ? (
                  <CloudRain className="w-3.5 h-3.5 text-[#38BDF8]" />
                ) : state.weather === 'breezy' ? (
                  <Wind className="w-3.5 h-3.5 text-[#2DD4BF]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#FACC15]" />
                )}
                <span className="text-[#FEF3C7]">{cal.seasonName}</span>
                <span className="font-mono-num text-[#FACC15]">
                  D.{cal.dayOfMonth}/28 ({cal.weekdayShort})
                </span>
                <span className="font-mono-num text-white bg-[#5C3A1E] px-1.5 py-0.2 rounded">
                  {formatHour(state.hour)}
                </span>
                {isSleepy && (
                  <button
                    type="button"
                    onClick={() => setActiveModal('sleep')}
                    disabled={isSleeping}
                    className={`font-mono-num px-1.5 py-0.2 rounded text-[10px] font-bold cursor-pointer border ${
                      isFatigued
                        ? 'text-[#FECACA] bg-[#7F1D1D] border-[#F87171]/60'
                        : 'text-[#FEF08A] bg-[#312E81] border-[#818CF8]/60'
                    }`}
                    title={
                      isFatigued
                        ? `Mais de 24h sem dormir (${Math.floor(
                            hoursAwake
                          )}h)! Velocidade reduzida para ${Math.round(fatigueMult * 100)}%.`
                        : `${Math.floor(hoursAwake)}h acordado — personagem com sono! Vá dormir na Casa.`
                    }
                  >
                    {isFatigued
                      ? `Sonolento · ${Math.round(fatigueMult * 100)}%`
                      : 'Sonolento'}
                  </button>
                )}
              </div>

              <button
                onClick={() => setActiveModal('sleep')}
                disabled={isSleeping}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#312e81] hover:bg-[#3730a3] disabled:opacity-60 disabled:cursor-not-allowed border border-[#818cf8] text-[#fef08a] text-xs font-bold cursor-pointer shadow-xs"
                title="Dormir até as 06:00 da manhã (avança o dia das lavouras regadas)"
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{isSleeping ? 'Dormindo...' : 'Dormir'}</span>
              </button>

              <button
                onClick={() => setActiveModal('customize')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#5C3A1E] hover:bg-[#784B27] text-[#FEF3C7] text-xs font-bold cursor-pointer"
                title="Pintura da Casa, Cercas & Guarda-Roupa"
              >
                <Home className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Casa</span>
              </button>

              <button
                onClick={handleManualSave}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-bold cursor-pointer"
                title="Salvar progresso manualmente agora"
              >
                <Save className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Salvar</span>
              </button>

              <button
                onClick={() => setActiveModal('settings')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#5C3A1E] hover:bg-[#784B27] text-[#FEF3C7] text-xs font-bold cursor-pointer"
                title="Configurações, Áudio e Menu Inicial"
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Config.</span>
              </button>

              <button
                onClick={() => setIsTopHudMinimized(true)}
                className="p-1.5 rounded-lg bg-[#5C3A1E] hover:bg-[#784B27] text-[#FEF3C7] cursor-pointer"
                title="Minimizar HUD Superior"
                aria-label="Minimizar HUD Superior"
              >
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* BOTTOM HOTBAR & SELETOR DE SEMENTES — Sem corte lateral em telas estreitas */}
      <div className="fixed bottom-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1.5 pointer-events-none w-full max-w-[98vw] px-2">
        {/* Legenda discreta e simples logo acima da barra de sementes */}
        {bottomCaption && (
          <div className="px-3 py-0.5 rounded-md bg-[#1C120B]/85 border border-[#8A5026]/70 text-[#FEF3C7] text-[10px] font-medium leading-tight truncate text-center max-w-[90vw] shadow-sm">
            {bottomCaption}
          </div>
        )}

        {/* Faixa de Sementes com Scroll Horizontal Suave */}
        <div className="wood-panel-dark rounded-xl px-2.5 py-1.5 flex items-center gap-1.5 pointer-events-auto shadow-xl overflow-x-auto max-w-full bg-[#2E1C0E]/95 border-2 border-[#8A5026]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#F5E6CC] px-1 hidden sm:inline shrink-0">
            Sementes:
          </span>
          {(Object.keys(CROPS) as CropId[]).map((cropId) => {
            const crop = CROPS[cropId];
            const count = state.seeds[cropId] || 0;
            const isSelected =
              state.selectedTool === 'plant' && state.selectedSeed === cropId;
            const isUnlocked = state.level >= crop.unlockLevel;
            const isFavored = crop.favoredSeasons.includes(cal.seasonName);

            return (
              <button
                key={cropId}
                onClick={() => selectSeed(cropId)}
                disabled={!isUnlocked}
                title={`${crop.name} (${crop.growthDays}d${
                  crop.regrowDays ? `, contínua +${crop.regrowDays}d` : ''
                }) · No Silo: ${count}`}
                className={`relative flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 ${
                  !isUnlocked
                    ? 'opacity-55 cursor-not-allowed bg-[#1F1309] text-[#C4B097] border border-[#5C3A1E]'
                    : isSelected
                    ? 'bg-[#D97706] text-white ring-2 ring-[#FEF08A] scale-105 cursor-pointer'
                    : 'bg-[#1F1309] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] cursor-pointer'
                }`}
              >
                <CropSprite cropId={cropId} progress={100} className="w-5 h-5 shrink-0" />
                <span className="hidden md:inline text-[11px]">
                  {crop.name.split(' ')[0]}
                </span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono-num ${
                    count > 0
                      ? 'bg-[#14532D] text-[#86EFAC]'
                      : 'bg-[#7F1D1D] text-[#FECACA]'
                  }`}
                >
                  {count}
                </span>
                {isFavored && isUnlocked && (
                  <span
                    className="absolute -top-1 -right-1 text-[10px]"
                    title="Safra favorecida pela estação atual!"
                  >
                    ★
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Barra Principal de Ferramentas (Atalhos 1 a 5) e Menus Rápidos */}
        <div className="wood-panel-dark rounded-2xl px-2.5 py-1.5 flex items-center gap-1.5 sm:gap-2 pointer-events-auto shadow-2xl overflow-x-auto max-w-full bg-[#2E1C0E]/95 border-2 border-[#8A5026]">
          {/* 5 Ferramentas com Atalhos de Teclado 1–5 */}
          <div className="flex items-center gap-1.5 pr-2 border-r-2 border-[#6B3B1A] shrink-0">
            <button
              onClick={() => selectTool('harvest')}
              title="Atalho [1] · Mão / Colher & Plantar Inteligente"
              className={`relative flex flex-col items-center justify-center w-12 h-12 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                state.selectedTool === 'harvest' || state.selectedTool === 'plant'
                  ? 'bg-[#D97706] text-white ring-2 ring-[#FEF08A]'
                  : 'bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[9px] font-mono-num opacity-75">
                1
              </span>
              <Sprout className="w-4 h-4" />
              <span className="text-[10px] mt-0.5">Mão</span>
            </button>

            <button
              onClick={() => selectTool('water')}
              title="Atalho [2] · Regador"
              className={`relative flex flex-col items-center justify-center w-12 h-12 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                state.selectedTool === 'water'
                  ? 'bg-[#0284C7] text-white ring-2 ring-[#BAE6FD]'
                  : 'bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[9px] font-mono-num opacity-75">
                2
              </span>
              <Droplets className="w-4 h-4" />
              <span className="text-[10px] mt-0.5">Regar</span>
              {state.wateringCanLevel > 1 && (
                <span className="absolute -top-1 -right-1 px-1 rounded bg-[#0284C7] text-white text-[9px] font-mono-num">
                  {state.wateringCanLevel === 2 ? '1x3' : '3x3'}
                </span>
              )}
            </button>

            <button
              onClick={() => selectTool('fertilize')}
              title="Atalho [3] · Adubo Super Safra / Alquímico"
              className={`relative flex flex-col items-center justify-center w-12 h-12 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                state.selectedTool === 'fertilize'
                  ? 'bg-[#D97706] text-white ring-2 ring-[#FEF08A]'
                  : 'bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[9px] font-mono-num opacity-75">
                3
              </span>
              <Sparkles className="w-4 h-4" />
              <span className="text-[10px] mt-0.5">Adubo</span>
              <span className="absolute -top-1 -right-1 px-1.5 rounded-full bg-[#14532D] text-[#86EFAC] text-[9px] font-mono-num border border-[#4ADE80]">
                {state.fertilizerStock}
              </span>
            </button>

            <button
              onClick={() => selectTool('tractor')}
              title="Atalho [4] · Trator Agrícola"
              className={`relative flex flex-col items-center justify-center w-12 h-12 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                state.selectedTool === 'tractor'
                  ? 'bg-[#DC2626] text-white ring-2 ring-[#FECACA]'
                  : 'bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[9px] font-mono-num opacity-75">
                4
              </span>
              <TractorSprite className="w-5 h-5" />
              <span className="text-[10px] mt-0.5">Trator</span>
              {state.tractorLevel === 0 && (
                <span className="absolute -top-1 -right-1 px-1 rounded bg-[#78350F] text-[#FEF08A] text-[9px]">
                  🔒
                </span>
              )}
            </button>

            <button
              onClick={() => selectTool('shovel')}
              title="Atalho [5] · Pá (Limpar Canteiro)"
              className={`relative flex flex-col items-center justify-center w-12 h-12 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                state.selectedTool === 'shovel'
                  ? 'bg-[#D97706] text-white ring-2 ring-[#FEF08A]'
                  : 'bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A]'
              }`}
            >
              <span className="absolute top-0.5 left-1 text-[9px] font-mono-num opacity-75">
                5
              </span>
              <Shovel className="w-4 h-4" />
              <span className="text-[10px] mt-0.5">Pá</span>
            </button>
          </div>

          {/* Botões de Menus Rápidos (Sem botão duplicado de Config.) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => setActiveModal('market')}
              className="flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] text-xs font-bold cursor-pointer shrink-0"
              title="Loja Agrícola, Sementes & Expansões"
            >
              <Store className="w-4 h-4 text-[#4ADE80]" />
              <span className="text-[10px] mt-0.5">Loja</span>
            </button>

            <button
              onClick={() => setActiveModal('barn')}
              className="relative flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] text-xs font-bold cursor-pointer shrink-0"
              title="Interior do Celeiro & Torre do Silo"
            >
              <Package className="w-4 h-4 text-[#FBBF24]" />
              <span className="text-[10px] mt-0.5">Celeiro</span>
              {totalInventoryCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 rounded-full bg-[#D97706] text-white text-[9px] font-mono-num">
                  {totalInventoryCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveModal('workbench')}
              className="flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] text-xs font-bold cursor-pointer shrink-0"
              title="Oficina de Aspersores & Infraestrutura"
            >
              <Wrench className="w-4 h-4 text-[#38BDF8]" />
              <span className="text-[10px] mt-0.5">Oficina</span>
            </button>

            <button
              onClick={() => setActiveModal('mine')}
              className="flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] text-xs font-bold cursor-pointer shrink-0"
              title="Mina & Pedreira do Vale"
            >
              <Mountain className="w-4 h-4 text-[#A8A29E]" />
              <span className="text-[10px] mt-0.5">Mina</span>
            </button>

            <button
              onClick={() => setActiveModal('fishing')}
              className="flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] text-xs font-bold cursor-pointer shrink-0"
              title="Píer de Pesca no Rio"
            >
              <Anchor className="w-4 h-4 text-[#60A5FA]" />
              <span className="text-[10px] mt-0.5">Pesca</span>
            </button>

            <button
              onClick={() => setActiveModal('staff')}
              className="relative flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] text-xs font-bold cursor-pointer shrink-0"
              title="Equipe, Regras Inteligentes & Habilidades"
            >
              <Users className="w-4 h-4 text-[#A78BFA]" />
              <span className="text-[10px] mt-0.5">Equipe</span>
              {hiredStaffCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1.5 rounded-full bg-[#15803D] text-white text-[9px] font-mono-num">
                  {hiredStaffCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveModal('orders')}
              className="relative flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#2A1B0E] hover:bg-[#4A2C18] text-[#FAF6EE] border border-[#6B3B1A] text-xs font-bold cursor-pointer shrink-0"
              title="Encomendas Semanais, Contratos VIP & Reputação"
            >
              <ClipboardList className="w-4 h-4 text-[#FACC15]" />
              <span className="text-[10px] mt-0.5">Pedidos</span>
              {pendingOrdersCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D97706] text-white text-[9px] font-mono-num flex items-center justify-center">
                  {pendingOrdersCount}
                </span>
              )}
            </button>

            {state.dynamicEvents?.merchant?.active && (
              <button
                onClick={() => setActiveModal('merchant')}
                className="relative flex flex-col items-center justify-center px-2.5 h-12 rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white border border-[#FACC15] text-xs font-bold cursor-pointer animate-pulse shrink-0"
                title="Mercador Viajante estacionado na estrada!"
              >
                <Tent className="w-4 h-4 text-[#FEF08A]" />
                <span className="text-[10px] mt-0.5">Mercador</span>
                <span className="absolute -top-1.5 -right-1.5 px-1 rounded-full bg-[#DC2626] text-white text-[9px] font-mono-num">
                  {Math.ceil(state.dynamicEvents.merchant.remainingSec)}s
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Modais Principais Modularizados */}
      <GameModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        onNavigateModal={(modal) => setActiveModal(modal)}
        state={state}
        totalInventoryCount={totalInventoryCount}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        onBuySeed={handleBuySeed}
        onBuyFertilizer={handleBuyFertilizer}
        onBuyFeed={handleBuyFeed}
        onUpgradeTool={handleUpgradeTool}
        onEquipTractor={() => setState((p) => ({ ...p, selectedTool: 'tractor' }))}
        onUnlockAnimalPen={handleUnlockAnimalPen}
        onBuyAnimal={handleBuyAnimal}
        onFeedAnimalPen={handleFeedAnimalPen}
        onCollectAnimalPen={handleCollectAnimalPen}
        onSellProduct={handleSellProduct}
        onSellAllBarn={handleSellAllBarn}
        onUnlockMachine={handleUnlockMachine}
        onStartRecipe={handleStartRecipe}
        onCollectMachine={handleCollectMachine}
        onHireStaff={handleHireStaff}
        onToggleStaff={handleToggleStaff}
        onTrainStaff={handleTrainStaff}
        onLearnSkill={handleLearnSkill}
        onUpdateWorkerRules={handleUpdateWorkerRules}
        onUnlockOrUpgradeGrove={handleUnlockOrUpgradeGrove}
        onCollectGrove={handleCollectGrove}
        onCompleteOrder={handleCompleteOrder}
        onMerchantDeal={handleMerchantDeal}
        onSundayFairSell={handleSundayFairSell}
        onSundayFairSellAll={handleSundayFairSellAll}
        onSundayFairBuyOffer={handleSundayFairBuyOffer}
        onSleepUntilMorning={handleSleepUntilMorning}
        onManualSave={handleManualSave}
        onSaveAndExitToHome={handleSaveAndExitToHome}
        onExitWithoutSavingToHome={handleExitWithoutSavingToHome}
        onOpenWorldManager={() => {
          setActiveModal(null);
          setWorldCreatorOpen(true);
        }}
        onUpdateCustomization={handleUpdateCustomization}
      />

      {/* Modais Dedicados de Atividades (Mina, Pesca e Oficina) */}
      <MineModal
        isOpen={activeModal === 'mine'}
        onClose={() => setActiveModal(null)}
        state={state}
        onRunExpedition={handleRunMineExpedition}
        onUpgradePickaxe={handleUpgradePickaxe}
      />

      <FishingModal
        isOpen={activeModal === 'fishing'}
        onClose={() => setActiveModal(null)}
        state={state}
        onSpendFishingTime={handleSpendFishingTime}
        onCatchFish={handleCatchFish}
        onSellFish={handleSellFish}
        onGiftFishForReputation={handleGiftFishForReputation}
      />

      <WorkbenchModal
        isOpen={activeModal === 'workbench'}
        onClose={() => setActiveModal(null)}
        state={state}
        onCraftBasicSprinkler={handleCraftBasicSprinkler}
        onCraftGoldSprinkler={handleCraftGoldSprinkler}
        onCraftAutoFeeder={handleCraftAutoFeeder}
        onBuildStaffFacility={handleBuildStaffFacility}
      />

      {/* Tela Inicial / Gerenciador de Mundos */}
      <WorldCreatorModal
        isOpen={worldCreatorOpen}
        saveSlots={saveSlots}
        activeSlotId={state.saveSlotId}
        isCurrentlyPlaying={isCurrentlyPlaying}
        onResumeCurrent={() => setWorldCreatorOpen(false)}
        onLoadSaveSlot={handleLoadSaveSlot}
        onDeleteSaveSlot={handleDeleteSaveSlot}
        onCreateWorld={handleCreateNewWorld}
      />
    </div>
  );
}

export default App;
