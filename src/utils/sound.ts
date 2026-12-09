class SoundEffects {
  private ctx: AudioContext | null = null;
  public muted = false;

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    delay = 0,
    volume = 0.08
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playJoin() {
    this.playTone(523.25, 0.14, 'triangle', 0, 0.06);
    this.playTone(659.25, 0.18, 'triangle', 0.08, 0.06);
  }

  playComplete() {
    this.playTone(587.33, 0.14, 'sine', 0, 0.08);
    this.playTone(783.99, 0.14, 'sine', 0.08, 0.08);
    this.playTone(1046.5, 0.28, 'triangle', 0.16, 0.08);
  }

  playStageStart() {
    this.playTone(440, 0.12, 'triangle', 0, 0.07);
    this.playTone(554.37, 0.12, 'triangle', 0.09, 0.07);
    this.playTone(659.25, 0.25, 'triangle', 0.18, 0.08);
  }

  playPodiumFanfare() {
    this.playTone(523.25, 0.15, 'triangle', 0, 0.09);
    this.playTone(659.25, 0.15, 'triangle', 0.11, 0.09);
    this.playTone(783.99, 0.15, 'triangle', 0.22, 0.09);
    this.playTone(1046.5, 0.45, 'triangle', 0.34, 0.1);
  }
}

export const soundFX = new SoundEffects();
