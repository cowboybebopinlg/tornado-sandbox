import test from 'node:test';
import assert from 'node:assert/strict';
import { GeoProjection } from '../src/services/GeoProjection.ts';
import { HISTORICAL_TORNADOES } from '../src/data/historicalTornadoes.ts';
import {
  EntitlementService,
  FREE_STORM_IDS,
  PRO_PRODUCT_ID,
} from '../src/services/EntitlementService.ts';
import {
  PLATFORM_ACHIEVEMENTS,
  PlatformAchievementsService,
} from '../src/services/PlatformAchievementsService.ts';

test('GeoProjection projects center and offset coordinates accurately', () => {
  const storm = HISTORICAL_TORNADOES[0];
  const world = GeoProjection.latLonToWorld(storm.centerGeo, storm);
  assert.ok(Math.abs(world.x) < 1e-6);
  assert.ok(Math.abs(world.z) < 1e-6);

  const offsetPoint = {
    lat: storm.centerGeo.lat + 0.02,
    lon: storm.centerGeo.lon + 0.03,
  };
  const worldOffset = GeoProjection.latLonToWorld(offsetPoint, storm);
  assert.ok(worldOffset.x > 0, 'East should map to +X');
  assert.ok(worldOffset.z < 0, 'North should map to -Z');

  const projected = GeoProjection.worldToGeo(worldOffset.x, worldOffset.z, storm);
  assert.ok(Math.abs(projected.coord.lat - offsetPoint.lat) < 1e-3);
  assert.ok(Math.abs(projected.coord.lon - offsetPoint.lon) < 1e-3);
});

test('GeoProjection computes valid Slippy Map fractional tiles', () => {
  const tile = GeoProjection.latLonToFractionalTile(
    { lat: 35.3395, lon: -97.4867 },
    12
  );
  assert.ok(tile.tileX > 0 && tile.tileX < 4096);
  assert.ok(tile.tileY > 0 && tile.tileY < 4096);
});

test('All 21 historical tornadoes have valid paths and EF ratings', () => {
  assert.equal(HISTORICAL_TORNADOES.length, 21);
  for (const storm of HISTORICAL_TORNADOES) {
    assert.ok(storm.id.length > 0);
    assert.ok(storm.efRating >= 0 && storm.efRating <= 5);
    assert.ok(storm.path.length >= 2, `${storm.id} should have >= 2 waypoints`);
    assert.ok(storm.maxWindMph > 65);
  }
});

test('EntitlementService keeps all historical storms free and defines valid Pro product ID', () => {
  assert.equal(PRO_PRODUCT_ID, 'pro_storm_archive');
  assert.equal(FREE_STORM_IDS.size, 5);
  for (const storm of HISTORICAL_TORNADOES) {
    assert.equal(
      EntitlementService.isStormUnlocked(storm.id),
      true,
      `Historical storm ${storm.id} must be free`
    );
  }
  assert.equal(EntitlementService.isFeatureUnlocked('all-storms'), true);
  assert.equal(EntitlementService.isPaywallEnforced(), false);
  assert.equal(EntitlementService.isProUnlocked(), true);
});

test('PlatformAchievementsService maps all 12 badges to Google Play & Apple IDs', async () => {
  const entries = Object.values(PLATFORM_ACHIEVEMENTS);
  assert.equal(entries.length, 12);
  for (const entry of entries) {
    assert.ok(entry.googlePlayId.startsWith('gpgs_'));
    assert.ok(entry.appleGameCenterId.startsWith('gc_'));
  }
  // Safe no-op on web/Node without Capacitor
  assert.equal(await PlatformAchievementsService.showNativeAchievements(), false);
});
