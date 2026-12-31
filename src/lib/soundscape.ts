import { Howl } from 'howler';

class HimalayanSoundscape {
  private enabled = false;
  private initialized = false;
  private ambienceNight: Howl | null = null;
  private waterBloop: Howl | null = null;
  private chime: Howl | null = null;
  private ding: Howl | null = null;
  private click: Howl | null = null;
  private themeDark: Howl | null = null;
  private themeLight: Howl | null = null;
  private lastWaterPlay = 0;

  private ensureInit() {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    this.ambienceNight = new Howl({
      src: ['/audio/ambience-night.mp3'],
      loop: true,
      volume: 0,
      html5: true,
    });
    this.waterBloop = new Howl({ src: ['/audio/water-bloop.mp3'], volume: 0.22 });
    this.chime = new Howl({ src: ['/audio/sparkle.mp3'], volume: 0.3 });
    this.ding = new Howl({ src: ['/audio/ding.mp3'], volume: 0.32 });
    this.click = new Howl({ src: ['/audio/ui-click.mp3'], volume: 0.26 });
    this.themeDark = new Howl({ src: ['/audio/theme-dark.mp3'], volume: 0.3 });
    this.themeLight = new Howl({ src: ['/audio/theme-light.mp3'], volume: 0.3 });
  }

  public setEnabled(on: boolean, isNight: boolean = false) {
    this.enabled = on;
    if (on) {
      this.ensureInit();
      this.playClick();
      if (this.ambienceNight && !this.ambienceNight.playing()) {
        this.ambienceNight.play();
      }
      this.ambienceNight?.fade(this.ambienceNight.volume(), isNight ? 0.26 : 0.04, 600);
    } else if (this.ambienceNight) {
      this.ambienceNight.fade(this.ambienceNight.volume(), 0, 400);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playTheme(night: boolean) {
    if (!this.enabled) return;
    this.ensureInit();
    (night ? this.themeDark : this.themeLight)?.play();
    this.ambienceNight?.fade(this.ambienceNight.volume(), night ? 0.28 : 0.04, 800);
  }

  public playChime() {
    if (!this.enabled) return;
    this.ensureInit();
    this.chime?.play();
  }

  public playDing() {
    if (!this.enabled) return;
    this.ensureInit();
    this.ding?.play();
  }

  public playClick() {
    if (!this.enabled) return;
    this.ensureInit();
    this.click?.play();
  }

  public updateAmbience(night: boolean, nearWaterfall: boolean) {
    if (!this.enabled || !this.initialized) return;
    if (this.ambienceNight) {
      const target = night ? 0.26 : 0.04;
      if (Math.abs(this.ambienceNight.volume() - target) > 0.03) {
        this.ambienceNight.fade(this.ambienceNight.volume(), target, 500);
      }
    }
    if (nearWaterfall && this.waterBloop) {
      const now = performance.now();
      if (now - this.lastWaterPlay > 4500) {
        this.lastWaterPlay = now;
        this.waterBloop.play();
      }
    }
  }
}

export const soundscape = new HimalayanSoundscape();
