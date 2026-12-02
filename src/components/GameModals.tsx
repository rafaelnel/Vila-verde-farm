import React from 'react';
import {
  ANIMAL_PENS,
  AnimalType,
  CLIENT_PERK_DEFS,
  CROPS,
  CropId,
  FARMER_SKILL_DEFS,
  FarmerRuleMode,
  GROVE_DEFS,
  GameState,
  GroveType,
  MAX_BARN_LEVEL,
  MachineType,
  ORE_DEFS,
  PRODUCTS,
  ProductId,
  RECIPES,
  SCARECROW_PRICE,
  STAFF_MEMBERS,
  STORAGE_LEVELS,
  StaffId,
  WorkerRulesState,
  WorldConfig,
  calculateWeeklyMaintenanceTax,
  getSiloOccupancy,
  getStaffTrainCost,
  getStaffUnlockStatus,
  getStorageLevelDef,
} from '../types';
import {
  AnimalSprite,
  CropSprite,
  FarmerPreviewSprite,
  MachineSprite,
  ProductIcon,
  TractorSprite,
} from './Sprites';
import {
  DAYS_PER_MONTH,
  getCalendarInfo,
} from '../initialState';
import {
  BedDouble,
  Check,
  Coins,
  Dices,
  Hammer,
  Home,
  Layers,
  Lock,
  LogOut,
  Moon,
  Mountain,
  Package,
  Palette,
  Save,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sun,
  TrendingDown,
  TrendingUp,
  Truck,
  User,
  Users,
  Volume2,
  VolumeX,
  Wheat,
  Wrench,
  X,
} from 'lucide-react';

export type ModalTab =
  | 'market'
  | 'barn'
  | 'artisan'
  | 'staff'
  | 'orders'
  | 'customize'
  | 'settings'
  | 'merchant'
  | 'mine'
  | 'fishing'
  | 'workbench'
  | null;

const WALL_COLORS = [
  { name: 'Madeira Mel', hex: '#de9747' },
  { name: 'Creme Colonial', hex: '#f3dfb6' },
  { name: 'Branco Cal', hex: '#f1f5f9' },
  { name: 'Verde Sálvia', hex: '#84a98c' },
  { name: 'Azul Fazenda', hex: '#7dd3fc' },
  { name: 'Tijolo Rústico', hex: '#c2593f' },
];

const ROOF_COLORS = [
  { name: 'Terracota Clássico', hex: '#bf3b21' },
  { name: 'Ardósia Escura', hex: '#334155' },
  { name: 'Verde Pinheiro', hex: '#15803d' },
  { name: 'Azul Real', hex: '#1d4ed8' },
  { name: 'Marrom Cedro', hex: '#78350f' },
  { name: 'Vinho Imperial', hex: '#881337' },
];

const FENCE_COLORS = [
  { name: 'Carvalho Natural', hex: '#b86f30' },
  { name: 'Branco Fazenda', hex: '#f8fafc' },
  { name: 'Mogno Escuro', hex: '#6e3b14' },
  { name: 'Pinho Dourado', hex: '#eab308' },
  { name: 'Verde Musgo', hex: '#166534' },
  { name: 'Pedra Cinza', hex: '#64748b' },
];

const SHIRT_COLORS = [
  { name: 'Vermelho Campo', hex: '#d9483b' },
  { name: 'Verde Musgo', hex: '#2e8b57' },
  { name: 'Azul Céu', hex: '#2563eb' },
  { name: 'Mostarda', hex: '#d97706' },
  { name: 'Violeta', hex: '#7c3aed' },
  { name: 'Rosa Cereja', hex: '#db2777' },
];

const OVERALL_COLORS = [
  { name: 'Jeans Clássico', hex: '#2d5fa8' },
  { name: 'Marrom Terra', hex: '#7c4520' },
  { name: 'Verde Floresta', hex: '#1e5e32' },
  { name: 'Grafite', hex: '#334155' },
  { name: 'Vinho Rústico', hex: '#7f1d1d' },
];

const HAT_COLORS = [
  { name: 'Palha Dourada', hex: '#d49a42' },
  { name: 'Trigo Claro', hex: '#eab308' },
  { name: 'Couro Castanho', hex: '#854d0e' },
  { name: 'Verde Caçador', hex: '#166534' },
  { name: 'Vermelho Festa', hex: '#b91c1c' },
];

const SKIN_COLORS = [
  { name: 'Pêssego Claro', hex: '#fde2c8' },
  { name: 'Dourado Sol', hex: '#f7c6a0' },
  { name: 'Moreno Médio', hex: '#d69568' },
  { name: 'Canela', hex: '#a6683c' },
  { name: 'Ébano', hex: '#693c20' },
];

interface GameModalsProps {
  activeModal: ModalTab;
  onClose: () => void;
  state: GameState;
  totalInventoryCount: number;
  onBuySeed: (cropId: CropId, amount: number) => void;
  onBuyFertilizer: (amount: number) => void;
  onBuyFeed: (amount: number) => void;
  onUpgradeTool: (type: 'wateringCan' | 'sickle' | 'tractor' | 'barn' | 'lot' | 'scarecrow') => void;
  onUnlockAnimalPen: (type: AnimalType) => void;
  onBuyAnimal: (type: AnimalType) => void;
  onSellProduct: (productId: ProductId, amount: number | 'all') => void;
  onSellAllBarn: () => void;
  onUnlockMachine: (type: MachineType) => void;
  onStartRecipe: (recipeId: string) => void;
  onCollectMachine: (type: MachineType) => void;
  onUnlockOrUpgradeGrove: (groveType: GroveType) => void;
  onCollectGrove: (groveType: GroveType) => void;
  onHireStaff: (staffId: StaffId) => void;
  onToggleStaff: (staffId: StaffId) => void;
  onTrainStaff: (staffId: StaffId) => void;
  onLearnSkill: (skillId: 'agronomy' | 'artisan' | 'commerce') => void;
  onCompleteOrder: (orderId: string) => void;
  onMerchantDeal: (offerId: string) => void;
  onUpdateCustomization: (updates: Partial<WorldConfig>) => void;
  onSleepUntilMorning: () => void;
  onUpdateWorkerRules: (updates: Partial<WorkerRulesState>) => void;
  onOpenWorkbench: () => void;
  onOpenMine: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
  onSaveGame: () => void;
  onSaveAndExitToHome: () => void;
  onExitWithoutSavingToHome: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  activeModal,
  onClose,
  state,
  totalInventoryCount,
  onBuySeed,
  onBuyFertilizer,
  onBuyFeed,
  onUpgradeTool,
  onUnlockAnimalPen,
  onBuyAnimal,
  onSellProduct,
  onSellAllBarn,
  onUnlockMachine,
  onStartRecipe,
  onCollectMachine,
  onUnlockOrUpgradeGrove,
  onCollectGrove,
  onHireStaff,
  onToggleStaff,
  onTrainStaff,
  onLearnSkill,
  onCompleteOrder,
  onMerchantDeal,
  onUpdateCustomization,
  onSleepUntilMorning,
  onUpdateWorkerRules,
  onOpenWorkbench,
  onOpenMine,
  isMuted,
  onToggleMute,
  onSaveGame,
  onSaveAndExitToHome,
  onExitWithoutSavingToHome,
}) => {
  const [marketCategory, setMarketCategory] = React.useState<
    'seeds' | 'tools' | 'animals' | 'expansion'
  >('seeds');

  const [wallColor, setWallColor] = React.useState(state.world.wallColor || '#de9747');
  const [roofColor, setRoofColor] = React.useState(state.world.roofColor || '#bf3b21');
  const [fenceColor, setFenceColor] = React.useState(state.world.fenceColor || '#b86f30');
  const [shirtColor, setShirtColor] = React.useState(state.world.shirtColor || '#d9483b');
  const [overallColor, setOverallColor] = React.useState(state.world.overallColor || '#2d5fa8');
  const [hatColor, setHatColor] = React.useState(state.world.hatColor || '#d49a42');
  const [skinColor, setSkinColor] = React.useState(state.world.skinColor || '#f7c6a0');
  const [farmName, setFarmName] = React.useState(state.world.farmName);
  const [farmerName, setFarmerName] = React.useState(state.world.farmerName);

  React.useEffect(() => {
    if (activeModal === 'customize') {
      setWallColor(state.world.wallColor || '#de9747');
      setRoofColor(state.world.roofColor || '#bf3b21');
      setFenceColor(state.world.fenceColor || '#b86f30');
      setShirtColor(state.world.shirtColor || '#d9483b');
      setOverallColor(state.world.overallColor || '#2d5fa8');
      setHatColor(state.world.hatColor || '#d49a42');
      setSkinColor(state.world.skinColor || '#f7c6a0');
      setFarmName(state.world.farmName);
      setFarmerName(state.world.farmerName);
    }
  }, [activeModal, state.world]);

  if (
    !activeModal ||
    activeModal === 'mine' ||
    activeModal === 'fishing' ||
    activeModal === 'workbench'
  ) {
    return null;
  }

  const isFairDay = state.day % 7 === 0;

  // Preços de melhorias e limites realistas de Celeiro & Silo (Máx Nível 5)
  const wateringPrices = [0, 180, 480];
  const sicklePrices = [0, 220, 560];
  const tractorPrices = [650, 1400, 2800];
  const lotPrices = [0, 320, 750, 1500];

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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 md:p-6"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[86vh] flex flex-col rounded-2xl wood-panel text-[#3a2312] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#e8c688] border-b-2 border-[#9a5d2e]">
          <div className="flex items-center gap-3">
            <h2 className="text-xl md:text-2xl font-display font-bold text-[#4e2a12]">
              {activeModal === 'market' && 'Mercado & Loja Agrícola'}
              {activeModal === 'barn' &&
                (isFairDay
                  ? 'Interior do Celeiro & Silo · Grande Feira (+50%)'
                  : 'Interior do Celeiro & Silo · Estoque & Vendas')}
              {activeModal === 'artisan' && 'Usinas de Processamento Artesanal'}
              {activeModal === 'staff' && 'Equipe & Trabalhadores da Fazenda'}
              {activeModal === 'orders' && 'Encomendas Semanais da Vila (Prazo até Domingo)'}
              {activeModal === 'customize' && 'Casa da Fazenda: Pintura, Cercas & Guarda-Roupa'}
              {activeModal === 'settings' && 'Configurações da Partida'}
              {activeModal === 'merchant' && 'Caravana do Mercador Viajante (Terças & Sextas)'}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#fff9eb] border-2 border-[#9a5d2e] text-sm font-mono-num font-bold text-[#9a3412]">
              <Coins className="w-4 h-4 text-[#d97706]" />
              <span>${state.coins.toLocaleString('pt-BR')}</span>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#4e2a12] hover:bg-[#d8b16a] transition-colors cursor-pointer"
              aria-label="Fechar janela"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5 md:p-6 space-y-6">
          {/* 1. ABA MERCADO & LOJA */}
          {activeModal === 'market' && (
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
                          crescem <strong>+35% mais rápido</strong> e têm maior chance de colher{' '}
                          <strong>★★ Prata (+35%)</strong> ou <strong>★★★ Ouro (+80%)</strong>!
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
                                      ★ Estação (+35%)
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
                          disabled={state.coins < wateringPrices[state.wateringCanLevel]}
                          className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#0284C7] text-white hover:bg-[#0369A1] disabled:opacity-40 cursor-pointer"
                        >
                          Melhorar Regador (${wateringPrices[state.wateringCanLevel]})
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
                          disabled={state.coins < sicklePrices[state.sickleLevel]}
                          className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-40 cursor-pointer"
                        >
                          Melhorar Foice (${sicklePrices[state.sickleLevel]})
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
                          disabled={state.coins < tractorPrices[state.tractorLevel]}
                          className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#DC2626] text-white hover:bg-[#B91C1C] disabled:opacity-40 cursor-pointer"
                        >
                          {state.tractorLevel === 0 ? 'Comprar Trator' : 'Evoluir Trator'} ($
                          {tractorPrices[state.tractorLevel]})
                        </button>
                      ) : (
                        <span className="block text-center text-xs font-semibold text-[#15803D]">
                          Trator no Nível Máximo
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Espantalho Guardião — Expulsa permanentemente os corvos do início do jogo */}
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
                            disabled={state.coins < lotPrices[state.unlockedLots]}
                            className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                          >
                            Comprar Lote #{state.unlockedLots + 1} (${lotPrices[state.unlockedLots]})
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
          )}

          {/* 2. ABA CELEIRO & SILO (VISUALIZAÇÃO FÍSICA DO INTERIOR + LIMITES DE EXPANSÃO + COMÉRCIO) */}
          {activeModal === 'barn' && (() => {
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

            // Monta os blocos visuais da grade de capacidade do Celeiro (cada bloco representa 5 unidades de capacidade, até 230 máx = 46 blocos!)
            const UNIT_PER_CRATE = 5;
            const maxCratesTotal = Math.ceil(STORAGE_LEVELS[MAX_BARN_LEVEL].barnCapacity / UNIT_PER_CRATE); // 46 caixotes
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
                    {/* Telhado & Vigas do Celeiro */}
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

                    {/* As 3 Prateleiras de Madeira do Celeiro mostrando o que tem dentro! */}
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

                      {/* 2º Andar: Câmara de Laticínios & Currais */}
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
                            Bancada animal vazia — recolha Ovos, Leite, Lã ou Trufas nos currais a leste.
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

                    {/* Mapa Físico de Baias/Caixotes de Capacidade do Celeiro (Mostra vagas ocupadas, livres e bloqueadas até o Nv.5) */}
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
                          const isAnimal =
                            !isCrop && idx < cropCrates + animalCrates;
                          const isArtisan =
                            !isCrop &&
                            !isAnimal &&
                            idx < cropCrates + animalCrates + artisanCrates;

                          return (
                            <div
                              key={idx}
                              title={
                                isLockedTier
                                  ? 'Baia bloqueada (Expanda o Celeiro até o Nível 5 para liberar)'
                                  : isCrop
                                  ? 'Baia ocupada por Safra Agrícola'
                                  : isAnimal
                                  ? 'Baia ocupada por Produtos Animais'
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
                    {/* Domo do Silo + Claraboia de Sol */}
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

                    {/* Corpo do Silo: Tubo Vertical de Nível à esquerda + Lista do que está dentro à direita */}
                    <div className="p-3.5 flex gap-3.5 flex-1 bg-[#0F172A]">
                      {/* Coluna Cilíndrica Visual com Camadas (Ração, Sementes, Adubo e Feixe de Sol no Topo) */}
                      <div className="w-16 shrink-0 flex flex-col items-center">
                        <div className="text-[9px] font-mono-num text-[#94A3B8] mb-1">
                          VISOR
                        </div>
                        <div className="relative w-12 flex-1 min-h-[190px] rounded-t-full rounded-b-lg border-2 border-[#94A3B8] bg-[#1E293B] overflow-hidden flex flex-col justify-end shadow-inner">
                          {/* Feixe de Sol / Ventilação Seca no topo do Silo */}
                          <div
                            className="absolute top-0 inset-x-0 h-10 bg-gradient-to-b from-[#FEF08A]/35 to-transparent pointer-events-none flex justify-center pt-1"
                            title="Claraboia Solar do Silo: mantém sementes e grãos secos"
                          >
                            <Sun className="w-4 h-4 text-[#FDE047] opacity-80" />
                          </div>

                          {/* Degraus da escada metálica do Silo */}
                          <div className="absolute inset-y-2 left-1.5 w-1.5 flex flex-col justify-between pointer-events-none opacity-35">
                            {Array.from({ length: 10 }, (_, i) => (
                              <div key={i} className="w-full h-0.5 bg-white" />
                            ))}
                          </div>

                          {/* Camada 3 (Topo do estoque): Adubo Super Safra */}
                          {siloOcc.fertilizerTotal > 0 && (
                            <div
                              style={{
                                height: `${Math.max(
                                  8,
                                  Math.round(
                                    (siloOcc.fertilizerTotal / Math.max(1, storageDef.siloCapacity)) *
                                      100
                                  )
                                )}%`,
                              }}
                              className="w-full bg-[#D97706] border-t border-[#FDE047] flex items-center justify-center text-[9px] font-mono-num font-bold text-white"
                              title={`Adubo Super Safra: ${siloOcc.fertilizerTotal} un.`}
                            >
                              {siloOcc.fertilizerTotal}
                            </div>
                          )}

                          {/* Camada 2 (Meio): Sementes */}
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

                          {/* Camada 1 (Base): Ração Nutritiva */}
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

                      {/* Lista Detalhada do Que Tem Dentro do Silo */}
                      <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[235px] pr-1">
                        {/* Ração e Adubo */}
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

                        {/* Sementes Guardadas no Silo */}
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

                        {/* Grãos Secos prontos para o Moinho */}
                        <div className="p-2 rounded-xl bg-[#1E293B]/80 border border-[#475569] flex items-center justify-between text-[11px]">
                          <span className="text-[#CBD5E1]">
                            Grãos p/ Moinho (Trigo + Milho):
                          </span>
                          <span className="font-mono-num font-bold text-[#FDE047]">
                            {state.inventory.wheat || 0} Trigo · {state.inventory.corn || 0} Milho
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Rodapé do Silo */}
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
          })()}

          {/* 3. ABA PROCESSAMENTO ARTESANAL (MOINHO, QUEIJARIA, PADARIA) */}
          {activeModal === 'artisan' && (
            <div className="space-y-5">
              {/* Banner de Automação da Marina Mão-na-Massa */}
              <div
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
                  state.staff.harvester.hired && state.staff.harvester.active
                    ? 'bg-[#ECFDF5] border-[#86EFAC] text-[#14532D]'
                    : 'bg-[#FAF4E8] border-[#E2D6C3] text-[#5C4738]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 shrink-0 text-[#D97706]" />
                  <span>
                    {state.staff.harvester.hired && state.staff.harvester.active ? (
                      <>
                        <strong>Automação de Usinas Ativa (Marina Mão-na-Massa):</strong> Ela caminha automaticamente até o <strong>Moinho</strong>, a <strong>Queijaria</strong> e a <strong>Padaria</strong> para recolher produtos prontos e iniciar 1 produto em cada local sempre que houver ingredientes!
                      </>
                    ) : (
                      <>
                        <strong>Dica de Automação:</strong> Contrate <strong>Marina Mão-na-Massa</strong> na aba <em>Equipe</em> para que ela caminhe entre o Moinho, a Queijaria e a Padaria produzindo Queijo, Ração, Farinha, Manteiga, Pão e Torta automaticamente (1 produto por local)!
                      </>
                    )}
                  </span>
                </div>
              </div>

              {(['windmill', 'dairy', 'bakery'] as MachineType[]).map((machineId) => {
                const machine = state.machines[machineId];
                const machineRecipes = RECIPES.filter((r) => r.machine === machineId);
                const isLockedLevel = state.level < machine.unlockLevel;
                const activeRecipe = machine.activeRecipeId
                  ? RECIPES.find((r) => r.id === machine.activeRecipeId)
                  : null;

                return (
                  <div
                    key={machine.id}
                    className="p-5 rounded-xl bg-white border border-[#E2D6C3] space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0E7D8] pb-3">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-xl bg-[#F5EFE4] flex items-center justify-center">
                          <MachineSprite
                            type={machine.id}
                            isWorking={Boolean(machine.activeRecipeId)}
                            className="w-12 h-12"
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-lg text-[#2C2219]">{machine.name}</h3>
                            {machine.unlocked &&
                              state.staff.harvester.hired &&
                              state.staff.harvester.active && (
                                <span className="px-2 py-0.5 rounded bg-[#DCFCE7] border border-[#15803D] text-[#14532D] font-mono-num font-bold text-[10px]">
                                  Auto (Marina)
                                </span>
                              )}
                          </div>
                          <p className="text-xs text-[#6E5644]">
                            {machine.unlocked
                              ? activeRecipe
                                ? `Produzindo ${PRODUCTS[activeRecipe.outputId].name}... (${Math.floor(
                                    machine.progress
                                  )}%)`
                                : machine.readyOutputId
                                ? `Pronto para recolher: ${machine.readyCount}x ${
                                    PRODUCTS[machine.readyOutputId].name
                                  }!`
                                : 'Livre para iniciar nova receita artesanal'
                              : `Agrega alto valor comercial aos produtos da fazenda.`}
                          </p>
                        </div>
                      </div>

                      {!machine.unlocked ? (
                        isLockedLevel ? (
                          <span className="text-xs font-semibold text-[#9A3412]">
                            Desbloqueia no Nível {machine.unlockLevel}
                          </span>
                        ) : (
                          <button
                            onClick={() => onUnlockMachine(machine.id)}
                            disabled={state.coins < machine.buildPrice}
                            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#3B2818] text-white hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer"
                          >
                            Construir {machine.name} (${machine.buildPrice})
                          </button>
                        )
                      ) : machine.readyOutputId ? (
                        <button
                          onClick={() => onCollectMachine(machine.id)}
                          className="px-4 py-2 rounded-lg text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] cursor-pointer animate-pulse"
                        >
                          Recolher {machine.readyCount}x {PRODUCTS[machine.readyOutputId].name}
                        </button>
                      ) : null}
                    </div>

                    {machine.unlocked && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {machineRecipes.map((recipe) => {
                          const canAffordIngredients = recipe.ingredients.every(
                            (ing) => (state.inventory[ing.itemId] || 0) >= ing.count
                          );
                          const isBusy =
                            Boolean(machine.activeRecipeId) || Boolean(machine.readyOutputId);

                          return (
                            <div
                              key={recipe.id}
                              className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] flex flex-col justify-between gap-3"
                            >
                              <div className="flex items-start gap-3">
                                <ProductIcon productId={recipe.outputId} className="w-10 h-10 shrink-0" />
                                <div className="flex-1">
                                  <h4 className="font-bold text-sm text-[#2C2219]">
                                    {recipe.name} ({recipe.outputCount}x)
                                  </h4>
                                  <p className="text-xs text-[#6E5644] mt-0.5">
                                    {recipe.description}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-mono-num">
                                    {recipe.ingredients.map((ing) => {
                                      const have = state.inventory[ing.itemId] || 0;
                                      const enough = have >= ing.count;
                                      return (
                                        <span
                                          key={ing.itemId}
                                          className={
                                            enough
                                              ? 'text-[#15803D] font-semibold'
                                              : 'text-[#B91C1C]'
                                          }
                                        >
                                          {PRODUCTS[ing.itemId].name}: {have}/{ing.count}
                                        </span>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>

                              <button
                                onClick={() => onStartRecipe(recipe.id)}
                                disabled={!canAffordIngredients || isBusy}
                                className="w-full py-2 px-3 rounded-lg text-xs font-semibold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                              >
                                {machine.activeRecipeId === recipe.id
                                  ? `Produzindo (${Math.floor(machine.progress)}%)`
                                  : `Produzir (${
                                      recipe.processHours >= 16
                                        ? '1 dia inteiro'
                                        : `${recipe.processHours}h do relógio`
                                    })`}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 4. ABA EQUIPE, TREINAMENTO DE NÍVEL & ÁRVORE DE HABILIDADES DO FAZENDEIRO */}
          {activeModal === 'staff' && (() => {
            const skills = state.farmerSkills || {
              skillPoints: 0,
              agronomy: 0,
              artisan: 0,
              commerce: 0,
            };
            return (
              <div className="space-y-5">
                {/* 4.1 ÁRVORE DE HABILIDADES & ESPECIALIZAÇÃO DO FAZENDEIRO */}
                <div className="p-4 rounded-xl bg-[#FAF4E8] border-2 border-[#D4B074] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-base text-[#4e2a12]">
                        Árvore de Habilidades & Especialização de {state.world.farmerName}
                      </h3>
                      <p className="text-xs text-[#5C4738]">
                        Ganhe <strong>+1 Ponto de Talento</strong> a cada novo Nível da Fazenda e ao bater a <strong>Meta Semanal de Domingo</strong>!
                      </p>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-[#3B2818] text-[#FDE047] font-mono-num font-bold text-xs">
                      Pontos de Talento Disponíveis: {skills.skillPoints}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(['agronomy', 'artisan', 'commerce'] as const).map((skId) => {
                      const skDef = FARMER_SKILL_DEFS[skId];
                      const curLvl = skills[skId] || 0;
                      const isMax = curLvl >= skDef.maxLevel;
                      return (
                        <div
                          key={skId}
                          className="p-3.5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-sm text-[#2C2219]">{skDef.name}</span>
                              <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] font-mono-num font-bold text-xs">
                                Nv.{curLvl}/{skDef.maxLevel}
                              </span>
                            </div>
                            <div className="text-[11px] font-semibold text-[#15803D] mt-1">
                              {skDef.bonusPerLevel}
                            </div>
                            <p className="text-xs text-[#6E5644] mt-1">{skDef.description}</p>
                          </div>

                          <button
                            onClick={() => onLearnSkill(skId)}
                            disabled={isMax || skills.skillPoints <= 0}
                            className="w-full py-2 px-3 rounded-lg text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-40 cursor-pointer"
                          >
                            {isMax
                              ? '★ Especialização Máxima (5/5)'
                              : skills.skillPoints > 0
                              ? `Aprender Nv.${curLvl + 1} (1 Ponto)`
                              : 'Sem Pontos de Talento'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4.2 EQUIPE DE FUNCIONÁRIOS, JORNADA DE DESBLOQUEIO & TREINAMENTO (NV. 1 AO 5) */}
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <div>
                      <h3 className="font-display font-bold text-base text-[#4e2a12]">
                        Equipe de Funcionários & Requisitos de Infraestrutura
                      </h3>
                      <p className="text-xs text-[#6E5644]">
                        Cada funcionário exige infraestrutura construída na <strong>Oficina</strong> (com minérios da <strong>Mina</strong>) e marcos de progressão.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onOpenWorkbench}
                        className="px-3 py-1.5 rounded-lg bg-[#9A3412] hover:bg-[#7C2D12] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        <span>Abrir Oficina</span>
                      </button>
                      <button
                        type="button"
                        onClick={onOpenMine}
                        className="px-3 py-1.5 rounded-lg bg-[#334155] hover:bg-[#1E293B] text-[#FDE047] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Mountain className="w-3.5 h-3.5" />
                        <span>Ir à Mina</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(Object.keys(STAFF_MEMBERS) as StaffId[]).map((staffId) => {
                      const def = STAFF_MEMBERS[staffId];
                      const st = state.staff[staffId];
                      const staffLvl = st.level || 1;
                      const trainCost = getStaffTrainCost(staffId, staffLvl);
                      const unlockStatus = getStaffUnlockStatus(staffId, state);

                      return (
                        <div
                          key={def.id}
                          className="p-5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <h3 className="font-bold text-base text-[#2C2219]">{def.name}</h3>
                                {st.hired && (
                                  <span className="px-2 py-0.5 rounded bg-[#DCFCE7] border border-[#15803D] text-[#14532D] font-mono-num font-bold text-xs">
                                    Nv.{staffLvl}/5
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-mono-num text-[#6E5644]">
                                {def.role}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-[#2E7D32] mt-1.5">
                              {def.specialty}
                            </p>
                            <p className="text-xs text-[#6E5644] mt-1">{def.description}</p>

                            {staffId === 'farmer' && (
                              <div className="mt-2 px-2.5 py-1.5 rounded-lg bg-[#FEF3C7] border border-[#F59E0B] text-[11px] text-[#78350F]">
                                {st.hired && staffLvl >= 2
                                  ? '✓ Nv.2+: Tonho planta, colhe e também rega canteiros secos!'
                                  : 'Nota: No Nv.1, Tonho planta e colhe, mas NÃO rega — use Aspersores da Oficina ou treine-o para o Nv.2!'}
                              </div>
                            )}

                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-num text-[#5C4738]">
                              <span>Salário Diário: ${def.dailyWage}/dia</span>
                              {st.hired && (
                                <span className="text-[#B45309] font-bold">
                                  Bônus Nv.{staffLvl}: +{(staffLvl - 1) * 16}% Vel. · +
                                  {(staffLvl - 1) * 7}% ★
                                </span>
                              )}
                            </div>

                            {/* Checklist de Requisitos para Contratação */}
                            {!st.hired && (
                              <div className="mt-3 p-3 rounded-xl bg-[#FAF6EE] border border-[#E5D7C1] space-y-1.5">
                                <div className="text-[11px] font-bold text-[#4e2a12] uppercase tracking-wide">
                                  Requisitos para Desbloquear
                                </div>
                                {unlockStatus.checks.map((req, idx) => (
                                  <div
                                    key={idx}
                                    className={`flex items-center justify-between gap-2 text-xs ${
                                      req.met
                                        ? 'text-[#15803D] font-semibold'
                                        : 'text-[#991B1B]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-1.5 min-w-0">
                                      {req.met ? (
                                        <Check className="w-3.5 h-3.5 shrink-0" />
                                      ) : (
                                        <Lock className="w-3.5 h-3.5 shrink-0" />
                                      )}
                                      <span>{req.label}</span>
                                    </span>
                                    <span className="font-mono-num text-[11px] shrink-0">
                                      {req.currentText}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="mt-4 pt-3 border-t border-[#F0E7D8]">
                            {!st.hired ? (
                              <button
                                onClick={() => onHireStaff(def.id)}
                                disabled={!unlockStatus.canHire || state.coins < def.hireCost}
                                className="w-full py-2.5 px-4 rounded-lg text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                              >
                                {!unlockStatus.canHire
                                  ? `Requisitos Pendentes para ${def.name}`
                                  : `Contratar ${def.name} ($${def.hireCost}${
                                      unlockStatus.oreCost
                                        ? Object.entries(unlockStatus.oreCost)
                                            .map(
                                              ([oId, qty]) =>
                                                ` + ${qty} ${ORE_DEFS[oId as keyof typeof ORE_DEFS].name}`
                                            )
                                            .join('')
                                        : ''
                                    })`}
                              </button>
                            ) : (
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <button
                                  onClick={() => onToggleStaff(def.id)}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                    st.active
                                      ? 'bg-[#EFE5D4] text-[#3B2818] hover:bg-[#E2D3BC]'
                                      : 'bg-[#2E7D32] text-white hover:bg-[#1B5E20]'
                                  }`}
                                >
                                  {st.active ? 'Em Trabalho (Dar Folga)' : 'Pausado (Ativar)'}
                                </button>

                                {staffLvl < 5 ? (
                                  <button
                                    onClick={() => onTrainStaff(def.id)}
                                    disabled={state.coins < trainCost}
                                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#3B2818] text-[#FDE047] hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer"
                                  >
                                    Treinar Nv.{staffLvl + 1} (${trainCost})
                                  </button>
                                ) : (
                                  <span className="text-xs font-bold text-[#15803D]">
                                    ★ Treinamento Máximo (Nv.5)
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4.3 PAINEL DE REGRAS INTELIGENTES DOS FUNCIONÁRIOS */}
                {(() => {
                  const rules = state.workerRules || {
                    farmerMode: 'agronomist' as FarmerRuleMode,
                    harvesterMinStock: { flour: 6, animal_feed: 12 },
                    merchantProtectOrders: true,
                  };
                  return (
                    <div className="p-4 rounded-xl bg-[#FAF4E8] border-2 border-[#C8A66E] space-y-4">
                      <div className="flex items-center gap-2">
                        <Sliders className="w-5 h-5 text-[#9A3412]" />
                        <div>
                          <h3 className="font-display font-bold text-base text-[#4e2a12]">
                            Regras Inteligentes da Equipe (Automação Estratégica)
                          </h3>
                          <p className="text-xs text-[#5C4738]">
                            Configure como Tonho, Marina e Dona Benta tomam decisões autônomas na sua fazenda.
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                        {/* Regra de Tonho (Horta) */}
                        <div className="p-3.5 rounded-xl bg-white border border-[#E2D6C3] space-y-2.5">
                          <div className="text-xs font-bold text-[#14532D] uppercase">
                            Tonho · Regra de Plantio
                          </div>
                          <div className="space-y-1.5">
                            {(
                              [
                                {
                                  id: 'most_expensive' as FarmerRuleMode,
                                  label: 'Semente Mais Cara',
                                  desc: 'Prioriza sempre a semente de maior valor no Silo.',
                                },
                                {
                                  id: 'current_season' as FarmerRuleMode,
                                  label: 'Apenas Estação Atual',
                                  desc: 'Planta somente culturas favorecidas na estação vigente.',
                                },
                                {
                                  id: 'agronomist' as FarmerRuleMode,
                                  label: 'Modo Agrônomo (Rotação)',
                                  desc: 'Nunca repete a última cultura do canteiro (+12% Solo!).',
                                },
                              ] as const
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onUpdateWorkerRules({ farmerMode: opt.id })}
                                className={`w-full text-left p-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                                  rules.farmerMode === opt.id
                                    ? 'bg-[#ECFDF5] border-2 border-[#16A34A] text-[#14532D]'
                                    : 'bg-[#FAF6EE] border-[#E5D7C1] text-[#5C4738] hover:bg-[#F3E9D8]'
                                }`}
                              >
                                <div className="font-bold">{opt.label}</div>
                                <div className="text-[10px] opacity-85">{opt.desc}</div>
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Regra de Marina (Usinas) */}
                        <div className="p-3.5 rounded-xl bg-white border border-[#E2D6C3] space-y-3">
                          <div className="text-xs font-bold text-[#9A3412] uppercase">
                            Marina · Estoque Mínimo de Segurança
                          </div>
                          <p className="text-[11px] text-[#6E5644]">
                            Quando Farinha ou Ração ficarem abaixo destes valores, Marina prioriza produzi-los no Moinho antes de outras receitas.
                          </p>
                          <div className="space-y-2.5">
                            <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#2C2219]">
                              <span>Mínimo de Farinha:</span>
                              <input
                                type="number"
                                min={0}
                                max={60}
                                value={rules.harvesterMinStock?.flour ?? 6}
                                onChange={(e) =>
                                  onUpdateWorkerRules({
                                    harvesterMinStock: {
                                      ...(rules.harvesterMinStock || { flour: 6, animal_feed: 12 }),
                                      flour: Math.max(0, Math.min(60, Number(e.target.value) || 0)),
                                    },
                                  })
                                }
                                className="w-20 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#C8B294] font-mono-num text-center text-xs font-bold"
                              />
                            </label>
                            <label className="flex items-center justify-between gap-2 text-xs font-bold text-[#2C2219]">
                              <span>Mínimo de Ração:</span>
                              <input
                                type="number"
                                min={0}
                                max={80}
                                value={rules.harvesterMinStock?.animal_feed ?? 12}
                                onChange={(e) =>
                                  onUpdateWorkerRules({
                                    harvesterMinStock: {
                                      ...(rules.harvesterMinStock || { flour: 6, animal_feed: 12 }),
                                      animal_feed: Math.max(
                                        0,
                                        Math.min(80, Number(e.target.value) || 0)
                                      ),
                                    },
                                  })
                                }
                                className="w-20 px-2.5 py-1 rounded-lg bg-[#FAF6EE] border border-[#C8B294] font-mono-num text-center text-xs font-bold"
                              />
                            </label>
                          </div>
                        </div>

                        {/* Regra de Dona Benta (Vendas) */}
                        <div className="p-3.5 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between gap-3">
                          <div>
                            <div className="text-xs font-bold text-[#9D174D] uppercase mb-2">
                              Dona Benta · Proteção de Pedidos
                            </div>
                            <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-[#FFF1F2] border border-[#FECDD3] cursor-pointer">
                              <input
                                type="checkbox"
                                checked={rules.merchantProtectOrders ?? true}
                                onChange={(e) =>
                                  onUpdateWorkerRules({
                                    merchantProtectOrders: e.target.checked,
                                  })
                                }
                                className="mt-0.5 w-4 h-4 accent-[#15803D] cursor-pointer"
                              />
                              <span className="text-xs text-[#4e2a12]">
                                <strong>Proteger itens de Encomendas e Contratos VIP</strong>
                                <span className="block text-[11px] text-[#6E5644] mt-0.5">
                                  Impede que Dona Benta venda produtos necessários para concluir seus pedidos semanais em aberto.
                                </span>
                              </span>
                            </label>
                          </div>
                          <div className="text-[11px] text-[#5C4738] bg-[#FAF6EE] px-2.5 py-1.5 rounded-lg border border-[#E5D7C1]">
                            Status:{' '}
                            <strong className="text-[#15803D]">
                              {rules.merchantProtectOrders
                                ? 'Reserva de Pedidos Ativa'
                                : 'Venda Livre de Excedentes'}
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            );
          })()}

          {/* 5. ABA QUADRO DE ENCOMENDAS SEMANAIS, CONTRATO VIP, REPUTAÇÃO & META DE DOMINGO */}
          {activeModal === 'orders' && (() => {
            const cal = getCalendarInfo(state.day);
            const completedCount = state.orders.filter((o) => o.completed).length;
            const wf = state.weeklyFinance || {
              weekEarned: 0,
              weekOrdersDelivered: 0,
              weeklyGoalCoins: 950,
              lastWeekReport: null,
            };
            const sundayTax = calculateWeeklyMaintenanceTax(state);
            const goalPct = Math.min(
              100,
              Math.round((wf.weekEarned / Math.max(1, wf.weeklyGoalCoins)) * 100)
            );
            const goalMetNow = wf.weekEarned >= wf.weeklyGoalCoins || completedCount >= 3;
            const goalBonusPreview = 200 + cal.weekNumber * 75;

            return (
              <div className="space-y-4">
                {/* 5.1 PAINEL DE BALANÇO FINANCEIRO, META SEMANAL & MANUTENÇÃO DE DOMINGO */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-xl bg-[#FAF4E8] border-2 border-[#D4B074] flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded bg-[#4e2a12] text-[#fde047] font-mono-num font-bold text-xs">
                        META DA SEMANA {cal.weekNumber} (ATÉ DOMINGO 22H)
                      </span>
                      <span
                        className={`text-xs font-mono-num font-bold ${
                          goalMetNow ? 'text-[#15803D]' : 'text-[#92400E]'
                        }`}
                      >
                        {goalMetNow ? '★ META BATIDA!' : `${goalPct}% da Receita`}
                      </span>
                    </div>
                    <div className="text-xs text-[#5C4738]">
                      Ganhe <strong>${wf.weeklyGoalCoins}</strong> em vendas/pedidos na semana (atual:{' '}
                      <strong className="font-mono-num">${wf.weekEarned}</strong>) OU entregue{' '}
                      <strong>3 encomendas</strong> ({completedCount}/3) até Domingo para receber{' '}
                      <strong className="text-[#15803D]">
                        +${goalBonusPreview} Moedas + 1 Ponto de Talento
                      </strong>
                      !
                    </div>
                    <div className="w-full h-2.5 bg-[#E2D6C3] rounded-full overflow-hidden border border-[#8A5026]">
                      <div
                        className="h-full bg-[#2E7D32] transition-all"
                        style={{ width: `${goalPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-white border-2 border-[#E2D6C3] flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-sm text-[#4e2a12]">
                        Fechamento & Imposto Rural de Domingo
                      </span>
                      <span className="px-2 py-0.5 rounded bg-[#FEE2E2] text-[#991B1B] font-mono-num font-bold text-xs">
                        Taxa de Domingo: -${sundayTax}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5644]">
                      Todo Domingo às 22h a cooperativa cobra a manutenção dos lotes, celeiro e usinas (reduzida pela habilidade <em>Magnata do Vale</em>).
                    </p>
                    {wf.lastWeekReport && (
                      <div className="text-[11px] font-mono-num text-[#5C4738] bg-[#FAF6EE] px-2.5 py-1 rounded border border-[#E8DEC9]">
                        Semana #{wf.lastWeekReport.weekNumber}: Receita ${wf.lastWeekReport.earned} ·
                        Bônus +${wf.lastWeekReport.goalBonus} · Taxa -${wf.lastWeekReport.taxPaid}
                      </div>
                    )}
                  </div>
                </div>

                {/* 5.2 REPUTAÇÃO COM OS 5 CLIENTES DA VILA (1 A 5 CORAÇÕES) */}
                <div className="p-3.5 rounded-xl bg-white border border-[#E2D6C3]">
                  <div className="flex items-center justify-between text-xs font-bold text-[#4e2a12] mb-2">
                    <span>Reputação com Clientes da Vila (1 a 5 Corações · Aumenta Recompensas & Bônus)</span>
                    <span className="text-[11px] text-[#15803D]">
                      +6% moedas por ❤ em cada contrato!
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {Object.keys(CLIENT_PERK_DEFS).map((cName) => {
                      const pts = state.clientReputation?.[cName] ?? 1;
                      const hearts = Math.min(5, Math.max(1, Math.ceil(pts / 2)));
                      const perk = CLIENT_PERK_DEFS[cName];
                      return (
                        <div
                          key={cName}
                          className="p-2 rounded-lg bg-[#FAF6EE] border border-[#E8DEC9] text-xs"
                        >
                          <div className="font-bold text-[#2C2219] truncate">{cName}</div>
                          <div className="text-[#E11D48] font-mono-num text-[11px] tracking-tight">
                            {'❤'.repeat(hearts)}
                            <span className="text-[#D6C7B2]">{'❤'.repeat(5 - hearts)}</span>
                          </div>
                          <div className="text-[10px] text-[#6E5644] truncate mt-0.5" title={perk.perkText}>
                            {perk.perkText}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 5.3 LISTA DE ENCOMENDAS SEMANAIS (3 REGULARES + 1 CONTRATO ESPECIAL VIP) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {state.orders.map((order) => {
                    const canFulfill =
                      !order.completed &&
                      order.requirements.every(
                        (req) => (state.inventory[req.itemId] || 0) >= req.count
                      );
                    const repPts = state.clientReputation?.[order.clientName] ?? 1;
                    const repHearts = Math.min(5, Math.max(1, Math.ceil(repPts / 2)));

                    return (
                      <div
                        key={order.id}
                        className={`p-5 rounded-xl border flex flex-col justify-between ${
                          order.completed
                            ? 'bg-[#EFE5D4]/60 border-[#DED0BC] opacity-75'
                            : order.isVip
                            ? 'bg-[#FFFDF5] border-2 border-[#D97706] shadow-sm'
                            : 'bg-white border-[#E2D6C3]'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-xs font-bold ${
                                order.isVip ? 'text-[#B45309]' : 'text-[#8C6D53]'
                              }`}
                            >
                              {order.clientTitle}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] font-mono-num font-bold text-[10px]">
                              {order.isVip ? '★ CONTRATO VIP (+2 ❤)' : `Até Dom (Dia ${order.deadlineDay || cal.sundayDeadlineDay})`}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-0.5">
                            <h3 className="font-bold text-base text-[#2C2219]">
                              Encomenda de {order.clientName}
                            </h3>
                            <span className="text-xs text-[#E11D48] font-mono-num">
                              {'❤'.repeat(repHearts)}
                            </span>
                          </div>

                          <div className="mt-3.5 space-y-2">
                            {order.requirements.map((req) => {
                              const have = state.inventory[req.itemId] || 0;
                              const ok = have >= req.count;
                              return (
                                <div
                                  key={req.itemId}
                                  className="flex items-center justify-between p-2 rounded-lg bg-[#FAF6EE] border border-[#E8DEC9]"
                                >
                                  <div className="flex items-center gap-2">
                                    <ProductIcon productId={req.itemId} className="w-7 h-7" />
                                    <span className="text-xs font-semibold text-[#2C2219]">
                                      {PRODUCTS[req.itemId].name}
                                    </span>
                                  </div>
                                  <span
                                    className={`text-xs font-mono-num font-bold ${
                                      ok ? 'text-[#15803D]' : 'text-[#B91C1C]'
                                    }`}
                                  >
                                    {have}/{req.count}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          <div className="mt-3.5 pt-3 border-t border-[#F0E7D8] text-xs font-mono-num space-y-1 text-[#5C4738]">
                            <div className="font-bold text-[#B45309]">
                              Recompensa: ${order.coinReward} Moedas
                            </div>
                            <div>
                              +{order.xpReward} XP · +{order.fertilizerBonus} Adubo Super · +
                              {order.reputationGain || (order.isVip ? 2 : 1)} ❤ Reputação
                            </div>
                          </div>
                        </div>

                        <div className="mt-4">
                          {order.completed ? (
                            <div className="w-full py-2 px-3 rounded-lg bg-[#E2D6C3] text-[#4A3728] text-xs font-bold flex items-center justify-center gap-1.5">
                              <Check className="w-4 h-4" /> Encomenda da Semana Entregue
                            </div>
                          ) : (
                            <button
                              onClick={() => onCompleteOrder(order.id)}
                              disabled={!canFulfill}
                              className={`w-full py-2.5 px-4 rounded-lg text-xs font-bold text-white disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5 ${
                                order.isVip
                                  ? 'bg-[#D97706] hover:bg-[#B45309]'
                                  : 'bg-[#2E7D32] hover:bg-[#1B5E20]'
                              }`}
                            >
                              <Truck className="w-4 h-4" />{' '}
                              {order.isVip ? 'Entregar Contrato Especial VIP' : 'Entregar Encomenda'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* ============================================================== */}
          {/* 6. CASA DA FAZENDA: PINTURA DA CASA, CERCAS & GUARDA-ROUPA     */}
          {/* ============================================================== */}
          {activeModal === 'customize' && (
            <div className="space-y-5">
              {/* Cartão Principal: Dormir até Amanhã (06:00) — Único modo de avançar o dia mais cedo! */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-[#1e1b4b] to-[#312e81] border-2 border-[#818cf8] text-[#eef2ff] flex flex-wrap items-center justify-between gap-4 shadow-md">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-[#4338ca] border border-[#a5b4fc] flex items-center justify-center shrink-0">
                    <Moon className="w-6 h-6 text-[#fde047]" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-base text-[#fef08a] flex items-center gap-2">
                      <BedDouble className="w-4 h-4" />
                      <span>Dormir até Amanhã (06:00)</span>
                    </h3>
                    <p className="text-xs text-[#c7d2fe] mt-0.5 max-w-xl">
                      Encerra o dia atual e avança a noite: todas as lavouras <strong>regadas</strong> crescem <strong>+1 dia</strong> (+2 dias em Sol de Safra), as usinas avançam a noite toda, e às <strong>06:00</strong> seus <strong>Aspersores</strong> e <strong>Auto-Alimentadores</strong> entram em ação!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSleepUntilMorning();
                    onClose();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#d97706] text-[#1e1b4b] font-display font-bold text-sm flex items-center gap-2 cursor-pointer shadow-md whitespace-nowrap"
                >
                  <Moon className="w-4 h-4" />
                  <span>Dormir Agora</span>
                </button>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF4E8] border border-[#E5D7C1] flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#6E5642]">
                  Reforme e pinte as <strong>paredes da casa</strong>, o <strong>telhado</strong> e todas as <strong>cercas da fazenda</strong>, ou troque de roupa no guarda-roupa quando quiser durante o jogo!
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setWallColor(WALL_COLORS[Math.floor(Math.random() * WALL_COLORS.length)].hex);
                    setRoofColor(ROOF_COLORS[Math.floor(Math.random() * ROOF_COLORS.length)].hex);
                    setFenceColor(FENCE_COLORS[Math.floor(Math.random() * FENCE_COLORS.length)].hex);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Sugerir Pintura</span>
                </button>
              </div>

              {/* Seção 1: Pintura da Casa & Cercas */}
              <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
                <div className="flex items-center gap-2 font-display font-bold text-base text-[#4e2a12]">
                  <Home className="w-5 h-5 text-[#d97706]" />
                  <span>Pintura da Casa, Abrigos & Cercas da Fazenda</span>
                </div>

                <div className="flex flex-col md:flex-row items-center gap-6">
                  {/* Prévia Visual 32-Bit da Casa + Cerca */}
                  <div className="shrink-0 flex flex-col items-center gap-1.5">
                    <svg
                      viewBox="0 0 68 48"
                      className="w-40 h-28 rounded-xl bg-[#65bc2a] border-2 border-[#6b3b1a] shadow-inner"
                      shapeRendering="crispEdges"
                    >
                      <rect x="0" y="0" width="68" height="28" fill="#bae6fd" />
                      <rect x="0" y="28" width="68" height="20" fill="#65bc2a" />
                      <rect x="7" y="6" width="38" height="13" fill="#1a0f0c" />
                      <rect x="9" y="8" width="34" height="9" fill={roofColor} />
                      <rect x="9" y="8" width="34" height="3" fill="#ffffff" fillOpacity="0.22" />
                      <rect x="9" y="18" width="34" height="19" fill="#1a0f0c" />
                      <rect x="11" y="19" width="30" height="16" fill={wallColor} />
                      <rect x="15" y="19" width="2" height="16" fill="#000000" fillOpacity="0.16" />
                      <rect x="23" y="19" width="2" height="16" fill="#000000" fillOpacity="0.16" />
                      <rect x="33" y="19" width="2" height="16" fill="#000000" fillOpacity="0.16" />
                      <rect x="14" y="22" width="8" height="7" fill="#1a0f0c" />
                      <rect x="15" y="23" width="6" height="5" fill="#38bdf8" />
                      <rect x="27" y="22" width="8" height="13" fill="#1a0f0c" />
                      <rect x="28" y="23" width="6" height="11" fill="#9a5824" />
                      <rect x="44" y="27" width="20" height="3" fill="#1a0f0c" />
                      <rect x="44" y="28" width="20" height="1" fill={fenceColor} />
                      <rect x="44" y="32" width="20" height="3" fill="#1a0f0c" />
                      <rect x="44" y="33" width="20" height="1" fill={fenceColor} />
                      <rect x="46" y="23" width="5" height="14" fill="#1a0f0c" />
                      <rect x="47" y="24" width="3" height="12" fill={fenceColor} />
                      <rect x="57" y="23" width="5" height="14" fill="#1a0f0c" />
                      <rect x="58" y="24" width="3" height="12" fill={fenceColor} />
                    </svg>
                    <span className="text-[11px] font-semibold text-[#6b3b1a]">
                      Prévia da Casa & Cerca
                    </span>
                  </div>

                  {/* Seletores de Cor das Paredes, Telhado e Cercas */}
                  <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        label: 'Cor das Paredes',
                        val: wallColor,
                        setVal: setWallColor,
                        presets: WALL_COLORS,
                      },
                      {
                        label: 'Cor do Telhado',
                        val: roofColor,
                        setVal: setRoofColor,
                        presets: ROOF_COLORS,
                      },
                      {
                        label: 'Cor das Cercas',
                        val: fenceColor,
                        setVal: setFenceColor,
                        presets: FENCE_COLORS,
                      },
                    ].map((grp) => (
                      <div key={grp.label} className="p-3 rounded-xl bg-[#FAF6EE] border border-[#E8DEC9]">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold text-[#4e2a12]">{grp.label}</span>
                          <span className="text-[10px] font-mono-num text-[#8C6D53] uppercase">
                            {grp.val}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {grp.presets.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => grp.setVal(c.hex)}
                              title={c.name}
                              className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition-transform ${
                                grp.val.toLowerCase() === c.hex.toLowerCase()
                                  ? 'border-[#160e0b] scale-110 ring-2 ring-[#d97706]'
                                  : 'border-[#6b3b1a]/40'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                          <label
                            title="Escolher qualquer cor personalizada"
                            className="w-7 h-7 rounded-lg border-2 border-dashed border-[#6b3b1a] flex items-center justify-center cursor-pointer bg-white text-xs font-bold text-[#4e2a12]"
                          >
                            <input
                              type="color"
                              value={grp.val}
                              onChange={(e) => grp.setVal(e.target.value)}
                              className="opacity-0 w-0 h-0 absolute"
                            />
                            +
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Seção 2: Guarda-Roupa do Fazendeiro & Nome da Fazenda */}
              <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
                <div className="flex items-center gap-2 font-display font-bold text-base text-[#4e2a12]">
                  <User className="w-5 h-5 text-[#2e7d32]" />
                  <span>Guarda-Roupa do Fazendeiro & Placa da Fazenda</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#4e2a12] mb-1">
                      Nome da Fazenda
                    </label>
                    <input
                      type="text"
                      maxLength={26}
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#D6C7B2] text-sm font-semibold text-[#3a2312]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4e2a12] mb-1">
                      Nome do Fazendeiro(a)
                    </label>
                    <input
                      type="text"
                      maxLength={18}
                      value={farmerName}
                      onChange={(e) => setFarmerName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF6EE] border border-[#D6C7B2] text-sm font-semibold text-[#3a2312]"
                    />
                  </div>
                </div>

                <div className="flex flex-col md:flex-row items-center gap-5 pt-1">
                  <div className="w-24 h-24 rounded-xl bg-[#f6dfad] border-2 border-[#6b3b1a] flex items-center justify-center shrink-0">
                    <FarmerPreviewSprite
                      shirtColor={shirtColor}
                      overallColor={overallColor}
                      hatColor={hatColor}
                      skinColor={skinColor}
                      className="w-20 h-20"
                    />
                  </div>

                  <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        label: 'Cor da Camisa',
                        val: shirtColor,
                        setVal: setShirtColor,
                        presets: SHIRT_COLORS,
                      },
                      {
                        label: 'Cor do Macacão',
                        val: overallColor,
                        setVal: setOverallColor,
                        presets: OVERALL_COLORS,
                      },
                      {
                        label: 'Cor do Chapéu',
                        val: hatColor,
                        setVal: setHatColor,
                        presets: HAT_COLORS,
                      },
                      {
                        label: 'Tom de Pele',
                        val: skinColor,
                        setVal: setSkinColor,
                        presets: SKIN_COLORS,
                      },
                    ].map((grp) => (
                      <div key={grp.label} className="p-2.5 rounded-xl bg-[#FAF6EE] border border-[#E8DEC9]">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-xs font-bold text-[#4e2a12]">{grp.label}</span>
                          <span className="text-[10px] font-mono-num text-[#8C6D53] uppercase">
                            {grp.val}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {grp.presets.map((c) => (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => grp.setVal(c.hex)}
                              title={c.name}
                              className={`w-6 h-6 rounded-lg border-2 cursor-pointer transition-transform ${
                                grp.val.toLowerCase() === c.hex.toLowerCase()
                                  ? 'border-[#160e0b] scale-110 ring-2 ring-[#2e7d32]'
                                  : 'border-[#6b3b1a]/40'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            />
                          ))}
                          <label
                            title="Escolher qualquer cor personalizada"
                            className="w-6 h-6 rounded-lg border-2 border-dashed border-[#6b3b1a] flex items-center justify-center cursor-pointer bg-white text-xs font-bold text-[#4e2a12]"
                          >
                            <input
                              type="color"
                              value={grp.val}
                              onChange={(e) => grp.setVal(e.target.value)}
                              className="opacity-0 w-0 h-0 absolute"
                            />
                            +
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl bg-[#E2D6C3] hover:bg-[#D5C5AC] text-[#4A3728] font-bold text-xs cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onUpdateCustomization({
                      farmName: farmName.trim() || state.world.farmName,
                      farmerName: farmerName.trim() || state.world.farmerName,
                      wallColor,
                      roofColor,
                      fenceColor,
                      shirtColor,
                      overallColor,
                      hatColor,
                      skinColor,
                    });
                    onClose();
                  }}
                  className="px-6 py-2.5 rounded-xl bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-display font-bold text-sm flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Palette className="w-4 h-4" />
                  <span>Pintar Casa, Cercas & Salvar Visual</span>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 7. CONFIGURAÇÕES DA PARTIDA (SALVAR E SAIR / SAIR SEM SALVAR)  */}
          {/* ============================================================== */}
          {activeModal === 'settings' && (() => {
            const cal = getCalendarInfo(state.day);
            return (
              <div className="space-y-4">
                {/* Resumo da Partida Atual */}
                <div className="p-4 rounded-xl bg-[#fffdf7] border-2 border-[#c9934c] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-[#e8c688] border-2 border-[#9a5d2e] flex items-center justify-center">
                      <Settings className="w-6 h-6 text-[#4e2a12]" />
                    </div>
                    <div>
                      <div className="text-base font-display font-bold text-[#4e2a12]">
                        {state.world.farmName}
                      </div>
                      <div className="text-xs text-[#6b3b1a]">
                        Fazendeiro(a): <strong className="text-[#4e2a12]">{state.world.farmerName}</strong> · Nível {state.level}
                      </div>
                      <div className="text-[11px] font-mono-num text-[#78350f] mt-0.5">
                        {cal.monthLabel} · Dia {cal.dayOfMonth} (Dia Total #{state.day}) · ${state.coins.toLocaleString('pt-BR')}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className="px-3.5 py-2 rounded-xl bg-[#f5e1b9] hover:bg-[#e8c688] border-2 border-[#9a5d2e] text-xs font-bold text-[#4e2a12] flex items-center gap-2 cursor-pointer"
                    >
                      {isMuted ? (
                        <>
                          <VolumeX className="w-4 h-4 text-[#b91c1c]" />
                          <span>Som: Desativado</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4 text-[#15803d]" />
                          <span>Som: Ativado</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Informação de Autosave */}
                <div className="p-3.5 rounded-xl bg-[#f0fdf4] border-2 border-[#86efac] flex items-center gap-3 text-xs text-[#14532d]">
                  <ShieldCheck className="w-5 h-5 text-[#15803d] shrink-0" />
                  <div>
                    <strong>Autosave Mensal Ativo:</strong> O jogo salva automaticamente o seu progresso a cada novo mês ({DAYS_PER_MONTH} dias agrícolas), além de permitir salvamento manual a qualquer momento.
                  </div>
                </div>

                {/* Opções de Saída para a Página Inicial */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Card 1: Salvar e Sair para o Início */}
                  <div className="p-4 rounded-xl bg-[#fffdf7] border-2 border-[#2e7d32] flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-display font-bold text-[#14532d]">
                        <Save className="w-4 h-4 text-[#2e7d32]" />
                        <span>Salvar e Sair para o Início</span>
                      </div>
                      <p className="text-xs text-[#5C4332] mt-1">
                        Grava imediatamente todo o progresso atual da sua fazenda no slot de salvamento e retorna com segurança para a Página Inicial.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onSaveAndExitToHome}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#2e7d32] hover:bg-[#1b5e20] text-white font-display font-bold text-xs md:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      <Save className="w-4 h-4" />
                      <span>Salvar e Sair para o Início</span>
                    </button>
                  </div>

                  {/* Card 2: Sair sem Salvar */}
                  <div className="p-4 rounded-xl bg-[#fffdf7] border-2 border-[#c2410c] flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-display font-bold text-[#9a3412]">
                        <LogOut className="w-4 h-4 text-[#c2410c]" />
                        <span>Sair sem Salvar</span>
                      </div>
                      <p className="text-xs text-[#5C4332] mt-1">
                        Retorna diretamente para a Página Inicial descartando as alterações feitas desde o último salvamento manual ou autosave mensal.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onExitWithoutSavingToHome}
                      className="w-full py-2.5 px-4 rounded-xl bg-[#c2410c] hover:bg-[#9a3412] text-white font-display font-bold text-xs md:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sair sem Salvar para o Início</span>
                    </button>
                  </div>
                </div>

                {/* Rodapé: Apenas Salvar e Continuar ou Voltar ao Jogo */}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#c9934c]">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveGame();
                      onClose();
                    }}
                    className="px-4 py-2 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Apenas Salvar e Continuar Jogando</span>
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-xl bg-[#E2D6C3] hover:bg-[#D5C5AC] text-[#4A3728] font-bold text-xs cursor-pointer"
                  >
                    Voltar ao Jogo
                  </button>
                </div>
              </div>
            );
          })()}

          {/* ============================================================== */}
          {/* 8. CARAVANA DO MERCADOR VIAJANTE (3 OFERTAS EXCLUSIVAS)        */}
          {/* ============================================================== */}
          {activeModal === 'merchant' && (() => {
            const merch = state.dynamicEvents?.merchant;
            const crowsScared = state.dynamicEvents?.crowsScaredTotal || 0;
            const alchemyCharges = state.dynamicEvents?.alchemicalFertilizerCharges || 0;

            if (!merch || !merch.active) {
              return (
                <div className="p-6 rounded-2xl bg-[#FFFDF8] border-2 border-[#D4B074] text-center space-y-3">
                  <div className="text-lg font-display font-bold text-[#4e2a12]">
                    A Caravana do Mercador Viajante já seguiu viagem!
                  </div>
                  <p className="text-xs text-[#6E5644] max-w-md mx-auto">
                    O Mercador Viajante estaciona na estrada superior da fazenda todas as <strong>Terças e Sextas-feiras</strong> entre <strong>09:00 e 16:00</strong> por 60 segundos reais.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2 rounded-xl bg-[#4e2a12] text-[#fde047] font-bold text-xs cursor-pointer"
                  >
                    Voltar ao Mapa
                  </button>
                </div>
              );
            }

            return (
              <div className="space-y-4">
                {/* Banner Roxo & Dourado da Caravana com Contador Regressivo */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-[#4c1d95] to-[#6b21a8] border-2 border-[#facc15] text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#facc15] text-[#3b0764] font-mono-num font-bold text-xs">
                        ★ CARAVANA NA ESTRADA
                      </span>
                      <span className="text-xs font-mono-num text-[#fef08a]">
                        Corvos Espantados na Fazenda: {crowsScared}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base md:text-lg text-[#fef08a] mt-1">
                      3 Ofertas Exclusivas de Caravana (Limite de 1 compra por item na visita)
                    </h3>
                    <p className="text-xs text-[#e9d5ff]">
                      Sementes raras fora de estação, Adubo Alquímico (+50% fertilidade do solo) e Compra Urgente pagando o DOBRO do preço base!
                    </p>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <div
                      className={`px-3.5 py-2 rounded-xl border-2 font-mono-num font-bold text-sm ${
                        merch.remainingSec <= 15
                          ? 'bg-[#991b1b] border-[#fca5a5] text-white animate-pulse'
                          : 'bg-[#3b0764] border-[#facc15] text-[#fde047]'
                      }`}
                    >
                      Parte em: {Math.ceil(merch.remainingSec)}s
                    </div>
                    {alchemyCharges > 0 && (
                      <span className="text-[11px] font-mono-num text-[#fde047]">
                        Cargas Alquímicas Ativas (+50% solo): {alchemyCharges}x
                      </span>
                    )}
                  </div>
                </div>

                {/* Status de Capacidade do Silo e Celeiro */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#FAF4E8] border border-[#D4B074] flex items-center justify-between">
                    <span className="font-bold text-[#4e2a12]">Espaço no Silo (Sementes/Adubo):</span>
                    <span className="font-mono-num font-bold text-[#92400E]">
                      {siloOcc.total}/{storageDef.siloCapacity} ({siloFreeSpace} livres)
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#FAF4E8] border border-[#D4B074] flex items-center justify-between">
                    <span className="font-bold text-[#4e2a12]">Estoque no Celeiro (Produtos):</span>
                    <span className="font-mono-num font-bold text-[#15803D]">
                      {totalInventoryCount}/{storageDef.barnCapacity}
                    </span>
                  </div>
                </div>

                {/* Lista das 3 Ofertas do Mercador */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {merch.offers.map((offer) => {
                    const isSeed = offer.kind === 'rare_seed';
                    const isAlchemy = offer.kind === 'alchemical_fertilizer';
                    const isUrgentBuy = offer.kind === 'urgent_buy';

                    const haveArtisanQty =
                      isUrgentBuy && offer.productId
                        ? state.inventory[offer.productId] || 0
                        : 0;
                    const needsSiloSpace = isSeed || isAlchemy;
                    const siloFits = !needsSiloSpace || siloFreeSpace >= offer.quantity;
                    const canAffordBuy = !needsSiloSpace || state.coins >= offer.priceCoins;
                    const canFulfillUrgent =
                      !isUrgentBuy || haveArtisanQty >= offer.quantity;

                    const canExecute =
                      !offer.purchased &&
                      (isUrgentBuy ? canFulfillUrgent : siloFits && canAffordBuy);

                    return (
                      <div
                        key={offer.id}
                        className={`p-4 rounded-xl border-2 flex flex-col justify-between gap-3 ${
                          offer.purchased
                            ? 'bg-[#EFE5D4]/65 border-[#D6C7B2] opacity-75'
                            : isUrgentBuy
                            ? 'bg-[#FFFDF5] border-[#D97706] shadow-sm'
                            : isAlchemy
                            ? 'bg-[#FAF5FF] border-[#9333EA] shadow-sm'
                            : 'bg-white border-[#15803D] shadow-sm'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded font-mono-num font-bold text-[10px] ${
                                isUrgentBuy
                                  ? 'bg-[#FEF3C7] text-[#92400E]'
                                  : isAlchemy
                                  ? 'bg-[#F3E8FF] text-[#6B21A8]'
                                  : 'bg-[#DCFCE7] text-[#14532D]'
                              }`}
                            >
                              {isSeed && '1. SEMENTE RARA / FORA DE ESTAÇÃO'}
                              {isAlchemy && '2. ADUBO ALQUÍMICO (+50% SOLO)'}
                              {isUrgentBuy && '3. COMPRA URGENTE (2X PREÇO)'}
                            </span>
                            {offer.purchased && (
                              <span className="px-2 py-0.5 rounded bg-[#15803D] text-white font-bold text-[10px]">
                                CONCLUÍDO
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-3 pt-1">
                            <div className="w-12 h-12 rounded-xl bg-[#F5EFE4] border border-[#E2D6C3] flex items-center justify-center shrink-0">
                              {isSeed && offer.cropId && (
                                <CropSprite cropId={offer.cropId} progress={100} className="w-9 h-9" />
                              )}
                              {isAlchemy && (
                                <Sparkles className="w-7 h-7 text-[#9333EA]" />
                              )}
                              {isUrgentBuy && offer.productId && (
                                <ProductIcon productId={offer.productId} className="w-9 h-9" />
                              )}
                            </div>
                            <div>
                              <h4 className="font-bold text-sm text-[#2C2219] leading-snug">
                                {offer.title}
                              </h4>
                              <div className="text-xs font-mono-num font-bold mt-0.5 text-[#B45309]">
                                {isUrgentBuy
                                  ? `Você Recebe: +$${offer.priceCoins}`
                                  : `Custo: $${offer.priceCoins} (${offer.quantity} un.)`}
                              </div>
                            </div>
                          </div>

                          <p className="text-xs text-[#5C4738] leading-relaxed">
                            {offer.description}
                          </p>

                          {isUrgentBuy && offer.productId && (
                            <div className="p-2 rounded-lg bg-[#FAF6EE] border border-[#E8DEC9] flex items-center justify-between text-xs font-mono-num">
                              <span>No seu Celeiro:</span>
                              <span
                                className={`font-bold ${
                                  haveArtisanQty >= offer.quantity
                                    ? 'text-[#15803D]'
                                    : 'text-[#B91C1C]'
                                }`}
                              >
                                {haveArtisanQty}/{offer.quantity} {PRODUCTS[offer.productId].name}
                              </span>
                            </div>
                          )}

                          {needsSiloSpace && !siloFits && !offer.purchased && (
                            <div className="text-[11px] font-bold text-[#B91C1C]">
                              Silo sem espaço ({siloFreeSpace} vagas livres, precisa de {offer.quantity})!
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => onMerchantDeal(offer.id)}
                          disabled={!canExecute}
                          className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold text-white disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5 ${
                            offer.purchased
                              ? 'bg-[#6E5644]'
                              : isUrgentBuy
                              ? 'bg-[#D97706] hover:bg-[#B45309]'
                              : isAlchemy
                              ? 'bg-[#7E22CE] hover:bg-[#6B21A8]'
                              : 'bg-[#2E7D32] hover:bg-[#1B5E20]'
                          }`}
                        >
                          {offer.purchased ? (
                            <>
                              <Check className="w-4 h-4" />
                              <span>Negócio Fechado</span>
                            </>
                          ) : isUrgentBuy ? (
                            <span>Vender por +${offer.priceCoins} (2x!)</span>
                          ) : (
                            <span>Comprar por ${offer.priceCoins}</span>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
