/**
 * @fileoverview Instanced 3D building & tree placement prioritizing Real-World OpenStreetMap
 * building footprints, water towers, farm barns, and forest polygons, with multi-variant
 * textured CC0 Kenney GLB models and calibrated life-size ground scale.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {
  BiomeType,
  DamageSurveyReport,
  PropCategory,
  RegionalMapContext,
  SettlementZone,
  TerrainSettings,
} from '../types/sandbox';
import { BuildingGeometryFactory } from './BuildingGeometryFactory';
import type { RoadNetworkSystem } from './RoadNetworkSystem';

export const TOTAL_PROP_POOL = 280;
const DEBRIS_PLANK_COUNT = 160;

interface PropEntity {
  category: PropCategory;
  variantIndex: number;
  localIndex: number;
  basePos: THREE.Vector3;
  pos: THREE.Vector3;
  rot: THREE.Euler;
  baseScale: number;
  isDamaged: boolean;
  rubbleTiltX: number;
  rubbleTiltZ: number;
  minEfToLift: number;
}

interface DebrisPiece {
  active: boolean;
  orbitAngle: number;
  orbitHeight: number;
  orbitRadiusMult: number;
  spinSpeed: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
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
  /** Category of a newly damaged prop this frame for object-accurate destruction audio. */
  newlyDamagedCategory: PropCategory | null;
}

interface VariantPool {
  mesh: THREE.InstancedMesh;
  count: number;
  normalizedScale: number;
  isTexturedGlb: boolean;
}

export class PropPhysicsSystem {
  private variantPools: Record<PropCategory, VariantPool[]>;
  private debrisMesh: THREE.InstancedMesh;
  private debrisPieces: DebrisPiece[] = [];
  private props: PropEntity[] = [];
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    const geometries = BuildingGeometryFactory.createAllGeometries();
    const sharedMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.08,
      flatShading: true,
    });

    const createPool = (geo: THREE.BufferGeometry): VariantPool => {
      const mesh = new THREE.InstancedMesh(geo, sharedMat.clone(), TOTAL_PROP_POOL);
      scene.add(mesh);
      return { mesh, count: 0, normalizedScale: 1.0, isTexturedGlb: false };
    };

    // 4 house variants, 2 barn variants, 1 water tower, 2 tree variants
    this.variantPools = {
      house: [
        createPool(geometries.house),
        createPool(geometries.house),
        createPool(geometries.house),
        createPool(geometries.house),
      ],
      barn: [
        createPool(geometries.barn),
        createPool(geometries.barn),
      ],
      tower: [createPool(geometries.tower)],
      tree: [
        createPool(geometries.tree),
        createPool(geometries.tree),
      ],
    };

    // Swirling small wood planks, roofing sheets & snapped branches (replaces flying whole houses)
    const plankGeo = new THREE.BoxGeometry(0.45, 0.06, 0.16);
    const plankMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.88,
      metalness: 0.12,
      flatShading: true,
    });
    this.debrisMesh = new THREE.InstancedMesh(
      plankGeo,
      plankMat,
      DEBRIS_PLANK_COUNT
    );
    const plankPalette = [0x92400e, 0xb45309, 0x64748b, 0x475569, 0x166534, 0xd97706];
    const c = new THREE.Color();
    for (let i = 0; i < DEBRIS_PLANK_COUNT; i++) {
      c.setHex(plankPalette[i % plankPalette.length]);
      this.debrisMesh.setColorAt(i, c);
      this.debrisPieces.push({
        active: false,
        orbitAngle: Math.random() * Math.PI * 2,
        orbitHeight: 0.6 + Math.random() * 14,
        orbitRadiusMult: 0.42 + Math.random() * 0.68,
        spinSpeed: 4 + Math.random() * 6,
        scaleX: 0.6 + Math.random() * 1.1,
        scaleY: 0.8 + Math.random() * 0.6,
        scaleZ: 0.6 + Math.random() * 1.2,
      });
    }
    if (this.debrisMesh.instanceColor) this.debrisMesh.instanceColor.needsUpdate = true;
    scene.add(this.debrisMesh);

    this.loadRealisticGlbAssets();
  }

  /**
   * Loads textured CC0 Kenney GLB building & tree variants (with their `Textures/colormap.png`)
   * and normalizes each mesh's bounding-box height so every variant matches realistic scale.
   */
  private loadRealisticGlbAssets() {
    const loader = new GLTFLoader();
    const base = import.meta.env.BASE_URL;
    const box = new THREE.Box3();
    const size = new THREE.Vector3();

    const targets: {
      cat: PropCategory;
      variantIdx: number;
      file: string;
      targetOverheadHeight: number;
    }[] = [
      { cat: 'house', variantIdx: 0, file: 'models/city/building_a.glb', targetOverheadHeight: 1.35 },
      { cat: 'house', variantIdx: 1, file: 'models/city/building_b.glb', targetOverheadHeight: 1.95 },
      { cat: 'house', variantIdx: 2, file: 'models/city/building_c.glb', targetOverheadHeight: 1.65 },
      { cat: 'house', variantIdx: 3, file: 'models/city/building_d.glb', targetOverheadHeight: 1.55 },
      { cat: 'barn', variantIdx: 0, file: 'models/city/building_garage.glb', targetOverheadHeight: 1.15 },
      { cat: 'tree', variantIdx: 0, file: 'models/nature/tree.glb', targetOverheadHeight: 1.75 },
    ];

    for (const { cat, variantIdx, file, targetOverheadHeight } of targets) {
      loader.load(
        `${base}${file}`,
        (gltf) => {
          let foundMesh: THREE.Mesh | null = null;
          gltf.scene.traverse((child) => {
            if (!foundMesh && (child as THREE.Mesh).isMesh) {
              foundMesh = child as THREE.Mesh;
            }
          });
          if (!foundMesh) return;

          const mesh = foundMesh as THREE.Mesh;
          const pool = this.variantPools[cat][variantIdx];
          if (!pool) return;

          mesh.geometry.computeBoundingBox();
          if (mesh.geometry.boundingBox) {
            box.copy(mesh.geometry.boundingBox);
            box.getSize(size);
            if (size.y > 0.05) {
              pool.normalizedScale = targetOverheadHeight / size.y;
            }
          }

          pool.mesh.geometry.dispose();
          pool.mesh.geometry = mesh.geometry;

          // Ensure textured material renders vividly without dark tinting
          const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
          mat.color.set('#ffffff');
          mat.roughness = 0.78;
          mat.metalness = 0.05;
          mat.needsUpdate = true;
          pool.mesh.material = mat;
          pool.isTexturedGlb = true;

          // Reset instanceColor to white so colormap texture shows in full true color
          const white = new THREE.Color('#ffffff');
          for (let i = 0; i < TOTAL_PROP_POOL; i++) {
            pool.mesh.setColorAt(i, white);
          }
          if (pool.mesh.instanceColor) {
            pool.mesh.instanceColor.needsUpdate = true;
          }
        },
        undefined,
        () => {
          // Keep procedural fallback geometry cleanly on offline/load failure
        }
      );
    }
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
    for (const piece of this.debrisPieces) {
      piece.active = false;
    }
    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (let i = 0; i < DEBRIS_PLANK_COUNT; i++) {
      this.debrisMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.debrisMesh.instanceMatrix.needsUpdate = true;

    for (const cat of ['house', 'barn', 'tower', 'tree'] as PropCategory[]) {
      for (const pool of this.variantPools[cat]) {
        pool.count = 0;
      }
    }

    const settlements = mapContext?.settlements ?? [];
    const realFeatures = mapContext?.realProps ?? [];
    const housePalette = [0xfef08a, 0xbae6fd, 0xfecdd3, 0xe2e8f0, 0xd9f99d];
    const color = new THREE.Color();

    for (let i = 0; i < TOTAL_PROP_POOL; i++) {
      let x = 0;
      let z = 0;
      let rotY = 0;
      let category: PropCategory = 'tree';

      if (i < realFeatures.length) {
        const feat = realFeatures[i];
        x = feat.x;
        z = feat.z;
        rotY = feat.rotY ?? Math.random() * Math.PI * 2;
        category = feat.category;

        if (roadSystem && roadSystem.isPointOnAnyRoad(x, z, 1.85)) {
          x += 2.2;
          z += 2.2;
        }
      } else {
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

      const pools = this.variantPools[category];
      const variantIndex = i % pools.length;
      const pool = pools[variantIndex];
      const localIndex = pool.count++;
      const y = sampleHeight(x, z);

      const baseScale =
        category === 'tower'
          ? 0.95 + Math.random() * 0.25
          : category === 'barn'
          ? 0.9 + Math.random() * 0.25
          : 0.88 + Math.random() * 0.32;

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
        variantIndex,
        localIndex,
        basePos: new THREE.Vector3(x, y, z),
        pos: new THREE.Vector3(x, y, z),
        rot: new THREE.Euler(0, rotY, 0),
        baseScale,
        isDamaged: false,
        rubbleTiltX: (Math.random() - 0.5) * 0.45,
        rubbleTiltZ: (Math.random() - 0.5) * 0.45,
        minEfToLift,
      });

      if (pool.isTexturedGlb) {
        color.setHex(0xffffff);
      } else if (category === 'house') {
        color.setHex(housePalette[i % housePalette.length]);
      } else if (category === 'barn') {
        color.setHex(i % 3 === 0 ? 0xfca5a5 : 0xffffff);
      } else if (category === 'tower') {
        color.setHex(i % 2 === 0 ? 0xffffff : 0xfde047);
      } else {
        color.setHex(i % 2 === 0 ? 0xffffff : 0xbbf7d0);
      }
      pool.mesh.setColorAt(localIndex, color);
    }

    this.dummy.scale.setScalar(0);
    this.dummy.updateMatrix();
    for (const cat of ['house', 'barn', 'tower', 'tree'] as PropCategory[]) {
      for (const pool of this.variantPools[cat]) {
        for (let i = pool.count; i < TOTAL_PROP_POOL; i++) {
          pool.mesh.setMatrixAt(i, this.dummy.matrix);
        }
        if (pool.mesh.instanceColor) pool.mesh.instanceColor.needsUpdate = true;
      }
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
    // Calibrated against TRUCK_SCALE = 0.085 (truck is 0.16 units tall):
    // 0.26x puts 1-story houses at ~0.35 units (~13 ft), 2-story at ~0.52 units (~20 ft), trees at ~0.46 units (~17 ft).
    const worldScaleMultiplier = isChaserGroundScale ? 0.26 : 1.0;
    const orbitTimeScale = isChaserGroundScale ? 0.42 : 1.0;

    let destroyedCount = 0;
    let housesHit = 0;
    let barnsHit = 0;
    let treesHit = 0;
    let towersHit = 0;
    let powerFlashPos: THREE.Vector3 | null = null;
    let newlyDamagedCategory: PropCategory | null = null;

    for (let i = 0; i < TOTAL_PROP_POOL; i++) {
      const p = this.props[i];
      if (!p) continue;
      const pool = this.variantPools[p.category][p.variantIndex];
      const mesh = pool.mesh;

      if (i >= visibleCount) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        mesh.setMatrixAt(p.localIndex, this.dummy.matrix);
        continue;
      }

      const dist = Math.hypot(p.pos.x - tornadoPos.x, p.pos.z - tornadoPos.z);

      if (!p.isDamaged && dist < damageRadius * dragFactor && efScale >= p.minEfToLift) {
        p.isDamaged = true;
        if (!newlyDamagedCategory) {
          newlyDamagedCategory = p.category;
        }
        if (!powerFlashPos && (p.category === 'house' || p.category === 'barn' || p.category === 'tower')) {
          powerFlashPos = p.basePos.clone();
        }
        // Activate a burst of small debris planks/branches in the funnel
        const burstStart = (i * 3) % DEBRIS_PLANK_COUNT;
        for (let b = 0; b < 4; b++) {
          const dPiece = this.debrisPieces[(burstStart + b) % DEBRIS_PLANK_COUNT];
          dPiece.active = true;
          dPiece.orbitAngle = Math.random() * Math.PI * 2;
        }
      }

      this.dummy.position.copy(p.pos);
      if (p.isDamaged) {
        destroyedCount++;
        if (p.category === 'house') housesHit++;
        else if (p.category === 'barn') barnsHit++;
        else if (p.category === 'tower') towersHit++;
        else treesHit++;

        // Grounded realistic structural damage:
        // - Trees snap & topple sideways on the ground
        // - Houses/barns/towers collapse into low, tilted foundation rubble
        if (p.category === 'tree') {
          this.dummy.rotation.set(1.22, p.rot.y, p.rubbleTiltZ);
          const s = p.baseScale * worldScaleMultiplier * pool.normalizedScale;
          this.dummy.scale.set(s * 0.85, s * 0.72, s * 0.85);
        } else {
          this.dummy.rotation.set(p.rubbleTiltX, p.rot.y, p.rubbleTiltZ);
          const s = p.baseScale * worldScaleMultiplier * pool.normalizedScale;
          this.dummy.scale.set(s * 1.05, s * 0.22, s * 1.05);
        }
      } else {
        this.dummy.rotation.copy(p.rot);
        this.dummy.scale.setScalar(
          p.baseScale * worldScaleMultiplier * pool.normalizedScale
        );
      }
      this.dummy.updateMatrix();
      mesh.setMatrixAt(p.localIndex, this.dummy.matrix);
    }

    // Animate swirling debris planks/roofing/branches inside the vortex column
    const debrisScaleMult = isChaserGroundScale ? 0.28 : 1.0;
    for (let i = 0; i < DEBRIS_PLANK_COUNT; i++) {
      const piece = this.debrisPieces[i];
      if (!piece.active) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.debrisMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      piece.orbitAngle += dt * (4.2 + efScale * 1.35) * orbitTimeScale;
      const r = damageRadius * piece.orbitRadiusMult;
      const y =
        tornadoPos.y +
        piece.orbitHeight * (0.45 + efScale * 0.14) * (isChaserGroundScale ? 1.35 : 1.0);
      this.dummy.position.set(
        tornadoPos.x + Math.cos(piece.orbitAngle) * r,
        y,
        tornadoPos.z + Math.sin(piece.orbitAngle) * r
      );
      this.dummy.rotation.set(
        piece.orbitAngle * piece.spinSpeed * 0.25,
        piece.orbitAngle * 1.5,
        piece.orbitAngle * piece.spinSpeed * 0.2
      );
      this.dummy.scale.set(
        piece.scaleX * debrisScaleMult,
        piece.scaleY * debrisScaleMult,
        piece.scaleZ * debrisScaleMult
      );
      this.dummy.updateMatrix();
      this.debrisMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.debrisMesh.instanceMatrix.needsUpdate = true;

    for (const cat of ['house', 'barn', 'tower', 'tree'] as PropCategory[]) {
      for (const pool of this.variantPools[cat]) {
        pool.mesh.instanceMatrix.needsUpdate = true;
      }
    }

    return {
      destroyedCount,
      totalProps: visibleCount,
      housesHit,
      barnsHit,
      treesHit,
      towersHit,
      powerFlashPos,
      newlyDamagedCategory,
    };
  }

  /**
   * NWS Post-Storm Damage Survey: finds the nearest damaged building or tree around `(x, z)`
   * and returns an authentic Enhanced Fujita (EF) Damage Indicator report.
   */
  public inspectDamageAt(
    x: number,
    z: number,
    efScale: number
  ): DamageSurveyReport | null {
    let closest: PropEntity | null = null;
    let bestDist = 3.8;
    for (const p of this.props) {
      if (!p.isDamaged) continue;
      const d = Math.hypot(p.pos.x - x, p.pos.z - z);
      if (d < bestDist) {
        bestDist = d;
        closest = p;
      }
    }
    if (!closest) return null;

    const windByEf = [75, 100, 125, 155, 190, 225];
    const estimatedWindMph = windByEf[efScale] ?? 150;

    if (closest.category === 'house') {
      return {
        category: 'house',
        efRating: Math.max(2, efScale),
        damageIndicator: 'DI-2: One- or Two-Family Residence',
        degreeOfDamage:
          efScale >= 4
            ? 'DOD 8–9: Most walls collapsed; upper floor & roof swept away.'
            : 'DOD 5–6: Entire roof structure removed; exterior walls buckled.',
        estimatedWindMph,
      };
    }
    if (closest.category === 'barn') {
      return {
        category: 'barn',
        efRating: Math.max(2, efScale),
        damageIndicator: 'DI-1: Small Barn / Farm Outbuilding',
        degreeOfDamage:
          'DOD 6–7: Roof framing & siding peeled; timber frame collapsed.',
        estimatedWindMph,
      };
    }
    if (closest.category === 'tower') {
      return {
        category: 'tower',
        efRating: Math.max(3, efScale),
        damageIndicator: 'DI-24: Municipal Water Tower / Metal Tank',
        degreeOfDamage:
          'DOD 4: Cross-bracing buckled under extreme lateral suction.',
        estimatedWindMph,
      };
    }
    return {
      category: 'tree',
      efRating: Math.max(1, efScale),
      damageIndicator: 'DI-27: Hardwood & Softwood Trees',
      degreeOfDamage:
        efScale >= 3
          ? 'DOD 4–5: Trunks snapped & debarked by flying debris.'
          : 'DOD 2–3: Large limbs broken; shallow-rooted trees uprooted.',
      estimatedWindMph,
    };
  }
}
