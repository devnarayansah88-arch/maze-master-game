import { chooseSafeAIMove } from './ai';
import {
  applyAction,
  getShortestPath,
  getShortestPathDistance,
  otherPlayer,
} from './rules';
import type { GameState, SmartHint } from './types';

/**
 * Computes a legal strategic suggestion and resulting shortest route for the active player.
 * Pure & read-only: NEVER mutates gameState or executes a move automatically.
 */
export function computeSmartHint(state: GameState): SmartHint | null {
  if (!state || typeof state !== 'object') return null;
  if (state.winner !== null) return null;
  if (state.turn !== 'blue' && state.turn !== 'red') return null;
  if (!state.positions || !state.positions.blue || !state.positions.red) return null;
  if (!Array.isArray(state.walls) || !state.wallsLeft) return null;

  const active = state.turn;
  const opp = otherPlayer(active);

  // Use the safe Hard-tier strategic engine so malformed/no-move states never throw
  let suggested = null;
  try {
    suggested = chooseSafeAIMove(state, 'hard');
  } catch {
    return null;
  }
  if (!suggested) return null;

  const res = applyAction(state, suggested);
  if (!res.ok) return null;

  const nextState = res.nextState;
  const myBefore = getShortestPathDistance(state.walls, state.positions[active], active);
  const oppBefore = getShortestPathDistance(state.walls, state.positions[opp], opp);
  const myAfter = getShortestPathDistance(nextState.walls, nextState.positions[active], active);
  const oppAfter = getShortestPathDistance(nextState.walls, nextState.positions[opp], opp);

  const route = getShortestPath(nextState.walls, nextState.positions[active], active);

  let reason: string;
  if (suggested.type === 'move') {
    const r = suggested.to.row + 1;
    const c = suggested.to.col + 1;
    const dist = Math.abs(suggested.to.row - state.positions[active].row) +
      Math.abs(suggested.to.col - state.positions[active].col);
    if (nextState.winner === active) {
      reason = `Move to (${r}, ${c}) to win immediately!`;
    } else if (dist === 2) {
      reason = `Jump to (${r}, ${c}) — leaps ahead to ${myAfter} steps from goal.`;
    } else if (myAfter < myBefore) {
      reason = `Move to (${r}, ${c}) — shortens your route to ${myAfter} steps.`;
    } else {
      reason = `Move to (${r}, ${c}) for a safer flanking line (${myAfter} steps).`;
    }
  } else {
    const dir = suggested.wall.orientation === 'H' ? 'horizontal' : 'vertical';
    const r = suggested.wall.row + 1;
    const c = suggested.wall.col + 1;
    const delay = oppAfter - oppBefore;
    if (delay > 0) {
      reason = `Place a ${dir} wall at slot (${r}, ${c}) — adds +${delay} ${delay === 1 ? 'step' : 'steps'} to opponent’s path.`;
    } else {
      reason = `Place a ${dir} wall at slot (${r}, ${c}) to defend your route.`;
    }
  }

  return {
    action: suggested,
    path: route,
    reason,
  };
}
