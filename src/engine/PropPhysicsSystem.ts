/**
 * @fileoverview Instanced 3D building & tree placement prioritizing Real-World OpenStreetMap
 * building footprints, water towers, farm barns, and forest polygons, supplemented by
 * road-frontage alignment along real OSM highways.
 *
 * Real-World Data Priority Pipeline:
 * 1. **Tier 1 — Direct OpenStreetMap Footprints (`mapContext.realProps`)**:
 *    Every real OSM house, school, hospital, farm barn, municipal water tower, and woodland
 *    polygon returned by Overpass is placed at its exact projected 3D GPS coordinate `(x, z)`
 *    and aligned to its OSM building polygon edge or nearest street (`rotY`), avoiding road lanes.
 * 2. **Tier 2 — Real OSM Road-Frontage & Settlement Zoning Fill**:
 *    Remaining slots in the 280-instance pool snap along the real OSM highway/street segments
 *    (`roadSystem.sampleRoadsideLot`) and use the real town settlement zones (`SettlementZone[]`).
 */

import * as THREE from 'three';
import type {
  BiomeType,
  PropCategory,
  RegionalMapContext,
  SettlementZone,
  TerrainSettings,
} from '../types/sandbox';
import { BuildingGeometryFactory } from './BuildingGeometryFactory';
import type { RoadNetworkSystem } from './RoadNetworkSystem';

export const TOTAL_PROP_POOL = 280;

interface PropEntity {
  category: PropCategory;
  localIndex: number;
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  rot: THREE.Euler;
  baseScale: number;
  isAirborne: boolean;
  orbitAngle: number;
  orbitHeight: number;
  minEfToLift: number;
}

export interface PropDamageCounts {
  destroyedCount: number;
  totalProps: number;
  housesHit: number;
  barnsHit: number;
  treesHit: number;
  towersHit: number;
  /** World-space position of a newly lifted structure (house/barn/tower) to trigger a transformer power flash. */
  powerFlashPos: THREE.Vector3 | null;
}

export class PropPhysicsSystem {
  private meshes: Record<PropCategory, THREE.InstancedMesh>;
  private props: PropEntity[] = [];
  private categoryTotals: Record<PropCategory, number> = {
    house: 0,
    barn: 0,
    tower: 0,
    tree: 0,
  };
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    const geometries = BuildingGeometryFactory.createAllGeometries();
    const sharedMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true,
    });

    this.meshes = {
      house: new THREE.InstancedMesh(geometries.house, sharedMat.clone(), TOTAL_PROP_POOL),
      barn: new THREE.InstancedMesh(geometries.barn, sharedMat.clone(), TOTAL_PROP_POOL),
      tower: new THREE.InstancedMesh(geometries.tower, sharedMat.clone(), TOTAL_PROP_POOL),
      tree: new THREE.InstancedMesh(geometries.tree, sharedMat.clone(), TOTAL_PROP_POOL),
    };

    scene.add(this.meshes.house, this.meshes.barn, this.meshes.tower, this.meshes.tree);
  }

  private classifyZoneAt(
    x: number,
    z: number,
    settlements: SettlementZone[],
    biome: BiomeType
  ): 'urban' | 'suburban' | 'rural' {
    let bestZone: 'urban' | 'suburban' | 'rural' =
      biome === 'town' ? 'suburban' : 'rural';

    for (const s of settlements) {
      const dist = Math.hypot(x - s.x, z - s.z);
      if (dist <= s.radius) {
        if (s.density === 'urban') return 'urban';
        if (s.density === 'suburban') bestZone = 'suburban';
      }
    }
    return bestZone;
  }

  /**
   * Places 3D houses, barns, water towers, and trees prioritizing real OpenStreetMap features
   * (`mapContext.realProps`) and real OSM road frontages.
   */
  public resetProps(
    biome: BiomeType,
    sampleHeight: (x: number, z: number) => number,
    roadSystem?: RoadNetworkSystem,
    mapContext?: RegionalMapContext
  ) {
    this.props = [];
    this.categoryTotals = { house: 0, barn: 0, tower: 0, tree: 0 };

    const settlements = mapContext?.settlements ?? [];
    const realFeatures = mapContext?.realProps ?? [];
    const housePalette = [0xfef08a, 0xbae6fd, 0xfecdd3, 0xe2e8f0, 0xd9f99d];
    const color = new THREE.Color();

    for (let i = 0; i < TOTAL_PROP_POOL; i++) {
      let x = 0;
      let z = 0;
      let rotY = 0;
      let category: PropCategory = 'tree';

      // TIER 1: Place directly from Real OpenStreetMap Building / Water Tower / Barn / Forest feature!
      if (i < realFeatures.length) {
        const feat = realFeatures[i];
        x = feat.x;
        z = feat.z;
        rotY = feat.rotY ?? Math.random() * Math.PI * 2;
        category = feat.category;

        // Nudge slightly if an OSM building centroid sits too close to a wide 3D highway ribbon
        if (roadSystem && roadSystem.isPointOnAnyRoad(x, z, 1.85)) {
          x += 2.2;
          z += 2.2;
        }
      } else {
        // TIER 2: Fill remaining slots along real OSM road frontages and settlement zones
        const snapToRoad = roadSystem && Math.random() < 0.74;
        const lot = snapToRoad ? roadSystem.sampleRoadsideLot(true) : null;

        x = lot ? lot.x : (Math.random() - 0.5) * 90;
        z = lot ? lot.z : (Math.random() - 0.5) * 90;
        rotY = lot ? lot.facingAngle : Math.random() * Math.PI * 2;

        if (!lot && roadSystem) {
          for (let retry = 0; retry < 5; retry++) {
            if (!roadSystem.isPointOnAnyRoad(x, z, 1.85)) break;
            x = (Math.random() - 0.5) * 90;
            z = (Math.random() - 0.5) * 90;
          }
        }

        const zone = this.classifyZoneAt(x, z, settlements, biome);
        const r = Math.random();

        if (biome === 'town' || zone === 'urban') {
          if (r < 0.56) category = 'house';
          else if (r < 0.66) category = 'tower';
          else if (r < 0.76) category = 'barn';
          else category = 'tree';
        } else if (zone === 'suburban') {
          if (r < 0.44) category = 'house';
          else if (r < 0.6) category = 'barn';
          else if (r < 0.68) category = 'tower';
          else category = 'tree';
        } else if (biome === 'plains') {
          if (r < 0.42) category = 'barn';
          else if (r < 0.58) category = 'house';
          else if (r < 0.64) category = 'tower';
          else category = 'tree';
        } else {
          if (lot && r < 0.45) category = 'house';
          else if (lot && r < 0.68) category = 'barn';
          else if (r < 0.08) category = 'tower';
          else category = 'tree';
        }
      }

      const localIndex = this.categoryTotals[category]++;
      const y = sampleHeight(x, z);

      const baseScale =
        category === 'tower'
          ? 0.95 + Math.random() * 0.3
          : category === 'barn'
          ? 0.85 + Math.random() * 0.35
          : 0.85 + Math.random() * 0.45;

      const minEfToLift =
        category === 'tree'
          ? 1
          : category === 'house'
          ? 2
          : category === 'barn'
          ? 2
          : 3;

      this.props.push({
        category,
        localIndex,
        basePos: new THREE.Vector3(x, y, z),
        pos: new THREE.Vector3(x, y, z),
        rot: new THREE.Euler(0, rotY, 0),
        baseScale,
        isAirborne: false,
        orbitAngle: Math.random() * Math.PI * 2,
        orbitHeight: 1.5 + Math.random() * 16,
        minEfToLift,
      });

      if (category === 'house') {
        color.setHex(housePalette[i % housePalette.length]);
        this.meshes.house.setColorAt(localIndex, color);
      } else if (category === 'barn') {
        color.setHex(i % 3 === 0 ? 0xfca5a5 : 0xffffff);
        this.meshes.barn.setColorAt(localIndex, color);
      } else if (category === 'tower') {
        color.setHex(i % 2 === 0 ? 0xffffff : 0xfde047);
        this.meshes.tower.setColorAt(localIndex, color);
      } else {
        color.setHex(i % 2 === 0 ? 0xffffff : 0xbbf7d0);
        this.meshes.tree.setColorAt(localIndex, color);
      }
    }

    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (const cat of ['house', 'barn', 'tower', 'tree'] as PropCategory[]) {
      const mesh = this.meshes[cat];
      for (let i = this.categoryTotals[cat]; i < TOTAL_PROP_POOL; i++) {
        mesh.setMatrixAt(i, this.dummy.matrix);
      }
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  public update(
    dt: number,
    tornadoPos: THREE.Vector3,
    damageRadius: number,
    efScale: number,
    terrain: TerrainSettings,
    isChaserGroundScale = false
  ): PropDamageCounts {
    const visibleCount = Math.floor(TOTAL_PROP_POOL * terrain.propDensity);
    const dragFactor = 1.15 - terrain.roughness * 0.55;
    // In Storm Chaser street-level mode, scale houses (~2.3x truck height), barns & water towers
    // to true life-size proportions next to the 0.085-scale pickup truck!
    const worldScaleMultiplier = isChaserGroundScale ? 0.28 : 1.0;
    const orbitTimeScale = isChaserGroundScale ? 0.42 : 1.0;

    let destroyedCount = 0;
    let housesHit = 0;
    let barnsHit = 0;
    let treesHit = 0;
    let towersHit = 0;
    let powerFlashPos: THREE.Vector3 | null = null;

    for (let i = 0; i < TOTAL_PROP_POOL; i++) {
      const p = this.props[i];
      if (!p) continue;
      const mesh = this.meshes[p.category];

      if (i >= visibleCount) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(p.localIndex, this.dummy.matrix);
        continue;
      }

      const dist = Math.hypot(p.pos.x - tornadoPos.x, p.pos.z - tornadoPos.z);

      if (!p.isAirborne && dist < damageRadius * dragFactor && efScale >= p.minEfToLift) {
        p.isAirborne = true;
        if (!powerFlashPos && (p.category === 'house' || p.category === 'barn' || p.category === 'tower')) {
          powerFlashPos = p.basePos.clone();
        }
      }

      if (p.isAirborne) {
        destroyedCount++;
        if (p.category === 'house') housesHit++;
        else if (p.category === 'barn') barnsHit++;
        else if (p.category === 'tower') towersHit++;
        else treesHit++;

        p.orbitAngle += dt * (4.5 + efScale * 1.35) * orbitTimeScale;
        const orbitR = damageRadius * (0.55 + (i % 7) * 0.14);
        const targetY = tornadoPos.y + p.orbitHeight * (0.55 + efScale * 0.16);
        p.pos.x = THREE.MathUtils.lerp(
          p.pos.x,
          tornadoPos.x + Math.cos(p.orbitAngle) * orbitR,
          dt * 5 * orbitTimeScale
        );
        p.pos.z = THREE.MathUtils.lerp(
          p.pos.z,
          tornadoPos.z + Math.sin(p.orbitAngle) * orbitR,
          dt * 5 * orbitTimeScale
        );
        p.pos.y = THREE.MathUtils.lerp(p.pos.y, targetY, dt * 2.5 * orbitTimeScale);
        p.rot.x += dt * 5.5 * orbitTimeScale;
        p.rot.y += dt * 7.5 * orbitTimeScale;
      }

      this.dummy.position.copy(p.pos);
      this.dummy.rotation.copy(p.rot);
      this.dummy.scale.setScalar(p.baseScale * worldScaleMultiplier);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(p.localIndex, this.dummy.matrix);
    }

    this.meshes.house.instanceMatrix.needsUpdate = true;
    this.meshes.barn.instanceMatrix.needsUpdate = true;
    this.meshes.tower.instanceMatrix.needsUpdate = true;
    this.meshes.tree.instanceMatrix.needsUpdate = true;

    return {
      destroyedCount,
      totalProps: visibleCount,
      housesHit,
      barnsHit,
      treesHit,
      towersHit,
      powerFlashPos,
    };
  }
}
