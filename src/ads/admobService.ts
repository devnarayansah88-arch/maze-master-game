import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import {
  createInitialInterstitialState,
  evaluateInterstitialEligibility,
  recordInterstitialShown,
  resolveAdMobConfig,
  type InterstitialFrequencyState,
  type ResolvedAdMobConfig,
} from './admobConfig';

export interface RewardedHintResult {
  granted: boolean;
  reason: 'earned' | 'dismissed' | 'unavailable' | 'not_native' | 'busy';
}

function getBuildAdMobConfig(): ResolvedAdMobConfig {
  const flag =
    typeof import.meta !== 'undefined' && import.meta.env
      ? (import.meta.env.VITE_ADMOB_USE_PROD_ADS as string | undefined)
      : undefined;
  return resolveAdMobConfig(flag);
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
  private initPromise: Promise<boolean> | null = null;
  private initialized = false;
  private canRequestAds = false;
  private rewardedLoaded = false;
  private rewardedLoading = false;
  private interstitialLoaded = false;
  private interstitialLoading = false;
  private adShowing = false;
  private interstitialState: InterstitialFrequencyState = createInitialInterstitialState();

  /**
   * Safely gathers UMP consent before initializing the Google Mobile Ads SDK
   * and preloading ads. Completely skipped on non-Android/web platforms and
   * never throws or blocks gameplay when offline or unavailable.
   */
  public initialize(): Promise<boolean> {
    if (!isAndroidNative()) {
      return Promise.resolve(false);
    }
    if (this.initPromise) {
      return this.initPromise;
    }

    this.initPromise = (async () => {
      try {
        // 1. Gather user consent (UMP) before requesting any ads
        let canRequest = false;
        try {
          let consentInfo = await AdMob.requestConsentInfo();
          if (
            consentInfo.isConsentFormAvailable &&
            consentInfo.status === AdmobConsentStatus.REQUIRED
          ) {
            consentInfo = await AdMob.showConsentForm();
          }
          canRequest = Boolean(consentInfo.canRequestAds);
        } catch {
          // Offline or UMP temporarily unreachable: fail safe without requesting ads
          canRequest = false;
        }

        this.canRequestAds = canRequest;
        if (!canRequest) {
          return false;
        }

        // 2. Initialize AdMob SDK only after consent permits ad requests
        await AdMob.initialize({
          initializeForTesting: this.config.isTesting,
        });
        this.initialized = true;

        // 3. Preload Rewarded & Interstitial ads in the background
        void this.preloadRewarded();
        void this.preloadInterstitial();
        return true;
      } catch {
        this.initialized = false;
        this.canRequestAds = false;
        return false;
      }
    })();

    return this.initPromise;
  }

  public async preloadRewarded(): Promise<boolean> {
    if (!isAndroidNative() || !this.initialized || !this.canRequestAds) {
      return false;
    }
    if (this.rewardedLoaded) return true;
    if (this.rewardedLoading) return false;

    this.rewardedLoading = true;
    try {
      await AdMob.prepareRewardVideoAd({
        adId: this.config.rewardedAdId,
        isTesting: this.config.isTesting,
        immersiveMode: true,
      });
      this.rewardedLoaded = true;
      return true;
    } catch {
      this.rewardedLoaded = false;
      return false;
    } finally {
      this.rewardedLoading = false;
    }
  }

  public async preloadInterstitial(): Promise<boolean> {
    if (!isAndroidNative() || !this.initialized || !this.canRequestAds) {
      return false;
    }
    if (this.interstitialLoaded) return true;
    if (this.interstitialLoading) return false;

    this.interstitialLoading = true;
    try {
      await AdMob.prepareInterstitial({
        adId: this.config.interstitialAdId,
        isTesting: this.config.isTesting,
        immersiveMode: true,
      });
      this.interstitialLoaded = true;
      return true;
    } catch {
      this.interstitialLoaded = false;
      return false;
    } finally {
      this.interstitialLoading = false;
    }
  }

  /**
   * Shows a voluntary rewarded video ad for unlocking exactly one Smart Hint.
   * Grants reward ONLY when AdMob emits RewardAdPluginEvents.Rewarded.
   * Early dismissal/skip or unavailable ad returns granted: false.
   */
  public async showRewardedAdForHint(): Promise<RewardedHintResult> {
    if (!isAndroidNative()) {
      return { granted: false, reason: 'not_native' };
    }
    if (this.adShowing) {
      return { granted: false, reason: 'busy' };
    }

    const ready = this.initialized ? true : await this.initialize();
    if (!ready || !this.canRequestAds) {
      return { granted: false, reason: 'unavailable' };
    }

    if (!this.rewardedLoaded) {
      const loaded = await this.preloadRewarded();
      if (!loaded) {
        return { granted: false, reason: 'unavailable' };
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
          resolve(result);
        };

        void (async () => {
          try {
            handles.push(
              await AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
                rewardEarned = true;
              }),
            );
            handles.push(
              await AdMob.addListener(RewardAdPluginEvents.Dismissed, () => {
                finish(
                  rewardEarned
                    ? { granted: true, reason: 'earned' }
                    : { granted: false, reason: 'dismissed' },
                );
              }),
            );
            handles.push(
              await AdMob.addListener(RewardAdPluginEvents.FailedToShow, () => {
                finish({ granted: false, reason: 'unavailable' });
              }),
            );

            await AdMob.showRewardVideoAd();
          } catch {
            finish({ granted: false, reason: 'unavailable' });
          }
        })();

        // Safety timeout so a stalled native callback can never freeze gameplay
        setTimeout(() => {
          finish(
            rewardEarned
              ? { granted: true, reason: 'earned' }
              : { granted: false, reason: 'unavailable' },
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
      void this.preloadInterstitial();
      return false;
    }

    const ready = this.initialized ? true : await this.initialize();
    if (!ready || !this.canRequestAds || !this.interstitialLoaded) {
      this.interstitialState = evaluation.nextStateOnSkip;
      if (ready && this.canRequestAds) {
        void this.preloadInterstitial();
      }
      return false;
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
              await AdMob.addListener(InterstitialAdPluginEvents.Dismissed, finish),
            );
            handles.push(
              await AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, finish),
            );
            await AdMob.showInterstitial();
            this.interstitialState = recordInterstitialShown(Date.now());
          } catch {
            this.interstitialState = evaluation.nextStateOnSkip;
            finish();
          }
        })();

        setTimeout(finish, 60_000);
      });
      return true;
    } catch {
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
