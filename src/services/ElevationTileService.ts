/**
 * @fileoverview Free, zero-API-key Real-World Digital Elevation Model (DEM) Service.
 *
 * Data Source:
 * - AWS Registry of Open Data — Mapzen / Tilezen Terrain Tiles (`terrarium` PNG format):
 *   `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`
 * - Derived from USGS 3DEP / NASA SRTM digital elevation models.
 * - Encoding Formula: `elevationMeters = (R * 256 + G + B / 256) - 32768`
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Fetches the 3x3 slippy tile mosaic for a historical
 *   tornado's GPS coordinates, decodes the RGB heightfield into meters above sea level, and
 *   resamples it onto our 97x97 Three.js terrain vertex grid (`RealElevationGrid`).
 */

import type { GeoCoordinate, RealElevationGrid } from '../types/sandbox';
import { GeoProjection } from './GeoProjection';

const TILE_SIZE = 256;
const GRID_RADIUS = 1; // 3x3 tile mosaic (768x768 pixels)

export class ElevationTileService {
  private cache = new Map<string, RealElevationGrid>();

  /**
   * Fetches and decodes a real-world DEM elevation grid (`gridSize x gridSize`) centred on
   * `centerGeo` at `zoom`. Returns `null` if offline or unreachable.
   */
  public async loadRealElevationGrid(
    centerGeo: GeoCoordinate,
    zoom: number,
    gridSize = 97
  ): Promise<RealElevationGrid | null> {
    const cacheKey = `${zoom}:${centerGeo.lat.toFixed(3)}:${centerGeo.lon.toFixed(3)}:${gridSize}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;

    const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
      centerGeo,
      zoom
    );
    const centerTx = Math.floor(tileX);
    const centerTy = Math.floor(tileY);

    const mosaicTiles = GRID_RADIUS * 2 + 1;
    const canvas = document.createElement('canvas');
    canvas.width = mosaicTiles * TILE_SIZE;
    canvas.height = mosaicTiles * TILE_SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    let loadedTiles = 0;
    const promises: Promise<void>[] = [];

    for (let dy = -GRID_RADIUS; dy <= GRID_RADIUS; dy++) {
      for (let dx = -GRID_RADIUS; dx <= GRID_RADIUS; dx++) {
        const tx = centerTx + dx;
        const ty = centerTy + dy;
        const drawX = (dx + GRID_RADIUS) * TILE_SIZE;
        const drawY = (dy + GRID_RADIUS) * TILE_SIZE;
        const url = `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${zoom}/${tx}/${ty}.png`;

        const p = this.fetchImage(url)
          .then((img) => {
            ctx.drawImage(img, drawX, drawY, TILE_SIZE, TILE_SIZE);
            loadedTiles++;
          })
          .catch(() => {
            // Ignore failed tile
          });
        promises.push(p);
      }
    }

    await Promise.allSettled(promises);
    if (loadedTiles < 3) {
      return null;
    }

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const totalVertices = gridSize * gridSize;
    const meters = new Float32Array(totalVertices);
    const heights = new Float32Array(totalVertices);

    let minMeters = Infinity;
    let maxMeters = -Infinity;

    for (let gz = 0; gz < gridSize; gz++) {
      for (let gx = 0; gx < gridSize; gx++) {
        const u = gx / (gridSize - 1);
        const v = gz / (gridSize - 1);
        const px = Math.min(
          canvas.width - 1,
          Math.max(0, Math.floor(u * (canvas.width - 1)))
        );
        const py = Math.min(
          canvas.height - 1,
          Math.max(0, Math.floor(v * (canvas.height - 1)))
        );

        const idx = (py * canvas.width + px) * 4;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];

        // Terrarium RGB to meters formula
        const elevM = r * 256 + g + b / 256 - 32768;
        const clampedM =
          Number.isFinite(elevM) && elevM > -500 && elevM < 6000 ? elevM : 300;

        const vIdx = gz * gridSize + gx;
        meters[vIdx] = clampedM;
        if (clampedM < minMeters) minMeters = clampedM;
        if (clampedM > maxMeters) maxMeters = clampedM;
      }
    }

    // Smooth and normalize into 3D world units [0, 1] relative to regional relief
    const span = Math.max(25, maxMeters - minMeters);
    for (let i = 0; i < totalVertices; i++) {
      heights[i] = (meters[i] - minMeters) / span;
    }

    const grid: RealElevationGrid = {
      gridSize,
      minMeters: Math.round(minMeters),
      maxMeters: Math.round(maxMeters),
      heights,
      meters,
    };

    this.cache.set(cacheKey, grid);
    return grid;
  }

  /**
   * Bilinearly samples the normalized 3D height and real-world meters at world coordinates `(x, z)` in `[-55, 55]`.
   */
  public static sampleGrid(
    grid: RealElevationGrid,
    worldX: number,
    worldZ: number
  ): { normalizedHeight: number; elevationMeters: number } {
    const u = Math.min(1, Math.max(0, (worldX + 55) / 110));
    const v = Math.min(1, Math.max(0, (worldZ + 55) / 110));

    const gx = u * (grid.gridSize - 1);
    const gz = v * (grid.gridSize - 1);

    const x0 = Math.floor(gx);
    const z0 = Math.floor(gz);
    const x1 = Math.min(grid.gridSize - 1, x0 + 1);
    const z1 = Math.min(grid.gridSize - 1, z0 + 1);

    const fx = gx - x0;
    const fz = gz - z0;

    const i00 = z0 * grid.gridSize + x0;
    const i10 = z0 * grid.gridSize + x1;
    const i01 = z1 * grid.gridSize + x0;
    const i11 = z1 * grid.gridSize + x1;

    const h0 = grid.heights[i00] * (1 - fx) + grid.heights[i10] * fx;
    const h1 = grid.heights[i01] * (1 - fx) + grid.heights[i11] * fx;
    const normalizedHeight = h0 * (1 - fz) + h1 * fz;

    const m0 = grid.meters[i00] * (1 - fx) + grid.meters[i10] * fx;
    const m1 = grid.meters[i01] * (1 - fx) + grid.meters[i11] * fx;
    const elevationMeters = m0 * (1 - fz) + m1 * fz;

    return { normalizedHeight, elevationMeters };
  }

  private fetchImage(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  }
}
