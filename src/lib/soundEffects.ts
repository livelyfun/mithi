type SoundKey = 'click' | 'whoosh' | 'jump' | 'coin' | 'block' | 'stomp' | 'bump' | 'victory' | 'success';

class RetroChiptuneSoundEngine {
  private enabled = false;
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.play('click');
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.09,
    delay = 0
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(key: SoundKey): void {
    if (!this.enabled) return;
    const jitter = 0.96 + Math.random() * 0.08;

    try {
      switch (key) {
        case 'jump':
          this.playTone(230 * jitter, 620 * jitter, 0.14, 'square', 0.08);
          break;
        case 'coin':
          this.playTone(987.77, 987.77, 0.07, 'square', 0.08, 0);
          this.playTone(1318.51, 1318.51, 0.18, 'square', 0.08, 0.065);
          break;
        case 'block':
          this.playTone(210, 320, 0.08, 'triangle', 0.12, 0);
          this.playTone(660, 880, 0.11, 'square', 0.07, 0.06);
          break;
        case 'stomp':
          this.playTone(340, 110, 0.11, 'sawtooth', 0.1, 0);
          this.playTone(520, 740, 0.09, 'square', 0.07, 0.07);
          break;
        case 'bump':
          this.playTone(180, 95, 0.14, 'sawtooth', 0.09, 0);
          break;
        case 'whoosh':
          this.playTone(320, 520, 0.1, 'triangle', 0.06, 0);
          break;
        case 'click':
          this.playTone(520 * jitter, 660 * jitter, 0.055, 'square', 0.055, 0);
          break;
        case 'success':
        case 'victory':
          this.playTone(523.25, 523.25, 0.1, 'square', 0.08, 0);
          this.playTone(659.25, 659.25, 0.1, 'square', 0.08, 0.09);
          this.playTone(783.99, 783.99, 0.1, 'square', 0.08, 0.18);
          this.playTone(1046.5, 1046.5, 0.28, 'square', 0.09, 0.27);
          break;
      }
    } catch {
      // Ignore audio errors gracefully
    }
  }
}

export const soundEngine = new RetroChiptuneSoundEngine();
