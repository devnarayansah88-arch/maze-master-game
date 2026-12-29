import { BOARD_SIZE, type Orientation, type Player } from '../game/types';

export const CELL_SIZE = 1.0;
export const GROOVE_WIDTH = 0.16;
export const CELL_PITCH = CELL_SIZE + GROOVE_WIDTH; // 1.16
export const GRID_SPAN = BOARD_SIZE * CELL_SIZE + (BOARD_SIZE - 1) * GROOVE_WIDTH; // 10.28
export const HALF_GRID = GRID_SPAN / 2;

export const BOARD_TOP_Y = 0;
export const GROOVE_FLOOR_Y = -0.075;
export const FRAME_MARGIN = 0.88;
export const FRAME_OUTER_SPAN = GRID_SPAN + FRAME_MARGIN * 2;
export const RACK_EXTENSION_Z = 0.92; // Extra tray length on Blue (+Z) and Red (-Z) sides for spare walls

export const WALL_LENGTH = CELL_SIZE * 2 + GROOVE_WIDTH; // 2.16
export const WALL_THICKNESS = 0.125;
export const WALL_HEIGHT = 0.56;

/**
 * Converts a board cell (row 0..8, col 0..8) to world XZ center.
 * Row 0 (Red start / Blue goal) is at -Z (far side).
 * Row 8 (Blue start / Red goal) is at +Z (near side).
 */
export function cellToWorld(row: number, col: number): [number, number] {
  const offset = (BOARD_SIZE - 1) / 2; // 4
  return [(col - offset) * CELL_PITCH, (row - offset) * CELL_PITCH];
}

/**
 * Converts a wall anchor (row 0..7, col 0..7) to the world XZ intersection center.
 */
export function wallAnchorToWorld(row: number, col: number): [number, number] {
  const offset = (BOARD_SIZE - 1) / 2; // 4
  return [(col - offset + 0.5) * CELL_PITCH, (row - offset + 0.5) * CELL_PITCH];
}

/**
 * Finds the nearest valid wall anchor (0..7, 0..7) from a world XZ hit point on the board.
 */
export function worldToWallAnchor(x: number, z: number): { row: number; col: number } {
  const offset = (BOARD_SIZE - 1) / 2;
  const col = Math.round(x / CELL_PITCH + offset - 0.5);
  const row = Math.round(z / CELL_PITCH + offset - 0.5);
  return {
    row: Math.max(0, Math.min(7, row)),
    col: Math.max(0, Math.min(7, col)),
  };
}

export function wallRotationY(orientation: Orientation): number {
  return orientation === 'H' ? 0 : Math.PI / 2;
}

/**
 * World position of spare wall slot in the recessed tray along the player's home edge.
 */
export function reserveWallSlotPosition(player: Player, index: number): [number, number, number] {
  const spacing = 0.92;
  const x = (index - 4.5) * spacing;
  const z =
    player === 'blue'
      ? HALF_GRID + FRAME_MARGIN + RACK_EXTENSION_Z * 0.42
      : -(HALF_GRID + FRAME_MARGIN + RACK_EXTENSION_Z * 0.42);
  return [x, 0.24, z];
}
