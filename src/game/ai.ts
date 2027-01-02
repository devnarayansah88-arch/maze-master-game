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
import type { HumanStrategyInsights } from './humanLearning';

interface SimState {
  grid: WallGrid;
  positions: Record<Player, Coord>;
  wallsLeft: Record<Player, number>;
  turn: Player;
  hLo: number;
  hHi: number;
}

interface CandidateWall {
  row: number;
  col: number;
  orientation: Orientation;
  impactScore: number;
  oppGain: number;
  netGain: number;
}

export interface AISearchStats {
  depthReached: number;
  nodes: number;
  ttHits: number;
  qNodes: number;
  elapsedMs: number;
}

export interface AIDecisionResult {
  action: GameAction | null;
  stats: AISearchStats;
}

export interface AISearchOptions {
  timeBudgetMs?: number;
  learning?: HumanStrategyInsights | null;
}

const INF = 100000;
const TT_MATE_THRESHOLD = INF - 12000;
const PLY_MATE_STEP = 200;

// Transposition table constants (bounded fixed-size open-addressing arrays for mobile memory safety)
const TT_BITS = 15; // 32,768 slots (~1 MB total typed arrays, zero GC churn)
const TT_SIZE = 1 << TT_BITS;
const TT_MASK = TT_SIZE - 1;
const TT_EXACT = 1;
const TT_LOWER = 2;
const TT_UPPER = 3;

// Fixed-size TT storage reused across searches (generation-stamped so clearing is O(1))
const ttGen = new Uint16Array(TT_SIZE);
const ttKeyLo = new Int32Array(TT_SIZE);
const ttKeyHi = new Int32Array(TT_SIZE);
const ttDepth = new Int8Array(TT_SIZE);
const ttFlag = new Uint8Array(TT_SIZE);
const ttScore = new Float64Array(TT_SIZE);
const ttBestCode = new Int32Array(TT_SIZE);
let currentTTGen = 1;

function nextTTGeneration(): void {
  currentTTGen = (currentTTGen + 1) & 0xffff;
  if (currentTTGen === 0) {
    ttGen.fill(0);
    currentTTGen = 1;
  }
}

// Compact action encoding for TT best-move hints & killer moves (always > 0; 0 = empty)
// Pawn move: 1 + (to.row * 9 + to.col)              -> 1..81
// Wall move: 100 + (row * 8 + col) * 2 + (H?0:1)    -> 100..227
function encodeMove(to: Coord): number {
  return 1 + to.row * 9 + to.col;
}

function encodeWall(row: number, col: number, orientation: Orientation): number {
  return 100 + (row * WALL_GRID_SIZE + col) * 2 + (orientation === 'H' ? 0 : 1);
}

// Deterministic Zobrist hashing tables (2 x 32-bit for negligible collision probability)
const Z_BOARD_CELLS = (WALL_GRID_SIZE + 1) * (WALL_GRID_SIZE + 1); // 81
const Z_WALL_SLOTS = WALL_GRID_SIZE * WALL_GRID_SIZE; // 64
const Z_MAX_WALLS = 11; // 0..10

function createZobristGenerator(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    // xorshift32
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return s | 0;
  };
}

const zGen = createZobristGenerator(0x517cc1b7);
const zPawnLo = [new Int32Array(Z_BOARD_CELLS), new Int32Array(Z_BOARD_CELLS)];
const zPawnHi = [new Int32Array(Z_BOARD_CELLS), new Int32Array(Z_BOARD_CELLS)];
const zWallHLo = new Int32Array(Z_WALL_SLOTS);
const zWallHHi = new Int32Array(Z_WALL_SLOTS);
const zWallVLo = new Int32Array(Z_WALL_SLOTS);
const zWallVHi = new Int32Array(Z_WALL_SLOTS);
const zWallsLeftLo = [new Int32Array(Z_MAX_WALLS), new Int32Array(Z_MAX_WALLS)];
const zWallsLeftHi = [new Int32Array(Z_MAX_WALLS), new Int32Array(Z_MAX_WALLS)];
const zTurnLo = zGen();
const zTurnHi = zGen();

for (let p = 0; p < 2; p++) {
  for (let i = 0; i < Z_BOARD_CELLS; i++) {
    zPawnLo[p][i] = zGen();
    zPawnHi[p][i] = zGen();
  }
  for (let w = 0; w < Z_MAX_WALLS; w++) {
    zWallsLeftLo[p][w] = zGen();
    zWallsLeftHi[p][w] = zGen();
  }
}
for (let i = 0; i < Z_WALL_SLOTS; i++) {
  zWallHLo[i] = zGen();
  zWallHHi[i] = zGen();
  zWallVLo[i] = zGen();
  zWallVHi[i] = zGen();
}

function playerIndex(p: Player): number {
  return p === 'blue' ? 0 : 1;
}

function clampWallHashCount(count: number): number {
  const n = Math.floor(count);
  if (n <= 0) return 0;
  if (n >= Z_MAX_WALLS - 1) return Z_MAX_WALLS - 1;
  return n;
}

function computeInitialHash(sim: SimState): void {
  let lo = 0;
  let hi = 0;
  const bIdx = sim.positions.blue.row * 9 + sim.positions.blue.col;
  const rIdx = sim.positions.red.row * 9 + sim.positions.red.col;
  lo ^= zPawnLo[0][bIdx] ^ zPawnLo[1][rIdx];
  hi ^= zPawnHi[0][bIdx] ^ zPawnHi[1][rIdx];

  const bW = clampWallHashCount(sim.wallsLeft.blue);
  const rW = clampWallHashCount(sim.wallsLeft.red);
  lo ^= zWallsLeftLo[0][bW] ^ zWallsLeftLo[1][rW];
  hi ^= zWallsLeftHi[0][bW] ^ zWallsLeftHi[1][rW];

  for (let i = 0; i < Z_WALL_SLOTS; i++) {
    if (sim.grid.h[i]) {
      lo ^= zWallHLo[i];
      hi ^= zWallHHi[i];
    }
    if (sim.grid.v[i]) {
      lo ^= zWallVLo[i];
      hi ^= zWallVHi[i];
    }
  }

  if (sim.turn === 'red') {
    lo ^= zTurnLo;
    hi ^= zTurnHi;
  }
  sim.hLo = lo;
  sim.hHi = hi;
}

function createSimState(state: GameState, active: Player): SimState {
  const sim: SimState = {
    grid: buildWallGrid(state.walls),
    positions: { blue: { ...state.positions.blue }, red: { ...state.positions.red } },
    wallsLeft: {
      blue: Math.max(0, Math.floor(state.wallsLeft.blue)),
      red: Math.max(0, Math.floor(state.wallsLeft.red)),
    },
    turn: active,
    hLo: 0,
    hHi: 0,
  };
  computeInitialHash(sim);
  return sim;
}

// Inline O(1) make/unmake helpers that keep Zobrist hashes synchronized
function makePawnMove(sim: SimState, player: Player, to: Coord): Coord {
  const prev = sim.positions[player];
  const pi = playerIndex(player);
  const oldIdx = prev.row * 9 + prev.col;
  const newIdx = to.row * 9 + to.col;
  sim.hLo ^= zPawnLo[pi][oldIdx] ^ zPawnLo[pi][newIdx] ^ zTurnLo;
  sim.hHi ^= zPawnHi[pi][oldIdx] ^ zPawnHi[pi][newIdx] ^ zTurnHi;
  sim.positions[player] = to;
  sim.turn = otherPlayer(player);
  return prev;
}

function unmakePawnMove(sim: SimState, player: Player, prev: Coord): void {
  const cur = sim.positions[player];
  const pi = playerIndex(player);
  const oldIdx = cur.row * 9 + cur.col;
  const newIdx = prev.row * 9 + prev.col;
  sim.hLo ^= zPawnLo[pi][oldIdx] ^ zPawnLo[pi][newIdx] ^ zTurnLo;
  sim.hHi ^= zPawnHi[pi][oldIdx] ^ zPawnHi[pi][newIdx] ^ zTurnHi;
  sim.positions[player] = prev;
  sim.turn = player;
}

function makeWallMove(sim: SimState, player: Player, row: number, col: number, orientation: Orientation): void {
  const idx = row * WALL_GRID_SIZE + col;
  const pi = playerIndex(player);
  const oldW = clampWallHashCount(sim.wallsLeft[player]);
  const newW = clampWallHashCount(sim.wallsLeft[player] - 1);
  if (orientation === 'H') {
    sim.grid.h[idx] = 1;
    sim.hLo ^= zWallHLo[idx];
    sim.hHi ^= zWallHHi[idx];
  } else {
    sim.grid.v[idx] = 1;
    sim.hLo ^= zWallVLo[idx];
    sim.hHi ^= zWallVHi[idx];
  }
  sim.hLo ^= zWallsLeftLo[pi][oldW] ^ zWallsLeftLo[pi][newW] ^ zTurnLo;
  sim.hHi ^= zWallsLeftHi[pi][oldW] ^ zWallsLeftHi[pi][newW] ^ zTurnHi;
  sim.wallsLeft[player]--;
  sim.turn = otherPlayer(player);
}

function unmakeWallMove(sim: SimState, player: Player, row: number, col: number, orientation: Orientation): void {
  const idx = row * WALL_GRID_SIZE + col;
  const pi = playerIndex(player);
  const curW = clampWallHashCount(sim.wallsLeft[player]);
  const oldW = clampWallHashCount(sim.wallsLeft[player] + 1);
  if (orientation === 'H') {
    sim.grid.h[idx] = 0;
    sim.hLo ^= zWallHLo[idx];
    sim.hHi ^= zWallHHi[idx];
  } else {
    sim.grid.v[idx] = 0;
    sim.hLo ^= zWallVLo[idx];
    sim.hHi ^= zWallVHi[idx];
  }
  sim.hLo ^= zWallsLeftLo[pi][curW] ^ zWallsLeftLo[pi][oldW] ^ zTurnLo;
  sim.hHi ^= zWallsLeftHi[pi][curW] ^ zWallsLeftHi[pi][oldW] ^ zTurnHi;
  sim.wallsLeft[player]++;
  sim.turn = player;
}

function ttStore(
  hLo: number,
  hHi: number,
  depth: number,
  flag: number,
  score: number,
  ply: number,
  bestCode: number,
): void {
  const slot = hLo & TT_MASK;
  // Always replace stale generation, or replace if deeper / exact
  if (
    ttGen[slot] !== currentTTGen ||
    depth >= ttDepth[slot] ||
    (flag === TT_EXACT && ttFlag[slot] !== TT_EXACT)
  ) {
    const sameKey = ttGen[slot] === currentTTGen && ttKeyLo[slot] === hLo && ttKeyHi[slot] === hHi;
    let stored = score;
    if (stored >= TT_MATE_THRESHOLD) stored += ply;
    else if (stored <= -TT_MATE_THRESHOLD) stored -= ply;
    ttGen[slot] = currentTTGen;
    ttKeyLo[slot] = hLo;
    ttKeyHi[slot] = hHi;
    ttDepth[slot] = depth;
    ttFlag[slot] = flag;
    ttScore[slot] = stored;
    if (bestCode > 0) {
      ttBestCode[slot] = bestCode;
    } else if (!sameKey) {
      ttBestCode[slot] = 0;
    }
  }
}

interface TTProbeResult {
  hit: boolean;
  flag: number;
  depth: number;
  score: number;
  bestCode: number;
}

function ttProbe(hLo: number, hHi: number, ply: number): TTProbeResult {
  const slot = hLo & TT_MASK;
  if (ttGen[slot] !== currentTTGen || ttKeyLo[slot] !== hLo || ttKeyHi[slot] !== hHi) {
    return { hit: false, flag: 0, depth: -1, score: 0, bestCode: 0 };
  }
  let s = ttScore[slot];
  if (s >= TT_MATE_THRESHOLD) s -= ply;
  else if (s <= -TT_MATE_THRESHOLD) s += ply;
  return {
    hit: true,
    flag: ttFlag[slot],
    depth: ttDepth[slot],
    score: s,
    bestCode: ttBestCode[slot],
  };
}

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
  maxCandidates: number,
  allowSelfDefense: boolean,
  ttBestCode: number = 0,
  killerCode: number = 0,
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
    const code = 100 + key;
    const orderBonus = code === ttBestCode ? 20 : code === killerCode ? 6 : 0;
    const threatBonus = oppBaseDist <= 2 && oppGain >= 1 ? 1.5 : 0;

    if (
      oppGain > 0 ||
      code === ttBestCode ||
      (allowSelfDefense && netGain >= 0 && Math.abs(row - sim.positions[active].row) <= 2)
    ) {
      candidates.push({
        row,
        col,
        orientation,
        impactScore: netGain * 1.45 + oppGain * 0.4 + proximityBonus + threatBonus + orderBonus,
        oppGain,
        netGain,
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
 * Returns true when `player` has at least one legal pawn move that reaches their goal row
 * immediately (covers orthogonal steps, straight jumps, and diagonal sidesteps).
 */
function hasImmediateWinningMove(sim: SimState, player: Player): boolean {
  const opp = otherPlayer(player);
  const goal = GOAL_ROW[player];
  const legal = getLegalMovesFromGrid(sim.grid, sim.positions[player], sim.positions[opp]);
  for (let i = 0; i < legal.length; i++) {
    if (legal[i].row === goal) return true;
  }
  return false;
}

/**
 * Returns true when placing wall `w` for `active` is legal and eliminates any immediate
 * opponent winning move (orthogonal, straight jump, or diagonal sidestep).
 */
function doesWallStopImmediateWin(sim: SimState, active: Player, w: CandidateWall): boolean {
  if (!validateWallPlacementInGrid(sim.grid, sim.positions, w.row, w.col, w.orientation).valid) {
    return false;
  }
  const opp = otherPlayer(active);
  makeWallMove(sim, active, w.row, w.col, w.orientation);
  const stillWins = hasImmediateWinningMove(sim, opp);
  unmakeWallMove(sim, active, w.row, w.col, w.orientation);
  return !stillWins;
}

/**
 * Generates emergency blocking walls when opponent can win on the very next move
 * (including via straight jump or diagonal sidestep, not just wall-only BFS distance === 1).
 * When `compareBest` is true, compares all valid blockers by net path gain instead of
 * returning the first match.
 */
function findImmediateBlockWall(
  sim: SimState,
  active: Player,
  compareBest: boolean = false,
): CandidateWall | null {
  if (!hasWallsAvailable(sim.wallsLeft[active])) return null;
  const opp = otherPlayer(active);
  const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
  const oppCanWinNow = oppDist === 1 || hasImmediateWinningMove(sim, opp);
  if (!oppCanWinNow) return null;

  const myBaseDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]);
  const walls = generateCandidateWalls(sim, compareBest ? 12 : 8, true);

  let bestWall: CandidateWall | null = null;
  let bestScore = -Infinity;

  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    if (!doesWallStopImmediateWin(sim, active, w)) continue;
    if (!compareBest) {
      return w;
    }
    // Score valid blockers by net distance swing, opponent delay, and own path safety
    const idx = w.row * WALL_GRID_SIZE + w.col;
    const arr = w.orientation === 'H' ? sim.grid.h : sim.grid.v;
    arr[idx] = 1;
    const newMyDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]);
    const newOppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
    arr[idx] = 0;
    if (newMyDist === -1 || newOppDist === -1) continue;
    const oppDelay = newOppDist - oppDist;
    const selfCost = newMyDist - myBaseDist;
    const score = (oppDelay - selfCost) * 10 + oppDelay * 2 + w.impactScore * 0.25;
    if (score > bestScore) {
      bestScore = score;
      bestWall = w;
    }
  }
  return bestWall;
}

/**
 * Tie-breaker for terminal win/loss positions from `perspective` player's POV.
 * Bounded to [-81, +81], strictly smaller than PLY_MATE_STEP (200) and larger than root noise.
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
 * Non-linear strategic wall economy value from one player's inventory.
 * Zero walls always evaluates strictly to 0.
 * Last 1–3 walls carry slightly higher marginal value when the opponent is still racing.
 */
function evaluateWallInventory(wallsLeft: number, oppDist: number, advanced: boolean): number {
  const w = Math.max(0, wallsLeft);
  if (w === 0) return 0;
  const basePerWall = 10.0 + Math.min(oppDist, 8) * 0.3;
  if (!advanced) {
    return w * basePerWall;
  }
  // Scarcity premium for retaining at least 1–2 tactical stopper walls against an active opponent
  const scarcity = oppDist <= 6 ? Math.min(w, 2) * 1.15 : Math.min(w, 2) * 0.45;
  return w * basePerWall + scarcity;
}

/**
 * Static evaluation from `perspective` (the side to move in negamax).
 * Higher score is better for `perspective`.
 */
function evaluateSim(sim: SimState, perspective: Player, advanced: boolean): number {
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

  const myWalls = Math.max(0, sim.wallsLeft[perspective]);
  const oppWalls = Math.max(0, sim.wallsLeft[opp]);

  // Primary objective: shortest-path race advantage
  let score = (oppDist - myDist) * 14;

  // Tempo bonus: being the player to move is worth ~half a step (more decisive in 0-wall endgames)
  const bothEmpty = myWalls === 0 && oppWalls === 0;
  if (sim.turn === perspective) {
    score += bothEmpty ? 6.5 : 4.2;
  } else {
    score -= bothEmpty ? 6.5 : 4.2;
  }

  // Strategic wall economy (zero walls evaluates cleanly to 0)
  score +=
    evaluateWallInventory(myWalls, oppDist, advanced) -
    evaluateWallInventory(oppWalls, myDist, advanced);

  // Positional factors: center control, forward progress tie-breaker, & pawn mobility
  const centerBonus =
    (4 - Math.abs(sim.positions[perspective].col - 4)) * (advanced ? 0.45 : 0.35) -
    (4 - Math.abs(sim.positions[opp].col - 4)) * (advanced ? 0.45 : 0.35);
  const myRowProgress = WALL_GRID_SIZE - Math.abs(sim.positions[perspective].row - GOAL_ROW[perspective]);
  const oppRowProgress = WALL_GRID_SIZE - Math.abs(sim.positions[opp].row - GOAL_ROW[opp]);
  score += centerBonus + (myRowProgress - oppRowProgress) * 0.2;

  const myMobility = getLegalMovesFromGrid(sim.grid, sim.positions[perspective], sim.positions[opp]).length;
  const oppMobility = getLegalMovesFromGrid(sim.grid, sim.positions[opp], sim.positions[perspective]).length;
  score += (myMobility - oppMobility) * (advanced ? 0.55 : 0.45);

  if (advanced) {
    // Pocket/trap penalty: being squeezed to <=1–2 legal exits while the opponent holds walls
    if (oppWalls > 0 && myMobility <= 2 && myDist > 2) {
      score -= (3 - myMobility) * 2.2;
    }
    if (myWalls > 0 && oppMobility <= 2 && oppDist > 2) {
      score += (3 - oppMobility) * 2.2;
    }

    // Endgame distance-compression reward when racing with no walls left
    if (bothEmpty) {
      const winnerEdge = myDist <= oppDist ? 1 : -1;
      if (myDist <= 3 || oppDist <= 3) {
        score += winnerEdge * 3.5;
      }
    }
  }

  // Critical threat urgency
  if (oppDist <= 2 && myDist > oppDist) {
    score -= (3 - oppDist) * 10;
  }
  if (myDist <= 2 && myDist < oppDist) {
    score += (3 - myDist) * 10;
  }

  return score;
}

function getOrderedMoves(
  sim: SimState,
  player: Player,
  recentPositions?: Coord[],
  ttBestCode: number = 0,
  killerCode: number = 0,
): Coord[] {
  const opp = otherPlayer(player);
  const moves = getLegalMovesFromGrid(sim.grid, sim.positions[player], sim.positions[opp]);
  const goal = GOAL_ROW[player];
  return moves
    .map((to) => {
      if (to.row === goal) {
        return { to, score: -INF };
      }
      const code = encodeMove(to);
      if (code === ttBestCode) {
        return { to, score: -INF + 10 };
      }
      const rawDist = getShortestPathDistanceInGrid(sim.grid, to, goal);
      // Treat unreachable (-1) as worst possible distance instead of sorting it first!
      const safeDist = rawDist === -1 ? INF : rawDist;
      const rep = recentPositions ? repetitionPenalty(to, recentPositions) * 0.4 : 0;
      const centerPref = Math.abs(to.col - 4) * 0.01;
      const killerBonus = code === killerCode ? -0.6 : 0;
      // Slight preference for straight jumps when distance ties are equal
      const isJump =
        Math.abs(to.row - sim.positions[player].row) + Math.abs(to.col - sim.positions[player].col) === 2
          ? -0.05
          : 0;
      return { to, score: safeDist + rep + centerPref + killerBonus + isJump };
    })
    .sort((a, b) => a.score - b.score)
    .map((entry) => entry.to);
}

interface SearchContext {
  deadlineMs: number;
  aborted: boolean;
  nodes: number;
  ttHits: number;
  qNodes: number;
  maxWallsPerNode: number;
  advancedEval: boolean;
  usePVS: boolean;
  useTT: boolean;
  useQuiescence: boolean;
  killers: Int32Array;
}

function checkDeadline(ctx: SearchContext): boolean {
  if (ctx.aborted) return true;
  if ((ctx.nodes & 63) === 0 && performance.now() >= ctx.deadlineMs) {
    ctx.aborted = true;
    return true;
  }
  return false;
}

/**
 * Lightweight tactical quiescence extension for forced endgame threats
 * (when either player is <= 2 steps from winning and walls may block or a pawn race finishes).
 * Strictly bounded to 1–2 plies of moves + urgent blocking walls to keep mobile latency low.
 */
function quiescence(
  sim: SimState,
  alpha: number,
  beta: number,
  ply: number,
  qDepth: number,
  ctx: SearchContext,
): number {
  ctx.nodes++;
  ctx.qNodes++;
  if (checkDeadline(ctx)) return 0;

  const active = sim.turn;
  const opp = otherPlayer(active);

  if (sim.positions[active].row === GOAL_ROW[active]) {
    return INF - ply * PLY_MATE_STEP + terminalProgressTieBreak(sim, active);
  }
  if (sim.positions[opp].row === GOAL_ROW[opp]) {
    return -INF + ply * PLY_MATE_STEP + terminalProgressTieBreak(sim, active);
  }

  // Always detect an immediate winning move for side to move
  const moves = getOrderedMoves(sim, active);
  if (moves.length > 0 && moves[0].row === GOAL_ROW[active]) {
    return INF - (ply + 1) * PLY_MATE_STEP + terminalProgressTieBreak(sim, active);
  }

  const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
  const oppImmediateWin = oppDist === 1 || hasImmediateWinningMove(sim, opp);

  // Forced threat: opponent wins on the very next move unless stopped by a wall or safe pawn move!
  // NEVER stand pat here because the active player cannot pass their turn.
  if (oppImmediateWin) {
    const forcedLossScore = -INF + (ply + 1) * PLY_MATE_STEP + terminalProgressTieBreak(sim, active);
    const activeCanWall = hasWallsAvailable(sim.wallsLeft[active]);
    const isJumpThreat = oppDist !== 1;

    // Collect up to 2 safe pawn escapes when threat comes from a jump/diagonal (stepping away removes it)
    const safeEscapes: Coord[] = [];
    if (isJumpThreat) {
      for (let i = 0; i < moves.length && safeEscapes.length < 2; i++) {
        const prev = makePawnMove(sim, active, moves[i]);
        const stillWins = hasImmediateWinningMove(sim, opp);
        unmakePawnMove(sim, active, prev);
        if (!stillWins) safeEscapes.push(moves[i]);
      }
    }

    if (qDepth <= 0) {
      // Unresolved threat at quiescence depth limit: verify whether any legal defense actually exists
      if (safeEscapes.length > 0) {
        return evaluateSim(sim, active, ctx.advancedEval);
      }
      if (activeCanWall && findImmediateBlockWall(sim, active, false) !== null) {
        // Defense exists but costs a wall — reflect conservative pressure instead of blind stand-pat
        return evaluateSim(sim, active, ctx.advancedEval) - 10;
      }
      return forcedLossScore;
    }

    let best = forcedLossScore;

    // Try safe pawn escapes first if a jump/diagonal threat can be stepped out of
    for (let i = 0; i < safeEscapes.length; i++) {
      const prev = makePawnMove(sim, active, safeEscapes[i]);
      const val = -quiescence(sim, -beta, -alpha, ply + 1, qDepth - 1, ctx);
      unmakePawnMove(sim, active, prev);
      if (ctx.aborted) return 0;
      if (val > best) best = val;
      if (best >= beta) return beta;
      if (best > alpha) alpha = best;
    }

    // Search up to 8 candidate blockers (evaluating up to 4 verified threat-stoppers recursively)
    // so valid blockers ranked 4th–8th are not missed while keeping search bounded.
    if (activeCanWall) {
      const blocks = generateCandidateWalls(sim, 8, isJumpThreat);
      let checkedBlockers = 0;
      for (let i = 0; i < blocks.length && checkedBlockers < 4; i++) {
        const w = blocks[i];
        if (!doesWallStopImmediateWin(sim, active, w)) continue;
        checkedBlockers++;
        makeWallMove(sim, active, w.row, w.col, w.orientation);
        const val = -quiescence(sim, -beta, -alpha, ply + 1, qDepth - 1, ctx);
        unmakeWallMove(sim, active, w.row, w.col, w.orientation);
        if (ctx.aborted) return 0;
        if (val > best) best = val;
        if (best >= beta) return beta;
        if (best > alpha) alpha = best;
      }
    }
    return best;
  }

  const standPat = evaluateSim(sim, active, ctx.advancedEval);
  if (qDepth <= 0) return standPat;

  const myDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[active], GOAL_ROW[active]);
  // Extend only when a pawn is very close to the goal line
  if (oppDist > 2 && myDist > 2) return standPat;

  if (standPat >= beta) return beta;
  if (standPat > alpha) alpha = standPat;

  // Check top pawn advance when racing at the goal line
  if (moves.length > 0 && (myDist <= 2 || oppDist <= 2)) {
    const prev = makePawnMove(sim, active, moves[0]);
    const val = -quiescence(sim, -beta, -alpha, ply + 1, qDepth - 1, ctx);
    unmakePawnMove(sim, active, prev);
    if (ctx.aborted) return 0;
    if (val >= beta) return beta;
    if (val > alpha) alpha = val;
  }

  return alpha;
}

/**
 * Negamax Alpha-Beta with Principal Variation Search (PVS), Zobrist Transposition Table,
 * killer-move ordering, and optional tactical quiescence extension.
 */
function negamax(
  sim: SimState,
  depth: number,
  ply: number,
  alpha: number,
  beta: number,
  ctx: SearchContext,
): number {
  ctx.nodes++;
  if (checkDeadline(ctx)) return 0;

  const active = sim.turn;
  const opp = otherPlayer(active);

  if (sim.positions[active].row === GOAL_ROW[active]) {
    return INF - ply * PLY_MATE_STEP + terminalProgressTieBreak(sim, active);
  }
  if (sim.positions[opp].row === GOAL_ROW[opp]) {
    return -INF + ply * PLY_MATE_STEP + terminalProgressTieBreak(sim, active);
  }

  if (depth <= 0) {
    return ctx.useQuiescence
      ? quiescence(sim, alpha, beta, ply, 1, ctx)
      : evaluateSim(sim, active, ctx.advancedEval);
  }

  const origAlpha = alpha;
  let ttBestCode = 0;
  if (ctx.useTT) {
    const probed = ttProbe(sim.hLo, sim.hHi, ply);
    if (probed.hit) {
      ttBestCode = probed.bestCode;
      if (probed.depth >= depth) {
        ctx.ttHits++;
        if (probed.flag === TT_EXACT) return probed.score;
        if (probed.flag === TT_LOWER && probed.score > alpha) alpha = probed.score;
        else if (probed.flag === TT_UPPER && probed.score < beta) beta = probed.score;
        if (alpha >= beta) return probed.score;
      }
    }
  }

  const killerCode = ply < ctx.killers.length ? ctx.killers[ply] : 0;
  const moves = getOrderedMoves(sim, active, undefined, ttBestCode, killerCode);
  const activeCanWall = hasWallsAvailable(sim.wallsLeft[active]);
  const wallBudget =
    activeCanWall && ctx.maxWallsPerNode > 0
      ? depth >= 2
        ? ctx.maxWallsPerNode
        : Math.max(2, Math.floor(ctx.maxWallsPerNode / 2))
      : 0;
  const walls =
    wallBudget > 0 ? generateCandidateWalls(sim, wallBudget, false, ttBestCode, killerCode) : [];

  if (moves.length === 0 && walls.length === 0) {
    return evaluateSim(sim, active, ctx.advancedEval);
  }

  let bestScore = -Infinity;
  let bestCode = 0;
  let searched = 0;

  // Try TT-suggested wall first if ttBestCode refers to a wall
  const tryTTWallFirst = ttBestCode >= 100 && walls.length > 0 && encodeWall(walls[0].row, walls[0].col, walls[0].orientation) === ttBestCode;

  const evalWallAt = (w: CandidateWall): number | null => {
    if (w.impactScore <= 0.25) return null;
    makeWallMove(sim, active, w.row, w.col, w.orientation);
    let val: number;
    if (ctx.usePVS && searched > 0) {
      val = -negamax(sim, depth - 1, ply + 1, -alpha - 0.01, -alpha, ctx);
      if (!ctx.aborted && val > alpha && val < beta) {
        val = -negamax(sim, depth - 1, ply + 1, -beta, -alpha, ctx);
      }
    } else {
      val = -negamax(sim, depth - 1, ply + 1, -beta, -alpha, ctx);
    }
    unmakeWallMove(sim, active, w.row, w.col, w.orientation);
    return val;
  };

  let wallStartIdx = 0;
  if (tryTTWallFirst) {
    wallStartIdx = 1;
    const w = walls[0];
    const val = evalWallAt(w);
    if (val !== null) {
      searched++;
      if (ctx.aborted) return 0;
      const code = encodeWall(w.row, w.col, w.orientation);
      if (val > bestScore) {
        bestScore = val;
        bestCode = code;
      }
      if (val > alpha) alpha = val;
      if (alpha >= beta) {
        if (ply < ctx.killers.length) ctx.killers[ply] = code;
        if (ctx.useTT) ttStore(sim.hLo, sim.hHi, depth, TT_LOWER, bestScore, ply, bestCode);
        return bestScore;
      }
    }
  }

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const code = encodeMove(m);
    const prev = makePawnMove(sim, active, m);
    let val: number;
    if (ctx.usePVS && searched > 0) {
      val = -negamax(sim, depth - 1, ply + 1, -alpha - 0.01, -alpha, ctx);
      if (!ctx.aborted && val > alpha && val < beta) {
        val = -negamax(sim, depth - 1, ply + 1, -beta, -alpha, ctx);
      }
    } else {
      val = -negamax(sim, depth - 1, ply + 1, -beta, -alpha, ctx);
    }
    unmakePawnMove(sim, active, prev);
    searched++;
    if (ctx.aborted) return 0;

    if (val > bestScore) {
      bestScore = val;
      bestCode = code;
    }
    if (val > alpha) alpha = val;
    if (alpha >= beta) {
      if (ply < ctx.killers.length) ctx.killers[ply] = code;
      if (ctx.useTT) ttStore(sim.hLo, sim.hHi, depth, TT_LOWER, bestScore, ply, bestCode);
      return bestScore;
    }
  }

  for (let i = wallStartIdx; i < walls.length; i++) {
    const w = walls[i];
    const code = encodeWall(w.row, w.col, w.orientation);
    const val = evalWallAt(w);
    if (val === null) continue;
    searched++;
    if (ctx.aborted) return 0;

    if (val > bestScore) {
      bestScore = val;
      bestCode = code;
    }
    if (val > alpha) alpha = val;
    if (alpha >= beta) {
      if (ply < ctx.killers.length) ctx.killers[ply] = code;
      if (ctx.useTT) ttStore(sim.hLo, sim.hHi, depth, TT_LOWER, bestScore, ply, bestCode);
      return bestScore;
    }
  }

  const finalScore = Number.isFinite(bestScore)
    ? bestScore
    : evaluateSim(sim, active, ctx.advancedEval);
  if (ctx.useTT && !ctx.aborted) {
    const flag = finalScore <= origAlpha ? TT_UPPER : TT_EXACT;
    ttStore(sim.hLo, sim.hHi, depth, flag, finalScore, ply, bestCode);
  }
  return finalScore;
}

/**
 * 1. EASY — Smart Beginner AI
 * Legal shortest-path awareness, spots own immediate win & opponent win threat,
 * places occasional net-positive walls, and applies controlled mistakes without illegal/steep retreats.
 */
/**
 * Computes a strictly bounded, confidence-gated tactical adjustment from observed human habits.
 * Always returns 0 when learning is absent/inactive or capped to keep forced wins, loss prevention,
 * and difficulty separation strictly dominant.
 */
function computeLearningBonus(
  action: GameAction,
  sim: SimState,
  aiPlayer: Player,
  insights: HumanStrategyInsights | null | undefined,
  maxAbsBonus: number,
): number {
  if (!insights || !insights.active || insights.confidence <= 0 || maxAbsBonus <= 0) {
    return 0;
  }
  const conf = Math.min(1, Math.max(0, insights.confidence));
  const opp = otherPlayer(aiPlayer);
  const oppCol = sim.positions[opp].col;
  let bonus = 0;

  if (action.type === 'move') {
    const col = action.to.col;
    // Gently contest the human's preferred flank (left/right lane bias)
    if (insights.preferredSide === 'left' && insights.sideStrength > 0.15) {
      if (col <= 3) bonus += 0.45 * insights.sideStrength;
      else if (col >= 6) bonus -= 0.2 * insights.sideStrength;
    } else if (insights.preferredSide === 'right' && insights.sideStrength > 0.15) {
      if (col >= 5) bonus += 0.45 * insights.sideStrength;
      else if (col <= 2) bonus -= 0.2 * insights.sideStrength;
    }

    // Use learned column weights to stay near contested lanes
    if (Array.isArray(insights.colWeights) && insights.colWeights.length === 9) {
      bonus += Math.max(-0.25, Math.min(0.25, insights.colWeights[col] * 1.4));
    }

    // Against humans who frequently jump, subtly avoid lining up right in front of them without cover
    if (insights.jumpTendency > 0.18) {
      const dist = Math.abs(action.to.row - sim.positions[opp].row) + Math.abs(col - oppCol);
      if (dist === 1) bonus -= 0.35 * insights.jumpTendency;
    }

    // In zero-wall endgames against humans who drift sideways/retreat, gently favor direct center pressure
    if (sim.wallsLeft[aiPlayer] === 0 && sim.wallsLeft[opp] === 0 && insights.zeroWallRisk > 0.25) {
      if (Math.abs(col - 4) <= 1) bonus += 0.25 * insights.zeroWallRisk;
    }
  } else {
    const { row, col, orientation } = action.wall;
    // Counter recurring human flank pushes with well-placed walls along that lane
    if (insights.preferredSide === 'left' && insights.sideStrength > 0.15) {
      if (col <= 3) bonus += 0.7 * insights.sideStrength;
      else if (col >= 6) bonus -= 0.3 * insights.sideStrength;
    } else if (insights.preferredSide === 'right' && insights.sideStrength > 0.15) {
      if (col >= 4) bonus += 0.7 * insights.sideStrength;
      else if (col <= 1) bonus -= 0.3 * insights.sideStrength;
    }

    // Counter strong orientation preference: vertical dividers cut horizontal-wall players' detours
    if (insights.horizontalWallBias > 0.3 && orientation === 'V') {
      bonus += 0.3 * insights.horizontalWallBias;
    } else if (insights.horizontalWallBias < -0.3 && orientation === 'H') {
      bonus += 0.3 * Math.abs(insights.horizontalWallBias);
    }

    // Respect human walling tempo: against heavy wallers, slightly reward conserving walls
    if (insights.wallUsageRate > 0.38) {
      bonus -= 0.45 * (insights.wallUsageRate - 0.35);
    } else if (insights.wallUsageRate < 0.12 && insights.mistakeRate > 0.15) {
      // Pure runners who rarely wall are slightly more vulnerable to well-timed blocking walls
      bonus += 0.25;
    }

    // Mild awareness near recurring human wall hotspots (blocking near their familiar maze zone)
    for (let i = 0; i < insights.topWallHotspots.length; i++) {
      const hs = insights.topWallHotspots[i];
      if (Math.abs(row - hs.row) + Math.abs(col - hs.col) <= 2) {
        bonus += 0.18 * hs.weight;
        break;
      }
    }
  }

  const scaled = bonus * conf;
  return Math.max(-maxAbsBonus, Math.min(maxAbsBonus, scaled));
}

function chooseEasyMove(
  state: GameState,
  aiPlayer: Player,
  rng: () => number,
  learning?: HumanStrategyInsights | null,
): GameAction | null {
  const sim = createSimState(state, aiPlayer);
  const recent = getRecentPositions(state, aiPlayer);
  const moves = getOrderedMoves(sim, aiPlayer, recent);
  if (moves.length === 0) return null;

  // Immediate win check
  if (moves[0].row === GOAL_ROW[aiPlayer]) {
    return { type: 'move', to: moves[0] };
  }

  // Spot immediate opponent winning threat (55% chance to block so beginners stay beatable)
  if (hasWallsAvailable(sim.wallsLeft[aiPlayer]) && rng() < 0.55) {
    const emergencyBlock = findImmediateBlockWall(sim, aiPlayer, false);
    if (emergencyBlock) {
      return {
        type: 'wall',
        wall: {
          row: emergencyBlock.row,
          col: emergencyBlock.col,
          orientation: emergencyBlock.orientation,
        },
      };
    }
  }

  // 16% chance to place a sensible net-positive wall near the opponent
  if (hasWallsAvailable(sim.wallsLeft[aiPlayer]) && rng() < 0.16) {
    const walls = generateCandidateWalls(sim, 5, false);
    const viable = walls.filter((w) => w.netGain >= 1 && w.oppGain >= 1);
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

  // Filter out pawn moves that hand the opponent an immediate winning move (e.g., straight jump to goal)
  const opp = otherPlayer(aiPlayer);
  const safeMoves: Coord[] = [];
  for (let i = 0; i < moves.length; i++) {
    const prev = makePawnMove(sim, aiPlayer, moves[i]);
    const oppWinsNext = hasImmediateWinningMove(sim, opp);
    unmakePawnMove(sim, aiPlayer, prev);
    if (!oppWinsNext) safeMoves.push(moves[i]);
  }
  const pool = safeMoves.length > 0 ? safeMoves : moves;

  // Do not throw away a guaranteed winning race (2-turn win or zero-wall endgame) on a mistake roll
  const bestDist = getShortestPathDistanceInGrid(sim.grid, pool[0], GOAL_ROW[aiPlayer]);
  const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
  const bothEmpty =
    !hasWallsAvailable(sim.wallsLeft[aiPlayer]) && !hasWallsAvailable(sim.wallsLeft[opp]);
  const isWinningRace =
    bestDist !== -1 && (bothEmpty || (bestDist <= 1 && (oppDist === -1 || oppDist > 1)));

  // Controlled beginner variety: sometimes pick 2nd best safe move when not a reversal, steep retreat, or winning race
  if (pool.length > 1 && !isWinningRace && rng() < 0.34 && repetitionPenalty(pool[1], recent) === 0) {
    const altDist = getShortestPathDistanceInGrid(sim.grid, pool[1], GOAL_ROW[aiPlayer]);
    if (altDist !== -1 && (bestDist === -1 || altDist <= bestDist + 1)) {
      return { type: 'move', to: pool[1] };
    }
  }

  // Gentle beginner-level learning tie-breaker on equal shortest-path moves (never overrides tactics)
  if (learning && learning.active && learning.confidence >= 0.25 && pool.length > 1) {
    const d0 = getShortestPathDistanceInGrid(sim.grid, pool[0], GOAL_ROW[aiPlayer]);
    const d1 = getShortestPathDistanceInGrid(sim.grid, pool[1], GOAL_ROW[aiPlayer]);
    if (d0 !== -1 && d1 === d0 && repetitionPenalty(pool[1], recent) === 0) {
      const b0 = computeLearningBonus({ type: 'move', to: pool[0] }, sim, aiPlayer, learning, 0.55);
      const b1 = computeLearningBonus({ type: 'move', to: pool[1] }, sim, aiPlayer, learning, 0.55);
      if (b1 > b0 + 0.08) {
        return { type: 'move', to: pool[1] };
      }
    }
  }
  return { type: 'move', to: pool[0] };
}

/**
 * 2. MEDIUM — Tactical AI
 * Evaluates own & opponent distances, predicts immediate threats, evaluates candidate walls
 * against opponent pawn responses, and manages wall inventory with fast tactical lookahead.
 */
function chooseMediumMove(
  state: GameState,
  aiPlayer: Player,
  rng: () => number,
  deadlineMs: number,
  learning?: HumanStrategyInsights | null,
): { action: GameAction | null; stats: AISearchStats } {
  const t0 = performance.now();
  const opp = otherPlayer(aiPlayer);
  const sim = createSimState(state, aiPlayer);
  const recent = getRecentPositions(state, aiPlayer);
  const moves = getOrderedMoves(sim, aiPlayer, recent);
  const stats: AISearchStats = { depthReached: 1, nodes: 1, ttHits: 0, qNodes: 0, elapsedMs: 0 };

  if (moves.length === 0) {
    stats.elapsedMs = performance.now() - t0;
    return { action: null, stats };
  }
  if (moves[0].row === GOAL_ROW[aiPlayer]) {
    stats.elapsedMs = performance.now() - t0;
    return { action: { type: 'move', to: moves[0] }, stats };
  }

  const aiCanWall = hasWallsAvailable(sim.wallsLeft[aiPlayer]);
  const myDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[aiPlayer], GOAL_ROW[aiPlayer]);
  const oppDist = getShortestPathDistanceInGrid(sim.grid, sim.positions[opp], GOAL_ROW[opp]);
  const oppCanWinNow = oppDist === 1 || hasImmediateWinningMove(sim, opp);

  // When opponent threatens an immediate win (orthogonal OR jump), find the most effective blocker
  // and compare it against pawn moves (so a safe jump-escape isn't skipped for a wasted wall).
  let bestBlockWall: CandidateWall | null = null;
  if (aiCanWall && oppCanWinNow) {
    bestBlockWall = findImmediateBlockWall(sim, aiPlayer, true);
  }

  // Evaluate pawn moves & top candidate walls against opponent's best pawn reply AND dangerous wall traps
  let bestScore = -Infinity;
  let bestAction: GameAction = bestBlockWall
    ? {
        type: 'wall',
        wall: { row: bestBlockWall.row, col: bestBlockWall.col, orientation: bestBlockWall.orientation },
      }
    : { type: 'move', to: moves[0] };

  const oppCanWall = hasWallsAvailable(sim.wallsLeft[opp]);

  const evaluateReply = (isWall: boolean): number => {
    stats.nodes++;
    if (performance.now() >= deadlineMs) {
      return evaluateSim(sim, aiPlayer, false);
    }
    const oppMoves = getOrderedMoves(sim, opp);
    if (oppMoves.length === 0) {
      return evaluateSim(sim, aiPlayer, false);
    }
    // Check opponent's top 2 pawn replies (and immediate win, including jumps)
    let worst = Infinity;
    const replyLimit = oppMoves[0].row === GOAL_ROW[opp] ? 1 : Math.min(2, oppMoves.length);
    for (let j = 0; j < replyLimit; j++) {
      const prevOpp = makePawnMove(sim, opp, oppMoves[j]);
      const val =
        sim.positions[opp].row === GOAL_ROW[opp]
          ? -INF + PLY_MATE_STEP + terminalProgressTieBreak(sim, aiPlayer)
          : evaluateSim(sim, aiPlayer, false);
      unmakePawnMove(sim, opp, prevOpp);
      if (val < worst) worst = val;
    }

    // Also evaluate opponent's top dangerous wall traps (only when no immediate loss & budget permits)
    if (
      oppCanWall &&
      worst > -TT_MATE_THRESHOLD &&
      performance.now() < deadlineMs
    ) {
      const oppWalls = generateCandidateWalls(sim, 2, false);
      for (let j = 0; j < oppWalls.length; j++) {
        const ow = oppWalls[j];
        // Focus on major opponent traps/detours so routine +2 walls don't trigger panic-blocking
        if (ow.oppGain < 3 && ow.netGain < 3) continue;
        if (!validateWallPlacementInGrid(sim.grid, sim.positions, ow.row, ow.col, ow.orientation).valid) {
          continue;
        }
        makeWallMove(sim, opp, ow.row, ow.col, ow.orientation);
        const val = evaluateSim(sim, aiPlayer, false);
        unmakeWallMove(sim, opp, ow.row, ow.col, ow.orientation);
        if (val < worst) worst = val;
      }
    }

    // Slightly favor conserving walls when scores are close
    return isWall ? worst - 2.2 : worst;
  };

  // Seed comparison with the strongest immediate blocking wall when facing a 1-move threat
  if (bestBlockWall) {
    makeWallMove(sim, aiPlayer, bestBlockWall.row, bestBlockWall.col, bestBlockWall.orientation);
    const rawVal = evaluateReply(true);
    unmakeWallMove(sim, aiPlayer, bestBlockWall.row, bestBlockWall.col, bestBlockWall.orientation);
    bestScore = rawVal + (rng() - 0.5) * 0.45;
  }

  for (let i = 0; i < moves.length; i++) {
    const m = moves[i];
    const prev = makePawnMove(sim, aiPlayer, m);
    const rawVal = evaluateReply(false);
    unmakePawnMove(sim, aiPlayer, prev);
    const rep = repetitionPenalty(m, recent);
    const appliedRep = Math.abs(rawVal) >= TT_MATE_THRESHOLD ? Math.min(0.45, rep * 0.05) : rep;
    const learnAdj =
      Math.abs(rawVal) >= TT_MATE_THRESHOLD
        ? 0
        : computeLearningBonus({ type: 'move', to: m }, sim, aiPlayer, learning, 1.6);
    const score = rawVal - appliedRep + learnAdj + (rng() - 0.5) * 0.95;
    if (score > bestScore) {
      bestScore = score;
      bestAction = { type: 'move', to: m };
    }
  }

  // Evaluate top strategic walls only when walls remain and opponent isn't already far behind
  if (aiCanWall && myDist !== -1 && oppDist !== -1 && !oppCanWinNow) {
    const walls = generateCandidateWalls(sim, 6, false);
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      const worthChecking =
        (w.netGain >= 2 && (oppDist <= myDist + 2 || oppDist <= 5)) ||
        (oppDist <= 2 && w.netGain >= 1) ||
        (w.netGain >= 1 && oppDist <= 6 && myDist >= oppDist);
      if (!worthChecking) continue;
      if (!validateWallPlacementInGrid(sim.grid, sim.positions, w.row, w.col, w.orientation).valid) {
        continue;
      }
      makeWallMove(sim, aiPlayer, w.row, w.col, w.orientation);
      const rawVal = evaluateReply(true);
      unmakeWallMove(sim, aiPlayer, w.row, w.col, w.orientation);
      const wallAction: GameAction = {
        type: 'wall',
        wall: { row: w.row, col: w.col, orientation: w.orientation },
      };
      const learnAdj =
        Math.abs(rawVal) >= TT_MATE_THRESHOLD
          ? 0
          : computeLearningBonus(wallAction, sim, aiPlayer, learning, 1.6);
      const score = rawVal + learnAdj + (rng() - 0.5) * 0.95;
      if (score > bestScore) {
        bestScore = score;
        bestAction = wallAction;
      }
    }
  }

  stats.depthReached = 2;
  stats.elapsedMs = performance.now() - t0;
  return { action: bestAction, stats };
}

interface RootSearchConfig {
  minDepth: number;
  maxDepth: number;
  timeBudgetMs: number;
  maxRootWalls: number;
  maxInnerWalls: number;
  advancedEval: boolean;
  usePVS: boolean;
  useTT: boolean;
  useQuiescence: boolean;
  noiseAmp: number;
  learningWeightCap: number;
}

interface RootCandidate {
  action: GameAction;
  code: number;
  isWall: boolean;
  lastScore: number;
}

/**
 * Iterative-deepening Negamax Alpha-Beta engine powering both Hard and Expert.
 * Always commits results only from completed iterations (except fallback best ordered pawn move).
 */
function runIterativeSearch(
  state: GameState,
  aiPlayer: Player,
  cfg: RootSearchConfig,
  rng: () => number,
  learning?: HumanStrategyInsights | null,
): { action: GameAction | null; stats: AISearchStats } {
  const t0 = performance.now();
  const sim = createSimState(state, aiPlayer);
  const recent = getRecentPositions(state, aiPlayer);
  const moves = getOrderedMoves(sim, aiPlayer, recent);

  const stats: AISearchStats = { depthReached: 0, nodes: 0, ttHits: 0, qNodes: 0, elapsedMs: 0 };
  if (moves.length === 0) {
    stats.elapsedMs = performance.now() - t0;
    return { action: null, stats };
  }
  if (moves[0].row === GOAL_ROW[aiPlayer]) {
    stats.depthReached = 1;
    stats.nodes = 1;
    stats.elapsedMs = performance.now() - t0;
    return { action: { type: 'move', to: moves[0] }, stats };
  }

  const aiCanWall = hasWallsAvailable(sim.wallsLeft[aiPlayer]);
  const rootCandidates: RootCandidate[] = moves.map((m) => ({
    action: { type: 'move', to: m },
    code: encodeMove(m),
    isWall: false,
    lastScore: 0,
  }));

  if (aiCanWall && cfg.maxRootWalls > 0) {
    const rootWalls = generateCandidateWalls(sim, cfg.maxRootWalls, true);
    for (let i = 0; i < rootWalls.length; i++) {
      const w = rootWalls[i];
      if (!validateWallPlacementInGrid(sim.grid, sim.positions, w.row, w.col, w.orientation).valid) {
        continue;
      }
      rootCandidates.push({
        action: { type: 'wall', wall: { row: w.row, col: w.col, orientation: w.orientation } },
        code: encodeWall(w.row, w.col, w.orientation),
        isWall: true,
        lastScore: 0,
      });
    }
  }

  // Only one legal candidate? Return immediately
  if (rootCandidates.length === 1) {
    stats.depthReached = 1;
    stats.nodes = 1;
    stats.elapsedMs = performance.now() - t0;
    return { action: rootCandidates[0].action, stats };
  }

  if (cfg.useTT) nextTTGeneration();

  const ctx: SearchContext = {
    deadlineMs: t0 + cfg.timeBudgetMs,
    aborted: false,
    nodes: 0,
    ttHits: 0,
    qNodes: 0,
    maxWallsPerNode: cfg.maxInnerWalls,
    advancedEval: cfg.advancedEval,
    usePVS: cfg.usePVS,
    useTT: cfg.useTT,
    useQuiescence: cfg.useQuiescence,
    killers: new Int32Array(16),
  };

  let bestAction: GameAction = rootCandidates[0].action;

  for (let depth = cfg.minDepth; depth <= cfg.maxDepth; depth++) {
    // Soft stop: don't start a deeper iteration when >65% of the budget is already spent (after completing >= 1 iteration)
    if (stats.depthReached > 0 && performance.now() - t0 > cfg.timeBudgetMs * 0.65) {
      break;
    }

    let iterBestScore = -Infinity;
    let iterBestRawScore = -Infinity;
    let iterBestHadRep = false;
    let iterBestAction: GameAction = rootCandidates[0].action;
    let iterBestCode = 0;
    let anyNoisyPrune = false;
    let alpha = -Infinity;
    const beta = Infinity;
    ctx.aborted = false;

    for (let i = 0; i < rootCandidates.length; i++) {
      const cand = rootCandidates[i];
      let rawVal: number;
      const useZeroWindow = ctx.usePVS && i > 0 && Number.isFinite(alpha);
      // Account for max possible positive noise so a genuinely better move is never pruned
      const pvsThreshold = alpha - cfg.noiseAmp;

      if (cand.action.type === 'move') {
        const prev = makePawnMove(sim, aiPlayer, cand.action.to);
        if (useZeroWindow) {
          rawVal = -negamax(sim, depth - 1, 1, -pvsThreshold - 0.01, -pvsThreshold, ctx);
          if (!ctx.aborted && rawVal <= pvsThreshold) {
            unmakePawnMove(sim, aiPlayer, prev);
            cand.lastScore = pvsThreshold - 1 - i * 0.001;
            if (cfg.noiseAmp > 0) anyNoisyPrune = true;
            continue;
          }
          if (!ctx.aborted) {
            rawVal = -negamax(sim, depth - 1, 1, -beta, -pvsThreshold, ctx);
          }
        } else {
          rawVal = -negamax(sim, depth - 1, 1, -beta, -alpha, ctx);
        }
        unmakePawnMove(sim, aiPlayer, prev);
      } else {
        const { row, col, orientation } = cand.action.wall;
        makeWallMove(sim, aiPlayer, row, col, orientation);
        if (useZeroWindow) {
          rawVal = -negamax(sim, depth - 1, 1, -pvsThreshold - 0.01, -pvsThreshold, ctx);
          if (!ctx.aborted && rawVal <= pvsThreshold) {
            unmakeWallMove(sim, aiPlayer, row, col, orientation);
            cand.lastScore = pvsThreshold - 1 - i * 0.001;
            if (cfg.noiseAmp > 0) anyNoisyPrune = true;
            continue;
          }
          if (!ctx.aborted) {
            rawVal = -negamax(sim, depth - 1, 1, -beta, -pvsThreshold, ctx);
          }
        } else {
          rawVal = -negamax(sim, depth - 1, 1, -beta, -alpha, ctx);
        }
        unmakeWallMove(sim, aiPlayer, row, col, orientation);
      }

      if (ctx.aborted) break;

      let adjusted = rawVal;
      let hadRep = false;
      let hadLearnBias = false;
      if (cand.action.type === 'move') {
        const rep = repetitionPenalty(cand.action.to, recent);
        // In forced win/loss lines, keep repetition penalty strictly below 1 step of goal progress
        const appliedRep = Math.abs(rawVal) >= TT_MATE_THRESHOLD ? Math.min(0.45, rep * 0.05) : rep;
        hadRep = appliedRep > 0;
        adjusted -= appliedRep;
      }
      if (cfg.learningWeightCap > 0 && Math.abs(rawVal) < TT_MATE_THRESHOLD) {
        const learnAdj = computeLearningBonus(cand.action, sim, aiPlayer, learning, cfg.learningWeightCap);
        if (learnAdj !== 0) {
          hadLearnBias = true;
          adjusted += learnAdj;
        }
      }
      adjusted += (rng() - 0.5) * cfg.noiseAmp;
      cand.lastScore = adjusted;

      if (adjusted > iterBestScore) {
        iterBestScore = adjusted;
        iterBestRawScore = rawVal;
        iterBestHadRep = hadRep || hadLearnBias;
        iterBestAction = cand.action;
        iterBestCode = cand.code;
      }
      if (adjusted > alpha) alpha = adjusted;
    }

    if (ctx.aborted) {
      // Discard partial iteration and keep the last fully completed iteration's best move
      break;
    }

    bestAction = iterBestAction;
    stats.depthReached = depth;
    if (cfg.useTT && Number.isFinite(iterBestRawScore)) {
      // Store only the un-noised search score; degrade to TT_LOWER if repetition, learning, or noisy pruning applied
      const rootFlag = iterBestHadRep || anyNoisyPrune ? TT_LOWER : TT_EXACT;
      ttStore(sim.hLo, sim.hHi, depth, rootFlag, iterBestRawScore, 0, iterBestCode);
    }

    // Reorder root candidates so next iteration searches the best PV move first
    rootCandidates.sort((a, b) => b.lastScore - a.lastScore);

    // Early exit on forced win or unavoidable forced loss already proven at this depth
    if (Math.abs(iterBestRawScore) >= TT_MATE_THRESHOLD) {
      break;
    }
  }

  stats.nodes = ctx.nodes;
  stats.ttHits = ctx.ttHits;
  stats.qNodes = ctx.qNodes;
  stats.elapsedMs = performance.now() - t0;
  return { action: bestAction, stats };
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
  const sim = createSimState(state, active);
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
 * Full decision API returning both the guaranteed-legal action and search telemetry.
 */
export function chooseAIMoveWithStats(
  state: GameState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
  options?: AISearchOptions,
): AIDecisionResult {
  const emptyStats: AISearchStats = { depthReached: 0, nodes: 0, ttHits: 0, qNodes: 0, elapsedMs: 0 };
  if (!isValidAIState(state)) return { action: null, stats: emptyStats };

  const aiPlayer = state.turn;
  const opp = otherPlayer(aiPlayer);
  const safeRng = typeof rng === 'function' ? rng : Math.random;
  const aiCanWall = hasWallsAvailable(state.wallsLeft[aiPlayer]);
  const blueWalls = Math.max(0, Math.floor(state.wallsLeft.blue));
  const redWalls = Math.max(0, Math.floor(state.wallsLeft.red));
  const totalWallsLeft = blueWalls + redWalls;
  const userBudget =
    options && typeof options.timeBudgetMs === 'number' && Number.isFinite(options.timeBudgetMs)
      ? Math.max(5, options.timeBudgetMs)
      : undefined;

  const learning = options?.learning ?? null;

  let chosen: GameAction | null = null;
  let stats: AISearchStats = emptyStats;

  switch (difficulty) {
    case 'easy': {
      const t0 = performance.now();
      chosen = chooseEasyMove(state, aiPlayer, safeRng, learning);
      stats = {
        depthReached: 1,
        nodes: 1,
        ttHits: 0,
        qNodes: 0,
        elapsedMs: performance.now() - t0,
      };
      break;
    }
    case 'medium': {
      const res = chooseMediumMove(
        state,
        aiPlayer,
        safeRng,
        performance.now() + (userBudget ?? 25),
        learning,
      );
      chosen = res.action;
      stats = res.stats;
      break;
    }
    case 'hard': {
      const bothEmpty = totalWallsLeft === 0;
      const oppDist = !aiCanWall
        ? getShortestPathDistanceInGrid(buildWallGrid(state.walls), state.positions[opp], GOAL_ROW[opp])
        : 99;
      const zeroWallUrgent = !aiCanWall && oppDist !== -1 && oppDist <= 2;
      const targetDepth = bothEmpty ? 4 : zeroWallUrgent ? 4 : 3;
      const res = runIterativeSearch(
        state,
        aiPlayer,
        {
          minDepth: 2,
          maxDepth: targetDepth,
          timeBudgetMs: userBudget ?? 65,
          maxRootWalls: aiCanWall ? 10 : 0,
          maxInnerWalls: bothEmpty ? 0 : zeroWallUrgent ? 2 : 4,
          advancedEval: false,
          usePVS: true,
          useTT: true,
          useQuiescence: false,
          noiseAmp: 0.08,
          learningWeightCap: 2.2,
        },
        safeRng,
        learning,
      );
      chosen = res.action;
      stats = res.stats;
      break;
    }
    case 'expert': {
      const bothEmpty = totalWallsLeft === 0;
      const maxDepth = bothEmpty ? 7 : totalWallsLeft <= 4 ? 5 : totalWallsLeft <= 10 ? 4 : 4;
      const res = runIterativeSearch(
        state,
        aiPlayer,
        {
          minDepth: bothEmpty ? 3 : 2,
          maxDepth,
          timeBudgetMs: userBudget ?? 140,
          maxRootWalls: aiCanWall ? 12 : 0,
          maxInnerWalls: bothEmpty ? 0 : 6,
          advancedEval: true,
          usePVS: true,
          useTT: true,
          useQuiescence: true,
          noiseAmp: 0.04,
          learningWeightCap: 2.6,
        },
        safeRng,
        learning,
      );
      chosen = res.action;
      stats = res.stats;
      break;
    }
    default:
      return { action: null, stats: emptyStats };
  }

  // Strictly block any wall action if AI has fewer than 1 wall left
  if (chosen && chosen.type === 'wall' && !aiCanWall) {
    chosen = null;
  }

  // Final safety guarantee: never return an illegal move
  if (chosen && isActionLegal(state, chosen, aiPlayer)) {
    return { action: chosen, stats };
  }

  // Fallback to best available legal pawn move (avoiding repetition)
  return { action: chooseBestLegalPawnMove(state, aiPlayer), stats };
}

/**
 * Safe variant returning null instead of throwing when no legal moves exist.
 */
export function chooseSafeAIMove(
  state: GameState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
  learning?: HumanStrategyInsights | null,
): GameAction | null {
  return chooseAIMoveWithStats(state, difficulty, rng, learning ? { learning } : undefined).action;
}

/**
 * Selects a guaranteed-legal strategic action for the AI player.
 */
export function chooseAIMove(
  state: GameState,
  difficulty: AIDifficulty,
  rng: () => number = Math.random,
  learning?: HumanStrategyInsights | null,
): GameAction {
  const action = chooseSafeAIMove(state, difficulty, rng, learning);
  if (action) return action;
  throw new Error('No legal moves available for AI');
}
