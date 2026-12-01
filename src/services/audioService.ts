import { AudioSettings } from '../types/gameState';

class CozyAudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambientTimer: number | null = null;
  private unlocked = false;
  private settings: AudioSettings = {
    muted: false,
    masterVolume: 0.65,
    sfxVolume: 0.8,
    musicVolume: 0.45,
  };

  public unlock(): void {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this.musicGain = this.ctx.createGain();

    this.sfxGain.connect(this.masterGain);
    this.musicGain.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);

    this.unlocked = true;
    this.applySettings(this.settings);
    this.startAmbientLoop();
  }

  public applySettings(next: AudioSettings): void {
    this.settings = next;
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const t = this.ctx.currentTime;
    const master = next.muted ? 0 : next.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, t, 0.05);
    this.sfxGain.gain.setTargetAtTime(next.sfxVolume, t, 0.05);
    this.musicGain.gain.setTargetAtTime(next.musicVolume, t, 0.05);
  }

  private startAmbientLoop(): void {
    if (this.ambientTimer !== null) return;
    // Gentle pentatonic music-box breeze notes every few seconds
    const pentatonic = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    let step = 0;

    this.ambientTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.ctx.state !== 'running' || this.settings.muted) return;
      if (this.settings.musicVolume <= 0.02 || this.settings.masterVolume <= 0.02) return;

      const freq = pentatonic[(step * 2 + (step % 3)) % pentatonic.length];
      step += 1;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 2.5);
    }, 2600);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.16,
    delay = 0,
  ): void {
    if (!this.unlocked) return;
    if (!this.ctx || !this.sfxGain || this.ctx.state !== 'running' || this.settings.muted) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  public playClick(): void {
    this.unlock();
    this.playTone(520, 620, 0.07, 'triangle', 0.1);
  }

  public playChirp(pitchScale = 1.0): void {
    this.unlock();
    const base = 440 * pitchScale * (0.94 + Math.random() * 0.12);
    this.playTone(base, base * 1.28, 0.14, 'sine', 0.16);
    this.playTone(base * 1.15, base * 1.45, 0.11, 'sine', 0.12, 0.09);
  }

  public playFeed(): void {
    this.unlock();
    // Cozy double nibble
    this.playTone(340, 260, 0.08, 'triangle', 0.14, 0);
    this.playTone(380, 290, 0.08, 'triangle', 0.14, 0.12);
    this.playTone(523.25, 659.25, 0.16, 'sine', 0.12, 0.24);
  }

  public playPet(): void {
    this.unlock();
    this.playTone(440, 554, 0.16, 'sine', 0.13, 0);
    this.playTone(554, 659, 0.2, 'sine', 0.13, 0.11);
  }

  public playPlay(): void {
    this.unlock();
    this.playTone(392, 587, 0.12, 'triangle', 0.15, 0);
    this.playTone(587, 784, 0.16, 'sine', 0.15, 0.1);
  }

  public playPlaceObject(): void {
    this.unlock();
    this.playTone(280, 180, 0.09, 'triangle', 0.16, 0);
    this.playTone(440, 520, 0.11, 'sine', 0.1, 0.05);
  }

  public playDiscovery(): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone(f, f * 1.02, 0.28, 'sine', 0.14, idx * 0.08);
    });
  }

  public playCreateCelebration(): void {
    this.unlock();
    const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((f, idx) => {
      this.playTone(f, f, 0.32, 'triangle', 0.15, idx * 0.075);
    });
  }

  public dispose(): void {
    if (this.ambientTimer !== null) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.unlocked = false;
  }
}

export const audioService = new CozyAudioService();
