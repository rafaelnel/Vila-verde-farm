import React from 'react';
import {
  ActiveModal,
  AnimalType,
  CropId,
  GameModalTab,
  GameState,
  GroveType,
  MachineType,
  ProductId,
  StaffId,
  WorkerRulesState,
  WorldConfig,
  getPlayerFatigueSpeedMultiplier,
} from '../types';
import { MarketModal } from './modals/MarketModal';
import { BarnModal } from './modals/BarnModal';
import { ArtisanModal } from './modals/ArtisanModal';
import { StaffModal } from './modals/StaffModal';
import { OrdersModal } from './modals/OrdersModal';
import { HouseCustomizeModal } from './modals/HouseCustomizeModal';
import { SettingsModal } from './modals/SettingsModal';
import { MerchantModal } from './modals/MerchantModal';
import { SleepModal } from './modals/SleepModal';
import { Home, Moon, X } from 'lucide-react';

export type ModalTab = ActiveModal;

interface GameModalsProps {
  activeModal: ActiveModal;
  onClose: () => void;
  onNavigateModal?: (modal: ActiveModal) => void;
  state: GameState;
  totalInventoryCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onBuySeed: (cropId: CropId, amount: number) => void;
  onBuyFertilizer: (amount: number) => void;
  onBuyFeed: (amount: number) => void;
  onUpgradeTool: (
    type: 'wateringCan' | 'sickle' | 'tractor' | 'barn' | 'lot' | 'scarecrow'
  ) => void;
  onUnlockAnimalPen: (type: AnimalType) => void;
  onBuyAnimal: (type: AnimalType) => void;
  onSellProduct: (productId: ProductId, amount: number | 'all') => void;
  onSellAllBarn: () => void;
  onUnlockMachine: (type: MachineType) => void;
  onStartRecipe: (recipeId: string) => void;
  onCollectMachine: (type: MachineType) => void;
  onHireStaff: (staffId: StaffId) => void;
  onToggleStaff: (staffId: StaffId) => void;
  onTrainStaff: (staffId: StaffId) => void;
  onLearnSkill: (skillId: 'agronomy' | 'artisan' | 'commerce') => void;
  onUpdateWorkerRules: (updates: Partial<WorkerRulesState>) => void;
  onUnlockOrUpgradeGrove: (groveType: GroveType) => void;
  onCollectGrove: (groveType: GroveType) => void;
  onCompleteOrder: (orderId: string) => void;
  onMerchantDeal: (offerId: string) => void;
  onSleepUntilMorning: () => void;
  onManualSave: () => void;
  onSaveAndExitToHome: () => void;
  onExitWithoutSavingToHome: () => void;
  onOpenWorldManager: () => void;
  onUpdateCustomization: (updates: Partial<WorldConfig>) => void;
}

const MODAL_HEADERS: Record<
  GameModalTab,
  { title: string; subtitle: string }
> = {
  market: {
    title: 'Loja Agrícola, Sementes & Expansões',
    subtitle: 'Adquira sementes da estação, ferramentas, currais, pomar, apiário e expanda o Silo',
  },
  barn: {
    title: 'Complexo Celeiro & Torre do Silo',
    subtitle: 'Inspecione o interior físico dos estoques e negocie produtos com bônus de estrelas',
  },
  artisan: {
    title: 'Usinas & Produção Artesanal',
    subtitle: 'Transforme Trigo, Milho, Leite, Ovos, Mel e Morangos em produtos nobres',
  },
  staff: {
    title: 'Equipe, Regras Inteligentes & Especialização',
    subtitle: 'Evolua suas habilidades, contrate ajudantes e configure o trabalho autônomo',
  },
  orders: {
    title: 'Quadro de Encomendas, Contratos VIP & Finanças',
    subtitle: 'Entregue pedidos para subir corações com a vila e bater a meta de Domingo',
  },
  customize: {
    title: 'Sede da Fazenda: Pintura & Guarda-Roupa',
    subtitle: 'Personalize as cores da casa, cercas e visual 32-bit do fazendeiro',
  },
  house: {
    title: 'Casa da Fazenda',
    subtitle: 'Escolha entre descansar até as 06:00 ou personalizar sua casa',
  },
  settings: {
    title: 'Configurações, Áudio & Salvamento',
    subtitle: 'Gerencie o som 8-bit, salve manualmente ou retorne à tela inicial de mundos',
  },
  merchant: {
    title: 'Caravana do Mercador Viajante',
    subtitle: 'Ofertas exóticas por 60 segundos na estrada superior da fazenda',
  },
  sleep: {
    title: 'Descansar até o Amanhecer (06:00)',
    subtitle: 'Confira o checklist das lavouras regadas e passe para o próximo dia',
  },
};

export const GameModals: React.FC<GameModalsProps> = ({
  activeModal,
  onClose,
  onNavigateModal,
  state,
  totalInventoryCount,
  isMuted,
  onToggleMute,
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
  onHireStaff,
  onToggleStaff,
  onTrainStaff,
  onLearnSkill,
  onUpdateWorkerRules,
  onUnlockOrUpgradeGrove,
  onCollectGrove,
  onCompleteOrder,
  onMerchantDeal,
  onSleepUntilMorning,
  onManualSave,
  onSaveAndExitToHome,
  onExitWithoutSavingToHome,
  onOpenWorldManager,
  onUpdateCustomization,
}) => {
  // 'mine', 'fishing' e 'workbench' possuem modais dedicados próprios no topo da árvore
  if (
    !activeModal ||
    activeModal === 'mine' ||
    activeModal === 'fishing' ||
    activeModal === 'workbench'
  ) {
    return null;
  }

  const header = MODAL_HEADERS[activeModal];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className={`w-full ${
          activeModal === 'house'
            ? 'max-w-md'
            : activeModal === 'sleep'
            ? 'max-w-xl'
            : 'max-w-4xl'
        } max-h-[88vh] rounded-2xl bg-[#FAF6EE] border-4 border-[#3B2818] shadow-2xl flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Rústico Unificado */}
        <div className="px-5 py-3.5 bg-[#3B2818] text-[#FAF6EE] flex items-center justify-between gap-3 border-b-2 border-[#6B3B1A]">
          <div>
            <h2 className="font-display font-bold text-base sm:text-lg text-[#FEF3C7]">
              {header.title}
            </h2>
            <p className="text-[11px] text-[#E2D6C3] hidden sm:block">
              {header.subtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5C3A1E] hover:bg-[#784B27] text-xs font-bold text-[#FEF3C7] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
            <span>Fechar</span>
          </button>
        </div>

        {/* Corpo do Modal */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 text-[#2C2219]">
          {activeModal === 'market' && (
            <MarketModal
              state={state}
              onBuySeed={onBuySeed}
              onBuyFertilizer={onBuyFertilizer}
              onBuyFeed={onBuyFeed}
              onUpgradeTool={onUpgradeTool}
              onUnlockAnimalPen={onUnlockAnimalPen}
              onBuyAnimal={onBuyAnimal}
              onUnlockOrUpgradeGrove={onUnlockOrUpgradeGrove}
              onCollectGrove={onCollectGrove}
            />
          )}

          {activeModal === 'barn' && (
            <BarnModal
              state={state}
              totalInventoryCount={totalInventoryCount}
              onUpgradeTool={onUpgradeTool}
              onSellProduct={onSellProduct}
              onSellAllBarn={onSellAllBarn}
            />
          )}

          {activeModal === 'artisan' && (
            <ArtisanModal
              state={state}
              onUnlockMachine={onUnlockMachine}
              onStartRecipe={onStartRecipe}
              onCollectMachine={onCollectMachine}
            />
          )}

          {activeModal === 'staff' && (
            <StaffModal
              state={state}
              onHireStaff={onHireStaff}
              onToggleStaff={onToggleStaff}
              onTrainStaff={onTrainStaff}
              onLearnSkill={onLearnSkill}
              onUpdateWorkerRules={onUpdateWorkerRules}
              onNavigateModal={onNavigateModal}
            />
          )}

          {activeModal === 'orders' && (
            <OrdersModal state={state} onCompleteOrder={onCompleteOrder} />
          )}

          {activeModal === 'customize' && (
            <HouseCustomizeModal
              state={state}
              onUpdateCustomization={onUpdateCustomization}
            />
          )}

          {activeModal === 'house' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#EFE5D4] border border-[#C8B294] flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#3B2818]">{state.world.farmName}</span>
                <span className="font-mono-num font-semibold text-[#5C4738]">
                  Acordado há {Math.floor(state.hoursAwake || 0)}h
                  {(state.hoursAwake || 0) > 24 && (
                    <span className="ml-1.5 text-[#B91C1C] font-bold">
                      (Lento: {Math.round(getPlayerFatigueSpeedMultiplier(state.hoursAwake) * 100)}%)
                    </span>
                  )}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={onSleepUntilMorning}
                  className="p-4 rounded-xl bg-[#312e81] hover:bg-[#3730a3] border-2 border-[#818cf8] text-white flex flex-col items-center justify-center gap-2 text-center cursor-pointer shadow-sm transition-transform hover:scale-[1.01]"
                >
                  <div className="w-11 h-11 rounded-full bg-[#1e1b4b] border border-[#facc15] flex items-center justify-center">
                    <Moon className="w-5 h-5 text-[#fde047]" />
                  </div>
                  <div className="font-display font-bold text-sm text-[#fef08a]">Ir Dormir</div>
                  <div className="text-[11px] text-[#e0e7ff]">
                    Entra na casa e descansa até 06:00
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateModal && onNavigateModal('customize')}
                  className="p-4 rounded-xl bg-[#FAF5EC] hover:bg-[#EFE5D4] border-2 border-[#C8B294] text-[#2C2219] flex flex-col items-center justify-center gap-2 text-center cursor-pointer shadow-sm transition-transform hover:scale-[1.01]"
                >
                  <div className="w-11 h-11 rounded-full bg-[#3B2818] border border-[#D4B074] flex items-center justify-center">
                    <Home className="w-5 h-5 text-[#FACC15]" />
                  </div>
                  <div className="font-display font-bold text-sm text-[#3B2818]">
                    Mexer na Casa
                  </div>
                  <div className="text-[11px] text-[#5C4738]">
                    Pintura da sede, cercas e roupas
                  </div>
                </button>
              </div>
            </div>
          )}

          {activeModal === 'settings' && (
            <SettingsModal
              state={state}
              isMuted={isMuted}
              onToggleMute={onToggleMute}
              onManualSave={onManualSave}
              onSaveAndExitToHome={onSaveAndExitToHome}
              onExitWithoutSavingToHome={onExitWithoutSavingToHome}
              onOpenWorldManager={onOpenWorldManager}
              onClose={onClose}
            />
          )}

          {activeModal === 'merchant' && (
            <MerchantModal
              state={state}
              onMerchantDeal={onMerchantDeal}
              onClose={onClose}
            />
          )}

          {activeModal === 'sleep' && (
            <SleepModal
              state={state}
              onSleepUntilMorning={onSleepUntilMorning}
              onNavigateModal={(modal) => onNavigateModal && onNavigateModal(modal)}
              onClose={onClose}
            />
          )}
        </div>
      </div>
    </div>
  );
};
