/**
 * @fileoverview Centralized Free vs. Pro Entitlement & Google Play IAP Scaffolding (Option A).
 *
 * Architecture:
 * - Single-app one-time non-consumable IAP (`pro_storm_archive`).
 * - On the public web demo (when `VITE_ENABLE_PAYWALL !== 'true'`), all features default to
 *   unlocked so GitHub Pages remains a full sandbox; in Play Store / paywall mode, 5 signature
 *   storms + Overhead 3D + Drive Truck are free, while the remaining 10 storms, Custom Outbreak
 *   Builder, First-Person Gyro Mode, and Weather Probes require Pro unlock.
 */

export type ProFeatureKey =
  | 'all-storms'
  | 'custom-outbreak'
  | 'first-person-gyro'
  | 'weather-probe';

export const PRO_PRODUCT_ID = 'pro_storm_archive';

/** 5 signature historical storms included in the Free tier. */
export const FREE_STORM_IDS = new Set<string>([
  'moore-1999',
  'el-reno-2013',
  'joplin-2011',
  'tri-state-1925',
  'greensburg-2007',
]);

const ENTITLEMENT_STORAGE_KEY = 'tornado_pro_unlocked_v1';

export class EntitlementService {
  /**
   * Returns true if the paywall is active (`VITE_ENABLE_PAYWALL=true`).
   * Defaults to false on the GitHub Pages web build so all features are unlocked there.
   */
  public static isPaywallEnforced(): boolean {
    return import.meta.env.VITE_ENABLE_PAYWALL === 'true';
  }

  public static isProUnlocked(): boolean {
    if (!this.isPaywallEnforced()) return true;
    try {
      return localStorage.getItem(ENTITLEMENT_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  public static isStormUnlocked(stormId: string): boolean {
    if (this.isProUnlocked()) return true;
    return FREE_STORM_IDS.has(stormId);
  }

  public static isFeatureUnlocked(_feature: ProFeatureKey): boolean {
    return this.isProUnlocked();
  }

  /**
   * Persists Pro unlock locally after Google Play Billing verification (or preview unlock).
   */
  public static setProUnlocked(unlocked: boolean): void {
    try {
      localStorage.setItem(ENTITLEMENT_STORAGE_KEY, unlocked ? 'true' : 'false');
    } catch {
      // Ignore storage quota errors
    }
  }
}
