/**
 * Web Audio API Ambient Soundscape & Meditation Bell Synthesizer.
 * Generates zero-latency, offline-ready contemplative audio beds without external MP3 dependencies.
 */

export type AmbientSoundscapeId = 'none' | 'rain' | 'drone' | 'flute';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeSource: AudioScheduledSourceNode[] = [];

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.25;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playBell(): void {
    try {
      const ctx = this.ensureContext();
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, ctx.currentTime);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(1056, ctx.currentTime);

      gain.gain.setValueAtTime(0.22, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 2.8);

      osc.connect(gain);
      harmonic.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      harmonic.start();
      osc.stop(ctx.currentTime + 2.9);
      harmonic.stop(ctx.currentTime + 2.9);
    } catch {
      // Ignore audio block in headless browsers
    }
  }

  setVolume(volume: number): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, volume)), this.ctx.currentTime, 0.1);
    }
  }

  stopAmbient(): void {
    for (const src of this.activeSource) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    for (const node of this.activeNodes) {
      try {
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeSource = [];
    this.activeNodes = [];
  }

  startAmbient(id: AmbientSoundscapeId, volume = 0.25): void {
    this.stopAmbient();
    if (id === 'none') return;

    try {
      const ctx = this.ensureContext();
      if (!this.masterGain) return;
      this.setVolume(volume);

      if (id === 'rain') {
        // Pink-filtered noise simulating soft Himalayan rain
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99765 * b0 + white * 0.099046;
          b1 = 0.963 * b1 + white * 0.2965164;
          b2 = 0.57 * b2 + white * 1.0526913;
          output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;

        noise.connect(filter);
        filter.connect(this.masterGain);
        noise.start();
        this.activeSource.push(noise);
        this.activeNodes.push(noise, filter);
      } else if (id === 'drone') {
        // Warm tanpura-style harmonic drone (136.1 Hz Om + fifth)
        for (const freq of [136.1, 204.15]) {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const g = ctx.createGain();
          g.gain.value = 0.16;
          osc.connect(g);
          g.connect(this.masterGain);
          osc.start();
          this.activeSource.push(osc);
          this.activeNodes.push(osc, g);
        }
      } else if (id === 'flute') {
        // Soft meditative bamboo-like sine breath
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = 293.66; // D4
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 520;
        const g = ctx.createGain();
        g.gain.value = 0.14;
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.masterGain);
        osc.start();
        this.activeSource.push(osc);
        this.activeNodes.push(osc, filter, g);
      }
    } catch {
      // AudioContext unavailable
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
