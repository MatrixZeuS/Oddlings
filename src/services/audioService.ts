/**
 * Original, fully synthesized audio using the Web Audio API.
 * Nothing plays until `unlock()` is called from a user gesture.
 */
type Bus = 'music' | 'ambience' | 'sfx';

class AudioService {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private buses!: Record<Bus, GainNode>;
  private noise!: AudioBuffer;
  private waterGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private delay!: DelayNode;
  private musicTimer: number | null = null;
  private birdTimer: number | null = null;
  private volumes = { master: 0.8, music: 0.45, ambience: 0.6, sfx: 0.8 };
  private muted = false;
  private suspendedByVisibility = false;
  private lastStep = 0;

  dispose(): void {
    if (this.musicTimer) window.clearTimeout(this.musicTimer);
    if (this.birdTimer) window.clearTimeout(this.birdTimer);
    void this.ctx?.close();
    this.ctx = null;
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);
    this.buses = { music: ctx.createGain(), ambience: ctx.createGain(), sfx: ctx.createGain() };
    for (const b of Object.values(this.buses)) b.connect(this.master);
    // shared echo for music & sparkles
    this.delay = ctx.createDelay(1);
    this.delay.delayTime.value = 0.32;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const delayOut = ctx.createGain();
    delayOut.gain.value = 0.35;
    this.delay.connect(fb).connect(this.delay);
    this.delay.connect(delayOut).connect(this.master);
    // noise buffer
    const len = ctx.sampleRate * 2;
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02; // brown-ish
      d[i] = white * 0.5 + last * 3;
    }
    this.applyVolumes();
    this.startAmbience();
    this.startMusic();
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden && this.ctx.state === 'running') {
        this.suspendedByVisibility = true;
        void this.ctx.suspend();
      } else if (!document.hidden && this.suspendedByVisibility) {
        this.suspendedByVisibility = false;
        void this.ctx.resume();
      }
    });
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    this.applyVolumes();
    return this.muted;
  }

  setVolumes(v: Partial<typeof this.volumes>): void {
    this.volumes = { ...this.volumes, ...v };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, t, 0.1);
    this.buses.music.gain.setTargetAtTime(this.volumes.music * 0.5, t, 0.1);
    this.buses.ambience.gain.setTargetAtTime(this.volumes.ambience * 0.7, t, 0.1);
    this.buses.sfx.gain.setTargetAtTime(this.volumes.sfx, t, 0.1);
  }

  private noiseSource(loop = false): AudioBufferSourceNode {
    const src = this.ctx!.createBufferSource();
    src.buffer = this.noise;
    src.loop = loop;
    return src;
  }

  // ───────────────────────────── Ambience ─────────────────────────────
  private startAmbience(): void {
    const ctx = this.ctx!;
    // wind
    const wind = this.noiseSource(true);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.12;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(this.windGain.gain);
    wind.connect(lp).connect(this.windGain).connect(this.buses.ambience);
    wind.start();
    lfo.start();
    // water
    const water = this.noiseSource(true);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 0.7;
    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0;
    const wl = ctx.createOscillator();
    wl.frequency.value = 0.6;
    const wlg = ctx.createGain();
    wlg.gain.value = 300;
    wl.connect(wlg).connect(bp.frequency);
    water.connect(bp).connect(this.waterGain).connect(this.buses.ambience);
    water.start(0, 0.7);
    wl.start();
    const scheduleBird = () => {
      this.birdTimer = window.setTimeout(() => {
        this.bird();
        scheduleBird();
      }, 2500 + Math.random() * 7000);
    };
    scheduleBird();
  }

  setWater(level: number): void {
    if (!this.ctx || !this.waterGain) return;
    this.waterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.16, this.ctx.currentTime, 0.4);
  }

  setHush(amount: number): void {
    // quiets wind & music during cinematic focus moments
    if (!this.ctx || !this.windGain) return;
    const t = this.ctx.currentTime;
    this.buses.music.gain.setTargetAtTime(this.volumes.music * 0.5 * (1 - amount * 0.85), t, 0.6);
    this.buses.ambience.gain.setTargetAtTime(this.volumes.ambience * 0.7 * (1 - amount * 0.6), t, 0.6);
  }

  private bird(): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const base = 2200 + Math.random() * 1600;
    const notes = 2 + Math.floor(Math.random() * 4);
    let t = ctx.currentTime + 0.02;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.random() * 1.6 - 0.8;
    pan.connect(this.buses.ambience);
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      const f = base * (0.9 + Math.random() * 0.3);
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * (1.2 + Math.random() * 0.4), t + 0.06);
      o.frequency.exponentialRampToValueAtTime(f * 0.85, t + 0.11);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.035, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(g).connect(pan);
      o.start(t);
      o.stop(t + 0.14);
      t += 0.12 + Math.random() * 0.08;
    }
  }

  // ───────────────────────────── Music ─────────────────────────────
  private startMusic(): void {
    // gentle generative pentatonic pad & plucks (original)
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ];
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    let i = 0;
    const step = () => {
      if (this.ready) {
        const chord = chords[i % chords.length];
        this.pad(chord, 8.5);
        const plucks = 3 + Math.floor(Math.random() * 4);
        for (let p = 0; p < plucks; p++) {
          const delay = 0.6 + p * (1.2 + Math.random() * 0.8);
          const note = scale[Math.floor(Math.random() * scale.length)] * (Math.random() < 0.3 ? 0.5 : 1);
          window.setTimeout(() => this.pluck(note, 0.05, 'music'), delay * 1000);
        }
      }
      i++;
      this.musicTimer = window.setTimeout(step, 8000);
    };
    step();
  }

  private pad(freqs: number[], dur: number): void {
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + 2.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    lp.connect(g).connect(this.buses.music);
    for (const f of freqs) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f / 2;
        o.detune.value = det;
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 0.1);
      }
    }
  }

  private pluck(freq: number, vol: number, bus: Bus = 'sfx', when = 0): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o2.type = 'triangle';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2.01;
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.buses[bus]);
    g.connect(this.delay);
    o.start(t);
    o2.start(t);
    o.stop(t + 1.3);
    o2.stop(t + 1.3);
  }

  private noiseBurst(opts: { freq: number; q?: number; type?: BiquadFilterType; dur: number; vol: number; when?: number; pan?: number }): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + (opts.when ?? 0);
    const src = this.noiseSource();
    const f = ctx.createBiquadFilter();
    f.type = opts.type ?? 'bandpass';
    f.frequency.value = opts.freq;
    f.Q.value = opts.q ?? 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(opts.vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + opts.dur);
    const p = ctx.createStereoPanner();
    p.pan.value = opts.pan ?? 0;
    src.connect(f).connect(g).connect(p).connect(this.buses.sfx);
    src.start(t, Math.random() * 1.5);
    src.stop(t + opts.dur + 0.05);
  }

  // ───────────────────────────── SFX ─────────────────────────────
  footstep(soft = 1): void {
    const now = performance.now();
    if (now - this.lastStep < 140) return;
    this.lastStep = now;
    this.noiseBurst({ freq: 700 + Math.random() * 500, q: 0.8, dur: 0.07, vol: 0.05 * soft, pan: Math.random() * 0.4 - 0.2 });
  }

  /** A small creature vocalisation. `pitch` ~ 0.8–1.4, mood changes contour. */
  chirp(pitch = 1, mood: 'happy' | 'curious' | 'sleepy' | 'surprised' | 'hello' = 'happy'): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime + 0.01;
    const base = 620 * pitch;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const vib = ctx.createOscillator();
    const vg = ctx.createGain();
    vib.frequency.value = 18;
    vg.gain.value = base * 0.04;
    vib.connect(vg).connect(o.frequency);
    o.type = 'sine';
    const contour: Record<string, [number, number, number]> = {
      happy: [1, 1.5, 1.25], curious: [0.9, 1.0, 1.45], sleepy: [1.1, 0.8, 0.6], surprised: [1.2, 1.9, 1.7], hello: [1, 1.35, 0.95],
    };
    const [a, b, c] = contour[mood];
    const dur = mood === 'sleepy' ? 0.5 : 0.26;
    o.frequency.setValueAtTime(base * a, t);
    o.frequency.exponentialRampToValueAtTime(base * b, t + dur * 0.4);
    o.frequency.exponentialRampToValueAtTime(base * c, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
    o.connect(g).connect(this.buses.sfx);
    o.start(t);
    vib.start(t);
    o.stop(t + dur + 0.1);
    vib.stop(t + dur + 0.1);
  }

  eggTremble(intensity = 1): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      this.noiseBurst({ freq: 180 + Math.random() * 120, q: 2, dur: 0.06, vol: 0.12 * intensity, when: i * 0.055 });
    }
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(70, t);
    o.frequency.linearRampToValueAtTime(55, t + 0.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12 * intensity, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(this.buses.sfx);
    o.start(t);
    o.stop(t + 0.3);
  }

  eggCrack(intensity = 1): void {
    this.noiseBurst({ freq: 3200 + Math.random() * 1800, q: 1.5, type: 'highpass', dur: 0.05, vol: 0.22 * intensity });
    this.noiseBurst({ freq: 1800 + Math.random() * 800, q: 3, dur: 0.035, vol: 0.12 * intensity, when: 0.03 });
  }

  /** Rising shimmer while light leaks through the cracks. */
  eggGlowRise(seconds = 1.5): void {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(330, t);
    o.frequency.exponentialRampToValueAtTime(990, t + seconds);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.05, t + seconds * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + seconds + 0.2);
    o.connect(g).connect(this.buses.sfx);
    g.connect(this.delay);
    o.start(t);
    o.stop(t + seconds + 0.3);
  }

  hatchBurst(): void {
    this.noiseBurst({ freq: 2400, q: 0.6, dur: 0.35, vol: 0.25 });
    this.noiseBurst({ freq: 600, q: 0.8, dur: 0.25, vol: 0.18 });
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, i) => this.pluck(n, 0.09, 'sfx', 0.1 + i * 0.09));
  }

  discovery(): void {
    [587.33, 739.99, 880, 1174.66].forEach((n, i) => this.pluck(n, 0.07, 'sfx', i * 0.11));
  }

  pickup(): void {
    this.pluck(1318.5, 0.08);
    this.pluck(1760, 0.06, 'sfx', 0.07);
  }

  chapter(): void {
    [392, 493.88, 587.33, 783.99, 987.77].forEach((n, i) => this.pluck(n, 0.075, 'sfx', i * 0.16));
  }

  ui(): void {
    this.pluck(880, 0.03);
  }

  place(): void {
    this.noiseBurst({ freq: 400, q: 1, dur: 0.12, vol: 0.12 });
    this.pluck(659.25, 0.05, 'sfx', 0.04);
  }

  eat(): void {
    for (let i = 0; i < 3; i++) this.noiseBurst({ freq: 1500 + Math.random() * 600, q: 4, dur: 0.05, vol: 0.08, when: i * 0.14 });
  }

  denied(): void {
    this.pluck(330, 0.05);
    this.pluck(311, 0.05, 'sfx', 0.12);
  }
}

export const audio = new AudioService();
