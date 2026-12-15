/**
 * La música del Wrapped: un loop de pop suave (96 bpm, La menor) que se
 * genera en el propio móvil con la Web Audio API. No descarga nada ni
 * usa canciones de nadie. Tiene que empezar con un toque (lo exige el
 * navegador), por eso arranca con el botón «Empezar».
 */

const BPM = 96;
const STEP = 60 / BPM / 4; // una semicorchea
const STEPS_PER_BAR = 16;
const LOOKAHEAD = 0.25; // segundos que se programan por adelantado
const VOLUME = 0.2;

// Am7 → Fmaj7 → Cmaj7 → G6, con las voces cerca unas de otras.
const CHORDS: { pad: number[]; bass: number }[] = [
  { pad: [57, 60, 64, 67], bass: 45 },
  { pad: [57, 60, 64, 65], bass: 41 },
  { pad: [55, 59, 60, 64], bass: 48 },
  { pad: [55, 59, 62, 64], bass: 43 },
];
const ARP = [0, 1, 2, 3, 2, 3, 1, 2];

const freq = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

type AudioContextClass = typeof AudioContext;

function audioContextClass(): AudioContextClass | null {
  if (typeof window === "undefined") return null;
  const w = window as Window & { webkitAudioContext?: AudioContextClass };
  return window.AudioContext ?? w.webkitAudioContext ?? null;
}

export class Soundtrack {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private delay: DelayNode | null = null;
  private noise: AudioBuffer | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private muted = false;

  /** ¿Se puede tocar música en este navegador? */
  static supported(): boolean {
    return audioContextClass() !== null;
  }

  /** Empieza (o sigue). Llamar desde un toque del usuario. */
  start(muted: boolean): void {
    this.muted = muted;
    const Ctx = audioContextClass();
    if (!Ctx) return;
    if (!this.ctx) {
      const ctx = new Ctx();
      this.ctx = ctx;

      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 4;
      compressor.connect(ctx.destination);

      this.master = ctx.createGain();
      this.master.gain.value = 0;
      this.master.connect(compressor);

      // Eco del arpegio (corchea con puntillo).
      this.delay = ctx.createDelay(1);
      this.delay.delayTime.value = STEP * 3;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.32;
      const wet = ctx.createGain();
      wet.gain.value = 0.35;
      this.delay.connect(feedback);
      feedback.connect(this.delay);
      this.delay.connect(wet);
      wet.connect(this.master);

      this.noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

      this.nextTime = ctx.currentTime + 0.1;
      this.step = 0;
      this.timer = window.setInterval(() => this.schedule(), 60);
    }
    void this.ctx.resume();
    this.fadeTo(this.muted ? 0 : VOLUME, 1.2);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.fadeTo(muted ? 0 : VOLUME, 0.4);
  }

  /** Para un momento (pestaña en segundo plano). */
  suspend(): void {
    void this.ctx?.suspend();
  }

  resume(): void {
    void this.ctx?.resume();
  }

  /** Se acaba: baja el volumen y lo cierra todo. */
  stop(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.fadeTo(0, 0.5);
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
    this.ctx = null;
    window.setTimeout(() => void ctx.close(), 700);
  }

  private fadeTo(value: number, seconds: number): void {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    const gain = this.master.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(value, now + seconds);
  }

  private schedule(): void {
    if (!this.ctx) return;
    while (this.nextTime < this.ctx.currentTime + LOOKAHEAD) {
      this.playStep(this.step, this.nextTime);
      this.nextTime += STEP;
      this.step = (this.step + 1) % (STEPS_PER_BAR * CHORDS.length);
    }
  }

  private playStep(step: number, time: number): void {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const beat = step % STEPS_PER_BAR;
    const chord = CHORDS[bar]!;

    if (beat === 0) {
      for (const note of chord.pad) this.pad(freq(note), time, STEP * STEPS_PER_BAR);
    }
    if (beat === 0 || beat === 7 || beat === 10) this.bass(freq(chord.bass), time);
    if (beat % 2 === 0) {
      const note = chord.pad[ARP[(beat / 2) % ARP.length]!]! + 12;
      this.pluck(freq(note), time);
    }
    if (beat === 0 || beat === 8) this.kick(time);
    if (beat === 4 || beat === 12) this.clap(time);
    if (beat % 4 === 2) this.hat(time, 0.05);
    if (beat % 2 === 1) this.hat(time, 0.018);
  }

  private envelope(time: number, peak: number, attack: number, release: number): GainNode {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(peak, time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + attack + release);
    return g;
  }

  private pad(hz: number, time: number, length: number): void {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    const g = this.envelope(time, 0.05, 0.5, length);
    filter.connect(g);
    g.connect(this.master!);
    for (const detune of [-7, 7]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = hz;
      osc.detune.value = detune;
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + length + 0.6);
    }
  }

  private pluck(hz: number, time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.value = hz;
    const g = this.envelope(time, 0.09, 0.005, 0.35);
    osc.connect(g);
    g.connect(this.master!);
    g.connect(this.delay!);
    osc.start(time);
    osc.stop(time + 0.45);
  }

  private bass(hz: number, time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = hz;
    const g = this.envelope(time, 0.32, 0.01, 0.5);
    osc.connect(g);
    g.connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.6);
  }

  private kick(time: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(130, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.18);
    const g = this.envelope(time, 0.55, 0.003, 0.28);
    osc.connect(g);
    g.connect(this.master!);
    osc.start(time);
    osc.stop(time + 0.35);
  }

  private noiseHit(time: number, type: BiquadFilterType, hz: number, peak: number, release: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = hz;
    const g = this.envelope(time, peak, 0.002, release);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master!);
    src.start(time);
    src.stop(time + release + 0.05);
  }

  private clap(time: number): void {
    this.noiseHit(time, "bandpass", 1600, 0.18, 0.16);
  }

  private hat(time: number, peak: number): void {
    this.noiseHit(time, "highpass", 7500, peak, 0.04);
  }
}
