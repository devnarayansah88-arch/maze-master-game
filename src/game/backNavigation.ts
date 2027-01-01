import type { Screen } from './types';

export interface BackNavigationInput {
  screen: Screen;
  returnScreen: Screen;
  hasLegalModalOpen?: boolean;
  hasConfirmationDialogOpen?: boolean;
}

export type BackNavigationAction =
  | { type: 'close_legal_modal' }
  | { type: 'dismiss_confirmation' }
  | { type: 'navigate'; target: Screen }
  | { type: 'resume_game' }
  | { type: 'pause_game' }
  | { type: 'exit_replay'; target: Screen }
  | { type: 'exit_app' };

function safeOverlayReturnTarget(screen: Screen, returnScreen: Screen): Screen {
  if (returnScreen === screen || returnScreen === 'replaying') {
    return 'menu';
  }
  return returnScreen;
}

/**
 * Pure priority resolver for Android hardware Back Button and gesture navigation.
 *
 * Priority order:
 * 1. Close open Legal document modal (Privacy Policy / Terms of Service).
 * 2. Dismiss any open confirmation dialog without confirming destructive actions.
 * 3. Return from dismissible overlays (Settings, How To Play, Profile, Daily Challenges,
 *    Replays, Tournament Setup/Result, Mode Select, AI Difficulty, Winner, Pause).
 * 4. Pause active gameplay and show the existing Pause Menu (never discards match state).
 * 5. Exit active replay back to the previous screen (Replays or Winner).
 * 6. On Main Menu with no open overlay/dialog, allow normal Android app exit.
 */
export function resolveBackNavigation(input: BackNavigationInput): BackNavigationAction {
  const {
    screen,
    returnScreen,
    hasLegalModalOpen = false,
    hasConfirmationDialogOpen = false,
  } = input;

  if (hasLegalModalOpen) {
    return { type: 'close_legal_modal' };
  }

  if (hasConfirmationDialogOpen) {
    return { type: 'dismiss_confirmation' };
  }

  switch (screen) {
    case 'settings':
    case 'how_to_play':
      return {
        type: 'navigate',
        target: safeOverlayReturnTarget(screen, returnScreen),
      };

    case 'mode_select':
    case 'ai_difficulty':
    case 'profile':
    case 'daily_challenges':
    case 'tournament_setup':
    case 'replays':
    case 'winner':
    case 'tournament_result':
      return { type: 'navigate', target: 'menu' };

    case 'paused':
      return { type: 'resume_game' };

    case 'playing':
      return { type: 'pause_game' };

    case 'replaying':
      return {
        type: 'exit_replay',
        target: returnScreen === 'replaying' ? 'menu' : returnScreen,
      };

    case 'menu':
      return { type: 'exit_app' };
  }
}
