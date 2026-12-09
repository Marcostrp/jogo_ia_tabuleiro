import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Compass,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  LogOut,
  Rocket,
  Sparkles,
  Trophy,
  Video,
  Wifi,
} from 'lucide-react';
import { createInitialGameState } from '../data/stages';
import {
  getSyncMode,
  joinPlayer,
  submitRoundCompletion,
  subscribeGameState,
} from '../services/gameSync';
import { GameState, SubmissionPayload } from '../types/game';

const PLAYER_SESSION_KEY = 'trilha_ia_player_id_v1';

export const PlayerPage: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [playerId, setPlayerId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(PLAYER_SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [nameInput, setNameInput] = useState('');
  const [joining, setJoining] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Estados dos formulários objetivos por fase
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [mainToolNote, setMainToolNote] = useState('');
  const [fiveSteps, setFiveSteps] = useState<string[]>(['', '', '', '', '']);
  const [centuryFacts, setCenturyFacts] = useState<string[]>(['', '', '', '', '']);
  const [rewrittenText, setRewrittenText] = useState('');
  const [comparisonNote, setComparisonNote] = useState('');
  const [mediaKind, setMediaKind] = useState<'Imagem' | 'Vídeo'>('Imagem');
  const [mediaUrl, setMediaUrl] = useState('');
  const [toolUsed, setToolUsed] = useState('');
  const [finalToolLink, setFinalToolLink] = useState('');
  const [finalToolStructure, setFinalToolStructure] = useState('');
  const [weeklyUseNote, setWeeklyUseNote] = useState('');

  const syncMode = getSyncMode();

  useEffect(() => {
    const unsubscribe = subscribeGameState(
      (next) => setGameState(next),
      (err) => setError(err.message)
    );
    return unsubscribe;
  }, []);

  // Reseta campos ao trocar de etapa
  useEffect(() => {
    setError(null);
    setSelectedTools([]);
    setMainToolNote('');
    setFiveSteps(['', '', '', '', '']);
    setCenturyFacts(['', '', '', '', '']);
    setRewrittenText('');
    setComparisonNote('');
    setMediaKind('Imagem');
    setMediaUrl('');
    setToolUsed('');
    setFinalToolLink('');
    setFinalToolStructure('');
    setWeeklyUseNote('');
  }, [gameState.currentStage]);

  const currentPlayer = playerId ? gameState.players[playerId] ?? null : null;
  const currentStage = gameState.stages[gameState.currentStage] ?? gameState.stages[0];

  const myCompletion = useMemo(() => {
    if (!currentPlayer) return null;
    const roundMap = gameState.rounds[String(gameState.currentStage)] ?? {};
    return roundMap[currentPlayer.id] ?? null;
  }, [currentPlayer, gameState.rounds, gameState.currentStage]);

  const overallRank = useMemo(() => {
    if (!currentPlayer) return null;
    const sorted = Object.values(gameState.players).sort(
      (a, b) => b.score - a.score || a.joinedAt - b.joinedAt
    );
    const idx = sorted.findIndex((p) => p.id === currentPlayer.id);
    return idx >= 0 ? { position: idx + 1, total: sorted.length } : null;
  }, [currentPlayer, gameState.players]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setError('Digite seu nome ou o nome da sua equipe!');
      return;
    }

    setJoining(true);
    setError(null);
    try {
      const player = await joinPlayer(trimmed, playerId ?? undefined);
      setPlayerId(player.id);
      try {
        localStorage.setItem(PLAYER_SESSION_KEY, player.id);
      } catch {
        // ignore storage restrictions
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao entrar na partida.');
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = () => {
    try {
      localStorage.removeItem(PLAYER_SESSION_KEY);
    } catch {
      // ignore
    }
    setPlayerId(null);
    setNameInput('');
  };

  const toggleTool = (tool: string) => {
    setSelectedTools((prev) =>
      prev.includes(tool) ? prev.filter((t) => t !== tool) : [...prev, tool]
    );
  };

  const handleStepChange = (index: number, value: string) => {
    // Se colar lista com múltiplas linhas no campo 1, distribui nos 5 passos
    if (index === 0 && value.includes('\n')) {
      const lines = value
        .split('\n')
        .map((l) => l.replace(/^\s*\d+[.)\-\s]+/, '').trim())
        .filter(Boolean);
      if (lines.length >= 2) {
        const next = ['', '', '', '', ''];
        for (let i = 0; i < 5; i += 1) {
          next[i] = lines[i] ?? '';
        }
        setFiveSteps(next);
        return;
      }
    }

    setFiveSteps((prev) => prev.map((v, i) => (i === index ? value : v)));
  };

  const buildValidatedPayload = (): SubmissionPayload | null => {
    switch (currentStage.missionType) {
      case 'check_and_note': {
        if (selectedTools.length === 0) {
          setError('Marque pelo menos uma opção de ferramenta acima.');
          return null;
        }
        if (!mainToolNote.trim()) {
          setError('Responda qual ferramenta você mais abre e para quê.');
          return null;
        }
        return {
          selectedTools,
          summaryText: `Principal: ${mainToolNote.trim()}`,
        };
      }

      case 'structured_text_steps': {
        const cleaned = fiveSteps.map((s) => s.trim());
        if (cleaned.some((s) => !s)) {
          setError('Preencha todos os 5 passos práticos antes de concluir.');
          return null;
        }
        return {
          listItems: cleaned,
          summaryText: cleaned.map((s, idx) => `${idx + 1}. ${s}`).join('\n'),
        };
      }

      case 'curated_list': {
        const labels = currentStage.centuryLabels ?? [
          'Século XVI',
          'Século XVII',
          'Século XVIII',
          'Século XIX',
          'Século XX/XXI',
        ];
        const cleaned = centuryFacts.map((s) => s.trim());
        if (cleaned.some((s) => !s)) {
          setError('Preencha as 5 curiosidades históricas (uma por século desde 1500).');
          return null;
        }
        return {
          listItems: cleaned,
          summaryText: cleaned.map((item, idx) => `• ${labels[idx]}: ${item}`).join('\n'),
        };
      }

      case 'professional_rewrite': {
        if (!rewrittenText.trim()) {
          setError('Escreva a versão profissional da mensagem antes de enviar.');
          return null;
        }
        const comp = comparisonNote.trim();
        return {
          comparisonNote: comp || undefined,
          summaryText: comp
            ? `${rewrittenText.trim()}\n\nMelhoria: ${comp}`
            : rewrittenText.trim(),
        };
      }

      case 'media_link': {
        const url = mediaUrl.trim();
        if (!/^https?:\/\/\S+/i.test(url)) {
          setError('Cole um link público válido começando com https:// ou http://');
          return null;
        }
        if (!toolUsed.trim()) {
          setError('Informe qual ferramenta você usou para criar a imagem ou o vídeo.');
          return null;
        }
        return {
          mediaKind,
          mediaUrl: url,
          toolUsed: toolUsed.trim(),
          summaryText: `${mediaKind} criado com ${toolUsed.trim()}`,
        };
      }

      case 'final_tool': {
        const link = finalToolLink.trim();
        const structure = finalToolStructure.trim();
        const weekly = weeklyUseNote.trim();
        if (!link && !structure) {
          setError('Envie o link da ferramenta criada ou cole a estrutura pronta dela.');
          return null;
        }
        if (link && !/^https?:\/\/\S+/i.test(link)) {
          setError('Se preencher o link, comece com https:// ou http://');
          return null;
        }
        if (!weekly) {
          setError('Informe onde você vai usar essa ferramenta nesta semana.');
          return null;
        }
        const parts: string[] = [];
        if (structure) parts.push(`Estrutura:\n${structure}`);
        parts.push(`Uso na semana: ${weekly}`);
        return {
          mediaUrl: link || undefined,
          weeklyUseNote: weekly,
          summaryText: parts.join('\n\n'),
        };
      }

      default:
        return { summaryText: '' };
    }
  };

  const handleCompleteMission = async () => {
    if (!currentPlayer || submitting || myCompletion) return;
    setError(null);
    const payload = buildValidatedPayload();
    if (!payload) return;

    setSubmitting(true);
    try {
      await submitRoundCompletion(currentPlayer.id, gameState.currentStage, payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Falha ao enviar conclusão.');
    } finally {
      setSubmitting(false);
    }
  };

  // Tela de entrada (antes de escolher nome/equipe)
  if (!currentPlayer) {
    return (
      <div className="min-h-[100dvh] bg-slate-950 text-white flex flex-col justify-between p-5 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.2),transparent_55%)]">
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-cyan-400/30 text-sm text-cyan-300 font-extrabold">
            <Sparkles className="w-4 h-4" />
            Trilha da IA
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-300 font-semibold">
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            {syncMode === 'firebase' ? 'Ao vivo' : 'Modo Local'}
          </span>
        </div>

        <div className="my-auto w-full max-w-md mx-auto">
          <div className="flex justify-center mb-5">
            <img
              src="/assets/pino.png"
              alt="Pino Trilha da IA"
              className="w-24 h-24 object-contain drop-shadow-[0_12px_24px_rgba(34,211,238,0.3)] animate-pin-float"
            />
          </div>

          <div className="rounded-3xl bg-slate-900/95 backdrop-blur-xl border-2 border-cyan-400/40 p-6 shadow-2xl">
            <h1 className="font-display text-2xl font-extrabold text-center text-white">
              Entrar no Tabuleiro
            </h1>
            <p className="text-base text-slate-300 text-center mt-1 mb-6">
              Digite seu nome ou o nome da sua equipe para receber seu pino neon na Casa 0.
            </p>

            <form onSubmit={handleJoin} className="space-y-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-cyan-300 mb-1.5">
                  Nome do Jogador ou Equipe
                </label>
                <input
                  type="text"
                  maxLength={28}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex.: Equipe Alfa ou João & Maria"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-950 border-2 border-white/15 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  autoFocus
                />
              </div>

              {error && (
                <p className="text-sm text-rose-400 font-semibold text-center">{error}</p>
              )}

              <button
                type="submit"
                disabled={joining}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 border-b-4 border-blue-700 hover:brightness-110 active:translate-y-0.5 text-slate-950 font-display font-extrabold text-lg shadow-[0_10px_28px_rgba(34,211,238,0.3)] transition disabled:opacity-60"
              >
                {joining ? 'ENTRANDO...' : 'ENTRAR NA TRILHA →'}
              </button>
            </form>
          </div>
        </div>

        <p className="text-center text-xs text-slate-400">
          Jogo interativo em tempo real • Acompanhe o mapa no telão
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-slate-950 text-white flex flex-col p-4 pb-8 bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.16),transparent_55%)]">
      {/* Cabeçalho HUD do jogador */}
      <header className="w-full max-w-md mx-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-slate-900/95 border-2 border-white/15 shadow-lg">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-11 h-11 rounded-xl bg-slate-950 border-2 flex items-center justify-center shrink-0 p-1"
            style={{ borderColor: `${currentPlayer.color}99` }}
          >
            <img src="/assets/pino.png" alt="Seu pino" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: currentPlayer.color }}
              />
              <span
                className="font-extrabold text-base truncate"
                style={{ color: currentPlayer.color }}
              >
                {currentPlayer.name}
              </span>
            </div>
            <div className="text-sm text-slate-300">
              Casa {currentPlayer.houseIndex} •{' '}
              <span className="text-white font-extrabold">{currentPlayer.score} pts</span>
            </div>
          </div>
        </div>

        <button
          onClick={handleLeave}
          title="Trocar de equipe"
          className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 text-slate-300 hover:text-white transition shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      {/* Área Principal Sincronizada */}
      <main className="w-full max-w-md mx-auto flex-1 flex flex-col justify-center py-4">
        {/* Estado LOBBY */}
        {gameState.phase === 'LOBBY' && (
          <div className="rounded-3xl bg-slate-900/95 border-2 border-cyan-400/35 p-6 text-center space-y-4 shadow-2xl">
            <div
              className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center border-2"
              style={{
                backgroundColor: `${currentPlayer.color}20`,
                borderColor: `${currentPlayer.color}70`,
              }}
            >
              <Clock className="w-8 h-8" style={{ color: currentPlayer.color }} />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-white">
              Você já está na Casa 0!
            </h2>
            <p className="text-base text-slate-300 leading-relaxed">
              Seu pino colorido já aparece no telão. Aguarde o início da jornada para receber as coordenadas da primeira missão.
            </p>
          </div>
        )}

        {/* Estado ZOOM_AND_BRIEFING */}
        {gameState.phase === 'ZOOM_AND_BRIEFING' && (
          <div className="rounded-3xl bg-slate-900/95 border-2 border-cyan-400/45 p-6 text-center space-y-5 shadow-2xl">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-extrabold uppercase tracking-wider">
              {currentStage.badge}
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold text-white">
                {currentStage.title}
              </h2>
              <p className="text-base text-cyan-200/90 mt-1">{currentStage.subtitle}</p>
            </div>

            <div className="rounded-2xl bg-slate-950/80 border border-cyan-400/30 p-4 text-left">
              <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-cyan-300 mb-1.5">
                <Compass className="w-4 h-4" />
                Coordenadas da Missão
              </div>
              <p className="text-sm text-slate-200 leading-relaxed">
                {currentStage.missionCoordinates}
              </p>
            </div>

            <div className="w-full py-4 px-4 rounded-2xl bg-slate-950/90 border-2 border-white/15 flex items-center justify-center gap-2.5 text-slate-200 font-bold text-base">
              <Lock className="w-5 h-5 text-amber-400 shrink-0 animate-pulse" />
              <span>Acompanhe a explicação no telão...</span>
            </div>
          </div>
        )}

        {/* Estado CHALLENGE */}
        {gameState.phase === 'CHALLENGE' && (
          <div className="space-y-4">
            {/* Bloco fixo no topo: COORDENADAS DA MISSÃO */}
            <div className="rounded-3xl bg-gradient-to-br from-cyan-500/20 via-slate-900 to-indigo-500/20 border-2 border-cyan-400/60 p-5 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/50 text-amber-200 text-xs font-extrabold uppercase tracking-wider">
                  {currentStage.badge}
                </span>
                <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 flex items-center gap-1">
                  <Compass className="w-4 h-4" />
                  Coordenadas
                </span>
              </div>
              <h2 className="font-display text-xl font-extrabold text-white leading-snug mb-2">
                {currentStage.title}
              </h2>
              <p className="text-base font-semibold text-cyan-50 leading-relaxed bg-slate-950/65 rounded-2xl p-3.5 border border-cyan-400/30">
                {currentStage.missionCoordinates}
              </p>
            </div>

            {/* Card de entrega ou confirmação */}
            <div className="rounded-3xl bg-slate-900/95 border-2 border-white/15 p-5 shadow-2xl">
              {myCompletion ? (
                <div className="rounded-2xl bg-emerald-500/15 border-2 border-emerald-400/50 p-5 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h3 className="font-display text-xl font-extrabold text-white">
                    Missão Concluída em {myCompletion.rank}º lugar!
                  </h3>
                  <div className="inline-block px-4 py-1 rounded-full bg-emerald-400 text-slate-950 text-sm font-extrabold">
                    +{myCompletion.points} pontos
                  </div>

                  {myCompletion.promptText && (
                    <p className="text-sm text-slate-200 bg-slate-950/70 rounded-xl p-3 mt-2 text-left whitespace-pre-wrap">
                      {myCompletion.promptText}
                    </p>
                  )}

                  {myCompletion.mediaUrl && (
                    <a
                      href={myCompletion.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300 underline"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Link enviado
                    </a>
                  )}

                  <p className="text-xs text-slate-400 pt-1">
                    Aguarde as outras equipes ou o encerramento no telão.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* FASE 0: check_and_note */}
                  {currentStage.missionType === 'check_and_note' && (
                    <>
                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-2">
                          1. Marque as ferramentas que você já usa:
                        </label>
                        <div className="flex flex-wrap gap-2">
                          {(currentStage.toolOptions ?? []).map((tool) => {
                            const active = selectedTools.includes(tool);
                            return (
                              <button
                                key={tool}
                                type="button"
                                onClick={() => toggleTool(tool)}
                                className={`px-3.5 py-2 rounded-xl text-sm font-bold border-2 transition ${
                                  active
                                    ? 'bg-cyan-400 text-slate-950 border-white shadow-md'
                                    : 'bg-slate-950 text-slate-200 border-white/15 hover:border-cyan-400/50'
                                }`}
                              >
                                {active ? '✓ ' : ''}
                                {tool}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-1.5">
                          2. Qual ferramenta você mais abre para resolver algo rápido e para quê?
                        </label>
                        <input
                          type="text"
                          maxLength={180}
                          value={mainToolNote}
                          onChange={(e) => setMainToolNote(e.target.value)}
                          placeholder="Ex.: ChatGPT no celular para resumir textos e tirar dúvidas"
                          className="w-full rounded-2xl bg-slate-950 border-2 border-white/15 px-3.5 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </>
                  )}

                  {/* FASE 1: structured_text_steps (5 passos) */}
                  {currentStage.missionType === 'structured_text_steps' && (
                    <div className="space-y-2.5">
                      <label className="block text-sm font-extrabold text-cyan-200">
                        Organize e envie os 5 passos práticos:
                      </label>
                      {fiveSteps.map((val, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-cyan-400/20 border border-cyan-400/40 text-cyan-300 font-extrabold text-sm flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            maxLength={200}
                            value={val}
                            onChange={(e) => handleStepChange(idx, e.target.value)}
                            placeholder={`Passo ${idx + 1}...`}
                            className="flex-1 rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                          />
                        </div>
                      ))}
                      <p className="text-xs text-slate-400">
                        Dica: se colar uma lista com 5 linhas no Passo 1, ela preenche os 5 campos automaticamente.
                      </p>
                    </div>
                  )}

                  {/* FASE 2: curated_list (5 séculos desde 1500) */}
                  {currentStage.missionType === 'curated_list' && (
                    <div className="space-y-3">
                      <label className="block text-sm font-extrabold text-cyan-200">
                        5 curiosidades históricas do Brasil (1 por século):
                      </label>
                      {(
                        currentStage.centuryLabels ?? [
                          'Século XVI (1501–1600)',
                          'Século XVII (1601–1700)',
                          'Século XVIII (1701–1800)',
                          'Século XIX (1801–1900)',
                          'Século XX / XXI (1901–hoje)',
                        ]
                      ).map((label, idx) => (
                        <div key={label} className="space-y-1">
                          <span className="block text-xs font-extrabold uppercase tracking-wider text-amber-300">
                            {label}
                          </span>
                          <input
                            type="text"
                            maxLength={240}
                            value={centuryFacts[idx] ?? ''}
                            onChange={(e) =>
                              setCenturyFacts((prev) =>
                                prev.map((v, i) => (i === idx ? e.target.value : v))
                              )
                            }
                            placeholder={`Curiosidade do ${label.split(' ')[0]} ${label.split(' ')[1]}...`}
                            className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* FASE 3: professional_rewrite */}
                  {currentStage.missionType === 'professional_rewrite' && (
                    <div className="space-y-3.5">
                      <div className="rounded-2xl bg-rose-500/10 border border-rose-400/35 p-3">
                        <span className="block text-[11px] font-extrabold uppercase tracking-wider text-rose-300 mb-1">
                          Mensagem original (informal):
                        </span>
                        <p className="text-sm italic text-rose-100">
                          “{currentStage.originalMessage}”
                        </p>
                      </div>

                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-1.5">
                          Sua versão profissional, clara e respeitosa:
                        </label>
                        <textarea
                          rows={4}
                          maxLength={600}
                          value={rewrittenText}
                          onChange={(e) => setRewrittenText(e.target.value)}
                          placeholder="Escreva ou cole aqui a mensagem reescrita para o gestor..."
                          className="w-full rounded-2xl bg-slate-950 border-2 border-white/15 p-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-300 mb-1">
                          Opcional: o que você melhorou em relação à original?
                        </label>
                        <input
                          type="text"
                          maxLength={220}
                          value={comparisonNote}
                          onChange={(e) => setComparisonNote(e.target.value)}
                          placeholder="Ex.: adicionei saudação formal, previsão de chegada e respeito"
                          className="w-full rounded-xl bg-slate-950 border border-white/15 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  )}

                  {/* FASE 4: media_link */}
                  {currentStage.missionType === 'media_link' && (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-1.5">
                          1. Tipo de mídia criada:
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => setMediaKind('Imagem')}
                            className={`flex items-center justify-center gap-2 py-3 rounded-xl font-extrabold text-sm border-2 transition ${
                              mediaKind === 'Imagem'
                                ? 'bg-cyan-400 text-slate-950 border-white'
                                : 'bg-slate-950 text-slate-300 border-white/15'
                            }`}
                          >
                            <ImageIcon className="w-4 h-4" />
                            Imagem
                          </button>
                          <button
                            type="button"
                            onClick={() => setMediaKind('Vídeo')}
                            className={`flex items-center justify-center gap-2 py-3 rounded-xl font-extrabold text-sm border-2 transition ${
                              mediaKind === 'Vídeo'
                                ? 'bg-cyan-400 text-slate-950 border-white'
                                : 'bg-slate-950 text-slate-300 border-white/15'
                            }`}
                          >
                            <Video className="w-4 h-4" />
                            Vídeo
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-1.5">
                          2. Link público do arquivo (https://...):
                        </label>
                        <input
                          type="url"
                          value={mediaUrl}
                          onChange={(e) => setMediaUrl(e.target.value)}
                          placeholder="https://..."
                          className="w-full rounded-2xl bg-slate-950 border-2 border-white/15 px-3.5 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-1.5">
                          3. Ferramenta usada:
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={toolUsed}
                          onChange={(e) => setToolUsed(e.target.value)}
                          placeholder="Ex.: Canva, Gemini, Ideogram, CapCut, Kling..."
                          className="w-full rounded-2xl bg-slate-950 border-2 border-white/15 px-3.5 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  )}

                  {/* FASE 5: final_tool */}
                  {currentStage.missionType === 'final_tool' && (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-1.5">
                          1. Link da ferramenta criada (se tiver):
                        </label>
                        <input
                          type="url"
                          value={finalToolLink}
                          onChange={(e) => setFinalToolLink(e.target.value)}
                          placeholder="https://... (Google Sheets, Canva, Notion, etc.)"
                          className="w-full rounded-2xl bg-slate-950 border-2 border-white/15 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-extrabold text-cyan-200 mb-1.5">
                          Ou cole a estrutura pronta da ferramenta:
                        </label>
                        <textarea
                          rows={3}
                          maxLength={700}
                          value={finalToolStructure}
                          onChange={(e) => setFinalToolStructure(e.target.value)}
                          placeholder="Ex.: Colunas: Dia | Horário | Matéria/Tarefa | Status..."
                          className="w-full rounded-2xl bg-slate-950 border-2 border-white/15 p-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-extrabold text-amber-300 mb-1.5">
                          2. Onde e como você vai usar esta ferramenta nesta semana?
                        </label>
                        <input
                          type="text"
                          maxLength={220}
                          value={weeklyUseNote}
                          onChange={(e) => setWeeklyUseNote(e.target.value)}
                          placeholder="Ex.: Toda noite às 19h para organizar estudos e tarefas do curso"
                          className="w-full rounded-2xl bg-slate-950 border-2 border-white/15 px-3.5 py-3 text-base text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                        />
                      </div>
                    </div>
                  )}

                  {error && (
                    <p className="text-sm text-rose-400 font-semibold text-center bg-rose-500/10 border border-rose-400/30 rounded-xl p-2.5">
                      {error}
                    </p>
                  )}

                  <button
                    onClick={handleCompleteMission}
                    disabled={submitting}
                    className="w-full py-4 px-4 rounded-2xl bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500 border-b-4 border-blue-700 hover:brightness-110 active:translate-y-0.5 text-slate-950 font-display font-extrabold text-lg shadow-[0_12px_35px_rgba(34,211,238,0.35)] flex items-center justify-center gap-2.5 transition disabled:opacity-60"
                  >
                    <Rocket className="w-6 h-6" />
                    {submitting ? 'REGISTRANDO...' : 'MISSÃO CONCLUÍDA!'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Estado ROUND_SUMMARY / PÓDIO FINAL */}
        {gameState.phase === 'ROUND_SUMMARY' && (
          <div className="rounded-3xl bg-slate-900/95 border-2 border-amber-400/45 p-6 text-center space-y-4 shadow-2xl">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-400/20 border-2 border-amber-400/50 flex items-center justify-center text-amber-300">
              <Trophy className="w-8 h-8" />
            </div>

            {gameState.currentStage >= 5 ? (
              <>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  Trilha Concluída!
                </h2>
                <p className="text-base text-slate-300">
                  Confira o Pódio Final e as ferramentas da turma no telão!
                </p>
              </>
            ) : (
              <>
                <h2 className="font-display text-2xl font-extrabold text-white">
                  Rodada Encerrada!
                </h2>
                <p className="text-base text-slate-300">
                  Confira o placar no telão. Logo avançaremos para a próxima fase!
                </p>
              </>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl bg-slate-950/80 border border-white/15 p-3.5">
                <div className="text-xs text-slate-400 uppercase font-extrabold">
                  Sua Pontuação
                </div>
                <div className="text-2xl font-display font-extrabold text-cyan-300 mt-0.5">
                  {currentPlayer.score} pts
                </div>
              </div>
              <div className="rounded-2xl bg-slate-950/80 border border-white/15 p-3.5">
                <div className="text-xs text-slate-400 uppercase font-extrabold">
                  Posição Geral
                </div>
                <div className="text-2xl font-display font-extrabold text-amber-300 mt-0.5">
                  {overallRank ? `${overallRank.position}º / ${overallRank.total}` : '-'}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
