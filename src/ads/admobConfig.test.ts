import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMOB_APP_ID,
  INTERSTITIAL_POLICY,
  PRODUCTION_AD_UNITS,
  TEST_AD_UNITS,
  createInitialInterstitialState,
  evaluateAdRequestPermission,
  evaluateInterstitialEligibility,
  recordInterstitialShown,
  resolveAdMobConfig,
} from './admobConfig';

test('AdMob IDs match configured App ID, production units, and official Google test units', () => {
  assert.equal(ADMOB_APP_ID, 'ca-app-pub-5664833590189065~1961000530');
  assert.equal(PRODUCTION_AD_UNITS.rewarded, 'ca-app-pub-5664833590189065/3399727795');
  assert.equal(PRODUCTION_AD_UNITS.interstitial, 'ca-app-pub-5664833590189065/7426602716');
  assert.equal(TEST_AD_UNITS.rewarded, 'ca-app-pub-3940256099942544/5224354917');
  assert.equal(TEST_AD_UNITS.interstitial, 'ca-app-pub-3940256099942544/1033173712');
});

test('resolveAdMobConfig strictly defaults to official Google test ad units', () => {
  for (const val of [undefined, '', 'false', '0', 'TRUE', 'prod']) {
    const cfg = resolveAdMobConfig(val);
    assert.equal(cfg.useProductionAds, false);
    assert.equal(cfg.isTesting, true);
    assert.equal(cfg.rewardedAdId, TEST_AD_UNITS.rewarded);
    assert.equal(cfg.interstitialAdId, TEST_AD_UNITS.interstitial);
  }
});

test('resolveAdMobConfig enables production ad units only when explicitly requested', () => {
  const cfg = resolveAdMobConfig('true');
  assert.equal(cfg.useProductionAds, true);
  assert.equal(cfg.isTesting, false);
  assert.equal(cfg.rewardedAdId, PRODUCTION_AD_UNITS.rewarded);
  assert.equal(cfg.interstitialAdId, PRODUCTION_AD_UNITS.interstitial);
});

test('interstitial frequency policy enforces match interval and cooldown window', () => {
  let state = createInitialInterstitialState();
  const t0 = 1_000_000;

  // Match 1: not yet eligible (grace period)
  const m1 = evaluateInterstitialEligibility(state, t0);
  assert.equal(m1.eligible, false);
  state = m1.nextStateOnSkip;

  // Match 2: eligible (no previous ad shown)
  const m2 = evaluateInterstitialEligibility(state, t0 + 10_000);
  assert.equal(m2.eligible, true);
  state = recordInterstitialShown(t0 + 10_000);
  assert.equal(state.completedMatchesSinceLastAd, 0);

  // Match 3: skipped (only 1 match since last ad)
  const m3 = evaluateInterstitialEligibility(state, t0 + 20_000);
  assert.equal(m3.eligible, false);
  state = m3.nextStateOnSkip;

  // Match 4 too soon (cooldown not elapsed)
  const m4TooSoon = evaluateInterstitialEligibility(
    state,
    t0 + 10_000 + INTERSTITIAL_POLICY.minCooldownMs - 1,
  );
  assert.equal(m4TooSoon.eligible, false);
  state = m4TooSoon.nextStateOnSkip;

  // Match 5 after cooldown elapsed: eligible again
  const m5 = evaluateInterstitialEligibility(
    state,
    t0 + 10_000 + INTERSTITIAL_POLICY.minCooldownMs,
  );
  assert.equal(m5.eligible, true);
});

test('evaluateAdRequestPermission gates production strictly and allows test-mode fallback when UMP form is absent or errors', () => {
  // Production: strictly blocked unless canRequestAds === true
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: false, canRequestAds: true }),
    { allowAdRequests: true, npa: false, reason: 'consent_granted' },
  );
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: false, canRequestAds: false, consentError: true }),
    { allowAdRequests: false, npa: true, reason: 'blocked_by_consent' },
  );
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: false, canRequestAds: false, isConsentFormAvailable: false }),
    { allowAdRequests: false, npa: true, reason: 'blocked_by_consent' },
  );

  // Test mode: allows Google test ads with npa=true when UMP errors or no GDPR form exists
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: true, canRequestAds: true }),
    { allowAdRequests: true, npa: false, reason: 'consent_granted' },
  );
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: true, canRequestAds: false, consentError: true }),
    { allowAdRequests: true, npa: true, reason: 'test_fallback_ump_error' },
  );
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: true, canRequestAds: false, isConsentFormAvailable: false }),
    { allowAdRequests: true, npa: true, reason: 'test_fallback_no_form' },
  );
  // Test mode: respects explicit denial when a consent form IS available
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: true, canRequestAds: false, isConsentFormAvailable: true }),
    { allowAdRequests: false, npa: true, reason: 'blocked_by_consent' },
  );
});

