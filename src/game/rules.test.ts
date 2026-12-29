import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  createInitialGameState,
  getLegalMoves,
  getShortestPath,
  getShortestPathDistance,
  isActionLegal,
  undoLastTurn,
  validateWallPlacement,
} from './rules';
import { chooseAIMove } from './ai';
import type { AIDifficulty, GameState } from './types';

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

test('initial game state sets pawns at center edges with 10 walls each', () => {
  const s = createInitialGameState(0);
  assert.deepEqual(s.positions.blue, { row: 8, col: 4 });
  assert.deepEqual(s.positions.red, { row: 0, col: 4 });
  assert.equal(s.wallsLeft.blue, 10);
  assert.equal(s.wallsLeft.red, 10);
  assert.equal(s.turn, 'blue');
  assert.equal(s.winner, null);
  assert.equal(getShortestPathDistance(s.walls, s.positions.blue, 'blue'), 8);
  assert.equal(getShortestPathDistance(s.walls, s.positions.red, 'red'), 8);
});

test('pawn can move orthogonally and straight-jump over adjacent opponent', () => {
  let s = createInitialGameState(0);
  s = {
    ...s,
    positions: { blue: { row: 5, col: 4 }, red: { row: 4, col: 4 } },
    turn: 'blue',
  };
  const moves = getLegalMoves(s, 'blue');
  // Can jump straight to (3, 4), move left (5,3), right (5,5), down (6,4)
  assert.ok(moves.some((m) => m.row === 3 && m.col === 4));
  assert.ok(!moves.some((m) => m.row === 4 && m.col === 4));
  assert.ok(moves.some((m) => m.row === 5 && m.col === 3));
  assert.ok(moves.some((m) => m.row === 5 && m.col === 5));
  assert.ok(moves.some((m) => m.row === 6 && m.col === 4));
});

test('diagonal moves unlock when straight jump is blocked by a wall', () => {
  let s = createInitialGameState(0);
  s = {
    ...s,
    positions: { blue: { row: 5, col: 4 }, red: { row: 4, col: 4 } },
    walls: [{ row: 3, col: 4, orientation: 'H', owner: 'red', placedAtTurn: 1 }],
    turn: 'blue',
  };
  const moves = getLegalMoves(s, 'blue');
  // Straight jump (3,4) is blocked; diagonals (4,3) and (4,5) should be legal
  assert.ok(!moves.some((m) => m.row === 3 && m.col === 4));
  assert.ok(moves.some((m) => m.row === 4 && m.col === 3));
  assert.ok(moves.some((m) => m.row === 4 && m.col === 5));
});

test('diagonal moves respect walls flanking the opponent', () => {
  let s = createInitialGameState(0);
  s = {
    ...s,
    positions: { blue: { row: 5, col: 4 }, red: { row: 4, col: 4 } },
    walls: [
      { row: 3, col: 4, orientation: 'H', owner: 'red', placedAtTurn: 1 },
      { row: 4, col: 3, orientation: 'V', owner: 'red', placedAtTurn: 2 },
    ],
    turn: 'blue',
  };
  const moves = getLegalMoves(s, 'blue');
  // Left diagonal (4,3) is blocked by vertical wall; right diagonal (4,5) remains legal
  assert.ok(!moves.some((m) => m.row === 4 && m.col === 3));
  assert.ok(moves.some((m) => m.row === 4 && m.col === 5));
});

test('diagonal moves unlock when opponent stands on the board edge', () => {
  let s = createInitialGameState(0);
  s = {
    ...s,
    positions: { blue: { row: 1, col: 4 }, red: { row: 0, col: 4 } },
    turn: 'blue',
  };
  const moves = getLegalMoves(s, 'blue');
  assert.ok(moves.some((m) => m.row === 0 && m.col === 3));
  assert.ok(moves.some((m) => m.row === 0 && m.col === 5));
});

test('wall validation rejects overlap, crossing, out-of-bounds, and full trapping', () => {
  let s = createInitialGameState(0);
  // Place horizontal wall at (3,3)
  let res = applyAction(s, { type: 'wall', wall: { row: 3, col: 3, orientation: 'H' } });
  assert.equal(res.ok, true);
  s = res.nextState;

  // Out of bounds
  assert.equal(validateWallPlacement(s, 8, 0, 'H').valid, false);
  // Exact overlap
  assert.equal(validateWallPlacement(s, 3, 3, 'H').reason, 'overlap');
  // Adjacent horizontal overlap
  assert.equal(validateWallPlacement(s, 3, 2, 'H').reason, 'overlap');
  assert.equal(validateWallPlacement(s, 3, 4, 'H').reason, 'overlap');
  // Crossing at center
  assert.equal(validateWallPlacement(s, 3, 3, 'V').reason, 'crossing');

  // Fully trapping Red in {(0,0), (0,1)} without crossing walls
  s = {
    ...s,
    positions: { blue: { row: 8, col: 4 }, red: { row: 0, col: 0 } },
    walls: [{ row: 0, col: 1, orientation: 'V', owner: 'blue', placedAtTurn: 1 }],
    wallsLeft: { blue: 5, red: 5 },
    turn: 'blue',
  };
  const trapCheck = validateWallPlacement(s, 0, 0, 'H', 'blue');
  assert.equal(trapCheck.valid, false);
  assert.equal(trapCheck.reason, 'blocks_red');
});

test('applyAction detects victory and undoLastTurn restores prior state cleanly', () => {
  let s = createInitialGameState(0);
  s = {
    ...s,
    positions: { blue: { row: 1, col: 2 }, red: { row: 5, col: 4 } },
    turn: 'blue',
  };
  const before = s;
  const winRes = applyAction(s, { type: 'move', to: { row: 0, col: 2 } }, 1000);
  assert.equal(winRes.ok, true);
  assert.equal(winRes.nextState.winner, 'blue');
  assert.equal(winRes.nextState.endedAt, 1000);

  // Cannot move after game ends
  const afterRes = applyAction(winRes.nextState, { type: 'move', to: { row: 6, col: 4 } });
  assert.equal(afterRes.ok, false);

  // Undo restores turn and position
  const undone = undoLastTurn(winRes.nextState, 1);
  assert.equal(undone.winner, null);
  assert.equal(undone.turn, 'blue');
  assert.deepEqual(undone.positions.blue, before.positions.blue);
});

test('shortest path traces valid connected adjacent cells to goal row', () => {
  const walls = [
    { row: 6, col: 3, orientation: 'H' as const, owner: 'red' as const, placedAtTurn: 1 },
    { row: 6, col: 5, orientation: 'H' as const, owner: 'red' as const, placedAtTurn: 2 },
  ];
  const path = getShortestPath(walls, { row: 8, col: 4 }, 'blue');
  assert.ok(path.length > 0);
  assert.deepEqual(path[0], { row: 8, col: 4 });
  assert.equal(path[path.length - 1].row, 0);
  for (let i = 0; i < path.length - 1; i++) {
    const manhattan =
      Math.abs(path[i].row - path[i + 1].row) + Math.abs(path[i].col - path[i + 1].col);
    assert.equal(manhattan, 1);
  }
});

test('all 4 AI difficulties play only legal moves across full simulated games', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];
  for (const diff of difficulties) {
    let s: GameState = createInitialGameState(0);
    const rng = seededRng(diff.length * 1337 + 42);
    let safety = 0;
    while (s.winner === null && safety < 140) {
      const action = chooseAIMove(s, diff, rng);
      assert.equal(
        isActionLegal(s, action, s.turn),
        true,
        `AI (${diff}) produced illegal action on turn ${s.turnCount}: ${JSON.stringify(action)}`,
      );
      const res = applyAction(s, action, safety * 100);
      assert.equal(res.ok, true);
      s = res.nextState;
      safety++;
    }
    assert.ok(safety < 140 || s.winner !== null, `AI (${diff}) game made progress cleanly`);
  }
});
