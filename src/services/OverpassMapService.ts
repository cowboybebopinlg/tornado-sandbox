/**
 * @fileoverview Free OpenStreetMap Overpass API Vector Service for Real Highways,
 * Real Building Footprints, Municipal Water Towers, Farm Barns, and Forest Clusters.
 *
 * Real-World Data Extracted from OpenStreetMap (`overpass-api.de`):
 * 1. **Highways & Streets (`way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential)$"]`)**:
 *    Actual GPS road geometry projected into 3D world coordinates `[-50, 50]`.
 * 2. **Municipal Water Towers & Silos (`node/way["man_made"~"^(water_tower|silo|storage_tank)$"]`)**:
 *    Actual water tower locations in Moore, Joplin, El Reno, Tuscaloosa, Greensburg, etc.
 * 3. **Farm Barns & Agricultural Structures (`way["building"~"^(barn|farm_auxiliary|farm|hangar|warehouse)$"]` & `landuse=farmland`)**:
 *    Real rural farm structures and agricultural plots.
 * 4. **Residential & Urban Buildings (`way["building"]`)**:
 *    Real neighborhood houses, schools, and hospitals along the tornado's path.
 * 5. **Forests, Parks & Woodland Trees (`way/node["natural"~"^(wood|tree)$"]`, `way["landuse"~"^(forest|park|recreation_ground)$"]`)**:
 *    Real woodland polygons populated with evergreen tree clusters.
 */

import type {
  HistoricalTornado,
  PropCategory,
  RealWorldPropFeature,
  RegionalMapContext,
  RoadKind,
  RoadPoint2D,
  RoadSegment,
  SettlementZone,
} from '../types/sandbox';
import { GeoProjection } from './GeoProjection';

interface OverpassElement {
  type: 'way' | 'node';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
  geometry?: Array<{ lat: number; lon: number }>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

export class OverpassMapService {
  private cache = new Map<string, RegionalMapContext>();

  /**
   * Builds an immediate, historically grounded regional road & settlement layout from the
   * NOAA storm waypoints and real highway names while the live Overpass query streams in.
   */
  public buildCuratedRegionalContext(
    tornado: HistoricalTornado
  ): RegionalMapContext {
    const roads: RoadSegment[] = [];
    const settlements: SettlementZone[] = [];
    const realProps: RealWorldPropFeature[] = [];

    tornado.path.forEach((wp, index) => {
      const label = wp.landmark ?? `Sector ${index + 1}`;
      const isMajorTown =
        /moore|joplin|tuscaloosa|birmingham|xenia|greensburg|kissimmee|murphysboro|el reno|newcastle/i.test(
          label
        );
      const isSuburb =
        /bridge creek|jarrell|amber|diamond|concord|bellbrook|princeton|de soto/i.test(
          label
        );

      const density = isMajorTown
        ? 'urban'
        : isSuburb
        ? 'suburban'
        : 'rural';
      const radius = isMajorTown ? 16 : isSuburb ? 11 : 7;

      settlements.push({
        name: label,
        x: wp.x,
        z: wp.z,
        radius,
        density,
      });

      // Place a municipal water tower and town cluster at each historical town waypoint
      realProps.push({
        id: `waypoint-tower-${index}`,
        category: 'tower',
        x: clampCoord(wp.x + 2.8, -46, 46),
        z: clampCoord(wp.z - 2.4, -46, 46),
        label: `${label} Water Tower`,
        isRealOsm: false,
      });
    });

    const hwyNames = tornado.majorHighways;

    roads.push({
      id: `${tornado.id}-interstate-main`,
      name: hwyNames[0] ?? 'Interstate Hwy',
      kind: 'interstate',
      points: [
        { x: -48, z: 32 },
        { x: -16, z: 10 },
        { x: 14, z: -8 },
        { x: 48, z: -30 },
      ],
    });

    roads.push({
      id: `${tornado.id}-primary-ns`,
      name: hwyNames[1] ?? 'US Highway',
      kind: 'primary',
      points: [
        { x: -6, z: -48 },
        { x: -4, z: -15 },
        { x: -2, z: 18 },
        { x: 0, z: 48 },
      ],
    });

    roads.push({
      id: `${tornado.id}-primary-ew`,
      name: hwyNames[2] ?? 'State Highway',
      kind: 'primary',
      points: [
        { x: -48, z: -4 },
        { x: -12, z: -2 },
        { x: 20, z: -1 },
        { x: 48, z: 2 },
      ],
    });

    const gridLines = [-36, -24, -12, 0, 12, 24, 36];
    gridLines.forEach((coord, idx) => {
      roads.push({
        id: `${tornado.id}-grid-ew-${idx}`,
        name: hwyNames[3] ?? `County Rd ${100 + idx * 10}`,
        kind: 'local',
        points: [
          { x: -46, z: coord },
          { x: 0, z: coord },
          { x: 46, z: coord },
        ],
      });
      roads.push({
        id: `${tornado.id}-grid-ns-${idx}`,
        name: `Section Line Rd ${idx + 1}`,
        kind: 'local',
        points: [
          { x: coord, z: -46 },
          { x: coord, z: 0 },
          { x: coord, z: 46 },
        ],
      });
    });

    return {
      source: 'curated-fallback',
      roads,
      settlements,
      realProps,
      osmFeatureCount: 0,
    };
  }

  /**
   * Queries the free OpenStreetMap Overpass API for real highways, real building footprints,
   * real municipal water towers, farm barns, and forest/woodland features inside the storm sector.
   */
  public async fetchLiveOsmContext(
    tornado: HistoricalTornado
  ): Promise<RegionalMapContext> {
    const cached = this.cache.get(tornado.id);
    if (cached) return cached;

    const fallback = this.buildCuratedRegionalContext(tornado);

    // Clamp query bounding box to a ~0.18 deg window around centerGeo so Overpass responds rapidly (<2s)
    // even for long-track storms like Tri-State or Tuscaloosa
    const rawBbox = GeoProjection.getWorldBoundingBox(tornado);
    const maxHalfSpan = 0.11;
    const south = Math.max(rawBbox.south, tornado.centerGeo.lat - maxHalfSpan);
    const north = Math.min(rawBbox.north, tornado.centerGeo.lat + maxHalfSpan);
    const west = Math.max(rawBbox.west, tornado.centerGeo.lon - maxHalfSpan);
    const east = Math.min(rawBbox.east, tornado.centerGeo.lon + maxHalfSpan);
    const bboxStr = `${south.toFixed(4)},${west.toFixed(4)},${north.toFixed(4)},${east.toFixed(4)}`;

    const query = `
      [out:json][timeout:8];
      (
        way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"](${bboxStr});
        node["place"~"^(city|town|village|suburb|hamlet)$"](${bboxStr});
        node["man_made"~"^(water_tower|silo|storage_tank)$"](${bboxStr});
        way["man_made"~"^(water_tower|silo|storage_tank)$"](${bboxStr});
        way["building"~"^(barn|farm_auxiliary|farm|warehouse|industrial|school|hospital|house|residential|detached|apartments|retail|commercial|yes)$"](${bboxStr});
        way["natural"="wood"](${bboxStr});
        way["landuse"~"^(forest|farmland|orchard|recreation_ground)$"](${bboxStr});
        node["natural"="tree"](${bboxStr});
      );
      out body geom qt 360;
    `.trim();

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 7500);

      const response = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        body: `data=${encodeURIComponent(query)}`,
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        signal: controller.signal,
      });
      window.clearTimeout(timer);

      if (!response.ok) {
        return fallback;
      }

      const data = (await response.json()) as Partial<OverpassResponse>;
      if (!Array.isArray(data.elements)) {
        return fallback;
      }

      const osmRoads: RoadSegment[] = [];
      const osmSettlements: SettlementZone[] = [...fallback.settlements];
      const osmProps: RealWorldPropFeature[] = [];

      for (const el of data.elements) {
        const tags = el.tags ?? {};

        // 1. Parse Drivable OSM Highways & Streets
        if (el.type === 'way' && tags.highway && Array.isArray(el.geometry)) {
          const hw = tags.highway;
          const kind: RoadKind =
            hw === 'motorway' || hw === 'trunk'
              ? 'interstate'
              : hw === 'primary' || hw === 'secondary'
              ? 'primary'
              : 'local';

          const points: RoadPoint2D[] = [];
          for (const pt of el.geometry) {
            if (
              typeof pt?.lat !== 'number' ||
              typeof pt?.lon !== 'number' ||
              !Number.isFinite(pt.lat) ||
              !Number.isFinite(pt.lon)
            ) {
              continue;
            }
            const worldPt = GeoProjection.latLonToWorld(pt, tornado);
            if (
              Number.isFinite(worldPt.x) &&
              Number.isFinite(worldPt.z) &&
              Math.abs(worldPt.x) <= 54 &&
              Math.abs(worldPt.z) <= 54
            ) {
              points.push({
                x: clampCoord(worldPt.x, -50, 50),
                z: clampCoord(worldPt.z, -50, 50),
              });
            }
          }

          if (points.length >= 2) {
            osmRoads.push({
              id: `osm-way-${el.id}`,
              name: tags.ref || tags.name || 'Local Road',
              kind,
              points,
            });
          }
          continue;
        }

        // Compute geographic centroid of node or way polygon
        const centroid = this.extractCentroid(el);
        if (!centroid) continue;

        const worldPt = GeoProjection.latLonToWorld(centroid, tornado);
        if (
          !Number.isFinite(worldPt.x) ||
          !Number.isFinite(worldPt.z) ||
          Math.abs(worldPt.x) > 46 ||
          Math.abs(worldPt.z) > 46
        ) {
          continue;
        }

        // 2. Parse Real Town / Suburb / Village Settlement Nodes
        if (tags.place) {
          const place = tags.place;
          osmSettlements.push({
            name: tags.name ?? 'Town Center',
            x: worldPt.x,
            z: worldPt.z,
            radius: place === 'city' ? 18 : place === 'town' ? 12 : 8,
            density:
              place === 'city'
                ? 'urban'
                : place === 'town'
                ? 'suburban'
                : 'rural',
          });
          continue;
        }

        // 3. Parse Real Municipal Water Towers & Grain Silos
        if (
          tags.man_made === 'water_tower' ||
          tags.man_made === 'storage_tank' ||
          tags.man_made === 'silo'
        ) {
          const category: PropCategory =
            tags.man_made === 'silo' ? 'barn' : 'tower';
          osmProps.push({
            id: `osm-tower-${el.id}`,
            category,
            x: worldPt.x,
            z: worldPt.z,
            label: tags.name ?? 'Municipal Water Tower',
            isRealOsm: true,
          });
          continue;
        }

        // 4. Parse Real Building Footprints (Houses, Farm Barns, Schools, Hospitals)
        if (tags.building) {
          const bType = tags.building;
          const isBarn =
            /barn|farm|silo|agricultural|stable|shed|warehouse|hangar/i.test(
              bType
            );
          const category: PropCategory = isBarn ? 'barn' : 'house';

          // Infer building orientation from the first edge of its OSM footprint polygon
          let rotY = 0;
          if (Array.isArray(el.geometry) && el.geometry.length >= 2) {
            const p0 = GeoProjection.latLonToWorld(el.geometry[0], tornado);
            const p1 = GeoProjection.latLonToWorld(el.geometry[1], tornado);
            rotY = Math.atan2(p1.z - p0.z, p1.x - p0.x);
          }

          osmProps.push({
            id: `osm-bldg-${el.id}`,
            category,
            x: worldPt.x,
            z: worldPt.z,
            rotY,
            label: tags.name || tags['addr:street'] || bType,
            isRealOsm: true,
          });
          continue;
        }

        // 5. Parse Real Woodlands, Forests, Parks & Farmland Polygons
        if (
          tags.natural === 'wood' ||
          tags.natural === 'tree' ||
          tags.landuse === 'forest' ||
          tags.landuse === 'park' ||
          tags.landuse === 'recreation_ground' ||
          tags.landuse === 'orchard'
        ) {
          // Spawn a cluster of trees inside real OSM forest/woodland polygons
          const treeSamples =
            el.type === 'way' && Array.isArray(el.geometry)
              ? this.samplePointsAlongPolygon(el.geometry, tornado, 5)
              : [{ x: worldPt.x, z: worldPt.z }];

          treeSamples.forEach((pt, idx) => {
            osmProps.push({
              id: `osm-tree-${el.id}-${idx}`,
              category: 'tree',
              x: pt.x,
              z: pt.z,
              label: tags.name ?? 'Woodland',
              isRealOsm: true,
            });
          });
          continue;
        }

        if (tags.landuse === 'farmland') {
          osmProps.push({
            id: `osm-farm-${el.id}`,
            category: 'barn',
            x: worldPt.x,
            z: worldPt.z,
            label: tags.name ?? 'Farmland Barn',
            isRealOsm: true,
          });
        }
      }

      if (osmRoads.length >= 2 || osmProps.length >= 5) {
        const combinedRoads =
          osmRoads.length >= 4
            ? osmRoads
            : [...osmRoads, ...fallback.roads.slice(0, 6)];

        const combined: RegionalMapContext = {
          source: 'osm-overpass',
          roads: combinedRoads,
          settlements: osmSettlements,
          realProps: osmProps,
          osmFeatureCount: osmProps.length,
        };
        this.cache.set(tornado.id, combined);
        return combined;
      }
    } catch {
      // Fallback on offline/timeout
    }

    this.cache.set(tornado.id, fallback);
    return fallback;
  }

  private extractCentroid(
    el: OverpassElement
  ): { lat: number; lon: number } | null {
    if (
      typeof el.lat === 'number' &&
      typeof el.lon === 'number' &&
      Number.isFinite(el.lat) &&
      Number.isFinite(el.lon)
    ) {
      return { lat: el.lat, lon: el.lon };
    }
    if (
      el.center &&
      typeof el.center.lat === 'number' &&
      typeof el.center.lon === 'number'
    ) {
      return el.center;
    }
    if (Array.isArray(el.geometry) && el.geometry.length > 0) {
      let sumLat = 0;
      let sumLon = 0;
      let count = 0;
      for (const pt of el.geometry) {
        if (
          typeof pt?.lat === 'number' &&
          typeof pt?.lon === 'number' &&
          Number.isFinite(pt.lat) &&
          Number.isFinite(pt.lon)
        ) {
          sumLat += pt.lat;
          sumLon += pt.lon;
          count++;
        }
      }
      if (count > 0) {
        return { lat: sumLat / count, lon: sumLon / count };
      }
    }
    return null;
  }

  private samplePointsAlongPolygon(
    geometry: Array<{ lat: number; lon: number }>,
    tornado: HistoricalTornado,
    maxSamples: number
  ): Array<{ x: number; z: number }> {
    const out: Array<{ x: number; z: number }> = [];
    const step = Math.max(1, Math.floor(geometry.length / maxSamples));
    for (let i = 0; i < geometry.length && out.length < maxSamples; i += step) {
      const pt = geometry[i];
      if (
        typeof pt?.lat === 'number' &&
        typeof pt?.lon === 'number' &&
        Number.isFinite(pt.lat) &&
        Number.isFinite(pt.lon)
      ) {
        const w = GeoProjection.latLonToWorld(pt, tornado);
        if (Math.abs(w.x) <= 45 && Math.abs(w.z) <= 45) {
          out.push({
            x: w.x + (Math.random() - 0.5) * 1.8,
            z: w.z + (Math.random() - 0.5) * 1.8,
          });
        }
      }
    }
    return out;
  }
}

function clampCoord(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
