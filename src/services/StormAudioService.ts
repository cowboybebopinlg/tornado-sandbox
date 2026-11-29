/**
 * @fileoverview Hybrid Sampled + Procedural Web Audio API Soundscape Synthesizer.
 *
 * Combines real CC0 `.ogg` audio samples (`public/audio/engine.ogg`, `skid.ogg`, `impact.ogg`)
 * with multi-band Web Audio synthesis for:
 * - Freight-train 48 Hz sub-bass tornado roar + howling wind + rain curtain hiss
 * - Sampled V8 pickup engine loop (pitch-modulated by RPM) & off-road gravel/tire skid
 * - Sampled debris/building impact crashes when structures are lifted
 * - Sharp rolling multi-crack thunderclaps, electrical power-flash arcs, and DSLR shutter click
 */

import type { LiveTelemetry, PropCategory } from '../types/sandbox';

export class StormAudioService {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // Continuous soundscape nodes
  private stormPanner: StereoPannerNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private howlGain: GainNode | null = null;
  private subRumbleOsc: OscillatorNode | null = null;
  private subRumbleGain: GainNode | null = null;

  private engineSampleNode: AudioBufferSourceNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private skidSampleNode: AudioBufferSourceNode | null = null;
  private skidGain: GainNode | null = null;

  private sirenOscA: OscillatorNode | null = null;
  private sirenOscB: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private lastDestroyedCount = 0;
  private lastImpactTime = 0;
  private lastHailTime = 0;
  private muted = false;
  private initialized = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        mute ? 0 : 0.55,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  public suspend(): void {
    if (!this.ctx || !this.initialized) return;
    const now = this.ctx.currentTime;
    this.windGain?.gain.setTargetAtTime(0, now, 0.04);
    this.howlGain?.gain.setTargetAtTime(0, now, 0.04);
    this.subRumbleGain?.gain.setTargetAtTime(0, now, 0.04);
    this.engineGain?.gain.setTargetAtTime(0, now, 0.04);
    this.skidGain?.gain.setTargetAtTime(0, now, 0.04);
    this.sirenGain?.gain.setTargetAtTime(0, now, 0.04);
    this.lastDestroyedCount = 0;
    if (this.ctx.state === 'running') {
      void this.ctx.suspend();
    }
  }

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
      void this.loadExternalSamples(this.ctx);
    }
  }

  private async loadExternalSamples(ctx: AudioContext): Promise<void> {
    const base = import.meta.env.BASE_URL;
    const fetchDecode = async (path: string): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(`${base}${path}`);
        if (!res.ok) return null;
        const buf = await res.arrayBuffer();
        return await ctx.decodeAudioData(buf);
      } catch {
        return null;
      }
    };

    const [engineBuf, skidBuf] = await Promise.all([
      fetchDecode('audio/engine.ogg'),
      fetchDecode('audio/skid.ogg'),
    ]);

    if (engineBuf && this.engineGain) {
      const src = ctx.createBufferSource();
      src.buffer = engineBuf;
      src.loop = true;
      src.connect(this.engineGain);
      src.start();
      this.engineSampleNode = src;
    }

    if (skidBuf && this.skidGain) {
      const src = ctx.createBufferSource();
      src.buffer = skidBuf;
      src.loop = true;
      src.connect(this.skidGain);
      src.start();
      this.skidSampleNode = src;
    }
  }

  private setupGraph(ctx: AudioContext): void {
    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.55;
    this.masterGain.connect(ctx.destination);

    // Spatial stereo panner for tornado wind, howling gusts, sub-rumble & sirens
    this.stormPanner = ctx.createStereoPanner();
    this.stormPanner.pan.value = 0;
    this.stormPanner.connect(this.masterGain);

    // 3-second procedural pink/brown noise buffer for wind, howl & thunder
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    this.noiseBuffer = ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = lastOut * 3.4;
    }

    // 1a. Deep Tornado Wind Roar Loop
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = this.noiseBuffer;
    windSrc.loop = true;

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'lowpass';
    this.windFilter.frequency.value = 320;
    this.windFilter.Q.value = 1.6;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.05;

    windSrc.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.stormPanner);
    windSrc.start();

    // 1b. High-Frequency Howling Vortex Gusts
    const howlSrc = ctx.createBufferSource();
    howlSrc.buffer = this.noiseBuffer;
    howlSrc.loop = true;

    const howlFilter = ctx.createBiquadFilter();
    howlFilter.type = 'bandpass';
    howlFilter.frequency.value = 780;
    howlFilter.Q.value = 3.2;

    this.howlGain = ctx.createGain();
    this.howlGain.gain.value = 0.01;

    howlSrc.connect(howlFilter);
    howlFilter.connect(this.howlGain);
    this.howlGain.connect(this.stormPanner);
    howlSrc.start();

    // 1c. Freight-Train 46 Hz Sub-Bass Vortex Rumble
    this.subRumbleOsc = ctx.createOscillator();
    this.subRumbleOsc.type = 'triangle';
    this.subRumbleOsc.frequency.value = 46;
    this.subRumbleGain = ctx.createGain();
    this.subRumbleGain.gain.value = 0;
    this.subRumbleOsc.connect(this.subRumbleGain);
    this.subRumbleGain.connect(this.stormPanner);
    this.subRumbleOsc.start();

    // 2. Pickup Truck Engine Gain + Fallback Sub-Oscillator
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 480;

    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineGain.connect(engineFilter);
    engineFilter.connect(this.masterGain);

    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 42;
    const oscSubGain = ctx.createGain();
    oscSubGain.gain.value = 0.25;
    this.engineOsc.connect(oscSubGain);
    oscSubGain.connect(this.engineGain);
    this.engineOsc.start();

    // 3. Gravel / Skid Loop Gain
    const skidFilter = ctx.createBiquadFilter();
    skidFilter.type = 'bandpass';
    skidFilter.frequency.value = 1100;
    skidFilter.Q.value = 0.8;

    this.skidGain = ctx.createGain();
    this.skidGain.gain.value = 0;
    this.skidGain.connect(skidFilter);
    skidFilter.connect(this.masterGain);

    // 4. Distant Civil Defense Tornado Siren
    const sirenFilter = ctx.createBiquadFilter();
    sirenFilter.type = 'bandpass';
    sirenFilter.frequency.value = 540;
    sirenFilter.Q.value = 2.2;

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
    this.sirenGain.connect(this.stormPanner);
    this.sirenOscA.start();
    this.sirenOscB.start();
  }

  public updateTelemetry(telemetry: LiveTelemetry, isPlaying: boolean): void {
    if (!this.ctx || !this.initialized || this.muted) return;
    const now = this.ctx.currentTime;

    if (!isPlaying) {
      this.windGain?.gain.setTargetAtTime(0, now, 0.06);
      this.howlGain?.gain.setTargetAtTime(0, now, 0.06);
      this.subRumbleGain?.gain.setTargetAtTime(0, now, 0.06);
      this.engineGain?.gain.setTargetAtTime(0, now, 0.06);
      this.skidGain?.gain.setTargetAtTime(0, now, 0.06);
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.06);
      this.lastDestroyedCount = telemetry.destroyedCount;
      return;
    }

    if (this.stormPanner) {
      this.stormPanner.pan.setTargetAtTime(
        Math.max(-0.92, Math.min(0.92, telemetry.stormStereoPan)),
        now,
        0.08
      );
    }

    // Trigger object-specific destruction audio when structures or trees are newly damaged
    if (
      telemetry.destroyedCount > this.lastDestroyedCount &&
      now - this.lastImpactTime > 0.32
    ) {
      this.triggerDebrisImpact(telemetry.lastDamagedCategory ?? 'house');
      this.lastImpactTime = now;
    }
    this.lastDestroyedCount = telemetry.destroyedCount;

    // Periodic metallic hail-on-hood pings when driving near an EF2+ hail core
    if (
      telemetry.chaser.active &&
      telemetry.chaser.cameraView !== 'first-person' &&
      telemetry.chaser.distanceToTornadoMiles < 0.85 &&
      telemetry.currentWindMph >= 110 &&
      now - this.lastHailTime > 0.14
    ) {
      if (Math.random() < 0.65) {
        this.triggerHailPing();
      }
      this.lastHailTime = now;
    }

    // Wind roar + howl + sub-bass freight-train rumble
    const windRatio = Math.min(1, telemetry.currentWindMph / 230);
    let proximityBoost = isPlaying ? 0.3 : 0.14;
    if (telemetry.chaser.active) {
      const d = Math.max(0.06, telemetry.chaser.distanceToTornadoMiles);
      proximityBoost = Math.min(1.15, 0.28 / d);
    }

    const targetWindGain = Math.min(0.52, (0.07 + windRatio * 0.32) * proximityBoost);
    const targetWindFreq = 240 + windRatio * 820 * Math.min(1.2, proximityBoost + 0.35);
    this.windGain?.gain.setTargetAtTime(targetWindGain, now, 0.12);
    this.windFilter?.frequency.setTargetAtTime(targetWindFreq, now, 0.12);
    this.howlGain?.gain.setTargetAtTime(targetWindGain * 0.42, now, 0.14);
    this.subRumbleGain?.gain.setTargetAtTime(
      proximityBoost > 0.45 ? Math.min(0.24, (proximityBoost - 0.35) * 0.25) : 0,
      now,
      0.15
    );

    // Pickup Truck Engine (only audible when driving, not standing in 1st-Person outside)
    if (telemetry.chaser.active && telemetry.chaser.cameraView !== 'first-person') {
      const rpmNorm = Math.max(0, (telemetry.chaser.engineRpm - 800) / 5700);
      const pitchRate = 0.65 + rpmNorm * 1.15;
      if (this.engineSampleNode) {
        this.engineSampleNode.playbackRate.setTargetAtTime(pitchRate, now, 0.06);
      }
      this.engineOsc?.frequency.setTargetAtTime(36 + rpmNorm * 78, now, 0.06);
      this.engineGain?.gain.setTargetAtTime(0.16 + rpmNorm * 0.22, now, 0.08);

      const offRoadMoving =
        !telemetry.chaser.onRoad &&
        !telemetry.chaser.isAirborneInVortex &&
        telemetry.chaser.vehicleSpeedMph > 6;
      if (this.skidSampleNode) {
        this.skidSampleNode.playbackRate.setTargetAtTime(
          0.8 + (telemetry.chaser.vehicleSpeedMph / 85) * 0.5,
          now,
          0.1
        );
      }
      this.skidGain?.gain.setTargetAtTime(offRoadMoving ? 0.22 : 0, now, 0.08);
    } else {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.1);
      this.skidGain?.gain.setTargetAtTime(0, now, 0.1);
    }

    // Civil Defense Tornado Siren sweep
    if (isPlaying && (telemetry.chaser.inDangerZone || telemetry.chaser.distanceToTornadoMiles < 1.25)) {
      const lfo = 0.86 + 0.18 * Math.sin(now * 0.9);
      this.sirenOscA?.frequency.setTargetAtTime(420 * lfo, now, 0.1);
      this.sirenOscB?.frequency.setTargetAtTime(530 * lfo, now, 0.1);
      this.sirenGain?.gain.setTargetAtTime(
        telemetry.chaser.inDangerZone ? 0.045 : 0.018,
        now,
        0.2
      );
    } else {
      this.sirenGain?.gain.setTargetAtTime(0, now, 0.25);
    }
  }

  /**
   * Plays material-appropriate destruction audio:
   * - `house` / `barn`: multi-crack wood splintering + low structural thud
   * - `tower`: metallic water-tower clang & resonant groan
   * - `tree`: sharp timber snap + high-frequency foliage rustle
   */
  public triggerDebrisImpact(category: PropCategory = 'house'): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    if (category === 'tower') {
      // Metallic clang & groan
      [210, 355, 580].forEach((freq, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const osc = this.ctx.createOscillator();
        osc.type = idx === 0 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.45);
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.09 / (idx + 1), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.5);
      });
      return;
    }

    if (category === 'tree') {
      // Sharp timber snap + foliage rustle
      const snap = this.ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const snapFilter = this.ctx.createBiquadFilter();
      snapFilter.type = 'bandpass';
      snapFilter.frequency.value = 520;
      snapFilter.Q.value = 2.0;
      const snapGain = this.ctx.createGain();
      snapGain.gain.setValueAtTime(0.26, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      snap.connect(snapFilter);
      snapFilter.connect(snapGain);
      snapGain.connect(this.masterGain);
      snap.start(now);
      snap.stop(now + 0.16);

      const rustle = this.ctx.createBufferSource();
      rustle.buffer = this.noiseBuffer;
      const rustleFilter = this.ctx.createBiquadFilter();
      rustleFilter.type = 'highpass';
      rustleFilter.frequency.value = 2100;
      const rustleGain = this.ctx.createGain();
      rustleGain.gain.setValueAtTime(0.11, now + 0.03);
      rustleGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      rustle.connect(rustleFilter);
      rustleFilter.connect(rustleGain);
      rustleGain.connect(this.masterGain);
      rustle.start(now + 0.03);
      rustle.stop(now + 0.37);
      return;
    }

    // House / Barn: rapid multi-crack wood splintering + structural thud
    [0, 0.055, 0.12].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 820 + idx * 340;
      filter.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.24 - idx * 0.04, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      crack.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);
      crack.start(now + offset);
      crack.stop(now + offset + 0.13);
    });

    const thud = this.ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(115, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    const thudG = this.ctx.createGain();
    thudG.gain.setValueAtTime(0.22, now);
    thudG.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    thud.connect(thudG);
    thudG.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.25);
  }

  public triggerHailPing(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1600 + Math.random() * 1400, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public triggerShutterClick(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 2200;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.05);
  }

  public triggerThunder(intensity = 0.8): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const now = this.ctx.currentTime;

    // Sharp initial lightning crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.value = 950;
    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(0.28 * intensity, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    crack.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.masterGain);
    crack.start(now);
    crack.stop(now + 0.24);

    // Deep rolling sub-bass thunder tail
    const roll = this.ctx.createBufferSource();
    roll.buffer = this.noiseBuffer;
    const rollFilter = this.ctx.createBiquadFilter();
    rollFilter.type = 'lowpass';
    rollFilter.frequency.setValueAtTime(220, now + 0.06);
    rollFilter.frequency.exponentialRampToValueAtTime(48, now + 2.4);

    const rollGain = this.ctx.createGain();
    rollGain.gain.setValueAtTime(0.01, now);
    rollGain.gain.linearRampToValueAtTime(0.45 * intensity, now + 0.14);
    rollGain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

    roll.connect(rollFilter);
    rollFilter.connect(rollGain);
    rollGain.connect(this.masterGain);
    roll.start(now);
    roll.stop(now + 2.55);
  }

  public triggerPowerFlash(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.linearRampToValueAtTime(60, now + 0.24);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public triggerProbeDeploy(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(990, now + 0.09);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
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
      gain.gain.setValueAtTime(0.2, t);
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
