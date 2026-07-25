export type GameMode = 'VS_AI' | 'PVP' | 'AI_VS_AI';

export type GameState = 
  | 'WaitingForPlayers'
  | 'Player1Turn'
  | 'Player2Turn'
  | 'Dropping'
  | 'Guessing'
  | 'RoundSettlement'
  | 'GameOver'
  // Internal state machine aliases
  | 'LOBBY'
  | 'WAITING_FOR_PLAYER'
  | 'ROUND_START'
  | 'WAITING_FOR_DECISIONS'
  | 'STEP_RESOLVED'
  | 'ROUND_SETTLEMENT'
  | 'GAME_OVER';

export type PlayerRole = 'DROPPER' | 'GUESSER';

export type DropperAction = 'DROP' | 'DONT_DROP';
export type GuesserAction = 'OPEN_EYES' | 'SKIP';

export type SettlementRule = 'CAUGHT_IN_ACT' | 'DROPPER_BLUFF' | 'GUESSER_LATE' | 'NONE';

export interface SettlementDetail {
  triggeredBy: 'OPEN_EYES' | 'MAX_STEP' | null;
  ruleApplied: SettlementRule;
  damageToGuesser: number;
  damageToDropper: number;
  handkerchiefPos: number | null;
  eyeOpenPos: number;
  distance: number;
  description: string;
}

export interface StepResult {
  stepNumber: number;
  dropperAction: DropperAction;
  guesserAction: GuesserAction;
  handkerchiefPosAtStart: number | null;
  handkerchiefPosAtEnd: number | null;
  settlement: SettlementDetail | null;
}

export interface PlayerInfo {
  id: string;
  name: string;
  avatar: string;
  hp: number;
  maxHp: number;
  isAi: boolean;
  role: PlayerRole;
  connected: boolean;
  isReady: boolean;
  socketId: string;
}

export interface RoomState {
  id: string;
  mode: GameMode;
  state: GameState;
  fsmState: 'WaitingForPlayers' | 'Player1Turn' | 'Player2Turn' | 'Dropping' | 'Guessing' | 'RoundSettlement' | 'GameOver';
  maxHp: number;
  currentRound: number;
  currentStep: number;
  handkerchiefPos: number | null;
  players: Record<string, PlayerInfo>;
  guesserId: string;
  dropperId: string;
  currentStepDecisions: {
    dropperAction?: DropperAction;
    guesserAction?: GuesserAction;
  };
  lastStepResult: StepResult | null;
  stepHistory: StepResult[];
  logs: { id: string; time: string; text: string; type: 'info' | 'action' | 'damage' | 'system' }[];
  winnerId: string | null;
  aiVsAiSpeed: number; // in ms
}

// Socket event payloads
export interface CreateRoomPayload {
  playerName: string;
  mode: GameMode;
  playerRolePreference?: PlayerRole;
  maxHp?: number;
}

export interface JoinRoomPayload {
  roomId: string;
  playerName: string;
}

export interface SubmitDecisionPayload {
  roomId: string;
  action: DropperAction | GuesserAction;
}

export interface AiVsAiStartPayload {
  maxHp?: number;
  speedMs?: number;
}

