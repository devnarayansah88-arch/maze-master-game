import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  classifyPawnMove,
  createInitialGameState,
  getLegalMoves,
  isActionLegal,
  isValidPawnMove,
  validateWallPlacement,
} from './rules';
import { chooseAIMove, chooseSafeAIMove } from './ai';
import type { AIDifficulty, GameState, Player } from './types';

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function makeState(overrides: Partial<GameState>): GameState {
  return {
    ...createInitialGameState(0),
    ...overrides,
  };
}

test('scenarios 1-6: Blue and Red can place H and V walls with identical validation and inventory updates', () => {
  let s = createInitialGameState(0);

  // 1. Blue places Horizontal wall
  let res = applyAction(s, { type: 'wall', wall: { row: 3, col: 2, orientation: 'H' } });
  assert.equal(res.ok, true);
  assert.equal(res.nextState.wallsLeft.blue, 9);
  assert.equal(res.nextState.wallsLeft.red, 10);
  assert.equal(res.nextState.turn, 'red');
  s = res.nextState;

  // 3. Red places Horizontal wall (reject overlap & crossing identically)
  assert.equal(validateWallPlacement(s, 3, 2, 'H', 'red').reason, 'overlap');
  assert.equal(validateWallPlacement(s, 3, 2, 'V', 'red').reason, 'crossing');
  res = applyAction(s, { type: 'wall', wall: { row: 5, col: 4, orientation: 'H' } });
  assert.equal(res.ok, true);
  assert.equal(res.nextState.wallsLeft.blue, 9);
  assert.equal(res.nextState.wallsLeft.red, 9);
  assert.equal(res.nextState.turn, 'blue');
  s = res.nextState;

  // 2. Blue places Vertical wall
  res = applyAction(s, { type: 'wall', wall: { row: 1, col: 1, orientation: 'V' } });
  assert.equal(res.ok, true);
  assert.equal(res.nextState.wallsLeft.blue, 8);
  assert.equal(res.nextState.wallsLeft.red, 9);
  assert.equal(res.nextState.turn, 'red');
  s = res.nextState;

  // 4. Red places Vertical wall
  res = applyAction(s, { type: 'wall', wall: { row: 6, col: 6, orientation: 'V' } });
  assert.equal(res.ok, true);
  assert.equal(res.nextState.wallsLeft.blue, 8);
  assert.equal(res.nextState.wallsLeft.red, 8);
  assert.equal(res.nextState.turn, 'blue');
  s = res.nextState;

  // 6. When a player hits 0 walls, placement is strictly rejected for that player while opponent can still place
  const zeroBlue = makeState({ wallsLeft: { blue: 0, red: 3 }, turn: 'blue' });
  assert.equal(validateWallPlacement(zeroBlue, 2, 2, 'H', 'blue').reason, 'no_walls_left');
  assert.equal(validateWallPlacement(zeroBlue, 2, 2, 'H', 'red').valid, true);
});

test('scenarios 7-11: straight jump, diagonal sidestep, wall-blocked diagonal, board edges, and occupied rejection', () => {
  // 7. Direct pawn-to-pawn straight jump works in one move for BOTH Blue and Red
  const blueFaceRed = makeState({
    positions: { blue: { row: 5, col: 4 }, red: { row: 4, col: 4 } },
    turn: 'blue',
  });
  assert.equal(classifyPawnMove(blueFaceRed, 'blue', { row: 3, col: 4 }), 'jump');
  const jumpRes = applyAction(blueFaceRed, { type: 'move', to: { row: 3, col: 4 } });
  assert.equal(jumpRes.ok, true);
  assert.equal(jumpRes.nextState.turnCount, 1);
  assert.equal(jumpRes.nextState.turn, 'red');

  const redFaceBlue = makeState({
    positions: { blue: { row: 4, col: 4 }, red: { row: 3, col: 4 } },
    turn: 'red',
  });
  assert.equal(classifyPawnMove(redFaceBlue, 'red', { row: 5, col: 4 }), 'jump');

  // 8. Wall-blocked straight jump unlocks legal diagonal sidesteps in one move
  const blockedJump = makeState({
    positions: { blue: { row: 5, col: 4 }, red: { row: 4, col: 4 } },
    walls: [{ row: 3, col: 4, orientation: 'H', owner: 'red', placedAtTurn: 1 }],
    turn: 'blue',
  });
  assert.equal(isValidPawnMove(blockedJump, 'blue', { row: 3, col: 4 }), false);
  assert.equal(classifyPawnMove(blockedJump, 'blue', { row: 4, col: 3 }), 'diagonal');
  assert.equal(classifyPawnMove(blockedJump, 'blue', { row: 4, col: 5 }), 'diagonal');
  const diagRes = applyAction(blockedJump, { type: 'move', to: { row: 4, col: 3 } });
  assert.equal(diagRes.ok, true);
  assert.equal(diagRes.nextState.turnCount, 1);

  // 9. Diagonal movement rejected when flanked by a vertical wall
  const flanked = makeState({
    positions: { blue: { row: 5, col: 4 }, red: { row: 4, col: 4 } },
    walls: [
      { row: 3, col: 4, orientation: 'H', owner: 'red', placedAtTurn: 1 },
      { row: 4, col: 3, orientation: 'V', owner: 'red', placedAtTurn: 2 },
    ],
    turn: 'blue',
  });
  assert.equal(isValidPawnMove(flanked, 'blue', { row: 4, col: 3 }), false);
  assert.equal(isValidPawnMove(flanked, 'blue', { row: 4, col: 5 }), true);

  // 10. Board-edge jump: Red at top-left corner (0,0), Blue at (1,0)
  const cornerEdge = makeState({
    positions: { blue: { row: 1, col: 0 }, red: { row: 0, col: 0 } },
    turn: 'blue',
  });
  const cornerMoves = getLegalMoves(cornerEdge, 'blue');
  assert.ok(cornerMoves.some((m) => m.row === 0 && m.col === 1));
  assert.ok(cornerMoves.every((m) => m.row >= 0 && m.row < 9 && m.col >= 0 && m.col < 9));

  // Horizontal jump on right edge: Blue at (4,7), Red at (4,8)
  const rightEdge = makeState({
    positions: { blue: { row: 4, col: 7 }, red: { row: 4, col: 8 } },
    turn: 'blue',
  });
  assert.equal(classifyPawnMove(rightEdge, 'blue', { row: 3, col: 8 }), 'diagonal');
  assert.equal(classifyPawnMove(rightEdge, 'blue', { row: 5, col: 8 }), 'diagonal');

  // 11. Never move outside the board or onto an occupied square
  assert.equal(isValidPawnMove(blueFaceRed, 'blue', { row: 4, col: 4 }), false);
  assert.equal(isValidPawnMove(cornerEdge, 'blue', { row: -1, col: 0 }), false);
  assert.equal(isValidPawnMove(cornerEdge, 'blue', { row: 1, col: -1 }), false);
});

test('scenarios 12-16 & 19-20: all 4 AI difficulties handle 10, 1, 0 walls, asymmetric walls, and both-0 walls cleanly', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];
  const configs: Array<{ name: string; blue: number; red: number }> = [
    { name: 'AI 10 walls', blue: 10, red: 10 },
    { name: 'AI 1 wall', blue: 5, red: 1 },
    { name: 'AI 0 walls', blue: 6, red: 0 },
    { name: 'Human 0 walls / AI has walls', blue: 0, red: 5 },
    { name: 'Both 0 walls', blue: 0, red: 0 },
  ];

  for (const diff of difficulties) {
    for (const cfg of configs) {
      let s = makeState({
        positions: { blue: { row: 6, col: 4 }, red: { row: 2, col: 4 } },
        walls: [
          { row: 3, col: 2, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
          { row: 5, col: 5, orientation: 'H', owner: 'red', placedAtTurn: 2 },
        ],
        wallsLeft: { blue: cfg.blue, red: cfg.red },
        turn: 'red',
      });
      const rng = seededRng(diff.length * 911 + cfg.blue * 17 + cfg.red * 31);
      for (let step = 0; step < 6 && s.winner === null; step++) {
        const active: Player = s.turn;
        const action = chooseSafeAIMove(s, diff, rng);
        assert.ok(action !== null, `${diff} (${cfg.name}) returned null unexpectedly`);
        if (s.wallsLeft[active] <= 0) {
          assert.equal(
            action.type,
            'move',
            `${diff} (${cfg.name}) tried to place a wall with 0 walls left`,
          );
        }
        assert.equal(isActionLegal(s, action, active), true, `${diff} (${cfg.name}) returned illegal action`);
        const res = applyAction(s, action, step * 100);
        assert.equal(res.ok, true);
        s = res.nextState;
      }
    }
  }
});

test('scenarios 17-18: AI performs straight jump and legal diagonal sidestep correctly (including with 0 walls)', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];

  // 17. Straight jump available for AI (Red) toward goal row 8
  const jumpState = makeState({
    positions: { blue: { row: 4, col: 4 }, red: { row: 3, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  for (const diff of difficulties) {
    const action = chooseAIMove(jumpState, diff, () => 0.9);
    assert.equal(action.type, 'move');
    assert.deepEqual(action.to, { row: 5, col: 4 }, `${diff} AI should jump straight to (5,4)`);
  }

  // 18. Wall-blocked straight jump -> AI (Red) takes legal diagonal sidestep in 1 move
  const diagState = makeState({
    positions: { blue: { row: 4, col: 4 }, red: { row: 3, col: 4 } },
    walls: [
      { row: 4, col: 4, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
      { row: 4, col: 3, orientation: 'V', owner: 'blue', placedAtTurn: 2 },
    ],
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  for (const diff of difficulties) {
    const action = chooseAIMove(diagState, diff, () => 0.9);
    assert.equal(action.type, 'move');
    assert.equal(isActionLegal(diagState, action, 'red'), true);
    if (diff !== 'easy') {
      assert.deepEqual(action.to, { row: 4, col: 5 }, `${diff} AI should take open diagonal sidestep (4,5)`);
    }
  }
});

test('zero-wall full race completes decisively without oscillation across all 4 difficulties', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];
  for (const diff of difficulties) {
    let s = makeState({
      positions: { blue: { row: 7, col: 4 }, red: { row: 1, col: 4 } },
      walls: [
        { row: 3, col: 3, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
        { row: 4, col: 4, orientation: 'H', owner: 'red', placedAtTurn: 2 },
      ],
      wallsLeft: { blue: 0, red: 0 },
      turn: 'red',
    });
    const rng = seededRng(2026 + diff.length);
    let turns = 0;
    while (s.winner === null && turns < 40) {
      const action = chooseSafeAIMove(s, diff, rng);
      assert.ok(action !== null);
      assert.equal(action.type, 'move');
      const res = applyAction(s, action, turns * 100);
      assert.equal(res.ok, true);
      s = res.nextState;
      turns++;
    }
    assert.ok(s.winner !== null, `${diff} zero-wall race failed to finish within 40 turns`);
  }
});

test('chooseSafeAIMove safely handles null, undefined, missing positions, incomplete player data, valid, and zero-wall states', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];

  const malformedInputs: unknown[] = [
    null,
    undefined,
    {},
    { winner: null, turn: 'blue' }, // missing positions, walls, wallsLeft, history
    { ...createInitialGameState(0), positions: undefined },
    { ...createInitialGameState(0), positions: { blue: { row: 8, col: 4 } } }, // missing red
    { ...createInitialGameState(0), positions: { blue: { row: 99, col: 4 }, red: { row: 0, col: 4 } } }, // out-of-bounds
    { ...createInitialGameState(0), positions: { blue: { row: 4, col: 4 }, red: { row: 4, col: 4 } } }, // overlapping
    { ...createInitialGameState(0), turn: 'green' }, // invalid turn
    { ...createInitialGameState(0), wallsLeft: { blue: Number.NaN, red: 10 } }, // NaN wallsLeft
    { ...createInitialGameState(0), wallsLeft: { blue: 10 } }, // incomplete wallsLeft
    { ...createInitialGameState(0), walls: null },
    { ...createInitialGameState(0), walls: [{ row: 2, col: 2, orientation: 'X' }] }, // bad orientation
    { ...createInitialGameState(0), history: null },
  ];

  for (const diff of difficulties) {
    for (const bad of malformedInputs) {
      assert.equal(
        chooseSafeAIMove(bad as GameState, diff),
        null,
        `${diff} should return null for malformed input ${JSON.stringify(bad)}`,
      );
    }
    // Invalid difficulty returns null safely
    assert.equal(
      chooseSafeAIMove(createInitialGameState(0), 'invalid' as AIDifficulty),
      null,
    );

    // Valid normal state returns legal action
    const normalState = createInitialGameState(0);
    const normalAction = chooseSafeAIMove(normalState, diff, seededRng(42));
    assert.ok(normalAction !== null, `${diff} should return an action on valid state`);
    assert.equal(isActionLegal(normalState, normalAction, normalState.turn), true);

    // Valid zero-wall state strictly returns legal pawn move
    const zeroWallState = makeState({ wallsLeft: { blue: 0, red: 0 }, turn: 'red' });
    const zeroAction = chooseSafeAIMove(zeroWallState, diff, seededRng(42));
    assert.ok(zeroAction !== null, `${diff} should return an action on zero-wall state`);
    assert.equal(zeroAction.type, 'move');
    assert.equal(isActionLegal(zeroWallState, zeroAction, 'red'), true);
  }
});

