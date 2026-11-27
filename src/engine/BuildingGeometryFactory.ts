/**
 * @fileoverview Pure Three.js BufferGeometry factory for destructible 3D buildings and trees.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Constructs and vertex-colors merged procedural
 *   geometries for Houses, Barns/Silos, Water Towers, and Evergreen Pine Trees.
 * - Open/Closed Principle (OCP): New building archetypes can be added here as pure factory
 *   methods without changing physics or scene orchestration logic.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PropCategory } from '../types/sandbox';

export class BuildingGeometryFactory {
  /**
   * Creates a dictionary of vertex-colored geometries for each `PropCategory`.
   */
  public static createAllGeometries(): Record<PropCategory, THREE.BufferGeometry> {
    return {
      house: BuildingGeometryFactory.createHouseGeometry(),
      barn: BuildingGeometryFactory.createBarnGeometry(),
      tower: BuildingGeometryFactory.createWaterTowerGeometry(),
      tree: BuildingGeometryFactory.createTreeGeometry(),
    };
  }

  private static paintGeometryColors(
    geo: THREE.BufferGeometry,
    r: number,
    g: number,
    b: number
  ): THREE.BufferGeometry {
    const nonIndexed = geo.index ? geo.toNonIndexed() : geo.clone();
    const count = nonIndexed.attributes.position.count;
    const colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = r;
      colors[i * 3 + 1] = g;
      colors[i * 3 + 2] = b;
    }
    nonIndexed.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return nonIndexed;
  }

  public static createHouseGeometry(): THREE.BufferGeometry {
    const body = new THREE.BoxGeometry(1.15, 0.85, 1.45);
    body.translate(0, 0.425, 0);

    const roof = new THREE.ConeGeometry(1.1, 0.68, 4);
    roof.rotateY(Math.PI / 4);
    roof.scale(1.0, 1.0, 1.24);
    roof.translate(0, 1.15, 0);

    const chimney = new THREE.BoxGeometry(0.22, 0.55, 0.22);
    chimney.translate(0.32, 1.25, -0.32);

    const g1 = BuildingGeometryFactory.paintGeometryColors(body, 0.96, 0.96, 0.98);
    const g2 = BuildingGeometryFactory.paintGeometryColors(roof, 0.45, 0.28, 0.22);
    const g3 = BuildingGeometryFactory.paintGeometryColors(chimney, 0.65, 0.25, 0.2);

    const merged = mergeGeometries([g1, g2, g3]);
    merged.computeVertexNormals();
    return merged;
  }

  public static createBarnGeometry(): THREE.BufferGeometry {
    const hall = new THREE.BoxGeometry(1.75, 1.15, 2.25);
    hall.translate(0, 0.575, 0);

    const roof = new THREE.CylinderGeometry(0.6, 1.25, 2.3, 4);
    roof.rotateY(Math.PI / 4);
    roof.rotateX(Math.PI / 2);
    roof.scale(1.05, 0.58, 1.0);
    roof.translate(0, 1.38, 0);

    const silo = new THREE.CylinderGeometry(0.44, 0.44, 2.35, 10);
    silo.translate(1.22, 1.175, -0.45);

    const dome = new THREE.SphereGeometry(0.44, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.translate(1.22, 2.35, -0.45);

    const g1 = BuildingGeometryFactory.paintGeometryColors(hall, 0.82, 0.18, 0.18);
    const g2 = BuildingGeometryFactory.paintGeometryColors(roof, 0.88, 0.9, 0.92);
    const g3 = BuildingGeometryFactory.paintGeometryColors(silo, 0.78, 0.83, 0.88);
    const g4 = BuildingGeometryFactory.paintGeometryColors(dome, 0.6, 0.68, 0.76);

    const merged = mergeGeometries([g1, g2, g3, g4]);
    merged.computeVertexNormals();
    return merged;
  }

  public static createWaterTowerGeometry(): THREE.BufferGeometry {
    const stem = new THREE.CylinderGeometry(0.22, 0.42, 2.3, 8);
    stem.translate(0, 1.15, 0);

    const leg1 = new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6);
    leg1.rotateZ(0.22);
    leg1.translate(-0.42, 1.15, 0);

    const leg2 = new THREE.CylinderGeometry(0.08, 0.1, 2.4, 6);
    leg2.rotateZ(-0.22);
    leg2.translate(0.42, 1.15, 0);

    const tank = new THREE.CylinderGeometry(0.95, 0.85, 1.15, 14);
    tank.translate(0, 2.65, 0);

    const cap = new THREE.ConeGeometry(1.0, 0.55, 14);
    cap.translate(0, 3.5, 0);

    const g1 = BuildingGeometryFactory.paintGeometryColors(stem, 0.68, 0.74, 0.82);
    const g2 = BuildingGeometryFactory.paintGeometryColors(leg1, 0.6, 0.66, 0.75);
    const g3 = BuildingGeometryFactory.paintGeometryColors(leg2, 0.6, 0.66, 0.75);
    const g4 = BuildingGeometryFactory.paintGeometryColors(tank, 0.25, 0.68, 0.95);
    const g5 = BuildingGeometryFactory.paintGeometryColors(cap, 0.92, 0.96, 1.0);

    const merged = mergeGeometries([g1, g2, g3, g4, g5]);
    merged.computeVertexNormals();
    return merged;
  }

  public static createTreeGeometry(): THREE.BufferGeometry {
    const trunk = new THREE.CylinderGeometry(0.14, 0.22, 0.75, 6);
    trunk.translate(0, 0.375, 0);

    const lowerCone = new THREE.ConeGeometry(0.78, 1.25, 7);
    lowerCone.translate(0, 1.15, 0);

    const upperCone = new THREE.ConeGeometry(0.58, 1.05, 7);
    upperCone.translate(0, 1.85, 0);

    const g1 = BuildingGeometryFactory.paintGeometryColors(trunk, 0.45, 0.28, 0.15);
    const g2 = BuildingGeometryFactory.paintGeometryColors(lowerCone, 0.13, 0.58, 0.26);
    const g3 = BuildingGeometryFactory.paintGeometryColors(upperCone, 0.18, 0.68, 0.32);

    const merged = mergeGeometries([g1, g2, g3]);
    merged.computeVertexNormals();
    return merged;
  }
}
