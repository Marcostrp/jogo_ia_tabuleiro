import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Compass, Edit3, Play, Save, Sparkles, Swords, X } from 'lucide-react';
import { StageConfig } from '../types/game';

interface BriefingModalProps {
  stage: StageConfig;
  onStartChallenge: (minutesOverride: number) => void;
  onUpdateStage: (
    stageId: number,
    patch: Partial<
      Pick<StageConfig, 'aiUsesSummary' | 'missionCoordinates' | 'objectiveDeliveryLabel' | 'suggestedMinutes'>
    >
  ) => Promise<void>;
  onClose?: () => void;
}

export const BriefingModal: React.FC<BriefingModalProps> = ({
  stage,
  onStartChallenge,
  onUpdateStage,
  onClose,
}) => {
  const [editing, setEditing] = useState(false);
  const [aiUses, setAiUses] = useState(stage.aiUsesSummary);
  const [coordinates, setCoordinates] = useState(stage.missionCoordinates);
  const [deliveryLabel, setDeliveryLabel] = useState(stage.objectiveDeliveryLabel);
  const [minutes, setMinutes] = useState(stage.suggestedMinutes);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setAiUses(stage.aiUsesSummary);
    setCoordinates(stage.missionCoordinates);
    setDeliveryLabel(stage.objectiveDeliveryLabel);
    setMinutes(stage.suggestedMinutes);
    setEditing(false);
  }, [stage]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdateStage(stage.id, {
        aiUsesSummary: aiUses,
        missionCoordinates: coordinates,
        objectiveDeliveryLabel: deliveryLabel,
        suggestedMinutes: minutes,
      });
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm animate-[fadeIn_300ms_ease-out]">
      <div className="relative w-full max-w-4xl rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 backdrop-blur-xl border-2 border-cyan-400/65 shadow-[0_0_55px_rgba(34,211,238,0.25),0_28px_85px_rgba(0,0,0,0.88)] overflow-hidden">
        {/* Detalhes de canto estilo Arcade/Videogame */}
        <span className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-400 rounded-tl" />
        <span className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-400 rounded-tr" />
        <span className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-400 rounded-bl" />
        <span className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-400 rounded-br" />

        {/* Cabeçalho Gamer */}
        <div className="flex flex-wrap items-start justify-between gap-4 px-7 py-5 border-b-2 border-cyan-400/25 bg-gradient-to-r from-cyan-500/20 via-violet-500/15 to-transparent">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/60 text-amber-200 text-xs md:text-sm font-extrabold uppercase tracking-[0.16em] mb-2">
              <Swords className="w-4 h-4" />
              {stage.badge}
            </div>
            <h2 className="font-display text-2xl md:text-3xl font-extrabold text-white leading-tight tracking-tight">
              {stage.title}
            </h2>
            <p className="text-base md:text-lg text-cyan-200/90 mt-0.5 font-medium">
              {stage.subtitle}
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/90 border-2 border-amber-400/40">
              <Clock className="w-5 h-5 text-amber-300" />
              <button
                onClick={() => setMinutes((m) => Math.max(1, m - 1))}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-base font-extrabold"
                title="Diminuir 1 minuto"
              >
                -
              </button>
              <span className="text-base md:text-lg font-extrabold text-white px-1 min-w-[64px] text-center">
                {minutes} min
              </span>
              <button
                onClick={() => setMinutes((m) => Math.min(30, m + 1))}
                className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-base font-extrabold"
                title="Adicionar 1 minuto"
              >
                +
              </button>
            </div>

            <button
              onClick={() => (editing ? handleSave() : setEditing(true))}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-sm font-bold text-slate-100 transition"
            >
              {editing ? (
                <>
                  <Save className="w-4 h-4 text-emerald-400" />
                  {saving ? 'Salvando...' : 'Salvar'}
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4 text-cyan-300" />
                  Editar missão
                </>
              )}
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition"
                title="Fechar visualização"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Conteúdo da Missão (sem texto do professor) */}
        <div className="p-6 md:p-7 space-y-5">
          {/* Bloco principal: COORDENADAS DA MISSÃO */}
          <div className="rounded-2xl bg-gradient-to-br from-cyan-500/15 via-slate-900/90 to-indigo-500/15 border-2 border-cyan-400/60 p-5 shadow-[0_0_24px_rgba(34,211,238,0.16)]">
            <div className="flex items-center gap-2 text-sm md:text-base font-extrabold uppercase tracking-[0.15em] text-cyan-300 mb-2">
              <Compass className="w-5 h-5" />
              Coordenadas da Missão
            </div>
            {editing ? (
              <textarea
                value={coordinates}
                onChange={(e) => setCoordinates(e.target.value)}
                rows={3}
                className="w-full rounded-xl bg-slate-950 border-2 border-cyan-400/50 p-3 text-base md:text-lg text-white focus:outline-none"
              />
            ) : (
              <p className="text-lg md:text-2xl font-bold text-white leading-snug">
                {coordinates}
              </p>
            )}

            <div className="mt-3 pt-3 border-t border-cyan-400/20 flex flex-wrap items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs md:text-sm font-extrabold uppercase tracking-wider text-emerald-300">
                Entrega objetiva:
              </span>
              {editing ? (
                <input
                  type="text"
                  value={deliveryLabel}
                  onChange={(e) => setDeliveryLabel(e.target.value)}
                  className="flex-1 min-w-[220px] rounded-lg bg-slate-950 border border-emerald-400/40 px-2.5 py-1 text-sm text-white focus:outline-none"
                />
              ) : (
                <span className="text-sm md:text-base font-semibold text-emerald-100">
                  {deliveryLabel}
                </span>
              )}
            </div>
          </div>

          {/* Como usar a IA nesta fase */}
          <div className="rounded-2xl bg-slate-950/75 border border-white/15 p-4 md:p-5">
            <div className="flex items-center gap-2 text-xs md:text-sm font-extrabold uppercase tracking-[0.14em] text-violet-300 mb-1.5">
              <Sparkles className="w-4 h-4" />
              Poder da IA nesta fase
            </div>
            {editing ? (
              <textarea
                value={aiUses}
                onChange={(e) => setAiUses(e.target.value)}
                rows={2}
                className="w-full rounded-xl bg-slate-900 border border-violet-400/50 p-2.5 text-base text-white focus:outline-none"
              />
            ) : (
              <p className="text-base md:text-lg text-slate-200 leading-relaxed">{aiUses}</p>
            )}
          </div>
        </div>

        {/* Rodapé com botão Arcade */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-7 py-5 border-t-2 border-white/10 bg-slate-950/80">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-sm font-bold text-amber-200">
            <span>🎮</span>
            <span>Celulares bloqueados até o Start da rodada</span>
          </div>
          <button
            onClick={() => onStartChallenge(minutes)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-110 border-b-4 border-emerald-700 text-slate-950 font-display font-extrabold text-lg md:text-xl shadow-[0_12px_32px_rgba(52,211,153,0.4)] active:translate-y-0.5 transition"
          >
            <Play className="w-6 h-6 fill-slate-950" />
            DAR START NO DESAFIO
          </button>
        </div>
      </div>
    </div>
  );
};
