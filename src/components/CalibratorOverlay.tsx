import React, { useState } from 'react';
import { Check, Crosshair, RotateCcw } from 'lucide-react';
import { DEFAULT_HOUSES } from '../data/stages';
import { HousePosition } from '../types/game';

interface CalibratorOverlayProps {
  houses: HousePosition[];
  onSaveHouses: (next: HousePosition[]) => Promise<void>;
  onClose: () => void;
}

export const CalibratorOverlay: React.FC<CalibratorOverlayProps> = ({
  houses,
  onSaveHouses,
  onClose,
}) => {
  const [draftHouses, setDraftHouses] = useState<HousePosition[]>(houses);
  const [selectedHouse, setSelectedHouse] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  const handleBoardClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Number((((e.clientX - rect.left) / rect.width) * 100).toFixed(1));
    const y = Number((((e.clientY - rect.top) / rect.height) * 100).toFixed(1));

    const updated = draftHouses.map((h) =>
      h.id === selectedHouse ? { ...h, x, y } : h
    );
    setDraftHouses(updated);
    onSaveHouses(updated).catch(() => {});

    // Avança automaticamente para facilitar calibração em sequência
    if (selectedHouse < 5) {
      setSelectedHouse(selectedHouse + 1);
    }
  };

  const handleResetDefault = async () => {
    setDraftHouses(DEFAULT_HOUSES);
    await onSaveHouses(DEFAULT_HOUSES);
  };

  const handleDone = async () => {
    setSaving(true);
    try {
      await onSaveHouses(draftHouses);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="absolute inset-0 z-50">
      {/* Área clicável exata sobre o tabuleiro 16:9 */}
      <div
        onClick={handleBoardClick}
        className="absolute inset-0 cursor-crosshair bg-slate-950/20"
      >
        {/* Linha conectora tracejada */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            fill="none"
            stroke="#22d3ee"
            strokeWidth="0.35"
            strokeDasharray="1.2 1"
            points={draftHouses.map((h) => `${h.x},${h.y}`).join(' ')}
          />
        </svg>

        {/* Marcadores das Casas 0..5 */}
        {draftHouses.map((house) => {
          const isSelected = house.id === selectedHouse;
          return (
            <button
              key={house.id}
              type="button"
              onClick={(ev) => {
                ev.stopPropagation();
                setSelectedHouse(house.id);
              }}
              style={{ left: `${house.x}%`, top: `${house.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group transition-transform ${
                isSelected ? 'scale-125 z-20' : 'z-10 hover:scale-110'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-display font-extrabold text-sm border-2 shadow-lg ${
                  isSelected
                    ? 'bg-cyan-400 text-slate-950 border-white ring-4 ring-cyan-400/40'
                    : 'bg-slate-900/90 text-cyan-300 border-cyan-400/80'
                }`}
              >
                {house.id}
              </div>
              <span className="mt-1 px-1.5 py-0.5 rounded bg-slate-950/90 text-[10px] font-mono text-slate-200 border border-white/15 whitespace-nowrap">
                ({house.x}%, {house.y}%)
              </span>
            </button>
          );
        })}
      </div>

      {/* Barra flutuante de calibração */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-950/90 backdrop-blur-xl border border-cyan-400/40 shadow-2xl max-w-[95%]"
      >
        <div className="flex items-center gap-1.5 text-xs font-bold text-cyan-300 pr-2 border-r border-white/15">
          <Crosshair className="w-4 h-4" />
          <span>Clique no mapa para posicionar:</span>
        </div>

        <div className="flex items-center gap-1">
          {draftHouses.map((h) => (
            <button
              key={h.id}
              type="button"
              onClick={() => setSelectedHouse(h.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                selectedHouse === h.id
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              Casa {h.id}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 pl-2 border-l border-white/15">
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-slate-200 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Padrão
          </button>
          <button
            type="button"
            onClick={handleDone}
            disabled={saving}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold transition"
          >
            <Check className="w-3.5 h-3.5" />
            {saving ? 'Salvando...' : 'Concluir'}
          </button>
        </div>
      </div>
    </div>
  );
};
