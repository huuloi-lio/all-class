// Primary background music: uploaded "Chẳng Giống Giáng Sinh" MP3.
// Falls back to the built-in Web Audio Christmas music box if playback fails.
const CUSTOM_MP3_PATH =
  '/assets/aistudio/Chang-Giong-Giang-Sinh-Lu-ft-Willistic-Datfitzx-lyric_-_TachNhac.com_4c22a2f5.mp3';

const NOTE_FREQ: Record<string, number> = {
  G3: 196.0,
  A3: 220.0,
  B3: 246.94,
  C4: 261.63,
  D4: 293.66,
  E4: 329.63,
  F4: 349.23,
  Fs4: 369.99,
  G4: 392.0,
  A4: 440.0,
  B4: 493.88,
  C5: 523.25,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
};

interface MelodyEvent {
  note: string;
  beat: number;
  dur: number;
  bass?: string;
}

const CHRISTMAS_SCORE: MelodyEvent[] = [
  { note: 'G4', beat: 0, dur: 1.4, bass: 'C4' },
  { note: 'A4', beat: 1.5, dur: 0.5 },
  { note: 'G4', beat: 2, dur: 1.0 },
  { note: 'E4', beat: 3, dur: 2.8, bass: 'G3' },
  { note: 'G4', beat: 6, dur: 1.4, bass: 'C4' },
  { note: 'A4', beat: 7.5, dur: 0.5 },
  { note: 'G4', beat: 8, dur: 1.0 },
  { note: 'E4', beat: 9, dur: 2.8, bass: 'G3' },
  { note: 'D5', beat: 12, dur: 1.8, bass: 'B3' },
  { note: 'D5', beat: 14, dur: 0.9 },
  { note: 'B4', beat: 15, dur: 2.8, bass: 'G3' },
  { note: 'C5', beat: 18, dur: 1.8, bass: 'C4' },
  { note: 'C5', beat: 20, dur: 0.9 },
  { note: 'G4', beat: 21, dur: 2.8, bass: 'E4' },
  { note: 'A4', beat: 24, dur: 1.8, bass: 'F4' },
  { note: 'A4', beat: 26, dur: 0.9 },
  { note: 'C5', beat: 27, dur: 1.4 },
  { note: 'B4', beat: 28.5, dur: 0.5 },
  { note: 'A4', beat: 29, dur: 1.0 },
  { note: 'G4', beat: 30, dur: 1.4, bass: 'E4' },
  { note: 'A4', beat: 31.5, dur: 0.5 },
  { note: 'G4', beat: 32, dur: 1.0 },
  { note: 'E4', beat: 33, dur: 2.8, bass: 'C4' },
  { note: 'C5', beat: 54, dur: 2.8, bass: 'C4' },
  { note: 'E5', beat: 57, dur: 2.8, bass: 'G3' },
  { note: 'C4', beat: 66, dur: 4.5, bass: 'C4' },
];

const SCORE_BEATS = 72;
const BEAT_SEC = 0.54;
const TARGET_VOLUME = 0.78;

class ChristmasAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private loopTimer: number | null = null;
  private customAudio: HTMLAudioElement | null = null;
  private customFadeTimer: number | null = null;
  private started = false;
  private primed = false;
  private muted = false;
  private fadingOut = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (!this.noiseBuffer) {
      const length = Math.floor(ctx.sampleRate * 2.5);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.noiseBuffer;
  }

  private ensureCustomAudio(): HTMLAudioElement | null {
    if (!CUSTOM_MP3_PATH || typeof window === 'undefined') return null;
    if (!this.customAudio) {
      this.customAudio = new Audio(CUSTOM_MP3_PATH);
      this.customAudio.loop = true;
      this.customAudio.preload = 'auto';
      this.customAudio.setAttribute('playsinline', '');
      this.customAudio.load();
    }
    return this.customAudio;
  }

  public preload(): void {
    this.ensureCustomAudio();
  }

  // Call synchronously inside the passcode confirm/Enter gesture so browsers
  // authorize immediate MP3 playback when the 3D door finishes opening.
  public prime(): void {
    this.ensureContext();
    const audio = this.ensureCustomAudio();
    if (!audio || this.primed) return;
    this.primed = true;
    audio.muted = true;
    audio.volume = 0;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      void p
        .then(() => {
          if (!this.started) {
            audio.pause();
            audio.currentTime = 0;
          }
          audio.muted = this.muted;
        })
        .catch(() => {
          this.primed = false;
          audio.muted = this.muted;
        });
    }
  }

  // Starts the Christmas MP3 immediately at audible volume right when the door opens.
  public playImmediately(): void {
    this.clearCustomFade();
    this.fadingOut = false;
    const audio = this.ensureCustomAudio();
    if (audio) {
      this.started = true;
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore seek errors before metadata finishes buffering
      }
      audio.muted = this.muted;
      audio.volume = this.muted ? 0 : TARGET_VOLUME;
      void audio.play().catch(() => {
        const retry = () => {
          if (this.fadingOut || this.muted) return;
          audio.muted = false;
          audio.volume = TARGET_VOLUME;
          void audio.play().catch(() => {});
          window.removeEventListener('pointerdown', retry);
          window.removeEventListener('keydown', retry);
        };
        window.addEventListener('pointerdown', retry, { once: true });
        window.addEventListener('keydown', retry, { once: true });
      });
      return;
    }

    this.started = true;
    this.startMusicBox();
  }

  public start(): void {
    if (this.started) {
      if (this.customAudio && this.customAudio.paused && !this.muted) {
        this.customAudio.volume = TARGET_VOLUME;
        void this.customAudio.play().catch(() => {});
      }
      if (this.fadingOut) {
        this.fadeIn(1.2);
      }
      return;
    }
    this.playImmediately();
  }

  private startMusicBox(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.fadeIn();
    this.schedulePhrase();
    this.loopTimer = window.setInterval(() => {
      if (!this.started) return;
      this.schedulePhrase();
    }, SCORE_BEATS * BEAT_SEC * 1000);
  }

  private schedulePhrase(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime + 0.08;
    for (const ev of CHRISTMAS_SCORE) {
      const freq = NOTE_FREQ[ev.note];
      if (!freq) continue;
      const startTime = now + ev.beat * BEAT_SEC;
      const duration = Math.max(0.45, ev.dur * BEAT_SEC * 1.45);
      this.playCelestaTone(ctx, master, freq, startTime, duration, 0.24);
      this.playCelestaTone(ctx, master, freq * 2, startTime, duration * 0.72, 0.06);
      if (ev.bass) {
        const bassFreq = NOTE_FREQ[ev.bass];
        if (bassFreq) {
          this.playWarmPad(ctx, master, bassFreq, startTime, duration * 2.1, 0.11);
        }
      }
    }
  }

  private playCelestaTone(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peak: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.06);
  }

  private playWarmPad(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peak: number,
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.1);
  }

  private clearCustomFade(): void {
    if (this.customFadeTimer !== null) {
      window.clearInterval(this.customFadeTimer);
      this.customFadeTimer = null;
    }
  }

  private fadeInCustom(durationSec = 2.0): void {
    if (!this.customAudio) return;
    this.clearCustomFade();
    this.fadingOut = false;
    const startVol = this.customAudio.volume;
    const steps = 32;
    let count = 0;
    this.customFadeTimer = window.setInterval(() => {
      if (!this.customAudio || this.fadingOut) {
        this.clearCustomFade();
        return;
      }
      count += 1;
      const ratio = Math.min(1, count / steps);
      this.customAudio.volume = this.muted
        ? 0
        : startVol + (TARGET_VOLUME - startVol) * ratio;
      if (count >= steps) {
        this.clearCustomFade();
      }
    }, (durationSec * 1000) / steps);
  }

  public fadeIn(durationSec = 2.6): void {
    this.fadingOut = false;
    if (this.customAudio) {
      this.fadeInCustom(durationSec);
      return;
    }
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master || this.muted) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.exponentialRampToValueAtTime(TARGET_VOLUME, now + durationSec);
  }

  public fadeOut(durationSec = 4.5): void {
    this.fadingOut = true;
    if (this.customAudio) {
      this.clearCustomFade();
      const startVol = this.customAudio.volume;
      const steps = 40;
      let count = 0;
      this.customFadeTimer = window.setInterval(() => {
        count += 1;
        if (!this.customAudio || !this.fadingOut) {
          this.clearCustomFade();
          return;
        }
        this.customAudio.volume = Math.max(0, startVol * (1 - count / steps));
        if (count >= steps) {
          this.clearCustomFade();
        }
      }, (durationSec * 1000) / steps);
      return;
    }
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
    master.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.customAudio) {
      this.customAudio.muted = muted;
      if (!muted && !this.fadingOut && this.customAudio.volume < 0.05) {
        this.customAudio.volume = TARGET_VOLUME;
      }
      return;
    }
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    const target = muted || this.fadingOut ? 0.0001 : TARGET_VOLUME;
    this.masterGain.gain.exponentialRampToValueAtTime(target, now + 0.35);
  }

  public isMuted(): boolean {
    return this.muted;
  }

  // ===================== SOUND EFFECTS (FOLEY) =====================

  // Crisp glassy musical click when pressing a digit 0–9
  public playDigitPress(digit: string): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = Number.parseInt(digit, 10);
    const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66, 1318.51];
    const baseFreq = scale[Number.isNaN(idx) ? 0 : idx % scale.length];

    // Soft glass tap body
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.09);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    // Subtle crisp tactile transient click
    const click = ctx.createBufferSource();
    click.buffer = this.getNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2400, now);
    hp.Q.setValueAtTime(2.5, now);
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.055, now);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);
    click.connect(hp);
    hp.connect(clickGain);
    clickGain.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.03);
  }

  // Softer muted downward tap when deleting a digit
  public playDeletePress(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(360, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.085);
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Gentle double low buzz for wrong passcode
  public playErrorTone(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.14].forEach((offset, i) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(i === 0 ? 195 : 158, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.075, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.18);
    });
  }

  // Sparkling confirmation chord when passcode is accepted
  public playUnlockSuccess(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.095, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.85);
    });
  }

  // Soft winter atmospheric breath as the 3D doorway appears
  public playDoorAppear(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(640, now + 0.85);
    filter.Q.setValueAtTime(1.1, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.1);
  }

  // Shimmering fairy glide + subtle brass jingle as the golden key flies in
  public playKeyGlide(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sparkles = [1046.5, 1318.51, 1567.98, 1975.53];
    sparkles.forEach((freq, i) => {
      const t = now + i * 0.24;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.038, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  // Realistic metallic brass clink when the key slides into the keyhole
  public playKeyInsert(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Two sharp resonant metallic pings close together
    [
      { t: 0, f: 1850, dur: 0.09, amp: 0.1 },
      { t: 0.075, f: 2420, dur: 0.11, amp: 0.09 },
      { t: 0.12, f: 1480, dur: 0.07, amp: 0.08 },
    ].forEach((hit) => {
      const start = now + hit.t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(hit.f, start);
      osc.frequency.exponentialRampToValueAtTime(hit.f * 0.78, start + hit.dur);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(hit.amp, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + hit.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + hit.dur + 0.02);
    });

    // Short metallic scrape
    const scrape = ctx.createBufferSource();
    scrape.buffer = this.getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, now);
    bp.Q.setValueAtTime(5.0, now);
    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.085, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    scrape.connect(bp);
    bp.connect(sg);
    sg.connect(ctx.destination);
    scrape.start(now);
    scrape.stop(now + 0.18);
  }

  // Crisp mechanical lock tumbler turn + heavy bolt snap open
  public playKeyTurnUnlock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Tumbler grinding click-clack
    [0, 0.18, 0.34].forEach((offset, idx) => {
      const t = now + offset;
      const n = ctx.createBufferSource();
      n.buffer = this.getNoiseBuffer(ctx);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 2 ? 1200 : 2100 + idx * 450, t);
      bp.Q.setValueAtTime(3.2, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(idx === 2 ? 0.16 : 0.1, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + (idx === 2 ? 0.13 : 0.065));
      n.connect(bp);
      bp.connect(g);
      g.connect(ctx.destination);
      n.start(t);
      n.stop(t + 0.15);

      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(idx === 2 ? 260 : 420, t);
      thump.frequency.exponentialRampToValueAtTime(idx === 2 ? 95 : 180, t + 0.09);
      tg.gain.setValueAtTime(idx === 2 ? 0.16 : 0.09, t);
      tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      thump.connect(tg);
      tg.connect(ctx.destination);
      thump.start(t);
      thump.stop(t + 0.11);
    });
  }

  // Magical golden chime burst when lock dissolves into sparks
  public playUnlockChime(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.095, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.05);
    });
  }

  // Authentic heavy wooden door creak layered with a warm golden radiance chord
  public playDoorOpenCreak(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Subtle low-pitched wood hinge creak
    const creakOsc = ctx.createOscillator();
    const creakFilter = ctx.createBiquadFilter();
    const creakGain = ctx.createGain();
    creakOsc.type = 'sawtooth';
    creakOsc.frequency.setValueAtTime(118, now);
    creakOsc.frequency.linearRampToValueAtTime(142, now + 0.45);
    creakOsc.frequency.linearRampToValueAtTime(104, now + 1.05);
    creakOsc.frequency.linearRampToValueAtTime(126, now + 1.6);

    creakFilter.type = 'bandpass';
    creakFilter.frequency.setValueAtTime(420, now);
    creakFilter.frequency.linearRampToValueAtTime(680, now + 0.8);
    creakFilter.frequency.linearRampToValueAtTime(340, now + 1.7);
    creakFilter.Q.setValueAtTime(6.0, now);

    creakGain.gain.setValueAtTime(0.0001, now);
    creakGain.gain.linearRampToValueAtTime(0.065, now + 0.14);
    creakGain.gain.linearRampToValueAtTime(0.04, now + 0.75);
    creakGain.gain.linearRampToValueAtTime(0.06, now + 1.15);
    creakGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    creakOsc.connect(creakFilter);
    creakFilter.connect(creakGain);
    creakGain.connect(ctx.destination);
    creakOsc.start(now);
    creakOsc.stop(now + 1.9);

    // 2. Radiant warm golden chord swelling out of the open doorway
    const chord = [261.63, 329.63, 392.0, 493.88, 523.25];
    chord.forEach((freq, idx) => {
      const t = now + 0.15 + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.042, t + 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 2.9);
    });
  }

  // Lush light/wind rush whoosh as camera flies through the golden portal
  public playPortalWhoosh(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(220, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 1.15);
    filter.frequency.exponentialRampToValueAtTime(420, now + 2.0);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.85);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 2.15);
  }

  // Delicate high twinkle when the star & THẢO ANH appear at tree top
  public playStarSparkle(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [1318.51, 1760.0, 2093.0].forEach((freq, i) => {
      const t = now + i * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }

  // Subtle warm shimmer swell when finale zoom-out begins
  public playFinaleSwell(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 523.25, 659.25].forEach((freq, i) => {
      const t = now + i * 0.15;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.028, t + 1.0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 3.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 3.3);
    });
  }
}

export const audioEngine = new ChristmasAudioEngine();
