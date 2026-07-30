/**
 * The Digital Frontier soundscape.
 *
 * Everything you hear is synthesised in the browser at runtime: rain whose
 * density tracks the rain particle system, thunder fired by the same event that
 * flashes the lightning light, Kerala night insects (pitched up 20% as the
 * brief asks), footsteps whose timbre changes between wet asphalt and the wood
 * of a houseboat dock, and a distinct ambient bed for each building that fades
 * in as you approach it.
 *
 * Synthesis rather than MP3s buys three things that matter here: the rain
 * genuinely responds to rain intensity instead of looping a fixed take, there
 * is nothing to download before the world can speak, and no loop point ever
 * becomes audible during a long visit.
 *
 * Howler is used as an optional upgrade path: drop a real recording into
 * `public/audio/` and `attachSample()` will crossfade the synthesised layer out
 * in favour of the recording. Missing files are a no-op, never an error.
 */

import { Howl } from 'howler';

export type AmbienceKey =
  | 'clinic'
  | 'homestay'
  | 'salon'
  | 'shutter'
  | 'restaurant'
  | 'lobby';

export type SurfaceKind = 'asphalt' | 'wood' | 'plaza';

const AMBIENCE_FILES: Partial<Record<AmbienceKey, string>> = {
  clinic: '/audio/ambient-clinic.mp3',
  restaurant: '/audio/ambient-restaurant.mp3',
};

const RAIN_FILE = '/audio/ambient-rain.mp3';

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** A short burst of noise shaped by an envelope — the basis of most one-shots. */
interface NoiseBurstOptions {
  duration: number;
  gain: number;
  filterType: BiquadFilterType;
  frequency: number;
  q?: number;
  attack?: number;
  sweepTo?: number;
}

class AmbienceBed {
  readonly gain: GainNode;
  private nodes: AudioScheduledSourceNode[] = [];
  private timers: number[] = [];

  constructor(private ctx: AudioContext, destination: AudioNode) {
    this.gain = ctx.createGain();
    this.gain.gain.value = 0;
    this.gain.connect(destination);
  }

  track(node: AudioScheduledSourceNode) {
    this.nodes.push(node);
  }

  interval(fn: () => void, ms: number) {
    this.timers.push(window.setInterval(fn, ms));
  }

  fadeTo(value: number, seconds = 0.9) {
    const now = this.ctx.currentTime;
    this.gain.gain.cancelScheduledValues(now);
    this.gain.gain.setValueAtTime(this.gain.gain.value, now);
    this.gain.gain.linearRampToValueAtTime(value, now + seconds);
  }

  dispose() {
    this.timers.forEach(clearInterval);
    this.timers = [];
    this.nodes.forEach((n) => {
      try {
        n.stop();
      } catch {
        /* already stopped */
      }
    });
    this.nodes = [];
    this.gain.disconnect();
  }
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverb: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;

  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private nightGain: GainNode | null = null;

  private beds = new Map<AmbienceKey, AmbienceBed>();
  private samples = new Map<string, Howl>();

  private started = false;
  private muted = false;
  private lastFootstep = 0;
  private insectTimer = 0;

  get isRunning(): boolean {
    return this.started && this.ctx?.state === 'running';
  }

  /** Must be called from a user gesture — browsers refuse audio otherwise. */
  async start(): Promise<void> {
    if (this.started) {
      await this.ctx?.resume();
      return;
    }

    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return;

    const ctx = new Ctor();
    this.ctx = ctx;
    await ctx.resume();

    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    this.master = master;

    this.buildReverb();
    this.buildRain();
    this.buildNightAmbience();

    this.started = true;
    this.setMasterVolume(this.muted ? 0 : 0.85, 2.2);
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.started) this.setMasterVolume(muted ? 0 : 0.85, 0.4);
    this.samples.forEach((h) => h.mute(muted));
  }

  private setMasterVolume(value: number, seconds: number) {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(value, now + seconds);
  }

  /** A small synthetic impulse response — enough to place sounds in a space. */
  private buildReverb() {
    const ctx = this.ctx!;
    const seconds = 2.4;
    const length = Math.floor(ctx.sampleRate * seconds);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.6);
        data[i] = (Math.random() * 2 - 1) * decay;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;

    const send = ctx.createGain();
    send.gain.value = 0.24;
    send.connect(convolver);
    convolver.connect(this.master!);

    this.reverb = convolver;
    this.reverbSend = send;
  }

  /** Looping noise buffer — the workhorse for rain, sizzle and water. */
  private createNoiseSource(loopSeconds = 4): AudioBufferSourceNode {
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * loopSeconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    // Brown-ish noise: integrated white noise reads much closer to real rain
    // and weather than flat white noise does.
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2 + white * 0.35;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
  }

  private buildRain() {
    const ctx = this.ctx!;

    const source = this.createNoiseSource(6);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.5;

    const highShelf = ctx.createBiquadFilter();
    highShelf.type = 'highshelf';
    highShelf.frequency.value = 4200;
    highShelf.gain.value = 6;

    const gain = ctx.createGain();
    gain.gain.value = 0.1;

    source.connect(filter);
    filter.connect(highShelf);
    highShelf.connect(gain);
    gain.connect(this.master!);
    gain.connect(this.reverbSend!);
    source.start();

    // Slow gusting so the rain breathes rather than sitting flat.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 320;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.rainGain = gain;
    this.rainFilter = filter;
  }

  /** Kerala night insects, digitally pitched up 20% as specified in the brief. */
  private buildNightAmbience() {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    gain.connect(this.master!);
    gain.connect(this.reverbSend!);
    this.nightGain = gain;

    const chirp = () => {
      if (!this.ctx || this.muted) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      // Cricket band ~4.2kHz, then the brief's +20% pitch shift.
      const base = (3600 + Math.random() * 1400) * 1.2;
      osc.frequency.setValueAtTime(base, now);

      const trem = ctx.createGain();
      trem.gain.setValueAtTime(0, now);

      const pulses = 3 + Math.floor(Math.random() * 4);
      const step = 0.045;
      for (let i = 0; i < pulses; i++) {
        const t = now + i * step;
        trem.gain.linearRampToValueAtTime(0.05, t + 0.008);
        trem.gain.linearRampToValueAtTime(0, t + step * 0.7);
      }

      osc.connect(trem);
      trem.connect(gain);
      osc.start(now);
      osc.stop(now + pulses * step + 0.2);
    };

    this.insectTimer = window.setInterval(() => {
      if (Math.random() < 0.55) chirp();
    }, 900);
  }

  /** Rain density drives filter brightness and level together. */
  setRainIntensity(intensity: number) {
    if (!this.ctx || !this.rainGain || !this.rainFilter) return;
    const value = clamp01(intensity);
    const now = this.ctx.currentTime;
    this.rainGain.gain.linearRampToValueAtTime(0.05 + value * 0.2, now + 0.6);
    this.rainFilter.frequency.linearRampToValueAtTime(900 + value * 1600, now + 0.6);
  }

  /** Fired alongside the lightning flash. */
  thunder(distance = 1) {
    if (!this.ctx || !this.master || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const delay = distance * 1.4;

    const source = this.createNoiseSource(3);
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(320, now + delay);
    lowpass.frequency.exponentialRampToValueAtTime(60, now + delay + 2.6);

    const gain = ctx.createGain();
    const peak = 0.42 / Math.max(1, distance);
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.exponentialRampToValueAtTime(peak, now + delay + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 3.2);

    source.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend!);
    source.start(now + delay);
    source.stop(now + delay + 3.4);
  }

  private noiseBurst(opts: NoiseBurstOptions, destination?: AudioNode) {
    if (!this.ctx || !this.master || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const source = this.createNoiseSource(1);
    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.frequency.setValueAtTime(opts.frequency, now);
    if (opts.sweepTo) {
      filter.frequency.exponentialRampToValueAtTime(opts.sweepTo, now + opts.duration);
    }
    if (opts.q) filter.Q.value = opts.q;

    const gain = ctx.createGain();
    const attack = opts.attack ?? 0.006;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(opts.gain, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + opts.duration);

    source.connect(filter);
    filter.connect(gain);
    gain.connect(destination ?? this.master);
    source.start(now);
    source.stop(now + opts.duration + 0.05);
  }

  /** Rate-limited so a held W key produces a walk, not a machine gun. */
  footstep(surface: SurfaceKind, sprinting: boolean) {
    if (!this.ctx || this.muted) return;
    const interval = sprinting ? 300 : 480;
    const now = performance.now();
    if (now - this.lastFootstep < interval) return;
    this.lastFootstep = now;

    if (surface === 'wood') {
      // Hollow, low, resonant — a dock plank over water.
      this.noiseBurst({
        duration: 0.2,
        gain: 0.1,
        filterType: 'bandpass',
        frequency: 220,
        q: 3.5,
        sweepTo: 120,
      });
    } else if (surface === 'plaza') {
      this.noiseBurst({
        duration: 0.13,
        gain: 0.07,
        filterType: 'bandpass',
        frequency: 900,
        q: 1.4,
      });
    } else {
      // Wet asphalt: a bright splash tail.
      this.noiseBurst({
        duration: 0.16,
        gain: 0.085,
        filterType: 'highpass',
        frequency: 1500,
        sweepTo: 3400,
      });
    }
  }

  /** Rising sweep played as a building door opens. */
  doorOpen() {
    if (!this.ctx || !this.master || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.5);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    osc.connect(gain);
    gain.connect(this.master);
    gain.connect(this.reverbSend!);
    osc.start(now);
    osc.stop(now + 0.75);

    this.noiseBurst({
      duration: 0.45,
      gain: 0.05,
      filterType: 'bandpass',
      frequency: 800,
      sweepTo: 2600,
      q: 2,
    });
  }

  /** Chord swell on entering a building interior. */
  transition() {
    if (!this.ctx || !this.master || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [220, 330, 440, 660].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq * 0.5, now);
      osc.frequency.exponentialRampToValueAtTime(freq, now + 1.1);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.3 + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

      osc.connect(gain);
      gain.connect(this.master!);
      gain.connect(this.reverbSend!);
      osc.start(now + i * 0.05);
      osc.stop(now + 2);
    });
  }

  /** Confirmation blip for the contact form's particle burst. */
  confirm() {
    if (!this.ctx || !this.master || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      const t = now + i * 0.09;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.08, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      osc.connect(gain);
      gain.connect(this.master!);
      osc.start(t);
      osc.stop(t + 0.55);
    });
  }

  /** Lazily builds a building's ambient bed the first time you get close. */
  private ensureBed(key: AmbienceKey): AmbienceBed | null {
    if (!this.ctx || !this.master) return null;
    const existing = this.beds.get(key);
    if (existing) return existing;

    const ctx = this.ctx;
    const bed = new AmbienceBed(ctx, this.master);
    bed.gain.connect(this.reverbSend!);

    const drone = (freq: number, type: OscillatorType, level: number) => {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.connect(gain);
      gain.connect(bed.gain);
      osc.start();
      bed.track(osc);
    };

    const blip = (freq: number, duration: number, level: number) => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(level, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(bed.gain);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    };

    switch (key) {
      case 'clinic':
        // Fluorescent hum plus a patient monitor at a calm 60bpm.
        drone(120, 'sine', 0.05);
        drone(240, 'sine', 0.018);
        bed.interval(() => blip(1046.5, 0.09, 0.11), 1000);
        break;

      case 'homestay': {
        // Water lapping against a hull.
        const water = this.createNoiseSource(5);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 520;
        const gain = ctx.createGain();
        gain.gain.value = 0.24;
        water.connect(filter);
        filter.connect(gain);
        gain.connect(bed.gain);
        water.start();
        bed.track(water);

        const lfo = ctx.createOscillator();
        lfo.frequency.value = 0.22;
        const lfoGain = ctx.createGain();
        lfoGain.gain.value = 0.12;
        lfo.connect(lfoGain);
        lfoGain.connect(gain.gain);
        lfo.start();
        bed.track(lfo);
        drone(70, 'sine', 0.035);
        break;
      }

      case 'salon':
        // A slow breathing pad matching the facade's pulse.
        drone(196, 'sine', 0.03);
        drone(293.66, 'triangle', 0.016);
        drone(392, 'sine', 0.012);
        break;

      case 'shutter':
        // Near silence, punctuated by a camera.
        drone(90, 'sine', 0.02);
        bed.interval(() => {
          if (Math.random() < 0.4) {
            this.noiseBurst(
              { duration: 0.06, gain: 0.13, filterType: 'bandpass', frequency: 2600, q: 1.2 },
              bed.gain,
            );
          }
        }, 2600);
        break;

      case 'restaurant': {
        // Kitchen sizzle plus a tanpura-style drone in C.
        const sizzle = this.createNoiseSource(4);
        const filter = ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 3200;
        const gain = ctx.createGain();
        gain.gain.value = 0.06;
        sizzle.connect(filter);
        filter.connect(gain);
        gain.connect(bed.gain);
        sizzle.start();
        bed.track(sizzle);

        drone(130.81, 'sawtooth', 0.012);
        drone(196, 'sine', 0.022);
        drone(261.63, 'sine', 0.014);
        // Tabla-ish pulse.
        bed.interval(() => blip(180, 0.14, 0.05), 700);
        break;
      }

      case 'lobby':
        drone(110, 'sine', 0.04);
        drone(164.81, 'sine', 0.02);
        drone(220, 'triangle', 0.01);
        break;
    }

    this.beds.set(key, bed);
    return bed;
  }

  /**
   * Crossfade building ambience by proximity. `weights` maps a building's
   * ambience key to 0..1; anything absent fades out.
   */
  setAmbienceWeights(weights: Partial<Record<AmbienceKey, number>>) {
    if (!this.started) return;
    const keys: AmbienceKey[] = ['clinic', 'homestay', 'salon', 'shutter', 'restaurant', 'lobby'];
    for (const key of keys) {
      const weight = clamp01(weights[key] ?? 0);
      if (weight <= 0.001) {
        this.beds.get(key)?.fadeTo(0, 1.1);
        continue;
      }
      this.ensureBed(key)?.fadeTo(weight, 0.8);
    }
  }

  /**
   * Optional upgrade: if a real recording exists at the conventional path it is
   * loaded through Howler and takes over from the synthesised layer. A missing
   * file is expected and silently ignored.
   */
  attachSample(key: AmbienceKey | 'rain') {
    const url = key === 'rain' ? RAIN_FILE : AMBIENCE_FILES[key];
    if (!url || this.samples.has(url)) return;

    const howl = new Howl({
      src: [url],
      loop: true,
      volume: 0,
      html5: false,
      onloaderror: () => {
        this.samples.delete(url);
      },
      onload: () => {
        howl.play();
        howl.fade(0, key === 'rain' ? 0.35 : 0.25, 1800);
        // Duck the synthesised equivalent so the two never stack.
        if (key === 'rain' && this.rainGain && this.ctx) {
          this.rainGain.gain.linearRampToValueAtTime(0.02, this.ctx.currentTime + 1.8);
        } else if (key !== 'rain') {
          this.beds.get(key)?.fadeTo(0, 1.8);
        }
      },
    });
    this.samples.set(url, howl);
  }

  dispose() {
    clearInterval(this.insectTimer);
    this.beds.forEach((bed) => bed.dispose());
    this.beds.clear();
    this.samples.forEach((h) => h.unload());
    this.samples.clear();
    this.ctx?.close();
    this.ctx = null;
    this.started = false;
  }
}

let engine: AudioEngine | null = null;

export function getAudioEngine(): AudioEngine {
  if (!engine) engine = new AudioEngine();
  return engine;
}
