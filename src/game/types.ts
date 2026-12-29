export const BOARD_SIZE = 9;
export const WALL_GRID_SIZE = 8; // 8x8 internal wall anchor intersections
export const INITIAL_WALLS = 10;

export type Player = 'blue' | 'red';
export type Orientation = 'H' | 'V';
export type GameMode = 'local' | 'ai' | 'daily' | 'tournament_local' | 'tournament_ai';
export type AIDifficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type BoardTheme = 'walnut' | 'obsidian' | 'jungle' | 'ice' | 'lava' | 'galaxy';
export type CameraPreset = 'iso' | 'top' | 'player';
export type InputMode = 'move' | 'wallH' | 'wallV';

export type Screen =
  | 'menu'
  | 'mode_select'
  | 'ai_difficulty'
  | 'playing'
  | 'paused'
  | 'how_to_play'
  | 'winner'
  | 'settings'
  | 'profile'
  | 'daily_challenges'
  | 'tournament_setup'
  | 'tournament_result'
  | 'replays'
  | 'replaying';

export interface Coord {
  row: number;
  col: number;
}

export interface Wall {
  row: number; // 0..7
  col: number; // 0..7
  orientation: Orientation;
  owner: Player;
  placedAtTurn: number;
}

export type GameAction =
  | { type: 'move'; to: Coord }
  | { type: 'wall'; wall: { row: number; col: number; orientation: Orientation } };

export interface HistoryEntry {
  player: Player;
  action: GameAction;
  prevPos: Coord;
  prevWallsLeft: Record<Player, number>;
}

export interface GameState {
  positions: Record<Player, Coord>;
  wallsLeft: Record<Player, number>;
  walls: Wall[];
  turn: Player;
  turnCount: number;
  winner: Player | null;
  lastAction: { player: Player; action: GameAction } | null;
  history: HistoryEntry[];
  startedAt: number;
  endedAt: number | null;
}

export interface GameSettings {
  sfxEnabled: boolean;
  musicEnabled: boolean;
  theme: BoardTheme;
  cameraPreset: CameraPreset;
  showLegalMoves: boolean;
  showPathHint: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  sfxEnabled: true,
  musicEnabled: false,
  theme: 'walnut',
  cameraPreset: 'iso',
  showLegalMoves: true,
  showPathHint: false,
};

export interface WallValidationResult {
  valid: boolean;
  reason?:
    | 'out_of_bounds'
    | 'no_walls_left'
    | 'overlap'
    | 'crossing'
    | 'blocks_blue'
    | 'blocks_red';
}

export interface InitialBoardSetup {
  positions: Record<Player, Coord>;
  wallsLeft: Record<Player, number>;
  walls: Wall[];
  turn?: Player;
}

export interface SmartHint {
  action: GameAction;
  path: Coord[];
  reason: string;
}

export interface RewardSummary {
  matchId: string;
  xpEarned: number;
  coinsEarned: number;
  wonBonusXp: number;
  wonBonusCoins: number;
  leveledUp: boolean;
  newLevel: number;
  newlyUnlockedAchievements: AchievementId[];
  duplicatePrevented: boolean;
}

export type AchievementId =
  | 'first_victory'
  | 'maze_master'
  | 'wall_strategist'
  | 'ai_challenger'
  | 'winning_streak'
  | 'expert_champion';

export interface AvatarOption {
  id: string;
  label: string;
  primary: string;
  accent: string;
}

export interface PlayerProfile {
  name: string;
  avatarId: string;
  xp: number;
  coins: number;
  totalMatches: number;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  wallsPlacedTotal: number;
  unlockedAchievements: AchievementId[];
  rewardedMatchIds: string[];
  dailyCompleted: Record<string, string[]>; // dateKey -> completed challenge ids
  tournamentWins: number;
}

export interface MatchReplay {
  id: string;
  createdAt: number;
  mode: GameMode;
  label: string;
  aiDifficulty?: AIDifficulty;
  winner: Player;
  turnCount: number;
  initialSetup: InitialBoardSetup;
  moves: Array<{ player: Player; action: GameAction }>;
}

export interface DailyChallenge {
  id: string;
  dateKey: string;
  slotIndex: number; // 0, 1, 2
  title: string;
  description: string;
  difficulty: AIDifficulty;
  xpReward: number;
  coinReward: number;
  setup: InitialBoardSetup;
}

export interface TournamentRoundResult {
  roundNumber: number;
  label: string;
  winner: Player;
  moves: number;
  aiDifficulty?: AIDifficulty;
}

export interface TournamentState {
  id: string;
  type: 'local' | 'ai';
  totalRounds: number;
  currentRound: number; // 1-indexed
  scores: Record<Player, number>;
  aiSchedule: AIDifficulty[]; // for AI tournament
  results: TournamentRoundResult[];
  champion: Player | null;
  startedAt: number;
}
