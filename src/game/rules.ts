import {
  BOARD_SIZE,
  INITIAL_WALLS,
  WALL_GRID_SIZE,
  type Coord,
  type GameAction,
  type GameState,
  type Orientation,
  type Player,
  type Wall,
  type WallValidationResult,
} from './types';

export const GOAL_ROW: Record<Player, number> = {
  blue: 0,
  red: BOARD_SIZE - 1,
};

export const START_POS: Record<Player, Coord> = {
  blue: { row: BOARD_SIZE - 1, col: 4 },
  red: { row: 0, col: 4 },
};

const ORTHO_DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

// Reusable BFS buffers for zero-GC fast pathfinding in AI search
const BFS_QUEUE = new Int16Array(BOARD_SIZE * BOARD_SIZE);
const BFS_DIST = new Int16Array(BOARD_SIZE * BOARD_SIZE);

export function otherPlayer(player: Player): Player {
  return player === 'blue' ? 'red' : 'blue';
}

export function isSameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function isInsideBoard(row: number, col: number): boolean {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function isInsideWallGrid(row: number, col: number): boolean {
  return row >= 0 && row < WALL_GRID_SIZE && col >= 0 && col < WALL_GRID_SIZE;
}

export function createInitialGameState(now: number = Date.now()): GameState {
  return {
    positions: {
      blue: { ...START_POS.blue },
      red: { ...START_POS.red },
    },
    wallsLeft: {
      blue: INITIAL_WALLS,
      red: INITIAL_WALLS,
    },
    walls: [],
    turn: 'blue',
    turnCount: 0,
    winner: null,
    lastAction: null,
    history: [],
    startedAt: now,
    endedAt: null,
  };
}

/**
 * Compact wall lookup representation for ultra-fast edge checks during BFS/AI.
 * hWalls[r * 8 + c] = 1 if horizontal wall exists at (r, c)
 * vWalls[r * 8 + c] = 1 if vertical wall exists at (r, c)
 */
export interface WallGrid {
  h: Uint8Array;
  v: Uint8Array;
}

export function buildWallGrid(walls: ReadonlyArray<Pick<Wall, 'row' | 'col' | 'orientation'>>): WallGrid {
  const h = new Uint8Array(WALL_GRID_SIZE * WALL_GRID_SIZE);
  const v = new Uint8Array(WALL_GRID_SIZE * WALL_GRID_SIZE);
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const idx = w.row * WALL_GRID_SIZE + w.col;
    if (w.orientation === 'H') {
      h[idx] = 1;
    } else {
      v[idx] = 1;
    }
  }
  return { h, v };
}

/**
 * Checks whether movement between two orthogonally adjacent cells is blocked by a wall.
 */
export function isEdgeBlockedInGrid(
  grid: WallGrid,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
): boolean {
  if (r1 === r2) {
    // Horizontal movement across a vertical wall edge
    const minC = c1 < c2 ? c1 : c2;
    if (minC < 0 || minC >= WALL_GRID_SIZE) return true;
    // Vertical wall at (r1, minC) or (r1 - 1, minC) blocks this edge
    if (r1 < WALL_GRID_SIZE && grid.v[r1 * WALL_GRID_SIZE + minC] === 1) return true;
    if (r1 - 1 >= 0 && grid.v[(r1 - 1) * WALL_GRID_SIZE + minC] === 1) return true;
    return false;
  } else {
    // Vertical movement across a horizontal wall edge
    const minR = r1 < r2 ? r1 : r2;
    if (minR < 0 || minR >= WALL_GRID_SIZE) return true;
    // Horizontal wall at (minR, c1) or (minR, c1 - 1) blocks this edge
    if (c1 < WALL_GRID_SIZE && grid.h[minR * WALL_GRID_SIZE + c1] === 1) return true;
    if (c1 - 1 >= 0 && grid.h[minR * WALL_GRID_SIZE + (c1 - 1)] === 1) return true;
    return false;
  }
}

export function isEdgeBlocked(
  walls: ReadonlyArray<Pick<Wall, 'row' | 'col' | 'orientation'>>,
  r1: number,
  c1: number,
  r2: number,
  c2: number,
): boolean {
  if (r1 === r2) {
    const minC = c1 < c2 ? c1 : c2;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (w.orientation === 'V' && w.col === minC && (w.row === r1 || w.row === r1 - 1)) {
        return true;
      }
    }
    return false;
  } else {
    const minR = r1 < r2 ? r1 : r2;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      if (w.orientation === 'H' && w.row === minR && (w.col === c1 || w.col === c1 - 1)) {
        return true;
      }
    }
    return false;
  }
}

export function getLegalMovesFromGrid(
  grid: WallGrid,
  pos: Coord,
  oppPos: Coord,
): Coord[] {
  const moves: Coord[] = [];
  const { row: r, col: c } = pos;

  for (let i = 0; i < 4; i++) {
    const dr = ORTHO_DIRS[i][0];
    const dc = ORTHO_DIRS[i][1];
    const nr = r + dr;
    const nc = c + dc;

    if (!isInsideBoard(nr, nc)) continue;
    if (isEdgeBlockedInGrid(grid, r, c, nr, nc)) continue;

    if (nr === oppPos.row && nc === oppPos.col) {
      // Opponent occupies adjacent square: try straight jump first
      const jr = nr + dr;
      const jc = nc + dc;
      if (isInsideBoard(jr, jc) && !isEdgeBlockedInGrid(grid, nr, nc, jr, jc)) {
        moves.push({ row: jr, col: jc });
      } else {
        // Straight jump blocked by wall or board edge -> allow diagonal side-steps
        const sideDirs =
          dr !== 0
            ? [
                [0, -1],
                [0, 1],
              ]
            : [
                [-1, 0],
                [1, 0],
              ];
        for (let s = 0; s < 2; s++) {
          const sr = nr + sideDirs[s][0];
          const sc = nc + sideDirs[s][1];
          if (
            isInsideBoard(sr, sc) &&
            !(sr === oppPos.row && sc === oppPos.col) &&
            !(sr === pos.row && sc === pos.col) &&
            !isEdgeBlockedInGrid(grid, nr, nc, sr, sc)
          ) {
            moves.push({ row: sr, col: sc });
          }
        }
      }
    } else {
      moves.push({ row: nr, col: nc });
    }
  }

  return moves;
}

export function getLegalMoves(state: GameState, player: Player = state.turn): Coord[] {
  const grid = buildWallGrid(state.walls);
  return getLegalMovesFromGrid(grid, state.positions[player], state.positions[otherPlayer(player)]);
}

export function isValidPawnMove(state: GameState, player: Player, to: Coord): boolean {
  if (state.winner !== null) return false;
  if (!isInsideBoard(to.row, to.col)) return false;
  if (isSameCoord(to, state.positions[otherPlayer(player)])) return false;
  const legal = getLegalMoves(state, player);
  return legal.some((m) => m.row === to.row && m.col === to.col);
}

/**
 * Classifies a pawn move from the player's current square using the single movement engine.
 */
export function classifyPawnMove(
  state: GameState,
  player: Player,
  to: Coord,
): 'step' | 'jump' | 'diagonal' | 'illegal' {
  if (!isValidPawnMove(state, player, to)) return 'illegal';
  const from = state.positions[player];
  const dr = Math.abs(to.row - from.row);
  const dc = Math.abs(to.col - from.col);
  if (dr + dc === 1) return 'step';
  if (dr === 2 || dc === 2) return 'jump';
  if (dr === 1 && dc === 1) return 'diagonal';
  return 'illegal';
}

/**
 * Fast BFS distance from start coordinate to any cell on goalRow.
 * Returns -1 if no path exists.
 */
export function getShortestPathDistanceInGrid(
  grid: WallGrid,
  start: Coord,
  goalRow: number,
): number {
  if (start.row === goalRow) return 0;

  BFS_DIST.fill(-1);
  const startIdx = start.row * BOARD_SIZE + start.col;
  BFS_DIST[startIdx] = 0;
  let head = 0;
  let tail = 0;
  BFS_QUEUE[tail++] = startIdx;

  while (head < tail) {
    const curr = BFS_QUEUE[head++];
    const r = (curr / BOARD_SIZE) | 0;
    const c = curr - r * BOARD_SIZE;
    const nextDist = BFS_DIST[curr] + 1;

    // Up
    if (r > 0 && !isEdgeBlockedInGrid(grid, r, c, r - 1, c)) {
      const nIdx = curr - BOARD_SIZE;
      if (BFS_DIST[nIdx] === -1) {
        if (r - 1 === goalRow) return nextDist;
        BFS_DIST[nIdx] = nextDist;
        BFS_QUEUE[tail++] = nIdx;
      }
    }
    // Down
    if (r < BOARD_SIZE - 1 && !isEdgeBlockedInGrid(grid, r, c, r + 1, c)) {
      const nIdx = curr + BOARD_SIZE;
      if (BFS_DIST[nIdx] === -1) {
        if (r + 1 === goalRow) return nextDist;
        BFS_DIST[nIdx] = nextDist;
        BFS_QUEUE[tail++] = nIdx;
      }
    }
    // Left
    if (c > 0 && !isEdgeBlockedInGrid(grid, r, c, r, c - 1)) {
      const nIdx = curr - 1;
      if (BFS_DIST[nIdx] === -1) {
        BFS_DIST[nIdx] = nextDist;
        BFS_QUEUE[tail++] = nIdx;
      }
    }
    // Right
    if (c < BOARD_SIZE - 1 && !isEdgeBlockedInGrid(grid, r, c, r, c + 1)) {
      const nIdx = curr + 1;
      if (BFS_DIST[nIdx] === -1) {
        BFS_DIST[nIdx] = nextDist;
        BFS_QUEUE[tail++] = nIdx;
      }
    }
  }

  return -1;
}

export function getShortestPathDistance(
  walls: ReadonlyArray<Pick<Wall, 'row' | 'col' | 'orientation'>>,
  start: Coord,
  player: Player,
): number {
  const grid = buildWallGrid(walls);
  return getShortestPathDistanceInGrid(grid, start, GOAL_ROW[player]);
}

/**
 * Full shortest path from start to player's goal row (including start).
 */
export function getShortestPath(
  walls: ReadonlyArray<Pick<Wall, 'row' | 'col' | 'orientation'>>,
  start: Coord,
  player: Player,
): Coord[] {
  const grid = buildWallGrid(walls);
  return getShortestPathInGrid(grid, start, GOAL_ROW[player]);
}

export function getShortestPathInGrid(
  grid: WallGrid,
  start: Coord,
  goalRow: number,
): Coord[] {
  if (start.row === goalRow) return [{ ...start }];

  const parent = new Int16Array(BOARD_SIZE * BOARD_SIZE);
  parent.fill(-1);
  const visited = new Uint8Array(BOARD_SIZE * BOARD_SIZE);

  const startIdx = start.row * BOARD_SIZE + start.col;
  visited[startIdx] = 1;
  let head = 0;
  let tail = 0;
  BFS_QUEUE[tail++] = startIdx;

  // Bias vertical expansion toward goal first for cleaner visual path hints
  const dirs =
    goalRow < start.row
      ? [
          [-1, 0],
          [0, -1],
          [0, 1],
          [1, 0],
        ]
      : [
          [1, 0],
          [0, -1],
          [0, 1],
          [-1, 0],
        ];

  let foundIdx = -1;
  while (head < tail && foundIdx === -1) {
    const curr = BFS_QUEUE[head++];
    const r = (curr / BOARD_SIZE) | 0;
    const c = curr - r * BOARD_SIZE;

    for (let i = 0; i < 4; i++) {
      const nr = r + dirs[i][0];
      const nc = c + dirs[i][1];
      if (!isInsideBoard(nr, nc)) continue;
      if (isEdgeBlockedInGrid(grid, r, c, nr, nc)) continue;
      const nIdx = nr * BOARD_SIZE + nc;
      if (visited[nIdx]) continue;
      visited[nIdx] = 1;
      parent[nIdx] = curr;
      if (nr === goalRow) {
        foundIdx = nIdx;
        break;
      }
      BFS_QUEUE[tail++] = nIdx;
    }
  }

  if (foundIdx === -1) return [];
  const path: Coord[] = [];
  let idx = foundIdx;
  while (idx !== -1) {
    const r = (idx / BOARD_SIZE) | 0;
    const c = idx - r * BOARD_SIZE;
    path.push({ row: r, col: c });
    idx = parent[idx];
  }
  path.reverse();
  return path;
}

export function canPlaceWallGeometry(
  grid: WallGrid,
  row: number,
  col: number,
  orientation: Orientation,
): WallValidationResult {
  if (!isInsideWallGrid(row, col)) {
    return { valid: false, reason: 'out_of_bounds' };
  }
  const idx = row * WALL_GRID_SIZE + col;
  if (grid.h[idx] === 1 || grid.v[idx] === 1) {
    return {
      valid: false,
      reason:
        (orientation === 'H' && grid.h[idx] === 1) || (orientation === 'V' && grid.v[idx] === 1)
          ? 'overlap'
          : 'crossing',
    };
  }
  if (orientation === 'H') {
    if (col > 0 && grid.h[idx - 1] === 1) return { valid: false, reason: 'overlap' };
    if (col < WALL_GRID_SIZE - 1 && grid.h[idx + 1] === 1) {
      return { valid: false, reason: 'overlap' };
    }
  } else {
    if (row > 0 && grid.v[idx - WALL_GRID_SIZE] === 1) return { valid: false, reason: 'overlap' };
    if (row < WALL_GRID_SIZE - 1 && grid.v[idx + WALL_GRID_SIZE] === 1) {
      return { valid: false, reason: 'overlap' };
    }
  }
  return { valid: true };
}

export function validateWallPlacementInGrid(
  grid: WallGrid,
  positions: Record<Player, Coord>,
  row: number,
  col: number,
  orientation: Orientation,
): WallValidationResult {
  const geo = canPlaceWallGeometry(grid, row, col, orientation);
  if (!geo.valid) return geo;

  const idx = row * WALL_GRID_SIZE + col;
  const arr = orientation === 'H' ? grid.h : grid.v;
  arr[idx] = 1;

  const blueDist = getShortestPathDistanceInGrid(grid, positions.blue, GOAL_ROW.blue);
  const redDist = getShortestPathDistanceInGrid(grid, positions.red, GOAL_ROW.red);

  arr[idx] = 0;

  if (blueDist === -1) return { valid: false, reason: 'blocks_blue' };
  if (redDist === -1) return { valid: false, reason: 'blocks_red' };
  return { valid: true };
}

export function validateWallPlacement(
  state: GameState,
  row: number,
  col: number,
  orientation: Orientation,
  player: Player = state.turn,
): WallValidationResult {
  if (state.wallsLeft[player] <= 0) {
    return { valid: false, reason: 'no_walls_left' };
  }
  const grid = buildWallGrid(state.walls);
  return validateWallPlacementInGrid(grid, state.positions, row, col, orientation);
}

export function applyAction(
  state: GameState,
  action: GameAction,
  now: number = Date.now(),
): { nextState: GameState; ok: boolean; reason?: string } {
  if (state.winner !== null) {
    return { nextState: state, ok: false, reason: 'game_over' };
  }

  const player = state.turn;
  const prevPos = { ...state.positions[player] };
  const prevWallsLeft = { ...state.wallsLeft };

  if (action.type === 'move') {
    if (!isValidPawnMove(state, player, action.to)) {
      return { nextState: state, ok: false, reason: 'illegal_move' };
    }
    const newPositions = {
      blue: { ...state.positions.blue },
      red: { ...state.positions.red },
    };
    newPositions[player] = { row: action.to.row, col: action.to.col };
    const won = action.to.row === GOAL_ROW[player];

    return {
      ok: true,
      nextState: {
        ...state,
        positions: newPositions,
        turn: won ? player : otherPlayer(player),
        turnCount: state.turnCount + 1,
        winner: won ? player : null,
        lastAction: { player, action: { type: 'move', to: { ...action.to } } },
        history: [
          ...state.history,
          {
            player,
            action: { type: 'move', to: { ...action.to } },
            prevPos,
            prevWallsLeft,
          },
        ],
        endedAt: won ? now : null,
      },
    };
  } else {
    const { row, col, orientation } = action.wall;
    const validation = validateWallPlacement(state, row, col, orientation, player);
    if (!validation.valid) {
      return { nextState: state, ok: false, reason: validation.reason };
    }
    const newWall: Wall = {
      row,
      col,
      orientation,
      owner: player,
      placedAtTurn: state.turnCount + 1,
    };
    const newWallsLeft = {
      ...state.wallsLeft,
      [player]: state.wallsLeft[player] - 1,
    };
    return {
      ok: true,
      nextState: {
        ...state,
        walls: [...state.walls, newWall],
        wallsLeft: newWallsLeft,
        turn: otherPlayer(player),
        turnCount: state.turnCount + 1,
        lastAction: { player, action: { type: 'wall', wall: { row, col, orientation } } },
        history: [
          ...state.history,
          {
            player,
            action: { type: 'wall', wall: { row, col, orientation } },
            prevPos,
            prevWallsLeft,
          },
        ],
      },
    };
  }
}

export function undoLastTurn(state: GameState, steps: number = 1): GameState {
  let current = state;
  for (let i = 0; i < steps; i++) {
    if (current.history.length === 0) break;
    const last = current.history[current.history.length - 1];
    const remainingHistory = current.history.slice(0, -1);
    const positions = {
      blue: { ...current.positions.blue },
      red: { ...current.positions.red },
    };
    let walls = current.walls;
    if (last.action.type === 'move') {
      positions[last.player] = { ...last.prevPos };
    } else {
      walls = walls.slice(0, -1);
    }
    const prevLast =
      remainingHistory.length > 0
        ? {
            player: remainingHistory[remainingHistory.length - 1].player,
            action: remainingHistory[remainingHistory.length - 1].action,
          }
        : null;

    current = {
      ...current,
      positions,
      walls,
      wallsLeft: { ...last.prevWallsLeft },
      turn: last.player,
      turnCount: Math.max(0, current.turnCount - 1),
      winner: null,
      lastAction: prevLast,
      history: remainingHistory,
      endedAt: null,
    };
  }
  return current;
}

export function wallValidationMessage(reason?: WallValidationResult['reason']): string {
  switch (reason) {
    case 'no_walls_left':
      return 'No walls remaining.';
    case 'overlap':
      return 'A wall already occupies this slot.';
    case 'crossing':
      return 'Walls cannot cross each other.';
    case 'blocks_blue':
      return 'Cannot block Blue’s last path to the goal.';
    case 'blocks_red':
      return 'Cannot block Red’s last path to the goal.';
    case 'out_of_bounds':
      return 'Wall must be placed inside the board.';
    default:
      return 'Invalid wall position.';
  }
}

export function isActionLegal(state: GameState, action: GameAction, player: Player = state.turn): boolean {
  if (state.winner !== null) return false;
  if (action.type === 'move') {
    return isValidPawnMove(state, player, action.to);
  }
  return validateWallPlacement(state, action.wall.row, action.wall.col, action.wall.orientation, player).valid;
}
