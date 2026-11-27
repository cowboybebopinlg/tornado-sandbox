/**
 * @fileoverview Pure mathematical Web Mercator (EPSG:3857) & WGS84 (EPSG:4326) projection utilities.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Handles only coordinate transformations between
 *   real-world Latitude/Longitude, Slippy Map Tile `(x, y, z)` indices, and local 3D world-space `[-55, 55]`.
 * - Zero side effects, zero DOM or WebGL dependencies—100% deterministic and unit-testable.
 */

import type { GeoCoordinate, HistoricalTornado } from '../types/sandbox';

export interface SlippyTileIndex {
  x: number;
  y: number;
  z: number;
}

export class GeoProjection {
  /**
   * Converts a WGS84 latitude/longitude coordinate to fractional Web Mercator tile coordinates
   * at a given integer zoom level `z`.
   */
  public static latLonToFractionalTile(
    coord: GeoCoordinate,
    zoom: number
  ): { tileX: number; tileY: number } {
    const n = Math.pow(2, zoom);
    const latRad = (coord.lat * Math.PI) / 180;
    const tileX = ((coord.lon + 180) / 360) * n;
    const tileY =
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
      n;
    return { tileX, tileY };
  }

  /**
   * Converts fractional Web Mercator tile coordinates at zoom `z` back to WGS84 latitude/longitude.
   */
  public static fractionalTileToLatLon(
    tileX: number,
    tileY: number,
    zoom: number
  ): GeoCoordinate {
    const n = Math.pow(2, zoom);
    const lon = (tileX / n) * 360 - 180;
    const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * tileY) / n)));
    const lat = (latRad * 180) / Math.PI;
    return { lat, lon };
  }

  /**
   * Interpolates the real-world GPS latitude, longitude, and nearest landmark along a historical
   * tornado's track or estimates GPS coordinates from free-roam 3D world coordinates `(x, z)`.
   */
  public static worldToGeo(
    worldX: number,
    worldZ: number,
    tornado: HistoricalTornado
  ): { coord: GeoCoordinate; nearestLandmark: string } {
    // Find nearest waypoint for landmark name
    let nearestLandmark = tornado.region;
    let bestDist = Infinity;

    for (const wp of tornado.path) {
      const d = Math.hypot(worldX - wp.x, worldZ - wp.z);
      if (d < bestDist) {
        bestDist = d;
        if (wp.landmark) {
          nearestLandmark = wp.landmark;
        }
      }
    }

    // Project 3D world offset [-55, 55] around centerGeo using the storm's mapZoom
    const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
      tornado.centerGeo,
      tornado.mapZoom
    );

    // Our 3x3 tile grid spans 3 tiles across 110 world units
    const tilesPerWorldUnit = 3.0 / 110.0;
    const currentTileX = tileX + worldX * tilesPerWorldUnit;
    const currentTileY = tileY + worldZ * tilesPerWorldUnit;

    const coord = GeoProjection.fractionalTileToLatLon(
      currentTileX,
      currentTileY,
      tornado.mapZoom
    );

    return { coord, nearestLandmark };
  }

  /**
   * Projects a real-world WGS84 `(lat, lon)` coordinate into local 3D world space `[-55, 55]`
   * relative to the active historical tornado's `centerGeo` and `mapZoom`.
   */
  public static latLonToWorld(
    coord: GeoCoordinate,
    tornado: HistoricalTornado
  ): { x: number; z: number } {
    const centerTile = GeoProjection.latLonToFractionalTile(
      tornado.centerGeo,
      tornado.mapZoom
    );
    const ptTile = GeoProjection.latLonToFractionalTile(
      coord,
      tornado.mapZoom
    );

    const worldUnitsPerTile = 110.0 / 3.0;
    const x = (ptTile.tileX - centerTile.tileX) * worldUnitsPerTile;
    const z = (ptTile.tileY - centerTile.tileY) * worldUnitsPerTile;
    return { x, z };
  }

  /**
   * Computes the bounding box `(south, west, north, east)` in decimal degrees covering
   * the 3x3 slippy map tile area around `tornado.centerGeo`.
   */
  public static getWorldBoundingBox(tornado: HistoricalTornado): {
    south: number;
    west: number;
    north: number;
    east: number;
  } {
    const centerTile = GeoProjection.latLonToFractionalTile(
      tornado.centerGeo,
      tornado.mapZoom
    );
    const nw = GeoProjection.fractionalTileToLatLon(
      centerTile.tileX - 1.45,
      centerTile.tileY - 1.45,
      tornado.mapZoom
    );
    const se = GeoProjection.fractionalTileToLatLon(
      centerTile.tileX + 1.45,
      centerTile.tileY + 1.45,
      tornado.mapZoom
    );
    return {
      south: Math.min(nw.lat, se.lat),
      west: Math.min(nw.lon, se.lon),
      north: Math.max(nw.lat, se.lat),
      east: Math.max(nw.lon, se.lon),
    };
  }

  /**
   * Formats a WGS84 coordinate pair into a kid-friendly GPS string (e.g. `35.29°N, 97.58°W`).
   */
  public static formatGps(lat: number, lon: number): string {
    const ns = lat >= 0 ? 'N' : 'S';
    const ew = lon >= 0 ? 'E' : 'W';
    return `${Math.abs(lat).toFixed(3)}°${ns}, ${Math.abs(lon).toFixed(3)}°${ew}`;
  }
}
