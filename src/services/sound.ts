class SoundService {
  private ctx: AudioContext | null = null;
  private bgmVolume = 0.25;
  private sfxVolume = 0.5;
  private muted = false;
  private bgmInterval: number | null = null;
  private currentTrack: 'none' | 'home' | 'stage' | 'boss' = 'none';
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  configure(opts: { bgmVolume: number; sfxVolume: number; muted: boolean }) {
    this.bgmVolume = opts.bgmVolume;
    this.sfxVolume = opts.sfxVolume;
    this.muted = opts.muted;
    if (this.muted || this.bgmVolume <= 0) {
      this.stopBgmTimer();
    } else if (this.currentTrack !== 'none' && !this.bgmInterval) {
      this.startBgmLoop(this.currentTrack);
    }
  }

  private tone(freq: number, duration: number, type: OscillatorType, vol: number, slideTo?: number) {
    if (this.muted || vol <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playJump() {
    this.tone(320, 0.14, 'square', this.sfxVolume * 0.14, 660);
  }

  playCoin() {
    this.tone(988, 0.07, 'square', this.sfxVolume * 0.12);
    setTimeout(() => this.tone(1319, 0.12, 'square', this.sfxVolume * 0.12), 55);
  }

  playAttack() {
    this.tone(520, 0.09, 'sawtooth', this.sfxVolume * 0.12, 180);
  }

  playEnemyDefeat() {
    this.tone(240, 0.08, 'square', this.sfxVolume * 0.14, 480);
    setTimeout(() => this.tone(620, 0.1, 'triangle', this.sfxVolume * 0.16), 60);
  }

  playHit() {
    this.tone(180, 0.2, 'sawtooth', this.sfxVolume * 0.18, 70);
  }

  playCheckpoint() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.1, 'triangle', this.sfxVolume * 0.15), i * 65));
  }

  playCorrect() {
    const notes = [523, 659, 784];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.13, 'square', this.sfxVolume * 0.11), i * 80));
  }

  playWrong() {
    this.tone(260, 0.18, 'sawtooth', this.sfxVolume * 0.13, 190);
    setTimeout(() => this.tone(180, 0.26, 'sawtooth', this.sfxVolume * 0.13, 120), 150);
  }

  playRevive() {
    const notes = [440, 554, 659, 880, 1108];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.14, 'triangle', this.sfxVolume * 0.16), i * 70));
  }

  playBossAppear() {
    const notes = [220, 207, 196, 165];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, 0.18, 'sawtooth', this.sfxVolume * 0.13), i * 140));
  }

  playVictory() {
    const notes = [523, 659, 784, 659, 1046];
    notes.forEach((n, i) => setTimeout(() => this.tone(n, i === 4 ? 0.35 : 0.12, 'square', this.sfxVolume * 0.11), i * 110));
  }

  playClick() {
    this.tone(680, 0.04, 'triangle', this.sfxVolume * 0.08);
  }

  setBgm(track: 'none' | 'home' | 'stage' | 'boss') {
    if (this.currentTrack === track && (this.bgmInterval || track === 'none')) return;
    this.currentTrack = track;
    this.stopBgmTimer();
    if (track !== 'none' && !this.muted && this.bgmVolume > 0) {
      this.startBgmLoop(track);
    }
  }

  private stopBgmTimer() {
    if (this.bgmInterval !== null) {
      window.clearInterval(this.bgmInterval);
      this.bgmInterval = null;
    }
  }

  private startBgmLoop(track: 'home' | 'stage' | 'boss') {
    const patterns: Record<'home' | 'stage' | 'boss', number[]> = {
      home: [523, 0, 659, 0, 784, 0, 659, 587, 523, 0, 392, 0, 440, 0, 523, 0],
      stage: [392, 523, 659, 523, 440, 587, 659, 0, 392, 523, 784, 659, 587, 0, 523, 0],
      boss: [220, 261, 220, 311, 293, 261, 220, 0, 196, 233, 261, 311, 293, 233, 220, 0],
    };
    const tempo = track === 'boss' ? 190 : track === 'stage' ? 210 : 280;
    const notes = patterns[track];
    this.step = 0;

    this.bgmInterval = window.setInterval(() => {
      if (this.muted || this.bgmVolume <= 0) return;
      if (this.ctx?.state !== 'running') return;
      const freq = notes[this.step % notes.length];
      if (freq > 0) {
        this.tone(freq, tempo / 1200, track === 'boss' ? 'sawtooth' : 'triangle', this.bgmVolume * 0.08);
      }
      this.step++;
    }, tempo);
  }
}

export const soundService = new SoundService();
