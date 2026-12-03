/**
 * @fileoverview Centralized Free vs. Pro Entitlement & Google Play IAP Bridge (Option A).
 *
 * Architecture:
 * - Single-app one-time non-consumable IAP (`pro_storm_archive`).
 * - On the public web demo (when `VITE_ENABLE_PAYWALL !== 'true'`), all features default to
 *   unlocked so GitHub Pages remains a full sandbox; in Play Store / paywall mode, all 15
 *   historical NOAA tornadoes & dossiers + Overhead 3D + Drive Truck are free, while Custom
 *   Outbreak Builder, First-Person Gyro Mode, and Weather Probes require Pro unlock.
 * - Integrates with `@capgo/capacitor-native-purchases` (Google Play Billing v6+/v7+) when running
 *   inside a Capacitor Android/iOS container, while keeping a clean web preview fallback.
 */

export type ProFeatureKey =
  | 'all-storms'
  | 'custom-outbreak'
  | 'first-person-gyro'
  | 'weather-probe';

export const PRO_PRODUCT_ID = 'pro_storm_archive';

/** 5 signature historical storms included in the Free tier. */
export const FREE_STORM_IDS = new Set<string>([
  'bridge-creek-1999',
  'el-reno-2013',
  'joplin-2011',
  'tri-state-1925',
  'greensburg-2007',
]);

const ENTITLEMENT_STORAGE_KEY = 'tornado_pro_unlocked_v1';

interface NativePurchaseTransaction {
  productIdentifier?: string;
}

interface NativePurchasesPlugin {
  purchaseProduct?: (opts: {
    productIdentifier: string;
    productType?: 'inapp' | 'subs';
  }) => Promise<NativePurchaseTransaction>;
  restorePurchases?: () => Promise<void>;
  getPurchases?: (opts?: {
    productType?: 'inapp' | 'subs';
  }) => Promise<{ purchases?: NativePurchaseTransaction[] }>;
}

function getNativePurchasesPlugin(): {
  isNativeContainer: boolean;
  plugin: NativePurchasesPlugin | null;
} {
  if (typeof window === 'undefined') {
    return { isNativeContainer: false, plugin: null };
  }
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
      Plugins?: {
        NativePurchases?: NativePurchasesPlugin;
      };
    };
  };
  const plat = win.Capacitor?.getPlatform?.();
  const isNativeContainer =
    Boolean(win.Capacitor?.isNativePlatform?.()) ||
    plat === 'android' ||
    plat === 'ios';
  const plugin = win.Capacitor?.Plugins?.NativePurchases ?? null;
  return { isNativeContainer, plugin };
}

export class EntitlementService {
  /**
   * Returns true if custom content generation (Custom Outbreak Builder) should be shown.
   * Hidden by default (`VITE_ENABLE_CUSTOM_CONTENT=true` to enable) until Pro IAP / LLC setup.
   */
  public static isCustomContentEnabled(): boolean {
    return (
      typeof import.meta !== 'undefined' &&
      import.meta.env?.VITE_ENABLE_CUSTOM_CONTENT === 'true'
    );
  }

  /**
   * Returns true if the paywall is active (`VITE_ENABLE_PAYWALL=true`).
   * Defaults to false on the GitHub Pages web build so all features are unlocked there.
   */
  public static isPaywallEnforced(): boolean {
    return (
      typeof import.meta !== 'undefined' &&
      import.meta.env?.VITE_ENABLE_PAYWALL === 'true'
    );
  }

  /**
   * Returns true in pre-launch debug/testing builds (`VITE_ALLOW_TEST_PURCHASE=true` or `DEV`)
   * so testers can simulate Pro unlock before the IAP is live on Play Console.
   */
  public static isTestPurchaseAllowed(): boolean {
    return (
      typeof import.meta !== 'undefined' &&
      (import.meta.env?.VITE_ALLOW_TEST_PURCHASE === 'true' ||
        Boolean(import.meta.env?.DEV))
    );
  }

  public static isProUnlocked(): boolean {
    if (!this.isPaywallEnforced()) return true;
    try {
      return localStorage.getItem(ENTITLEMENT_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  }

  public static isStormUnlocked(_stormId: string): boolean {
    return true;
  }

  public static isFeatureUnlocked(feature: ProFeatureKey): boolean {
    if (feature === 'all-storms') return true;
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

  /**
   * Synchronizes cached entitlement with Google Play Billing on app startup.
   */
  public static async syncWithStore(): Promise<boolean> {
    if (!this.isPaywallEnforced()) return true;
    const { isNativeContainer, plugin } = getNativePurchasesPlugin();
    if (!isNativeContainer || !plugin?.getPurchases) {
      return this.isProUnlocked();
    }
    try {
      const result = await plugin.getPurchases({ productType: 'inapp' });
      const owned = Boolean(
        result?.purchases?.some((p) => p.productIdentifier === PRO_PRODUCT_ID)
      );
      if (owned) {
        this.setProUnlocked(true);
      }
      return owned || this.isProUnlocked();
    } catch {
      return this.isProUnlocked();
    }
  }

  /**
   * Initiates the one-time non-consumable Google Play Billing purchase flow.
   */
  public static async purchasePro(): Promise<{
    success: boolean;
    error?: string;
  }> {
    const { isNativeContainer, plugin } = getNativePurchasesPlugin();

    if (isNativeContainer) {
      if (!plugin?.purchaseProduct) {
        return {
          success: false,
          error:
            'Google Play Billing plugin is not initialized in this native build.',
        };
      }
      try {
        await plugin.purchaseProduct({
          productIdentifier: PRO_PRODUCT_ID,
          productType: 'inapp',
        });
        this.setProUnlocked(true);
        return { success: true };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Purchase cancelled or failed.';
        return { success: false, error: message };
      }
    }

    // Web preview fallback when testing VITE_ENABLE_PAYWALL=true in a desktop browser
    this.setProUnlocked(true);
    return { success: true };
  }

  /**
   * Restores prior non-consumable purchases from Google Play Billing.
   */
  public static async restorePurchases(): Promise<{
    restored: boolean;
    error?: string;
  }> {
    const { isNativeContainer, plugin } = getNativePurchasesPlugin();

    if (isNativeContainer) {
      if (!plugin?.restorePurchases || !plugin?.getPurchases) {
        return {
          restored: false,
          error: 'Google Play Billing restore is unavailable in this build.',
        };
      }
      try {
        await plugin.restorePurchases();
        const result = await plugin.getPurchases({ productType: 'inapp' });
        const owned = Boolean(
          result?.purchases?.some((p) => p.productIdentifier === PRO_PRODUCT_ID)
        );
        if (owned) {
          this.setProUnlocked(true);
          return { restored: true };
        }
        return {
          restored: false,
          error: 'No previous Storm Archive purchase found for this Google account.',
        };
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to restore purchases.';
        return { restored: false, error: message };
      }
    }

    const alreadyUnlocked = this.isProUnlocked();
    return alreadyUnlocked
      ? { restored: true }
      : {
          restored: false,
          error: 'No previous purchase found in local preview storage.',
        };
  }
}
