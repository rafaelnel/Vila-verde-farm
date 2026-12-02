import React from 'react';
import {
  CLIENT_PERK_DEFS,
  GameState,
  PRODUCTS,
  calculateWeeklyMaintenanceTax,
  getClientHearts,
} from '../../types';
import { ProductIcon } from '../Sprites';
import { Award, Calendar, Check, Crown, Heart, TrendingUp } from 'lucide-react';

export interface OrdersModalProps {
  state: GameState;
  onCompleteOrder: (orderId: string) => void;
}

export const OrdersModal: React.FC<OrdersModalProps> = ({ state, onCompleteOrder }) => {
  const wf = state.weeklyFinance || {
    weekEarned: 0,
    weekOrdersDelivered: 0,
    weeklyGoalCoins: 950,
    lastWeekReport: null,
  };
  const weeklyTax = calculateWeeklyMaintenanceTax(state);
  const goalPct = Math.min(
    100,
    Math.round((wf.weekEarned / Math.max(1, wf.weeklyGoalCoins)) * 100)
  );
  const nextSundayDay = Math.ceil(state.day / 7) * 7;

  return (
    <div className="space-y-5">
      {/* 1. Balanço Financeiro Semanal & Meta de Domingo */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[#FAF5EC] border-2 border-[#D4B074] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#2C2219] flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#2E7D32]" />
              <span>Meta Financeira da Semana</span>
            </h3>
            <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] font-mono-num font-bold text-xs">
              Fechamento: Dia {nextSundayDay} (Dom)
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-mono-num mb-1">
              <span className="text-[#5C4738]">
                Faturado: <strong className="text-[#15803D]">${wf.weekEarned}</strong> / Meta:{' '}
                <strong>${wf.weeklyGoalCoins}</strong>
              </span>
              <span className="font-bold text-[#2C2219]">{goalPct}%</span>
            </div>
            <div className="w-full h-3 bg-[#E2D6C3] rounded-full overflow-hidden border border-[#B89C72]">
              <div
                className="h-full bg-gradient-to-r from-[#D97706] to-[#16A34A] transition-all"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#5C4738] pt-1 border-t border-[#E6DAC6]">
            <span>
              Entregas na semana: <strong>{wf.weekOrdersDelivered}</strong>
            </span>
            <span>
              Imposto Rural de Domingo: <strong className="text-[#9A3412]">-${weeklyTax}</strong>
            </span>
          </div>
        </div>

        {/* Relatório da Semana Anterior / Dica VIP */}
        <div className="p-4 rounded-xl bg-white border border-[#E2D6C3] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-[#2C2219] flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#B45309]" />
              <span>Resumo & Prestígio Semanal</span>
            </h3>
            <span className="px-2 py-0.5 rounded bg-[#ECFDF5] text-[#15803D] font-mono-num font-bold text-xs">
              Contratos VIP Concluídos: {state.stats.vipOrdersCompleted || 0}
            </span>
          </div>

          {wf.lastWeekReport ? (
            <div className="p-2.5 rounded-lg bg-[#FAF6EE] border border-[#E6DAC6] text-xs space-y-1">
              <div className="font-bold text-[#3B2818]">
                Relatório da Semana #{wf.lastWeekReport.weekNumber}:
              </div>
              <div className="flex flex-wrap items-center gap-3 font-mono-num text-[11px]">
                <span className="text-[#15803D]">
                  Receita: +${wf.lastWeekReport.earned}
                </span>
                <span className="text-[#9A3412]">
                  Taxa Rural: -${wf.lastWeekReport.taxPaid}
                </span>
                {wf.lastWeekReport.goalMet && (
                  <span className="text-[#B45309] font-bold">
                    ★ Bônus de Meta: +${wf.lastWeekReport.goalBonus}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#6E5644]">
              Bata a meta semanal até a noite de Domingo para receber um bônus de <strong>+18% em moedas</strong> e +2 Adubos Super Safra!
            </p>
          )}

          <div className="text-[11px] text-[#5C4738]">
            💡 Dica: Presentear peixes frescos no <strong>Píer de Pesca</strong> também aumenta seus Corações de Reputação!
          </div>
        </div>
      </div>

      {/* 2. Reputação com os 5 Clientes do Vale */}
      <div className="p-4 rounded-xl bg-white border border-[#E2D6C3] space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="font-display font-bold text-sm text-[#2C2219] flex items-center gap-1.5">
            <Heart className="w-4 h-4 text-[#E11D48]" />
            <span>Reputação com Clientes da Vila (1 a 5 Corações)</span>
          </h4>
          <span className="text-[11px] text-[#6E5644]">
            Mais corações multiplicam o valor dos contratos!
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
          {Object.values(CLIENT_PERK_DEFS).map((cDef) => {
            const rawPts = state.clientReputation?.[cDef.clientName] ?? 1;
            const hearts = getClientHearts(rawPts);
            return (
              <div
                key={cDef.clientName}
                className="p-2.5 rounded-xl bg-[#FAF6EE] border border-[#E6DAC6] flex flex-col justify-between"
              >
                <div>
                  <div className="font-bold text-xs text-[#2C2219] truncate">
                    {cDef.clientName}
                  </div>
                  <div className="text-[10px] text-[#6E5644] truncate">{cDef.clientTitle}</div>
                  <div className="flex items-center gap-0.5 mt-1.5 text-xs">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <span
                        key={idx}
                        className={idx < hearts ? 'text-[#E11D48]' : 'text-[#D6C7B2]'}
                      >
                        ❤
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-1.5 text-[10px] font-semibold text-[#15803D]">
                  {cDef.perkText}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Lista de Encomendas & Contrato VIP da Semana */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.orders.map((order) => {
          const canFulfill = order.requirements.every(
            (req) => (state.inventory[req.itemId] || 0) >= req.count
          );
          const clientHearts = getClientHearts(
            state.clientReputation?.[order.clientName] ?? 1
          );

          return (
            <div
              key={order.id}
              className={`p-4 rounded-xl border flex flex-col justify-between gap-4 transition-all ${
                order.completed
                  ? 'bg-[#F5EFE4]/70 border-[#E2D6C3] opacity-65'
                  : order.isVip
                  ? 'bg-[#FEFDF8] border-2 border-[#D97706] shadow-xs'
                  : 'bg-white border-[#E2D6C3]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#F0E7D8]">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {order.isVip && <Crown className="w-4 h-4 text-[#D97706]" />}
                      <h4 className="font-bold text-base text-[#2C2219]">
                        {order.clientName}
                      </h4>
                      <span className="text-xs text-[#E11D48] font-bold">
                        {'❤'.repeat(clientHearts)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5644]">{order.clientTitle}</p>
                  </div>

                  {order.completed ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
                      <Check className="w-3.5 h-3.5" />
                      <span>Entregue</span>
                    </span>
                  ) : order.isVip ? (
                    <span className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] border border-[#D97706] text-[#92400E] text-[10px] font-bold uppercase">
                      ★ Contrato VIP
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-[#EFE5D4] text-[#5C4738] text-[11px] font-mono-num">
                      Até Dia {order.deadlineDay || nextSundayDay}
                    </span>
                  )}
                </div>

                {/* Itens Solicitados */}
                <div className="mt-3 space-y-2">
                  {order.requirements.map((req, idx) => {
                    const prod = PRODUCTS[req.itemId];
                    const current = state.inventory[req.itemId] || 0;
                    const enough = current >= req.count;
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#E6DAC6]"
                      >
                        <div className="flex items-center gap-2">
                          <ProductIcon productId={req.itemId} className="w-6 h-6" />
                          <span className="text-xs font-bold text-[#2C2219]">
                            {prod.name}
                          </span>
                        </div>
                        <span
                          className={`text-xs font-mono-num font-bold ${
                            enough ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {current} / {req.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-[#F0E7D8] flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono-num font-bold">
                  <span className="text-[#15803D]">+${order.coinReward}</span>
                  <span className="text-[#0284C7]">+{order.xpReward} XP</span>
                  {order.fertilizerBonus > 0 && (
                    <span className="text-[#B45309]">+{order.fertilizerBonus} Adubo</span>
                  )}
                </div>

                {!order.completed && (
                  <button
                    onClick={() => onCompleteOrder(order.id)}
                    disabled={!canFulfill}
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-lg text-xs font-bold bg-[#2E7D32] text-white hover:bg-[#1B5E20] disabled:opacity-40 cursor-pointer shrink-0"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Entregar Pedido</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
