import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultProfile,
  getLevelInfo,
  getWinPercentage,
  recordMatchOutcome,
} from './progression';
import {
  createGameStateFromSetup,
  getDailyChallenges,
  getTodayDateKey,
} from './challenges';
import {
  createAITournament,
  createLocalTournament,
  getTournamentRoundDifficulty,
  recordTournamentRound,
} from './tournament';
import {
  buildReplayFromGameState,
  createDefaultInitialSetup,
  getReplayStateAtStep,
  prependReplay,
} from './replay';
import { computeSmartHint } from './hint';
import {
  applyAction,
  createInitialGameState,
  getShortestPathDistance,
  isActionLegal,
} from './rules';

test('profile XP, coins, win percentage, streaks, and duplicate-reward prevention', () => {
  let profile = createDefaultProfile();
  assert.equal(getWinPercentage(profile), 0);

  // Win 1 against Expert AI with 6 walls -> unlocks First Victory, Wall Strategist, AI Challenger, Expert Champion
  const r1 = recordMatchOutcome(profile, {
    matchId: 'match-1',
    mode: 'ai',
    winner: 'blue',
    wallsPlacedByBlue: 6,
    aiDifficulty: 'expert',
  });
  profile = r1.profile;
  assert.equal(r1.reward.duplicatePrevented, false);
  assert.equal(profile.wins, 1);
  assert.equal(profile.losses, 0);
  assert.equal(profile.currentStreak, 1);
  assert.equal(profile.bestStreak, 1);
  assert.ok(r1.reward.xpEarned > 0);
  assert.ok(r1.reward.coinsEarned > 0);
  assert.ok(profile.unlockedAchievements.includes('first_victory'));
  assert.ok(profile.unlockedAchievements.includes('wall_strategist'));
  assert.ok(profile.unlockedAchievements.includes('ai_challenger'));
  assert.ok(profile.unlockedAchievements.includes('expert_champion'));

  // Re-submitting exact same matchId MUST be ignored (no duplicate XP/coins/stats!)
  const xpBeforeDup = profile.xp;
  const coinsBeforeDup = profile.coins;
  const rDup = recordMatchOutcome(profile, {
    matchId: 'match-1',
    mode: 'ai',
    winner: 'blue',
    wallsPlacedByBlue: 6,
    aiDifficulty: 'expert',
  });
  assert.equal(rDup.reward.duplicatePrevented, true);
  assert.equal(rDup.reward.xpEarned, 0);
  assert.equal(rDup.reward.coinsEarned, 0);
  assert.equal(rDup.profile.xp, xpBeforeDup);
  assert.equal(rDup.profile.coins, coinsBeforeDup);
  assert.equal(rDup.profile.totalMatches, 1);

  // Win 2 & 3 -> Winning Streak achievement; Win 4 & 5 -> Maze Master
  for (let i = 2; i <= 5; i++) {
    const res = recordMatchOutcome(profile, {
      matchId: `match-${i}`,
      mode: 'local',
      winner: 'blue',
      wallsPlacedByBlue: 2,
    });
    profile = res.profile;
  }
  assert.ok(profile.unlockedAchievements.includes('winning_streak'));
  assert.ok(profile.unlockedAchievements.includes('maze_master'));
  assert.equal(profile.bestStreak, 5);
  assert.equal(getWinPercentage(profile), 100);

  // Loss resets current streak but keeps bestStreak
  const loss = recordMatchOutcome(profile, {
    matchId: 'match-6',
    mode: 'ai',
    winner: 'red',
    wallsPlacedByBlue: 1,
    aiDifficulty: 'hard',
  });
  profile = loss.profile;
  assert.equal(profile.currentStreak, 0);
  assert.equal(profile.bestStreak, 5);
  assert.equal(profile.losses, 1);
  assert.equal(getLevelInfo(profile.xp).level >= 2, true);
});

test('daily challenges are deterministic by date and have guaranteed open paths', () => {
  const key = '2026-12-28';
  const a = getDailyChallenges(key);
  const b = getDailyChallenges(key);
  assert.equal(a.length, 3);
  assert.deepEqual(a, b);
  assert.ok(getTodayDateKey().match(/^\d{4}-\d{2}-\d{2}$/));

  for (const ch of a) {
    const state = createGameStateFromSetup(ch.setup, 0);
    const blueDist = getShortestPathDistance(state.walls, state.positions.blue, 'blue');
    const redDist = getShortestPathDistance(state.walls, state.positions.red, 'red');
    assert.ok(blueDist > 0, `Blue path open for ${ch.title}`);
    assert.ok(redDist > 0, `Red path open for ${ch.title}`);
  }
});

test('local best-of-3 and AI 4-round tournaments track scores and crown champion', () => {
  let local = createLocalTournament(3, 100);
  local = recordTournamentRound(local, 'blue', 16);
  assert.equal(local.champion, null);
  assert.equal(local.currentRound, 2);
  local = recordTournamentRound(local, 'blue', 14);
  assert.equal(local.champion, 'blue');
  assert.deepEqual(local.scores, { blue: 2, red: 0 });

  let ai = createAITournament(4, 200);
  assert.equal(getTournamentRoundDifficulty(ai), 'easy');
  ai = recordTournamentRound(ai, 'blue', 12);
  assert.equal(getTournamentRoundDifficulty(ai), 'medium');
  ai = recordTournamentRound(ai, 'red', 18);
  assert.equal(getTournamentRoundDifficulty(ai), 'hard');
  ai = recordTournamentRound(ai, 'blue', 20);
  assert.equal(getTournamentRoundDifficulty(ai), 'expert');
  ai = recordTournamentRound(ai, 'blue', 22);
  assert.equal(ai.champion, 'blue');
  assert.deepEqual(ai.scores, { blue: 3, red: 1 });
});

test('replay faithfully reconstructs every board step and caps saved list', () => {
  let s = createInitialGameState(0);
  const setup = createDefaultInitialSetup();
  const actions = [
    { type: 'move' as const, to: { row: 7, col: 4 } },
    { type: 'wall' as const, wall: { row: 6, col: 4, orientation: 'H' as const } },
    { type: 'move' as const, to: { row: 7, col: 3 } },
  ];
  for (const act of actions) {
    const res = applyAction(s, act);
    assert.equal(res.ok, true);
    s = res.nextState;
  }

  const replay = buildReplayFromGameState('rep-1', s, 'local', setup, undefined, undefined, 500);
  assert.equal(replay.moves.length, 3);

  const step0 = getReplayStateAtStep(replay, 0);
  assert.deepEqual(step0.positions.blue, { row: 8, col: 4 });
  assert.equal(step0.walls.length, 0);

  const step2 = getReplayStateAtStep(replay, 2);
  assert.deepEqual(step2.positions.blue, { row: 7, col: 4 });
  assert.equal(step2.walls.length, 1);

  const step3 = getReplayStateAtStep(replay, 3);
  assert.deepEqual(step3.positions.blue, { row: 7, col: 3 });

  const list = prependReplay([replay], replay);
  assert.equal(list.length, 1);
});

test('smart hint returns legal move and route without mutating game state', () => {
  const s = createInitialGameState(0);
  const snapshotBefore = JSON.stringify(s);
  const hint = computeSmartHint(s);
  assert.ok(hint !== null);
  assert.equal(isActionLegal(s, hint!.action, s.turn), true);
  assert.ok(hint!.path.length > 0);
  assert.ok(hint!.reason.length > 0);
  // Strictly read-only: never mutates state!
  assert.equal(JSON.stringify(s), snapshotBefore);
});
