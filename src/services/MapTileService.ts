/**
 * @fileoverview Free, zero-API-key map tile mosaic composer for Three.js terrain draping.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Fetches 256x256 slippy map tiles from public,
 *   CORS-enabled tile servers (OpenStreetMap, CARTO Dark Matter, Esri World Imagery) and stitches
 *   a 3x3 mosaic onto an offscreen HTML5 Canvas centred on any historical tornado's coordinates.
 * - Open/Closed Principle (OCP): New tile providers can be registered in `TILE_PROVIDERS` without
 *   modifying the 3D terrain engine or React components.
 */

import * as THREE from 'three';
import type { GeoCoordinate, MapBasemapStyle } from '../types/sandbox';
import { GeoProjection } from './GeoProjection';

export interface TileProviderConfig {
  id: MapBasemapStyle;
  label: string;
  attribution: string;
  buildUrl: (z: number, x: number, y: number) => string;
}

export const TILE_PROVIDERS: Record<
  Exclude<MapBasemapStyle, 'biome-procedural'>,
  TileProviderConfig
> = {
  'osm-standard': {
    id: 'osm-standard',
    label: 'Street Map (OSM)',
    attribution: '© OpenStreetMap contributors',
    buildUrl: (z, x, y) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`,
  },
  'carto-dark': {
    id: 'carto-dark',
    label: 'Radar Dark Map',
    attribution: '© OpenStreetMap, © CARTO',
    buildUrl: (z, x, y) =>
      `https://a.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}.png`,
  },
  'esri-satellite': {
    id: 'esri-satellite',
    label: 'Satellite View',
    attribution: '© Esri World Imagery',
    buildUrl: (z, x, y) =>
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
  },
};

const TILE_PIXEL_SIZE = 256;
const GRID_RADIUS = 1; // 3x3 tile grid (768x768 canvas)

export class MapTileService {
  private textureCache = new Map<string, THREE.CanvasTexture>();
  private activeRequestId = 0;

  /**
   * Loads and stitches a 3x3 slippy map tile mosaic centred on `centerGeo` at `zoom`,
   * returning a Three.js `CanvasTexture` ready to be applied to the 3D terrain mesh.
   */
  public async loadTerrainMapTexture(
    centerGeo: GeoCoordinate,
    zoom: number,
    style: Exclude<MapBasemapStyle, 'biome-procedural'>
  ): Promise<THREE.CanvasTexture | null> {
    const cacheKey = `${style}:${zoom}:${centerGeo.lat.toFixed(3)}:${centerGeo.lon.toFixed(3)}`;
    const cached = this.textureCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const requestId = ++this.activeRequestId;
    const provider = TILE_PROVIDERS[style];
    const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
      centerGeo,
      zoom
    );
    const centerTileX = Math.floor(tileX);
    const centerTileY = Math.floor(tileY);

    const gridWidth = GRID_RADIUS * 2 + 1;
    const canvas = document.createElement('canvas');
    canvas.width = gridWidth * TILE_PIXEL_SIZE;
    canvas.height = gridWidth * TILE_PIXEL_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Fill fallback base tone while tiles stream in
    ctx.fillStyle = style === 'carto-dark' ? '#0f172a' : '#1e293b';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    texture.needsUpdate = true;

    const tilePromises: Promise<void>[] = [];

    for (let dy = -GRID_RADIUS; dy <= GRID_RADIUS; dy++) {
      for (let dx = -GRID_RADIUS; dx <= GRID_RADIUS; dx++) {
        const tx = centerTileX + dx;
        const ty = centerTileY + dy;
        const drawX = (dx + GRID_RADIUS) * TILE_PIXEL_SIZE;
        const drawY = (dy + GRID_RADIUS) * TILE_PIXEL_SIZE;
        const url = provider.buildUrl(zoom, tx, ty);

        const p = this.fetchTileImage(url)
          .then((img) => {
            if (requestId !== this.activeRequestId) return;
            ctx.drawImage(
              img,
              drawX,
              drawY,
              TILE_PIXEL_SIZE,
              TILE_PIXEL_SIZE
            );
            texture.needsUpdate = true;
          })
          .catch(() => {
            // Draw subtle fallback grid cell if offline
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.2)';
            ctx.strokeRect(
              drawX,
              drawY,
              TILE_PIXEL_SIZE,
              TILE_PIXEL_SIZE
            );
          });

        tilePromises.push(p);
      }
    }

    await Promise.allSettled(tilePromises);

    if (requestId === this.activeRequestId) {
      this.textureCache.set(cacheKey, texture);
    }
    return texture;
  }

  private fetchTileImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  }
}
