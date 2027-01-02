import {
  buildWallGrid,
  getLegalMovesFromGrid,
  getShortestPathDistanceInGrid,
  GOAL_ROW,
  otherPlayer,
  validateWallPlacementInGrid,
} from './rules';
import {
  BOARD_SIZE,
  WALL_GRID_SIZE,
  type AIDifficulty,
  type Coord,
  type GameAction,
  type GameMode,
  type GameState,
  type Orientation,
  type Player,
} from './types';

export const LEARNING_STORAGE_KEY = 'maze-master-ai-learning-v1';
export const LEARNING_SCHEMA_VERSION = 1;

// Hard storage & memory bounds so learning data stays compact offline forever
export const MAX_RECENT_DECISIONS = 160;
export const MAX_DEDUP_KEYS = 240;
export const MAX_WALL_HEATMAP_SLOTS = WALL_GRID_SIZE * WALL_GRID_SIZE; // 64 H + 64 V
export const MAX_RECORDED_MATCHES = 100;
export const MAX_STRATEGY_TAG_ENTRIES = 16;
export const MIN_MOVES_FOR_LEARNING = 10;
export const FULL_CONFIDENCE_MOVES = 60;

const DIFFICULTIES: AIDifficulty[] = ['easy', 'medium', 'hard', 'expert'];

export type MoveDirectionTag =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'jump_forward'
  | 'jump_diagonal';

export type WallStyleTag = 'offensive' | 'defensive' | 'balanced' | 'wasted';
export type WallZoneTag = 'near_opp' | 'mid' | 'near_self';

export interface HumanDecisionRecord {
  key: string; // matchId:turnCount:player (deduplication)
  matchId: string;
  turnCount: number;
  difficulty: AIDifficulty;
  actionType: 'move' | 'wall';
  // Move fields (compact integers, no PII)
  fromRow: number;
  fromCol: number;
  toRow?: number;
  toCol?: number;
  direction?: MoveDirectionTag;
  isJump?: boolean;
  isDiagonal?: boolean;
  // Wall fields
  wallOrientation?: Orientation;
  wallRow?: number;
  wallCol?: number;
  wallStyle?: WallStyleTag;
  wallZone?: WallZoneTag;
  oppGain?: number;
  selfLoss?: number;
  netGain?: number;
  // Context snapshot
  wallsLeft: number;
  oppWallsLeft: number;
  myDist: number;
  oppDist: number;
  legalMoveCount: number;
  isZeroWallEndgame: boolean;
  createdThreat: boolean;
  avoidedThreat: boolean;
  missedTacticalWin: boolean;
  allowedImmediateLoss: boolean;
  repeatedMove: boolean;
  distDelta: number; // negative = moved closer to own goal
}

export interface StrategyOutcomeStat {
  wins: number;
  losses: number;
}

export interface DifficultyLearningBucket {
  movesObserved: number;
  pawnMoves: number;
  wallMoves: number;
  matchesCompleted: number;
  wins: number;
  losses: number;
  dirCounts: {
    forward: number;
    backward: number;
    left: number;
    right: number;
    jumpForward: number;
    jumpDiagonal: number;
  };
  wallOrientCounts: {
    H: number;
    V: number;
  };
  wallStyleCounts: {
    offensive: number;
    defensive: number;
    balanced: number;
    wasted: number;
  };
  wallZoneCounts: {
    nearOpp: number;
    mid: number;
    nearSelf: number;
  };
  wallHeatmapH: number[]; // fixed 64
  wallHeatmapV: number[]; // fixed 64
  colBias: number[]; // fixed 9
  zeroWall: {
    total: number;
    forward: number;
    sideways: number;
    backward: number;
    jumps: number;
    mistakes: number;
  };
  tactics: {
    createdThreat: number;
    avoidedThreat: number;
    missedImmediateWin: number;
    allowedImmediateLoss: number;
    repeatedMoves: number;
    wastedWalls: number;
  };
  strategyOutcomes: Record<string, StrategyOutcomeStat>;
}

export interface HumanLearningMemory {
  version: number;
  totalMatches: number;
  totalHumanMoves: number;
  global: DifficultyLearningBucket;
  byDifficulty: Record<AIDifficulty, DifficultyLearningBucket>;
  recentDecisions: HumanDecisionRecord[];
  seenKeys: string[];
  matchTags: Record<string, { difficulty: AIDifficulty; tags: string[] }>;
}

export interface HumanStrategyInsights {
  difficulty: AIDifficulty | 'global';
  sampleMoves: number;
  sampleMatches: number;
  confidence: number; // 0..1
  active: boolean;
  preferredSide: 'left' | 'right' | 'center' | 'balanced';
  sideStrength: number; // 0..1
  wallUsageRate: number; // 0..1
  wallAggression: number; // 0..1
  wallDefenseBias: number; // 0..1
  horizontalWallBias: number; // -1 (V) .. +1 (H)
  backwardTendency: number; // 0..1
  jumpTendency: number; // 0..1
  zeroWallRisk: number; // 0..1
  mistakeRate: number; // 0..1
  colWeights: number[]; // 9 entries centered around 0
  topWallHotspots: Array<{ orientation: Orientation; row: number; col: number; weight: number }>;
  effectiveStrategies: string[];
  losingStrategies: string[];
}

function createEmptyBucket(): DifficultyLearningBucket {
  return {
    movesObserved: 0,
    pawnMoves: 0,
    wallMoves: 0,
    matchesCompleted: 0,
    wins: 0,
    losses: 0,
    dirCounts: {
      forward: 0,
      backward: 0,
      left: 0,
      right: 0,
      jumpForward: 0,
      jumpDiagonal: 0,
    },
    wallOrientCounts: { H: 0, V: 0 },
    wallStyleCounts: { offensive: 0, defensive: 0, balanced: 0, wasted: 0 },
    wallZoneCounts: { nearOpp: 0, mid: 0, nearSelf: 0 },
    wallHeatmapH: new Array(MAX_WALL_HEATMAP_SLOTS).fill(0),
    wallHeatmapV: new Array(MAX_WALL_HEATMAP_SLOTS).fill(0),
    colBias: new Array(BOARD_SIZE).fill(0),
    zeroWall: {
      total: 0,
      forward: 0,
      sideways: 0,
      backward: 0,
      jumps: 0,
      mistakes: 0,
    },
    tactics: {
      createdThreat: 0,
      avoidedThreat: 0,
      missedImmediateWin: 0,
      allowedImmediateLoss: 0,
      repeatedMoves: 0,
      wastedWalls: 0,
    },
    strategyOutcomes: {},
  };
}

export function createEmptyLearningMemory(): HumanLearningMemory {
  return {
    version: LEARNING_SCHEMA_VERSION,
    totalMatches: 0,
    totalHumanMoves: 0,
    global: createEmptyBucket(),
    byDifficulty: {
      easy: createEmptyBucket(),
      medium: createEmptyBucket(),
      hard: createEmptyBucket(),
      expert: createEmptyBucket(),
    },
    recentDecisions: [],
    seenKeys: [],
    matchTags: {},
  };
}

function safeCount(value: unknown, max: number = 100000): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, Math.round(value * 100) / 100);
}

function safeIntInRange(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    return fallback;
  }
  return value;
}

function sanitizeNumberArray(raw: unknown, expectedLen: number, maxVal: number = 10000): number[] {
  const out = new Array(expectedLen).fill(0);
  if (!Array.isArray(raw)) return out;
  for (let i = 0; i < expectedLen; i++) {
    out[i] = safeCount(raw[i], maxVal);
  }
  return out;
}

function sanitizeStrategyOutcomes(raw: unknown): Record<string, StrategyOutcomeStat> {
  const out: Record<string, StrategyOutcomeStat> = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const entries = Object.entries(raw as Record<string, unknown>).slice(0, MAX_STRATEGY_TAG_ENTRIES);
  for (const [k, v] of entries) {
    if (!k || k.length > 40 || !v || typeof v !== 'object') continue;
    const rec = v as Partial<StrategyOutcomeStat>;
    out[k] = {
      wins: safeCount(rec.wins, MAX_RECORDED_MATCHES * 10),
      losses: safeCount(rec.losses, MAX_RECORDED_MATCHES * 10),
    };
  }
  return out;
}

function sanitizeBucket(raw: unknown): DifficultyLearningBucket {
  const empty = createEmptyBucket();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return empty;
  const b = raw as Partial<DifficultyLearningBucket>;
  const dc = (b.dirCounts ?? {}) as Partial<DifficultyLearningBucket['dirCounts']>;
  const wo = (b.wallOrientCounts ?? {}) as Partial<DifficultyLearningBucket['wallOrientCounts']>;
  const ws = (b.wallStyleCounts ?? {}) as Partial<DifficultyLearningBucket['wallStyleCounts']>;
  const wz = (b.wallZoneCounts ?? {}) as Partial<DifficultyLearningBucket['wallZoneCounts']>;
  const zw = (b.zeroWall ?? {}) as Partial<DifficultyLearningBucket['zeroWall']>;
  const tc = (b.tactics ?? {}) as Partial<DifficultyLearningBucket['tactics']>;

  return {
    movesObserved: safeCount(b.movesObserved),
    pawnMoves: safeCount(b.pawnMoves),
    wallMoves: safeCount(b.wallMoves),
    matchesCompleted: safeCount(b.matchesCompleted, MAX_RECORDED_MATCHES * 10),
    wins: safeCount(b.wins, MAX_RECORDED_MATCHES * 10),
    losses: safeCount(b.losses, MAX_RECORDED_MATCHES * 10),
    dirCounts: {
      forward: safeCount(dc.forward),
      backward: safeCount(dc.backward),
      left: safeCount(dc.left),
      right: safeCount(dc.right),
      jumpForward: safeCount(dc.jumpForward),
      jumpDiagonal: safeCount(dc.jumpDiagonal),
    },
    wallOrientCounts: {
      H: safeCount(wo.H),
      V: safeCount(wo.V),
    },
    wallStyleCounts: {
      offensive: safeCount(ws.offensive),
      defensive: safeCount(ws.defensive),
      balanced: safeCount(ws.balanced),
      wasted: safeCount(ws.wasted),
    },
    wallZoneCounts: {
      nearOpp: safeCount(wz.nearOpp),
      mid: safeCount(wz.mid),
      nearSelf: safeCount(wz.nearSelf),
    },
    wallHeatmapH: sanitizeNumberArray(b.wallHeatmapH, MAX_WALL_HEATMAP_SLOTS),
    wallHeatmapV: sanitizeNumberArray(b.wallHeatmapV, MAX_WALL_HEATMAP_SLOTS),
    colBias: sanitizeNumberArray(b.colBias, BOARD_SIZE),
    zeroWall: {
      total: safeCount(zw.total),
      forward: safeCount(zw.forward),
      sideways: safeCount(zw.sideways),
      backward: safeCount(zw.backward),
      jumps: safeCount(zw.jumps),
      mistakes: safeCount(zw.mistakes),
    },
    tactics: {
      createdThreat: safeCount(tc.createdThreat),
      avoidedThreat: safeCount(tc.avoidedThreat),
      missedImmediateWin: safeCount(tc.missedImmediateWin),
      allowedImmediateLoss: safeCount(tc.allowedImmediateLoss),
      repeatedMoves: safeCount(tc.repeatedMoves),
      wastedWalls: safeCount(tc.wastedWalls),
    },
    strategyOutcomes: sanitizeStrategyOutcomes(b.strategyOutcomes),
  };
}

function isDifficulty(val: unknown): val is AIDifficulty {
  return val === 'easy' || val === 'medium' || val === 'hard' || val === 'expert';
}

function sanitizeDecisionRecord(raw: unknown): HumanDecisionRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Partial<HumanDecisionRecord>;
  if (typeof r.key !== 'string' || !r.key || r.key.length > 100) return null;
  if (typeof r.matchId !== 'string' || !r.matchId || r.matchId.length > 64) return null;
  if (!isDifficulty(r.difficulty)) return null;
  if (r.actionType !== 'move' && r.actionType !== 'wall') return null;
  if (typeof r.turnCount !== 'number' || !Number.isInteger(r.turnCount) || r.turnCount < 0) return null;

  const fromRow = safeIntInRange(r.fromRow, 0, BOARD_SIZE - 1, -1);
  const fromCol = safeIntInRange(r.fromCol, 0, BOARD_SIZE - 1, -1);
  if (fromRow === -1 || fromCol === -1) return null;

  const rec: HumanDecisionRecord = {
    key: r.key,
    matchId: r.matchId,
    turnCount: r.turnCount,
    difficulty: r.difficulty,
    actionType: r.actionType,
    fromRow,
    fromCol,
    wallsLeft: safeIntInRange(r.wallsLeft, 0, 10, 0),
    oppWallsLeft: safeIntInRange(r.oppWallsLeft, 0, 10, 0),
    myDist: safeIntInRange(r.myDist, -1, 81, 0),
    oppDist: safeIntInRange(r.oppDist, -1, 81, 0),
    legalMoveCount: safeIntInRange(r.legalMoveCount, 0, 16, 0),
    isZeroWallEndgame: Boolean(r.isZeroWallEndgame),
    createdThreat: Boolean(r.createdThreat),
    avoidedThreat: Boolean(r.avoidedThreat),
    missedTacticalWin: Boolean(r.missedTacticalWin),
    allowedImmediateLoss: Boolean(r.allowedImmediateLoss),
    repeatedMove: Boolean(r.repeatedMove),
    distDelta: typeof r.distDelta === 'number' && Number.isFinite(r.distDelta)
      ? Math.max(-20, Math.min(20, Math.round(r.distDelta)))
      : 0,
  };

  if (r.actionType === 'move') {
    const toRow = safeIntInRange(r.toRow, 0, BOARD_SIZE - 1, -1);
    const toCol = safeIntInRange(r.toCol, 0, BOARD_SIZE - 1, -1);
    if (toRow === -1 || toCol === -1) return null;
    rec.toRow = toRow;
    rec.toCol = toCol;
    rec.isJump = Boolean(r.isJump);
    rec.isDiagonal = Boolean(r.isDiagonal);
    if (
      r.direction === 'forward' ||
      r.direction === 'backward' ||
      r.direction === 'left' ||
      r.direction === 'right' ||
      r.direction === 'jump_forward' ||
      r.direction === 'jump_diagonal'
    ) {
      rec.direction = r.direction;
    }
  } else {
    if (r.wallOrientation !== 'H' && r.wallOrientation !== 'V') return null;
    const wallRow = safeIntInRange(r.wallRow, 0, WALL_GRID_SIZE - 1, -1);
    const wallCol = safeIntInRange(r.wallCol, 0, WALL_GRID_SIZE - 1, -1);
    if (wallRow === -1 || wallCol === -1) return null;
    rec.wallOrientation = r.wallOrientation;
    rec.wallRow = wallRow;
    rec.wallCol = wallCol;
    if (
      r.wallStyle === 'offensive' ||
      r.wallStyle === 'defensive' ||
      r.wallStyle === 'balanced' ||
      r.wallStyle === 'wasted'
    ) {
      rec.wallStyle = r.wallStyle;
    }
    if (r.wallZone === 'near_opp' || r.wallZone === 'mid' || r.wallZone === 'near_self') {
      rec.wallZone = r.wallZone;
    }
    rec.oppGain = typeof r.oppGain === 'number' && Number.isFinite(r.oppGain) ? Math.round(r.oppGain) : 0;
    rec.selfLoss = typeof r.selfLoss === 'number' && Number.isFinite(r.selfLoss) ? Math.round(r.selfLoss) : 0;
    rec.netGain = typeof r.netGain === 'number' && Number.isFinite(r.netGain) ? Math.round(r.netGain) : 0;
  }

  return rec;
}

export function sanitizeLearningMemory(raw: unknown): HumanLearningMemory {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return createEmptyLearningMemory();
  }
  const obj = raw as Partial<HumanLearningMemory>;
  if (obj.version !== LEARNING_SCHEMA_VERSION) {
    return createEmptyLearningMemory();
  }

  const byRaw = (obj.byDifficulty && typeof obj.byDifficulty === 'object'
    ? obj.byDifficulty
    : {}) as Partial<Record<AIDifficulty, unknown>>;

  const recentDecisions: HumanDecisionRecord[] = [];
  if (Array.isArray(obj.recentDecisions)) {
    for (let i = 0; i < obj.recentDecisions.length; i++) {
      const sanitized = sanitizeDecisionRecord(obj.recentDecisions[i]);
      if (sanitized) recentDecisions.push(sanitized);
    }
  }
  const boundedDecisions = recentDecisions.slice(-MAX_RECENT_DECISIONS);

  const seenSet = new Set<string>();
  const seenKeys: string[] = [];
  if (Array.isArray(obj.seenKeys)) {
    for (let i = 0; i < obj.seenKeys.length; i++) {
      const k = obj.seenKeys[i];
      if (typeof k === 'string' && k.length > 0 && k.length <= 100 && !seenSet.has(k)) {
        seenSet.add(k);
        seenKeys.push(k);
      }
    }
  }
  const boundedSeenKeys = seenKeys.slice(-MAX_DEDUP_KEYS);

  const matchTags: HumanLearningMemory['matchTags'] = {};
  if (obj.matchTags && typeof obj.matchTags === 'object' && !Array.isArray(obj.matchTags)) {
    const entries = Object.entries(obj.matchTags as Record<string, unknown>).slice(-24);
    for (const [mid, val] of entries) {
      if (!mid || mid.length > 64 || !val || typeof val !== 'object') continue;
      const mv = val as { difficulty?: unknown; tags?: unknown };
      if (!isDifficulty(mv.difficulty) || !Array.isArray(mv.tags)) continue;
      const cleanTags = mv.tags
        .filter((t): t is string => typeof t === 'string' && t.length > 0 && t.length <= 32)
        .slice(0, 8);
      matchTags[mid] = { difficulty: mv.difficulty, tags: cleanTags };
    }
  }

  return {
    version: LEARNING_SCHEMA_VERSION,
    totalMatches: safeCount(obj.totalMatches, MAX_RECORDED_MATCHES * 10),
    totalHumanMoves: safeCount(obj.totalHumanMoves),
    global: sanitizeBucket(obj.global),
    byDifficulty: {
      easy: sanitizeBucket(byRaw.easy),
      medium: sanitizeBucket(byRaw.medium),
      hard: sanitizeBucket(byRaw.hard),
      expert: sanitizeBucket(byRaw.expert),
    },
    recentDecisions: boundedDecisions,
    seenKeys: boundedSeenKeys,
    matchTags,
  };
}

export function loadHumanLearning(): HumanLearningMemory {
  if (typeof localStorage === 'undefined') return createEmptyLearningMemory();
  try {
    const raw = localStorage.getItem(LEARNING_STORAGE_KEY);
    if (!raw) return createEmptyLearningMemory();
    return sanitizeLearningMemory(JSON.parse(raw));
  } catch {
    return createEmptyLearningMemory();
  }
}

export function saveHumanLearning(memory: HumanLearningMemory): void {
  if (typeof localStorage === 'undefined') return;
  try {
    const sanitized = sanitizeLearningMemory(memory);
    localStorage.setItem(LEARNING_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota or privacy-mode errors safely so gameplay is never blocked
  }
}

export function resetHumanLearning(): HumanLearningMemory {
  const empty = createEmptyLearningMemory();
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(LEARNING_STORAGE_KEY);
    } catch {
      // Ignore storage errors safely
    }
  }
  return empty;
}

/**
 * Only human turns in AI-controlled game modes are observed for AI learning.
 * Local 2 Player and AI turns are strictly excluded.
 */
export function isObservableHumanTurn(
  gameMode: GameMode,
  player: Player,
): boolean {
  const isAiMode = gameMode === 'ai' || gameMode === 'daily' || gameMode === 'tournament_ai';
  return isAiMode && player === 'blue';
}

function classifyMoveDirection(player: Player, from: Coord, to: Coord): {
  direction: MoveDirectionTag;
  isJump: boolean;
  isDiagonal: boolean;
} {
  const forwardSign = player === 'blue' ? -1 : 1;
  const dr = to.row - from.row;
  const dc = to.col - from.col;
  const manhattan = Math.abs(dr) + Math.abs(dc);
  const isJump = manhattan === 2;
  const isDiagonal = Math.abs(dr) === 1 && Math.abs(dc) === 1;

  if (isDiagonal) return { direction: 'jump_diagonal', isJump: true, isDiagonal: true };
  if (isJump && dr * forwardSign > 0) return { direction: 'jump_forward', isJump: true, isDiagonal: false };
  if (dr * forwardSign > 0) return { direction: 'forward', isJump, isDiagonal: false };
  if (dr * forwardSign < 0) return { direction: 'backward', isJump, isDiagonal: false };
  if (dc < 0) return { direction: 'left', isJump, isDiagonal: false };
  return { direction: 'right', isJump, isDiagonal: false };
}

function hasImmediateWinInGrid(
  grid: ReturnType<typeof buildWallGrid>,
  positions: Record<Player, Coord>,
  player: Player,
): boolean {
  const opp = otherPlayer(player);
  const goal = GOAL_ROW[player];
  const moves = getLegalMovesFromGrid(grid, positions[player], positions[opp]);
  for (let i = 0; i < moves.length; i++) {
    if (moves[i].row === goal) return true;
  }
  return false;
}

function wasRecentlyVisited(state: GameState, player: Player, target: Coord): boolean {
  if (!Array.isArray(state.history)) return false;
  let checked = 0;
  for (let i = state.history.length - 1; i >= 0 && checked < 4; i--) {
    const h = state.history[i];
    if (h && h.player === player && h.action.type === 'move') {
      checked++;
      if (h.prevPos.row === target.row && h.prevPos.col === target.col) {
        return true;
      }
    }
  }
  return false;
}

function applyBucketDelta(bucket: DifficultyLearningBucket, rec: HumanDecisionRecord, sign: 1 | -1): void {
  const add = (cur: number, d: number) => Math.max(0, Math.round((cur + d) * 100) / 100);

  bucket.movesObserved = add(bucket.movesObserved, sign);
  if (rec.actionType === 'move') {
    bucket.pawnMoves = add(bucket.pawnMoves, sign);
    if (rec.direction === 'forward') bucket.dirCounts.forward = add(bucket.dirCounts.forward, sign);
    else if (rec.direction === 'backward') bucket.dirCounts.backward = add(bucket.dirCounts.backward, sign);
    else if (rec.direction === 'left') bucket.dirCounts.left = add(bucket.dirCounts.left, sign);
    else if (rec.direction === 'right') bucket.dirCounts.right = add(bucket.dirCounts.right, sign);
    else if (rec.direction === 'jump_forward') {
      bucket.dirCounts.jumpForward = add(bucket.dirCounts.jumpForward, sign);
    } else if (rec.direction === 'jump_diagonal') {
      bucket.dirCounts.jumpDiagonal = add(bucket.dirCounts.jumpDiagonal, sign);
    }

    if (typeof rec.toCol === 'number' && rec.toCol >= 0 && rec.toCol < BOARD_SIZE) {
      bucket.colBias[rec.toCol] = add(bucket.colBias[rec.toCol], sign);
    }

    if (rec.isZeroWallEndgame) {
      bucket.zeroWall.total = add(bucket.zeroWall.total, sign);
      if (rec.direction === 'forward' || rec.direction === 'jump_forward') {
        bucket.zeroWall.forward = add(bucket.zeroWall.forward, sign);
      } else if (rec.direction === 'backward') {
        bucket.zeroWall.backward = add(bucket.zeroWall.backward, sign);
      } else {
        bucket.zeroWall.sideways = add(bucket.zeroWall.sideways, sign);
      }
      if (rec.isJump) bucket.zeroWall.jumps = add(bucket.zeroWall.jumps, sign);
      if (rec.missedTacticalWin || rec.allowedImmediateLoss || rec.repeatedMove) {
        bucket.zeroWall.mistakes = add(bucket.zeroWall.mistakes, sign);
      }
    }
  } else {
    bucket.wallMoves = add(bucket.wallMoves, sign);
    if (rec.wallOrientation === 'H') bucket.wallOrientCounts.H = add(bucket.wallOrientCounts.H, sign);
    else if (rec.wallOrientation === 'V') bucket.wallOrientCounts.V = add(bucket.wallOrientCounts.V, sign);

    if (rec.wallStyle === 'offensive') {
      bucket.wallStyleCounts.offensive = add(bucket.wallStyleCounts.offensive, sign);
    } else if (rec.wallStyle === 'defensive') {
      bucket.wallStyleCounts.defensive = add(bucket.wallStyleCounts.defensive, sign);
    } else if (rec.wallStyle === 'balanced') {
      bucket.wallStyleCounts.balanced = add(bucket.wallStyleCounts.balanced, sign);
    } else if (rec.wallStyle === 'wasted') {
      bucket.wallStyleCounts.wasted = add(bucket.wallStyleCounts.wasted, sign);
      bucket.tactics.wastedWalls = add(bucket.tactics.wastedWalls, sign);
    }

    if (rec.wallZone === 'near_opp') bucket.wallZoneCounts.nearOpp = add(bucket.wallZoneCounts.nearOpp, sign);
    else if (rec.wallZone === 'mid') bucket.wallZoneCounts.mid = add(bucket.wallZoneCounts.mid, sign);
    else if (rec.wallZone === 'near_self') bucket.wallZoneCounts.nearSelf = add(bucket.wallZoneCounts.nearSelf, sign);

    if (
      typeof rec.wallRow === 'number' &&
      typeof rec.wallCol === 'number' &&
      rec.wallRow >= 0 &&
      rec.wallRow < WALL_GRID_SIZE &&
      rec.wallCol >= 0 &&
      rec.wallCol < WALL_GRID_SIZE
    ) {
      const idx = rec.wallRow * WALL_GRID_SIZE + rec.wallCol;
      if (rec.wallOrientation === 'H') {
        bucket.wallHeatmapH[idx] = add(bucket.wallHeatmapH[idx], sign);
      } else if (rec.wallOrientation === 'V') {
        bucket.wallHeatmapV[idx] = add(bucket.wallHeatmapV[idx], sign);
      }
    }
  }

  if (rec.createdThreat) bucket.tactics.createdThreat = add(bucket.tactics.createdThreat, sign);
  if (rec.avoidedThreat) bucket.tactics.avoidedThreat = add(bucket.tactics.avoidedThreat, sign);
  if (rec.missedTacticalWin) bucket.tactics.missedImmediateWin = add(bucket.tactics.missedImmediateWin, sign);
  if (rec.allowedImmediateLoss) bucket.tactics.allowedImmediateLoss = add(bucket.tactics.allowedImmediateLoss, sign);
  if (rec.repeatedMove) bucket.tactics.repeatedMoves = add(bucket.tactics.repeatedMoves, sign);
}

function decayBucket(bucket: DifficultyLearningBucket, factor: number): void {
  const d = (v: number) => Math.round(v * factor * 100) / 100;
  bucket.movesObserved = d(bucket.movesObserved);
  bucket.pawnMoves = d(bucket.pawnMoves);
  bucket.wallMoves = d(bucket.wallMoves);
  bucket.dirCounts.forward = d(bucket.dirCounts.forward);
  bucket.dirCounts.backward = d(bucket.dirCounts.backward);
  bucket.dirCounts.left = d(bucket.dirCounts.left);
  bucket.dirCounts.right = d(bucket.dirCounts.right);
  bucket.dirCounts.jumpForward = d(bucket.dirCounts.jumpForward);
  bucket.dirCounts.jumpDiagonal = d(bucket.dirCounts.jumpDiagonal);
  bucket.wallOrientCounts.H = d(bucket.wallOrientCounts.H);
  bucket.wallOrientCounts.V = d(bucket.wallOrientCounts.V);
  bucket.wallStyleCounts.offensive = d(bucket.wallStyleCounts.offensive);
  bucket.wallStyleCounts.defensive = d(bucket.wallStyleCounts.defensive);
  bucket.wallStyleCounts.balanced = d(bucket.wallStyleCounts.balanced);
  bucket.wallStyleCounts.wasted = d(bucket.wallStyleCounts.wasted);
  bucket.wallZoneCounts.nearOpp = d(bucket.wallZoneCounts.nearOpp);
  bucket.wallZoneCounts.mid = d(bucket.wallZoneCounts.mid);
  bucket.wallZoneCounts.nearSelf = d(bucket.wallZoneCounts.nearSelf);
  for (let i = 0; i < bucket.wallHeatmapH.length; i++) bucket.wallHeatmapH[i] = d(bucket.wallHeatmapH[i]);
  for (let i = 0; i < bucket.wallHeatmapV.length; i++) bucket.wallHeatmapV[i] = d(bucket.wallHeatmapV[i]);
  for (let i = 0; i < bucket.colBias.length; i++) bucket.colBias[i] = d(bucket.colBias[i]);
  bucket.zeroWall.total = d(bucket.zeroWall.total);
  bucket.zeroWall.forward = d(bucket.zeroWall.forward);
  bucket.zeroWall.sideways = d(bucket.zeroWall.sideways);
  bucket.zeroWall.backward = d(bucket.zeroWall.backward);
  bucket.zeroWall.jumps = d(bucket.zeroWall.jumps);
  bucket.zeroWall.mistakes = d(bucket.zeroWall.mistakes);
  bucket.tactics.createdThreat = d(bucket.tactics.createdThreat);
  bucket.tactics.avoidedThreat = d(bucket.tactics.avoidedThreat);
  bucket.tactics.missedImmediateWin = d(bucket.tactics.missedImmediateWin);
  bucket.tactics.allowedImmediateLoss = d(bucket.tactics.allowedImmediateLoss);
  bucket.tactics.repeatedMoves = d(bucket.tactics.repeatedMoves);
  bucket.tactics.wastedWalls = d(bucket.tactics.wastedWalls);
}

/**
 * Records a single verified human decision into the bounded offline learning memory.
 * Returns the same memory reference untouched when excluded or duplicated.
 */
export function recordHumanDecision(
  memory: HumanLearningMemory,
  params: {
    matchId: string;
    gameMode: GameMode;
    difficulty: AIDifficulty;
    stateBefore: GameState;
    player: Player;
    action: GameAction;
  },
): HumanLearningMemory {
  const { matchId, gameMode, difficulty, stateBefore, player, action } = params;
  if (!isObservableHumanTurn(gameMode, player)) return memory;
  if (!stateBefore || stateBefore.winner !== null || stateBefore.turn !== player) return memory;
  if (!matchId) return memory;

  const dedupKey = `${matchId}:${stateBefore.turnCount}:${player}`;
  if (memory.seenKeys.includes(dedupKey)) return memory;

  const opp = otherPlayer(player);
  const grid = buildWallGrid(stateBefore.walls);
  const myPos = stateBefore.positions[player];
  const oppPos = stateBefore.positions[opp];
  const legalMoves = getLegalMovesFromGrid(grid, myPos, oppPos);
  const myDist = getShortestPathDistanceInGrid(grid, myPos, GOAL_ROW[player]);
  const oppDist = getShortestPathDistanceInGrid(grid, oppPos, GOAL_ROW[opp]);
  const oppWonBeforeThreat = hasImmediateWinInGrid(grid, stateBefore.positions, opp);
  const hadImmediateWin = legalMoves.some((m) => m.row === GOAL_ROW[player]);

  const record: HumanDecisionRecord = {
    key: dedupKey,
    matchId,
    turnCount: stateBefore.turnCount,
    difficulty,
    actionType: action.type,
    fromRow: myPos.row,
    fromCol: myPos.col,
    wallsLeft: Math.max(0, Math.floor(stateBefore.wallsLeft[player])),
    oppWallsLeft: Math.max(0, Math.floor(stateBefore.wallsLeft[opp])),
    myDist,
    oppDist,
    legalMoveCount: legalMoves.length,
    isZeroWallEndgame: Math.floor(stateBefore.wallsLeft[player]) <= 0,
    createdThreat: false,
    avoidedThreat: false,
    missedTacticalWin: false,
    allowedImmediateLoss: false,
    repeatedMove: false,
    distDelta: 0,
  };

  if (action.type === 'move') {
    const dirInfo = classifyMoveDirection(player, myPos, action.to);
    const newDist = getShortestPathDistanceInGrid(grid, action.to, GOAL_ROW[player]);
    const nextPositions = { ...stateBefore.positions, [player]: action.to };
    const oppCanWinAfter = hasImmediateWinInGrid(grid, nextPositions, opp);

    // Check if there was at least one safe legal move available when player allowed an immediate loss
    let hadSafeAlternative = false;
    if (oppCanWinAfter) {
      for (let i = 0; i < legalMoves.length; i++) {
        const testPos = { ...stateBefore.positions, [player]: legalMoves[i] };
        if (!hasImmediateWinInGrid(grid, testPos, opp)) {
          hadSafeAlternative = true;
          break;
        }
      }
    }

    record.toRow = action.to.row;
    record.toCol = action.to.col;
    record.direction = dirInfo.direction;
    record.isJump = dirInfo.isJump;
    record.isDiagonal = dirInfo.isDiagonal;
    record.distDelta = myDist !== -1 && newDist !== -1 ? newDist - myDist : 0;
    record.createdThreat = newDist === 1 || (myDist !== -1 && newDist !== -1 && newDist <= myDist - 2);
    record.avoidedThreat = oppWonBeforeThreat && !oppCanWinAfter;
    record.missedTacticalWin = hadImmediateWin && action.to.row !== GOAL_ROW[player];
    record.allowedImmediateLoss = oppCanWinAfter && hadSafeAlternative;
    record.repeatedMove = wasRecentlyVisited(stateBefore, player, action.to);
  } else {
    const { row, col, orientation } = action.wall;
    if (!validateWallPlacementInGrid(grid, stateBefore.positions, row, col, orientation).valid) {
      return memory;
    }
    const idx = row * WALL_GRID_SIZE + col;
    const arr = orientation === 'H' ? grid.h : grid.v;
    arr[idx] = 1;
    const newMyDist = getShortestPathDistanceInGrid(grid, myPos, GOAL_ROW[player]);
    const newOppDist = getShortestPathDistanceInGrid(grid, oppPos, GOAL_ROW[opp]);
    const oppCanWinAfter = hasImmediateWinInGrid(grid, stateBefore.positions, opp);
    arr[idx] = 0;

    const oppGain = oppDist !== -1 && newOppDist !== -1 ? newOppDist - oppDist : 0;
    const selfLoss = myDist !== -1 && newMyDist !== -1 ? newMyDist - myDist : 0;
    const netGain = oppGain - selfLoss;

    const distToOpp = Math.abs(row - oppPos.row) + Math.abs(col - oppPos.col);
    const distToSelf = Math.abs(row - myPos.row) + Math.abs(col - myPos.col);
    const wallZone: WallZoneTag =
      distToOpp <= 2 ? 'near_opp' : distToSelf <= 2 ? 'near_self' : 'mid';

    let wallStyle: WallStyleTag = 'balanced';
    if (oppWonBeforeThreat && !oppCanWinAfter) {
      wallStyle = 'defensive';
    } else if (netGain <= 0 && oppGain <= 0) {
      wallStyle = 'wasted';
    } else if (oppGain >= 2 && selfLoss <= 0) {
      wallStyle = 'offensive';
    } else if (oppDist <= 3 && oppGain >= 1) {
      wallStyle = 'defensive';
    }

    record.wallOrientation = orientation;
    record.wallRow = row;
    record.wallCol = col;
    record.wallStyle = wallStyle;
    record.wallZone = wallZone;
    record.oppGain = oppGain;
    record.selfLoss = selfLoss;
    record.netGain = netGain;
    record.createdThreat = netGain >= 2;
    record.avoidedThreat = oppWonBeforeThreat && !oppCanWinAfter;
    record.missedTacticalWin = hadImmediateWin;
    record.allowedImmediateLoss = oppCanWinAfter && !oppWonBeforeThreat;
  }

  // Clone cleanly so React state stays immutable
  const next: HumanLearningMemory = {
    ...memory,
    totalHumanMoves: memory.totalHumanMoves + 1,
    global: sanitizeBucket(memory.global),
    byDifficulty: {
      easy: sanitizeBucket(memory.byDifficulty.easy),
      medium: sanitizeBucket(memory.byDifficulty.medium),
      hard: sanitizeBucket(memory.byDifficulty.hard),
      expert: sanitizeBucket(memory.byDifficulty.expert),
    },
    recentDecisions: [...memory.recentDecisions, record].slice(-MAX_RECENT_DECISIONS),
    seenKeys: [...memory.seenKeys, dedupKey].slice(-MAX_DEDUP_KEYS),
    matchTags: { ...memory.matchTags },
  };

  applyBucketDelta(next.global, record, 1);
  applyBucketDelta(next.byDifficulty[difficulty], record, 1);

  // Track strategy tags observed during this match (for outcome correlation on match end)
  const existing = next.matchTags[matchId]?.tags ?? [];
  const tagSet = new Set<string>(existing);
  if (record.actionType === 'wall' && stateBefore.turnCount <= 8) tagSet.add('early_wall_rush');
  if (record.actionType === 'wall' && record.wallStyle === 'offensive') tagSet.add('offensive_walling');
  if (record.actionType === 'wall' && record.wallStyle === 'defensive') tagSet.add('defensive_walling');
  if (record.actionType === 'move' && record.isJump) tagSet.add('jump_pressure');
  if (record.actionType === 'move' && typeof record.toCol === 'number') {
    if (record.toCol <= 2) tagSet.add('left_flank');
    else if (record.toCol >= 6) tagSet.add('right_flank');
    else if (record.toCol >= 3 && record.toCol <= 5) tagSet.add('center_push');
  }
  next.matchTags[matchId] = { difficulty, tags: Array.from(tagSet).slice(0, 8) };

  // Keep matchTags bounded
  const tagKeys = Object.keys(next.matchTags);
  if (tagKeys.length > 24) {
    for (let i = 0; i < tagKeys.length - 24; i++) {
      delete next.matchTags[tagKeys[i]];
    }
  }

  return next;
}

/**
 * Rolls back human observations from `turnCount >= fromTurnCount` in the active match
 * when the player uses Undo, keeping learning data consistent with actual gameplay.
 */
export function rollbackHumanDecisions(
  memory: HumanLearningMemory,
  matchId: string,
  fromTurnCount: number,
): HumanLearningMemory {
  if (!matchId) return memory;
  const kept: HumanDecisionRecord[] = [];
  const removed: HumanDecisionRecord[] = [];
  for (let i = 0; i < memory.recentDecisions.length; i++) {
    const r = memory.recentDecisions[i];
    if (r.matchId === matchId && r.turnCount >= fromTurnCount) {
      removed.push(r);
    } else {
      kept.push(r);
    }
  }
  if (removed.length === 0) return memory;

  const removedKeys = new Set(removed.map((r) => r.key));
  const next: HumanLearningMemory = {
    ...memory,
    totalHumanMoves: Math.max(0, memory.totalHumanMoves - removed.length),
    global: sanitizeBucket(memory.global),
    byDifficulty: {
      easy: sanitizeBucket(memory.byDifficulty.easy),
      medium: sanitizeBucket(memory.byDifficulty.medium),
      hard: sanitizeBucket(memory.byDifficulty.hard),
      expert: sanitizeBucket(memory.byDifficulty.expert),
    },
    recentDecisions: kept,
    seenKeys: memory.seenKeys.filter((k) => !removedKeys.has(k)),
    matchTags: { ...memory.matchTags },
  };
  for (const r of removed) {
    applyBucketDelta(next.global, r, -1);
    applyBucketDelta(next.byDifficulty[r.difficulty], r, -1);
  }
  return next;
}

/**
 * Records final match outcome for strategy-outcome correlation (idempotent per matchId).
 * Applies gentle rolling decay after high match counts so the AI gradually adapts over time.
 */
export function finalizeHumanMatch(
  memory: HumanLearningMemory,
  params: {
    matchId: string;
    gameMode: GameMode;
    difficulty: AIDifficulty;
    winner: Player;
  },
): HumanLearningMemory {
  const { matchId, gameMode, difficulty, winner } = params;
  if (!isObservableHumanTurn(gameMode, 'blue')) return memory;
  if (!matchId) return memory;

  const outcomeKey = `match_outcome:${matchId}`;
  if (memory.seenKeys.includes(outcomeKey)) return memory;

  const humanWon = winner === 'blue';
  const tags = memory.matchTags[matchId]?.tags ?? [];

  const next: HumanLearningMemory = {
    ...memory,
    totalMatches: memory.totalMatches + 1,
    global: sanitizeBucket(memory.global),
    byDifficulty: {
      easy: sanitizeBucket(memory.byDifficulty.easy),
      medium: sanitizeBucket(memory.byDifficulty.medium),
      hard: sanitizeBucket(memory.byDifficulty.hard),
      expert: sanitizeBucket(memory.byDifficulty.expert),
    },
    seenKeys: [...memory.seenKeys, outcomeKey].slice(-MAX_DEDUP_KEYS),
    matchTags: { ...memory.matchTags },
  };

  const applyOutcome = (bucket: DifficultyLearningBucket) => {
    bucket.matchesCompleted += 1;
    if (humanWon) bucket.wins += 1;
    else bucket.losses += 1;
    for (const tag of tags) {
      if (!bucket.strategyOutcomes[tag]) {
        if (Object.keys(bucket.strategyOutcomes).length >= MAX_STRATEGY_TAG_ENTRIES) continue;
        bucket.strategyOutcomes[tag] = { wins: 0, losses: 0 };
      }
      if (humanWon) bucket.strategyOutcomes[tag].wins += 1;
      else bucket.strategyOutcomes[tag].losses += 1;
    }
  };

  applyOutcome(next.global);
  applyOutcome(next.byDifficulty[difficulty]);
  delete next.matchTags[matchId];

  // Gradual exponential decay every 25 completed matches so recent habits stay relevant
  if (next.totalMatches > 0 && next.totalMatches % 25 === 0) {
    decayBucket(next.global, 0.85);
    for (const d of DIFFICULTIES) decayBucket(next.byDifficulty[d], 0.85);
  }

  return next;
}

/**
 * Analyzes stored observations into confidence-gated strategic insights for an AI mode.
 * Blends the difficulty-specific bucket (70%) with the global bucket (30%) once enough
 * data exists, so per-difficulty adaptation stays distinct while avoiding cold-start spikes.
 */
export function analyzeHumanStrategy(
  memory: HumanLearningMemory | null | undefined,
  difficulty: AIDifficulty | 'global' = 'global',
): HumanStrategyInsights {
  const neutral: HumanStrategyInsights = {
    difficulty,
    sampleMoves: 0,
    sampleMatches: 0,
    confidence: 0,
    active: false,
    preferredSide: 'balanced',
    sideStrength: 0,
    wallUsageRate: 0.25,
    wallAggression: 0.5,
    wallDefenseBias: 0.5,
    horizontalWallBias: 0,
    backwardTendency: 0,
    jumpTendency: 0,
    zeroWallRisk: 0,
    mistakeRate: 0,
    colWeights: new Array(BOARD_SIZE).fill(0),
    topWallHotspots: [],
    effectiveStrategies: [],
    losingStrategies: [],
  };

  if (!memory) return neutral;
  const g = memory.global;
  if (!g || g.movesObserved <= 0) return neutral;

  const spec = difficulty === 'global' ? g : memory.byDifficulty[difficulty];
  const blendSpec = difficulty !== 'global' && spec.movesObserved >= 6 ? 0.65 : 0.0;
  const blendGlob = 1 - blendSpec;

  const totalMoves = Math.max(g.movesObserved, spec.movesObserved);
  const sampleMoves = difficulty === 'global' ? g.movesObserved : spec.movesObserved + g.movesObserved * 0.35;
  const confidence = Math.min(1, Math.max(0, (sampleMoves - (MIN_MOVES_FOR_LEARNING - 4)) / (FULL_CONFIDENCE_MOVES - (MIN_MOVES_FOR_LEARNING - 4))));
  const active = totalMoves >= MIN_MOVES_FOR_LEARNING && confidence > 0.05;

  const mix = (a: number, b: number) => a * blendSpec + b * blendGlob;

  const calcWallRate = (b: DifficultyLearningBucket) =>
    b.movesObserved > 0 ? b.wallMoves / b.movesObserved : 0.25;
  const calcWallAgg = (b: DifficultyLearningBucket) => {
    const t = b.wallStyleCounts.offensive + b.wallStyleCounts.defensive + b.wallStyleCounts.balanced + 0.001;
    return b.wallStyleCounts.offensive / t;
  };
  const calcWallDef = (b: DifficultyLearningBucket) => {
    const t = b.wallStyleCounts.offensive + b.wallStyleCounts.defensive + b.wallStyleCounts.balanced + 0.001;
    return b.wallStyleCounts.defensive / t;
  };
  const calcHBias = (b: DifficultyLearningBucket) => {
    const t = b.wallOrientCounts.H + b.wallOrientCounts.V;
    if (t <= 0) return 0;
    return (b.wallOrientCounts.H - b.wallOrientCounts.V) / t;
  };
  const calcBack = (b: DifficultyLearningBucket) =>
    b.pawnMoves > 0 ? b.dirCounts.backward / b.pawnMoves : 0;
  const calcJump = (b: DifficultyLearningBucket) =>
    b.pawnMoves > 0 ? (b.dirCounts.jumpForward + b.dirCounts.jumpDiagonal) / b.pawnMoves : 0;
  const calcZeroRisk = (b: DifficultyLearningBucket) =>
    b.zeroWall.total > 0
      ? (b.zeroWall.sideways + b.zeroWall.backward * 1.4 + b.zeroWall.mistakes) / (b.zeroWall.total * 1.4)
      : 0;
  const calcMistake = (b: DifficultyLearningBucket) =>
    b.movesObserved > 0
      ? (b.tactics.missedImmediateWin * 1.5 +
          b.tactics.allowedImmediateLoss * 1.5 +
          b.tactics.repeatedMoves +
          b.tactics.wastedWalls * 0.8) /
        b.movesObserved
      : 0;

  // Lane preferences (columns 0..8)
  const colWeights = new Array(BOARD_SIZE).fill(0);
  let colSum = 0;
  for (let c = 0; c < BOARD_SIZE; c++) {
    const v = mix(spec.colBias[c], g.colBias[c]);
    colWeights[c] = v;
    colSum += v;
  }
  let leftMass = 0;
  let midMass = 0;
  let rightMass = 0;
  if (colSum > 0) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const share = colWeights[c] / colSum;
      colWeights[c] = Math.round((share - 1 / BOARD_SIZE) * 1000) / 1000;
      if (c <= 2) leftMass += share;
      else if (c <= 5) midMass += share;
      else rightMass += share;
    }
  }
  let preferredSide: HumanStrategyInsights['preferredSide'] = 'balanced';
  let sideStrength = 0;
  const maxFlank = Math.max(leftMass, rightMass, midMass);
  if (maxFlank > 0.42) {
    if (leftMass === maxFlank && leftMass - rightMass > 0.1) {
      preferredSide = 'left';
      sideStrength = Math.min(1, (leftMass - rightMass) * 2);
    } else if (rightMass === maxFlank && rightMass - leftMass > 0.1) {
      preferredSide = 'right';
      sideStrength = Math.min(1, (rightMass - leftMass) * 2);
    } else if (midMass === maxFlank && midMass > 0.5) {
      preferredSide = 'center';
      sideStrength = Math.min(1, (midMass - 0.34) * 2);
    }
  }

  // Extract top 6 wall hotspots from blended heatmap
  const hotspots: Array<{ orientation: Orientation; row: number; col: number; weight: number }> = [];
  let maxHeat = 0;
  for (let i = 0; i < MAX_WALL_HEATMAP_SLOTS; i++) {
    const hVal = mix(spec.wallHeatmapH[i], g.wallHeatmapH[i]);
    const vVal = mix(spec.wallHeatmapV[i], g.wallHeatmapV[i]);
    if (hVal > maxHeat) maxHeat = hVal;
    if (vVal > maxHeat) maxHeat = vVal;
    if (hVal >= 1.5) {
      hotspots.push({
        orientation: 'H',
        row: (i / WALL_GRID_SIZE) | 0,
        col: i % WALL_GRID_SIZE,
        weight: hVal,
      });
    }
    if (vVal >= 1.5) {
      hotspots.push({
        orientation: 'V',
        row: (i / WALL_GRID_SIZE) | 0,
        col: i % WALL_GRID_SIZE,
        weight: vVal,
      });
    }
  }
  hotspots.sort((a, b) => b.weight - a.weight);
  const topWallHotspots = hotspots.slice(0, 6).map((h) => ({
    ...h,
    weight: maxHeat > 0 ? Math.round((h.weight / maxHeat) * 100) / 100 : 0,
  }));

  // Strategy tags that reliably correlate with wins vs losses (minimum 3 completed matches)
  const effectiveStrategies: string[] = [];
  const losingStrategies: string[] = [];
  const outcomeSrc = spec.matchesCompleted >= 3 ? spec.strategyOutcomes : g.strategyOutcomes;
  for (const [tag, stat] of Object.entries(outcomeSrc)) {
    const n = stat.wins + stat.losses;
    if (n < 3) continue;
    const winRate = stat.wins / n;
    if (winRate >= 0.65) effectiveStrategies.push(tag);
    else if (winRate <= 0.35) losingStrategies.push(tag);
  }

  return {
    difficulty,
    sampleMoves: Math.round(totalMoves),
    sampleMatches: difficulty === 'global' ? g.matchesCompleted : spec.matchesCompleted || g.matchesCompleted,
    confidence: Math.round(confidence * 1000) / 1000,
    active,
    preferredSide,
    sideStrength: Math.round(sideStrength * 1000) / 1000,
    wallUsageRate: Math.round(mix(calcWallRate(spec), calcWallRate(g)) * 1000) / 1000,
    wallAggression: Math.round(mix(calcWallAgg(spec), calcWallAgg(g)) * 1000) / 1000,
    wallDefenseBias: Math.round(mix(calcWallDef(spec), calcWallDef(g)) * 1000) / 1000,
    horizontalWallBias: Math.round(mix(calcHBias(spec), calcHBias(g)) * 1000) / 1000,
    backwardTendency: Math.round(mix(calcBack(spec), calcBack(g)) * 1000) / 1000,
    jumpTendency: Math.round(mix(calcJump(spec), calcJump(g)) * 1000) / 1000,
    zeroWallRisk: Math.round(Math.min(1, mix(calcZeroRisk(spec), calcZeroRisk(g))) * 1000) / 1000,
    mistakeRate: Math.round(Math.min(1, mix(calcMistake(spec), calcMistake(g))) * 1000) / 1000,
    colWeights,
    topWallHotspots,
    effectiveStrategies,
    losingStrategies,
  };
}
