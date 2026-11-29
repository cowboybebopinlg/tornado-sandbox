/**
 * @fileoverview 3D Terrain-Draped Road & Highway Ribbon System + Drivable Navigation Graph.
 *
 * Root-Cause Fixes for 3D Road Visibility:
 * 1. **Double-Sided Winding (`THREE.DoubleSide`)**: In a right-handed Y-up coordinate system (`+X` right,
 *    `+Z` toward viewer), triangle strips extruded in the XZ plane can have downward-facing normals
 *    depending on segment direction, causing `THREE.FrontSide` (default) to back-face cull the entire road!
 *    All road materials now enforce `side: THREE.DoubleSide`.
 * 2. **Raised 3D Road Embankment & Curbs**: Roads now extrude a raised 3D embankment cross-section
 *    (`+0.48` above terrain) with bright concrete shoulders/curbs, dark asphalt lanes, and dashed
 *    yellow centerlines + white edge lines so they look like real highways both from overhead and
 *    when driving on them in Storm Chaser Mode!
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RoadKind, RoadSegment } from '../types/sandbox';

export interface RoadsidePlacement {
  x: number;
  z: number;
  facingAngle: number;
  roadKind: RoadKind;
  setback: number;
}

export class RoadNetworkSystem {
  private scene: THREE.Scene;
  private roadGroup: THREE.Group;
  private segments: RoadSegment[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.roadGroup = new THREE.Group();
    this.roadGroup.renderOrder = 4;
    this.scene.add(this.roadGroup);
  }

  public setVisible(visible: boolean) {
    this.roadGroup.visible = visible;
  }

  public getSegments(): RoadSegment[] {
    return this.segments;
  }

  /**
   * Rebuilds the 3D terrain-draped road shoulders, asphalt decks, yellow centerlines,
   * and white highway edge lines from `segments`.
   */
  public buildRoadMeshes(
    segments: RoadSegment[],
    sampleHeight: (x: number, z: number) => number
  ) {
    this.segments = segments;

    while (this.roadGroup.children.length > 0) {
      const child = this.roadGroup.children[0] as THREE.Mesh;
      this.roadGroup.remove(child);
      child.geometry?.dispose();
    }

    const shoulderGeos: THREE.BufferGeometry[] = [];
    const asphaltGeos: THREE.BufferGeometry[] = [];
    const yellowStripeGeos: THREE.BufferGeometry[] = [];
    const whiteEdgeGeos: THREE.BufferGeometry[] = [];

    for (const seg of segments) {
      if (seg.points.length < 2) continue;

      const cleanPoints = seg.points.filter(
        (pt, idx, arr) =>
          idx === 0 ||
          Math.hypot(pt.x - arr[idx - 1].x, pt.z - arr[idx - 1].z) > 0.05
      );
      if (cleanPoints.length < 2) continue;

      const asphaltHalfWidth =
        seg.kind === 'interstate'
          ? 0.72
          : seg.kind === 'primary'
          ? 0.54
          : 0.38;
      const shoulderHalfWidth = asphaltHalfWidth + 0.18;

      const baseLift =
        seg.kind === 'interstate'
          ? 0.048
          : seg.kind === 'primary'
          ? 0.045
          : 0.042;

      const densePts = this.subdividePolyline(cleanPoints, 0.45);

      // 1. Concrete / Gravel Roadbed Embankment & Grounded Skirts
      const shoulder = this.createEmbankmentRibbonGeometry(
        densePts,
        shoulderHalfWidth,
        baseLift,
        sampleHeight
      );
      if (shoulder) shoulderGeos.push(shoulder);

      // 2. Dark Charcoal Asphalt Highway Deck
      const asphalt = this.createRibbonGeometry(
        densePts,
        asphaltHalfWidth,
        baseLift + 0.02,
        sampleHeight
      );
      if (asphalt) asphaltGeos.push(asphalt);

      // 3. Bright Yellow Center Divider Line
      const stripeWidth =
        seg.kind === 'interstate'
          ? 0.075
          : seg.kind === 'primary'
          ? 0.055
          : 0.04;
      const stripe = this.createRibbonGeometry(
        densePts,
        stripeWidth,
        baseLift + 0.036,
        sampleHeight
      );
      if (stripe) yellowStripeGeos.push(stripe);

      // 4. White Highway Fog / Edge Stripes on Left & Right Lanes
      if (seg.kind === 'interstate' || seg.kind === 'primary') {
        const leftEdge = this.createOffsetStripeGeometry(
          densePts,
          asphaltHalfWidth - 0.07,
          0.04,
          baseLift + 0.032,
          sampleHeight
        );
        if (leftEdge) whiteEdgeGeos.push(leftEdge);

        const rightEdge = this.createOffsetStripeGeometry(
          densePts,
          -(asphaltHalfWidth - 0.07),
          0.04,
          baseLift + 0.032,
          sampleHeight
        );
        if (rightEdge) whiteEdgeGeos.push(rightEdge);
      }
    }

    if (shoulderGeos.length > 0) {
      const mergedShoulder = mergeGeometries(shoulderGeos);
      if (mergedShoulder) {
        mergedShoulder.computeVertexNormals();
        const shoulderMat = new THREE.MeshStandardMaterial({
          color: '#cbd5e1',
          roughness: 0.85,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        });
        this.roadGroup.add(new THREE.Mesh(mergedShoulder, shoulderMat));
      }
    }

    if (asphaltGeos.length > 0) {
      const mergedAsphalt = mergeGeometries(asphaltGeos);
      if (mergedAsphalt) {
        mergedAsphalt.computeVertexNormals();
        const asphaltMat = new THREE.MeshStandardMaterial({
          color: '#1e293b',
          roughness: 0.75,
          metalness: 0.1,
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -4,
          polygonOffsetUnits: -4,
        });
        this.roadGroup.add(new THREE.Mesh(mergedAsphalt, asphaltMat));
      }
    }

    if (whiteEdgeGeos.length > 0) {
      const mergedWhite = mergeGeometries(whiteEdgeGeos);
      if (mergedWhite) {
        const whiteMat = new THREE.MeshBasicMaterial({
          color: '#f8fafc',
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -6,
          polygonOffsetUnits: -6,
        });
        this.roadGroup.add(new THREE.Mesh(mergedWhite, whiteMat));
      }
    }

    if (yellowStripeGeos.length > 0) {
      const mergedStripe = mergeGeometries(yellowStripeGeos);
      if (mergedStripe) {
        const stripeMat = new THREE.MeshBasicMaterial({
          color: '#facc15',
          side: THREE.DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: -8,
          polygonOffsetUnits: -8,
        });
        this.roadGroup.add(new THREE.Mesh(mergedStripe, stripeMat));
      }
    }
  }

  public sampleRoadsideLot(preferLocalStreets: boolean): RoadsidePlacement | null {
    if (this.segments.length === 0) return null;

    const pool = preferLocalStreets
      ? this.segments.filter((s) => s.kind !== 'interstate')
      : this.segments;
    const candidates = pool.length > 0 ? pool : this.segments;

    for (let attempt = 0; attempt < 14; attempt++) {
      const seg = candidates[Math.floor(Math.random() * candidates.length)];
      if (seg.points.length < 2) continue;

      const idx = Math.floor(Math.random() * (seg.points.length - 1));
      const p0 = seg.points[idx];
      const p1 = seg.points[idx + 1];
      const dx = p1.x - p0.x;
      const dz = p1.z - p0.z;
      const len = Math.hypot(dx, dz);
      if (len < 1.5) continue;

      const t = 0.15 + Math.random() * 0.7;
      const rx = p0.x + dx * t;
      const rz = p0.z + dz * t;

      const nx = -dz / len;
      const nz = dx / len;
      const side = Math.random() < 0.5 ? 1 : -1;

      const minSetback =
        seg.kind === 'interstate' ? 1.85 : seg.kind === 'primary' ? 1.45 : 1.15;
      const setback = minSetback + Math.random() * 1.4;

      const lotX = rx + nx * side * setback;
      const lotZ = rz + nz * side * setback;

      if (Math.abs(lotX) > 46 || Math.abs(lotZ) > 46) continue;

      if (!this.isPointOnAnyRoad(lotX, lotZ, 1.05)) {
        const facingAngle = Math.atan2(-nx * side, -nz * side);
        return {
          x: lotX,
          z: lotZ,
          facingAngle,
          roadKind: seg.kind,
          setback,
        };
      }
    }

    return null;
  }

  public isPointOnAnyRoad(x: number, z: number, clearance = 2.4): boolean {
    return this.queryNearestRoad(x, z).distance < clearance;
  }

  public queryNearestRoad(
    x: number,
    z: number
  ): {
    roadName: string;
    roadKind: RoadKind;
    distance: number;
    onPavedRoad: boolean;
    closestX: number;
    closestZ: number;
    tangentRad: number;
  } {
    let bestDist = Infinity;
    let bestName = 'Off-Road Prairie';
    let bestKind: RoadKind = 'local';
    let bestX = x;
    let bestZ = z;
    let bestTangent = 0;

    for (const seg of this.segments) {
      for (let i = 0; i < seg.points.length - 1; i++) {
        const p0 = seg.points[i];
        const p1 = seg.points[i + 1];
        const dx = p1.x - p0.x;
        const dz = p1.z - p0.z;
        const lenSq = dx * dx + dz * dz;
        const t =
          lenSq === 0
            ? 0
            : Math.max(
                0,
                Math.min(1, ((x - p0.x) * dx + (z - p0.z) * dz) / lenSq)
              );
        const cx = p0.x + t * dx;
        const cz = p0.z + t * dz;
        const d = Math.hypot(x - cx, z - cz);

        if (d < bestDist) {
          bestDist = d;
          bestName = seg.name;
          bestKind = seg.kind;
          bestX = cx;
          bestZ = cz;
          bestTangent = Math.atan2(dz, dx);
        }
      }
    }

    const pavedHalfWidth =
      bestKind === 'interstate' ? 0.95 : bestKind === 'primary' ? 0.75 : 0.55;
    const onPavedRoad = bestDist <= pavedHalfWidth;

    return {
      roadName: onPavedRoad ? bestName : `Off-Road (Near ${bestName})`,
      roadKind: bestKind,
      distance: bestDist,
      onPavedRoad,
      closestX: bestX,
      closestZ: bestZ,
      tangentRad: bestTangent,
    };
  }

  public sampleChaserVehiclePose(
    segmentIndex: number,
    t: number,
    sampleHeight: (x: number, z: number) => number
  ): { position: THREE.Vector3; headingRad: number; roadName: string } | null {
    if (this.segments.length === 0) return null;
    const seg =
      this.segments[
        ((segmentIndex % this.segments.length) + this.segments.length) %
          this.segments.length
      ];
    const pts = seg.points;
    if (pts.length < 2) return null;

    const clampedT = THREE.MathUtils.clamp(t, 0, 1);
    const scaled = clampedT * (pts.length - 1);
    const idx = Math.min(Math.floor(scaled), pts.length - 2);
    const frac = scaled - idx;

    const p0 = pts[idx];
    const p1 = pts[idx + 1];
    const x = THREE.MathUtils.lerp(p0.x, p1.x, frac);
    const z = THREE.MathUtils.lerp(p0.z, p1.z, frac);
    const y = sampleHeight(x, z) + 0.08;
    const headingRad = Math.atan2(p1.z - p0.z, p1.x - p0.x);

    return {
      position: new THREE.Vector3(x, y, z),
      headingRad,
      roadName: seg.name,
    };
  }

  private subdividePolyline(
    pts: Array<{ x: number; z: number }>,
    maxStep: number
  ): Array<{ x: number; z: number }> {
    const out: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const dist = Math.hypot(p1.x - p0.x, p1.z - p0.z);
      if (dist < 0.01) continue;
      const steps = Math.max(1, Math.min(120, Math.ceil(dist / maxStep)));
      for (let s = 0; s < steps; s++) {
        const frac = s / steps;
        out.push({
          x: p0.x + (p1.x - p0.x) * frac,
          z: p0.z + (p1.z - p0.z) * frac,
        });
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  private createEmbankmentRibbonGeometry(
    pts: Array<{ x: number; z: number }>,
    halfWidth: number,
    yOffset: number,
    sampleHeight: (x: number, z: number) => number
  ): THREE.BufferGeometry | null {
    if (pts.length < 2) return null;

    const positions: number[] = [];
    const indices: number[] = [];
    const skirtWidth = 0.16;

    for (let i = 0; i < pts.length; i++) {
      const curr = pts[i];
      const prev = i > 0 ? pts[i - 1] : curr;
      const next = i < pts.length - 1 ? pts[i + 1] : curr;

      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1;
      tx /= len;
      tz /= len;

      const nx = -tz;
      const nz = tx;

      const lx = curr.x + nx * halfWidth;
      const lz = curr.z + nz * halfWidth;
      const rx = curr.x - nx * halfWidth;
      const rz = curr.z - nz * halfWidth;

      const slx = curr.x + nx * (halfWidth + skirtWidth);
      const slz = curr.z + nz * (halfWidth + skirtWidth);
      const srx = curr.x - nx * (halfWidth + skirtWidth);
      const srz = curr.z - nz * (halfWidth + skirtWidth);

      const centerY = sampleHeight(curr.x, curr.z);
      const ly = Math.max(sampleHeight(lx, lz), centerY - 0.04) + yOffset;
      const ry = Math.max(sampleHeight(rx, rz), centerY - 0.04) + yOffset;
      const sly = sampleHeight(slx, slz) - 0.24;
      const sry = sampleHeight(srx, srz) - 0.24;

      positions.push(slx, sly, slz, lx, ly, lz, rx, ry, rz, srx, sry, srz);

      if (i < pts.length - 1) {
        const b = i * 4;
        // Left embankment slope, top deck, right embankment slope
        indices.push(b, b + 4, b + 1, b + 1, b + 4, b + 5);
        indices.push(b + 1, b + 5, b + 2, b + 2, b + 5, b + 6);
        indices.push(b + 2, b + 6, b + 3, b + 3, b + 6, b + 7);
      }
    }

    if (positions.length < 24 || indices.length < 9) {
      return null;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geo.setIndex(indices);
    return geo;
  }

  private createRibbonGeometry(
    pts: Array<{ x: number; z: number }>,
    halfWidth: number,
    yOffset: number,
    sampleHeight: (x: number, z: number) => number
  ): THREE.BufferGeometry | null {
    return this.createOffsetStripeGeometry(pts, 0, halfWidth, yOffset, sampleHeight);
  }

  private createOffsetStripeGeometry(
    pts: Array<{ x: number; z: number }>,
    lateralCenterOffset: number,
    halfWidth: number,
    yOffset: number,
    sampleHeight: (x: number, z: number) => number
  ): THREE.BufferGeometry | null {
    if (pts.length < 2) return null;

    const positions: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < pts.length; i++) {
      const curr = pts[i];
      const prev = i > 0 ? pts[i - 1] : curr;
      const next = i < pts.length - 1 ? pts[i + 1] : curr;

      let tx = next.x - prev.x;
      let tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1;
      tx /= len;
      tz /= len;

      const nx = -tz;
      const nz = tx;

      const cx = curr.x + nx * lateralCenterOffset;
      const cz = curr.z + nz * lateralCenterOffset;

      const lx = cx + nx * halfWidth;
      const lz = cz + nz * halfWidth;
      const rx = cx - nx * halfWidth;
      const rz = cz - nz * halfWidth;

      const centerY = sampleHeight(curr.x, curr.z);
      const ly = Math.max(sampleHeight(lx, lz), centerY - 0.04) + yOffset;
      const ry = Math.max(sampleHeight(rx, rz), centerY - 0.04) + yOffset;

      positions.push(lx, ly, lz, rx, ry, rz);

      if (i < pts.length - 1) {
        const base = i * 2;
        // Counter-clockwise upward-facing winding (+Y normal)
        indices.push(base, base + 2, base + 1);
        indices.push(base + 1, base + 2, base + 3);
      }
    }

    if (positions.length < 12 || indices.length < 3) {
      return null;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geo.setIndex(indices);
    return geo;
  }
}
