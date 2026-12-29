import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROFILE_STORAGE_KEY,
  createDefaultProfile,
  getLevelInfo,
  getWinPercentage,
  loadProfile,
  sanitizePlayerName,
  sanitizeProfile,
} from './progression';
import {
  REPLAYS_STORAGE_KEY,
  buildReplayFromGameState,
  createDefaultInitialSetup,
  loadReplays,
  sanitizeReplays,
} from './replay';
import {
  TOURNAMENT_STORAGE_KEY,
  clearSavedTournament,
  createAITournament,
  loadTournament,
  recordTournamentRound,
  saveTournament,
  validateTournamentState,
} from './tournament';
import { createGameStateFromSetup, getDailyChallenges } from './challenges';
import { computeSmartHint } from './hint';
import { applyAction, createInitialGameState, undoLastTurn } from './rules';
import type { GameState } from './types';

function installMockLocalStorage(initial: Record<string, string> = {}) {
  const store = new Map<string, string>(Object.entries(initial));
  const mock: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mock;
  return { store, mock };
}

test('winner state keeps undo guard invariant intact and history-based walls used matches daily challenges', () => {
  const ch = getDailyChallenges('2026-12-28')[2]; // Endgame Sprint starts with < 10 walls
  assert.ok(ch.setup.wallsLeft.blue < 10, 'Expected daily challenge with fewer than 10 starting walls');

  let state = createGameStateFromSetup(ch.setup, 0);
  const res = applyAction(state, { type: 'wall', wall: { row: 3, col: 0, orientation: 'H' } }, 100);
  assert.equal(res.ok, true);
  state = res.nextState;

  const blueWallsUsed = state.history.filter(
    (h) => h.player === 'blue' && h.action.type === 'wall',
  ).length;
  const redWallsUsed = state.history.filter(
    (h) => h.player === 'red' && h.action.type === 'wall',
  ).length;
  assert.equal(blueWallsUsed, 1);
  assert.equal(redWallsUsed, 0);

  // Confirm undo guard expression blocks undo once winner is non-null
  const wonState: GameState = { ...state, winner: 'blue', endedAt: 200 };
  const canUndo = (s: GameState) => s.winner === null && s.history.length > 0;
  assert.equal(canUndo(state), true);
  assert.equal(canUndo(wonState), false);
  // App updater invariant: prev.winner !== null ? prev : undoLastTurn(prev, 1)
  const guarded = wonState.winner !== null ? wonState : undoLastTurn(wonState, 1);
  assert.equal(guarded.winner, 'blue');
});

test('computeSmartHint safely handles malformed and null states without throwing', () => {
  assert.equal(computeSmartHint(null as unknown as GameState), null);
  assert.equal(computeSmartHint({} as unknown as GameState), null);
  assert.equal(
    computeSmartHint({
      ...createInitialGameState(0),
      turn: 'invalid' as unknown as 'blue',
    }),
    null,
  );
  assert.equal(
    computeSmartHint({
      ...createInitialGameState(0),
      positions: null as unknown as GameState['positions'],
    }),
    null,
  );
  const finished: GameState = { ...createInitialGameState(0), winner: 'blue' };
  assert.equal(computeSmartHint(finished), null);
});

test('sanitizeProfile and loadProfile recover safely from corrupted/NaN values without losing valid data', () => {
  assert.equal(sanitizePlayerName('   '), 'Challenger');
  assert.equal(sanitizePlayerName('  Alex  '), 'Alex');
  assert.equal(sanitizePlayerName('   ', 'SavedName'), 'SavedName');
  assert.equal(sanitizePlayerName('ABCDEFGHIJKLMNOPQRSTUVWXYZ').length, 18);

  const sanitized = sanitizeProfile({
    name: '   ',
    avatarId: 'nonexistent',
    xp: 'corrupted',
    coins: -50,
    totalMatches: 2,
    wins: 4,
    losses: 1,
    currentStreak: 3,
    bestStreak: 1,
    wallsPlacedTotal: Number.NaN,
    unlockedAchievements: ['first_victory', 'fake_badge', 42],
    rewardedMatchIds: ['m1', '', null],
    dailyCompleted: { '2026-12-28': ['d1', 'd1', 123] },
    tournamentWins: Infinity,
  });

  assert.equal(sanitized.name, 'Challenger');
  assert.equal(sanitized.avatarId, 'crown');
  assert.equal(sanitized.xp, 0);
  assert.equal(sanitized.coins, 0);
  assert.equal(sanitized.totalMatches, 5); // >= wins + losses
  assert.equal(sanitized.bestStreak, 3); // >= currentStreak
  assert.equal(sanitized.wallsPlacedTotal, 0);
  assert.deepEqual(sanitized.unlockedAchievements, ['first_victory']);
  assert.deepEqual(sanitized.rewardedMatchIds, ['m1']);
  assert.deepEqual(sanitized.dailyCompleted, { '2026-12-28': ['d1'] });
  assert.equal(sanitized.tournamentWins, 0);
  assert.equal(Number.isNaN(getWinPercentage(sanitized)), false);
  assert.equal(getLevelInfo(Number.NaN).level, 1);

  // Corrupted JSON falls back cleanly; valid saved profile is preserved
  const { store } = installMockLocalStorage({ [PROFILE_STORAGE_KEY]: '{broken-json' });
  assert.deepEqual(loadProfile(), createDefaultProfile());

  const valid = { ...createDefaultProfile(), name: 'Maya', xp: 210, coins: 350, wins: 3, losses: 1, totalMatches: 4 };
  store.set(PROFILE_STORAGE_KEY, JSON.stringify(valid));
  const reloaded = loadProfile();
  assert.equal(reloaded.name, 'Maya');
  assert.equal(reloaded.xp, 210);
  assert.equal(reloaded.coins, 350);
  assert.equal(reloaded.wins, 3);
  assert.equal(getWinPercentage(reloaded), 75);
});

test('sanitizeReplays and loadReplays filter malformed records and keep valid replays', () => {
  const s = createInitialGameState(0);
  const moved = applyAction(s, { type: 'move', to: { row: 7, col: 4 } }, 100);
  assert.equal(moved.ok, true);
  const validReplay = buildReplayFromGameState(
    'rep-valid',
    moved.nextState,
    'local',
    createDefaultInitialSetup(),
    undefined,
    undefined,
    1000,
  );

  const mixed = [
    null,
    'bad',
    { id: 'broken-1', winner: 'purple' },
    { ...validReplay, id: 'bad-moves', moves: [{ player: 'blue', action: { type: 'move', to: { row: 99, col: 0 } } }] },
    validReplay,
  ];
  const filtered = sanitizeReplays(mixed);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'rep-valid');

  const { store } = installMockLocalStorage({ [REPLAYS_STORAGE_KEY]: '{not-json' });
  assert.deepEqual(loadReplays(), []);
  store.set(REPLAYS_STORAGE_KEY, JSON.stringify(mixed));
  assert.equal(loadReplays().length, 1);
});

test('tournament persistence uses additive key, validates restored state, and preserves 2-2 AI tie rule', () => {
  const { store } = installMockLocalStorage({
    'maze-master-settings-v1': '{"theme":"walnut"}',
    [PROFILE_STORAGE_KEY]: JSON.stringify(createDefaultProfile()),
    [REPLAYS_STORAGE_KEY]: '[]',
  });

  // In-progress AI Gauntlet saves & restores cleanly
  let t = createAITournament(4, 1234);
  t = recordTournamentRound(t, 'blue', 14);
  t = recordTournamentRound(t, 'red', 18);
  assert.equal(t.currentRound, 3);
  assert.deepEqual(t.scores, { blue: 1, red: 1 });
  assert.equal(t.champion, null);

  saveTournament(t);
  assert.equal(TOURNAMENT_STORAGE_KEY, 'maze-master-tournament-v2');
  assert.ok(store.has(TOURNAMENT_STORAGE_KEY));
  // Existing keys remain completely untouched
  assert.equal(store.get('maze-master-settings-v1'), '{"theme":"walnut"}');
  assert.equal(store.get(REPLAYS_STORAGE_KEY), '[]');

  const restored = loadTournament();
  assert.deepEqual(restored, t);

  // Corrupted or out-of-range tournament state rejected safely
  assert.equal(validateTournamentState('{bad'), null);
  assert.equal(validateTournamentState({ ...t, currentRound: 99 }), null);
  assert.equal(validateTournamentState({ ...t, scores: { blue: -1, red: 0 } }), null);

  // Existing 2-2 AI Gauntlet tie-break rule is preserved (Blue wins 2-2 tie)
  t = recordTournamentRound(t, 'blue', 20);
  t = recordTournamentRound(t, 'red', 22);
  assert.deepEqual(t.scores, { blue: 2, red: 2 });
  assert.equal(t.champion, 'blue');

  // Completed tournaments are not kept as resumable in-progress saves
  saveTournament(t);
  assert.equal(loadTournament(), null);
  clearSavedTournament();
  assert.equal(store.has(TOURNAMENT_STORAGE_KEY), false);
});
