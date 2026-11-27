/**
 * @fileoverview Historical NOAA / Iowa Environmental Mesonet (IEM) WSR-88D NEXRAD Radar Service.
 *
 * How Real Historical NOAA Radar Overlays Work:
 * - The Iowa Environmental Mesonet (IEM) in partnership with NOAA/NWS archives historical US
 *   NEXRAD Base Reflectivity (`nexrad-n0r-wmst`) scans every 5 minutes from 1995 to present.
 * - Their time-enabled OGC Web Map Service (WMS-T) endpoint:
 *   `https://mesonet.agron.iastate.edu/cgi-bin/wms/nexrad/n0r-t.cgi`
 *   accepts an exact ISO-8601 UTC timestamp (`TIME=1999-05-03T23:55:00Z`), SRS (`EPSG:4326`),
 *   and geographic `BBOX` matching our 3x3 slippy map tile terrain area, returning a transparent
 *   768x768 PNG of the actual historical NEXRAD radar reflectivity!
 * - For pre-1995 historical storms (e.g., 1974 Xenia WSR-57 analog radar & 1925 Tri-State) or
 *   when offline, `NoaaRadarService` renders a high-resolution reconstructed supercell hook-echo
 *   reflectivity scan along the storm's exact GPS track so every storm has a full radar view.
 */

import * as THREE from 'three';
import type { HistoricalTornado } from '../types/sandbox';
import { GeoProjection } from './GeoProjection';

export class NoaaRadarService {
  private textureCache = new Map<string, THREE.CanvasTexture>();

  /**
   * Selects the closest archived UTC radar timestamp for the current replay `progress` (`0.0` to `1.0`).
   */
  public static getActiveUtcTimestamp(
    tornado: HistoricalTornado,
    progress: number
  ): string {
    const list = tornado.nexrad.utcTimestamps;
    if (list.length === 0) return '1999-05-03T23:55:00Z';
    const idx = Math.min(
      list.length - 1,
      Math.max(0, Math.floor(progress * list.length))
    );
    return list[idx];
  }

  /**
   * Builds the direct NOAA/IEM WMS-T URL for a historical tornado's exact 3x3 tile bounding box
   * and UTC timestamp (`YYYY-MM-DDTHH:mm:00Z`).
   */
  public static buildWmsRadarUrl(
    tornado: HistoricalTornado,
    utcTimestamp: string,
    width = 768,
    height = 768
  ): string {
    const centerTile = GeoProjection.latLonToFractionalTile(
      tornado.centerGeo,
      tornado.mapZoom
    );
    // Exact outer bounds of the 3x3 slippy tile mosaic (centerTileIndex - 1 to centerTileIndex + 2)
    const minTileX = Math.floor(centerTile.tileX) - 1;
    const maxTileX = Math.floor(centerTile.tileX) + 2;
    const minTileY = Math.floor(centerTile.tileY) - 1;
    const maxTileY = Math.floor(centerTile.tileY) + 2;

    const nw = GeoProjection.fractionalTileToLatLon(
      minTileX,
      minTileY,
      tornado.mapZoom
    );
    const se = GeoProjection.fractionalTileToLatLon(
      maxTileX,
      maxTileY,
      tornado.mapZoom
    );

    const west = Math.min(nw.lon, se.lon).toFixed(5);
    const south = Math.min(nw.lat, se.lat).toFixed(5);
    const east = Math.max(nw.lon, se.lon).toFixed(5);
    const north = Math.max(nw.lat, se.lat).toFixed(5);

    const params = new URLSearchParams({
      SERVICE: 'WMS',
      VERSION: '1.1.1',
      REQUEST: 'GetMap',
      FORMAT: 'image/png',
      TRANSPARENT: 'true',
      LAYERS: 'nexrad-n0r-wmst',
      SRS: 'EPSG:4326',
      BBOX: `${west},${south},${east},${north}`,
      WIDTH: String(width),
      HEIGHT: String(height),
      TIME: utcTimestamp,
    });

    return `https://mesonet.agron.iastate.edu/cgi-bin/wms/nexrad/n0r-t.cgi?${params.toString()}`;
  }

  /**
   * Loads the historical NOAA NEXRAD radar scan for `(tornado, utcTimestamp)` as a Three.js
   * `CanvasTexture` with range rings and station callsign overlay.
   */
  public async loadHistoricalNexradTexture(
    tornado: HistoricalTornado,
    utcTimestamp: string
  ): Promise<{ texture: THREE.CanvasTexture; isLiveNoaa: boolean }> {
    const cacheKey = `${tornado.id}:${utcTimestamp}`;
    const cached = this.textureCache.get(cacheKey);
    if (cached) {
      return {
        texture: cached,
        isLiveNoaa: tornado.nexrad.hasDigitalNexrad,
      };
    }

    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    let loadedRealWms = false;

    if (ctx && tornado.nexrad.hasDigitalNexrad) {
      const url = NoaaRadarService.buildWmsRadarUrl(
        tornado,
        utcTimestamp,
        768,
        768
      );
      try {
        const img = await this.fetchRadarImage(url);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        loadedRealWms = true;
      } catch {
        loadedRealWms = false;
      }
    }

    if (ctx && !loadedRealWms) {
      // Render reconstructed historical supercell hook-echo reflectivity along the storm's track
      this.drawReconstructedHookEcho(ctx, tornado, utcTimestamp);
    }

    if (ctx) {
      this.drawRadarScopeGrid(ctx, tornado, utcTimestamp, loadedRealWms);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    this.textureCache.set(cacheKey, texture);
    return { texture, isLiveNoaa: loadedRealWms };
  }

  private drawReconstructedHookEcho(
    ctx: CanvasRenderingContext2D,
    tornado: HistoricalTornado,
    utcTimestamp: string
  ) {
    ctx.clearRect(0, 0, 768, 768);

    const idx = Math.max(
      0,
      tornado.nexrad.utcTimestamps.indexOf(utcTimestamp)
    );
    const frac =
      tornado.nexrad.utcTimestamps.length > 1
        ? idx / (tornado.nexrad.utcTimestamps.length - 1)
        : 0.5;

    const pts = tornado.path;
    const pIdx = Math.min(pts.length - 2, Math.floor(frac * (pts.length - 1)));
    const p0 = pts[pIdx];
    const p1 = pts[pIdx + 1] ?? p0;
    const subFrac = frac * (pts.length - 1) - pIdx;

    const worldX = p0.x + (p1.x - p0.x) * subFrac;
    const worldZ = p0.z + (p1.z - p0.z) * subFrac;

    const cx = ((worldX + 55) / 110) * 768;
    const cy = ((worldZ + 55) / 110) * 768;

    // 1. Forward-Flank Downdraft (FFD) Rain & Hail Core (Northeast of hook)
    const ffdGrad = ctx.createRadialGradient(
      cx + 85,
      cy - 70,
      15,
      cx + 85,
      cy - 70,
      230
    );
    ffdGrad.addColorStop(0, 'rgba(239, 68, 68, 0.82)'); // 55 dBZ Red hail core
    ffdGrad.addColorStop(0.38, 'rgba(250, 204, 21, 0.72)'); // 40 dBZ Yellow moderate rain
    ffdGrad.addColorStop(0.75, 'rgba(34, 197, 94, 0.55)'); // 25 dBZ Green light rain
    ffdGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = ffdGrad;
    ctx.beginPath();
    ctx.ellipse(cx + 85, cy - 70, 240, 145, -0.35, 0, Math.PI * 2);
    ctx.fill();

    // 2. Classic Cyclonic Hook Echo & 65+ dBZ Purple Debris Ball at Vortex Center
    const hookGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 95);
    hookGrad.addColorStop(0, 'rgba(232, 121, 249, 0.92)'); // 65+ dBZ Magenta/Purple TDS debris ball
    hookGrad.addColorStop(0.35, 'rgba(220, 38, 38, 0.85)'); // 55 dBZ Deep red hook
    hookGrad.addColorStop(0.7, 'rgba(250, 204, 21, 0.65)'); // 42 dBZ Yellow wrap
    hookGrad.addColorStop(1, 'rgba(34, 197, 94, 0)');
    ctx.fillStyle = hookGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 95, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawRadarScopeGrid(
    ctx: CanvasRenderingContext2D,
    tornado: HistoricalTornado,
    utcTimestamp: string,
    isLiveNoaa: boolean
  ) {
    // Subtle cyan Doppler range rings across the 3D terrain
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = 2;
    [120, 240, 355].forEach((radius) => {
      ctx.beginPath();
      ctx.arc(384, 384, radius, 0, Math.PI * 2);
      ctx.stroke();
    });

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(384, 20);
    ctx.lineTo(384, 748);
    ctx.moveTo(20, 384);
    ctx.lineTo(748, 384);
    ctx.stroke();

    // Top-left NEXRAD Station Stamp on the terrain canvas
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(24, 24, 410, 44);
    ctx.font = '900 20px monospace';
    ctx.fillStyle = isLiveNoaa ? '#38bdf8' : '#fbbf24';
    ctx.fillText(
      `NOAA NEXRAD ${tornado.nexrad.stationId} • ${utcTimestamp}`,
      38,
      52
    );
  }

  private fetchRadarImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  }
}
