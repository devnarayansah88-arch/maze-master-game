import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveBackNavigation } from './backNavigation';

test('Priority 1: closes legal document modal before dismissing parent Settings or overlay', () => {
  assert.deepEqual(
    resolveBackNavigation({
      screen: 'settings',
      returnScreen: 'paused',
      hasLegalModalOpen: true,
    }),
    { type: 'close_legal_modal' },
  );

  // Even if both legal modal and confirmation dialog flags are true, legal modal closes first
  assert.deepEqual(
    resolveBackNavigation({
      screen: 'settings',
      returnScreen: 'menu',
      hasLegalModalOpen: true,
      hasConfirmationDialogOpen: true,
    }),
    { type: 'close_legal_modal' },
  );
});

test('Priority 2: dismisses open confirmation dialog safely without navigating away or exiting', () => {
  assert.deepEqual(
    resolveBackNavigation({
      screen: 'tournament_setup',
      returnScreen: 'menu',
      hasConfirmationDialogOpen: true,
    }),
    { type: 'dismiss_confirmation' },
  );

  assert.deepEqual(
    resolveBackNavigation({
      screen: 'menu',
      returnScreen: 'menu',
      hasConfirmationDialogOpen: true,
    }),
    { type: 'dismiss_confirmation' },
  );
});

test('Priority 3: Settings and How To Play return to exact previous screen (menu or paused) and avoid loops', () => {
  assert.deepEqual(
    resolveBackNavigation({ screen: 'settings', returnScreen: 'menu' }),
    { type: 'navigate', target: 'menu' },
  );
  assert.deepEqual(
    resolveBackNavigation({ screen: 'settings', returnScreen: 'paused' }),
    { type: 'navigate', target: 'paused' },
  );
  assert.deepEqual(
    resolveBackNavigation({ screen: 'how_to_play', returnScreen: 'paused' }),
    { type: 'navigate', target: 'paused' },
  );
  assert.deepEqual(
    resolveBackNavigation({ screen: 'settings', returnScreen: 'settings' }),
    { type: 'navigate', target: 'menu' },
  );
  assert.deepEqual(
    resolveBackNavigation({ screen: 'how_to_play', returnScreen: 'replaying' }),
    { type: 'navigate', target: 'menu' },
  );
});

test('Priority 3: dismissible overlays return to Main Menu', () => {
  for (const screen of [
    'mode_select',
    'ai_difficulty',
    'profile',
    'daily_challenges',
    'tournament_setup',
    'replays',
    'winner',
    'tournament_result',
  ] as const) {
    assert.deepEqual(
      resolveBackNavigation({ screen, returnScreen: 'menu' }),
      { type: 'navigate', target: 'menu' },
      `Expected ${screen} to navigate back to menu`,
    );
  }
});

test('Priority 3/4: active gameplay pauses into Pause Menu; Pause Menu resumes cleanly without stacking', () => {
  assert.deepEqual(
    resolveBackNavigation({ screen: 'playing', returnScreen: 'menu' }),
    { type: 'pause_game' },
  );

  assert.deepEqual(
    resolveBackNavigation({ screen: 'paused', returnScreen: 'menu' }),
    { type: 'resume_game' },
  );
});

test('Priority 5: active Replay exits back to its previous screen (replays or winner)', () => {
  assert.deepEqual(
    resolveBackNavigation({ screen: 'replaying', returnScreen: 'replays' }),
    { type: 'exit_replay', target: 'replays' },
  );
  assert.deepEqual(
    resolveBackNavigation({ screen: 'replaying', returnScreen: 'winner' }),
    { type: 'exit_replay', target: 'winner' },
  );
  assert.deepEqual(
    resolveBackNavigation({ screen: 'replaying', returnScreen: 'replaying' }),
    { type: 'exit_replay', target: 'menu' },
  );
});

test('Priority 6: Main Menu with no open overlay/modal allows normal app exit', () => {
  assert.deepEqual(
    resolveBackNavigation({ screen: 'menu', returnScreen: 'menu' }),
    { type: 'exit_app' },
  );
});
