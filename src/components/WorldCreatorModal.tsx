import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SaveSlotMeta, WorldBiome, WorldConfig } from '../types';
import {
  BIOME_INFO,
  WORLD_COLS,
  WORLD_ROWS,
  generateWorld,
} from '../game/worldMap';
import { DEFAULT_WORLD_CONFIG, DAYS_PER_MONTH, getCalendarInfo } from '../initialState';
import { FarmerPreviewSprite } from './Sprites';
import {
  Calendar,
  Coins,
  Dices,
  FolderOpen,
  Play,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trees,
  User,
} from 'lucide-react';

export type HomeModalTab = 'load' | 'new';

interface WorldCreatorModalProps {
  isOpen: boolean;
  saveSlots: SaveSlotMeta[];
  activeSlotId?: string;
  isCurrentlyPlaying: boolean;
  onResumeCurrent: () => void;
  onLoadSaveSlot: (slot: SaveSlotMeta) => void;
  onDeleteSaveSlot: (slotId: string) => void;
  onCreateWorld: (config: WorldConfig) => void;
}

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

const ColorPickerRow: React.FC<{
  label: string;
  value: string;
  presets: { name: string; hex: string }[];
  onChange: (hex: string) => void;
}> = ({ label, value, presets, onChange }) => (
  <div>
    <div className="flex items-center justify-between mb-1">
      <span className="text-[11px] font-bold text-[#4e2a12]">{label}</span>
      <span className="text-[10px] font-mono-num text-[#6b3b1a] uppercase">{value}</span>
    </div>
    <div className="flex flex-wrap items-center gap-1.5">
      {presets.map((c) => (
        <button
          key={c.hex}
          type="button"
          onClick={() => onChange(c.hex)}
          title={c.name}
          className={`w-6 h-6 rounded-lg border-2 cursor-pointer transition-transform ${
            value.toLowerCase() === c.hex.toLowerCase()
              ? 'border-[#160e0b] scale-110 ring-2 ring-[#fff3c9]'
              : 'border-[#6b3b1a]/50'
          }`}
          style={{ backgroundColor: c.hex }}
        />
      ))}
      <label
        title="Escolher qualquer cor personalizada"
        className="w-6 h-6 rounded-lg border-2 border-dashed border-[#6b3b1a] flex items-center justify-center cursor-pointer overflow-hidden bg-[#fff9eb] text-[10px] font-bold text-[#4e2a12]"
      >
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="opacity-0 w-0 h-0 absolute"
        />
        +
      </label>
    </div>
  </div>
);

export const WorldCreatorModal: React.FC<WorldCreatorModalProps> = ({
  isOpen,
  saveSlots,
  activeSlotId,
  isCurrentlyPlaying,
  onResumeCurrent,
  onLoadSaveSlot,
  onDeleteSaveSlot,
  onCreateWorld,
}) => {
  const [activeTab, setActiveTab] = useState<HomeModalTab>(() =>
    saveSlots.length > 0 ? 'load' : 'new'
  );

  useEffect(() => {
    if (isOpen) {
      setActiveTab(saveSlots.length > 0 ? 'load' : 'new');
    }
  }, [isOpen, saveSlots.length]);

  const [farmName, setFarmName] = useState(DEFAULT_WORLD_CONFIG.farmName);
  const [farmerName, setFarmerName] = useState(DEFAULT_WORLD_CONFIG.farmerName);
  const [biome, setBiome] = useState<WorldBiome>('classic');
  const [seed, setSeed] = useState<number>(DEFAULT_WORLD_CONFIG.seed);
  const [shirtColor, setShirtColor] = useState(DEFAULT_WORLD_CONFIG.shirtColor);
  const [overallColor, setOverallColor] = useState(DEFAULT_WORLD_CONFIG.overallColor);
  const [hatColor, setHatColor] = useState(DEFAULT_WORLD_CONFIG.hatColor || '#d49a42');
  const [skinColor, setSkinColor] = useState(DEFAULT_WORLD_CONFIG.skinColor || '#f7c6a0');

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // No início do jogo, a casa e as cercas começam com as cores rústicas padrão (a customização da casa e cercas é feita durante o jogo quando o jogador quiser!)
  const draftConfig = useMemo<WorldConfig>(
    () => ({
      farmName: farmName.trim() || 'Fazenda Vale Verde',
      farmerName: farmerName.trim() || 'Fazendeiro',
      biome,
      seed,
      shirtColor,
      overallColor,
      hatColor,
      skinColor,
      wallColor: DEFAULT_WORLD_CONFIG.wallColor,
      roofColor: DEFAULT_WORLD_CONFIG.roofColor,
      fenceColor: DEFAULT_WORLD_CONFIG.fenceColor,
    }),
    [farmName, farmerName, biome, seed, shirtColor, overallColor, hatColor, skinColor]
  );

  // Desenhar pré-visualização ao vivo do mundo procedural no minimapa
  useEffect(() => {
    if (!isOpen || activeTab !== 'new') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const generated = generateWorld(draftConfig);
    const tileW = canvas.width / WORLD_COLS;
    const tileH = canvas.height / WORLD_ROWS;

    ctx.imageSmoothingEnabled = false;
    for (let ty = 0; ty < WORLD_ROWS; ty++) {
      for (let tx = 0; tx < WORLD_COLS; tx++) {
        const t = generated.tiles[ty][tx];
        ctx.fillStyle =
          t === 'grass'
            ? '#65bc2a'
            : t === 'dirt'
            ? '#e5a83b'
            : t === 'path'
            ? '#c98532'
            : t === 'water'
            ? '#2a8ec4'
            : '#8d5324';
        ctx.fillRect(
          Math.floor(tx * tileW),
          Math.floor(ty * tileH),
          Math.ceil(tileW),
          Math.ceil(tileH)
        );
      }
    }

    generated.lotBounds.forEach((lb) => {
      ctx.fillStyle = lb.lotIndex === 0 ? '#8c5326' : '#74b534';
      ctx.fillRect(
        Math.floor(lb.tx * tileW),
        Math.floor(lb.ty * tileH),
        Math.ceil(lb.w * tileW),
        Math.ceil(lb.h * tileH)
      );
    });

    generated.buildings.forEach((b) => {
      ctx.fillStyle =
        b.id === 'farmhouse'
          ? '#c43e22'
          : b.animalType
          ? '#a8652e'
          : b.machineType
          ? '#d97706'
          : '#64748b';
      ctx.fillRect(
        Math.floor(b.tx * tileW),
        Math.floor(b.ty * tileH),
        Math.ceil(b.w * tileW),
        Math.ceil(b.h * tileH)
      );
    });

    generated.props.forEach((pr) => {
      if (pr.type === 'cherry_tree') {
        ctx.fillStyle = '#f472b6';
      } else if (pr.type === 'oak_tree' || pr.type === 'pine_tree') {
        ctx.fillStyle = '#1d6614';
      } else if (pr.type === 'fence_h' || pr.type === 'fence_v') {
        ctx.fillStyle = '#5c2f12';
      } else {
        return;
      }
      ctx.fillRect(
        Math.floor(pr.tx * tileW),
        Math.floor(pr.ty * tileH),
        Math.ceil(tileW),
        Math.ceil(tileH)
      );
    });
  }, [isOpen, activeTab, draftConfig]);

  if (!isOpen) return null;

  const randomizeSeed = () => {
    setSeed(Math.floor(100000 + Math.random() * 899999));
  };

  const randomizeFarmerColors = () => {
    setShirtColor(SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)].hex);
    setOverallColor(OVERALL_COLORS[Math.floor(Math.random() * OVERALL_COLORS.length)].hex);
    setHatColor(HAT_COLORS[Math.floor(Math.random() * HAT_COLORS.length)].hex);
    setSkinColor(SKIN_COLORS[Math.floor(Math.random() * SKIN_COLORS.length)].hex);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14260e]/85 backdrop-blur-xs p-3 md:p-6 overflow-y-auto">
      <div className="wood-panel rounded-2xl w-full max-w-4xl p-5 md:p-7 space-y-5 my-auto">
        {/* Cabeçalho da Página Inicial */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#c9934c] pb-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#8a5026]">
              <Trees className="w-4 h-4 text-[#2e7d32]" />
              <span>PÁGINA INICIAL · PIXEL ART 32-BIT</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-display font-bold text-[#4e2a12] mt-0.5">
              Fazendinha Vale Verde
            </h1>
            <p className="text-xs md:text-sm text-[#6b3b1a] mt-0.5">
              Crie seu personagem e inicie um novo mundo ou carregue um dos seus jogos salvos.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('new')}
              className={`px-4 py-2.5 rounded-xl font-display font-bold text-xs md:text-sm flex items-center gap-2 cursor-pointer transition-all ${
                activeTab === 'new'
                  ? 'bg-[#d97706] text-white border-2 border-[#78350f] shadow-md'
                  : 'wood-slot text-[#4e2a12] hover:bg-[#f2d69f]'
              }`}
            >
              <PlusCircle className="w-4 h-4" />
              <span>Novo Jogo</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('load')}
              className={`px-4 py-2.5 rounded-xl font-display font-bold text-xs md:text-sm flex items-center gap-2 cursor-pointer transition-all ${
                activeTab === 'load'
                  ? 'bg-[#2e7d32] text-white border-2 border-[#14532d] shadow-md'
                  : 'wood-slot text-[#4e2a12] hover:bg-[#f2d69f]'
              }`}
            >
              <FolderOpen className="w-4 h-4" />
              <span>Carregar Jogo ({saveSlots.length})</span>
            </button>

            {isCurrentlyPlaying && (
              <button
                type="button"
                onClick={onResumeCurrent}
                className="px-4 py-2.5 rounded-xl bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] font-display font-bold text-xs md:text-sm flex items-center gap-1.5 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Voltar ao Jogo</span>
              </button>
            )}
          </div>
        </div>

        {/* Aviso de Autosave Padrão a cada Novo Mês */}
        <div className="wood-slot rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#4e2a12]">
          <div className="flex items-center gap-2 font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#2e7d32] shrink-0" />
            <span>
              <strong>Autosave Mensal Ativo por Padrão:</strong> seu progresso é salvo automaticamente a cada novo mês ({DAYS_PER_MONTH} dias) e você também pode salvar manualmente a qualquer momento.
            </span>
          </div>
        </div>

        {/* ABA 1: CARREGAR JOGOS JÁ EXISTENTES */}
        {activeTab === 'load' && (
          <div className="space-y-4">
            {saveSlots.length === 0 ? (
              <div className="wood-slot rounded-2xl p-8 text-center space-y-3">
                <FolderOpen className="w-10 h-10 text-[#8a5026] mx-auto" />
                <div className="font-display font-bold text-lg text-[#4e2a12]">
                  Nenhum jogo salvo encontrado ainda
                </div>
                <p className="text-xs text-[#6b3b1a] max-w-md mx-auto">
                  Crie seu primeiro mundo na aba &ldquo;Novo Jogo&rdquo; para começar sua jornada agrícola!
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('new')}
                  className="px-5 py-2.5 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white font-display font-bold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Criar Novo Jogo Agora</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[58vh] overflow-y-auto pr-1">
                {saveSlots.map((slot) => {
                  const cal = getCalendarInfo(slot.day);
                  const biomeMeta = BIOME_INFO[slot.biome] || BIOME_INFO.classic;
                  const isCurrent = activeSlotId === slot.slotId;
                  const dateFormatted = new Date(slot.savedAt).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  return (
                    <div
                      key={slot.slotId}
                      className={`rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all ${
                        isCurrent ? 'wood-slot-active' : 'wood-slot'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-16 h-16 rounded-xl bg-[#f6dfad] border-2 border-[#6b3b1a] flex items-center justify-center shrink-0">
                          <FarmerPreviewSprite
                            shirtColor={slot.state.world?.shirtColor || DEFAULT_WORLD_CONFIG.shirtColor}
                            overallColor={
                              slot.state.world?.overallColor || DEFAULT_WORLD_CONFIG.overallColor
                            }
                            hatColor={slot.state.world?.hatColor || '#d49a42'}
                            skinColor={slot.state.world?.skinColor || '#f7c6a0'}
                            className="w-14 h-14"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="font-display font-bold text-base text-[#4e2a12] truncate">
                              {slot.farmName}
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                                slot.isAutoSave
                                  ? 'bg-[#dcfce7] text-[#14532d] border border-[#15803d]'
                                  : 'bg-[#fef3c7] text-[#78350f] border border-[#b45309]'
                              }`}
                            >
                              {slot.isAutoSave ? 'Autosave Mensal' : 'Save Manual'}
                            </span>
                          </div>

                          <div className="text-xs font-semibold text-[#6b3b1a] mt-0.5">
                            Fazendeiro(a): <strong>{slot.farmerName}</strong> · {biomeMeta.name}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 mt-2 text-xs font-mono-num font-bold text-[#4e2a12]">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#fff9eb] border border-[#c9934c]">
                              <Calendar className="w-3.5 h-3.5 text-[#2e7d32]" />
                              {cal.monthLabel} · Dia {cal.dayOfMonth}
                            </span>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#fff3c9] border border-[#b45309] text-[#92400e]">
                              <Coins className="w-3.5 h-3.5 text-[#d97706]" />$
                              {slot.coins.toLocaleString('pt-BR')}
                            </span>
                            <span className="px-2 py-0.5 rounded bg-[#dcfce7] text-[#166534]">
                              Nv.{slot.level}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#c9934c]/60">
                        <span className="text-[11px] font-mono-num text-[#6b3b1a]">
                          Salvo em {dateFormatted}
                        </span>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onDeleteSaveSlot(slot.slotId)}
                            className="p-2 rounded-lg bg-[#fee2e2] text-[#991b1b] hover:bg-[#fecaca] border border-[#ef4444] cursor-pointer"
                            title="Excluir este Jogo Salvo"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onLoadSaveSlot(slot)}
                            className="px-4 py-2 rounded-xl bg-[#2e7d32] hover:bg-[#1b5e20] text-white border border-[#14532d] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Carregar Fazenda</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ABA 2: CRIAR NOVO JOGO (Personalização do Fazendeiro, Bioma e Seed) */}
        {activeTab === 'new' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Esquerda: Identidade, Personagem e Bioma */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#4e2a12] mb-1">
                    Nome da Nova Fazenda
                  </label>
                  <input
                    type="text"
                    maxLength={26}
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#fff9eb] border-2 border-[#9a5d2e] text-sm font-semibold text-[#3a2312] focus:outline-none focus:border-[#2e7d32]"
                    placeholder="Fazenda Vale Verde"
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
                    className="w-full px-3 py-2 rounded-lg bg-[#fff9eb] border-2 border-[#9a5d2e] text-sm font-semibold text-[#3a2312] focus:outline-none focus:border-[#2e7d32]"
                    placeholder="Lucas"
                  />
                </div>
              </div>

              {/* Escolha de Bioma do Mundo */}
              <div>
                <label className="block text-xs font-bold text-[#4e2a12] mb-1.5">
                  Escolha o Bioma do Mundo
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['classic', 'riverland', 'blossom'] as WorldBiome[]).map((bId) => {
                    const info = BIOME_INFO[bId];
                    const active = biome === bId;
                    return (
                      <button
                        key={bId}
                        type="button"
                        onClick={() => setBiome(bId)}
                        className={`p-3 rounded-xl text-left transition-all cursor-pointer ${
                          active ? 'wood-slot-active' : 'wood-slot hover:bg-[#f2d69f]'
                        }`}
                      >
                        <div className="font-display font-bold text-sm text-[#4e2a12]">
                          {info.name}
                        </div>
                        <div className="text-[11px] font-semibold text-[#8a5026] mt-0.5">
                          {info.subtitle}
                        </div>
                        <p className="text-[11px] text-[#5c361a] mt-1 leading-snug">
                          {info.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Personalização Completa do Fazendeiro (Camisa, Macacão, Chapéu e Tom de Pele) */}
              <div className="wood-slot rounded-xl p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#4e2a12]">
                    <User className="w-4 h-4 text-[#2e7d32]" />
                    <span>Personalizar Fazendeiro(a) 32-Bit</span>
                  </div>
                  <button
                    type="button"
                    onClick={randomizeFarmerColors}
                    className="px-2.5 py-1 rounded-lg bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>Visual Aleatório</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-20 h-20 rounded-xl bg-[#f6dfad] border-2 border-[#6b3b1a] flex items-center justify-center shrink-0">
                    <FarmerPreviewSprite
                      shirtColor={shirtColor}
                      overallColor={overallColor}
                      hatColor={hatColor}
                      skinColor={skinColor}
                      className="w-16 h-16"
                    />
                  </div>

                  <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ColorPickerRow
                      label="Cor da Camisa"
                      value={shirtColor}
                      presets={SHIRT_COLORS}
                      onChange={setShirtColor}
                    />
                    <ColorPickerRow
                      label="Cor do Macacão"
                      value={overallColor}
                      presets={OVERALL_COLORS}
                      onChange={setOverallColor}
                    />
                    <ColorPickerRow
                      label="Cor do Chapéu"
                      value={hatColor}
                      presets={HAT_COLORS}
                      onChange={setHatColor}
                    />
                    <ColorPickerRow
                      label="Tom de Pele"
                      value={skinColor}
                      presets={SKIN_COLORS}
                      onChange={setSkinColor}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Direita: Prévia do Mapa Gerado + Seed */}
            <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
              <div className="wood-slot rounded-xl p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#4e2a12]">
                    Prévia do Mapa Gerado
                  </span>
                  <span className="text-[11px] font-mono-num font-bold text-[#6b3b1a]">
                    Seed #{seed}
                  </span>
                </div>

                <canvas
                  ref={previewCanvasRef}
                  width={288}
                  height={192}
                  className="w-full h-44 rounded-lg border-2 border-[#6b3b1a] pixel-canvas bg-[#65bc2a]"
                />

                <div className="flex items-center justify-between gap-2 pt-1">
                  <input
                    type="number"
                    value={seed}
                    onChange={(e) => setSeed(Number(e.target.value) || 1)}
                    className="w-32 px-2.5 py-1.5 rounded-lg bg-[#fff9eb] border border-[#9a5d2e] text-xs font-mono-num font-bold text-[#3a2312]"
                  />
                  <button
                    type="button"
                    onClick={randomizeSeed}
                    className="px-3 py-1.5 rounded-lg bg-[#6b3b1a] text-[#fff9eb] hover:bg-[#4e2a12] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>Nova Seed</span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onCreateWorld(draftConfig)}
                className="w-full py-3.5 px-5 rounded-xl bg-[#d97706] hover:bg-[#b45309] text-white border-2 border-[#78350f] font-display font-bold text-base shadow-lg flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Sparkles className="w-5 h-5" />
                <span>Criar Novo Jogo e Iniciar</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
