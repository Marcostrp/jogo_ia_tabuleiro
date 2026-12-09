import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, Award, ExternalLink, MessageSquareText, RotateCcw, Trophy } from 'lucide-react';
import { Player, RoundCompletion, StageConfig } from '../types/game';

interface RoundSummaryModalProps {
  stage: StageConfig;
  isFinalStage: boolean;
  players: Player[];
  roundCompletions: RoundCompletion[];
  onNextStage: () => void;
  onResetMatch: (keepPlayers: boolean) => void;
}

export const RoundSummaryModal: React.FC<RoundSummaryModalProps> = ({
  stage,
  isFinalStage,
  players,
  roundCompletions,
  onNextStage,
  onResetMatch,
}) => {
  const sortedOverall = [...players].sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt);
  const sortedRound = [...roundCompletions].sort((a, b) => a.rank - b.rank);
  const deliveries = sortedRound.filter(
    (c) => c.promptText.trim().length > 0 || (c.mediaUrl && c.mediaUrl.trim().length > 0)
  );

  useEffect(() => {
    if (!isFinalStage) return;

    const fire = (particleRatio: number, opts: confetti.Options) => {
      confetti({
        origin: { y: 0.65 },
        ...opts,
        particleCount: Math.floor(140 * particleRatio),
      });
    };

    fire(0.25, { spread: 26, startVelocity: 55 });
    fire(0.2, { spread: 60 });
    fire(0.35, { spread: 100, decay: 0.91, scalar: 0.9 });
    const t = setTimeout(() => {
      fire(0.25, { spread: 80, origin: { x: 0.25, y: 0.6 } });
      fire(0.25, { spread: 80, origin: { x: 0.75, y: 0.6 } });
    }, 500);

    return () => clearTimeout(t);
  }, [isFinalStage]);

  const top3 = sortedOverall.slice(0, 3);

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl bg-gradient-to-b from-slate-900/95 to-slate-950/95 backdrop-blur-xl border-2 border-amber-400/55 shadow-[0_0_55px_rgba(251,191,36,0.2),0_30px_90px_rgba(0,0,0,0.9)] overflow-hidden">
        {/* Cantos Arcade */}
        <span className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-2 border-l-2 border-amber-300 rounded-tl" />
        <span className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-2 border-r-2 border-amber-300 rounded-tr" />
        <span className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-2 border-l-2 border-amber-300 rounded-bl" />
        <span className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-2 border-r-2 border-amber-300 rounded-br" />

        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-7 py-5 border-b-2 border-white/10 bg-gradient-to-r from-amber-500/20 via-cyan-500/10 to-transparent">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-400/20 border-2 border-amber-300/60 flex items-center justify-center text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.25)]">
              {isFinalStage ? <Trophy className="w-7 h-7" /> : <Award className="w-7 h-7" />}
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-[0.18em] text-amber-300">
                {isFinalStage ? 'STAGE CLEAR • VICTORY!' : 'ROUND COMPLETE'}
              </span>
              <h2 className="font-display text-2xl md:text-3xl font-extrabold text-white">
                {isFinalStage
                  ? 'Pódio Final — Trilha da IA Concluída!'
                  : `Placar da Rodada • ${stage.badge}`}
              </h2>
              <p className="text-sm md:text-base text-slate-300">{stage.title}</p>
            </div>
          </div>

          <div className="text-right hidden sm:block px-4 py-2 rounded-2xl bg-slate-950/75 border border-white/15">
            <span className="text-xs uppercase font-bold tracking-wider text-slate-400">
              Concluíram
            </span>
            <div className="text-2xl font-display font-extrabold text-cyan-300">
              {sortedRound.length} / {players.length}
            </div>
          </div>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Pódio Visual no Final */}
          {isFinalStage && top3.length > 0 && (
            <div className="grid grid-cols-3 gap-4 items-end max-w-2xl mx-auto pt-4 pb-2">
              {/* 2º Lugar */}
              <div className="flex flex-col items-center">
                {top3[1] ? (
                  <>
                    <div
                      className="text-base md:text-lg font-extrabold truncate max-w-full mb-1.5"
                      style={{ color: top3[1].color }}
                    >
                      {top3[1].name}
                    </div>
                    <div className="w-full h-28 rounded-t-2xl bg-gradient-to-b from-slate-300/30 to-slate-400/10 border-2 border-slate-300/45 flex flex-col items-center justify-center">
                      <span className="text-3xl">🥈</span>
                      <span className="text-base md:text-lg font-extrabold text-white">
                        {top3[1].score} pts
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-16 rounded-t-2xl bg-white/5" />
                )}
              </div>

              {/* 1º Lugar */}
              <div className="flex flex-col items-center">
                {top3[0] && (
                  <>
                    <div
                      className="text-lg md:text-xl font-extrabold truncate max-w-full mb-1.5"
                      style={{ color: top3[0].color }}
                    >
                      {top3[0].name}
                    </div>
                    <div className="w-full h-36 rounded-t-2xl bg-gradient-to-b from-amber-400/40 to-amber-500/15 border-2 border-amber-300/70 shadow-[0_0_35px_rgba(251,191,36,0.3)] flex flex-col items-center justify-center">
                      <span className="text-4xl">🏆</span>
                      <span className="text-lg md:text-xl font-extrabold text-amber-200">
                        {top3[0].score} pts
                      </span>
                    </div>
                  </>
                )}
              </div>

              {/* 3º Lugar */}
              <div className="flex flex-col items-center">
                {top3[2] ? (
                  <>
                    <div
                      className="text-base md:text-lg font-extrabold truncate max-w-full mb-1.5"
                      style={{ color: top3[2].color }}
                    >
                      {top3[2].name}
                    </div>
                    <div className="w-full h-24 rounded-t-2xl bg-gradient-to-b from-orange-400/30 to-orange-500/10 border-2 border-orange-400/45 flex flex-col items-center justify-center">
                      <span className="text-3xl">🥉</span>
                      <span className="text-base md:text-lg font-extrabold text-white">
                        {top3[2].score} pts
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="w-full h-12 rounded-t-2xl bg-white/5" />
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Ordem de chegada na rodada */}
            <div className="rounded-2xl bg-slate-950/75 border-2 border-white/10 p-5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-cyan-300 mb-3">
                Ordem de Chegada na Rodada
              </h3>
              {sortedRound.length === 0 ? (
                <p className="text-base text-slate-400 py-4 text-center">
                  Nenhuma equipe registrou conclusão nesta rodada.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {sortedRound.map((item) => {
                    const medal =
                      item.rank === 1
                        ? '🥇'
                        : item.rank === 2
                          ? '🥈'
                          : item.rank === 3
                            ? '🥉'
                            : `${item.rank}º`;
                    return (
                      <div
                        key={item.playerId}
                        className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-base font-extrabold w-7 text-center">{medal}</span>
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: item.playerColor }}
                          />
                          <span
                            className="text-base font-extrabold truncate"
                            style={{ color: item.playerColor }}
                          >
                            {item.playerName}
                          </span>
                        </div>
                        <span className="text-sm font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0">
                          +{item.points} pts
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Placar Geral */}
            <div className="rounded-2xl bg-slate-950/75 border-2 border-white/10 p-5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-amber-300 mb-3">
                Classificação Geral
              </h3>
              {sortedOverall.length === 0 ? (
                <p className="text-base text-slate-400 py-4 text-center">
                  Nenhuma equipe conectada.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {sortedOverall.map((player, index) => (
                    <div
                      key={player.id}
                      className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/15"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-sm font-extrabold text-slate-400 w-6 text-center">
                          #{index + 1}
                        </span>
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: player.color }}
                        />
                        <span
                          className="text-base font-extrabold truncate"
                          style={{ color: player.color }}
                        >
                          {player.name}
                        </span>
                      </div>
                      <span className="text-base font-extrabold text-white shrink-0">
                        {player.score} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Entregas objetivas enviadas pelas equipes */}
          {deliveries.length > 0 && (
            <div className="rounded-2xl bg-slate-950/75 border-2 border-white/10 p-5">
              <div className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-indigo-300 mb-3">
                <MessageSquareText className="w-5 h-5" />
                {isFinalStage
                  ? 'Ferramentas & Aplicações da Semana'
                  : 'Entregas da Rodada'}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {deliveries.map((item) => (
                  <div
                    key={item.playerId}
                    className="rounded-xl bg-slate-900 border-2 p-4 space-y-2"
                    style={{ borderColor: `${item.playerColor}55` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-base font-extrabold truncate"
                        style={{ color: item.playerColor }}
                      >
                        {item.playerName}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.mediaKind && (
                          <span className="px-2 py-0.5 rounded-full bg-violet-500/25 border border-violet-400/40 text-xs font-bold text-violet-200">
                            {item.mediaKind}
                          </span>
                        )}
                        <span className="text-xs font-bold text-slate-400">
                          {item.rank}º lugar
                        </span>
                      </div>
                    </div>

                    {item.selectedTools && item.selectedTools.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {item.selectedTools.map((tool) => (
                          <span
                            key={tool}
                            className="px-2 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-xs font-semibold text-cyan-200"
                          >
                            {tool}
                          </span>
                        ))}
                      </div>
                    )}

                    {item.promptText && (
                      <p className="text-sm md:text-base text-slate-100 whitespace-pre-wrap leading-relaxed">
                        {item.promptText}
                      </p>
                    )}

                    {item.mediaUrl && (
                      <a
                        href={item.mediaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-xs md:text-sm font-bold text-cyan-200 transition break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        Abrir link enviado
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Rodapé de Ações */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-7 py-5 border-t-2 border-white/10 bg-slate-950/80">
          {isFinalStage ? (
            <>
              <button
                onClick={() => onResetMatch(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/10 hover:bg-white/20 border-b-4 border-slate-950 text-base font-bold text-white transition"
              >
                <RotateCcw className="w-5 h-5" />
                Jogar Novamente (Manter Equipes)
              </button>
              <button
                onClick={() => onResetMatch(false)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 border-b-4 border-orange-700 text-slate-950 font-display font-extrabold text-base shadow-lg transition"
              >
                <RotateCcw className="w-5 h-5" />
                NOVA TURMA (ZERAR TUDO)
              </button>
            </>
          ) : (
            <>
              <span className="text-sm text-slate-300">
                Os pinos deslizarão suavemente para a próxima fase com zoom na casa.
              </span>
              <button
                onClick={onNextStage}
                className="inline-flex items-center gap-2.5 px-7 py-4 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-500 hover:brightness-110 border-b-4 border-indigo-700 text-slate-950 font-display font-extrabold text-lg shadow-[0_12px_32px_rgba(34,211,238,0.35)] active:translate-y-0.5 transition"
              >
                PRÓXIMA FASE
                <ArrowRight className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
