import assert from 'node:assert/strict';
import test from 'node:test';
import { chooseAIMoveWithStats } from './ai';
import {
  LEARNING_SCHEMA_VERSION,
  LEARNING_STORAGE_KEY,
  MAX_DEDUP_KEYS,
  MAX_RECENT_DECISIONS,
  MAX_WALL_HEATMAP_SLOTS,
  analyzeHumanStrategy,
  createEmptyLearningMemory,
  finalizeHumanMatch,
  isObservableHumanTurn,
  loadHumanLearning,
  recordHumanDecision,
  resetHumanLearning,
  rollbackHumanDecisions,
  sanitizeLearningMemory,
  saveHumanLearning,
  type HumanLearningMemory,
} from './humanLearning';
import { PROFILE_STORAGE_KEY, createDefaultProfile } from './progression';
import { REPLAYS_STORAGE_KEY } from './replay';
import { TOURNAMENT_STORAGE_KEY } from './tournament';
import { applyAction, createInitialGameState, getLegalMoves, isActionLegal } from './rules';
import type { AIDifficulty, GameState } from './types';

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
      return store.has(key) ? (store.get(key) as string) : null;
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
  return { store };
}

function buildFlankAndWallMemory(diff: AIDifficulty): HumanLearningMemory {
  let mem = createEmptyLearningMemory();
  // Simulate 4 matches of a left-flank human who prefers horizontal offensive walls and jumps
  for (let m = 0; m < 4; m++) {
    const matchId = `m_${diff}_${m}`;
    // 5 left-flank pawn moves per match
    for (let step = 0; step < 5; step++) {
      const fromRow = 8 - step;
      const fromCol = Math.max(0, 2 - Math.min(step, 1));
      const toRow = fromRow - 1;
      const toCol = fromCol === 0 ? 0 : fromCol - 1;
      const s: GameState = {
        ...createInitialGameState(1),
        turn: 'blue',
        turnCount: step * 2,
        positions: { blue: { row: fromRow, col: fromCol }, red: { row: 0, col: 7 } },
        wallsLeft: { blue: 6, red: 6 },
      };
      mem = recordHumanDecision(mem, {
        matchId,
        gameMode: 'ai',
        difficulty: diff,
        stateBefore: s,
        player: 'blue',
        action: { type: 'move', to: { row: toRow, col: toCol } },
      });
    }
    // 2 horizontal walls on the left/mid lane per match
    for (let w = 0; w < 2; w++) {
      const s: GameState = {
        ...createInitialGameState(1),
        turn: 'blue',
        turnCount: 12 + w * 2,
        positions: { blue: { row: 4, col: 1 }, red: { row: 1, col: 4 } },
        wallsLeft: { blue: 5 - w, red: 5 },
      };
      mem = recordHumanDecision(mem, {
        matchId,
        gameMode: 'ai',
        difficulty: diff,
        stateBefore: s,
        player: 'blue',
        action: { type: 'wall', wall: { row: 2 + w, col: 3, orientation: 'H' } },
      });
    }
    mem = finalizeHumanMatch(mem, {
      matchId,
      gameMode: 'ai',
      difficulty: diff,
      winner: m < 3 ? 'blue' : 'red',
    });
  }
  return mem;
}

test('human learning: observes only human turns in AI modes and rejects AI / Local 2P moves', () => {
  assert.equal(isObservableHumanTurn('ai', 'blue'), true);
  assert.equal(isObservableHumanTurn('daily', 'blue'), true);
  assert.equal(isObservableHumanTurn('tournament_ai', 'blue'), true);
  assert.equal(isObservableHumanTurn('ai', 'red'), false);
  assert.equal(isObservableHumanTurn('daily', 'red'), false);
  assert.equal(isObservableHumanTurn('tournament_ai', 'red'), false);
  assert.equal(isObservableHumanTurn('local', 'blue'), false);
  assert.equal(isObservableHumanTurn('local', 'red'), false);
  assert.equal(isObservableHumanTurn('tournament_local', 'blue'), false);

  let mem = createEmptyLearningMemory();
  const base = createInitialGameState(1);

  // Attempt recording AI move (Red), Local 2P move (Blue), and Tournament Local move
  mem = recordHumanDecision(mem, {
    matchId: 'm1',
    gameMode: 'ai',
    difficulty: 'medium',
    stateBefore: { ...base, turn: 'red' },
    player: 'red',
    action: { type: 'move', to: { row: 1, col: 4 } },
  });
  mem = recordHumanDecision(mem, {
    matchId: 'm2',
    gameMode: 'local',
    difficulty: 'medium',
    stateBefore: base,
    player: 'blue',
    action: { type: 'move', to: { row: 7, col: 4 } },
  });
  mem = recordHumanDecision(mem, {
    matchId: 'm3',
    gameMode: 'tournament_local',
    difficulty: 'hard',
    stateBefore: base,
    player: 'blue',
    action: { type: 'move', to: { row: 7, col: 4 } },
  });
  assert.equal(mem.totalHumanMoves, 0);
  assert.equal(mem.recentDecisions.length, 0);

  // Valid human Blue move in AI mode IS recorded
  mem = recordHumanDecision(mem, {
    matchId: 'm4',
    gameMode: 'ai',
    difficulty: 'hard',
    stateBefore: base,
    player: 'blue',
    action: { type: 'move', to: { row: 7, col: 4 } },
  });
  assert.equal(mem.totalHumanMoves, 1);
  assert.equal(mem.byDifficulty.hard.movesObserved, 1);
  assert.equal(mem.byDifficulty.easy.movesObserved, 0);
});

test('human learning: prevents duplicate observations, supports undo rollback, and deduplicates match outcomes', () => {
  let mem = createEmptyLearningMemory();
  const base = createInitialGameState(1);

  // Record same move twice with identical matchId + turnCount + player
  mem = recordHumanDecision(mem, {
    matchId: 'dup1',
    gameMode: 'ai',
    difficulty: 'expert',
    stateBefore: base,
    player: 'blue',
    action: { type: 'move', to: { row: 7, col: 4 } },
  });
  const afterDup = recordHumanDecision(mem, {
    matchId: 'dup1',
    gameMode: 'ai',
    difficulty: 'expert',
    stateBefore: base,
    player: 'blue',
    action: { type: 'move', to: { row: 7, col: 4 } },
  });
  assert.equal(afterDup, mem);
  assert.equal(mem.totalHumanMoves, 1);

  // Roll back turnCount >= 0 removes the undone observation
  const rolled = rollbackHumanDecisions(mem, 'dup1', 0);
  assert.equal(rolled.totalHumanMoves, 0);
  assert.equal(rolled.byDifficulty.expert.movesObserved, 0);
  assert.equal(rolled.recentDecisions.length, 0);

  // Match outcome finalization is idempotent
  mem = finalizeHumanMatch(mem, { matchId: 'dup1', gameMode: 'ai', difficulty: 'expert', winner: 'blue' });
  mem = finalizeHumanMatch(mem, { matchId: 'dup1', gameMode: 'ai', difficulty: 'expert', winner: 'blue' });
  assert.equal(mem.totalMatches, 1);
  assert.equal(mem.global.wins, 1);
});

test('human learning: detects flank, wall orientation, mistakes, zero-wall habits, and outcome-linked strategies', () => {
  let mem = buildFlankAndWallMemory('hard');

  // Add a zero-wall mistake + missed immediate win to confirm mistake detection
  const mistakeState: GameState = {
    ...createInitialGameState(1),
    turn: 'blue',
    turnCount: 40,
    positions: { blue: { row: 1, col: 2 }, red: { row: 5, col: 6 } },
    wallsLeft: { blue: 0, red: 0 },
  };
  mem = recordHumanDecision(mem, {
    matchId: 'm_mistake',
    gameMode: 'ai',
    difficulty: 'hard',
    stateBefore: mistakeState,
    player: 'blue',
    action: { type: 'move', to: { row: 1, col: 1 } }, // missed winning move (0,2)!
  });

  const insights = analyzeHumanStrategy(mem, 'hard');
  assert.equal(insights.active, true);
  assert.ok(insights.confidence > 0.3);
  assert.equal(insights.preferredSide, 'left');
  assert.ok(insights.horizontalWallBias > 0.5, `Expected H wall bias > 0.5, got ${insights.horizontalWallBias}`);
  assert.ok(insights.wallUsageRate > 0.2);
  assert.ok(insights.effectiveStrategies.includes('left_flank'));
  assert.ok(mem.global.tactics.missedImmediateWin >= 1);
  assert.ok(mem.global.zeroWall.mistakes >= 1);
  // Ensure no PII fields exist anywhere in serialized learning memory
  const serialized = JSON.stringify(mem);
  assert.equal(serialized.includes('name'), false);
  assert.equal(serialized.includes('email'), false);
});

test('human learning: persists across restarts, recovers from corruption, stays bounded, and resets cleanly without touching profile/replays/tournament', () => {
  const { store } = installMockLocalStorage({
    [PROFILE_STORAGE_KEY]: JSON.stringify(createDefaultProfile()),
    [REPLAYS_STORAGE_KEY]: '[{"id":"r1"}]',
    [TOURNAMENT_STORAGE_KEY]: '{"id":"t1"}',
  });

  const mem = buildFlankAndWallMemory('medium');
  saveHumanLearning(mem);
  assert.ok(store.has(LEARNING_STORAGE_KEY));

  // Simulated restart reload
  const loaded = loadHumanLearning();
  assert.equal(loaded.version, LEARNING_SCHEMA_VERSION);
  assert.equal(loaded.totalMatches, 4);
  assert.equal(loaded.global.wallHeatmapH.length, MAX_WALL_HEATMAP_SLOTS);
  assert.equal(loaded.global.wallHeatmapV.length, MAX_WALL_HEATMAP_SLOTS);

  // Corrupted JSON and wrong version recover safely
  store.set(LEARNING_STORAGE_KEY, '{broken-json');
  assert.equal(loadHumanLearning().totalHumanMoves, 0);
  store.set(LEARNING_STORAGE_KEY, JSON.stringify({ version: 999, totalHumanMoves: 42 }));
  assert.equal(loadHumanLearning().totalHumanMoves, 0);

  // Bounded arrays enforced by sanitizeLearningMemory
  const oversized = createEmptyLearningMemory();
  for (let i = 0; i < MAX_DEDUP_KEYS + 100; i++) {
    oversized.seenKeys.push(`k_${i}`);
  }
  for (let i = 0; i < MAX_RECENT_DECISIONS + 80; i++) {
    oversized.recentDecisions.push({
      key: `m:t${i}:blue`,
      matchId: 'm',
      turnCount: i,
      difficulty: 'easy',
      actionType: 'move',
      fromRow: 5,
      fromCol: 4,
      toRow: 4,
      toCol: 4,
      wallsLeft: 5,
      oppWallsLeft: 5,
      myDist: 5,
      oppDist: 5,
      legalMoveCount: 4,
      isZeroWallEndgame: false,
      createdThreat: false,
      avoidedThreat: false,
      missedTacticalWin: false,
      allowedImmediateLoss: false,
      repeatedMove: false,
      distDelta: -1,
    });
  }
  const bounded = sanitizeLearningMemory(oversized);
  assert.equal(bounded.seenKeys.length, MAX_DEDUP_KEYS);
  assert.equal(bounded.recentDecisions.length, MAX_RECENT_DECISIONS);

  // Reset clears ONLY learning key; profile, replays, and tournament remain intact
  saveHumanLearning(mem);
  const cleared = resetHumanLearning();
  assert.equal(cleared.totalHumanMoves, 0);
  assert.equal(store.has(LEARNING_STORAGE_KEY), false);
  assert.ok(store.has(PROFILE_STORAGE_KEY));
  assert.equal(store.get(REPLAYS_STORAGE_KEY), '[{"id":"r1"}]');
  assert.equal(store.get(TOURNAMENT_STORAGE_KEY), '{"id":"t1"}');
});

test('human learning: all four AI modes remain legal, protect wins/losses, stay responsive, and keep zero-wall safety with learning enabled', () => {
  const diffs: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];

  for (const diff of diffs) {
    const mem = buildFlankAndWallMemory(diff);
    const insights = analyzeHumanStrategy(mem, diff);
    assert.equal(insights.active, true);

    // 1. Immediate winning move protection (learning must NEVER override 1-move win)
    const winState: GameState = {
      ...createInitialGameState(1),
      turn: 'red',
      positions: { blue: { row: 2, col: 1 }, red: { row: 7, col: 6 } },
      wallsLeft: { blue: 4, red: 4 },
    };
    const winRes = chooseAIMoveWithStats(winState, diff, () => 0.1, { learning: insights });
    assert.deepEqual(winRes.action, { type: 'move', to: { row: 8, col: 6 } });

    // 2. Immediate loss prevention
    const threatState: GameState = {
      ...createInitialGameState(1),
      turn: 'red',
      positions: { blue: { row: 1, col: 2 }, red: { row: 4, col: 4 } },
      wallsLeft: { blue: 0, red: 2 },
    };
    const threatRes = chooseAIMoveWithStats(threatState, diff, () => 0.1, { learning: insights });
    assert.ok(threatRes.action !== null && threatRes.action.type === 'wall');
    assert.equal(isActionLegal(threatState, threatRes.action, 'red'), true);
    const afterThreat = applyAction(threatState, threatRes.action).nextState;
    assert.equal(getLegalMoves(afterThreat, 'blue').some((m) => m.row === 0), false);

    // 3. Zero-wall endgame safety (no wall attempt, goal-directed legal move)
    const zwState: GameState = {
      ...createInitialGameState(1),
      turn: 'red',
      positions: { blue: { row: 5, col: 1 }, red: { row: 3, col: 4 } },
      wallsLeft: { blue: 0, red: 0 },
    };
    const zwRes = chooseAIMoveWithStats(zwState, diff, () => 0.5, { learning: insights });
    assert.ok(zwRes.action !== null && zwRes.action.type === 'move');
    assert.equal(isActionLegal(zwState, zwRes.action, 'red'), true);
    assert.equal(zwRes.action.to.row, 4);

    // 4. Performance & legality check on balanced walled board (learning enabled vs disabled)
    const midState: GameState = {
      ...createInitialGameState(1),
      turn: 'red',
      positions: { blue: { row: 5, col: 2 }, red: { row: 3, col: 4 } },
      wallsLeft: { blue: 5, red: 5 },
      walls: [
        { row: 2, col: 2, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
        { row: 5, col: 5, orientation: 'H', owner: 'red', placedAtTurn: 2 },
      ],
    };
    const offRes = chooseAIMoveWithStats(midState, diff, () => 0.5);
    const onRes = chooseAIMoveWithStats(midState, diff, () => 0.5, { learning: insights });
    assert.ok(offRes.action !== null && isActionLegal(midState, offRes.action, 'red'));
    assert.ok(onRes.action !== null && isActionLegal(midState, onRes.action, 'red'));
    assert.ok(onRes.stats.elapsedMs < 350, `${diff} exceeded time bound: ${onRes.stats.elapsedMs}ms`);
  }
});
