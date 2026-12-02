import React from 'react';
import { GameState, MachineType, PRODUCTS, RECIPES } from '../../types';
import { MachineSprite, ProductIcon } from '../Sprites';
import { Sparkles } from 'lucide-react';

interface ArtisanModalProps {
  state: GameState;
  onUnlockMachine: (type: MachineType) => void;
  onStartRecipe: (recipeId: string) => void;
  onCollectMachine: (type: MachineType) => void;
}

export const ArtisanModal: React.FC<ArtisanModalProps> = ({
  state,
  onUnlockMachine,
  onStartRecipe,
  onCollectMachine,
}) => {
  return (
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
  );
};
