import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
  type AdMobError,
} from '@capacitor-community/admob';
import {
  createInitialInterstitialState,
  evaluateAdRequestPermission,
  evaluateInterstitialEligibility,
  recordInterstitialShown,
  resolveAdMobConfig,
  validateAdMobConfig,
  type AdMobAppReadiness,
  type AdMobConfigValidationResult,
  type InterstitialFrequencyState,
  type ResolvedAdMobConfig,
} from './admobConfig';

export type PrivacyOptionsRequirementStatusValue = 'REQUIRED' | 'NOT_REQUIRED' | 'UNKNOWN';

const LOG_PREFIX = '[MAZE_MASTER][AdMob]';

export interface RewardedHintResult {
  granted: boolean;
  reason: 'earned' | 'dismissed' | 'unavailable' | 'not_native' | 'busy';
  errorCode?: string;
  errorMessage?: string;
}

export interface AdMobErrorDetail {
  code: string;
  message: string;
  stage: 'config' | 'consent' | 'init' | 'rewarded_load' | 'rewarded_show' | 'interstitial_load' | 'interstitial_show';
  atMs: number;
}

export interface AdMobDiagnosticsSnapshot {
  platform: string;
  isNativeAndroid: boolean;
  mode: 'TEST' | 'PRODUCTION';
  appReadiness: AdMobAppReadiness;
  useProdFlagRequested: boolean;
  appApproved: boolean;
  configValid: boolean;
  configErrors: string[];
  configWarnings: string[];
  isTesting: boolean;
  rewardedAdId: string;
  interstitialAdId: string;
  initialized: boolean;
  consentChecked: boolean;
  consentStatus: string | null;
  isConsentFormAvailable: boolean | null;
  privacyOptionsRequirementStatus: PrivacyOptionsRequirementStatusValue;
  canRequestAds: boolean;
  consentReason: string | null;
  requestNpa: boolean | undefined;
  rewardedLoaded: boolean;
  interstitialLoaded: boolean;
  lastError: AdMobErrorDetail | null;
}

export interface PrivacyOptionsResult {
  ok: boolean;
  errorMessage?: string;
}

function getBuildAdMobConfig(): ResolvedAdMobConfig {
  const env =
    typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env
      : undefined;
  const useProdFlag = env ? (env.VITE_ADMOB_USE_PROD_ADS as string | undefined) : undefined;
  const appApprovedFlag = env ? (env.VITE_ADMOB_APP_APPROVED as string | undefined) : undefined;
  return resolveAdMobConfig(useProdFlag, appApprovedFlag);
}

function extractErrorDetail(err: unknown): { code: string; message: string } {
  if (err && typeof err === 'object') {
    const rec = err as { code?: unknown; message?: unknown; errorMessage?: unknown };
    const code =
      rec.code !== undefined && rec.code !== null ? String(rec.code) : 'UNKNOWN';
    const message =
      typeof rec.message === 'string' && rec.message.length > 0
        ? rec.message
        : typeof rec.errorMessage === 'string' && rec.errorMessage.length > 0
          ? rec.errorMessage
          : String(err);
    return { code, message };
  }
  return { code: 'UNKNOWN', message: String(err ?? 'Unknown error') };
}

export function isAndroidNative(): boolean {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
  } catch {
    return false;
  }
}

class MazeMasterAdMobService {
  private readonly config: ResolvedAdMobConfig = getBuildAdMobConfig();
  private readonly validation: AdMobConfigValidationResult = validateAdMobConfig(this.config);
  private readonly modeLabel: 'TEST' | 'PRODUCTION' =
    this.config.mode === 'production' ? 'PRODUCTION' : 'TEST';
  private initPromise: Promise<boolean> | null = null;
  private initialized = false;
  private consentChecked = false;
  private consentStatus: string | null = null;
  private isConsentFormAvailable: boolean | null = null;
  private privacyOptionsStatus: PrivacyOptionsRequirementStatusValue = 'UNKNOWN';
  private readonly privacyOptionsListeners = new Set<
    (status: PrivacyOptionsRequirementStatusValue) => void
  >();
  private canRequestAds = false;
  private consentReason: string | null = null;
  private requestNpa: boolean | undefined = undefined;
  private rewardedLoaded = false;
  private rewardedLoadingPromise: Promise<boolean> | null = null;
  private interstitialLoaded = false;
  private interstitialLoadingPromise: Promise<boolean> | null = null;
  private adShowing = false;
  private diagnosticListenersRegistered = false;
  private lastError: AdMobErrorDetail | null = null;
  private interstitialState: InterstitialFrequencyState = createInitialInterstitialState();

  private setPrivacyOptionsStatus(next?: string | null): void {
    const normalized: PrivacyOptionsRequirementStatusValue =
      next === 'REQUIRED'
        ? 'REQUIRED'
        : next === 'NOT_REQUIRED'
          ? 'NOT_REQUIRED'
          : 'UNKNOWN';
    if (normalized === this.privacyOptionsStatus) return;
    this.privacyOptionsStatus = normalized;
    for (const listener of this.privacyOptionsListeners) {
      listener(normalized);
    }
  }

  public getPrivacyOptionsStatus(): PrivacyOptionsRequirementStatusValue {
    return this.privacyOptionsStatus;
  }

  public isPrivacyOptionsRequired(): boolean {
    return isAndroidNative() && this.privacyOptionsStatus === 'REQUIRED';
  }

  public onPrivacyOptionsStatusChange(
    listener: (status: PrivacyOptionsRequirementStatusValue) => void,
  ): () => void {
    this.privacyOptionsListeners.add(listener);
    return () => {
      this.privacyOptionsListeners.delete(listener);
    };
  }

  private logInfo(message: string, data?: Record<string, unknown>): void {
    if (data) {
      console.info(`${LOG_PREFIX} ${message}`, JSON.stringify(data));
    } else {
      console.info(`${LOG_PREFIX} ${message}`);
    }
  }

  private logWarn(message: string, data?: Record<string, unknown>): void {
    if (data) {
      console.warn(`${LOG_PREFIX} ${message}`, JSON.stringify(data));
    } else {
      console.warn(`${LOG_PREFIX} ${message}`);
    }
  }

  private recordError(
    stage: AdMobErrorDetail['stage'],
    err: unknown,
  ): { code: string; message: string } {
    const detail = extractErrorDetail(err);
    this.lastError = {
      stage,
      code: detail.code,
      message: detail.message,
      atMs: Date.now(),
    };
    console.error(`${LOG_PREFIX} ERROR [${stage}] code=${detail.code} message=${detail.message}`);
    return detail;
  }

  public getDiagnostics(): AdMobDiagnosticsSnapshot {
    let platform = 'unknown';
    try {
      platform = Capacitor.getPlatform();
    } catch {
      platform = 'unknown';
    }
    return {
      platform,
      isNativeAndroid: isAndroidNative(),
      mode: this.modeLabel,
      appReadiness: this.config.appReadiness,
      useProdFlagRequested: this.config.useProdFlagRequested,
      appApproved: this.config.appApproved,
      configValid: this.validation.valid,
      configErrors: [...this.validation.errors],
      configWarnings: [...this.validation.warnings],
      isTesting: this.config.isTesting,
      rewardedAdId: this.config.rewardedAdId,
      interstitialAdId: this.config.interstitialAdId,
      initialized: this.initialized,
      consentChecked: this.consentChecked,
      consentStatus: this.consentStatus,
      isConsentFormAvailable: this.isConsentFormAvailable,
      privacyOptionsRequirementStatus: this.privacyOptionsStatus,
      canRequestAds: this.canRequestAds,
      consentReason: this.consentReason,
      requestNpa: this.requestNpa,
      rewardedLoaded: this.rewardedLoaded,
      interstitialLoaded: this.interstitialLoaded,
      lastError: this.lastError,
    };
  }

  private async registerDiagnosticListeners(): Promise<void> {
    if (this.diagnosticListenersRegistered || !isAndroidNative()) return;
    this.diagnosticListenersRegistered = true;
    try {
      await AdMob.addListener(RewardAdPluginEvents.Loaded, (info) => {
        this.logInfo('Rewarded event: Loaded', { adUnitId: info?.adUnitId });
      });
      await AdMob.addListener(RewardAdPluginEvents.FailedToLoad, (error: AdMobError) => {
        this.recordError('rewarded_load', error);
      });
      await AdMob.addListener(RewardAdPluginEvents.Showed, () => {
        this.logInfo('Rewarded event: Showed');
      });
      await AdMob.addListener(InterstitialAdPluginEvents.Loaded, (info) => {
        this.logInfo('Interstitial event: Loaded', { adUnitId: info?.adUnitId });
      });
      await AdMob.addListener(InterstitialAdPluginEvents.FailedToLoad, (error: AdMobError) => {
        this.recordError('interstitial_load', error);
      });
      await AdMob.addListener(InterstitialAdPluginEvents.Showed, () => {
        this.logInfo('Interstitial event: Showed');
      });
    } catch (err) {
      this.diagnosticListenersRegistered = false;
      this.logWarn('Could not register diagnostic listeners', extractErrorDetail(err));
    }
  }

  /**
   * Safely initializes the Google Mobile Ads SDK and evaluates UMP consent
   * before requesting ads. Retries cleanly on future calls if a previous
   * attempt failed (never permanently caches a failed initPromise).
   */
  public initialize(): Promise<boolean> {
    if (!isAndroidNative()) {
      return Promise.resolve(false);
    }
    if (this.initialized && this.canRequestAds) {
      return Promise.resolve(true);
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    const attempt = (async (): Promise<boolean> => {
      try {
        this.logInfo(`Initializing AdMob [${this.modeLabel} MODE]`, {
          mode: this.modeLabel,
          appReadiness: this.config.appReadiness,
          useProdFlagRequested: this.config.useProdFlagRequested,
          appApproved: this.config.appApproved,
          isTesting: this.config.isTesting,
          rewardedAdId: this.config.rewardedAdId,
          interstitialAdId: this.config.interstitialAdId,
          configValid: this.validation.valid,
        });

        for (const warning of this.validation.warnings) {
          this.logWarn(warning);
        }

        if (!this.validation.valid) {
          this.recordError('config', {
            code: 'INVALID_CONFIG',
            message: this.validation.errors.join('; '),
          });
          return false;
        }

        await this.registerDiagnosticListeners();

        // 1. Initialize Google Mobile Ads SDK first (required regardless of UMP state)
        if (!this.initialized) {
          try {
            await AdMob.initialize({
              initializeForTesting: this.config.isTesting,
            });
            this.initialized = true;
            this.logInfo('AdMob SDK initialized successfully');
          } catch (err) {
            this.recordError('init', err);
            return false;
          }
        }

        // 2. Request UMP consent info and present form if required & available
        let umpCanRequest = false;
        let formAvailable = false;
        let consentError = false;
        try {
          let consentInfo = await AdMob.requestConsentInfo();
          formAvailable = Boolean(consentInfo.isConsentFormAvailable);
          this.consentStatus = String(consentInfo.status);
          this.isConsentFormAvailable = formAvailable;
          this.setPrivacyOptionsStatus(consentInfo.privacyOptionsRequirementStatus);
          this.logInfo('UMP requestConsentInfo result', {
            status: consentInfo.status,
            isConsentFormAvailable: consentInfo.isConsentFormAvailable,
            canRequestAds: consentInfo.canRequestAds,
            privacyOptionsRequirementStatus: consentInfo.privacyOptionsRequirementStatus,
          });

          if (
            consentInfo.isConsentFormAvailable &&
            consentInfo.status === AdmobConsentStatus.REQUIRED
          ) {
            this.logInfo('Showing UMP consent form');
            consentInfo = await AdMob.showConsentForm();
            this.consentStatus = String(consentInfo.status);
            this.setPrivacyOptionsStatus(consentInfo.privacyOptionsRequirementStatus);
            this.logInfo('UMP consent form result', {
              status: consentInfo.status,
              canRequestAds: consentInfo.canRequestAds,
              privacyOptionsRequirementStatus: consentInfo.privacyOptionsRequirementStatus,
            });
          }
          umpCanRequest = Boolean(consentInfo.canRequestAds);
          this.consentChecked = true;
        } catch (err) {
          consentError = true;
          this.consentChecked = true;
          this.recordError('consent', err);
        }

        // 3. Decide whether ad requests may proceed (production stays strictly consent-gated
        //    and never forces npa; test builds fall back to Google test ads with npa=true
        //    only when UMP errors or has no form configured)
        const gate = evaluateAdRequestPermission({
          isTesting: this.config.isTesting,
          canRequestAds: umpCanRequest,
          isConsentFormAvailable: formAvailable,
          consentError,
        });
        this.canRequestAds = gate.allowAdRequests;
        this.requestNpa = this.config.isTesting ? gate.npa : undefined;
        this.consentReason = gate.reason;

        this.logInfo(`Ad request permission evaluated [${this.modeLabel} MODE]`, {
          mode: this.modeLabel,
          appReadiness: this.config.appReadiness,
          allowAdRequests: gate.allowAdRequests,
          npa: this.requestNpa,
          reason: gate.reason,
        });

        if (!this.canRequestAds) {
          return false;
        }

        // 4. Preload Rewarded & Interstitial ads immediately in the background
        void this.preloadRewarded();
        void this.preloadInterstitial();
        return true;
      } finally {
        // Never permanently cache a failed initialization so subsequent retries can recover
        if (!this.initialized || !this.canRequestAds) {
          this.initPromise = null;
        }
      }
    })();

    this.initPromise = attempt;
    return attempt;
  }

  /**
   * Opens Google's UMP Privacy Options form so players can review or change
   * their ad consent choices when required by the SDK. Never reports fake success.
   */
  public async showPrivacyOptionsForm(): Promise<PrivacyOptionsResult> {
    if (!isAndroidNative()) {
      return {
        ok: false,
        errorMessage: 'Privacy options are only available in the Android app.',
      };
    }

    try {
      if (!this.initialized) {
        await this.initialize();
      }
      this.logInfo(`Showing UMP privacy options form [${this.modeLabel} MODE]`);
      await AdMob.showPrivacyOptionsForm();

      // Re-query consent state after the form closes so gating stays accurate
      const consentInfo = await AdMob.requestConsentInfo();
      const formAvailable = Boolean(consentInfo.isConsentFormAvailable);
      this.consentStatus = String(consentInfo.status);
      this.isConsentFormAvailable = formAvailable;
      this.setPrivacyOptionsStatus(consentInfo.privacyOptionsRequirementStatus);

      const gate = evaluateAdRequestPermission({
        isTesting: this.config.isTesting,
        canRequestAds: Boolean(consentInfo.canRequestAds),
        isConsentFormAvailable: formAvailable,
        consentError: false,
      });
      this.canRequestAds = gate.allowAdRequests;
      this.requestNpa = this.config.isTesting ? gate.npa : undefined;
      this.consentReason = gate.reason;

      this.logInfo(`UMP privacy options updated [${this.modeLabel} MODE]`, {
        status: consentInfo.status,
        canRequestAds: consentInfo.canRequestAds,
        privacyOptionsRequirementStatus: consentInfo.privacyOptionsRequirementStatus,
        allowAdRequests: gate.allowAdRequests,
        reason: gate.reason,
      });

      if (this.canRequestAds) {
        void this.preloadRewarded();
        void this.preloadInterstitial();
      } else {
        this.rewardedLoaded = false;
        this.interstitialLoaded = false;
      }

      return { ok: true };
    } catch (err) {
      const detail = this.recordError('consent', err);
      return {
        ok: false,
        errorMessage: detail.message || 'Unable to open privacy options right now.',
      };
    }
  }

  public preloadRewarded(): Promise<boolean> {
    if (!isAndroidNative() || !this.initialized || !this.canRequestAds) {
      return Promise.resolve(false);
    }
    if (this.rewardedLoaded) {
      return Promise.resolve(true);
    }
    if (this.rewardedLoadingPromise) {
      // Wait for the in-flight preload instead of immediately returning false!
      return this.rewardedLoadingPromise;
    }

    const loadTask = (async (): Promise<boolean> => {
      const shouldForceNpa = this.config.isTesting && this.requestNpa === true;
      this.logInfo(`Loading Rewarded Ad [${this.modeLabel} MODE]`, {
        mode: this.modeLabel,
        appReadiness: this.config.appReadiness,
        adId: this.config.rewardedAdId,
        isTesting: this.config.isTesting,
        ...(shouldForceNpa ? { npa: true } : {}),
      });
      try {
        const info = await AdMob.prepareRewardVideoAd({
          adId: this.config.rewardedAdId,
          isTesting: this.config.isTesting,
          ...(shouldForceNpa ? { npa: true } : {}),
          immersiveMode: true,
        });
        this.rewardedLoaded = true;
        this.logInfo('Rewarded Ad ready', { adUnitId: info?.adUnitId });
        return true;
      } catch (err) {
        this.rewardedLoaded = false;
        this.recordError('rewarded_load', err);
        return false;
      } finally {
        this.rewardedLoadingPromise = null;
      }
    })();

    this.rewardedLoadingPromise = loadTask;
    return loadTask;
  }

  public preloadInterstitial(): Promise<boolean> {
    if (!isAndroidNative() || !this.initialized || !this.canRequestAds) {
      return Promise.resolve(false);
    }
    if (this.interstitialLoaded) {
      return Promise.resolve(true);
    }
    if (this.interstitialLoadingPromise) {
      return this.interstitialLoadingPromise;
    }

    const loadTask = (async (): Promise<boolean> => {
      const shouldForceNpa = this.config.isTesting && this.requestNpa === true;
      this.logInfo(`Loading Interstitial Ad [${this.modeLabel} MODE]`, {
        mode: this.modeLabel,
        appReadiness: this.config.appReadiness,
        adId: this.config.interstitialAdId,
        isTesting: this.config.isTesting,
        ...(shouldForceNpa ? { npa: true } : {}),
      });
      try {
        const info = await AdMob.prepareInterstitial({
          adId: this.config.interstitialAdId,
          isTesting: this.config.isTesting,
          ...(shouldForceNpa ? { npa: true } : {}),
          immersiveMode: true,
        });
        this.interstitialLoaded = true;
        this.logInfo('Interstitial Ad ready', { adUnitId: info?.adUnitId });
        return true;
      } catch (err) {
        this.interstitialLoaded = false;
        this.recordError('interstitial_load', err);
        return false;
      } finally {
        this.interstitialLoadingPromise = null;
      }
    })();

    this.interstitialLoadingPromise = loadTask;
    return loadTask;
  }

  /**
   * Shows a voluntary rewarded video ad for unlocking exactly one Smart Hint.
   * Grants reward ONLY when AdMob emits RewardAdPluginEvents.Rewarded (or resolves
   * showRewardVideoAd with the reward item). Early skip/close returns reason: 'dismissed'.
   */
  public async showRewardedAdForHint(): Promise<RewardedHintResult> {
    if (!isAndroidNative()) {
      return { granted: false, reason: 'not_native' };
    }
    if (this.adShowing) {
      this.logWarn('Rewarded ad requested while another ad is already showing');
      return { granted: false, reason: 'busy' };
    }

    const ready =
      this.initialized && this.canRequestAds ? true : await this.initialize();
    if (!ready || !this.canRequestAds) {
      const detail = this.lastError ?? { code: 'INIT_BLOCKED', message: `consentReason=${this.consentReason}` };
      this.logWarn('Rewarded ad unavailable: initialization/consent not ready', {
        code: detail.code,
        message: detail.message,
      });
      return {
        granted: false,
        reason: 'unavailable',
        errorCode: detail.code,
        errorMessage: detail.message,
      };
    }

    if (!this.rewardedLoaded) {
      const loaded = await this.preloadRewarded();
      if (!loaded) {
        const detail = this.lastError ?? { code: 'LOAD_FAILED', message: 'Rewarded ad failed to load' };
        return {
          granted: false,
          reason: 'unavailable',
          errorCode: detail.code,
          errorMessage: detail.message,
        };
      }
    }

    this.adShowing = true;
    this.rewardedLoaded = false;

    let rewardEarned = false;
    let settled = false;
    const handles: PluginListenerHandle[] = [];

    try {
      const outcomePromise = new Promise<RewardedHintResult>((resolve) => {
        const finish = (result: RewardedHintResult) => {
          if (settled) return;
          settled = true;
          this.logInfo('Rewarded ad flow finished', {
            granted: result.granted,
            reason: result.reason,
            errorCode: result.errorCode,
          });
          resolve(result);
        };

        void (async () => {
          try {
            handles.push(
              await AdMob.addListener(RewardAdPluginEvents.Rewarded, (reward) => {
                rewardEarned = true;
                this.logInfo('Rewarded event: Reward earned', {
                  type: reward?.type,
                  amount: reward?.amount,
                });
              }),
            );
            handles.push(
              await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
                this.logInfo('Rewarded event: Dismissed', { rewardEarned });
                finish(
                  rewardEarned
                    ? { granted: true, reason: 'earned' }
                    : { granted: false, reason: 'dismissed' },
                );
              }),
            );
            handles.push(
              await AdMob.addListener(RewardAdPluginEvents.FailedToShow, (error: AdMobError) => {
                const detail = this.recordError('rewarded_show', error);
                finish({
                  granted: false,
                  reason: 'unavailable',
                  errorCode: detail.code,
                  errorMessage: detail.message,
                });
              }),
            );

            this.logInfo(`Calling AdMob.showRewardVideoAd() [${this.modeLabel} MODE]`, {
              mode: this.modeLabel,
              adId: this.config.rewardedAdId,
            });
            const rewardItem = await AdMob.showRewardVideoAd();
            if (rewardItem) {
              rewardEarned = true;
              this.logInfo('showRewardVideoAd resolved with reward', {
                type: rewardItem.type,
                amount: rewardItem.amount,
              });
            }
          } catch (err) {
            const detail = extractErrorDetail(err);
            // @capacitor-community/admob rejects with REWARDED_AD_CANCELLED when user closes early
            if (detail.code === 'REWARDED_AD_CANCELLED') {
              this.logInfo('Rewarded ad dismissed before reward was earned');
              finish({ granted: false, reason: 'dismissed' });
              return;
            }
            const recorded = this.recordError('rewarded_show', err);
            finish({
              granted: false,
              reason: 'unavailable',
              errorCode: recorded.code,
              errorMessage: recorded.message,
            });
          }
        })();

        // Safety timeout so a stalled native callback can never freeze gameplay
        setTimeout(() => {
          finish(
            rewardEarned
              ? { granted: true, reason: 'earned' }
              : {
                  granted: false,
                  reason: 'unavailable',
                  errorCode: 'TIMEOUT',
                  errorMessage: 'Rewarded ad callback timed out',
                },
          );
        }, 90_000);
      });

      return await outcomePromise;
    } finally {
      this.adShowing = false;
      await Promise.allSettled(handles.map((h) => h.remove()));
      void this.preloadRewarded();
    }
  }

  /**
   * Called strictly at natural post-match breaks (Winner / Tournament Result screen).
   * Enforces match frequency + cooldown limits and silently skips when unavailable.
   */
  public async maybeShowInterstitialOnMatchEnd(): Promise<boolean> {
    if (!isAndroidNative() || this.adShowing) {
      return false;
    }

    const now = Date.now();
    const evaluation = evaluateInterstitialEligibility(this.interstitialState, now);
    if (!evaluation.eligible) {
      this.interstitialState = evaluation.nextStateOnSkip;
      this.logInfo('Interstitial skipped by frequency limit', {
        completedMatchesSinceLastAd: evaluation.nextStateOnSkip.completedMatchesSinceLastAd,
      });
      void this.preloadInterstitial();
      return false;
    }

    const ready =
      this.initialized && this.canRequestAds ? true : await this.initialize();
    if (!ready || !this.canRequestAds) {
      this.interstitialState = evaluation.nextStateOnSkip;
      return false;
    }

    if (!this.interstitialLoaded) {
      const loaded = await this.preloadInterstitial();
      if (!loaded) {
        this.interstitialState = evaluation.nextStateOnSkip;
        return false;
      }
    }

    this.adShowing = true;
    this.interstitialLoaded = false;
    const handles: PluginListenerHandle[] = [];

    try {
      await new Promise<void>((resolve) => {
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve();
        };

        void (async () => {
          try {
            handles.push(
              await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => {
                this.logInfo('Interstitial event: Dismissed');
                finish();
              }),
            );
            handles.push(
              await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, (error: AdMobError) => {
                this.recordError('interstitial_show', error);
                finish();
              }),
            );
            this.logInfo(`Calling AdMob.showInterstitial() [${this.modeLabel} MODE]`, {
              mode: this.modeLabel,
              adId: this.config.interstitialAdId,
            });
            await AdMob.showInterstitial();
            this.interstitialState = recordInterstitialShown(Date.now());
          } catch (err) {
            this.recordError('interstitial_show', err);
            this.interstitialState = evaluation.nextStateOnSkip;
            finish();
          }
        })();

        setTimeout(finish, 60_000);
      });
      return true;
    } catch (err) {
      this.recordError('interstitial_show', err);
      this.interstitialState = evaluation.nextStateOnSkip;
      return false;
    } finally {
      this.adShowing = false;
      await Promise.allSettled(handles.map((h) => h.remove()));
      void this.preloadInterstitial();
    }
  }
}

export const adMobService = new MazeMasterAdMobService();

// Expose read-only diagnostics on window for Android WebView inspection (chrome://inspect)
if (typeof window !== 'undefined') {
  (window as unknown as Record<string, unknown>).__MAZE_MASTER_ADMOB_DIAGNOSTICS__ = () =>
    adMobService.getDiagnostics();
}
