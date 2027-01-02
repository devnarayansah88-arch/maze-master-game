import {
  buildWallGrid,
  canPlaceWallGeometry,
  getLegalMovesFromGrid,
  getShortestPathDistanceInGrid,
  getShortestPathInGrid,
  GOAL_ROW,
  isActionLegal,
  isInsideWallGrid,
  otherPlayer,
  validateWallPlacementInGrid,
  type WallGrid,
} from './rules';
import {
  WALL_GRID_SIZE,
  type AIDifficulty,
  type Coord,
  type GameAction,
  type GameState,
  type Orientation,
  type Player,
} from './types';

interface SimState {
  grid: WallGrid;
  positions: Record<Player, Coord>;
  wallsLeft: Record<Player, number>;
  turn: Player;
}

interface CandidateWall {
  row: number;
  col: number;
  orientation: Orientation;
  impactScore: number;
}

const INF = 100000;

/**
 * Returns true only when the player has at least one whole wall available to place.
 */
function hasWallsAvailable(count: number): boolean {
  return typeof count === 'number' && Number.isFinite(count) && Math.floor(count) >= 1;
}

/**
 * Returns recent positions visited by `player` (most recent first) to discourage oscillation.
 */
function getRecentPositions(state: GameState, player: Player, limit: number = 6): Coord[] {
  const recent: Coord[] = [];
  if (!Array.isArray(state.history)) return recent;
  for (let i = state.history.length - 1; i >= 0 && recent.length < limit; i--) {
    const entry = state.history[i];
    if (
      entry &&
      entry.player === player &&
      entry.action &&
      entry.action.type === 'move' &&
      isValidCoord(entry.prevPos)
    ) {
      recent.push(entry.prevPos);
    }
  }
  return recent;
}

function isValidPlayer(value: unknown): value is Player {
  return value === 'blue' || value === 'red';
}

function isValidCoord(value: unknown): value is Coord {
  if (!value || typeof value !== 'object') return false;
  const c = value as Partial<Coord>;
  return (
    typeof c.row === 'number' &&
    typeof c.col === 'number' &&
    Number.isInteger(c.row) &&
    Number.isInteger(c.col) &&
    c.row >= 0 &&
    c.row <= WALL_GRID_SIZE &&
    c.col >= 0 &&
    c.col <= WALL_GRID_SIZE
  );
}

function isValidWallEntry(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const w = value as { row?: unknown; col?: unknown; orientation?: unknown };
  return (
    typeof w.row === 'number' &&
    typeof w.col === 'number' &&
    Number.isInteger(w.row) &&
    Number.isInteger(w.col) &&
    w.row >= 0 &&
    w.row < WALL_GRID_SIZE &&
    w.col >= 0 &&
    w.col < WALL_GRID_SIZE &&
    (w.orientation === 'H' || w.orientation === 'V')
  );
}

function isValidAIState(state: unknown): state is GameState {
  if (!state || typeof state !== 'object') return false;
  const s = state as Partial<GameState>;
  if (s.winner !== null) return false;
  if (!isValidPlayer(s.turn)) return false;
  if (!s.positions || typeof s.positions !== 'object') return false;
  if (!isValidCoord(s.positions.blue) || !isValidCoord(s.positions.red)) return false;
  if (s.positions.blue.row === s.positions.red.row && s.positions.blue.col === s.positions.red.col) {
    return false;
  }
  if (!s.wallsLeft || typeof s.wallsLeft !== 'object') return false;
  if (
    typeof s.wallsLeft.blue !== 'number' ||
    !Number.isFinite(s.wallsLeft.blue) ||
    typeof s.wallsLeft.red !== 'number' ||
    !Number.isFinite(s.wallsLeft.red)
  ) {
    return false;
  }
  if (!Array.isArray(s.walls) || !s.walls.every(isValidWallEntry)) return false;
  if (!Array.isArray(s.history)) return false;
  return true;
}

function repetitionPenalty(target: Coord, recent: Coord[]): number {
  let penalty = 0;
  for (let i = 0; i < recent.length; i++) {
    if (recent[i].row === target.row && recent[i].col === target.col) {
      // Strongest penalty for immediately reversing the last move
      penalty += i === 0 ? 4.5 : Math.max(0.8, 2.5 - i * 0.4);
    }
  }
  return penalty;
}

/**
 * Generates high-value candidate walls focused along both players' shortest paths,
 * adjacent to pawns, and extending existing walls (far faster & stronger than checking all 128).
 */
function generateCandidateWalls(
  sim: SimState,
  perspective: Player,
  maxCandidates: number,
  allowSelfDefense: boolean,
): CandidateWall[] {
  const active = sim.turn;
  // Strictly disable wall placement candidates when active player has fewer than 1 wall left
  if (!hasWallsAvailable(sim.wallsLeft[active]) || maxCandidates <= 0) return [];

  const opp = otherPlayer(active);
  const myBaseDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]);
  const oppBaseDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);

  const oppPath = getShortestPathInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
  const myPath = allowSelfDefense
    ? getShortestPathInGrid(sim.grid, sim.positions[active], GOAL_ROW[active])
    : [];

  const seen = new Uint8Array(WALL_GRID_SIZE * WALL_GRID_SIZE * 2);
  const candidates: CandidateWall[] = [];

  const tryAdd = (row: number, col: number, orientation: Orientation) => {
    if (!isInsideWallGrid(row, col)) return;
    const key = (row * WALL_GRID_SIZE + col) * 2 + (orientation === 'H' ? 0 : 1);
    if (seen[key]) return;
    seen[key] = 1;

    const geo = canPlaceWallGeometry(sim.grid, row, col, orientation);
    if (!geo.valid) return;

    const idx = row * WALL_GRID_SIZE + col;
    const arr = orientation === 'H' ? sim.grid.h : sim.grid.v;
    arr[idx] = 1;

    const newMyDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]);
    const newOppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);

    arr[idx] = 0;

    if (newMyDist === -1 || newOppDist === -1) return;

    const oppGain = newOppDist - oppBaseDist;
    const selfLoss = newMyDist - myBaseDist;
    const netGain = oppGain - selfLoss;

    const distFromOpp =
      Math.abs(row - sim.positions[opp].row) + Math.abs(col - sim.positions[opp].col);
    const proximityBonus = distFromOpp <= 3 ? 0.35 : 0;

    if (oppGain > 0 || (allowSelfDefense && netGain >= 0 && Math.abs(row - sim.positions[active].row) <= 2)) {
      const weight = active === perspective ? 1 : 1;
      candidates.push({
        row,
        col,
        orientation,
        impactScore: (netGain * 1.4 + oppGain * 0.4 + proximityBonus) * weight,
      });
    }
  };

  // Focus heavily on blocking edges along opponent's shortest path
  for (let i = 0; i < Math.min(oppPath.length - 1, 9); i++) {
    const a = oppPath[i];
    const b = oppPath[i + 1];
    if (a.col === b.col) {
      const r = Math.min(a.row, b.row);
      tryAdd(r, a.col, 'H');
      tryAdd(r, a.col - 1, 'H');
    } else {
      const c = Math.min(a.col, b.col);
      tryAdd(a.row, c, 'V');
      tryAdd(a.row - 1, c, 'V');
    }
  }

  // Side-channel walls near opponent pawn for zig-zag traps
  const opR = sim.positions[opp].row;
  const opC = sim.positions[opp].col;
  for (let dr = -2; dr <= 1; dr++) {
    for (let dc = -2; dc <= 1; dc++) {
      tryAdd(opR + dr, opC + dc, 'H');
      tryAdd(opR + dr, opC + dc, 'V');
    }
  }

  // Optional defensive walls along our own immediate path
  if (allowSelfDefense && myPath.length > 1) {
    for (let i = 0; i < Math.min(myPath.length - 1, 3); i++) {
      const a = myPath[i];
      if (a.row > 0 && a.row < WALL_GRID_SIZE) {
        tryAdd(a.row, a.col, 'V');
        tryAdd(a.row, a.col - 1, 'V');
      }
    }
  }

  candidates.sort((a, b) => b.impactScore - a.impactScore);
  return candidates.slice(0, maxCandidates);
}

/**
 * Tie-breaker for terminal win/loss positions so the AI still prefers shorter
 * distance to its own goal and longer distance for the opponent.
 * Bounded to [-81, +81], strictly smaller than the ply margin (depth * 200)
 * and strictly larger than root tie-break noise (+/-0.025).
 */
function terminalProgressTieBreak(sim: SimState, perspective: Player): number {
  const opp = otherPlayer(perspective);
  const rawMy = getShortestPathDistanceInGrid(sim.grid, sim.positions[perspective], GOAL_ROW[perspective]);
  const rawOpp = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
  const safeMy = rawMy === -1 ? 81 : rawMy;
  const safeOpp = rawOpp === -1 ? 81 : rawOpp;
  return safeOpp - safeMy;
}

/**
 * Evaluates position from `perspective` player's point of view (higher is better).
 */
function evaluateSim(sim: SimState, perspective: Player): number {
  const opp = otherPlayer(perspective);

  if (sim.positions[perspective].row === GOAL_ROW[perspective]) {
    return INF + terminalProgressTieBreak(sim, perspective);
  }
  if (sim.positions[opp].row === GOAL_ROW[opp]) {
    return -INF + terminalProgressTieBreak(sim, perspective);
  }

  const myDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[perspective], GOAL_ROW[perspective]);
  const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);

  if (myDist === -1) return -INF + 100;
  if (oppDist === -1) return INF - 100;

  // Distance difference is primary objective
  let score = (oppDist - myDist) * 14;

  // Tempo bonus: being the player to move is worth ~half a step
  score += sim.turn === perspective ? 4.2 : -4.2;

  // Wall inventory value (~0.71–0.89 steps per wall; properly evaluates 0-wall states as 0)
  const myWalls = Math.max(0, sim.wallsLeft[perspective]);
  const oppWalls = Math.max(0, sim.wallsLeft[opp]);
  const myWallVal = myWalls * (10.0 + Math.min(oppDist, 8) * 0.3);
  const oppWallVal = oppWalls * (10.0 + Math.min(myDist, 8) * 0.3);
  score += myWallVal - oppWallVal;

  // Subtle positional rewards: center control & mobility
  const centerBonus =
    (4 - Math.abs(sim.positions[perspective].col - 4)) * 0.35 -
    (4 - Math.abs(sim.positions[opp].col - 4)) * 0.35;
  score += centerBonus;

  const myMobility = getLegalMovesFromGrid(sim.grid, sim.positions[perspective], sim.positions[opp]).length;
  const oppMobility = getLegalMovesFromGrid(sim.grid, sim.positions[opp], sim.positions[perspective]).length;
  score += (myMobility - oppMobility) * 0.45;

  // Critical threat urgency
  if (oppDist <= 2 && myDist > oppDist) {
    score -= (3 - oppDist) * 10;
  }
  if (myDist <= 2 && myDist < oppDist) {
    score += (3 - myDist) * 10;
  }

  return score;
}

function getOrderedMoves(sim: SimState, player: Player, recentPositions?: Coord[]): Coord[] {
  const opp = otherPlayer(player);
  const moves = getLegalMovesFromGrid(sim.grid, sim.positions[player], sim.positions[opp]);
  const goal = GOAL_ROW[player];
  return moves
    .map((to) => {
      if (to.row === goal) {
        return { to, score: -INF };
      }
      const rawDist = getShortestPathDistanceInGrid(sim.grid, to, goal);
      // Treat unreachable (-1) as worst possible distance instead of sorting it first!
      const safeDist = rawDist === -1 ? INF : rawDist;
      const rep = recentPositions ? repetitionPenalty(to, recentPositions) * 0.4 : 0;
      const centerPref = Math.abs(to.col - 4) * 0.01;
      return { to, score: safeDist + rep + centerPref };
    })
    .sort((a, b) => a.score - b.score)
    .map((entry) => entry.to);
}

function alphabeta(
  sim: SimState,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  perspective: Player,
  maxWallsPerNode: number,
): number {
  const opp = otherPlayer(perspective);
  if (sim.positions[perspective].row === GOAL_ROW[perspective]) {
    return INF + depth * 200 + terminalProgressTieBreak(sim, perspective);
  }
  if (sim.positions[opp].row === GOAL_ROW[opp]) {
    return -INF - depth * 200 + terminalProgressTieBreak(sim, perspective);
  }
  if (depth === 0) return evaluateSim(sim, perspective);

  const active = sim.turn;
  const moves = getOrderedMoves(sim, active);
  const activeCanWall = hasWallsAvailable(sim.wallsLeft[active]);
  const walls =
    activeCanWall && maxWallsPerNode > 0
      ? depth >= 2
        ? generateCandidateWalls(sim, perspective, maxWallsPerNode, false)
        : generateCandidateWalls(sim, perspective, Math.max(2, Math.floor(maxWallsPerNode / 2)), false)
      : [];

  // Safely evaluate position if no moves or walls exist at this node
  if (moves.length === 0 && walls.length === 0) {
    return evaluateSim(sim, perspective);
  }

  const prevPos = sim.positions[active];

  if (maximizing) {
    let best = -Infinity;
    for (let i = 0; i < moves.length; i++) {
      sim.positions[active] = moves[i];
      sim.turn = otherPlayer(active);
      const val = alphabeta(sim, depth - 1, alpha, beta, false, perspective, maxWallsPerNode);
      sim.turn = active;
      sim.positions[active] = prevPos;
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (beta <= alpha) return best;
    }
    if (activeCanWall) {
      for (let i = 0; i < walls.length; i++) {
        const w = walls[i];
        if (w.impactScore <= 0.25) continue;
        const idx = w.row * WALL_GRID_SIZE + w.col;
        const arr = w.orientation === 'H' ? sim.grid.h : sim.grid.v;
        arr[idx] = 1;
        sim.wallsLeft[active]--;
        sim.turn = otherPlayer(active);
        const val = alphabeta(sim, depth - 1, alpha, beta, false, perspective, maxWallsPerNode);
        sim.turn = active;
        sim.wallsLeft[active]++;
        arr[idx] = 0;
        if (val > best) best = val;
        if (best > alpha) alpha = best;
        if (beta <= alpha) return best;
      }
    }
    return Number.isFinite(best) ? best : evaluateSim(sim, perspective);
  } else {
    let best = Infinity;
    for (let i = 0; i < moves.length; i++) {
      sim.positions[active] = moves[i];
      sim.turn = otherPlayer(active);
      const val = alphabeta(sim, depth - 1, alpha, beta, true, perspective, maxWallsPerNode);
      sim.turn = active;
      sim.positions[active] = prevPos;
      if (val < best) best = val;
      if (best < beta) beta = best;
      if (beta <= alpha) return best;
    }
    if (activeCanWall) {
      for (let i = 0; i < walls.length; i++) {
        const w = walls[i];
        if (w.impactScore <= 0.25) continue;
        const idx = w.row * WALL_GRID_SIZE + w.col;
        const arr = w.orientation === 'H' ? sim.grid.h : sim.grid.v;
        arr[idx] = 1;
        sim.wallsLeft[active]--;
        sim.turn = otherPlayer(active);
        const val = alphabeta(sim, depth - 1, alpha, beta, true, perspective, maxWallsPerNode);
        sim.turn = active;
        sim.wallsLeft[active]++;
        arr[idx] = 0;
        if (val < best) best = val;
        if (best < beta) beta = best;
        if (beta <= alpha) return best;
      }
    }
    return Number.isFinite(best) ? best : evaluateSim(sim, perspective);
  }
}

function chooseEasyMove(state: GameState, aiPlayer: Player, rng: () => number): GameAction | null {
  const sim: SimState = {
    grid: buildWallGrid(state.walls),
    positions: { blue: { ...state.positions.blue }, red: { ...state.positions.red } },
    wallsLeft: { ...state.wallsLeft },
    turn: aiPlayer,
  };

  const recent = getRecentPositions(state, aiPlayer);
  const moves = getOrderedMoves(sim, aiPlayer, recent);
  if (moves.length === 0) return null;

  // Immediate win check
  if (moves[0].row === GOAL_ROW[aiPlayer]) {
    return { type: 'move', to: moves[0] };
  }

  // 18% chance to try a simple legal wall near the opponent (only if walls remain)
  if (hasWallsAvailable(sim.wallsLeft[aiPlayer]) && rng() < 0.18) {
    const walls = generateCandidateWalls(sim, aiPlayer, 5, false);
    const viable = walls.filter((w) => w.impactScore > 0.5);
    if (viable.length > 0) {
      const picked = viable[Math.floor(rng() * viable.length)];
      if (
        validateWallPlacementInGrid(sim.grid, sim.positions, picked.row, picked.col, picked.orientation).valid
      ) {
        return {
          type: 'wall',
          wall: { row: picked.row, col: picked.col, orientation: picked.orientation },
        };
      }
    }
  }

  // Usually move toward goal, occasionally pick 2nd best legal move if not a pure reversal
  // or a steep retreat away from the goal.
  if (moves.length > 1 && rng() < 0.35 && repetitionPenalty(moves[1], recent) === 0) {
    const bestDist = getShortestPathDistanceInGrid(sim.grid, moves[0], GOAL_ROW[aiPlayer]);
    const altDist = getShortestPathDistanceInGrid(sim.grid, moves[1], GOAL_ROW[aiPlayer]);
    if (altDist !== -1 && (bestDist === -1 || altDist <= bestDist + 1)) {
      return { type: 'move', to: moves[1] };
    }
  }
  return { type: 'move', to: moves[0] };
}

function chooseMediumMove(state: GameState, aiPlayer: Player, rng: () => number): GameAction | null {
  const opp = otherPlayer(aiPlayer);
  const sim: SimState = {
    grid: buildWallGrid(state.walls),
    positions: { blue: { ...state.positions.blue }, red: { ...state.positions.red } },
    wallsLeft: { ...state.wallsLeft },
    turn: aiPlayer,
  };

  const recent = getRecentPositions(state, aiPlayer);
  const moves = getOrderedMoves(sim, aiPlayer, recent);
  if (moves.length === 0) return null;

  if (moves[0].row === GOAL_ROW[aiPlayer]) {
    return { type: 'move', to: moves[0] };
  }

  const myDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[aiPlayer], GOAL_ROW[aiPlayer]);
  const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);

  // Consider strategic blocking wall ONLY when walls remain
  if (hasWallsAvailable(sim.wallsLeft[aiPlayer]) && myDist !== -1 && oppDist !== -1) {
    const walls = generateCandidateWalls(sim, aiPlayer, 10, false);
    if (walls.length > 0) {
      const bestWall = walls[0];
      const idx = bestWall.row * WALL_GRID_SIZE + bestWall.col;
      const arr = bestWall.orientation === 'H' ? sim.grid.h : sim.grid.v;
      arr[idx] = 1;
      const newMyDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[aiPlayer], GOAL_ROW[aiPlayer]);
      const newOppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
      arr[idx] = 0;

      const netDelta = newOppDist - oppDist - (newMyDist - myDist);
      const shouldBlock =
        (netDelta >= 2 && (oppDist <= myDist + 1 || oppDist <= 4)) ||
        (oppDist <= 2 && netDelta >= 1) ||
        (netDelta >= 1 && rng() < 0.25 && oppDist <= 6);

      if (
        shouldBlock &&
        newMyDist !== -1 &&
        newOppDist !== -1 &&
        validateWallPlacementInGrid(sim.grid, sim.positions, bestWall.row, bestWall.col, bestWall.orientation).valid
      ) {
        return {
          type: 'wall',
          wall: {
            row: bestWall.row,
            col: bestWall.col,
            orientation: bestWall.orientation,
          },
        };
      }
    }
  }

  return { type: 'move', to: moves[0] };
}

function chooseSearchMove(
  state: GameState,
  aiPlayer: Player,
  depth: number,
  maxRootWalls: number,
  maxInnerWalls: number,
  rng: () => number,
): GameAction | null {
  const sim: SimState = {
    grid: buildWallGrid(state.walls),
    positions: { blue: { ...state.positions.blue }, red: { ...state.positions.red } },
    wallsLeft: { ...state.wallsLeft },
    turn: aiPlayer,
  };

  const recent = getRecentPositions(state, aiPlayer);
  const moves = getOrderedMoves(sim, aiPlayer, recent);
  if (moves.length === 0) return null;

  if (moves[0].row === GOAL_ROW[aiPlayer]) {
    return { type: 'move', to: moves[0] };
  }

  // Strictly disable wall candidates when AI has fewer than 1 wall left
  const aiCanWall = hasWallsAvailable(sim.wallsLeft[aiPlayer]);
  const rootWalls =
    aiCanWall && maxRootWalls > 0
      ? generateCandidateWalls(sim, aiPlayer, maxRootWalls, true)
      : [];

  let bestScore = -Infinity;
  let bestAction: GameAction = { type: 'move', to: moves[0] };
  let alpha = -Infinity;
  const beta = Infinity;
  const prevPos = sim.positions[aiPlayer];

  // Evaluate pawn moves first for strong alpha-beta pruning
  for (let i = 0; i < moves.length; i++) {
    sim.positions[aiPlayer] = moves[i];
    sim.turn = otherPlayer(aiPlayer);
    const rawVal = alphabeta(sim, depth - 1, alpha, beta, false, aiPlayer, maxInnerWalls);
    const rep = repetitionPenalty(moves[i], recent);
    // In forced win/loss lines, keep repetition penalty strictly below 1 step of goal progress
    const appliedRep = Math.abs(rawVal) >= INF - 1000 ? Math.min(0.45, rep * 0.05) : rep;
    const val = rawVal - appliedRep + (rng() - 0.5) * 0.05;
    sim.turn = aiPlayer;
    sim.positions[aiPlayer] = prevPos;

    if (val > bestScore) {
      bestScore = val;
      bestAction = { type: 'move', to: moves[i] };
    }
    if (bestScore > alpha) alpha = bestScore;
  }

  // Evaluate top candidate walls ONLY if AI still has walls remaining
  if (aiCanWall) {
    for (let i = 0; i < rootWalls.length; i++) {
      const w = rootWalls[i];
      if (!validateWallPlacementInGrid(sim.grid, sim.positions, w.row, w.col, w.orientation).valid) {
        continue;
      }
      const idx = w.row * WALL_GRID_SIZE + w.col;
      const arr = w.orientation === 'H' ? sim.grid.h : sim.grid.v;
      arr[idx] = 1;
      sim.wallsLeft[aiPlayer]--;
      sim.turn = otherPlayer(aiPlayer);
      const val =
        alphabeta(sim, depth - 1, alpha, beta, false, aiPlayer, maxInnerWalls) +
        (rng() - 0.5) * 0.05;
      sim.turn = aiPlayer;
      sim.wallsLeft[aiPlayer]++;
      arr[idx] = 0;

      if (val > bestScore) {
        bestScore = val;
        bestAction = {
          type: 'wall',
          wall: { row: w.row, col: w.col, orientation: w.orientation },
        };
      }
      if (bestScore > alpha) alpha = bestScore;
    }
  }

  return bestAction;
}

/**
 * Evaluates all legal pawn moves and returns the best strategic legal pawn move,
 * avoiding immediate oscillation and breaking ties toward center control.
 */
export function chooseBestLegalPawnMove(
  state: GameState,
  player?: Player,
): GameAction | null {
  if (!isValidAIState(state)) return null;
  const active = isValidPlayer(player) ? player : state.turn;
  const sim: SimState = {
    grid: buildWallGrid(state.walls),
    positions: { blue: { ...state.positions.blue }, red: { ...state.positions.red } },
    wallsLeft: { ...state.wallsLeft },
    turn: active,
  };
  const orderedMoves = getOrderedMoves(sim, active, getRecentPositions(state, active));
  for (let i = 0; i < orderedMoves.length; i++) {
    const candidate: GameAction = { type: 'move', to: orderedMoves[i] };
    if (isActionLegal(state, candidate, active)) {
      return candidate;
    }
  }
  return null;
}

/**
 * Safe variant returning null instead of throwing when no legal moves exist.
 */
export function chooseSafeAIMove(
  state: GameState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): GameAction | null {
  if (!isValidAIState(state)) return null;
  const aiPlayer = state.turn;
  const safeRng = typeof rng === 'function' ? rng : Math.random;
  const aiCanWall = hasWallsAvailable(state.wallsLeft[aiPlayer]);
  const blueWalls = Math.max(0, Math.floor(state.wallsLeft.blue));
  const redWalls = Math.max(0, Math.floor(state.wallsLeft.red));
  let chosen: GameAction | null = null;

  switch (difficulty) {
    case 'easy':
      chosen = chooseEasyMove(state, aiPlayer, safeRng);
      break;
    case 'medium':
      chosen = chooseMediumMove(state, aiPlayer, safeRng);
      break;
    case 'hard': {
      const bothEmpty = blueWalls === 0 && redWalls === 0;
      const opp = otherPlayer(aiPlayer);
      const oppDist = !aiCanWall
        ? getShortestPathDistanceInGrid(
            buildWallGrid(state.walls),
            state.positions[opp],
            GOAL_ROW[opp],
          )
        : 99;
      const depth = bothEmpty ? 4 : !aiCanWall ? (oppDist !== -1 && oppDist <= 2 ? 4 : 3) : 2;
      chosen = chooseSearchMove(
        state,
        aiPlayer,
        depth,
        aiCanWall ? 10 : 0,
        bothEmpty ? 0 : oppDist !== -1 && oppDist <= 2 && !aiCanWall ? 2 : 5,
        safeRng,
      );
      break;
    }
    case 'expert': {
      const totalWallsLeft = blueWalls + redWalls;
      const depth = totalWallsLeft === 0 ? 5 : totalWallsLeft <= 6 ? 4 : 3;
      chosen = chooseSearchMove(
        state,
        aiPlayer,
        depth,
        aiCanWall ? 10 : 0,
        totalWallsLeft === 0 ? 0 : 5,
        safeRng,
      );
      break;
    }
    default:
      return null;
  }

  // Strictly block any wall action if AI has fewer than 1 wall left
  if (chosen && chosen.type === 'wall' && !aiCanWall) {
    chosen = null;
  }

  // Final safety guarantee: never return an illegal move
  if (chosen && isActionLegal(state, chosen, aiPlayer)) {
    return chosen;
  }

  // Fallback to best available legal pawn move (avoiding repetition)
  return chooseBestLegalPawnMove(state, aiPlayer);
}

/**
 * Selects a guaranteed-legal strategic action for the AI player.
 */
export function chooseAIMove(
  state: GameState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
): GameAction {
  const action = chooseSafeAIMove(state, difficulty, rng);
  if (action) return action;
  throw new Error('No legal moves available for AI');
}
