/**
 * @fileoverview Manages scientific weather overlays inside the 3D scene:
 * 1. Real Archived NOAA WSR-88D NEXRAD Terrain Overlay (`noaa-nexrad`)
 * 2. Local 3D Vortex Hook-Echo Scanner Disc (`radar`)
 * 3. 3D Cyclonic Inflow Wind Arrows (`wind`)
 * 4. Tornadic Debris Signature (TDS) & EF Danger Rings (`debris` / `swath`)
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Isolates all meteorological visualization overlays
 *   from core terrain and debris physics.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { WeatherOverlayMode } from '../types/sandbox';

const WIND_ARROW_COUNT = 56;
const NEXRAD_GRID_SEGMENTS = 64;

export class WeatherOverlaySystem {
  private mode: WeatherOverlayMode = 'none';

  // 1. Full-Terrain Historical NOAA NEXRAD Drape Mesh (110x110)
  private noaaRadarGeo: THREE.PlaneGeometry;
  private noaaRadarMat: THREE.MeshBasicMaterial;
  private noaaRadarMesh: THREE.Mesh;

  // 2. Local Vortex Hook-Echo Disc
  private radarDiscMesh: THREE.Mesh;
  private radarMat: THREE.ShaderMaterial;

  // 2b. Doppler Storm-Relative Velocity (Gate-to-Gate Shear Couplet) Disc
  private velocityDiscMesh: THREE.Mesh;
  private velocityMat: THREE.ShaderMaterial;

  // 3. 3D Inflow Wind Arrows
  private windArrowMesh: THREE.InstancedMesh;

  // 4. Tornadic Debris Signature Rings
  private debrisRingGroup: THREE.Group;
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    // 1. Historical NOAA NEXRAD Full-Terrain Drape Mesh
    this.noaaRadarGeo = new THREE.PlaneGeometry(
      110,
      110,
      NEXRAD_GRID_SEGMENTS,
      NEXRAD_GRID_SEGMENTS
    );
    this.noaaRadarGeo.rotateX(-Math.PI / 2);

    this.noaaRadarMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });

    this.noaaRadarMesh = new THREE.Mesh(this.noaaRadarGeo, this.noaaRadarMat);
    this.noaaRadarMesh.renderOrder = 3;
    this.noaaRadarMesh.visible = false;
    scene.add(this.noaaRadarMesh);

    // 2. Local Doppler Radar Hook-Echo Ground Disc
    const radarGeo = new THREE.CircleGeometry(22, 48);
    radarGeo.rotateX(-Math.PI / 2);

    this.radarMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uEfScale: { value: 5 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uEfScale;
        varying vec2 vUv;

        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;

          float angle = atan(vUv.y, vUv.x);
          float hookAngle = angle + r * 3.8 - uTime * 1.6;
          float hookWave = sin(hookAngle * 1.5) * 0.5 + 0.5;
          float coreHook = smoothstep(0.55, 0.06, r) * (0.65 + 0.35 * sin(angle - r * 5.0 + uTime * 3.0));
          float outerBand = smoothstep(1.0, 0.25, r) * pow(hookWave, 1.4) * 0.85;
          float dbz = clamp(coreHook * 0.95 + outerBand * 0.65, 0.0, 1.0);

          float sweepAngle = mod(uTime * 2.4, 6.28318) - 3.14159;
          float angleDiff = mod(angle - sweepAngle + 6.28318, 6.28318);
          float sweepGlow = smoothstep(0.9, 0.0, angleDiff) * 0.25;

          vec3 col = vec3(0.06, 0.72, 0.25);
          col = mix(col, vec3(0.98, 0.82, 0.08), smoothstep(0.28, 0.48, dbz));
          col = mix(col, vec3(0.95, 0.18, 0.18), smoothstep(0.48, 0.68, dbz));
          col = mix(col, vec3(0.92, 0.25, 0.95), smoothstep(0.68, 0.86, dbz));

          float ring = smoothstep(0.025, 0.0, abs(fract(r * 3.0) - 0.5));
          col += vec3(0.3, 0.9, 1.0) * (ring * 0.25 + sweepGlow);

          float alpha = smoothstep(1.0, 0.82, r) * clamp(dbz * 0.78 + ring * 0.22 + sweepGlow, 0.12, 0.82);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.radarDiscMesh = new THREE.Mesh(radarGeo, this.radarMat);
    this.radarDiscMesh.visible = false;
    scene.add(this.radarDiscMesh);

    // 2b. Doppler Storm-Relative Velocity (Gate-to-Gate Shear Couplet)
    this.velocityMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uEfScale: { value: 5 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uEfScale;
        varying vec2 vUv;

        void main() {
          float r = length(vUv);
          if (r > 1.0) discard;

          // Classic NEXRAD SRM Gate-to-Gate Shear:
          // Bright emerald/cyan inbound vs bright crimson/magenta outbound across the meso core
          float rot = uTime * 1.4;
          vec2 p = vec2(
            vUv.x * cos(rot) - vUv.y * sin(rot),
            vUv.x * sin(rot) + vUv.y * cos(rot)
          );
          float couplet = p.x * exp(-r * 2.4) * 3.2;
          float band = smoothstep(0.95, 0.12, r);
          float strength = clamp(abs(couplet) * band * (0.65 + uEfScale * 0.08), 0.0, 1.0);

          vec3 inboundCol = mix(vec3(0.06, 0.55, 0.25), vec3(0.13, 0.92, 0.52), strength);
          vec3 outboundCol = mix(vec3(0.65, 0.12, 0.12), vec3(0.98, 0.22, 0.52), strength);
          vec3 neutralCol = vec3(0.15, 0.22, 0.30);

          vec3 col = couplet >= 0.0
            ? mix(neutralCol, outboundCol, strength)
            : mix(neutralCol, inboundCol, strength);

          float ring = smoothstep(0.02, 0.0, abs(fract(r * 3.0) - 0.5));
          col += vec3(0.4, 0.85, 1.0) * ring * 0.22;

          float alpha = smoothstep(1.0, 0.8, r) * clamp(strength * 0.82 + 0.16, 0.14, 0.85);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    this.velocityDiscMesh = new THREE.Mesh(radarGeo, this.velocityMat);
    this.velocityDiscMesh.visible = false;
    scene.add(this.velocityDiscMesh);

    // 3. Wind Streamline 3D Arrows
    const shaft = new THREE.BoxGeometry(0.26, 0.14, 1.05).toNonIndexed();
    shaft.translate(0, 0, 0.25);
    const tip = new THREE.ConeGeometry(0.45, 0.85, 5).toNonIndexed();
    tip.rotateX(-Math.PI / 2);
    tip.translate(0, 0, -0.55);
    const arrowGeo = mergeGeometries([shaft, tip]);

    const arrowMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.88,
    });
    this.windArrowMesh = new THREE.InstancedMesh(arrowGeo, arrowMat, WIND_ARROW_COUNT);
    this.windArrowMesh.visible = false;
    scene.add(this.windArrowMesh);

    // 4. Tornadic Debris Signature (TDS) Rings
    this.debrisRingGroup = new THREE.Group();
    const innerRingGeo = new THREE.RingGeometry(0.88, 1.0, 48);
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRingMat = new THREE.MeshBasicMaterial({
      color: '#f43f5e',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);

    const outerRingGeo = new THREE.RingGeometry(1.42, 1.5, 48);
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
    });
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);

    this.debrisRingGroup.add(innerRing, outerRing);
    this.debrisRingGroup.visible = false;
    scene.add(this.debrisRingGroup);
  }

  public setMode(mode: WeatherOverlayMode) {
    this.mode = mode;
    this.noaaRadarMesh.visible = mode === 'noaa-nexrad';
    this.radarDiscMesh.visible = mode === 'radar';
    this.velocityDiscMesh.visible = mode === 'velocity';
    this.windArrowMesh.visible = mode === 'wind';
    this.debrisRingGroup.visible =
      mode === 'debris' || mode === 'swath' || mode === 'noaa-nexrad';
  }

  public getMode(): WeatherOverlayMode {
    return this.mode;
  }

  public setEfScale(efScale: number) {
    this.radarMat.uniforms.uEfScale.value = efScale;
    this.velocityMat.uniforms.uEfScale.value = efScale;
  }

  /**
   * Applies an archived NOAA NEXRAD radar reflectivity texture to the 3D terrain overlay mesh.
   */
  public setNoaaNexradTexture(texture: THREE.CanvasTexture) {
    this.noaaRadarMat.map = texture;
    this.noaaRadarMat.needsUpdate = true;
  }

  /**
   * Conforms the 3D NOAA NEXRAD radar overlay mesh to match the terrain elevation + 0.55 lift.
   */
  public conformNexradMeshToTerrain(sampleHeight: (x: number, z: number) => number) {
    const posAttr = this.noaaRadarGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      posAttr.setY(i, sampleHeight(x, z) + 0.55);
    }
    posAttr.needsUpdate = true;
  }

  public update(
    elapsed: number,
    tornadoPos: THREE.Vector3,
    tornadoHeading: number,
    widthScale: number,
    damageRadius: number,
    efScale: number,
    sampleHeight: (x: number, z: number) => number
  ) {
    this.radarMat.uniforms.uTime.value = elapsed;
    this.velocityMat.uniforms.uTime.value = elapsed;

    if (this.radarDiscMesh.visible) {
      this.radarDiscMesh.position.set(
        tornadoPos.x,
        tornadoPos.y + 0.45,
        tornadoPos.z
      );
      this.radarDiscMesh.rotation.y = -tornadoHeading;
      const radarScale = 0.75 + widthScale * 0.35;
      this.radarDiscMesh.scale.set(radarScale, 1, radarScale);
    }

    if (this.velocityDiscMesh.visible) {
      this.velocityDiscMesh.position.set(
        tornadoPos.x,
        tornadoPos.y + 0.48,
        tornadoPos.z
      );
      this.velocityDiscMesh.rotation.y = -tornadoHeading;
      const radarScale = 0.78 + widthScale * 0.35;
      this.velocityDiscMesh.scale.set(radarScale, 1, radarScale);
    }

    if (this.windArrowMesh.visible) {
      const arrowColor = new THREE.Color();
      for (let i = 0; i < WIND_ARROW_COUNT; i++) {
        const ringIdx = i % 4;
        const baseR = damageRadius * (0.85 + ringIdx * 0.85);
        const speed = (3.8 - ringIdx * 0.65) * (0.7 + efScale * 0.22);
        const angle = elapsed * speed + (i * Math.PI * 2) / (WIND_ARROW_COUNT / 4);
        const pullPhase = (elapsed * 1.4 + i * 0.23) % 1;
        const r = THREE.MathUtils.lerp(baseR * 1.45, damageRadius * 0.45, pullPhase);

        const ax = tornadoPos.x + Math.cos(angle) * r;
        const az = tornadoPos.z + Math.sin(angle) * r;
        const ay = sampleHeight(ax, az) + 1.1 + (1 - pullPhase) * 1.6;

        this.dummy.position.set(ax, ay, az);
        const tangentAngle = angle + Math.PI * 0.38;
        this.dummy.rotation.set(0, -tangentAngle, 0);
        this.dummy.scale.setScalar(0.75 + (1 - pullPhase) * 0.45);
        this.dummy.updateMatrix();
        this.windArrowMesh.setMatrixAt(i, this.dummy.matrix);

        if (pullPhase > 0.68) arrowColor.setHex(0xf43f5e);
        else if (pullPhase > 0.38) arrowColor.setHex(0xfacc15);
        else arrowColor.setHex(0x38bdf8);
        this.windArrowMesh.setColorAt(i, arrowColor);
      }
      this.windArrowMesh.instanceMatrix.needsUpdate = true;
      if (this.windArrowMesh.instanceColor) {
        this.windArrowMesh.instanceColor.needsUpdate = true;
      }
    }

    if (this.debrisRingGroup.visible) {
      this.debrisRingGroup.position.set(
        tornadoPos.x,
        tornadoPos.y + 0.62,
        tornadoPos.z
      );
      const pulse = 1 + Math.sin(elapsed * 6) * 0.06;
      this.debrisRingGroup.scale.set(
        damageRadius * pulse,
        1,
        damageRadius * pulse
      );
    }
  }
}
