import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Eye,
  EyeOff,
  Flag,
  Pause,
  Play,
  Plus,
  QrCode,
  Settings,
  Wifi,
} from 'lucide-react';
import { BriefingModal } from '../components/BriefingModal';
import { CalibratorOverlay } from '../components/CalibratorOverlay';
import { InstructorDock } from '../components/InstructorDock';
import { LobbyModal } from '../components/LobbyModal';
import { PlayerPin } from '../components/PlayerPin';
import { RoundSummaryModal } from '../components/RoundSummaryModal';
import { createInitialGameState } from '../data/stages';
import {
  addOneMinuteTimer,
  finishRound,
  getSyncMode,
  removePlayer,
  resetMatch,
  saveHousesCalibration,
  setBriefingOpen,
  startChallenge,
  startZoomAndBriefing,
  subscribeGameState,
  toggleTimerPause,
  updateStageDetails,
} from '../services/gameSync';
import { GameEvent, GameState } from '../types/game';
import { computePinPlacements } from '../utils/positioning';
import { soundFX } from '../utils/sound';

function formatTime(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const BoardPage: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(() => createInitialGameState());
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lobbyMinimized, setLobbyMinimized] = useState(false);
  const [showQrMidGame, setShowQrMidGame] = useState(false);
  const [calibrating, setCalibrating] = useState(false);
  const [zoomActive, setZoomActive] = useState(false);
  const [previewBriefing, setPreviewBriefing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [activeToast, setActiveToast] = useState<GameEvent | null>(null);
  const [showFirebaseHelp, setShowFirebaseHelp] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [showChallengeCoords, setShowChallengeCoords] = useState(true);
  const [editingHudCoords, setEditingHudCoords] = useState(false);
  const [hudCoordsDraft, setHudCoordsDraft] = useState('');

  const lastEventIdRef = useRef<string | null>(null);
  const lastOriginRef = useRef<{ x: number; y: number }>({ x: 14.2, y: 83.8 });
  const autoFinishScheduledRef = useRef(false);

  const syncMode = getSyncMode();

  useEffect(() => {
    const unsubscribe = subscribeGameState(
      (nextState) => {
        setGameState(nextState);
        setSyncError(null);
      },
      (err) => {
        setSyncError(err.message);
      }
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    const evt = gameState.lastEvent;
    if (!evt || evt.id === lastEventIdRef.current) return;
    if (Date.now() - evt.timestamp > 8000) {
      lastEventIdRef.current = evt.id;
      return;
    }

    lastEventIdRef.current = evt.id;
    setActiveToast(evt);

    if (evt.type === 'PLAYER_JOINED') {
      soundFX.playJoin();
    } else if (evt.type === 'ROUND_COMPLETED') {
      soundFX.playComplete();
    }

    const t = setTimeout(() => {
      setActiveToast((curr) => (curr?.id === evt.id ? null : curr));
    }, 4500);

    return () => clearTimeout(t);
  }, [gameState.lastEvent]);

  // Orquestra a sequência: 1) Pinos deslizam lentamente -> 2) Zoom suave -> 3) Pop-up da missão
  useEffect(() => {
    if (gameState.phase !== 'ZOOM_AND_BRIEFING') {
      setZoomActive(false);
      return;
    }

    const targetHouse = gameState.houses[gameState.currentStage] ?? gameState.houses[0];
    if (targetHouse) {
      lastOriginRef.current = { x: targetHouse.x, y: targetHouse.y };
    }

    if (gameState.briefingOpen) {
      setZoomActive(true);
      return;
    }

    setZoomActive(false);
    const zoomTimer = setTimeout(() => {
      setZoomActive(true);
    }, 1200);

    const modalTimer = setTimeout(() => {
      setBriefingOpen(true).catch(() => {});
    }, 2450);

    return () => {
      clearTimeout(zoomTimer);
      clearTimeout(modalTimer);
    };
  }, [gameState.phase, gameState.currentStage, gameState.briefingOpen, gameState.houses]);

  useEffect(() => {
    const updateClock = () => {
      const { paused, remainingSeconds, endTimestamp } = gameState.timer;
      if (paused || !endTimestamp) {
        setSecondsLeft(Math.max(0, remainingSeconds));
        return;
      }
      const diff = Math.max(0, Math.ceil((endTimestamp - Date.now()) / 1000));
      setSecondsLeft(diff);
    };

    updateClock();
    const interval = setInterval(updateClock, 250);
    return () => clearInterval(interval);
  }, [gameState.timer]);

  useEffect(() => {
    if (gameState.phase === 'ROUND_SUMMARY' && gameState.currentStage === 5) {
      soundFX.playPodiumFanfare();
    }
  }, [gameState.phase, gameState.currentStage]);

  const playersList = useMemo(
    () => Object.values(gameState.players ?? {}),
    [gameState.players]
  );

  const currentStageConfig =
    gameState.stages[gameState.currentStage] ?? gameState.stages[0];

  useEffect(() => {
    setHudCoordsDraft(currentStageConfig.missionCoordinates);
    setEditingHudCoords(false);
  }, [currentStageConfig.id, currentStageConfig.missionCoordinates]);

  const currentRoundCompletions = useMemo(() => {
    const map = gameState.rounds[String(gameState.currentStage)] ?? {};
    return Object.values(map);
  }, [gameState.rounds, gameState.currentStage]);

  useEffect(() => {
    if (gameState.phase !== 'CHALLENGE') {
      autoFinishScheduledRef.current = false;
      return;
    }

    if (
      playersList.length > 0 &&
      currentRoundCompletions.length >= playersList.length &&
      !autoFinishScheduledRef.current
    ) {
      autoFinishScheduledRef.current = true;
      const t = setTimeout(() => {
        finishRound().catch(() => {});
      }, 2200);
      return () => clearTimeout(t);
    }
  }, [gameState.phase, playersList.length, currentRoundCompletions.length]);

  const placements = useMemo(
    () => computePinPlacements(playersList, gameState.houses),
    [playersList, gameState.houses]
  );

  const cameraOrigin =
    gameState.phase === 'ZOOM_AND_BRIEFING'
      ? gameState.houses[gameState.currentStage] ?? lastOriginRef.current
      : lastOriginRef.current;

  const handleToggleMute = () => {
    const next = !muted;
    soundFX.muted = next;
    setMuted(next);
  };

  const handleStartJourney = async () => {
    setLobbyMinimized(false);
    soundFX.playStageStart();
    await startZoomAndBriefing(0);
  };

  const handleStartChallenge = async (minutes: number) => {
    setPreviewBriefing(false);
    setShowChallengeCoords(true);
    soundFX.playStageStart();
    await startChallenge(minutes);
  };

  const handleNextStage = async () => {
    const next = Math.min(5, gameState.currentStage + 1);
    soundFX.playStageStart();
    await startZoomAndBriefing(next);
  };

  const handleSaveHudCoords = async () => {
    const clean = hudCoordsDraft.trim();
    if (!clean) return;
    await updateStageDetails(currentStageConfig.id, {
      missionCoordinates: clean,
    });
    setEditingHudCoords(false);
  };

  return (
    <div className="w-screen h-screen bg-slate-950 flex items-center justify-center overflow-hidden select-none">
      {/* Container exato 16:9 sem distorção */}
      <div
        className="relative overflow-hidden bg-slate-900 shadow-[0_0_80px_rgba(0,0,0,0.9)]"
        style={{
          width: 'min(100vw, calc(100vh * 16 / 9))',
          height: 'min(100vh, calc(100vw * 9 / 16))',
        }}
      >
        {/* Câmera do tabuleiro com Zoom suave focado na casa alvo */}
        <div
          className="relative w-full h-full will-change-transform"
          style={{
            transform: zoomActive && !calibrating ? 'scale(2.1)' : 'scale(1)',
            transformOrigin: `${cameraOrigin.x}% ${cameraOrigin.y}%`,
            transition: 'transform 1050ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Vídeo animado de fundo do tabuleiro (com fallback para imagem estática) */}
          {videoFailed ? (
            <img
              src="/assets/tabuleiro.jpeg"
              alt="Tabuleiro Trilha da IA"
              draggable={false}
              className="w-full h-full object-cover pointer-events-none"
            />
          ) : (
            <video
              src="/assets/tabuleiro.mp4"
              poster="/assets/tabuleiro.jpeg"
              autoPlay
              loop
              muted
              playsInline
              onError={() => setVideoFailed(true)}
              className="w-full h-full object-cover pointer-events-none"
            />
          )}

          {/* Marcadores sutis das casas no mapa */}
          {!calibrating &&
            gameState.houses.map((house) => {
              const isCurrent = house.id === gameState.currentStage && gameState.phase !== 'LOBBY';
              return (
                <div
                  key={house.id}
                  style={{ left: `${house.x}%`, top: `${house.y}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10"
                >
                  {isCurrent && (
                    <div className="w-12 h-12 rounded-full border-2 border-cyan-300/80 bg-cyan-400/15 animate-pulse-glow" />
                  )}
                  <span
                    className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full text-[10px] font-extrabold border backdrop-blur-sm ${
                      isCurrent
                        ? 'bg-cyan-400 text-slate-950 border-white shadow-[0_0_12px_rgba(34,211,238,0.85)]'
                        : 'bg-slate-950/70 text-cyan-200 border-cyan-400/40'
                    }`}
                  >
                    {house.id}
                  </span>
                </div>
              );
            })}

          {/* Pinos dos jogadores/equipes */}
          {!calibrating &&
            placements.map((placement) => (
              <PlayerPin key={placement.player.id} placement={placement} />
            ))}
        </div>

        {/* Overlay de Calibração Visual das Casas */}
        {calibrating && (
          <CalibratorOverlay
            houses={gameState.houses}
            onSaveHouses={saveHousesCalibration}
            onClose={() => setCalibrating(false)}
          />
        )}

        {/* HUD Superior */}
        {!calibrating && (
          <div className="absolute top-3 left-3 right-3 z-30 flex flex-col gap-2.5 pointer-events-none">
            <div className="flex items-start justify-between gap-3">
              {/* Esquerda: Status Firebase / Modo Local */}
              <div className="pointer-events-auto flex flex-col gap-1.5">
                <button
                  onClick={() => syncMode === 'local' && setShowFirebaseHelp((v) => !v)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-full backdrop-blur-md border text-xs md:text-sm font-bold shadow-lg transition ${
                    syncMode === 'firebase'
                      ? 'bg-emerald-950/80 border-emerald-400/45 text-emerald-300'
                      : 'bg-amber-950/85 border-amber-400/50 text-amber-200 hover:bg-amber-900/85'
                  }`}
                >
                  {syncMode === 'firebase' ? (
                    <>
                      <Wifi className="w-4 h-4 text-emerald-400" />
                      <span>Sincronizado • Firebase</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                      <span>Modo Local (configure o .env para Firebase)</span>
                    </>
                  )}
                </button>

                {showFirebaseHelp && syncMode === 'local' && (
                  <div className="max-w-xs rounded-2xl bg-slate-950/95 backdrop-blur-xl border-2 border-amber-400/40 p-3.5 text-xs md:text-sm text-slate-200 shadow-2xl">
                    <p className="font-bold text-amber-300 mb-1">Modo Local Ativo</p>
                    <p className="leading-relaxed text-slate-300">
                      Funciona entre abas deste navegador via <code className="text-cyan-300">localStorage</code>. Para conectar celulares em sala de aula, preencha o <code className="text-cyan-300">.env</code> (veja o <code className="text-cyan-300">README.md</code>).
                    </p>
                  </div>
                )}

                {syncError && (
                  <div className="px-3 py-1.5 rounded-xl bg-rose-950/90 border border-rose-400/40 text-xs text-rose-200">
                    Erro Firebase: {syncError}
                  </div>
                )}
              </div>

              {/* Centro: Cronômetro e controles da rodada */}
              {gameState.phase === 'CHALLENGE' && (
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3.5 px-5 py-2.5 rounded-2xl bg-slate-950/90 backdrop-blur-xl border-2 border-cyan-400/50 shadow-[0_0_30px_rgba(34,211,238,0.2)]">
                  <div className="pr-3.5 border-r border-white/15">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                      {currentStageConfig.badge}
                    </div>
                    <div className="font-display text-sm md:text-base font-extrabold text-white max-w-[280px] truncate">
                      {currentStageConfig.title}
                    </div>
                  </div>

                  <div
                    className={`font-display text-3xl md:text-4xl font-extrabold tabular-nums tracking-tight ${
                      secondsLeft <= 30 ? 'text-rose-400 animate-pulse' : 'text-white'
                    }`}
                  >
                    {formatTime(secondsLeft)}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => toggleTimerPause()}
                      className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
                      title={gameState.timer.paused ? 'Retomar cronômetro' : 'Pausar cronômetro'}
                    >
                      {gameState.timer.paused ? (
                        <Play className="w-5 h-5 text-emerald-400 fill-emerald-400" />
                      ) : (
                        <Pause className="w-5 h-5 text-amber-300" />
                      )}
                    </button>
                    <button
                      onClick={() => addOneMinuteTimer()}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs md:text-sm font-extrabold text-cyan-200 transition"
                      title="Adicionar 1 minuto"
                    >
                      <Plus className="w-4 h-4" />1 min
                    </button>
                  </div>

                  <div className="pl-3 border-l border-white/15 flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5 text-sm md:text-base font-extrabold text-emerald-300">
                      <CheckCircle2 className="w-5 h-5" />
                      {currentRoundCompletions.length}/{playersList.length}
                    </span>
                    <button
                      onClick={() => finishRound()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 border-b-2 border-amber-600 text-slate-950 text-xs md:text-sm font-extrabold transition"
                    >
                      <Flag className="w-4 h-4" />
                      Encerrar Rodada
                    </button>
                  </div>
                </div>
              )}

              {/* Direita: Botão Calibrar Casas no Mapa */}
              <div className="pointer-events-auto flex items-center gap-2">
                {gameState.phase === 'CHALLENGE' && (
                  <button
                    onClick={() => setShowChallengeCoords((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-950/85 hover:bg-slate-900 backdrop-blur-md border border-cyan-400/40 text-xs md:text-sm font-bold text-cyan-200 shadow-lg transition"
                    title="Mostrar/ocultar coordenadas da missão"
                  >
                    {showChallengeCoords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    <span className="hidden xl:inline">Missão</span>
                  </button>
                )}

                {gameState.phase === 'LOBBY' && lobbyMinimized && (
                  <button
                    onClick={() => setLobbyMinimized(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs md:text-sm font-extrabold shadow-lg transition"
                  >
                    <QrCode className="w-4 h-4" />
                    Abrir QR Code ({playersList.length})
                  </button>
                )}

                <button
                  onClick={() => setCalibrating(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-950/85 hover:bg-slate-900 backdrop-blur-md border border-white/20 text-xs md:text-sm font-bold text-slate-100 hover:text-cyan-300 shadow-lg transition"
                >
                  <Settings className="w-4 h-4 text-cyan-400" />
                  Calibrar Casas no Mapa
                </button>
              </div>
            </div>

            {/* Painel HUD com Coordenadas da Missão durante o Desafio (editável na tela) */}
            {gameState.phase === 'CHALLENGE' && showChallengeCoords && (
              <div className="pointer-events-auto mx-auto w-full max-w-4xl rounded-2xl bg-slate-950/88 backdrop-blur-xl border-2 border-cyan-400/45 px-5 py-3 shadow-[0_12px_35px_rgba(0,0,0,0.65)]">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-cyan-300 mb-1">
                      <Compass className="w-4 h-4" />
                      Coordenadas da Missão
                    </div>
                    {editingHudCoords ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={hudCoordsDraft}
                          onChange={(e) => setHudCoordsDraft(e.target.value)}
                          className="flex-1 rounded-xl bg-slate-900 border border-cyan-400/60 px-3 py-1.5 text-sm md:text-base text-white focus:outline-none"
                        />
                        <button
                          onClick={handleSaveHudCoords}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-400 text-slate-950 text-xs md:text-sm font-extrabold"
                        >
                          <Check className="w-4 h-4" />
                          Salvar
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm md:text-lg font-bold text-white leading-snug">
                        {currentStageConfig.missionCoordinates}
                      </p>
                    )}
                  </div>
                  {!editingHudCoords && (
                    <button
                      onClick={() => setEditingHudCoords(true)}
                      className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 transition"
                      title="Editar coordenadas desta rodada"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-cyan-300" />
                      Editar
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Toast de Notificação de Chegada / Entrada */}
        {activeToast && !calibrating && (
          <div className="absolute bottom-20 right-4 z-40 pointer-events-none animate-[fadeIn_250ms_ease-out]">
            <div
              className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-slate-950/95 backdrop-blur-xl border-2 shadow-[0_14px_38px_rgba(0,0,0,0.85)]"
              style={{ borderColor: activeToast.color }}
            >
              <span
                className="w-3.5 h-3.5 rounded-full shrink-0"
                style={{ backgroundColor: activeToast.color }}
              />
              <span className="text-base md:text-lg font-extrabold text-white">
                {activeToast.message}
              </span>
            </div>
          </div>
        )}

        {/* Modal LOBBY / QR Code */}
        {((gameState.phase === 'LOBBY' && !lobbyMinimized) || showQrMidGame) &&
          !calibrating && (
            <LobbyModal
              players={playersList}
              isMidGame={gameState.phase !== 'LOBBY'}
              onStartJourney={handleStartJourney}
              onRemovePlayer={removePlayer}
              onMinimize={() => {
                if (gameState.phase === 'LOBBY') {
                  setLobbyMinimized(true);
                } else {
                  setShowQrMidGame(false);
                }
              }}
            />
          )}

        {/* Modal BRIEFING (Carta da Missão estilo Videogame) */}
        {((gameState.phase === 'ZOOM_AND_BRIEFING' && gameState.briefingOpen) ||
          previewBriefing) &&
          !calibrating && (
            <BriefingModal
              stage={currentStageConfig}
              onStartChallenge={handleStartChallenge}
              onUpdateStage={updateStageDetails}
              onClose={previewBriefing ? () => setPreviewBriefing(false) : undefined}
            />
          )}

        {/* Modal ROUND SUMMARY / PÓDIO FINAL */}
        {gameState.phase === 'ROUND_SUMMARY' && !calibrating && (
          <RoundSummaryModal
            stage={currentStageConfig}
            isFinalStage={gameState.currentStage >= 5}
            players={playersList}
            roundCompletions={currentRoundCompletions}
            onNextStage={handleNextStage}
            onResetMatch={(keepPlayers) => {
              setLobbyMinimized(false);
              resetMatch(keepPlayers);
            }}
          />
        )}

        {/* Dock colapsável do Instrutor na parte inferior */}
        {!calibrating && (
          <InstructorDock
            phase={gameState.phase}
            currentStage={gameState.currentStage}
            stages={gameState.stages}
            players={playersList}
            muted={muted}
            onToggleMute={handleToggleMute}
            onOpenLobby={() => {
              if (gameState.phase === 'LOBBY') {
                setLobbyMinimized(false);
              } else {
                setShowQrMidGame(true);
              }
            }}
            onOpenBriefing={() => setPreviewBriefing(true)}
            onJumpToStage={(idx) => startZoomAndBriefing(idx)}
            onRemovePlayer={removePlayer}
            onResetMatch={(keep) => {
              setLobbyMinimized(false);
              resetMatch(keep);
            }}
          />
        )}
      </div>
    </div>
  );
};
