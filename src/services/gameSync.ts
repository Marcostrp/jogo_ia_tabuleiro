import { get, onValue, ref, runTransaction, set, update } from 'firebase/database';
import {
  DEFAULT_HOUSES,
  DEFAULT_STAGES,
  createInitialGameState,
  getPointsForRank,
  pickNextColor,
} from '../data/stages';
import {
  GameState,
  HousePosition,
  Player,
  RoundCompletion,
  StageConfig,
  SubmissionPayload,
} from '../types/game';
import { database, isFirebaseConfigured } from './firebase';

const LOCAL_STORAGE_STATE_KEY = 'trilha_ia_game_state_v2';
const LOCAL_STORAGE_HOUSES_KEY = 'trilha_ia_calibrated_houses_v1';
const BROADCAST_CHANNEL_NAME = 'trilha-ia-realtime-sync';
const ROOM_PATH = 'rooms/sala-principal';

export type SyncMode = 'firebase' | 'local';

export function getSyncMode(): SyncMode {
  return isFirebaseConfigured && database ? 'firebase' : 'local';
}

function loadSavedHouses(): HousePosition[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_HOUSES_KEY);
    if (!raw) return DEFAULT_HOUSES;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === 6) {
      return parsed;
    }
  } catch {
    // ignore invalid local cache
  }
  return DEFAULT_HOUSES;
}

function saveLocalHouses(houses: HousePosition[]): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_HOUSES_KEY, JSON.stringify(houses));
  } catch {
    // ignore quota issues
  }
}

function mergeStageWithDefaults(rawStage: Partial<StageConfig> | undefined, fallback: StageConfig): StageConfig {
  if (!rawStage) return fallback;
  return {
    ...fallback,
    ...rawStage,
    missionCoordinates: rawStage.missionCoordinates || fallback.missionCoordinates,
    missionType: rawStage.missionType || fallback.missionType,
    objectiveDeliveryLabel: rawStage.objectiveDeliveryLabel || fallback.objectiveDeliveryLabel,
  };
}

function normalizeState(raw: Partial<GameState> | null | undefined): GameState {
  const base = createInitialGameState(loadSavedHouses(), DEFAULT_STAGES);
  if (!raw) return base;

  const houses =
    Array.isArray(raw.houses) && raw.houses.length === 6 ? raw.houses : base.houses;
  const stages =
    Array.isArray(raw.stages) && raw.stages.length === 6
      ? DEFAULT_STAGES.map((def, idx) => mergeStageWithDefaults(raw.stages?.[idx], def))
      : base.stages;

  return {
    phase: raw.phase ?? base.phase,
    currentStage: typeof raw.currentStage === 'number' ? raw.currentStage : base.currentStage,
    briefingOpen: Boolean(raw.briefingOpen),
    players: raw.players ?? {},
    rounds: raw.rounds ?? {},
    stages,
    houses,
    timer: raw.timer ?? base.timer,
    lastEvent: raw.lastEvent ?? null,
    updatedAt: raw.updatedAt ?? Date.now(),
  };
}

let channel: BroadcastChannel | null = null;
function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || !('BroadcastChannel' in window)) return null;
  if (!channel) {
    channel = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  }
  return channel;
}

function readLocalState(): GameState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_STATE_KEY);
    if (!raw) {
      const initial = createInitialGameState(loadSavedHouses(), DEFAULT_STAGES);
      localStorage.setItem(LOCAL_STORAGE_STATE_KEY, JSON.stringify(initial));
      return initial;
    }
    return normalizeState(JSON.parse(raw));
  } catch {
    return createInitialGameState(loadSavedHouses(), DEFAULT_STAGES);
  }
}

function writeLocalState(nextState: GameState): void {
  const stamped: GameState = { ...nextState, updatedAt: Date.now() };
  try {
    localStorage.setItem(LOCAL_STORAGE_STATE_KEY, JSON.stringify(stamped));
  } catch {
    // ignore storage errors
  }
  getChannel()?.postMessage({ type: 'STATE_UPDATED', state: stamped });
}

export function subscribeGameState(
  onChange: (state: GameState) => void,
  onError?: (err: Error) => void
): () => void {
  if (getSyncMode() === 'firebase' && database) {
    const roomRef = ref(database, ROOM_PATH);

    get(roomRef)
      .then((snapshot) => {
        if (!snapshot.exists()) {
          const initial = createInitialGameState(loadSavedHouses(), DEFAULT_STAGES);
          return set(roomRef, initial);
        }
        return undefined;
      })
      .catch((err) => {
        onError?.(err instanceof Error ? err : new Error(String(err)));
      });

    const unsubscribe = onValue(
      roomRef,
      (snapshot) => {
        const val = snapshot.val();
        if (!val) {
          onChange(createInitialGameState(loadSavedHouses(), DEFAULT_STAGES));
          return;
        }
        const normalized = normalizeState(val);
        saveLocalHouses(normalized.houses);
        onChange(normalized);
      },
      (err) => {
        onError?.(err);
      }
    );

    return () => unsubscribe();
  }

  onChange(readLocalState());

  const bc = getChannel();
  const handleBroadcast = (event: MessageEvent) => {
    if (event.data?.type === 'STATE_UPDATED' && event.data?.state) {
      onChange(normalizeState(event.data.state));
    }
  };
  bc?.addEventListener('message', handleBroadcast);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === LOCAL_STORAGE_STATE_KEY && event.newValue) {
      try {
        onChange(normalizeState(JSON.parse(event.newValue)));
      } catch {
        // ignore parse errors
      }
    }
  };
  window.addEventListener('storage', handleStorage);

  return () => {
    bc?.removeEventListener('message', handleBroadcast);
    window.removeEventListener('storage', handleStorage);
  };
}

async function mutateState(mutator: (current: GameState) => GameState): Promise<GameState> {
  if (getSyncMode() === 'firebase' && database) {
    const roomRef = ref(database, ROOM_PATH);
    const result = await runTransaction(roomRef, (currentRaw) => {
      const current = normalizeState(currentRaw);
      const next = mutator(current);
      return { ...next, updatedAt: Date.now() };
    });
    return normalizeState(result.snapshot.val());
  }

  const current = readLocalState();
  const next = { ...mutator(current), updatedAt: Date.now() };
  writeLocalState(next);
  return next;
}

export async function joinPlayer(name: string, existingPlayerId?: string): Promise<Player> {
  const cleanName = name.trim().slice(0, 28);
  const playerId =
    existingPlayerId ||
    `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  let createdPlayer: Player | null = null;

  await mutateState((state) => {
    const existing = state.players[playerId];
    if (existing) {
      const updated: Player = { ...existing, name: cleanName || existing.name };
      createdPlayer = updated;
      return {
        ...state,
        players: { ...state.players, [playerId]: updated },
      };
    }

    const color = pickNextColor(state.players);
    const newPlayer: Player = {
      id: playerId,
      name: cleanName || 'Equipe Sem Nome',
      color,
      houseIndex: state.phase === 'LOBBY' ? 0 : state.currentStage,
      score: 0,
      joinedAt: Date.now(),
    };
    createdPlayer = newPlayer;

    return {
      ...state,
      players: { ...state.players, [playerId]: newPlayer },
      lastEvent: {
        id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'PLAYER_JOINED',
        message: `${newPlayer.name} entrou na trilha!`,
        color: newPlayer.color,
        timestamp: Date.now(),
      },
    };
  });

  if (!createdPlayer) {
    throw new Error('Não foi possível entrar na partida.');
  }
  return createdPlayer;
}

export async function removePlayer(playerId: string): Promise<void> {
  await mutateState((state) => {
    const nextPlayers = { ...state.players };
    delete nextPlayers[playerId];
    return {
      ...state,
      players: nextPlayers,
    };
  });
}

export async function submitRoundCompletion(
  playerId: string,
  stageIndex: number,
  payload: SubmissionPayload
): Promise<RoundCompletion | null> {
  let recorded: RoundCompletion | null = null;

  await mutateState((state) => {
    const player = state.players[playerId];
    if (!player || state.phase !== 'CHALLENGE' || state.currentStage !== stageIndex) {
      return state;
    }

    const stageKey = String(stageIndex);
    const stageRounds = { ...(state.rounds[stageKey] ?? {}) };
    if (stageRounds[playerId]) {
      recorded = stageRounds[playerId];
      return state;
    }

    const existingCount = Object.keys(stageRounds).length;
    const rank = existingCount + 1;
    const points = getPointsForRank(rank);

    // Firebase Realtime Database não aceita propriedades com valor undefined
    const completion: RoundCompletion = {
      playerId,
      playerName: player.name,
      playerColor: player.color,
      rank,
      points,
      promptText: payload.summaryText.trim().slice(0, 1400),
      completedAt: Date.now(),
      ...(payload.selectedTools?.length ? { selectedTools: payload.selectedTools } : {}),
      ...(payload.listItems?.length ? { listItems: payload.listItems } : {}),
      ...(payload.mediaKind ? { mediaKind: payload.mediaKind } : {}),
      ...(payload.mediaUrl ? { mediaUrl: payload.mediaUrl.trim() } : {}),
      ...(payload.toolUsed ? { toolUsed: payload.toolUsed.trim() } : {}),
      ...(payload.comparisonNote ? { comparisonNote: payload.comparisonNote.trim() } : {}),
      ...(payload.weeklyUseNote ? { weeklyUseNote: payload.weeklyUseNote.trim() } : {}),
    };

    recorded = completion;
    stageRounds[playerId] = completion;

    const nextHouse = Math.min(stageIndex + 1, 5);
    const updatedPlayer: Player = {
      ...player,
      score: player.score + points,
      houseIndex: nextHouse,
    };

    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🚀';

    return {
      ...state,
      players: {
        ...state.players,
        [playerId]: updatedPlayer,
      },
      rounds: {
        ...state.rounds,
        [stageKey]: stageRounds,
      },
      lastEvent: {
        id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'ROUND_COMPLETED',
        message: `${medal} ${player.name} concluiu em ${rank}º! +${points} pts`,
        color: player.color,
        rank,
        points,
        timestamp: Date.now(),
      },
    };
  });

  return recorded;
}

export async function startZoomAndBriefing(targetStage: number): Promise<void> {
  await mutateState((state) => {
    const clamped = Math.max(0, Math.min(5, targetStage));
    const stage = state.stages[clamped];
    const seconds = (stage?.suggestedMinutes ?? 5) * 60;

    const updatedPlayers: Record<string, Player> = {};
    for (const [id, p] of Object.entries(state.players)) {
      updatedPlayers[id] = {
        ...p,
        houseIndex: clamped,
      };
    }

    return {
      ...state,
      phase: 'ZOOM_AND_BRIEFING',
      currentStage: clamped,
      briefingOpen: false,
      players: updatedPlayers,
      timer: {
        durationSeconds: seconds,
        remainingSeconds: seconds,
        endTimestamp: null,
        paused: true,
      },
    };
  });
}

export async function setBriefingOpen(open: boolean): Promise<void> {
  if (getSyncMode() === 'firebase' && database) {
    await update(ref(database, ROOM_PATH), {
      briefingOpen: open,
      updatedAt: Date.now(),
    });
    return;
  }
  await mutateState((state) => ({ ...state, briefingOpen: open }));
}

export async function startChallenge(minutesOverride?: number): Promise<void> {
  await mutateState((state) => {
    const stage = state.stages[state.currentStage];
    const minutes = minutesOverride ?? stage?.suggestedMinutes ?? 5;
    const durationSeconds = Math.max(60, Math.round(minutes * 60));
    const now = Date.now();

    return {
      ...state,
      phase: 'CHALLENGE',
      briefingOpen: false,
      timer: {
        durationSeconds,
        remainingSeconds: durationSeconds,
        endTimestamp: now + durationSeconds * 1000,
        paused: false,
      },
    };
  });
}

export async function toggleTimerPause(): Promise<void> {
  await mutateState((state) => {
    const now = Date.now();
    if (state.timer.paused) {
      const remaining = Math.max(0, state.timer.remainingSeconds);
      return {
        ...state,
        timer: {
          ...state.timer,
          paused: false,
          endTimestamp: now + remaining * 1000,
        },
      };
    }

    const remaining = state.timer.endTimestamp
      ? Math.max(0, Math.ceil((state.timer.endTimestamp - now) / 1000))
      : state.timer.remainingSeconds;

    return {
      ...state,
      timer: {
        ...state.timer,
        paused: true,
        remainingSeconds: remaining,
        endTimestamp: null,
      },
    };
  });
}

export async function addOneMinuteTimer(): Promise<void> {
  await mutateState((state) => {
    const now = Date.now();
    if (state.timer.paused) {
      return {
        ...state,
        timer: {
          ...state.timer,
          durationSeconds: state.timer.durationSeconds + 60,
          remainingSeconds: state.timer.remainingSeconds + 60,
        },
      };
    }

    const baseEnd = Math.max(now, state.timer.endTimestamp ?? now);
    const nextEnd = baseEnd + 60_000;
    return {
      ...state,
      timer: {
        ...state.timer,
        durationSeconds: state.timer.durationSeconds + 60,
        remainingSeconds: Math.ceil((nextEnd - now) / 1000),
        endTimestamp: nextEnd,
      },
    };
  });
}

export async function finishRound(): Promise<void> {
  await mutateState((state) => ({
    ...state,
    phase: 'ROUND_SUMMARY',
    briefingOpen: false,
    timer: {
      ...state.timer,
      paused: true,
      endTimestamp: null,
      remainingSeconds: 0,
    },
  }));
}

export async function updateStageDetails(
  stageId: number,
  patch: Partial<Pick<StageConfig, 'aiUsesSummary' | 'missionCoordinates' | 'objectiveDeliveryLabel' | 'suggestedMinutes'>>
): Promise<void> {
  await mutateState((state) => {
    const nextStages = state.stages.map((s) =>
      s.id === stageId ? { ...s, ...patch } : s
    );
    return {
      ...state,
      stages: nextStages,
    };
  });
}

export async function saveHousesCalibration(houses: HousePosition[]): Promise<void> {
  saveLocalHouses(houses);
  await mutateState((state) => ({
    ...state,
    houses,
  }));
}

export async function resetMatch(keepPlayers = false): Promise<void> {
  await mutateState((state) => {
    const resetPlayers: Record<string, Player> = {};
    if (keepPlayers) {
      for (const [id, p] of Object.entries(state.players)) {
        resetPlayers[id] = {
          ...p,
          houseIndex: 0,
          score: 0,
        };
      }
    }

    const initial = createInitialGameState(state.houses, state.stages);
    return {
      ...initial,
      players: resetPlayers,
    };
  });
}
