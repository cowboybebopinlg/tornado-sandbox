/**
 * @fileoverview 3D Floating Town Landmark Pins & Interstate/Highway Route Shield Badges.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Renders canvas-textured `THREE.Sprite` billboards
 *   above the 3D terrain for:
 *   1. Real-world Towns & Landmarks along the historical tornado track (e.g., `"Bridge Creek, OK"`,
 *      `"St. John's Hospital"`, `"Downtown Xenia"`).
 *   2. Major Highway Route Shields along the 3D road network (e.g., `"🛣️ I-44"`, `"🛣️ US-81"`).
 */

import * as THREE from 'three';
import type { HistoricalTornado, RoadSegment } from '../types/sandbox';

export class MapLabelSystem {
  private group: THREE.Group;

  constructor(scene: THREE.Scene) {
    this.group = new THREE.Group();
    this.group.renderOrder = 5;
    scene.add(this.group);
  }

  public setVisible(visible: boolean) {
    this.group.visible = visible;
  }

  public clear() {
    while (this.group.children.length > 0) {
      const sprite = this.group.children[0] as THREE.Sprite;
      this.group.remove(sprite);
      sprite.material.map?.dispose();
      sprite.material.dispose();
    }
  }

  /**
   * Builds 3D floating town landmark banners and highway route shields across the map.
   */
  public buildLabels(
    tornado: HistoricalTornado,
    roads: RoadSegment[],
    sampleHeight: (x: number, z: number) => number
  ) {
    this.clear();

    // 1. Town & Historical Waypoint Signs along the storm path
    tornado.path.forEach((wp, index) => {
      const text = wp.landmark ?? `${tornado.name} Pt ${index + 1}`;
      const isStart = index === 0;
      const sprite = this.createBadgeSprite(
        isStart ? `🟢 ${text}` : `📍 ${text}`,
        isStart ? '#065f46' : '#0f172a',
        isStart ? '#34d399' : '#38bdf8'
      );
      const y = sampleHeight(wp.x, wp.z) + 4.2;
      sprite.position.set(wp.x, y, wp.z);
      sprite.scale.set(9.5, 2.35, 1);
      this.group.add(sprite);
    });

    // 2. Highway Route Shields on Major Interstates & Primary Roads
    const labeledNames = new Set<string>();
    for (const seg of roads) {
      if (seg.kind === 'local') continue;
      if (labeledNames.has(seg.name) || labeledNames.size >= 5) continue;
      if (seg.points.length < 2) continue;

      labeledNames.add(seg.name);
      const midIdx = Math.floor(seg.points.length / 2);
      const pt = seg.points[midIdx];

      const isInterstate = seg.kind === 'interstate';
      const sprite = this.createBadgeSprite(
        `🛣️ ${seg.name}`,
        isInterstate ? '#1e3a8a' : '#451a03',
        isInterstate ? '#60a5fa' : '#fbbf24'
      );
      const y = sampleHeight(pt.x, pt.z) + 2.6;
      sprite.position.set(pt.x, y, pt.z);
      sprite.scale.set(7.2, 1.8, 1);
      this.group.add(sprite);
    }
  }

  private createBadgeSprite(
    label: string,
    bgColor: string,
    borderColor: string
  ): THREE.Sprite {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Rounded pill background
      ctx.fillStyle = bgColor;
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 8;
      this.roundRect(ctx, 12, 16, 488, 96, 44);
      ctx.fill();
      ctx.stroke();

      // Crisp label text
      ctx.font = '900 34px system-ui, -apple-system, sans-serif';
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const truncated =
        label.length > 26 ? `${label.slice(0, 25)}…` : label;
      ctx.fillText(truncated, 256, 65);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
    });
    return new THREE.Sprite(mat);
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
