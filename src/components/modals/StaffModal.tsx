import React from 'react';
import {
  ActiveModal,
  FARMER_SKILL_DEFS,
  FarmerRuleMode,
  GameState,
  MAX_SKILL_LEVEL,
  MAX_STAFF_LEVEL,
  STAFF_MEMBERS,
  StaffId,
  WorkerRulesState,
  getStaffTrainCost,
  getStaffUnlockStatus,
} from '../../types';
import {
  Check,
  Hammer,
  Lock,
  Mountain,
  Pause,
  Play,
  Sliders,
  Sparkles,
  UserCheck,
  Wrench,
} from 'lucide-react';

export interface StaffModalProps {
  state: GameState;
  onHireStaff: (staffId: StaffId) => void;
  onToggleStaff: (staffId: StaffId) => void;
  onTrainStaff: (staffId: StaffId) => void;
  onLearnSkill: (skillId: 'agronomy' | 'artisan' | 'commerce') => void;
  onUpdateWorkerRules: (updates: Partial<WorkerRulesState>) => void;
  onNavigateModal?: (modal: ActiveModal) => void;
}

export const StaffModal: React.FC<StaffModalProps> = ({
  state,
  onHireStaff,
  onToggleStaff,
  onTrainStaff,
  onLearnSkill,
  onUpdateWorkerRules,
  onNavigateModal,
}) => {
  const skills = state.farmerSkills || {
    skillPoints: 0,
    agronomy: 0,
    artisan: 0,
    commerce: 0,
  };
  const workerRules: WorkerRulesState = state.workerRules || {
    farmerMode: 'most_expensive',
    harvesterMinStock: { flour: 2, animal_feed: 5 },
    merchantProtectOrders: true,
  };

  return (
    <div className="space-y-6">
      {/* 1. Árvore de Habilidades e Especialização do Fazendeiro */}
      <div className="p-4 rounded-xl bg-[#FAF5EC] border-2 border-[#D4B074] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display font-bold text-base text-[#2C2219] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D97706]" />
              <span>Árvore de Especialização de {state.world.farmerName}</span>
            </h3>
            <p className="text-xs text-[#5C4738] mt-0.5">
              Você ganha <strong>+1 Ponto de Habilidade</strong> a cada novo Nível da Fazenda para especializar sua produção.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-mono-num font-bold ${
              skills.skillPoints > 0
                ? 'bg-[#D97706] text-white animate-pulse'
                : 'bg-[#EFE5D4] text-[#5C4738]'
            }`}
          >
            Pontos Disponíveis: {skills.skillPoints}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {(['agronomy', 'artisan', 'commerce'] as const).map((skillId) => {
            const def = FARMER_SKILL_DEFS[skillId];
            const currentLvl = skills[skillId] || 0;
            const isMax = currentLvl >= MAX_SKILL_LEVEL;

            return (
              <div
                key={skillId}
                className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-bold text-sm text-[#2C2219]">{def.name}</h4>
                    <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-mono-num font-bold text-xs">
                      Nv.{currentLvl}/{def.maxLevel}
                    </span>
                  </div>
                  <div className="text-[11px] font-semibold text-[#B45309] mt-0.5">
                    {def.subtitle}
                  </div>
                  <p className="text-xs text-[#6E5644] mt-1.5">{def.description}</p>
                  <div className="mt-2 p-2 rounded-lg bg-[#ECFDF5] border border-[#86EFAC] text-[11px] font-semibold text-[#14532D]">
                    {def.bonusPerLevel}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#F0E7D8] flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {Array.from({ length: def.maxLevel }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-4 h-2 rounded-full ${
                          i < currentLvl ? 'bg-[#D97706]' : 'bg-[#E2D6C3]'
                        }`}
                      />
                    ))}
                  </div>
                  {isMax ? (
                    <span className="text-xs font-bold text-[#15803D]">MÁXIMO</span>
                  ) : (
                    <button
                      onClick={() => onLearnSkill(skillId)}
                      disabled={skills.skillPoints <= 0}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                    >
                      Aprender (1 pt)
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. Equipe de Funcionários, Requisitos de Infraestrutura & Regras Inteligentes */}
      <div className="space-y-3">
        <div className="p-3.5 rounded-xl bg-[#EFE5D4] border border-[#C8B294] flex flex-wrap items-center justify-between gap-2 text-xs text-[#3B2818]">
          <div>
            <strong>Automação por Conquista & Regras Inteligentes:</strong> Construa a infraestrutura na <strong>Oficina</strong>, extraia minérios na <strong>Mina</strong> e configure como cada funcionário deve trabalhar!
          </div>
          {onNavigateModal && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => onNavigateModal('workbench')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#3B2818] text-[#FAF6EE] font-bold hover:bg-[#2A1B0E] cursor-pointer"
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Abrir Oficina</span>
              </button>
              <button
                onClick={() => onNavigateModal('mine')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#78350F] text-[#FEF3C7] font-bold hover:bg-[#5C200C] cursor-pointer"
              >
                <Mountain className="w-3.5 h-3.5" />
                <span>Abrir Mina</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(Object.keys(STAFF_MEMBERS) as StaffId[]).map((staffId) => {
            const def = STAFF_MEMBERS[staffId];
            const stf = state.staff[staffId];
            const currentLvl = stf.level || 1;
            const isMaxLvl = currentLvl >= MAX_STAFF_LEVEL;
            const trainCost = getStaffTrainCost(staffId, currentLvl);
            const unlockStatus = getStaffUnlockStatus(staffId, state);

            return (
              <div
                key={staffId}
                className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-base text-[#2C2219]">{def.name}</h4>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            stf.hired
                              ? stf.active
                                ? 'bg-[#DCFCE7] text-[#15803D]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                              : 'bg-[#F3ECE1] text-[#6E5644]'
                          }`}
                        >
                          {stf.hired
                            ? stf.active
                              ? `Trabalhando · Nv.${currentLvl}/${MAX_STAFF_LEVEL}`
                              : `Pausado · Nv.${currentLvl}/${MAX_STAFF_LEVEL}`
                            : 'Não Contratado'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-[#B45309] mt-0.5">
                        {def.role}
                      </div>
                    </div>

                    {stf.hired && (
                      <button
                        onClick={() => onToggleStaff(staffId)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                          stf.active
                            ? 'bg-[#FEF3C7] text-[#92400E] hover:bg-[#FDE68A]'
                            : 'bg-[#2E7D32] text-white hover:bg-[#1B5E20]'
                        }`}
                      >
                        {stf.active ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            <span>Pausar</span>
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5" />
                            <span>Ativar</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[#6E5644] leading-relaxed">{def.specialty}</p>

                  {/* Checklist de Requisitos de Desbloqueio (Quando ainda não contratado) */}
                  {!stf.hired && (
                    <div className="p-3 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] space-y-1.5">
                      <div className="text-[11px] font-bold text-[#3B2818] uppercase tracking-wider flex items-center justify-between">
                        <span>Requisitos de Conquista & Infraestrutura:</span>
                      </div>
                      {unlockStatus.checks.map((chk, idx) => (
                        <div
                          key={idx}
                          className={`flex items-center justify-between gap-2 text-xs ${
                            chk.met ? 'text-[#15803D] font-semibold' : 'text-[#9A3412]'
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {chk.met ? (
                              <Check className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{chk.label}</span>
                          </div>
                          <span className="font-mono-num text-[11px] font-bold shrink-0">
                            {chk.currentText}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Regras Inteligentes Configuráveis (Quando Contratado) */}
                  {stf.hired && (
                    <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#D4B074] space-y-2">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#4e2a12]">
                        <Sliders className="w-3.5 h-3.5 text-[#B45309]" />
                        <span>Regras Inteligentes de Trabalho</span>
                      </div>

                      {staffId === 'farmer' && (
                        <div className="space-y-1.5">
                          <label className="block text-[11px] font-semibold text-[#5C4738]">
                            Modo de Escolha de Sementes do Tonho:
                          </label>
                          <select
                            value={workerRules.farmerMode}
                            onChange={(e) =>
                              onUpdateWorkerRules({
                                farmerMode: e.target.value as FarmerRuleMode,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#C8B294] text-xs font-bold text-[#2C2219]"
                          >
                            <option value="most_expensive">
                              1. Mais Cara (Planta a semente de maior valor no Silo)
                            </option>
                            <option value="current_season">
                              2. Estação Atual (Planta apenas culturas favorecidas pela estação)
                            </option>
                            <option value="agronomist">
                              3. Modo Agrônomo (Nunca repete a mesma cultura seguida: +12% Solo!)
                            </option>
                          </select>
                          <div className="text-[11px] text-[#6E5644]">
                            {currentLvl === 1
                              ? '💧 Nível 1: Tonho planta e colhe, mas NÃO rega (use o Regador ou Aspersores!). No Nv. 2 ele passa a regar.'
                              : '💧 Nível 2+: Tonho planta, colhe e também rega canteiros secos automaticamente!'}
                          </div>
                        </div>
                      )}

                      {staffId === 'harvester' && (
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#5C4738]">
                              Reserva Mín. Farinha:
                            </label>
                            <select
                              value={workerRules.harvesterMinStock?.flour ?? 2}
                              onChange={(e) =>
                                onUpdateWorkerRules({
                                  harvesterMinStock: {
                                    ...(workerRules.harvesterMinStock || {
                                      flour: 2,
                                      animal_feed: 5,
                                    }),
                                    flour: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full mt-1 px-2 py-1 rounded-lg bg-white border border-[#C8B294] text-xs font-bold text-[#2C2219]"
                            >
                              <option value={0}>0 sacos</option>
                              <option value={2}>2 sacos</option>
                              <option value={4}>4 sacos</option>
                              <option value={6}>6 sacos</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-[#5C4738]">
                              Meta Mín. Ração (Silo):
                            </label>
                            <select
                              value={workerRules.harvesterMinStock?.animal_feed ?? 5}
                              onChange={(e) =>
                                onUpdateWorkerRules({
                                  harvesterMinStock: {
                                    ...(workerRules.harvesterMinStock || {
                                      flour: 2,
                                      animal_feed: 5,
                                    }),
                                    animal_feed: Number(e.target.value),
                                  },
                                })
                              }
                              className="w-full mt-1 px-2 py-1 rounded-lg bg-white border border-[#C8B294] text-xs font-bold text-[#2C2219]"
                            >
                              <option value={3}>3 rações</option>
                              <option value={5}>5 rações</option>
                              <option value={10}>10 rações</option>
                              <option value={15}>15 rações</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {staffId === 'rancher' && (
                        <div className="text-[11px] text-[#5C4738]">
                          Chico abastece automaticamente os cochos usando a Ração do Silo e recolhe Ovos, Leite, Lã, Trufas, Maçãs e Mel!
                        </div>
                      )}

                      {staffId === 'merchant' && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#2C2219]">
                            Proteger itens pedidos nas Encomendas & Contratos VIP:
                          </span>
                          <button
                            onClick={() =>
                              onUpdateWorkerRules({
                                merchantProtectOrders: !workerRules.merchantProtectOrders,
                              })
                            }
                            className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                              workerRules.merchantProtectOrders
                                ? 'bg-[#15803D] text-white'
                                : 'bg-[#DC2626] text-white'
                            }`}
                          >
                            {workerRules.merchantProtectOrders ? 'Protegido ✓' : 'Desativado'}
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Rodapé de Contratação ou Treinamento */}
                <div className="pt-3 border-t border-[#F0E7D8] flex items-center justify-between gap-2">
                  {!stf.hired ? (
                    <>
                      <div className="text-xs font-mono-num font-bold text-[#3B2818]">
                        Custo: ${def.hireCost}
                        {unlockStatus.oreCost?.iron ? ` + ${unlockStatus.oreCost.iron} Ferro` : ''}
                        {unlockStatus.oreCost?.gold ? ` + ${unlockStatus.oreCost.gold} Ouro` : ''}
                      </div>
                      <button
                        onClick={() => onHireStaff(staffId)}
                        disabled={!unlockStatus.canHire || state.coins < def.hireCost}
                        className="px-4 py-2 rounded-lg text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer"
                      >
                        {!unlockStatus.canHire
                          ? 'Requisitos Pendentes'
                          : state.coins < def.hireCost
                          ? 'Moedas Insuficientes'
                          : `Contratar ($${def.hireCost})`}
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="text-xs text-[#5C4738] flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-[#15803D]" />
                        <span>Bônus Nv.{currentLvl}: +{(currentLvl - 1) * 16}% veloc.</span>
                      </div>
                      {isMaxLvl ? (
                        <span className="px-3 py-1.5 rounded-lg bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
                          Nível Máximo (5/5)
                        </span>
                      ) : (
                        <button
                          onClick={() => onTrainStaff(staffId)}
                          disabled={state.coins < trainCost}
                          className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-[#D97706] text-white hover:bg-[#B45309] disabled:opacity-40 cursor-pointer"
                        >
                          <Hammer className="w-3.5 h-3.5" />
                          <span>
                            Treinar Nv.{currentLvl + 1} (${trainCost})
                          </span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
