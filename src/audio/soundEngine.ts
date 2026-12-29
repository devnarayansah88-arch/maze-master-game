/**
 * Zero-dependency Web Audio API procedural sound synthesizer & ambient music loop.
 * Produces tactile wooden/marble board-game clicks, wall thuds, chimes, and victory fanfare.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private sfxEnabled = true;
  private musicEnabled = false;
  private musicGain: GainNode | null = null;
  private musicTimer: number | null = null;
  private stepIdx = 0;
  private isBackgrounded = false;
  private lifecycleBound = false;

  private handleVisibilityChange = (): void => {
    if (typeof document === 'undefined') return;
    if (document.visibilityState === 'hidden') {
      this.enterBackground();
    } else {
      this.leaveBackground();
    }
  };

  private handlePageHide = (): void => {
    this.enterBackground();
  };

  private handlePageShow = (): void => {
    this.leaveBackground();
  };

  private bindLifecycle(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
    window.addEventListener('pagehide', this.handlePageHide);
    window.addEventListener('pageshow', this.handlePageShow);
  }

  private unbindLifecycle(): void {
    if (!this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = false;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pagehide', this.handlePageHide);
    window.removeEventListener('pageshow', this.handlePageShow);
  }

  private enterBackground(): void {
    this.isBackgrounded = true;
    this.stopMusic();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  private leaveBackground(): void {
    this.isBackgrounded = false;
    if (this.musicEnabled && this.ctx && this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          if (!this.isBackgrounded && this.musicEnabled && this.ctx?.state === 'running') {
            this.startMusicLoop();
          }
        })
        .catch(() => {});
    } else if (this.musicEnabled && this.ctx?.state === 'running') {
      this.startMusicLoop();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    this.bindLifecycle();
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended' && !this.isBackgrounded) {
      this.ctx
        .resume()
        .then(() => {
          if (!this.isBackgrounded && this.musicEnabled && this.ctx?.state === 'running') {
            this.startMusicLoop();
          }
        })
        .catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.bindLifecycle();
    if (this.sfxEnabled || this.musicEnabled) {
      const ctx = this.ensureContext();
      if (ctx && this.musicEnabled && ctx.state === 'running' && !this.isBackgrounded) {
        this.startMusicLoop();
      }
    }
  }

  public setConfig(sfxEnabled: boolean, musicEnabled: boolean): void {
    this.bindLifecycle();
    this.sfxEnabled = sfxEnabled;
    const prevMusic = this.musicEnabled;
    this.musicEnabled = musicEnabled;

    if (musicEnabled && !prevMusic) {
      // Only start the interval if AudioContext is already unlocked and running.
      // Otherwise wait until unlock() or resume completes.
      if (this.ctx && this.ctx.state === 'running' && !this.isBackgrounded) {
        this.startMusicLoop();
      }
    } else if (!musicEnabled && prevMusic) {
      this.stopMusic();
    }
  }

  public playMove(isJump: boolean = false): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchVar = 0.96 + Math.random() * 0.08;

    // Tactile wooden/lacquer tap
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const base = isJump ? 290 : 220;
    osc.frequency.setValueAtTime(base * 1.4 * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(base * 0.55 * pitchVar, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);

    if (isJump) {
      // Subtle bright harmonic accent on opponent jump
      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = 'sine';
      chime.frequency.setValueAtTime(587 * pitchVar, now + 0.03);
      chime.frequency.exponentialRampToValueAtTime(880 * pitchVar, now + 0.12);
      cGain.gain.setValueAtTime(0.001, now + 0.03);
      cGain.gain.linearRampToValueAtTime(0.08, now + 0.05);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      chime.connect(cGain);
      cGain.connect(ctx.destination);
      chime.start(now + 0.03);
      chime.stop(now + 0.23);
    }
  }

  public playWallPlace(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const pitchVar = 0.95 + Math.random() * 0.1;

    // Resonant low slot lock thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165 * pitchVar, now);
    osc.frequency.exponentialRampToValueAtTime(68 * pitchVar, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // Crisp wood clack transient
    const click = ctx.createOscillator();
    const cGain = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(420 * pitchVar, now);
    click.frequency.exponentialRampToValueAtTime(190 * pitchVar, now + 0.04);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    cGain.gain.setValueAtTime(0.08, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    click.connect(filter);
    filter.connect(cGain);
    cGain.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.06);
  }

  public playInvalid(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480;

    osc.frequency.setValueAtTime(155, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.14);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playUiClick(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playVictory(): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99]; // G4 B4 D5 G5

    notes.forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.74);
    });
  }

  private startMusicLoop(): void {
    if (this.musicTimer !== null || this.isBackgrounded || !this.musicEnabled) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    if (!this.musicGain) {
      this.musicGain = ctx.createGain();
      this.musicGain.gain.value = 0.045;
      this.musicGain.connect(ctx.destination);
    }

    // Calm contemplative pentatonic arpeggio loop suitable for deep strategy
    const progression = [
      220.0, 261.63, 329.63, 392.0,
      196.0, 246.94, 293.66, 392.0,
      174.61, 220.0, 261.63, 349.23,
      164.81, 196.0, 246.94, 329.63,
    ];

    const playNote = () => {
      if (
        !this.musicEnabled ||
        this.isBackgrounded ||
        !this.ctx ||
        this.ctx.state !== 'running' ||
        !this.musicGain
      ) {
        return;
      }
      const now = this.ctx.currentTime;
      const freq = progression[this.stepIdx % progression.length];
      this.stepIdx++;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.value = 900;

      env.gain.setValueAtTime(0.001, now);
      env.gain.linearRampToValueAtTime(0.7, now + 0.14);
      env.gain.exponentialRampToValueAtTime(0.001, now + 1.35);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.4);
    };

    playNote();
    this.musicTimer = window.setInterval(playNote, 780);
  }

  private stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicGain) {
      try {
        this.musicGain.disconnect();
      } catch {
        // Ignore already-disconnected nodes
      }
      this.musicGain = null;
    }
  }

  public dispose(): void {
    this.stopMusic();
    this.unbindLifecycle();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
