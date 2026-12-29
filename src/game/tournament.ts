import type { AIDifficulty, Player, TournamentState } from './types';

export function createLocalTournament(
  totalRounds: 3 | 5 = 3,
  now: number = Date.now(),
): TournamentState {
  return {
    id: `t-local-${now}`,
    type: 'local',
    totalRounds,
    currentRound: 1,
    scores: { blue: 0, red: 0 },
    aiSchedule: [],
    results: [],
    champion: null,
    startedAt: now,
  };
}

export function createAITournament(
  totalRounds: 3 | 4 = 3,
  now: number = Date.now(),
): TournamentState {
  const aiSchedule: AIDifficulty[] =
    totalRounds === 4
      ? ['easy', 'medium', 'hard', 'expert']
      : ['easy', 'medium', 'hard'];
  return {
    id: `t-ai-${now}`,
    type: 'ai',
    totalRounds,
    currentRound: 1,
    scores: { blue: 0, red: 0 },
    aiSchedule,
    results: [],
    champion: null,
    startedAt: now,
  };
}

export function getTournamentRoundDifficulty(t: TournamentState): AIDifficulty | undefined {
  if (t.type !== 'ai') return undefined;
  return t.aiSchedule[Math.min(t.currentRound - 1, t.aiSchedule.length - 1)];
}

export function recordTournamentRound(
  t: TournamentState,
  winner: Player,
  moves: number,
): TournamentState {
  if (t.champion !== null) return t;

  const scores = {
    blue: t.scores.blue + (winner === 'blue' ? 1 : 0),
    red: t.scores.red + (winner === 'red' ? 1 : 0),
  };

  const diff = getTournamentRoundDifficulty(t);
  const label =
    t.type === 'ai' && diff
      ? `Round ${t.currentRound} vs ${diff.charAt(0).toUpperCase() + diff.slice(1)} AI`
      : `Round ${t.currentRound}`;

  const results = [
    ...t.results,
    {
      roundNumber: t.currentRound,
      label,
      winner,
      moves,
      aiDifficulty: diff,
    },
  ];

  // For Local best-of series: clinch early if majority reached
  let champion: Player | null = null;
  if (t.type === 'local') {
    const needed = Math.floor(t.totalRounds / 2) + 1;
    if (scores.blue >= needed) champion = 'blue';
    else if (scores.red >= needed) champion = 'red';
  } else {
    // AI gauntlet plays all rounds; highest score wins (ties break to challenger if equal or last round won)
    if (t.currentRound >= t.totalRounds) {
      champion = scores.blue >= scores.red ? 'blue' : 'red';
    }
  }

  return {
    ...t,
    scores,
    results,
    currentRound: champion ? t.currentRound : t.currentRound + 1,
    champion,
  };
}

export const TOURNAMENT_STORAGE_KEY = 'maze-master-tournament-v2';

const VALID_DIFFS = new Set<AIDifficulty>(['easy', 'medium', 'hard', 'expert']);

function isValidPlayer(v: unknown): v is Player {
  return v === 'blue' || v === 'red';
}

export function validateTournamentState(raw: unknown): TournamentState | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const t = raw as Partial<TournamentState>;
  if (typeof t.id !== 'string' || t.id.length === 0) return null;
  if (t.type !== 'local' && t.type !== 'ai') return null;
  if (
    typeof t.totalRounds !== 'number' ||
    !Number.isInteger(t.totalRounds) ||
    t.totalRounds < 1 ||
    t.totalRounds > 9
  ) {
    return null;
  }
  if (
    typeof t.currentRound !== 'number' ||
    !Number.isInteger(t.currentRound) ||
    t.currentRound < 1 ||
    t.currentRound > t.totalRounds
  ) {
    return null;
  }
  if (
    !t.scores ||
    typeof t.scores.blue !== 'number' ||
    !Number.isInteger(t.scores.blue) ||
    t.scores.blue < 0 ||
    typeof t.scores.red !== 'number' ||
    !Number.isInteger(t.scores.red) ||
    t.scores.red < 0
  ) {
    return null;
  }
  if (!Array.isArray(t.aiSchedule)) return null;
  if (t.type === 'ai' && (t.aiSchedule.length === 0 || !t.aiSchedule.every((d) => VALID_DIFFS.has(d)))) {
    return null;
  }
  if (!Array.isArray(t.results)) return null;
  for (const r of t.results) {
    if (
      !r ||
      typeof r !== 'object' ||
      typeof r.roundNumber !== 'number' ||
      !Number.isInteger(r.roundNumber) ||
      r.roundNumber < 1 ||
      typeof r.label !== 'string' ||
      !isValidPlayer(r.winner) ||
      typeof r.moves !== 'number' ||
      !Number.isFinite(r.moves) ||
      r.moves < 0 ||
      (r.aiDifficulty !== undefined && !VALID_DIFFS.has(r.aiDifficulty))
    ) {
      return null;
    }
  }
  if (t.champion !== null && !isValidPlayer(t.champion)) return null;
  if (typeof t.startedAt !== 'number' || !Number.isFinite(t.startedAt)) return null;

  // Keep only active in-progress tournaments for resume safety
  if (t.champion !== null) return null;

  return {
    id: t.id,
    type: t.type,
    totalRounds: t.totalRounds,
    currentRound: t.currentRound,
    scores: { blue: t.scores.blue, red: t.scores.red },
    aiSchedule: t.type === 'ai' ? [...t.aiSchedule] : [],
    results: t.results.map((r) => ({ ...r })),
    champion: null,
    startedAt: t.startedAt,
  };
}

export function loadTournament(): TournamentState | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(TOURNAMENT_STORAGE_KEY);
    if (!raw) return null;
    return validateTournamentState(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveTournament(t: TournamentState | null): void {
  if (typeof localStorage === 'undefined') return;
  try {
    if (!t || t.champion !== null) {
      localStorage.removeItem(TOURNAMENT_STORAGE_KEY);
    } else {
      localStorage.setItem(TOURNAMENT_STORAGE_KEY, JSON.stringify(t));
    }
  } catch {
    // Ignore storage quota errors safely
  }
}

export function clearSavedTournament(): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(TOURNAMENT_STORAGE_KEY);
  } catch {
    // Ignore storage errors safely
  }
}
