/**
 * AdMob configuration for MAZE MASTER (Android).
 *
 * Production Ad Unit IDs are kept separate from Google's official test Ad Unit IDs.
 * Test ad units are ALWAYS used by default unless VITE_ADMOB_USE_PROD_ADS === 'true'
 * is explicitly set at build time, preventing accidental production ad requests
 * during development or testing.
 */

export const ADMOB_APP_ID = 'ca-app-pub-5664833590189065~1961000530';

export const PRODUCTION_AD_UNITS = {
  rewarded: 'ca-app-pub-5664833590189065/3399727795',
  interstitial: 'ca-app-pub-5664833590189065/7426602716',
} as const;

export const TEST_AD_UNITS = {
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
} as const;

export interface ResolvedAdMobConfig {
  appId: string;
  useProductionAds: boolean;
  isTesting: boolean;
  rewardedAdId: string;
  interstitialAdId: string;
}

export function resolveAdMobConfig(useProdFlag?: string): ResolvedAdMobConfig {
  const useProductionAds = useProdFlag === 'true';
  const units = useProductionAds ? PRODUCTION_AD_UNITS : TEST_AD_UNITS;
  return {
    appId: ADMOB_APP_ID,
    useProductionAds,
    isTesting: !useProductionAds,
    rewardedAdId: units.rewarded,
    interstitialAdId: units.interstitial,
  };
}

/**
 * Reasonable frequency limits for natural-break interstitial ads:
 * - Never show on the player's very first completed match (shows starting match 2).
 * - Show at most once every 2 completed matches thereafter.
 * - Enforce at least a 90-second cooldown between interstitial displays.
 */
export const INTERSTITIAL_POLICY = {
  minMatchesBetweenAds: 2,
  minCooldownMs: 90_000,
} as const;

export interface InterstitialFrequencyState {
  completedMatchesSinceLastAd: number;
  lastInterstitialShownAtMs: number | null;
}

export function createInitialInterstitialState(): InterstitialFrequencyState {
  return {
    completedMatchesSinceLastAd: 0,
    lastInterstitialShownAtMs: null,
  };
}

export function evaluateInterstitialEligibility(
  state: InterstitialFrequencyState,
  nowMs: number,
  policy = INTERSTITIAL_POLICY,
): {
  eligible: boolean;
  nextStateOnSkip: InterstitialFrequencyState;
} {
  const nextMatches = state.completedMatchesSinceLastAd + 1;
  const enoughMatches = nextMatches >= policy.minMatchesBetweenAds;
  const cooldownElapsed =
    state.lastInterstitialShownAtMs === null ||
    nowMs - state.lastInterstitialShownAtMs >= policy.minCooldownMs;

  return {
    eligible: enoughMatches && cooldownElapsed,
    nextStateOnSkip: {
      completedMatchesSinceLastAd: nextMatches,
      lastInterstitialShownAtMs: state.lastInterstitialShownAtMs,
    },
  };
}

export function recordInterstitialShown(nowMs: number): InterstitialFrequencyState {
  return {
    completedMatchesSinceLastAd: 0,
    lastInterstitialShownAtMs: nowMs,
  };
}

export interface ConsentGateInput {
  isTesting: boolean;
  canRequestAds: boolean;
  isConsentFormAvailable?: boolean;
  consentError?: boolean;
}

export interface ConsentGateDecision {
  allowAdRequests: boolean;
  npa: boolean;
  reason:
    | 'consent_granted'
    | 'test_fallback_ump_error'
    | 'test_fallback_no_form'
    | 'blocked_by_consent';
}

/**
 * Decides whether ad requests may proceed after UMP consent evaluation.
 * - Production builds ALWAYS require UMP canRequestAds === true.
 * - Test/development builds (isTesting === true, using Google's official
 *   test ad unit IDs) fall back to non-personalized test ads (npa: true)
 *   only when UMP errored or no consent form is configured/available yet.
 */
export function evaluateAdRequestPermission(input: ConsentGateInput): ConsentGateDecision {
  if (input.canRequestAds) {
    return { allowAdRequests: true, npa: false, reason: 'consent_granted' };
  }
  if (input.isTesting && input.consentError) {
    return { allowAdRequests: true, npa: true, reason: 'test_fallback_ump_error' };
  }
  if (input.isTesting && !input.isConsentFormAvailable) {
    return { allowAdRequests: true, npa: true, reason: 'test_fallback_no_form' };
  }
  return { allowAdRequests: false, npa: true, reason: 'blocked_by_consent' };
}

