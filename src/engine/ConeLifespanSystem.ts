/**
 * @fileoverview 3D Tornado Cone Size Lifespan Envelope & Historical Width Footprint System.
 *
 * Educational Purpose:
 * - Visualizes how a tornado's cone diameter expands and contracts over its entire lifespan
 *   from initial narrow touchdown ("birth"), through peak multi-vortex wedge width, to narrow
 *   dissipation ("rope-out").
 * - Renders:
 *   1. A variable-width, vertex-colored 3D ground envelope ribbon whose half-width at every step
 *      matches the interpolated historical `widthYardsAtPoint`.
 *   2. Concentric historical width rings at each waypoint along the track so a 9-year-old can
 *      visually compare how narrow the cone started versus how huge the wedge became at peak!
 */

import * as THREE from 'three';
import type { HistoricalTornado } from '../types/sandbox';

export class ConeLifespanSystem {
  private group: THREE.Group;

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();
    this.group.renderOrder = 3;
    scene.add(this.group);
  }

  public setVisible(visible: boolean) {
    this.group.visible = visible;
  }

  public clear() {
    while (this.group.children.length > 0) {
      const child = this.group.children[0] as THREE.Mesh;
      this.group.remove(child);
      child.geometry?.dispose();
    }
  }

  /**
   * Builds the 3D variable-width cone lifespan envelope ribbon and waypoint diameter rings
   * for `tornado`.
   */
  public buildLifespanEnvelope(
    tornado: HistoricalTornado,
    sampleHeight: (x: number, z: number) => number
  ) {
    this.clear();
    if (tornado.path.length < 2) return;

    const steps = 64;
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    const pts = tornado.path;
    const color = new THREE.Color();

    for (let s = 0; s <= steps; s++) {
      const progress = s / steps;
      const scaled = progress * (pts.length - 1);
      const idx = Math.min(Math.floor(scaled), pts.length - 2);
      const frac = scaled - idx;

      const p0 = pts[idx];
      const p1 = pts[idx + 1];

      const cx = THREE.MathUtils.lerp(p0.x, p1.x, frac);
      const cz = THREE.MathUtils.lerp(p0.z, p1.z, frac);

      const w0 = p0.widthYardsAtPoint ?? tornado.widthYards * (p0.intensityScale ?? 0.8);
      const w1 = p1.widthYardsAtPoint ?? tornado.widthYards * (p1.intensityScale ?? 0.8);
      const widthYards = THREE.MathUtils.lerp(w0, w1, frac);

      // Convert historical yards to 3D world radius (matching funnel damage radius scale)
      const halfWidthWorld = Math.max(0.85, (widthYards / 1150) * 3.1);

      // Compute forward tangent
      let tx = p1.x - p0.x;
      let tz = p1.z - p0.z;
      const len = Math.hypot(tx, tz) || 1;
      tx /= len;
      tz /= len;

      const nx = -tz;
      const nz = tx;

      const lx = cx + nx * halfWidthWorld;
      const lz = cz + nz * halfWidthWorld;
      const rx = cx - nx * halfWidthWorld;
      const rz = cz - nz * halfWidthWorld;

      const maxGroundY = Math.max(
        sampleHeight(cx, cz),
        sampleHeight(lx, lz),
        sampleHeight(rx, rz)
      );
      const y = maxGroundY + 0.42;

      positions.push(lx, y, lz, rx, y, rz);

      // Color gradient by relative cone width: Cyan (narrow rope) -> Amber (cone) -> Fuchsia/Red (peak wedge)
      const widthRatio = Math.min(1, widthYards / Math.max(400, tornado.widthYards));
      if (widthRatio < 0.5) {
        color.set('#38bdf8').lerp(new THREE.Color('#facc15'), widthRatio * 2);
      } else {
        color.set('#facc15').lerp(new THREE.Color('#f43f5e'), (widthRatio - 0.5) * 2);
      }

      colors.push(color.r, color.g, color.b, color.r, color.g, color.b);

      if (s < steps) {
        const base = s * 2;
        indices.push(base, base + 1, base + 2);
        indices.push(base + 1, base + 3, base + 2);
      }
    }

    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );
    ribbonGeo.setAttribute(
      'color',
      new THREE.Float32BufferAttribute(colors, 3)
    );
    ribbonGeo.setIndex(indices);
    ribbonGeo.computeVertexNormals();

    const ribbonMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.group.add(new THREE.Mesh(ribbonGeo, ribbonMat));

    // Add crisp historical cone-diameter footprint rings at each waypoint
    pts.forEach((wp, index) => {
      const wYards =
        wp.widthYardsAtPoint ?? tornado.widthYards * (wp.intensityScale ?? 0.8);
      const rWorld = Math.max(0.9, (wYards / 1150) * 3.1);

      const ringGeo = new THREE.RingGeometry(rWorld * 0.9, rWorld, 36);
      ringGeo.rotateX(-Math.PI / 2);

      const isPeak = wYards >= tornado.widthYards * 0.95;
      const ringMat = new THREE.MeshBasicMaterial({
        color: index === 0 ? '#22c55e' : isPeak ? '#f43f5e' : '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });

      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      const y = sampleHeight(wp.x, wp.z) + 0.48;
      ringMesh.position.set(wp.x, y, wp.z);
      this.group.add(ringMesh);
    });
  }
}
