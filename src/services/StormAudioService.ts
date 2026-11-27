/**
 * @fileoverview Zero-asset procedural Web Audio API soundscape synthesizer.
 *
 * Synthesizes:
 * - Tornado wind roar (filtered brown/pink noise modulated by EF wind & chaser proximity)
 * - Pickup truck V8 engine rumble (dual sawtooth/triangle oscillators driven by RPM)
 * - Off-road gravel crunch when driving off paved highways
 * - Distant town Civil Defense warning sirens
 * - Thunderclaps, transformer power-flash arcs, and weather probe intercept chimes
 */

import type { LiveTelemetry } from '../types/sandbox';

export class StormAudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Continuous soundscape nodes
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private gravelGain: GainNode | null = null;
  private sirenOscA: OscillatorNode | null = null;
  private sirenOscB: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private initialized = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        mute ? 0 : 0.45,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  /**
   * Unlocks/initializes the Web Audio graph on the first user gesture.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    if (!this.initialized) {
      this.setupGraph(this.ctx);
      this.initialized = true;
    }
  }

  private setupGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.45;
    this.masterGain.connect(ctx.destination);

    // 2-second procedural pink/brown noise buffer for wind, gravel, and thunder
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 2;
    this.noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 3.2;
    }

    // 1. Tornado Wind Roar Loop
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 1.4;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.04;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // 2. Pickup Truck V8 Engine Loop
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 260;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;

    this.engineOscA = ctx.createOscillator();
    this.engineOscA.type = 'sawtooth';
    this.engineOscA.frequency.value = 44;

    this.engineOscB = ctx.createOscillator();
    this.engineOscB.type = 'triangle';
    this.engineOscB.frequency.value = 88;

    this.engineOscA.connect(engineFilter);
    this.engineOscB.connect(engineFilter);
    engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOscA.start();
    this.engineOscB.start();

    // 3. Off-Road Gravel Crunch Loop
    const gravelSrc = ctx.createBufferSource();
    gravelSrc.buffer = this.noiseBuffer;
    gravelSrc.loop = true;

    const gravelFilter = ctx.createBiquadFilter();
    gravelFilter.type = 'bandpass';
    gravelFilter.frequency.value = 1350;
    gravelFilter.Q.value = 0.9;

    this.gravelGain = ctx.createGain();
    this.gravelGain.gain.value = 0;

    gravelSrc.connect(gravelFilter);
    gravelFilter.connect(this.gravelGain);
    this.gravelGain.connect(this.masterGain);
    gravelSrc.start();

    // 4. Distant Civil Defense Tornado Siren
    const sirenFilter = ctx.createBiquadFilter();
    sirenFilter.type = 'bandpass';
    sirenFilter.frequency.value = 540;
    sirenFilter.Q.value = 2.0;

    this.sirenGain = ctx.createGain();
    this.sirenGain.gain.value = 0;

    this.sirenOscA = ctx.createOscillator();
    this.sirenOscA.type = 'sine';
    this.sirenOscA.frequency.value = 440;

    this.sirenOscB = ctx.createOscillator();
    this.sirenOscB.type = 'triangle';
    this.sirenOscB.frequency.value = 554.37;

    this.sirenOscA.connect(sirenFilter);
    this.sirenOscB.connect(sirenFilter);
    sirenFilter.connect(this.sirenGain);
    this.sirenGain.connect(this.masterGain);
    this.sirenOscA.start();
    this.sirenOscB.start();
  }

  public updateTelemetry(
    telemetry: LiveTelemetry,
    isPlaying: boolean
  ): void {
    if (!this.ctx || !this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    // Wind roar scales with wind speed & proximity in chaser mode
    const windRatio = Math.min(1, telemetry.currentWindMph / 240);
    let proximityBoost = 0.25;
    if (telemetry.chaser.active) {
      const d = Math.max(0.05, telemetry.chaser.distanceToTornadoMiles);
      proximityBoost = Math.min(1.0, 0.22 / d);
    } else if (!isPlaying) {
      proximityBoost = 0.12;
    }

    const targetWindGain = Math.min(0.45, (0.06 + windRatio * 0.26) * proximityBoost);
    const targetWindFreq = 220 + windRatio * 720 * Math.min(1.2, proximityBoost + 0.3);
    this.windGain?.gain.setTargetAtTime(targetWindGain, now, 0.12);
    this.windFilter?.frequency.setTargetAtTime(targetWindFreq, now, 0.12);

    // Pickup V8 Engine
    if (telemetry.chaser.active) {
      const rpmNorm = Math.max(0, (telemetry.chaser.engineRpm - 800) / 5700);
      const baseFreq = 38 + rpmNorm * 95;
      this.engineOscA?.frequency.setTargetAtTime(baseFreq, now, 0.06);
      this.engineOscB?.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.06);
      this.engineGain?.gain.setTargetAtTime(0.08 + rpmNorm * 0.12, now, 0.08);

      const offRoadMoving =
        !telemetry.chaser.onRoad &&
        !telemetry.chaser.isAirborneInVortex &&
        telemetry.chaser.vehicleSpeedMph > 5;
      this.gravelGain?.gain.setTargetAtTime(offRoadMoving ? 0.12 : 0, now, 0.08);
    } else {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.1);
      this.gravelGain?.gain.setTargetAtTime(0, now, 0.1);
    }

    // Subtle Civil Defense Siren sweep when storm is active & close
    if (isPlaying && (telemetry.chaser.inDangerZone || telemetry.chaser.distanceToTornadoMiles < 1.2)) {
      const lfo = 0.88 + 0.16 * Math.sin(now * 0.9);
      this.sirenOscA?.frequency.setTargetAtTime(420 * lfo, now, 0.1);
      this.sirenOscB?.frequency.setTargetAtTime(530 * lfo, now, 0.1);
      this.sirenGain?.gain.setTargetAtTime(
        telemetry.chaser.inDangerZone ? 0.035 : 0.015,
        now,
        0.2
      );
    } else {
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.25);
    }
  }

  public triggerThunder(intensity = 0.7): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 1.6);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32 * intensity, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 1.85);
  }

  public triggerPowerFlash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(60, now + 0.24);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public triggerProbeDeploy(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(990, now + 0.09);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public triggerProbeIntercept(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.085;
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.initialized = false;
  }
}
