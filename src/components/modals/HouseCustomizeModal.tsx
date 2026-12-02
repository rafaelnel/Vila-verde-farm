import React from 'react';
import {
  ActiveModal,
  FENCE_COLORS,
  GameState,
  HAT_COLORS,
  OVERALL_COLORS,
  ROOF_COLORS,
  SHIRT_COLORS,
  SKIN_COLORS,
  WALL_COLORS,
  WorldConfig,
} from '../../types';
import { FarmerPreviewSprite } from '../Sprites';
import { Home, Moon, Palette, User } from 'lucide-react';

export interface HouseCustomizeModalProps {
  state: GameState;
  onUpdateCustomization: (updates: Partial<WorldConfig>) => void;
  onNavigateModal?: (modal: ActiveModal) => void;
}

export const HouseCustomizeModal: React.FC<HouseCustomizeModalProps> = ({
  state,
  onUpdateCustomization,
  onNavigateModal,
}) => {
  const w = state.world;
  const wallColor = w.wallColor || '#de9747';
  const roofColor = w.roofColor || '#bf3b21';
  const fenceColor = w.fenceColor || '#b86f30';
  const shirtColor = w.shirtColor || '#d9483b';
  const overallColor = w.overallColor || '#2d5fa8';
  const hatColor = w.hatColor || '#d49a42';
  const skinColor = w.skinColor || '#f7c6a0';

  return (
    <div className="space-y-6">
      {/* Atalho para Dormir caso o jogador tenha clicado na Casa pelo mapa */}
      {onNavigateModal && (
        <div className="p-4 rounded-xl bg-gradient-to-r from-[#1e1b4b] to-[#312e81] border-2 border-[#818cf8] text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#3730a3] border border-[#a5b4fc] flex items-center justify-center shrink-0">
              <Moon className="w-5 h-5 text-[#fde047]" />
            </div>
            <div>
              <h4 className="font-bold text-sm text-[#fef08a]">
                Quarto da Sede · Deseja descansar até o amanhecer (06:00)?
              </h4>
              <p className="text-xs text-[#e0e7ff]">
                Use o botão Dormir para avançar para o próximo dia e fazer suas lavouras regadas crescerem.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateModal('sleep')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#facc15] hover:bg-[#eab308] text-[#1e1b4b] cursor-pointer shrink-0 shadow-xs"
          >
            Ir para Cama (Dormir)
          </button>
        </div>
      )}

      {/* Prévia ao Vivo 32-Bit da Sede & Fazendeiro */}
      <div className="p-5 rounded-xl bg-[#FAF5EC] border-2 border-[#D4B074] flex flex-col md:flex-row items-center justify-around gap-6">
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5C4738]">
            Prévia da Sede & Cercas
          </span>
          <div className="w-48 h-36 rounded-xl bg-[#76a04b] border-2 border-[#5c3a11] flex items-center justify-center relative overflow-hidden shadow-inner">
            <svg width="170" height="125" viewBox="0 0 170 125" shapeRendering="crispEdges">
              <rect x="10" y="92" width="150" height="5" fill={fenceColor} />
              <rect x="10" y="102" width="150" height="5" fill={fenceColor} />
              <rect x="18" y="84" width="7" height="30" fill={fenceColor} />
              <rect x="52" y="84" width="7" height="30" fill={fenceColor} />
              <rect x="115" y="84" width="7" height="30" fill={fenceColor} />
              <rect x="145" y="84" width="7" height="30" fill={fenceColor} />
              <rect x="110" y="16" width="12" height="26" fill="#7c2d12" />
              <rect x="38" y="46" width="94" height="52" fill={wallColor} />
              <rect x="38" y="46" width="94" height="5" fill="rgba(0,0,0,0.18)" />
              <polygon points="28,48 85,14 142,48" fill={roofColor} />
              <polygon points="34,48 85,18 136,48" fill="rgba(255,255,255,0.12)" />
              <rect x="76" y="66" width="18" height="32" fill="#5c3317" />
              <rect x="48" y="60" width="16" height="16" fill="#bae6fd" />
              <rect x="106" y="60" width="16" height="16" fill="#bae6fd" />
            </svg>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#5C4738]">
            Visual de {w.farmerName}
          </span>
          <div className="w-36 h-36 rounded-xl bg-[#EFE5D4] border-2 border-[#C8B294] flex items-center justify-center shadow-inner">
            <FarmerPreviewSprite
              shirtColor={shirtColor}
              overallColor={overallColor}
              hatColor={hatColor}
              skinColor={skinColor}
              className="w-24 h-24"
            />
          </div>
        </div>
      </div>

      {/* Formulários de Pintura e Guarda-Roupa */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Coluna 1: Casa & Cercas */}
        <div className="p-4 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
          <h4 className="font-bold text-[#2C2219] text-sm border-b border-[#F0E7D8] pb-2 flex items-center gap-1.5">
            <Home className="w-4 h-4 text-[#B45309]" />
            <span>Identidade & Pintura da Fazenda</span>
          </h4>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1">
              Nome da Propriedade
            </label>
            <input
              type="text"
              maxLength={28}
              value={w.farmName}
              onChange={(e) => onUpdateCustomization({ farmName: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#C8B294] text-[#2C2219] font-bold text-sm focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1.5">
              Pintura das Paredes da Sede
            </label>
            <div className="flex flex-wrap gap-2">
              {WALL_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => onUpdateCustomization({ wallColor: c.hex })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                    wallColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-[#3B2818] bg-[#EFE5D4] ring-1 ring-[#3B2818]'
                      : 'border-[#E2D6C3] bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1.5">
              Telhado da Sede
            </label>
            <div className="flex flex-wrap gap-2">
              {ROOF_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => onUpdateCustomization({ roofColor: c.hex })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                    roofColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-[#3B2818] bg-[#EFE5D4] ring-1 ring-[#3B2818]'
                      : 'border-[#E2D6C3] bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1.5">
              Madeira das Cercas
            </label>
            <div className="flex flex-wrap gap-2">
              {FENCE_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => onUpdateCustomization({ fenceColor: c.hex })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                    fenceColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-[#3B2818] bg-[#EFE5D4] ring-1 ring-[#3B2818]'
                      : 'border-[#E2D6C3] bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Coluna 2: Guarda-Roupa do Fazendeiro */}
        <div className="p-4 rounded-xl bg-white border border-[#E2D6C3] space-y-4">
          <h4 className="font-bold text-[#2C2219] text-sm border-b border-[#F0E7D8] pb-2 flex items-center gap-1.5">
            <User className="w-4 h-4 text-[#B45309]" />
            <span>Guarda-Roupa do Fazendeiro</span>
          </h4>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1">
              Nome do Fazendeiro(a)
            </label>
            <input
              type="text"
              maxLength={22}
              value={w.farmerName}
              onChange={(e) => onUpdateCustomization({ farmerName: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg bg-[#FAF6EE] border border-[#C8B294] text-[#2C2219] font-bold text-sm focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1.5 flex items-center gap-1">
              <Palette className="w-3.5 h-3.5" />
              <span>Cor da Camisa</span>
            </label>
            <div className="flex flex-wrap gap-2">
              {SHIRT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => onUpdateCustomization({ shirtColor: c.hex })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                    shirtColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-[#3B2818] bg-[#EFE5D4] ring-1 ring-[#3B2818]'
                      : 'border-[#E2D6C3] bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1.5">
              Cor do Macacão
            </label>
            <div className="flex flex-wrap gap-2">
              {OVERALL_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => onUpdateCustomization({ overallColor: c.hex })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                    overallColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-[#3B2818] bg-[#EFE5D4] ring-1 ring-[#3B2818]'
                      : 'border-[#E2D6C3] bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1.5">
              Chapéu de Palha
            </label>
            <div className="flex flex-wrap gap-2">
              {HAT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => onUpdateCustomization({ hatColor: c.hex })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                    hatColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-[#3B2818] bg-[#EFE5D4] ring-1 ring-[#3B2818]'
                      : 'border-[#E2D6C3] bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#5C4738] mb-1.5">
              Tom de Pele
            </label>
            <div className="flex flex-wrap gap-2">
              {SKIN_COLORS.map((c) => (
                <button
                  key={c.hex}
                  onClick={() => onUpdateCustomization({ skinColor: c.hex })}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                    skinColor.toLowerCase() === c.hex.toLowerCase()
                      ? 'border-[#3B2818] bg-[#EFE5D4] ring-1 ring-[#3B2818]'
                      : 'border-[#E2D6C3] bg-[#FAF6EE]'
                  }`}
                >
                  <span
                    className="w-4 h-4 rounded-full border border-black/30"
                    style={{ backgroundColor: c.hex }}
                  />
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
