/**
 * AdMob configuration for MAZE MASTER (Android).
 *
 * Production Ad Unit IDs are kept separate from Google's official test Ad Unit IDs.
 * Test ad units are ALWAYS used by default. Live production requests require BOTH:
 *   1. VITE_ADMOB_USE_PROD_ADS === 'true'
 *   2. VITE_ADMOB_APP_APPROVED === 'true' (set only after AdMob App Readiness is "Ready")
 *
 * While AdMob App Readiness is "Requires Review", keep both flags "false".
 */

export const ADMOB_APP_ID = 'ca-app-pub-5664833590189065~1961000530';
export const GOOGLE_TEST_PUBLISHER_ID = '3940256099942544';

export const PRODUCTION_AD_UNITS = {
  rewarded: 'ca-app-pub-5664833590189065/3399727795',
  interstitial: 'ca-app-pub-5664833590189065/7426602716',
} as const;

export const TEST_AD_UNITS = {
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
} as const;

export type AdMobMode = 'test' | 'production';
export type AdMobAppReadiness = 'requires_review' | 'approved';

export interface ResolvedAdMobConfig {
  appId: string;
  mode: AdMobMode;
  appReadiness: AdMobAppReadiness;
  useProdFlagRequested: boolean;
  appApproved: boolean;
  useProductionAds: boolean;
  isTesting: boolean;
  rewardedAdId: string;
  interstitialAdId: string;
}

export interface AdMobConfigValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

const ADMOB_APP_ID_REGEX = /^ca-app-pub-(\d{16})~(\d{10})$/;
const ADMOB_AD_UNIT_ID_REGEX = /^ca-app-pub-(\d{16})\/(\d{10})$/;

export function resolveAdMobConfig(
  useProdFlag?: string,
  appApprovedFlag?: string,
): ResolvedAdMobConfig {
  const useProdFlagRequested = useProdFlag === 'true';
  const appApproved = appApprovedFlag === 'true';
  const useProductionAds = useProdFlagRequested && appApproved;
  const units = useProductionAds ? PRODUCTION_AD_UNITS : TEST_AD_UNITS;
  return {
    appId: ADMOB_APP_ID,
    mode: useProductionAds ? 'production' : 'test',
    appReadiness: appApproved ? 'approved' : 'requires_review',
    useProdFlagRequested,
    appApproved,
    useProductionAds,
    isTesting: !useProductionAds,
    rewardedAdId: units.rewarded,
    interstitialAdId: units.interstitial,
  };
}

/**
 * Validates AdMob App ID and Ad Unit ID formats, publisher prefix consistency,
 * and test-vs-production mode isolation.
 */
export function validateAdMobConfig(
  config: ResolvedAdMobConfig,
): AdMobConfigValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const appMatch = ADMOB_APP_ID_REGEX.exec(config.appId);
  if (!appMatch) {
    errors.push(`Invalid AdMob App ID format: "${config.appId}"`);
  }

  const rewardedMatch = ADMOB_AD_UNIT_ID_REGEX.exec(config.rewardedAdId);
  if (!rewardedMatch) {
    errors.push(`Invalid Rewarded Ad Unit ID format: "${config.rewardedAdId}"`);
  }

  const interstitialMatch = ADMOB_AD_UNIT_ID_REGEX.exec(config.interstitialAdId);
  if (!interstitialMatch) {
    errors.push(`Invalid Interstitial Ad Unit ID format: "${config.interstitialAdId}"`);
  }

  const appPub = appMatch?.[1];
  const rewardedPub = rewardedMatch?.[1];
  const interstitialPub = interstitialMatch?.[1];

  if (config.mode === 'production') {
    if (!config.useProdFlagRequested || !config.appApproved || !config.useProductionAds || config.isTesting) {
      errors.push('Production mode requires both VITE_ADMOB_USE_PROD_ADS="true" and VITE_ADMOB_APP_APPROVED="true"');
    }
    if (appPub === GOOGLE_TEST_PUBLISHER_ID) {
      errors.push('Production mode cannot use Google test publisher ID as App ID');
    }
    if (rewardedPub === GOOGLE_TEST_PUBLISHER_ID) {
      errors.push('Production mode cannot use Google test Rewarded Ad Unit ID');
    }
    if (interstitialPub === GOOGLE_TEST_PUBLISHER_ID) {
      errors.push('Production mode cannot use Google test Interstitial Ad Unit ID');
    }
    if (appPub && rewardedPub && rewardedPub !== appPub) {
      errors.push(`Rewarded Ad Unit publisher (${rewardedPub}) does not match App ID publisher (${appPub})`);
    }
    if (appPub && interstitialPub && interstitialPub !== appPub) {
      errors.push(`Interstitial Ad Unit publisher (${interstitialPub}) does not match App ID publisher (${appPub})`);
    }
  } else {
    if (config.useProductionAds || !config.isTesting) {
      errors.push('Test mode must have useProductionAds=false and isTesting=true');
    }
    if (rewardedPub && rewardedPub !== GOOGLE_TEST_PUBLISHER_ID) {
      errors.push('Test mode must use Google official test Rewarded Ad Unit ID');
    }
    if (interstitialPub && interstitialPub !== GOOGLE_TEST_PUBLISHER_ID) {
      errors.push('Test mode must use Google official test Interstitial Ad Unit ID');
    }
    if (config.useProdFlagRequested && !config.appApproved) {
      warnings.push(
        'VITE_ADMOB_USE_PROD_ADS="true" ignored because VITE_ADMOB_APP_APPROVED is not "true" (App Readiness: Requires Review). Falling back to Google Test Ads.',
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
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
  npa: boolean | undefined;
  reason:
    | 'consent_granted'
    | 'test_fallback_ump_error'
    | 'test_fallback_no_form'
    | 'blocked_by_consent';
}

/**
 * Decides whether ad requests may proceed after UMP consent evaluation.
 * - Production builds ALWAYS require UMP canRequestAds === true and never force npa.
 * - When consent is granted, npa is left undefined so Google Mobile Ads follows
 *   the player's stored UMP/TCF consent signals directly.
 * - Test/development builds (isTesting === true, using Google's official
 *   test ad unit IDs) fall back to non-personalized test ads (npa: true)
 *   only when UMP errored or no consent form is configured/available yet.
 */
export function evaluateAdRequestPermission(input: ConsentGateInput): ConsentGateDecision {
  if (input.canRequestAds) {
    return { allowAdRequests: true, npa: undefined, reason: 'consent_granted' };
  }
  if (input.isTesting && input.consentError) {
    return { allowAdRequests: true, npa: true, reason: 'test_fallback_ump_error' };
  }
  if (input.isTesting && !input.isConsentFormAvailable) {
    return { allowAdRequests: true, npa: true, reason: 'test_fallback_no_form' };
  }
  return { allowAdRequests: false, npa: undefined, reason: 'blocked_by_consent' };
}
