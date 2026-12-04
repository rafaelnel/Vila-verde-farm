import React from 'react';
import { GameState, MachineType, PRODUCTS, RECIPES } from '../../types';
import { MachineSprite, ProductIcon } from '../Sprites';
import { Lock, Sparkles } from 'lucide-react';

interface MachineBuildingModalProps {
  state: GameState;
  machineType: MachineType;
  onUnlockMachine: (type: MachineType) => void;
  onStartRecipe: (recipeId: string) => void;
  onCollectMachine: (type: MachineType) => void;
}

const MACHINE_DESCRIPTIONS: Record<MachineType, string> = {
  windmill:
    'Moa Trigo em Farinha fina e transforme Milho em Ração Nutritiva para alimentar todos os seus animais.',
  dairy:
    'Transforme o Leite fresco das vacas em Queijos Maturados e Manteiga Artesanal de alto valor.',
  bakery:
    'Asse Pães Caseiros, Pão de Mel Real e Torta Real de Morango com as colheitas da fazenda.',
};

export const MachineBuildingModal: React.FC<MachineBuildingModalProps> = ({
  state,
  machineType,
  onUnlockMachine,
  onStartRecipe,
  onCollectMachine,
}) => {
  const machine = state.machines[machineType];
  const machineRecipes = RECIPES.filter((r) => r.machine === machineType);
  const isLockedLevel = state.level < machine.unlockLevel;
  const activeRecipe = machine.activeRecipeId
    ? RECIPES.find((r) => r.id === machine.activeRecipeId)
    : null;
  const marinaActive = state.staff.harvester.hired && state.staff.harvester.active;

  // Fase 1: Construção ainda não comprada — mostra exclusivamente o painel para construir este lugar
  if (!machine.unlocked) {
    return (
      <div className="space-y-4">
        <div className="p-5 rounded-xl bg-white border-2 border-[#D4B074] flex flex-col items-center text-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-[#FAF4E8] border-2 border-[#C8B294] flex items-center justify-center">
            <MachineSprite type={machine.id} isWorking={false} className="w-16 h-16" />
          </div>

          <div className="space-y-1.5 max-w-md">
            <span className="inline-block px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#D97706] text-[#92400E] text-[11px] font-bold">
              Terreno Disponível para Construção
            </span>
            <h3 className="font-display font-bold text-xl text-[#2C2219]">
              Construir {machine.name}
            </h3>
            <p className="text-xs text-[#5C4738] leading-relaxed">
              {MACHINE_DESCRIPTIONS[machineType]}
            </p>
          </div>

          <div className="w-full max-w-md p-3 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] text-left">
            <div className="text-[11px] font-bold text-[#4E2A12] mb-2">
              Receitas desbloqueadas neste local:
            </div>
            <div className="flex flex-wrap gap-2">
              {machineRecipes.map((rec) => (
                <div
                  key={rec.id}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-[#E2D6C3] text-xs font-semibold text-[#2C2219]"
                >
                  <ProductIcon productId={rec.outputId} className="w-4 h-4 shrink-0" />
                  <span>{rec.name}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="w-full max-w-sm pt-1">
            {isLockedLevel ? (
              <div className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs font-bold text-[#9A3412]">
                <Lock className="w-4 h-4" />
                <span>Desbloqueia no Nível {machine.unlockLevel} da Fazenda</span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onUnlockMachine(machine.id)}
                  disabled={state.coins < machine.buildPrice}
                  className="w-full py-3 px-5 rounded-xl text-sm font-bold bg-[#3B2818] text-white hover:bg-[#2A1B0E] disabled:opacity-40 cursor-pointer shadow-sm"
                >
                  Construir {machine.name} (${machine.buildPrice})
                </button>
                {state.coins < machine.buildPrice && (
                  <p className="text-[11px] text-[#B91C1C] font-semibold mt-1.5">
                    Faltam ${machine.buildPrice - state.coins} moedas para construir.
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Fase 2: Construção já comprada — mostra somente as informações e produção deste lugar
  return (
    <div className="space-y-4">
      <div className="p-5 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0E7D8] pb-3.5">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-xl bg-[#F5EFE4] border border-[#D4B074] flex items-center justify-center shrink-0">
              <MachineSprite
                type={machine.id}
                isWorking={Boolean(machine.activeRecipeId)}
                className="w-12 h-12"
              />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-lg text-[#2C2219]">{machine.name}</h3>
                {marinaActive && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#DCFCE7] border border-[#15803D] text-[#14532D] font-mono-num font-bold text-[10px]">
                    <Sparkles className="w-3 h-3" />
                    Auto (Marina)
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6E5644] mt-0.5">
                {activeRecipe
                  ? `Produzindo ${PRODUCTS[activeRecipe.outputId].name}... (${Math.floor(
                      machine.progress
                    )}%)`
                  : machine.readyOutputId
                  ? `Pronto para recolher: ${machine.readyCount}x ${
                      PRODUCTS[machine.readyOutputId].name
                    }!`
                  : 'Livre para iniciar uma nova receita'}
              </p>
            </div>
          </div>

          {machine.readyOutputId && (
            <button
              type="button"
              onClick={() => onCollectMachine(machine.id)}
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] cursor-pointer animate-pulse shadow-sm"
            >
              Recolher {machine.readyCount}x {PRODUCTS[machine.readyOutputId].name}
            </button>
          )}
        </div>

        {activeRecipe && (
          <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B] space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-[#78350F]">
              <span>Produzindo: {PRODUCTS[activeRecipe.outputId].name}</span>
              <span className="font-mono-num">{Math.floor(machine.progress)}%</span>
            </div>
            <div className="w-full h-2.5 bg-[#FDE68A] rounded-full overflow-hidden border border-[#D97706]">
              <div
                className="h-full bg-[#D97706] transition-all"
                style={{ width: `${Math.min(100, Math.round(machine.progress))}%` }}
              />
            </div>
          </div>
        )}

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
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-sm text-[#2C2219]">
                      {recipe.name} ({recipe.outputCount}x)
                    </h4>
                    <p className="text-xs text-[#6E5644] mt-0.5">{recipe.description}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-mono-num">
                      {recipe.ingredients.map((ing) => {
                        const have = state.inventory[ing.itemId] || 0;
                        const enough = have >= ing.count;
                        return (
                          <span
                            key={ing.itemId}
                            className={
                              enough ? 'text-[#15803D] font-semibold' : 'text-[#B91C1C]'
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
                  type="button"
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
      </div>
    </div>
  );
};
