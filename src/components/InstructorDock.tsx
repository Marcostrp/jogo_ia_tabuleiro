import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  QrCode,
  RotateCcw,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GamePhase, Player, StageConfig } from '../types/game';

interface InstructorDockProps {
  phase: GamePhase;
  currentStage: number;
  stages: StageConfig[];
  players: Player[];
  muted: boolean;
  onToggleMute: () => void;
  onOpenLobby: () => void;
  onOpenBriefing: () => void;
  onJumpToStage: (stageIndex: number) => void;
  onRemovePlayer: (id: string) => void;
  onResetMatch: (keepPlayers: boolean) => void;
}

export const InstructorDock: React.FC<InstructorDockProps> = ({
  phase,
  currentStage,
  stages,
  players,
  muted,
  onToggleMute,
  onOpenLobby,
  onOpenBriefing,
  onJumpToStage,
  onRemovePlayer,
  onResetMatch,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [showPlayers, setShowPlayers] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center">
      {/* Popover lista de jogadores */}
      {showPlayers && !collapsed && (
        <div className="mb-2 w-80 max-h-64 overflow-y-auto rounded-2xl bg-slate-900/95 backdrop-blur-xl border border-white/15 p-3 shadow-2xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
              Equipes ({players.length})
            </span>
            <button
              onClick={() => setShowPlayers(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Fechar
            </button>
          </div>
          {players.length === 0 ? (
            <p className="text-xs text-slate-400 py-2">Nenhuma equipe conectada.</p>
          ) : (
            <div className="space-y-1.5">
              {[...players]
                .sort((a, b) => b.score - a.score)
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-slate-950/80 border border-white/10"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span
                        className="text-xs font-bold truncate"
                        style={{ color: p.color }}
                      >
                        {p.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] text-slate-300 font-semibold">
                        Casa {p.houseIndex} • {p.score} pts
                      </span>
                      <button
                        onClick={() => onRemovePlayer(p.id)}
                        className="text-[11px] text-rose-400 hover:text-rose-300 px-1"
                        title="Remover equipe"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Botão de recolher/expandir quando colapsado */}
      {collapsed ? (
        <button
          onClick={() => setCollapsed(false)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-slate-950/80 hover:bg-slate-900 backdrop-blur-md border border-white/15 text-xs font-semibold text-slate-300 hover:text-white shadow-lg transition"
        >
          <ChevronUp className="w-3.5 h-3.5 text-cyan-400" />
          Controles do Instrutor
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-center gap-1.5 px-3 py-2 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.65)]">
          {/* Etapas 0..5 */}
          <div className="flex items-center gap-1 pr-2 border-r border-white/10">
            {stages.map((s) => {
              const active = s.id === currentStage;
              return (
                <button
                  key={s.id}
                  onClick={() => onJumpToStage(s.id)}
                  title={s.title}
                  className={`w-7 h-7 rounded-lg text-xs font-extrabold transition ${
                    active
                      ? 'bg-cyan-400 text-slate-950 shadow-[0_0_12px_rgba(34,211,238,0.5)]'
                      : 'bg-white/10 hover:bg-white/20 text-slate-300'
                  }`}
                >
                  {s.id}
                </button>
              );
            })}
          </div>

          <button
            onClick={onOpenLobby}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-100 transition"
            title="Mostrar QR Code para alunos entrarem"
          >
            <QrCode className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden sm:inline">QR Code</span>
          </button>

          {phase === 'CHALLENGE' && (
            <button
              onClick={onOpenBriefing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-100 transition"
              title="Reabrir Carta de Sabedoria"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline">Guia</span>
            </button>
          )}

          <button
            onClick={() => setShowPlayers((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-100 transition"
          >
            <Users className="w-3.5 h-3.5 text-emerald-300" />
            <span>{players.length}</span>
          </button>

          <button
            onClick={onToggleMute}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition"
            title={muted ? 'Ativar sons' : 'Silenciar sons'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-300" />}
          </button>

          {confirmReset ? (
            <div className="flex items-center gap-1 pl-1 border-l border-white/10">
              <button
                onClick={() => {
                  onResetMatch(true);
                  setConfirmReset(false);
                }}
                className="px-2 py-1 rounded-lg bg-amber-400 text-slate-950 text-[11px] font-bold"
              >
                Zerar placar
              </button>
              <button
                onClick={() => {
                  onResetMatch(false);
                  setConfirmReset(false);
                }}
                className="px-2 py-1 rounded-lg bg-rose-500 text-white text-[11px] font-bold"
              >
                Zerar tudo
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-1.5 py-1 text-[11px] text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/20 text-xs font-medium text-slate-300 hover:text-rose-200 transition"
              title="Reiniciar partida"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            onClick={() => {
              setShowPlayers(false);
              setCollapsed(true);
            }}
            className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition"
            title="Recolher barra"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
