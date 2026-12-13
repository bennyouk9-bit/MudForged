const MUTE_KEY = 'mudforged_muted_v1';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private outputNode: AudioNode | null = null;
  private muted: boolean = false;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  private ensureContext(): { ctx: AudioContext; dest: AudioNode } | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const masterGain = this.ctx.createGain();
        masterGain.gain.value = 130.0;

        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -0.8;
        compressor.knee.value = 3;
        compressor.ratio.value = 12;
        compressor.attack.value = 0.001;
        compressor.release.value = 0.05;

        const makeupGain = this.ctx.createGain();
        makeupGain.gain.value = 2.0;

        masterGain.connect(compressor);
        compressor.connect(makeupGain);
        makeupGain.connect(this.ctx.destination);
        this.outputNode = masterGain;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.ctx || !this.outputNode) return null;
    return { ctx: this.ctx, dest: this.outputNode };
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    try {
      localStorage.setItem(MUTE_KEY, String(val));
    } catch {
      // Ignore storage error
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public playCollect(tier: 'small' | 'rich' | 'golden', combo: number): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const baseFreq = tier === 'golden' ? 520 : tier === 'rich' ? 370 : 270;
    const pitchBoost = Math.min(combo, 12) * 18;

    osc.type = tier === 'golden' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime((baseFreq + pitchBoost) * 1.65, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(tier === 'golden' ? 0.24 : 0.18, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.16);

    if (tier === 'golden') {
      const sparkle = ctx.createOscillator();
      const sGain = ctx.createGain();
      sparkle.type = 'sine';
      sparkle.frequency.setValueAtTime(880, now + 0.05);
      sparkle.frequency.exponentialRampToValueAtTime(1320, now + 0.22);
      sGain.gain.setValueAtTime(0.001, now + 0.05);
      sGain.gain.linearRampToValueAtTime(0.16, now + 0.07);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      sparkle.connect(sGain);
      sGain.connect(dest);
      sparkle.start(now + 0.05);
      sparkle.stop(now + 0.25);
    }
  }

  public playMeleeSwing(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.12);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playPanSwing(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    // Cast-iron frying pan clang + whoosh
    const swing = ctx.createOscillator();
    const sGain = ctx.createGain();
    swing.type = 'triangle';
    swing.frequency.setValueAtTime(240, now);
    swing.frequency.exponentialRampToValueAtTime(95, now + 0.12);
    sGain.gain.setValueAtTime(0.22, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    swing.connect(sGain);
    sGain.connect(dest);
    swing.start(now);
    swing.stop(now + 0.14);

    const clang = ctx.createOscillator();
    const cGain = ctx.createGain();
    clang.type = 'square';
    clang.frequency.setValueAtTime(680, now + 0.02);
    clang.frequency.exponentialRampToValueAtTime(510, now + 0.16);
    cGain.gain.setValueAtTime(0.14, now + 0.02);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    clang.connect(cGain);
    cGain.connect(dest);
    clang.start(now + 0.02);
    clang.stop(now + 0.18);
  }

  public playEggThrow(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.07);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playChargeStart(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 1.85);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 1.85);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.25);
    gain.gain.linearRampToValueAtTime(0.22, now + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.98);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 2.0);
  }

  public playOrbBlast(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const sub = ctx.createOscillator();
    const sGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(340, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.36);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.35);

    sGain.gain.setValueAtTime(0.32, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    sub.connect(filter);
    filter.connect(sGain);
    sGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.4);

    const zap = ctx.createOscillator();
    const zGain = ctx.createGain();
    zap.type = 'triangle';
    zap.frequency.setValueAtTime(920, now);
    zap.frequency.exponentialRampToValueAtTime(240, now + 0.22);
    zGain.gain.setValueAtTime(0.2, now);
    zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    zap.connect(zGain);
    zGain.connect(dest);
    zap.start(now);
    zap.stop(now + 0.25);
  }

  public playDash(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSlam(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.3);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(120, now + 0.28);

    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.33);
  }

  public playZap(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(185, now + 0.1);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playCrush(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.12);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playHit(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.linearRampToValueAtTime(52, now + 0.19);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playEvolve(stage: number): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const notes = [293.66, 369.99, 440, 587.33 + stage * 22];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.065;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playVictory(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33, 783.99, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.085;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.45);
    });
  }

  public playGameOver(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const notes = [246.94, 220, 174.61, 130.81];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.13;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 500;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playShoot(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.09);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playGatlingShot(stage: number): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = stage >= 9 ? 'sawtooth' : 'square';
    const base = 420 + (stage - 5) * 45 + (Math.random() - 0.5) * 40;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.055);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playSniperShot(stage: number, isCrit: boolean): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    // Punchy high-caliber crack
    const crack = ctx.createOscillator();
    const cGain = ctx.createGain();
    crack.type = 'sawtooth';
    crack.frequency.setValueAtTime(stage >= 7 ? 1150 : 920, now);
    crack.frequency.exponentialRampToValueAtTime(68, now + 0.16);
    cGain.gain.setValueAtTime(isCrit ? 0.28 : 0.22, now);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    crack.connect(cGain);
    cGain.connect(dest);
    crack.start(now);
    crack.stop(now + 0.19);

    // Metallic rail/chamber ping
    const ping = ctx.createOscillator();
    const pGain = ctx.createGain();
    ping.type = 'triangle';
    ping.frequency.setValueAtTime(isCrit ? 1760 : 1240, now + 0.01);
    ping.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    pGain.gain.setValueAtTime(isCrit ? 0.16 : 0.1, now + 0.01);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    ping.connect(pGain);
    pGain.connect(dest);
    ping.start(now + 0.01);
    ping.stop(now + 0.16);
  }

  public playRailgunShot(charged: boolean): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const beam = ctx.createOscillator();
    const bGain = ctx.createGain();
    beam.type = 'sawtooth';
    beam.frequency.setValueAtTime(charged ? 1560 : 1080, now);
    beam.frequency.exponentialRampToValueAtTime(charged ? 85 : 130, now + (charged ? 0.34 : 0.2));

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(charged ? 3200 : 2100, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + (charged ? 0.32 : 0.19));

    bGain.gain.setValueAtTime(charged ? 0.34 : 0.24, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + (charged ? 0.36 : 0.22));

    beam.connect(filter);
    filter.connect(bGain);
    bGain.connect(dest);
    beam.start(now);
    beam.stop(now + (charged ? 0.37 : 0.23));

    const zap = ctx.createOscillator();
    const zGain = ctx.createGain();
    zap.type = 'square';
    zap.frequency.setValueAtTime(charged ? 2200 : 1500, now);
    zap.frequency.exponentialRampToValueAtTime(310, now + 0.16);
    zGain.gain.setValueAtTime(charged ? 0.16 : 0.1, now);
    zGain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    zap.connect(zGain);
    zGain.connect(dest);
    zap.start(now);
    zap.stop(now + 0.18);
  }

  public playEasterEgg(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const notes = [261.63, 311.13, 392.0, 523.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.11;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.22, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }

  public playEvilAppear(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;
    const notes = [196.0, 185.0, 146.83, 110.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const start = now + idx * 0.095;
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, start);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(760, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.24, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  public playBrainWave(): void {
    const audio = this.ensureContext();
    if (!audio) return;
    const { ctx, dest } = audio;
    const now = ctx.currentTime;

    const carrier = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(520, now);
    carrier.frequency.exponentialRampToValueAtTime(980, now + 0.08);
    carrier.frequency.exponentialRampToValueAtTime(340, now + 0.28);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(28, now);
    lfoGain.gain.setValueAtTime(55, now);

    lfo.connect(lfoGain);
    lfoGain.connect(carrier.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);

    carrier.connect(gain);
    gain.connect(dest);
    carrier.start(now);
    lfo.start(now);
    carrier.stop(now + 0.3);
    lfo.stop(now + 0.3);

    const shimmer = ctx.createOscillator();
    const sGain = ctx.createGain();
    shimmer.type = 'triangle';
    shimmer.frequency.setValueAtTime(780, now);
    shimmer.frequency.exponentialRampToValueAtTime(1420, now + 0.2);
    sGain.gain.setValueAtTime(0.14, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    shimmer.connect(sGain);
    sGain.connect(dest);
    shimmer.start(now);
    shimmer.stop(now + 0.23);
  }
}

export const soundEngine = new SoundEngine();
