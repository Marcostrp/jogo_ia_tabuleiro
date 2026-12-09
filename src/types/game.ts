export type GamePhase = 'LOBBY' | 'ZOOM_AND_BRIEFING' | 'CHALLENGE' | 'ROUND_SUMMARY';

export type MissionType =
  | 'check_and_note'
  | 'structured_text_steps'
  | 'curated_list'
  | 'professional_rewrite'
  | 'media_link'
  | 'final_tool';

export interface HousePosition {
  id: number;
  label: string;
  x: number; // porcentagem 0..100
  y: number; // porcentagem 0..100
}

export interface StageConfig {
  id: number;
  badge: string;
  title: string;
  subtitle: string;
  missionType: MissionType;
  suggestedMinutes: number;
  aiUsesSummary: string;
  missionCoordinates: string;
  objectiveDeliveryLabel: string;
  originalMessage?: string;
  toolOptions?: string[];
  centuryLabels?: string[];
}

export interface Player {
  id: string;
  name: string;
  color: string;
  houseIndex: number;
  score: number;
  joinedAt: number;
}

export interface SubmissionPayload {
  summaryText: string;
  selectedTools?: string[];
  listItems?: string[];
  mediaKind?: 'Imagem' | 'Vídeo';
  mediaUrl?: string;
  toolUsed?: string;
  comparisonNote?: string;
  weeklyUseNote?: string;
}

export interface RoundCompletion {
  playerId: string;
  playerName: string;
  playerColor: string;
  rank: number;
  points: number;
  promptText: string;
  selectedTools?: string[];
  listItems?: string[];
  mediaKind?: 'Imagem' | 'Vídeo';
  mediaUrl?: string;
  toolUsed?: string;
  comparisonNote?: string;
  weeklyUseNote?: string;
  completedAt: number;
}

export interface TimerState {
  durationSeconds: number;
  remainingSeconds: number;
  endTimestamp: number | null;
  paused: boolean;
}

export interface GameEvent {
  id: string;
  type: 'PLAYER_JOINED' | 'ROUND_COMPLETED';
  message: string;
  color: string;
  rank?: number;
  points?: number;
  timestamp: number;
}

export interface GameState {
  phase: GamePhase;
  currentStage: number;
  briefingOpen: boolean;
  players: Record<string, Player>;
  rounds: Record<string, Record<string, RoundCompletion>>;
  stages: StageConfig[];
  houses: HousePosition[];
  timer: TimerState;
  lastEvent: GameEvent | null;
  updatedAt: number;
}
