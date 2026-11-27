/**
 * @fileoverview Encapsulates the 3D tornado funnel GLSL shader, rotating supercell wall cloud,
 * ground debris dust skirt, and rain curtain particle streaks.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Manages only the visual representation and animation
 *   of the atmospheric vortex column and precipitation around `tornadoPos`.
 */

import * as THREE from 'three';
import type { WeatherSettings } from '../types/sandbox';

const RAIN_STREAK_COUNT = 160;
const DUST_PARTICLE_COUNT = 90;
const SUB_VORTEX_COUNT = 4;

export class VortexSystem {
  private funnelMesh: THREE.Mesh;
  private funnelMat: THREE.ShaderMaterial;
  private subVortexMesh: THREE.InstancedMesh;
  private wallCloudMesh: THREE.Mesh;
  private dustMesh: THREE.InstancedMesh;
  private rainMesh: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    // 1. Custom GLSL Funnel Cone with dynamic Rope → Cone → Wedge morphing
    const geo = new THREE.CylinderGeometry(7.6, 1.15, 27, 36, 32, true);
    geo.translate(0, 13.5, 0);

    this.funnelMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uShear: { value: 0.25 },
        uWedgeFactor: { value: 0.45 },
        uColorTop: { value: new THREE.Color('#334155') },
        uColorBottom: { value: new THREE.Color('#cbd5e1') },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uShear;
        uniform float uWedgeFactor;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          float h = uv.y;
          // Morph smoothly from skinny twisting rope (0.0) -> classic cone (0.45) -> flat-bottomed wedge (1.0)
          float ropeScale = mix(0.28, 0.96, pow(h, 1.85));
          float coneScale = mix(0.62, 1.38, pow(h, 1.42));
          float wedgeScale = mix(1.18, 1.46, pow(h, 0.65));
          float radiusScale = uWedgeFactor < 0.5
            ? mix(ropeScale, coneScale, uWedgeFactor * 2.0)
            : mix(coneScale, wedgeScale, (uWedgeFactor - 0.5) * 2.0);
          pos.xz *= radiusScale;
          float ropeTwist = mix(1.45, 0.7, uWedgeFactor);
          float wobble = sin(h * 9.0 - uTime * 5.2) * 0.45 * h * ropeTwist;
          pos.x += wobble + pow(h, 1.7) * uShear * 7.5;
          pos.z += cos(h * 7.5 - uTime * 4.4) * 0.35 * h * ropeTwist;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorTop;
        uniform vec3 uColorBottom;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        void main() {
          vec2 swirledUv = vec2(vUv.x * 6.0 + vUv.y * 3.8 - uTime * 2.0, vUv.y * 5.0 - uTime * 1.25);
          float n = noise(swirledUv) * 0.65 + noise(swirledUv * 2.3 + uTime) * 0.35;
          float edgeFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
          float alpha = clamp((n * 0.85 + 0.25) * edgeFade * 0.88, 0.0, 0.94);
          vec3 col = mix(uColorBottom, uColorTop, vUv.y) * (0.76 + 0.42 * n);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.funnelMesh = new THREE.Mesh(geo, this.funnelMat);
    scene.add(this.funnelMesh);

    // 1b. Orbiting Multi-Vortex Suction Sub-Vortices
    const subGeo = new THREE.CylinderGeometry(1.15, 0.24, 15, 14, 1, true);
    subGeo.translate(0, 7.5, 0);
    const subMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      transparent: true,
      opacity: 0.45,
      roughness: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.subVortexMesh = new THREE.InstancedMesh(subGeo, subMat, SUB_VORTEX_COUNT);
    scene.add(this.subVortexMesh);

    // 2. Supercell Rotating Wall Cloud Collar
    const cloudGeo = new THREE.CylinderGeometry(13.5, 9.5, 3.2, 28);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.95,
      transparent: true,
      opacity: 0.78,
      flatShading: true,
    });
    this.wallCloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
    this.wallCloudMesh.position.y = 26;
    scene.add(this.wallCloudMesh);

    // 3. Ground Dust Skirt Particles
    const dustGeo = new THREE.DodecahedronGeometry(0.46, 0);
    const dustMat = new THREE.MeshStandardMaterial({
      color: '#a8a29e',
      roughness: 0.92,
      transparent: true,
      opacity: 0.75,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_PARTICLE_COUNT);
    scene.add(this.dustMesh);

    // 4. Rain Curtain Streaks
    const rainGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.2, 4);
    const rainMat = new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.38,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_STREAK_COUNT);
    scene.add(this.rainMesh);
  }

  public setWindShear(shear: number) {
    this.funnelMat.uniforms.uShear.value = shear;
  }

  public update(
    elapsed: number,
    tornadoPos: THREE.Vector3,
    widthScale: number,
    damageRadius: number,
    weather: WeatherSettings,
    isChaserGroundScale = false,
    wedgeFactor = 0.45,
    isMultiVortex = false
  ) {
    // At life-size ground scale, give the massive mile-wide funnel a heavy, realistic rotational cadence
    const timeScale = isChaserGroundScale ? 0.48 : 1.0;
    const effectiveTime = elapsed * timeScale;
    this.funnelMat.uniforms.uTime.value = effectiveTime;
    this.funnelMat.uniforms.uWedgeFactor.value = THREE.MathUtils.clamp(
      wedgeFactor,
      0,
      1
    );

    const heightScale = isChaserGroundScale ? 1.45 : 1.0;
    const visualWidthScale = isChaserGroundScale ? widthScale * 1.15 : widthScale;

    this.funnelMesh.position.copy(tornadoPos);
    this.funnelMesh.scale.set(visualWidthScale, heightScale, visualWidthScale);

    // Update Orbiting Sub-Vortices for Multi-Vortex / EF4+ Giants
    const showSubVortices = isMultiVortex || (weather.efScale >= 4 && widthScale >= 1.25);
    const activeSubCount = showSubVortices ? (weather.efScale >= 5 ? 4 : 3) : 0;
    for (let i = 0; i < SUB_VORTEX_COUNT; i++) {
      if (i >= activeSubCount) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.subVortexMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const orbitAngle =
        effectiveTime * (3.6 + (i % 2) * 0.9) + (i * Math.PI * 2) / activeSubCount;
      const orbitRadius = damageRadius * (0.62 + 0.16 * Math.sin(effectiveTime * 2.1 + i));
      this.dummy.position.set(
        tornadoPos.x + Math.cos(orbitAngle) * orbitRadius,
        tornadoPos.y,
        tornadoPos.z + Math.sin(orbitAngle) * orbitRadius
      );
      this.dummy.rotation.set(
        Math.sin(orbitAngle) * 0.14,
        orbitAngle * 2.0,
        Math.cos(orbitAngle) * 0.14
      );
      this.dummy.scale.set(
        visualWidthScale * 0.52,
        heightScale * 0.95,
        visualWidthScale * 0.52
      );
      this.dummy.updateMatrix();
      this.subVortexMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.subVortexMesh.instanceMatrix.needsUpdate = true;

    this.wallCloudMesh.position.set(
      tornadoPos.x + weather.windShear * 5.2 * heightScale,
      tornadoPos.y + 25.5 * heightScale,
      tornadoPos.z
    );
    this.wallCloudMesh.scale.set(
      (0.85 + visualWidthScale * 0.45) * (isChaserGroundScale ? 1.35 : 1.0),
      heightScale,
      (0.85 + visualWidthScale * 0.45) * (isChaserGroundScale ? 1.35 : 1.0)
    );
    this.wallCloudMesh.rotation.y = effectiveTime * 0.65;

    // Update Rain Curtain Streaks
    const activeRainCount = Math.floor(RAIN_STREAK_COUNT * weather.rainIntensity);
    for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
      if (i >= activeRainCount) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const rx = tornadoPos.x + Math.sin(i * 17.3 + effectiveTime * 1.5) * (10 + (i % 22));
      const rz = tornadoPos.z + Math.cos(i * 23.1 + effectiveTime * 1.2) * (10 + (i % 22));
      const ry = 26 - ((elapsed * 22 + i * 1.7) % 26);

      this.dummy.position.set(rx, ry, rz);
      this.dummy.rotation.set(0, 0, -weather.windShear * 0.45);
      this.dummy.scale.setScalar(isChaserGroundScale ? 0.55 : 1);
      this.dummy.updateMatrix();
      this.rainMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;

    // Update Ground Dust Skirt
    const dustScaleMult = isChaserGroundScale ? 0.35 : 1.0;
    for (let i = 0; i < DUST_PARTICLE_COUNT; i++) {
      const angle = effectiveTime * (3.2 + (i % 5) * 0.6) + i;
      const r = damageRadius * (0.45 + (i % 10) * 0.08);
      const y = tornadoPos.y + ((effectiveTime * 2.5 + i * 0.3) % 3.4);
      this.dummy.position.set(
        tornadoPos.x + Math.cos(angle) * r,
        y,
        tornadoPos.z + Math.sin(angle) * r
      );
      this.dummy.rotation.set(angle, angle * 0.5, 0);
      this.dummy.scale.setScalar((0.5 + widthScale * 0.35) * dustScaleMult);
      this.dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
  }
}
