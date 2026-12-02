import React, { useState } from 'react';
import {
  GameState,
  ORE_DEFS,
  OreId,
  OreStock,
  PICKAXE_UPGRADES,
} from '../types';
import { Clock, Coins, Hammer, Mountain, Pickaxe, Sparkles, X } from 'lucide-react';

interface MineModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: GameState;
  onRunExpedition: (depthTier: 1 | 2 | 3) => Partial<OreStock> | null;
  onUpgradePickaxe: () => void;
}

const DEPTH_ZONES: {
  tier: 1 | 2 | 3;
  name: string;
  floors: string;
  reqPickaxe: number;
  hoursCost: number;
  dropsLabel: string;
  accent: string;
}[] = [
  {
    tier: 1,
    name: 'Galerias Rasas & Pedreira',
    floors: 'Andares 1 – 5',
    reqPickaxe: 1,
    hoursCost: 2,
    dropsLabel: 'Pedra Bruta, Madeira de Escora & Minério de Cobre',
    accent: '#c2410c',
  },
  {
    tier: 2,
    name: 'Veios de Ferro Profundos',
    floors: 'Andares 6 – 12',
    reqPickaxe: 2,
    hoursCost: 2,
    dropsLabel: 'Pedra Bruta, Minério de Cobre & Minério de Ferro',
    accent: '#475569',
  },
  {
    tier: 3,
    name: 'Câmara Dourada do Vale',
    floors: 'Andares 13 – 20',
    reqPickaxe: 3,
    hoursCost: 2,
    dropsLabel: 'Minério de Ferro & Minério de Ouro Raro',
    accent: '#ca8a04',
  },
];

export const MineModal: React.FC<MineModalProps> = ({
  isOpen,
  onClose,
  state,
  onRunExpedition,
  onUpgradePickaxe,
}) => {
  const [lastLoot, setLastLoot] = useState<Partial<OreStock> | null>(null);
  const [lastZoneName, setLastZoneName] = useState<string>('');

  if (!isOpen) return null;

  const ores: OreStock = state.ores || { wood: 0, stone: 0, copper: 0, iron: 0, gold: 0 };
  const mining = state.miningProgress || {
    pickaxeLevel: 1,
    maxDepthUnlocked: 1,
    totalExpeditions: 0,
    totalOresMined: 0,
  };
  const currentPickaxe = PICKAXE_UPGRADES[Math.min(PICKAXE_UPGRADES.length - 1, mining.pickaxeLevel - 1)];
  const nextPickaxe =
    mining.pickaxeLevel < PICKAXE_UPGRADES.length
      ? PICKAXE_UPGRADES[mining.pickaxeLevel]
      : null;

  const canUpgradePickaxe = Boolean(
    nextPickaxe &&
      state.coins >= nextPickaxe.coins &&
      ores.copper >= nextPickaxe.copper &&
      ores.iron >= nextPickaxe.iron &&
      ores.gold >= nextPickaxe.gold
  );

  const canDescend = true;

  const handleDescend = (tier: 1 | 2 | 3, zoneName: string) => {
    const loot = onRunExpedition(tier);
    if (loot) {
      setLastLoot(loot);
      setLastZoneName(zoneName);
    }
  };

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
        <div className="flex items-center justify-between px-6 py-3.5 bg-[#334155] border-b-2 border-[#0f172a] text-[#f8fafc]">
          <div className="flex items-center gap-3">
            <Mountain className="w-6 h-6 text-[#facc15]" />
            <div>
              <h2 className="text-lg md:text-xl font-display font-bold text-[#fef08a]">
                Mina & Pedreira do Vale Verde
              </h2>
              <p className="text-[11px] text-[#cbd5e1]">
                Gaste 2 horas do dia por expedição para extrair minérios exclusivos (não vendidos na loja!)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3 py-1.5 rounded-lg bg-[#1e293b] border border-[#64748b] text-xs font-mono-num font-bold text-[#fde047] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>
                {String(Math.floor(state.hour) % 24).padStart(2, '0')}:
                {String(Math.floor(((state.hour - Math.floor(state.hour)) * 60) / 10) * 10).padStart(
                  2,
                  '0'
                )}{' '}
                · Acordado {Math.floor(state.hoursAwake || 0)}h
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg text-[#e2e8f0] hover:bg-[#475569] cursor-pointer"
              aria-label="Fechar Mina"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 bg-[#faf6ee]">
          {/* Estoque de Minérios & Madeira */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {(['wood', 'stone', 'copper', 'iron', 'gold'] as OreId[]).map((oId) => {
              const def = ORE_DEFS[oId];
              return (
                <div
                  key={oId}
                  className="p-3 rounded-xl bg-white border-2 border-[#e2d6c3] flex items-center gap-2.5 shadow-xs"
                >
                  <div
                    className="w-9 h-9 rounded-lg border-2 border-[#1a0f0c] flex items-center justify-center shrink-0 font-display font-bold text-xs text-white"
                    style={{ backgroundColor: def.color }}
                  >
                    {def.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#4e2a12] truncate">{def.name}</div>
                    <div className="text-base font-mono-num font-bold text-[#1e293b]">
                      {ores[oId] || 0}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Feedback da Última Expedição */}
          {lastLoot && (
            <div className="p-4 rounded-xl bg-[#ecfdf5] border-2 border-[#16a34a] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#14532d]">
                <Sparkles className="w-5 h-5 text-[#16a34a] shrink-0" />
                <div>
                  <div className="font-bold text-sm">
                    Expedição concluída em {lastZoneName}! (-2h do relógio)
                  </div>
                  <div className="flex flex-wrap items-center gap-2 mt-1 font-mono-num font-bold">
                    {(Object.entries(lastLoot) as [OreId, number][])
                      .filter(([, q]) => q > 0)
                      .map(([k, q]) => (
                        <span
                          key={k}
                          className="px-2 py-0.5 rounded bg-white border border-[#16a34a] text-[#14532d]"
                        >
                          +{q} {ORE_DEFS[k].name}
                        </span>
                      ))}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-mono-num text-[#15803d] font-bold">
                Total minerado: {mining.totalOresMined}
              </span>
            </div>
          )}

          {/* Expedições por Profundidade */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {DEPTH_ZONES.map((zone) => {
              const unlocked = mining.pickaxeLevel >= zone.reqPickaxe;
              return (
                <div
                  key={zone.tier}
                  className={`p-4 rounded-xl border-2 flex flex-col justify-between gap-3 ${
                    unlocked
                      ? 'bg-white border-[#cbd5e1] shadow-xs'
                      : 'bg-[#f1f5f9] border-[#cbd5e1] opacity-70'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2 py-0.5 rounded text-[10px] font-mono-num font-bold text-white"
                        style={{ backgroundColor: zone.accent }}
                      >
                        {zone.floors}
                      </span>
                      <span className="text-[11px] font-mono-num font-bold text-[#64748b] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {zone.hoursCost}h
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-base text-[#1e293b] mt-2">
                      {zone.name}
                    </h3>
                    <p className="text-xs text-[#475569] mt-1">{zone.dropsLabel}</p>
                    {!unlocked && (
                      <p className="text-[11px] font-bold text-[#b91c1c] mt-2">
                        Requer Picareta Nível {zone.reqPickaxe} ({PICKAXE_UPGRADES[zone.reqPickaxe - 1].name})
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDescend(zone.tier, zone.name)}
                    disabled={!unlocked || !canDescend}
                    className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-[#334155] hover:bg-[#1e293b] text-[#fef08a] disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Pickaxe className="w-4 h-4" />
                    <span>
                      {!unlocked
                        ? `Evolua Picareta p/ Nv.${zone.reqPickaxe}`
                        : !canDescend
                        ? 'Tarde demais (Durma na Casa!)'
                        : `Minerar (${zone.hoursCost}h do dia)`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Forja / Evolução da Picareta */}
          <div className="p-4 rounded-xl bg-[#fffdf7] border-2 border-[#d4b074] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-12 h-12 rounded-xl bg-[#334155] text-[#facc15] flex items-center justify-center shrink-0">
                <Hammer className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display font-bold text-sm text-[#4e2a12]">
                    {currentPickaxe.name} (Nv.{mining.pickaxeLevel}/4)
                  </span>
                  <span className="text-[11px] font-mono-num text-[#64748b]">
                    {mining.totalExpeditions} expedições realizadas
                  </span>
                </div>
                <p className="text-xs text-[#5c4738] mt-0.5">
                  {nextPickaxe
                    ? `Próximo nível: ${nextPickaxe.name} — ${nextPickaxe.desc}`
                    : 'Sua Picareta de Ouro está no nível máximo (2x minérios em todas as galerias)!'}
                </p>
                {nextPickaxe && (
                  <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-mono-num font-bold">
                    <span className="px-2 py-0.5 rounded bg-[#fef3c7] text-[#92400e] flex items-center gap-1">
                      <Coins className="w-3 h-3" /> ${nextPickaxe.coins}
                    </span>
                    {nextPickaxe.copper > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#ffedd5] text-[#9a3412]">
                        {ores.copper}/{nextPickaxe.copper} Cobre
                      </span>
                    )}
                    {nextPickaxe.iron > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#e2e8f0] text-[#334155]">
                        {ores.iron}/{nextPickaxe.iron} Ferro
                      </span>
                    )}
                    {nextPickaxe.gold > 0 && (
                      <span className="px-2 py-0.5 rounded bg-[#fef9c3] text-[#854d0e]">
                        {ores.gold}/{nextPickaxe.gold} Ouro
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {nextPickaxe ? (
              <button
                type="button"
                onClick={onUpgradePickaxe}
                disabled={!canUpgradePickaxe}
                className="w-full md:w-auto px-5 py-2.5 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                Forjar {nextPickaxe.name}
              </button>
            ) : (
              <span className="px-4 py-2 rounded-xl bg-[#dcfce7] border border-[#16a34a] text-[#14532d] text-xs font-bold">
                ★ Picareta Máxima
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
