/**
 * @fileoverview Device Gyroscope Orientation Service (`DeviceOrientationEvent`) for First-Person Look.
 *
 * Handles:
 * - Cross-platform gyroscope availability detection & iOS 13+ `requestPermission()` flow
 * - Initial zero-point calibration so looking straight ahead when entering First-Person mode
 *   centers on the horizon/truck heading
 * - Smooth `(yawOffsetRad, pitchOffsetRad)` computation for `StormChaserSystem`
 */

export interface GyroLookAngles {
  yawRad: number;
  pitchRad: number;
}

interface DeviceOrientationEventWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export class GyroOrientationService {
  private active = false;
  private baselineAlpha: number | null = null;
  private currentYawRad = 0;
  private currentPitchRad = 0.12;
  private onUpdate?: (angles: GyroLookAngles) => void;

  public static isSupported(): boolean {
    return typeof window !== 'undefined' && 'DeviceOrientationEvent' in window;
  }

  /**
   * Requests gyroscope permission on iOS 13+ Safari if needed, and starts listening.
   */
  public async start(
    onUpdate: (angles: GyroLookAngles) => void
  ): Promise<boolean> {
    if (!GyroOrientationService.isSupported()) return false;

    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor.requestPermission === 'function') {
      try {
        const res = await ctor.requestPermission();
        if (res !== 'granted') return false;
      } catch {
        return false;
      }
    }

    this.onUpdate = onUpdate;
    this.baselineAlpha = null;
    if (!this.active) {
      window.addEventListener('deviceorientation', this.handleOrientation, true);
      this.active = true;
    }
    return true;
  }

  public stop(): void {
    if (this.active) {
      window.removeEventListener(
        'deviceorientation',
        this.handleOrientation,
        true
      );
      this.active = false;
    }
    this.baselineAlpha = null;
    this.onUpdate = undefined;
  }

  public recalibrate(): void {
    this.baselineAlpha = null;
  }

  public isActive(): boolean {
    return this.active;
  }

  private handleOrientation = (event: DeviceOrientationEvent): void => {
    if (event.alpha === null || event.beta === null) return;

    if (this.baselineAlpha === null) {
      this.baselineAlpha = event.alpha;
    }

    // Wrap alpha delta to [-180, +180] degrees
    let deltaAlphaDeg = event.alpha - this.baselineAlpha;
    while (deltaAlphaDeg > 180) deltaAlphaDeg -= 360;
    while (deltaAlphaDeg < -180) deltaAlphaDeg += 360;

    // Portrait vs landscape tilt compensation for pitch
    const isLandscape =
      typeof window !== 'undefined' && window.innerWidth > window.innerHeight;
    const rawPitchDeg = isLandscape
      ? Math.abs(event.gamma ?? 0) - 45
      : event.beta - 65;

    const targetYaw = (deltaAlphaDeg * Math.PI) / 180;
    const targetPitch = Math.max(
      -0.38,
      Math.min(1.22, (rawPitchDeg * Math.PI) / 180)
    );

    // Smooth low-pass filter to prevent micro-jitter
    this.currentYawRad += (targetYaw - this.currentYawRad) * 0.28;
    this.currentPitchRad += (targetPitch - this.currentPitchRad) * 0.28;

    this.onUpdate?.({
      yawRad: this.currentYawRad,
      pitchRad: this.currentPitchRad,
    });
  };
}
