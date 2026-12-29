import { applyAction, START_POS } from './rules';
import { createGameStateFromSetup } from './challenges';
import {
  INITIAL_WALLS,
  type AIDifficulty,
  type GameMode,
  type GameState,
  type InitialBoardSetup,
  type MatchReplay,
} from './types';

export const REPLAYS_STORAGE_KEY = 'maze-master-replays-v2';
const MAX_SAVED_REPLAYS = 12;

export function createDefaultInitialSetup(): InitialBoardSetup {
  return {
    positions: {
      blue: { ...START_POS.blue },
      red: { ...START_POS.red },
    },
    wallsLeft: {
      blue: INITIAL_WALLS,
      red: INITIAL_WALLS,
    },
    walls: [],
    turn: 'blue',
  };
}

export function buildReplayFromGameState(
  id: string,
  state: GameState,
  mode: GameMode,
  initialSetup: InitialBoardSetup,
  aiDifficulty?: AIDifficulty,
  customLabel?: string,
  now: number = Date.now(),
): MatchReplay {
  const modeLabel =
    customLabel ??
    (mode === 'local'
      ? 'Local 2 Player'
      : mode === 'ai'
        ? `vs ${aiDifficulty ? aiDifficulty.charAt(0).toUpperCase() + aiDifficulty.slice(1) : ''} AI`
        : mode === 'daily'
          ? 'Daily Challenge'
          : mode === 'tournament_local'
            ? 'Local Tournament'
            : 'AI Tournament');

  return {
    id,
    createdAt: now,
    mode,
    label: modeLabel,
    aiDifficulty,
    winner: state.winner ?? 'blue',
    turnCount: state.history.length,
    initialSetup: {
      positions: {
        blue: { ...initialSetup.positions.blue },
        red: { ...initialSetup.positions.red },
      },
      wallsLeft: { ...initialSetup.wallsLeft },
      walls: initialSetup.walls.map((w) => ({ ...w })),
      turn: initialSetup.turn ?? 'blue',
    },
    moves: state.history.map((h) => ({
      player: h.player,
      action:
        h.action.type === 'move'
          ? { type: 'move', to: { ...h.action.to } }
          : { type: 'wall', wall: { ...h.action.wall } },
    })),
  };
}

/**
 * Reconstructs exact GameState at step index (0 = initial board, moves.length = final board).
 */
export function getReplayStateAtStep(replay: MatchReplay, stepIndex: number): GameState {
  let state = createGameStateFromSetup(replay.initialSetup, replay.createdAt);
  const clamped = Math.max(0, Math.min(stepIndex, replay.moves.length));
  for (let i = 0; i < clamped; i++) {
    const res = applyAction(state, replay.moves[i].action, replay.createdAt + (i + 1) * 1000);
    if (res.ok) {
      state = res.nextState;
    } else {
      break;
    }
  }
  return state;
}

const VALID_MODES = new Set<GameMode>([
  'local',
  'ai',
  'daily',
  'tournament_local',
  'tournament_ai',
]);
const VALID_DIFFS = new Set<AIDifficulty>(['easy', 'medium', 'hard', 'expert']);

function isValidPlayer(v: unknown): v is 'blue' | 'red' {
  return v === 'blue' || v === 'red';
}

function isValidIntInRange(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
}

function isValidCoord(v: unknown): v is { row: number; col: number } {
  if (!v || typeof v !== 'object') return false;
  const c = v as { row?: unknown; col?: unknown };
  return isValidIntInRange(c.row, 0, 8) && isValidIntInRange(c.col, 0, 8);
}

function isValidWallObj(v: unknown): v is { row: number; col: number; orientation: 'H' | 'V' } {
  if (!v || typeof v !== 'object') return false;
  const w = v as { row?: unknown; col?: unknown; orientation?: unknown };
  return (
    isValidIntInRange(w.row, 0, 7) &&
    isValidIntInRange(w.col, 0, 7) &&
    (w.orientation === 'H' || w.orientation === 'V')
  );
}

export function isValidReplay(raw: unknown): raw is MatchReplay {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return false;
  const r = raw as Partial<MatchReplay>;
  if (typeof r.id !== 'string' || r.id.length === 0) return false;
  if (typeof r.createdAt !== 'number' || !Number.isFinite(r.createdAt)) return false;
  if (typeof r.mode !== 'string' || !VALID_MODES.has(r.mode as GameMode)) return false;
  if (typeof r.label !== 'string') return false;
  if (!isValidPlayer(r.winner)) return false;
  if (r.aiDifficulty !== undefined && !VALID_DIFFS.has(r.aiDifficulty)) return false;
  if (!r.initialSetup || typeof r.initialSetup !== 'object') return false;
  const setup = r.initialSetup;
  if (!setup.positions || !isValidCoord(setup.positions.blue) || !isValidCoord(setup.positions.red)) {
    return false;
  }
  if (
    !setup.wallsLeft ||
    !isValidIntInRange(setup.wallsLeft.blue, 0, 10) ||
    !isValidIntInRange(setup.wallsLeft.red, 0, 10)
  ) {
    return false;
  }
  if (!Array.isArray(setup.walls)) return false;
  for (const w of setup.walls) {
    if (!isValidWallObj(w) || !isValidPlayer((w as { owner?: unknown }).owner)) return false;
  }
  if (setup.turn !== undefined && !isValidPlayer(setup.turn)) return false;
  if (!Array.isArray(r.moves)) return false;
  for (const m of r.moves) {
    if (!m || typeof m !== 'object' || !isValidPlayer(m.player) || !m.action || typeof m.action !== 'object') {
      return false;
    }
    if (m.action.type === 'move') {
      if (!isValidCoord(m.action.to)) return false;
    } else if (m.action.type === 'wall') {
      if (!isValidWallObj(m.action.wall)) return false;
    } else {
      return false;
    }
  }
  return true;
}

export function sanitizeReplays(raw: unknown): MatchReplay[] {
  if (!Array.isArray(raw)) return [];
  const valid: MatchReplay[] = [];
  for (const item of raw) {
    if (isValidReplay(item)) {
      valid.push({
        ...item,
        turnCount:
          typeof item.turnCount === 'number' && Number.isFinite(item.turnCount) && item.turnCount >= 0
            ? Math.floor(item.turnCount)
            : item.moves.length,
      });
    }
    if (valid.length >= MAX_SAVED_REPLAYS) break;
  }
  return valid;
}

export function loadReplays(): MatchReplay[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(REPLAYS_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeReplays(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveReplays(replays: MatchReplay[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(REPLAYS_STORAGE_KEY, JSON.stringify(replays.slice(0, MAX_SAVED_REPLAYS)));
  } catch {
    // Ignore storage quota errors
  }
}

export function prependReplay(existing: MatchReplay[], replay: MatchReplay): MatchReplay[] {
  const deduped = existing.filter((r) => r.id !== replay.id);
  return [replay, ...deduped].slice(0, MAX_SAVED_REPLAYS);
}
