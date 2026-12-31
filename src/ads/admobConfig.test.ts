import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ADMOB_APP_ID,
  GOOGLE_TEST_PUBLISHER_ID,
  INTERSTITIAL_POLICY,
  PRODUCTION_AD_UNITS,
  TEST_AD_UNITS,
  createInitialInterstitialState,
  evaluateAdRequestPermission,
  evaluateInterstitialEligibility,
  recordInterstitialShown,
  resolveAdMobConfig,
  validateAdMobConfig,
} from './admobConfig';

test('AdMob IDs match configured App ID, production units, and official Google test units', () => {
  assert.equal(ADMOB_APP_ID, 'ca-app-pub-5664833590189065~1961000530');
  assert.equal(GOOGLE_TEST_PUBLISHER_ID, '3940256099942544');
  assert.equal(PRODUCTION_AD_UNITS.rewarded, 'ca-app-pub-5664833590189065/3399727795');
  assert.equal(PRODUCTION_AD_UNITS.interstitial, 'ca-app-pub-5664833590189065/7426602716');
  assert.equal(TEST_AD_UNITS.rewarded, 'ca-app-pub-3940256099942544/5224354917');
  assert.equal(TEST_AD_UNITS.interstitial, 'ca-app-pub-3940256099942544/1033173712');
});

test('resolveAdMobConfig strictly defaults to official Google test ad units', () => {
  for (const val of [undefined, '', 'false', '0', 'TRUE', 'prod']) {
    const cfg = resolveAdMobConfig(val, val);
    assert.equal(cfg.mode, 'test');
    assert.equal(cfg.appReadiness, 'requires_review');
    assert.equal(cfg.useProductionAds, false);
    assert.equal(cfg.isTesting, true);
    assert.equal(cfg.rewardedAdId, TEST_AD_UNITS.rewarded);
    assert.equal(cfg.interstitialAdId, TEST_AD_UNITS.interstitial);
  }
});

test('resolveAdMobConfig blocks production ads unless BOTH flags are strictly "true"', () => {
  // Only VITE_ADMOB_USE_PROD_ADS enabled while App Readiness is Requires Review
  const unapproved = resolveAdMobConfig('true', 'false');
  assert.equal(unapproved.mode, 'test');
  assert.equal(unapproved.appReadiness, 'requires_review');
  assert.equal(unapproved.useProdFlagRequested, true);
  assert.equal(unapproved.appApproved, false);
  assert.equal(unapproved.useProductionAds, false);
  assert.equal(unapproved.isTesting, true);
  assert.equal(unapproved.rewardedAdId, TEST_AD_UNITS.rewarded);
  assert.equal(unapproved.interstitialAdId, TEST_AD_UNITS.interstitial);

  // Only VITE_ADMOB_APP_APPROVED enabled without requesting production ads
  const approvedOnly = resolveAdMobConfig('false', 'true');
  assert.equal(approvedOnly.mode, 'test');
  assert.equal(approvedOnly.appReadiness, 'approved');
  assert.equal(approvedOnly.useProdFlagRequested, false);
  assert.equal(approvedOnly.appApproved, true);
  assert.equal(approvedOnly.useProductionAds, false);
  assert.equal(approvedOnly.isTesting, true);
  assert.equal(approvedOnly.rewardedAdId, TEST_AD_UNITS.rewarded);
  assert.equal(approvedOnly.interstitialAdId, TEST_AD_UNITS.interstitial);

  // Non-exact strings do not unlock production
  assert.equal(resolveAdMobConfig('true', 'TRUE').useProductionAds, false);
  assert.equal(resolveAdMobConfig('true', '1').useProductionAds, false);
  assert.equal(resolveAdMobConfig('1', 'true').useProductionAds, false);

  // Both flags strictly "true": production enabled
  const prod = resolveAdMobConfig('true', 'true');
  assert.equal(prod.mode, 'production');
  assert.equal(prod.appReadiness, 'approved');
  assert.equal(prod.useProductionAds, true);
  assert.equal(prod.isTesting, false);
  assert.equal(prod.rewardedAdId, PRODUCTION_AD_UNITS.rewarded);
  assert.equal(prod.interstitialAdId, PRODUCTION_AD_UNITS.interstitial);
});

test('validateAdMobConfig checks ID formats, publisher prefixes, and mode isolation', () => {
  // Valid test config
  const testResult = validateAdMobConfig(resolveAdMobConfig('false', 'false'));
  assert.equal(testResult.valid, true);
  assert.deepEqual(testResult.errors, []);
  assert.deepEqual(testResult.warnings, []);

  // Requested prod while unapproved stays valid in test mode with warning
  const fallbackResult = validateAdMobConfig(resolveAdMobConfig('true', 'false'));
  assert.equal(fallbackResult.valid, true);
  assert.deepEqual(fallbackResult.errors, []);
  assert.equal(fallbackResult.warnings.length, 1);

  // Valid production config
  const prodResult = validateAdMobConfig(resolveAdMobConfig('true', 'true'));
  assert.equal(prodResult.valid, true);
  assert.deepEqual(prodResult.errors, []);
  assert.deepEqual(prodResult.warnings, []);

  // Malformed IDs fail validation
  const badFormat = validateAdMobConfig({
    ...resolveAdMobConfig('true', 'true'),
    appId: 'ca-app-pub-invalid',
    rewardedAdId: '',
    interstitialAdId: 'ca-app-pub-5664833590189065~7426602716',
  });
  assert.equal(badFormat.valid, false);
  assert.equal(badFormat.errors.length, 3);

  // Mismatched publisher prefixes in production fail validation
  const badPrefix = validateAdMobConfig({
    ...resolveAdMobConfig('true', 'true'),
    rewardedAdId: 'ca-app-pub-1111111111111111/3399727795',
    interstitialAdId: 'ca-app-pub-2222222222222222/7426602716',
  });
  assert.equal(badPrefix.valid, false);
  assert.equal(badPrefix.errors.length, 2);

  // Test IDs inside production mode fail validation
  const testInProd = validateAdMobConfig({
    ...resolveAdMobConfig('true', 'true'),
    rewardedAdId: TEST_AD_UNITS.rewarded,
    interstitialAdId: TEST_AD_UNITS.interstitial,
  });
  assert.equal(testInProd.valid, false);
  assert.ok(testInProd.errors.length >= 2);

  // Production IDs inside test mode fail validation
  const prodInTest = validateAdMobConfig({
    ...resolveAdMobConfig('false', 'false'),
    rewardedAdId: PRODUCTION_AD_UNITS.rewarded,
    interstitialAdId: PRODUCTION_AD_UNITS.interstitial,
  });
  assert.equal(prodInTest.valid, false);
  assert.equal(prodInTest.errors.length, 2);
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

test('evaluateAdRequestPermission gates production strictly without forcing npa and allows test-mode fallback when UMP form is absent or errors', () => {
  // Production: strictly blocked unless canRequestAds === true; npa is never forced
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: false, canRequestAds: true }),
    { allowAdRequests: true, npa: undefined, reason: 'consent_granted' },
  );
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: false, canRequestAds: false, consentError: true }),
    { allowAdRequests: false, npa: undefined, reason: 'blocked_by_consent' },
  );
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: false, canRequestAds: false, isConsentFormAvailable: false }),
    { allowAdRequests: false, npa: undefined, reason: 'blocked_by_consent' },
  );

  // Test mode: leaves npa undefined when consent is granted; falls back to npa=true only on UMP error/no form
  assert.deepEqual(
    evaluateAdRequestPermission({ isTesting: true, canRequestAds: true }),
    { allowAdRequests: true, npa: undefined, reason: 'consent_granted' },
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
    { allowAdRequests: false, npa: undefined, reason: 'blocked_by_consent' },
  );
});
