import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAction,
  classifyPawnMove,
  createInitialGameState,
  getLegalMoves,
  getShortestPathDistance,
  GOAL_ROW,
  isActionLegal,
  isValidPawnMove,
  validateWallPlacement,
} from './rules';
import { chooseAIMove, chooseBestLegalPawnMove, chooseSafeAIMove } from './ai';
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
    if (diff === 'hard' || diff === 'expert') {
      assert.deepEqual(action.to, { row: 4, col: 5 }, `${diff} AI should take open diagonal sidestep (4,5)`);
    } else if (diff === 'medium') {
      assert.equal(getShortestPathDistance(diagState.walls, action.to, 'red'), 5);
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

test('regression: chooseBestLegalPawnMove selects best strategic forward move (never raw UP for Red) and handles jumps/diagonals', () => {
  // Open board for Red at (2, 4): raw getLegalMoves()[0] is UP (1,4), away from goal row 8.
  // Best strategic pawn move must advance DOWN to (3, 4).
  const openRed = makeState({
    positions: { blue: { row: 6, col: 4 }, red: { row: 2, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  const bestRed = chooseBestLegalPawnMove(openRed, 'red');
  assert.deepEqual(bestRed, { type: 'move', to: { row: 3, col: 4 } });
  assert.equal(isActionLegal(openRed, bestRed!, 'red'), true);

  // Open board for Blue at (6, 4): must advance UP to (5, 4).
  const openBlue = makeState({
    positions: { blue: { row: 6, col: 4 }, red: { row: 2, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'blue',
  });
  const bestBlue = chooseBestLegalPawnMove(openBlue, 'blue');
  assert.deepEqual(bestBlue, { type: 'move', to: { row: 5, col: 4 } });

  // Simulated wall-action rejection fallback: invalid wall fails applyAction,
  // chooseBestLegalPawnMove completes the turn cleanly with the optimal move.
  const invalidWall = { type: 'wall' as const, wall: { row: 0, col: 0, orientation: 'H' as const } };
  const wallAttempt = applyAction(openRed, invalidWall);
  assert.equal(wallAttempt.ok, false);
  assert.equal(wallAttempt.reason, 'no_walls_left');
  const fallback = chooseBestLegalPawnMove(openRed, openRed.turn);
  assert.ok(fallback !== null);
  const fallbackRes = applyAction(openRed, fallback);
  assert.equal(fallbackRes.ok, true);
  assert.equal(fallbackRes.nextState.turn, 'blue');
  assert.equal(fallbackRes.nextState.turnCount, 1);
  assert.deepEqual(fallbackRes.nextState.positions.red, { row: 3, col: 4 });

  // Straight jump preferred over stepping sideways
  const jumpState = makeState({
    positions: { blue: { row: 4, col: 4 }, red: { row: 3, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  assert.deepEqual(chooseBestLegalPawnMove(jumpState, 'red'), { type: 'move', to: { row: 5, col: 4 } });
});

test('regression: AI transitions cleanly from 10 walls -> 1 wall -> 0 walls, handles sub-1/negative wall counts, and respects limited pawn moves', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];

  // 1-wall -> 0-wall transition: after spending its last wall, AI strictly switches to pawn moves
  for (const diff of difficulties) {
    const oneWallState = makeState({
      positions: { blue: { row: 6, col: 4 }, red: { row: 2, col: 4 } },
      wallsLeft: { blue: 4, red: 1 },
      turn: 'red',
    });
    const first = chooseSafeAIMove(oneWallState, diff, () => 0.05);
    assert.ok(first !== null);
    assert.equal(isActionLegal(oneWallState, first, 'red'), true);
    const afterFirst = applyAction(oneWallState, first, 100);
    assert.equal(afterFirst.ok, true);

    // If Red used its last wall, force next turn back to Red with 0 walls left
    const zeroFollowup =
      first.type === 'wall'
        ? applyAction(afterFirst.nextState, { type: 'move', to: { row: 5, col: 4 } }, 200).nextState
        : makeState({
            ...afterFirst.nextState,
            wallsLeft: { blue: 4, red: 0 },
            turn: 'red',
          });
    assert.equal(zeroFollowup.wallsLeft.red, 0);
    const second = chooseSafeAIMove(zeroFollowup, diff, () => 0.05);
    assert.ok(second !== null);
    assert.equal(second.type, 'move', `${diff} must switch to pawn movement once walls hit 0`);
    assert.equal(isActionLegal(zeroFollowup, second, 'red'), true);
    const afterSecond = applyAction(zeroFollowup, second, 300);
    assert.equal(afterSecond.ok, true);
    assert.equal(afterSecond.nextState.turn, 'blue');
  }

  // Fractional (< 1) and negative wall counts strictly disallow wall placement
  for (const wallCount of [0, -1, 0.5]) {
    const edgeState = makeState({
      positions: { blue: { row: 6, col: 4 }, red: { row: 2, col: 4 } },
      wallsLeft: { blue: 5, red: wallCount },
      turn: 'red',
    });
    for (const diff of difficulties) {
      const action = chooseSafeAIMove(edgeState, diff, () => 0.01);
      assert.ok(action !== null);
      assert.equal(action.type, 'move', `${diff} attempted wall with wallsLeft=${wallCount}`);
      assert.equal(isActionLegal(edgeState, action, 'red'), true);
    }
  }

  // Limited pawn moves: only 1 legal move available in a walled corridor (straight jump out)
  const singleMoveState = makeState({
    positions: { blue: { row: 3, col: 0 }, red: { row: 2, col: 0 } },
    walls: [
      { row: 0, col: 0, orientation: 'V', owner: 'blue', placedAtTurn: 1 },
      { row: 2, col: 0, orientation: 'V', owner: 'blue', placedAtTurn: 2 },
      { row: 1, col: 0, orientation: 'H', owner: 'blue', placedAtTurn: 3 },
    ],
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  assert.deepEqual(getLegalMoves(singleMoveState, 'red'), [{ row: 4, col: 0 }]);
  for (const diff of difficulties) {
    const action = chooseSafeAIMove(singleMoveState, diff, () => 0.5);
    assert.deepEqual(action, { type: 'move', to: { row: 4, col: 0 } });
    const res = applyAction(singleMoveState, action!);
    assert.equal(res.ok, true);
    assert.equal(res.nextState.turn, 'blue');
  }

  // Limited pawn moves: 2 legal moves with blocked straight jump -> must take diagonal sidestep or retreat
  const twoMoveState = makeState({
    positions: { blue: { row: 4, col: 4 }, red: { row: 3, col: 4 } },
    walls: [
      { row: 4, col: 4, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
      { row: 4, col: 3, orientation: 'V', owner: 'blue', placedAtTurn: 2 },
      { row: 3, col: 3, orientation: 'V', owner: 'blue', placedAtTurn: 3 },
      { row: 2, col: 4, orientation: 'V', owner: 'blue', placedAtTurn: 4 },
    ],
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  const twoLegal = getLegalMoves(twoMoveState, 'red');
  assert.equal(twoLegal.length, 2);
  for (const diff of difficulties) {
    const action = chooseSafeAIMove(twoMoveState, diff, () => 0.5);
    assert.ok(action !== null);
    assert.equal(action.type, 'move');
    assert.equal(isActionLegal(twoMoveState, action, 'red'), true);
    const res = applyAction(twoMoveState, action);
    assert.equal(res.ok, true);
    assert.equal(res.nextState.turn, 'blue');
  }
});

test('regression: Red and Blue correctly recognize their goal directions across all 4 AI difficulties', () => {
  assert.equal(GOAL_ROW.red, 8);
  assert.equal(GOAL_ROW.blue, 0);

  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];

  // Open board: Red starts at row 3, must move DOWN toward row 8 (increasing row)
  const redState = makeState({
    positions: { blue: { row: 7, col: 0 }, red: { row: 3, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  const redStartDist = getShortestPathDistance(redState.walls, redState.positions.red, 'red');
  assert.equal(redStartDist, 5);

  // Open board: Blue starts at row 5, must move UP toward row 0 (decreasing row)
  const blueState = makeState({
    positions: { blue: { row: 5, col: 4 }, red: { row: 1, col: 8 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'blue',
  });
  const blueStartDist = getShortestPathDistance(blueState.walls, blueState.positions.blue, 'blue');
  assert.equal(blueStartDist, 5);

  for (const diff of difficulties) {
    const redMove = chooseSafeAIMove(redState, diff, () => 0.9);
    assert.ok(redMove !== null && redMove.type === 'move');
    assert.equal(isActionLegal(redState, redMove, 'red'), true);
    assert.equal(redMove.to.row, 4, `${diff} Red must move DOWN toward GOAL_ROW 8`);

    const blueMove = chooseSafeAIMove(blueState, diff, () => 0.9);
    assert.ok(blueMove !== null && blueMove.type === 'move');
    assert.equal(isActionLegal(blueState, blueMove, 'blue'), true);
    assert.equal(blueMove.to.row, 4, `${diff} Blue must move UP toward GOAL_ROW 0`);
  }

  // Even when Easy triggers its 35% variety roll, it never retreats away from its goal row
  const easyRedAlt = chooseSafeAIMove(redState, 'easy', () => 0.1);
  assert.ok(easyRedAlt !== null && easyRedAlt.type === 'move' && easyRedAlt.to.row >= 3);
  const easyBlueAlt = chooseSafeAIMove(blueState, 'easy', () => 0.1);
  assert.ok(easyBlueAlt !== null && easyBlueAlt.type === 'move' && easyBlueAlt.to.row <= 5);
});

test('regression: zero-wall AI chooses goal-progress moves even in forced-loss positions and with repetition history', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];

  // Blue is 1 step from winning (row 1 -> row 0). Every Red move loses next turn (-INF - depth).
  // Previously, Hard/Expert tie-broke arbitrarily or via repetitionPenalty and moved UP away from row 8.
  const forcedLoss1 = makeState({
    positions: { blue: { row: 1, col: 1 }, red: { row: 6, col: 5 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
    history: [
      {
        player: 'red',
        action: { type: 'move', to: { row: 6, col: 5 } },
        prevPos: { row: 7, col: 5 },
        prevWallsLeft: { blue: 0, red: 0 },
      },
    ],
  });

  for (const diff of difficulties) {
    for (let trial = 0; trial < 5; trial++) {
      const action = chooseSafeAIMove(forcedLoss1, diff, seededRng(100 + trial * 17));
      assert.ok(action !== null && action.type === 'move');
      assert.equal(isActionLegal(forcedLoss1, action, 'red'), true);
      if (diff === 'hard' || diff === 'expert') {
        assert.deepEqual(
          action.to,
          { row: 7, col: 5 },
          `${diff} Red facing forced loss (blueD=1) must advance DOWN to (7,5), even with repetition history`,
        );
      } else {
        assert.ok(
          action.to.row >= 6,
          `${diff} Red facing forced loss (blueD=1) must not retreat UP (got ${JSON.stringify(action.to)})`,
        );
      }
    }
  }

  // Without repetition penalty on (7,5), all 4 difficulties pick (7,5)
  const forcedLoss1Clean = makeState({
    positions: { blue: { row: 1, col: 1 }, red: { row: 6, col: 5 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  for (const diff of difficulties) {
    const action = chooseSafeAIMove(forcedLoss1Clean, diff, () => 0.9);
    assert.ok(action !== null && action.type === 'move');
    assert.deepEqual(action.to, { row: 7, col: 5 }, `${diff} must pick optimal goal-progress move (7,5)`);
  }

  // Blue is 2 steps from winning (row 2 -> row 0). Red at (5,4) with zero walls.
  // Forward move (6,4) gives d=2; backward UP (4,4) gives d=4.
  const forcedLoss2 = makeState({
    positions: { blue: { row: 2, col: 1 }, red: { row: 5, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
    history: [
      {
        player: 'red',
        action: { type: 'move', to: { row: 5, col: 4 } },
        prevPos: { row: 6, col: 4 },
        prevWallsLeft: { blue: 0, red: 0 },
      },
    ],
  });

  for (const diff of difficulties) {
    for (let trial = 0; trial < 5; trial++) {
      const action = chooseSafeAIMove(forcedLoss2, diff, seededRng(500 + trial * 23));
      assert.ok(action !== null && action.type === 'move');
      assert.equal(isActionLegal(forcedLoss2, action, 'red'), true);
      if (diff === 'hard' || diff === 'expert') {
        assert.ok(
          action.to.row > 5,
          `${diff} Red facing forced loss (blueD=2) must move DOWN toward goal (got ${JSON.stringify(action.to)})`,
        );
      } else {
        assert.ok(
          action.to.row >= 5,
          `${diff} Red facing forced loss (blueD=2) must not move UP away from goal (got ${JSON.stringify(action.to)})`,
        );
      }
    }
  }
});

test('regression: zero-wall Easy AI does not blindly pick a +2 distance backward move when a forward move exists', () => {
  // Red on right edge at (4,8), with history making sideways (4,7) penalized so UP (3,8) is moves[1]
  const edgeState = makeState({
    positions: { blue: { row: 6, col: 0 }, red: { row: 4, col: 8 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
    history: [
      {
        player: 'red',
        action: { type: 'move', to: { row: 4, col: 8 } },
        prevPos: { row: 4, col: 7 },
        prevWallsLeft: { blue: 0, red: 0 },
      },
    ],
  });

  // rng returning 0.05 triggers the 35% variety branch in chooseEasyMove
  const action = chooseSafeAIMove(edgeState, 'easy', () => 0.05);
  assert.ok(action !== null && action.type === 'move');
  assert.equal(isActionLegal(edgeState, action, 'red'), true);
  assert.deepEqual(action.to, { row: 5, col: 8 });
});

test('regression: all 4 difficulties remain legal and preserve tactical backward detours when walls exist', () => {
  // GAME 18 TURN 19 tactical position: Red (4,5) has 0 walls, Blue (3,4) has 5 walls.
  // A wall H(5,0) from Blue threatens a longer detour if Red steps forward blindly.
  const tacticalState = makeState({
    positions: { blue: { row: 3, col: 4 }, red: { row: 4, col: 5 } },
    walls: [
      { row: 7, col: 4, orientation: 'H', owner: 'red', placedAtTurn: 1 },
      { row: 5, col: 2, orientation: 'H', owner: 'blue', placedAtTurn: 2 },
      { row: 5, col: 4, orientation: 'H', owner: 'blue', placedAtTurn: 4 },
      { row: 4, col: 5, orientation: 'V', owner: 'blue', placedAtTurn: 6 },
      { row: 2, col: 5, orientation: 'V', owner: 'blue', placedAtTurn: 8 },
    ],
    wallsLeft: { blue: 5, red: 0 },
    turn: 'red',
  });

  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];
  for (const diff of difficulties) {
    const action = chooseSafeAIMove(tacticalState, diff, () => 0.9);
    assert.ok(action !== null && action.type === 'move', `${diff} must pick a legal pawn move`);
    assert.equal(isActionLegal(tacticalState, action, 'red'), true);
  }
  // Expert mathematically proves Blue wins the unobstructed 3-move race from (3,4) to (0,4),
  // so it selects the shortest-path legal move (4,4) instead of retreating needlessly.
  const expertMove = chooseSafeAIMove(tacticalState, 'expert', () => 0.5);
  assert.ok(expertMove !== null && expertMove.type === 'move');
  assert.equal(isActionLegal(tacticalState, expertMove, 'red'), true);
  assert.equal(expertMove.to.row, 4);
});

test('balance & fairness: all 4 AI modes follow identical rules as Blue and Red across 10, 5, 1, and 0 walls', () => {
  const difficulties: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];
  const wallCounts = [10, 5, 1, 0];

  for (const diff of difficulties) {
    for (const wc of wallCounts) {
      let s = makeState({ wallsLeft: { blue: wc, red: wc }, turn: 'blue' });
      const rng = seededRng(diff.length * 401 + wc * 29);
      let plies = 0;

      while (s.winner === null && plies < 120) {
        const active = s.turn;
        const wallsBefore = s.wallsLeft[active];
        const action = chooseSafeAIMove(s, diff, rng);
        assert.ok(action !== null, `${diff} (${wc}w) stuck on ply ${plies}`);
        assert.equal(isActionLegal(s, action, active), true, `${diff} (${wc}w) made illegal move`);
        if (action.type === 'wall') {
          assert.ok(wallsBefore >= 1, `${diff} placed wall with ${wallsBefore} walls left`);
        }
        const res = applyAction(s, action, plies * 100);
        assert.equal(res.ok, true);
        // Strict fairness: turn alternates while match is active, inventory never increases or drops below 0
        if (res.nextState.winner === null) {
          assert.notEqual(res.nextState.turn, active);
        }
        assert.ok(res.nextState.wallsLeft[active] >= 0 && res.nextState.wallsLeft[active] <= wallsBefore);
        assert.equal(res.nextState.wallsLeft[active === 'blue' ? 'red' : 'blue'], s.wallsLeft[active === 'blue' ? 'red' : 'blue']);
        s = res.nextState;
        plies++;
      }
      assert.ok(s.winner !== null, `${diff} (${wc}w) failed to finish within 120 plies`);
    }
  }
});

test('balance: difficulty ladder maintains clear strength separation (medium > easy, expert > easy/medium)', () => {
  const playMatch = (a: AIDifficulty, b: AIDifficulty, aColor: Player, wc: number, seed: number): Player | null => {
    let s = makeState({ wallsLeft: { blue: wc, red: wc }, turn: 'blue' });
    const r = seededRng(seed);
    let plies = 0;
    while (s.winner === null && plies < 140) {
      const act = chooseSafeAIMove(s, s.turn === aColor ? a : b, r);
      assert.ok(act !== null);
      const res = applyAction(s, act, plies * 100);
      assert.equal(res.ok, true);
      s = res.nextState;
      plies++;
    }
    return s.winner;
  };

  // Medium decisively beats Easy across both colors (10w and 5w, 20-game sample)
  let medWins = 0;
  let total = 0;
  for (const wc of [10, 5]) {
    for (const c of ['blue', 'red'] as Player[]) {
      for (let i = 0; i < 5; i++) {
        if (playMatch('medium', 'easy', c, wc, wc * 100 + (c === 'blue' ? 1 : 2) + i * 19) === c) {
          medWins++;
        }
        total++;
      }
    }
  }
  assert.ok(medWins >= 16, `Expected medium to beat easy at least 16/20 times, got ${medWins}/${total}`);

  // Expert decisively beats Easy across both colors (10w and 5w)
  let expVsEasy = 0;
  for (const wc of [10, 5]) {
    for (const c of ['blue', 'red'] as Player[]) {
      for (let i = 0; i < 2; i++) {
        if (playMatch('expert', 'easy', c, wc, wc * 200 + (c === 'blue' ? 3 : 4) + i * 23) === c) {
          expVsEasy++;
        }
      }
    }
  }
  assert.ok(expVsEasy >= 7, `Expected expert to beat easy at least 7/8 times, got ${expVsEasy}/8`);
});

test('upgraded AI engine: iterative deepening, TT hits, immediate threat blocking, and dense maze handling', async () => {
  const { chooseAIMoveWithStats } = await import('./ai');

  // 1. Immediate losing threat: Blue is 1 step from winning (1,4 -> 0,4); Red has 1 wall left.
  // Medium, Hard, and Expert MUST block with a legal wall raising Blue's distance above 1.
  const threatState = makeState({
    positions: { blue: { row: 1, col: 4 }, red: { row: 4, col: 4 } },
    wallsLeft: { blue: 0, red: 1 },
    turn: 'red',
  });
  for (const diff of ['medium', 'hard', 'expert'] as AIDifficulty[]) {
    const res = chooseAIMoveWithStats(threatState, diff, () => 0.5);
    assert.ok(res.action !== null && res.action.type === 'wall', `${diff} must block immediate losing threat`);
    assert.equal(isActionLegal(threatState, res.action, 'red'), true);
    const next = applyAction(threatState, res.action).nextState;
    assert.ok(getShortestPathDistance(next.walls, next.positions.blue, 'blue') > 1);
  }

  // Easy spots immediate winning threat when its block roll succeeds (< 0.55)
  const easyBlock = chooseAIMoveWithStats(threatState, 'easy', () => 0.1);
  assert.ok(easyBlock.action !== null && easyBlock.action.type === 'wall');
  assert.equal(isActionLegal(threatState, easyBlock.action, 'red'), true);

  // 2. Immediate winning move takes priority across all 4 difficulties
  const winState = makeState({
    positions: { blue: { row: 1, col: 4 }, red: { row: 7, col: 4 } },
    wallsLeft: { blue: 5, red: 5 },
    turn: 'red',
  });
  for (const diff of ['easy', 'medium', 'hard', 'expert'] as AIDifficulty[]) {
    const res = chooseAIMoveWithStats(winState, diff, () => 0.1);
    assert.deepEqual(res.action, { type: 'move', to: { row: 8, col: 4 } });
  }

  // 3. Expert uses iterative deepening, Zobrist TT, and stays within time budget on a dense maze
  const denseMaze = makeState({
    positions: { blue: { row: 5, col: 2 }, red: { row: 3, col: 6 } },
    walls: [
      { row: 1, col: 1, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
      { row: 1, col: 3, orientation: 'H', owner: 'red', placedAtTurn: 2 },
      { row: 2, col: 5, orientation: 'H', owner: 'blue', placedAtTurn: 3 },
      { row: 3, col: 2, orientation: 'H', owner: 'red', placedAtTurn: 4 },
      { row: 4, col: 4, orientation: 'H', owner: 'blue', placedAtTurn: 5 },
      { row: 5, col: 0, orientation: 'H', owner: 'red', placedAtTurn: 6 },
      { row: 5, col: 6, orientation: 'H', owner: 'blue', placedAtTurn: 7 },
      { row: 6, col: 3, orientation: 'H', owner: 'red', placedAtTurn: 8 },
      { row: 2, col: 3, orientation: 'V', owner: 'blue', placedAtTurn: 9 },
      { row: 4, col: 6, orientation: 'V', owner: 'red', placedAtTurn: 10 },
    ],
    wallsLeft: { blue: 5, red: 5 },
    turn: 'red',
  });
  const expDense = chooseAIMoveWithStats(denseMaze, 'expert', () => 0.5, { timeBudgetMs: 140 });
  assert.ok(expDense.action !== null);
  assert.equal(isActionLegal(denseMaze, expDense.action, 'red'), true);
  assert.ok(expDense.stats.depthReached >= 2, `Expected Expert depth >= 2, got ${expDense.stats.depthReached}`);
  assert.ok(expDense.stats.nodes > 0);
  assert.ok(expDense.stats.elapsedMs < 350, `Expected responsive Expert search, got ${expDense.stats.elapsedMs}ms`);

  // Zero-wall endgame verifies deep iterative search and TT hits
  const endgameZero = makeState({
    positions: { blue: { row: 5, col: 4 }, red: { row: 3, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  const expEnd = chooseAIMoveWithStats(endgameZero, 'expert', () => 0.5, { timeBudgetMs: 140 });
  assert.ok(expEnd.action !== null && expEnd.action.type === 'move');
  assert.ok(expEnd.stats.depthReached >= 4, `Expected Expert endgame depth >= 4, got ${expEnd.stats.depthReached}`);
  assert.ok(expEnd.stats.ttHits > 0, `Expected TT hits in zero-wall search, got ${expEnd.stats.ttHits}`);
});

test('targeted AI repairs: Easy jump-win avoidance & winning-race protection', async () => {
  const { chooseAIMoveWithStats } = await import('./ai');

  // 1. Easy must NOT throw away a 2-turn guaranteed win or zero-wall race on a mistake roll (rng=0.05 < 0.34)
  const twoTurnWinRed = makeState({
    positions: { blue: { row: 3, col: 4 }, red: { row: 6, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  for (const rVal of [0.01, 0.15, 0.33, 0.99]) {
    const res = chooseAIMoveWithStats(twoTurnWinRed, 'easy', () => rVal);
    assert.deepEqual(res.action, { type: 'move', to: { row: 7, col: 4 } });
  }

  const zeroWallOpenBlue = makeState({
    positions: { blue: { row: 8, col: 4 }, red: { row: 0, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'blue',
  });
  for (const rVal of [0.01, 0.15, 0.33, 0.99]) {
    const res = chooseAIMoveWithStats(zeroWallOpenBlue, 'easy', () => rVal);
    assert.deepEqual(res.action, { type: 'move', to: { row: 7, col: 4 } });
  }

  // 2. Easy must avoid stepping directly into an immediate opponent straight-jump win
  const avoidJumpRed = makeState({
    positions: { blue: { row: 2, col: 4 }, red: { row: 0, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  for (const rVal of [0.01, 0.25, 0.75, 0.99]) {
    const res = chooseAIMoveWithStats(avoidJumpRed, 'easy', () => rVal);
    assert.ok(res.action !== null && res.action.type === 'move');
    assert.equal(isActionLegal(avoidJumpRed, res.action, 'red'), true);
    const next = applyAction(avoidJumpRed, res.action).nextState;
    const blueCanWin = getLegalMoves(next, 'blue').some((m) => m.row === 0);
    assert.equal(blueCanWin, false, `Easy allowed immediate jump-win with ${JSON.stringify(res.action)}`);
  }

  // 3. Easy must never place a wall when it has 0 walls, and stays legal on walled immediate threats
  const zeroWallThreat = makeState({
    positions: { blue: { row: 2, col: 4 }, red: { row: 1, col: 4 } },
    wallsLeft: { blue: 0, red: 0 },
    turn: 'red',
  });
  const zwRes = chooseAIMoveWithStats(zeroWallThreat, 'easy', () => 0.1);
  assert.ok(zwRes.action !== null && zwRes.action.type === 'move');
  assert.equal(isActionLegal(zeroWallThreat, zwRes.action, 'red'), true);
});

test('targeted AI repairs: Medium opponent wall-trap avoidance, jump-threat detection & blocker comparison', async () => {
  const { chooseAIMoveWithStats } = await import('./ai');

  // 1. Documented red:29 +5 detour trap:
  // If Red moves to (2,2) or (1,1), Blue's wall H(2,0) forces Red from d=7 to d=12.
  const trapState = makeState({
    positions: { blue: { row: 8, col: 7 }, red: { row: 1, col: 2 } },
    wallsLeft: { blue: 1, red: 0 },
    walls: [
      { row: 2, col: 2, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
      { row: 1, col: 5, orientation: 'H', owner: 'red', placedAtTurn: 2 },
      { row: 7, col: 6, orientation: 'H', owner: 'blue', placedAtTurn: 3 },
      { row: 1, col: 3, orientation: 'V', owner: 'red', placedAtTurn: 4 },
      { row: 4, col: 6, orientation: 'V', owner: 'blue', placedAtTurn: 5 },
    ],
    turn: 'red',
  });
  const medRes = chooseAIMoveWithStats(trapState, 'medium', () => 0.5);
  assert.ok(medRes.action !== null && medRes.action.type === 'move');
  assert.equal(isActionLegal(trapState, medRes.action, 'red'), true);
  assert.ok(
    !(medRes.action.to.row === 2 && medRes.action.to.col === 2) &&
      !(medRes.action.to.row === 1 && medRes.action.to.col === 1),
    `Medium walked into Blue's H(2,0) +5 detour trap: ${JSON.stringify(medRes.action)}`,
  );

  // 2. Jump-win threat: Blue at (2,4), Red at (1,4) with walls; Medium must not allow Blue to jump to (0,4)
  const jumpThreat = makeState({
    positions: { blue: { row: 2, col: 4 }, red: { row: 1, col: 4 } },
    wallsLeft: { blue: 0, red: 3 },
    turn: 'red',
  });
  const medJump = chooseAIMoveWithStats(jumpThreat, 'medium', () => 0.5);
  assert.ok(medJump.action !== null);
  assert.equal(isActionLegal(jumpThreat, medJump.action, 'red'), true);
  const afterJump = applyAction(jumpThreat, medJump.action).nextState;
  assert.equal(
    getLegalMoves(afterJump, 'blue').some((m) => m.row === 0),
    false,
    `Medium failed to prevent Blue jump-win: ${JSON.stringify(medJump.action)}`,
  );

  // 3. Multiple legal blocking walls: Medium picks a legal blocker that actually stops the 1-move win
  const multiBlock = makeState({
    positions: { blue: { row: 1, col: 4 }, red: { row: 3, col: 4 } },
    wallsLeft: { blue: 2, red: 5 },
    walls: [
      { row: 0, col: 2, orientation: 'H', owner: 'red', placedAtTurn: 1 },
      { row: 0, col: 6, orientation: 'H', owner: 'blue', placedAtTurn: 2 },
    ],
    turn: 'red',
  });
  const medBlock = chooseAIMoveWithStats(multiBlock, 'medium', () => 0.5);
  assert.ok(medBlock.action !== null && medBlock.action.type === 'wall');
  assert.equal(isActionLegal(multiBlock, medBlock.action, 'red'), true);
  const afterBlock = applyAction(multiBlock, medBlock.action).nextState;
  assert.equal(getLegalMoves(afterBlock, 'blue').some((m) => m.row === 0), false);
  assert.ok(getShortestPathDistance(afterBlock.walls, afterBlock.positions.blue, 'blue') >= 2);
});

test('targeted AI repairs: Hard & Expert TT hygiene, quiescence jump-win detection & bounded blocker search', async () => {
  const { chooseAIMoveWithStats } = await import('./ai');

  // 1. Hard completes cleanly with valid TT usage and never returns illegal moves across both colors
  for (const turn of ['blue', 'red'] as const) {
    const state = makeState({
      positions: { blue: { row: 5, col: 4 }, red: { row: 3, col: 4 } },
      wallsLeft: { blue: 4, red: 4 },
      walls: [
        { row: 2, col: 2, orientation: 'H', owner: 'blue', placedAtTurn: 1 },
        { row: 5, col: 5, orientation: 'H', owner: 'red', placedAtTurn: 2 },
      ],
      turn,
    });
    const hardA = chooseAIMoveWithStats(state, 'hard', () => 0.5);
    assert.ok(hardA.action !== null);
    assert.equal(isActionLegal(state, hardA.action, turn), true);
    assert.ok(hardA.stats.depthReached >= 2);
    // Repeated deterministic call with zero-variance RNG produces same action (uncorrupted TT storage)
    const hardB = chooseAIMoveWithStats(state, 'hard', () => 0.5);
    assert.deepEqual(hardB.action, hardA.action);
  }

  // 2. Expert handles jump-win threat cleanly via quiescence & stays within bounded time
  const jumpThreatBlue = makeState({
    positions: { blue: { row: 7, col: 4 }, red: { row: 6, col: 4 } },
    wallsLeft: { blue: 2, red: 0 },
    turn: 'blue',
  });
  const expJump = chooseAIMoveWithStats(jumpThreatBlue, 'expert', () => 0.5, { timeBudgetMs: 140 });
  assert.ok(expJump.action !== null);
  assert.equal(isActionLegal(jumpThreatBlue, expJump.action, 'blue'), true);
  const afterExpJump = applyAction(jumpThreatBlue, expJump.action).nextState;
  assert.equal(
    getLegalMoves(afterExpJump, 'red').some((m) => m.row === 8),
    false,
    `Expert allowed immediate Red jump-win: ${JSON.stringify(expJump.action)}`,
  );
  assert.ok(expJump.stats.elapsedMs < 350);

  // 3. Expert handles an unblockable chute threat without crashing or stalling
  const unblockableChute = makeState({
    positions: { blue: { row: 1, col: 4 }, red: { row: 3, col: 4 } },
    wallsLeft: { blue: 0, red: 2 },
    walls: [
      { row: 0, col: 3, orientation: 'V', owner: 'blue', placedAtTurn: 1 },
      { row: 0, col: 4, orientation: 'V', owner: 'red', placedAtTurn: 2 },
    ],
    turn: 'red',
  });
  const expChute = chooseAIMoveWithStats(unblockableChute, 'expert', () => 0.5, { timeBudgetMs: 140 });
  assert.ok(expChute.action !== null);
  assert.equal(isActionLegal(unblockableChute, expChute.action, 'red'), true);
  assert.ok(expChute.stats.elapsedMs < 350);

  // 4. Expert finds defensive wall when opponent can jump-win in a narrow corridor
  const corridorJump = makeState({
    positions: { blue: { row: 2, col: 4 }, red: { row: 1, col: 4 } },
    wallsLeft: { blue: 0, red: 2 },
    walls: [
      { row: 0, col: 2, orientation: 'V', owner: 'blue', placedAtTurn: 1 },
      { row: 0, col: 5, orientation: 'V', owner: 'red', placedAtTurn: 2 },
    ],
    turn: 'red',
  });
  const expCor = chooseAIMoveWithStats(corridorJump, 'expert', () => 0.5, { timeBudgetMs: 140 });
  assert.ok(expCor.action !== null);
  assert.equal(isActionLegal(corridorJump, expCor.action, 'red'), true);
  const afterCor = applyAction(corridorJump, expCor.action).nextState;
  assert.equal(getLegalMoves(afterCor, 'blue').some((m) => m.row === 0), false);
});


