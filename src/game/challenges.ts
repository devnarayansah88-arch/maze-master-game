import {
  buildWallGrid,
  getShortestPathDistanceInGrid,
  GOAL_ROW,
  validateWallPlacementInGrid,
} from './rules';
import type {
  AIDifficulty,
  Coord,
  DailyChallenge,
  GameState,
  InitialBoardSetup,
  Orientation,
  Player,
  Wall,
} from './types';

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashDate(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function makeRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

interface PresetTemplate {
  title: string;
  description: string;
  blueStart: Coord;
  redStart: Coord;
  wallsLeft: { blue: number; red: number };
  walls: Array<{ row: number; col: number; orientation: Orientation; owner: Player }>;
}

const CHALLENGE_TEMPLATES: PresetTemplate[] = [
  {
    title: 'Twin Gates',
    description: 'Two central barriers split the arena. Choose your flank early.',
    blueStart: { row: 8, col: 4 },
    redStart: { row: 0, col: 4 },
    wallsLeft: { blue: 8, red: 8 },
    walls: [
      { row: 3, col: 1, orientation: 'H', owner: 'red' },
      { row: 3, col: 5, orientation: 'H', owner: 'blue' },
      { row: 5, col: 3, orientation: 'H', owner: 'red' },
    ],
  },
  {
    title: 'Diagonal Duel',
    description: 'Asymmetric corner starts with a central fortress channel.',
    blueStart: { row: 8, col: 1 },
    redStart: { row: 0, col: 7 },
    wallsLeft: { blue: 7, red: 7 },
    walls: [
      { row: 2, col: 4, orientation: 'V', owner: 'red' },
      { row: 4, col: 3, orientation: 'V', owner: 'blue' },
      { row: 4, col: 5, orientation: 'H', owner: 'red' },
      { row: 6, col: 2, orientation: 'H', owner: 'blue' },
    ],
  },
  {
    title: 'The Citadel',
    description: 'Tight mid-board corridors where every single wall changes tempo.',
    blueStart: { row: 7, col: 4 },
    redStart: { row: 1, col: 4 },
    wallsLeft: { blue: 6, red: 6 },
    walls: [
      { row: 2, col: 2, orientation: 'H', owner: 'red' },
      { row: 2, col: 5, orientation: 'H', owner: 'red' },
      { row: 5, col: 2, orientation: 'H', owner: 'blue' },
      { row: 5, col: 5, orientation: 'H', owner: 'blue' },
      { row: 3, col: 3, orientation: 'V', owner: 'red' },
      { row: 4, col: 4, orientation: 'V', owner: 'blue' },
    ],
  },
  {
    title: 'Spiral Run',
    description: 'Offset openings reward clever path reading and fast jumps.',
    blueStart: { row: 8, col: 7 },
    redStart: { row: 0, col: 1 },
    wallsLeft: { blue: 8, red: 8 },
    walls: [
      { row: 2, col: 1, orientation: 'H', owner: 'red' },
      { row: 3, col: 4, orientation: 'V', owner: 'blue' },
      { row: 5, col: 6, orientation: 'H', owner: 'blue' },
      { row: 5, col: 2, orientation: 'V', owner: 'red' },
    ],
  },
  {
    title: 'Narrow Bridge',
    description: 'One vertical corridor dominates the center. Outmaneuver fast.',
    blueStart: { row: 7, col: 2 },
    redStart: { row: 1, col: 6 },
    wallsLeft: { blue: 7, red: 7 },
    walls: [
      { row: 3, col: 0, orientation: 'H', owner: 'red' },
      { row: 3, col: 2, orientation: 'H', owner: 'blue' },
      { row: 4, col: 5, orientation: 'H', owner: 'red' },
      { row: 4, col: 7, orientation: 'H', owner: 'blue' },
    ],
  },
  {
    title: 'Endgame Sprint',
    description: 'Limited walls left — race to the edge with sharp timing.',
    blueStart: { row: 6, col: 4 },
    redStart: { row: 2, col: 4 },
    wallsLeft: { blue: 4, red: 4 },
    walls: [
      { row: 2, col: 3, orientation: 'H', owner: 'red' },
      { row: 5, col: 4, orientation: 'H', owner: 'blue' },
      { row: 3, col: 1, orientation: 'V', owner: 'blue' },
      { row: 4, col: 6, orientation: 'V', owner: 'red' },
    ],
  },
];

function buildVerifiedSetup(template: PresetTemplate): InitialBoardSetup {
  const placed: Wall[] = [];
  const positions = {
    blue: { ...template.blueStart },
    red: { ...template.redStart },
  };
  for (let i = 0; i < template.walls.length; i++) {
    const candidate = template.walls[i];
    const grid = buildWallGrid(placed);
    const check = validateWallPlacementInGrid(
      grid,
      positions,
      candidate.row,
      candidate.col,
      candidate.orientation,
    );
    if (check.valid) {
      placed.push({
        row: candidate.row,
        col: candidate.col,
        orientation: candidate.orientation,
        owner: candidate.owner,
        placedAtTurn: 0,
      });
    }
  }
  // Double-check both players still have open paths
  const finalGrid = buildWallGrid(placed);
  const bDist = getShortestPathDistanceInGrid(finalGrid, positions.blue, GOAL_ROW.blue);
  const rDist = getShortestPathDistanceInGrid(finalGrid, positions.red, GOAL_ROW.red);
  if (bDist === -1 || rDist === -1) {
    return {
      positions,
      wallsLeft: { ...template.wallsLeft },
      walls: [],
      turn: 'blue',
    };
  }
  return {
    positions,
    wallsLeft: { ...template.wallsLeft },
    walls: placed,
    turn: 'blue',
  };
}

/**
 * Deterministically generates 3 daily maze challenges for a given YYYY-MM-DD key.
 */
export function getDailyChallenges(dateKey: string = getTodayDateKey()): DailyChallenge[] {
  const rng = makeRng(hashDate(dateKey));
  const indices = CHALLENGE_TEMPLATES.map((_, i) => i);
  // Deterministic Fisher-Yates shuffle
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }

  const tiers: Array<{ diff: AIDifficulty; xp: number; coins: number }> = [
    { diff: 'easy', xp: 60, coins: 40 },
    { diff: 'medium', xp: 100, coins: 70 },
    { diff: 'hard', xp: 160, coins: 110 },
  ];

  return tiers.map((tier, slotIndex) => {
    const tpl = CHALLENGE_TEMPLATES[indices[slotIndex]];
    return {
      id: `${dateKey}-${slotIndex}`,
      dateKey,
      slotIndex,
      title: tpl.title,
      description: tpl.description,
      difficulty: tier.diff,
      xpReward: tier.xp,
      coinReward: tier.coins,
      setup: buildVerifiedSetup(tpl),
    };
  });
}

export function createGameStateFromSetup(
  setup: InitialBoardSetup,
  now: number = Date.now(),
): GameState {
  return {
    positions: {
      blue: { ...setup.positions.blue },
      red: { ...setup.positions.red },
    },
    wallsLeft: { ...setup.wallsLeft },
    walls: setup.walls.map((w) => ({ ...w })),
    turn: setup.turn ?? 'blue',
    turnCount: 0,
    winner: null,
    lastAction: null,
    history: [],
    startedAt: now,
    endedAt: null,
  };
}
