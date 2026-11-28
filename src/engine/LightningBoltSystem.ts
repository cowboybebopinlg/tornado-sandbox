/**
 * @fileoverview 3D Forked Cloud-to-Ground Lightning Bolt Renderer.
 *
 * Generates jagged, branching electrical discharge arcs from the supercell wall cloud
 * down to the 3D terrain whenever `SceneManager` triggers a lightning strike.
 */

import * as THREE from 'three';

export class LightningBoltSystem {
  private boltLine: THREE.LineSegments;
  private boltMat: THREE.LineBasicMaterial;
  private fadeTimer = 0;

  constructor(scene: THREE.Scene) {
    const geo = new THREE.BufferGeometry();
    this.boltMat = new THREE.LineBasicMaterial({
      color: '#e0f2fe',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.boltLine = new THREE.LineSegments(geo, this.boltMat);
    this.boltLine.visible = false;
    scene.add(this.boltLine);
  }

  public triggerStrike(
    strikeX: number,
    strikeZ: number,
    groundY: number,
    topY = 26
  ): void {
    const points: number[] = [];
    const segments = 14;
    let curX = strikeX + (Math.random() - 0.5) * 4;
    let curZ = strikeZ + (Math.random() - 0.5) * 4;
    let curY = topY;

    for (let i = 1; i <= segments; i++) {
      const t = i / segments;
      const nextY = THREE.MathUtils.lerp(topY, groundY, t);
      const jitter = (1 - t * 0.65) * 2.2;
      const nextX =
        THREE.MathUtils.lerp(curX, strikeX, t * 0.45) +
        (Math.random() - 0.5) * jitter;
      const nextZ =
        THREE.MathUtils.lerp(curZ, strikeZ, t * 0.45) +
        (Math.random() - 0.5) * jitter;

      points.push(curX, curY, curZ, nextX, nextY, nextZ);

      // Spawn forked side branches in the upper/mid cloud-to-ground arc
      if (i >= 3 && i <= 10 && Math.random() < 0.48) {
        let bx = nextX;
        let by = nextY;
        let bz = nextZ;
        const branchDirX = (Math.random() - 0.5) * 3.5;
        const branchDirZ = (Math.random() - 0.5) * 3.5;
        for (let b = 0; b < 3; b++) {
          const nbx = bx + branchDirX * 0.55 + (Math.random() - 0.5) * 0.9;
          const nby = by - (1.2 + Math.random() * 1.4);
          const nbz = bz + branchDirZ * 0.55 + (Math.random() - 0.5) * 0.9;
          points.push(bx, by, bz, nbx, nby, nbz);
          bx = nbx;
          by = nby;
          bz = nbz;
        }
      }

      curX = nextX;
      curY = nextY;
      curZ = nextZ;
    }

    this.boltLine.geometry.dispose();
    const newGeo = new THREE.BufferGeometry();
    newGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(points, 3)
    );
    this.boltLine.geometry = newGeo;
    this.boltLine.visible = true;
    this.boltMat.opacity = 1.0;
    this.fadeTimer = 0.24;
  }

  public update(dt: number): void {
    if (this.fadeTimer <= 0) {
      this.boltLine.visible = false;
      return;
    }
    this.fadeTimer -= dt;
    this.boltMat.opacity = Math.max(0, this.fadeTimer / 0.24);
    if (this.fadeTimer <= 0) {
      this.boltLine.visible = false;
    }
  }
}
