/**
 * @fileoverview Cross-Platform Achievement Bridge (Google Play Games Services & Apple Game Center).
 *
 * Maps internal Mission Log badge IDs to Google Play Games (`CgkI...` / `gpgs_*`) and
 * Apple Game Center (`gc_*`) achievement identifiers, invoking native Capacitor/bridge hooks
 * when running inside Android or iOS containers while keeping `localStorage` sync on Web.
 */

export interface PlatformAchievementMapping {
  internalId: string;
  googlePlayId: string;
  appleGameCenterId: string;
}

export const PLATFORM_ACHIEVEMENTS: Record<string, PlatformAchievementMapping> = {
  'probe-intercept': {
    internalId: 'probe-intercept',
    googlePlayId: 'gpgs_dorothy_probe_intercept',
    appleGameCenterId: 'gc_dorothy_probe_intercept',
  },
  'vortex-lift': {
    internalId: 'vortex-lift',
    googlePlayId: 'gpgs_inside_the_vortex',
    appleGameCenterId: 'gc_inside_the_vortex',
  },
  'storm-photographer': {
    internalId: 'storm-photographer',
    googlePlayId: 'gpgs_storm_photographer',
    appleGameCenterId: 'gc_storm_photographer',
  },
  'alley-explorer': {
    internalId: 'alley-explorer',
    googlePlayId: 'gpgs_tornado_alley_explorer',
    appleGameCenterId: 'gc_tornado_alley_explorer',
  },
  'outbreak-architect': {
    internalId: 'outbreak-architect',
    googlePlayId: 'gpgs_outbreak_architect',
    appleGameCenterId: 'gc_outbreak_architect',
  },
  'nws-surveyor': {
    internalId: 'nws-surveyor',
    googlePlayId: 'gpgs_nws_field_surveyor',
    appleGameCenterId: 'gc_nws_field_surveyor',
  },
  'ef5-survivor': {
    internalId: 'ef5-survivor',
    googlePlayId: 'gpgs_ef5_close_call',
    appleGameCenterId: 'gc_ef5_close_call',
  },
  'paparazzi-pro': {
    internalId: 'paparazzi-pro',
    googlePlayId: 'gpgs_storm_paparazzi',
    appleGameCenterId: 'gc_storm_paparazzi',
  },
  'night-chaser': {
    internalId: 'night-chaser',
    googlePlayId: 'gpgs_nocturnal_chaser',
    appleGameCenterId: 'gc_nocturnal_chaser',
  },
  'radar-meteorologist': {
    internalId: 'radar-meteorologist',
    googlePlayId: 'gpgs_doppler_analyst',
    appleGameCenterId: 'gc_doppler_analyst',
  },
  'offroad-wrangler': {
    internalId: 'offroad-wrangler',
    googlePlayId: 'gpgs_offroad_wrangler',
    appleGameCenterId: 'gc_offroad_wrangler',
  },
  'storm-historian': {
    internalId: 'storm-historian',
    googlePlayId: 'gpgs_storm_historian',
    appleGameCenterId: 'gc_storm_historian',
  },
};

interface NativeGameServicesBridge {
  unlockAchievement?: (opts: { achievementId: string }) => Promise<void> | void;
  showAchievements?: () => Promise<void> | void;
}

export class PlatformAchievementsService {
  private static getNativeBridge(): {
    platform: 'android' | 'ios' | 'web';
    bridge: NativeGameServicesBridge | null;
  } {
    if (typeof window === 'undefined') return { platform: 'web', bridge: null };
    const win = window as unknown as {
      Capacitor?: {
        getPlatform?: () => string;
        Plugins?: { GameServices?: NativeGameServicesBridge };
      };
    };
    const plat = win.Capacitor?.getPlatform?.();
    const bridge = win.Capacitor?.Plugins?.GameServices ?? null;
    if (plat === 'android' || plat === 'ios') {
      return { platform: plat, bridge };
    }
    return { platform: 'web', bridge };
  }

  public static async unlockAchievement(internalId: string): Promise<void> {
    const mapping = PLATFORM_ACHIEVEMENTS[internalId];
    if (!mapping) return;
    const { platform, bridge } = this.getNativeBridge();
    if (!bridge?.unlockAchievement) return;

    const achievementId =
      platform === 'ios' ? mapping.appleGameCenterId : mapping.googlePlayId;
    try {
      await bridge.unlockAchievement({ achievementId });
    } catch {
      // Fail silently if user is not signed into Play Games / Game Center
    }
  }

  public static async showNativeAchievements(): Promise<boolean> {
    const { bridge } = this.getNativeBridge();
    if (!bridge?.showAchievements) return false;
    try {
      await bridge.showAchievements();
      return true;
    } catch {
      return false;
    }
  }
}
