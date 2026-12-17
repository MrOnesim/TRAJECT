class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.12,
    delaySec = 0
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playSlide(combo = 0) {
    const pitchBoost = Math.min(combo, 8) * 38;
    this.playTone(340 + pitchBoost, 680 + pitchBoost, 0.13, 'triangle', 0.11);
  }

  public playBlocked() {
    this.playTone(170, 95, 0.18, 'sawtooth', 0.09);
  }

  public playShieldSave() {
    this.playTone(520, 320, 0.16, 'sine', 0.11);
    this.playTone(680, 880, 0.14, 'triangle', 0.08, 0.06);
  }

  public playHint() {
    this.playTone(587.33, 880, 0.18, 'sine', 0.1);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.22, 'triangle', 0.11, idx * 0.075);
    });
  }

  public playDefeat() {
    this.playTone(320, 180, 0.24, 'triangle', 0.1);
    this.playTone(220, 120, 0.3, 'sine', 0.1, 0.16);
  }

  public playPurchase() {
    this.playTone(660, 990, 0.1, 'sine', 0.09);
    this.playTone(990, 1320, 0.14, 'triangle', 0.09, 0.07);
  }

  public playClick() {
    this.playTone(460, 520, 0.045, 'sine', 0.05);
  }

  public playZenChime(step = 0) {
    const pentatonic = [392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
    const base = pentatonic[step % pentatonic.length];
    this.playTone(base, base * 1.01, 0.28, 'sine', 0.07);
    this.playTone(base * 1.5, base * 1.5, 0.22, 'sine', 0.035, 0.04);
  }

  public playZenSoftBump() {
    this.playTone(240, 196, 0.14, 'sine', 0.055);
  }

  public playCoachChirp(mood: 'happy' | 'hyped' | 'encouraging' | 'impressed' | 'zen' | 'cheeky' | 'idle' = 'happy') {
    if (mood === 'hyped' || mood === 'impressed') {
      this.playTone(587.33, 783.99, 0.09, 'triangle', 0.08);
      this.playTone(783.99, 1046.5, 0.12, 'sine', 0.075, 0.06);
      return;
    }
    if (mood === 'encouraging') {
      this.playTone(392, 493.88, 0.13, 'sine', 0.07);
      this.playTone(493.88, 587.33, 0.12, 'sine', 0.06, 0.08);
      return;
    }
    if (mood === 'zen') {
      this.playTone(440, 445, 0.22, 'sine', 0.055);
      return;
    }
    this.playTone(523.25, 659.25, 0.09, 'triangle', 0.07);
    this.playTone(659.25, 740, 0.08, 'sine', 0.05, 0.055);
  }
}

export const soundEngine = new SoundEngine();
