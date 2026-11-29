/**
 * @fileoverview Encapsulates the volumetric 3D tornado funnel (dual-layer GLSL condensation core +
 * swirling outer vapor sheath), multi-tiered rotating supercell mesocyclone wall cloud,
 * orbiting sub-vortices, ground debris dust skirt, and rain curtain particle streaks.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Manages only the visual representation and animation
 *   of the atmospheric vortex column and precipitation around `tornadoPos`.
 */

import * as THREE from 'three';
import type { WeatherSettings } from '../types/sandbox';

const RAIN_STREAK_COUNT = 160;
const HAIL_STONE_COUNT = 64;
const DUST_PARTICLE_COUNT = 110;
const SUB_VORTEX_COUNT = 4;

export class VortexSystem {
  private funnelMesh: THREE.Mesh;
  private funnelMat: THREE.ShaderMaterial;
  private outerSheathMesh: THREE.Mesh;
  private outerSheathMat: THREE.ShaderMaterial;
  private baseCollarMesh: THREE.Mesh;
  private subVortexMesh: THREE.InstancedMesh;
  private wallCloudGroup: THREE.Group;
  private shelfCloudMesh: THREE.Mesh;
  private dustMesh: THREE.InstancedMesh;
  private rainMesh: THREE.InstancedMesh;
  private hailMesh: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene) {
    // 1. Inner Dense Condensation Core Funnel (Fresnel-softened edges + helical FBM striations)
    const geo = new THREE.CylinderGeometry(7.6, 1.15, 27, 44, 36, true);
    geo.translate(0, 13.5, 0);

    const sharedVertexShader = `
      uniform float uTime;
      uniform float uShear;
      uniform float uWedgeFactor;
      uniform float uRadiusBoost;
      varying vec2 vUv;
      varying vec3 vViewNormal;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float h = uv.y;

        // Morph smoothly from skinny twisting rope (0.0) -> classic cone (0.45) -> flat-bottomed wedge (1.0)
        float ropeScale = mix(0.28, 0.96, pow(h, 1.85));
        float coneScale = mix(0.62, 1.38, pow(h, 1.42));
        float wedgeScale = mix(1.18, 1.48, pow(h, 0.65));
        float radiusScale = uWedgeFactor < 0.5
          ? mix(ropeScale, coneScale, uWedgeFactor * 2.0)
          : mix(coneScale, wedgeScale, (uWedgeFactor - 0.5) * 2.0);

        // Ground-contact inflow flare at the bottom 12%
        float groundFlare = (1.0 - smoothstep(0.0, 0.14, h)) * 0.25;
        pos.xz *= (radiusScale + groundFlare) * uRadiusBoost;

        float ropeTwist = mix(1.45, 0.7, uWedgeFactor);
        float wobble = sin(h * 9.0 - uTime * 5.2) * 0.45 * h * ropeTwist;
        pos.x += wobble + pow(h, 1.7) * uShear * 7.5;
        pos.z += cos(h * 7.5 - uTime * 4.4) * 0.35 * h * ropeTwist;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vViewNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `;

    const noiseChunk = `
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
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.55;
        for (int i = 0; i < 3; i++) {
          v += a * noise(p);
          p = p * 2.15 + vec2(13.7, 29.3);
          a *= 0.45;
        }
        return v;
      }
    `;

    this.funnelMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uShear: { value: 0.25 },
        uWedgeFactor: { value: 0.45 },
        uRadiusBoost: { value: 1.0 },
        uColorTop: { value: new THREE.Color('#1e293b') },
        uColorBottom: { value: new THREE.Color('#94a3b8') },
      },
      vertexShader: sharedVertexShader,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColorTop;
        uniform vec3 uColorBottom;
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        ${noiseChunk}

        void main() {
          vec2 swirledUv = vec2(vUv.x * 8.0 + vUv.y * 4.6 - uTime * 2.4, vUv.y * 6.5 - uTime * 1.45);
          float n = fbm(swirledUv);
          float streaks = noise(vec2(vUv.x * 16.0 - uTime * 3.8, vUv.y * 3.2 - uTime * 2.1));

          // Soft volumetric Fresnel silhouette so the cylinder edges never look sharp
          float ndotv = abs(dot(normalize(vViewNormal), normalize(vViewDir)));
          float silhouetteFade = smoothstep(0.04, 0.48, ndotv);
          float edgeFade = smoothstep(0.0, 0.07, vUv.y) * smoothstep(1.0, 0.85, vUv.y);

          float density = clamp((n * 0.72 + streaks * 0.28) * 1.15 + 0.14, 0.0, 1.0);
          float alpha = clamp(density * edgeFade * silhouetteFade * 0.96, 0.0, 0.95);

          // Darker soil/debris tint right near the ground, stormy slate higher up
          vec3 debrisTint = vec3(0.32, 0.29, 0.27);
          vec3 col = mix(debrisTint, mix(uColorBottom, uColorTop, vUv.y), smoothstep(0.0, 0.22, vUv.y));
          col *= (0.68 + 0.52 * n);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.funnelMesh = new THREE.Mesh(geo, this.funnelMat);
    scene.add(this.funnelMesh);

    // 1b. Outer Swirling Vapor & Condensation Sheath
    this.outerSheathMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uShear: { value: 0.25 },
        uWedgeFactor: { value: 0.45 },
        uRadiusBoost: { value: 1.24 },
      },
      vertexShader: sharedVertexShader,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;
        ${noiseChunk}

        void main() {
          vec2 uv2 = vec2(vUv.x * 5.0 + vUv.y * 3.2 - uTime * 1.65, vUv.y * 4.5 - uTime * 1.9);
          float n = fbm(uv2);
          float ndotv = abs(dot(normalize(vViewNormal), normalize(vViewDir)));
          float rimSoft = smoothstep(0.02, 0.55, ndotv);
          float edgeFade = smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
          float alpha = clamp((n - 0.18) * edgeFade * rimSoft * 0.52, 0.0, 0.48);
          vec3 mistCol = mix(vec3(0.55, 0.60, 0.66), vec3(0.22, 0.27, 0.34), vUv.y);
          gl_FragColor = vec4(mistCol, alpha);
        }
      `,
    });

    this.outerSheathMesh = new THREE.Mesh(geo, this.outerSheathMat);
    scene.add(this.outerSheathMesh);

    // 1b2. Dense Ground-Contact Debris & Condensation Collar (anchors funnel to the terrain)
    const collarGeo = new THREE.CylinderGeometry(3.2, 5.4, 4.2, 32, 1, true);
    collarGeo.translate(0, 2.1, 0);
    const collarMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.96,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.baseCollarMesh = new THREE.Mesh(collarGeo, collarMat);
    scene.add(this.baseCollarMesh);

    // 1c. Orbiting Multi-Vortex Suction Sub-Vortices (tapered & anchored from ground collar up into wall cloud)
    const subGeo = new THREE.CylinderGeometry(1.75, 0.24, 24.5, 18, 1, true);
    subGeo.translate(0, 12.25, 0);
    const subMat = new THREE.MeshStandardMaterial({
      color: '#94a3b8',
      transparent: true,
      opacity: 0.56,
      roughness: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.subVortexMesh = new THREE.InstancedMesh(subGeo, subMat, SUB_VORTEX_COUNT);
    scene.add(this.subVortexMesh);

    // 2. Multi-Tiered Supercell Rotating Mesocyclone Wall Cloud
    this.wallCloudGroup = new THREE.Group();
    const tierSpecs = [
      { rTop: 15.5, rBot: 11.0, h: 2.6, y: 25.5, color: '#1e293b', opacity: 0.85 },
      { rTop: 22.0, rBot: 15.0, h: 3.4, y: 28.0, color: '#0f172a', opacity: 0.76 },
      { rTop: 32.0, rBot: 21.5, h: 4.0, y: 31.2, color: '#0f172a', opacity: 0.58 },
    ];
    for (const tier of tierSpecs) {
      const cGeo = new THREE.CylinderGeometry(tier.rTop, tier.rBot, tier.h, 32);
      const cMat = new THREE.MeshStandardMaterial({
        color: tier.color,
        roughness: 0.96,
        transparent: true,
        opacity: tier.opacity,
        flatShading: true,
      });
      const mesh = new THREE.Mesh(cGeo, cMat);
      mesh.position.y = tier.y - 25.5;
      this.wallCloudGroup.add(mesh);
    }
    scene.add(this.wallCloudGroup);

    // 2b. Curved RFD Gust Front Shelf Cloud sweeping ahead of the supercell
    const shelfGeo = new THREE.CylinderGeometry(
      26,
      32,
      2.6,
      24,
      1,
      true,
      -Math.PI * 0.45,
      Math.PI * 0.9
    );
    const shelfMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.95,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shelfCloudMesh = new THREE.Mesh(shelfGeo, shelfMat);
    scene.add(this.shelfCloudMesh);

    // 3. Ground Debris & Dust Skirt Particles (soil + condensation puffs)
    const dustGeo = new THREE.DodecahedronGeometry(0.48, 0);
    const dustMat = new THREE.MeshStandardMaterial({
      vertexColors: false,
      color: '#a8a29e',
      roughness: 0.94,
      transparent: true,
      opacity: 0.72,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, DUST_PARTICLE_COUNT);
    const dustColor = new THREE.Color();
    for (let i = 0; i < DUST_PARTICLE_COUNT; i++) {
      dustColor.setHex(i % 3 === 0 ? 0x57534e : i % 3 === 1 ? 0x78716c : 0xcbd5e1);
      this.dustMesh.setColorAt(i, dustColor);
    }
    if (this.dustMesh.instanceColor) this.dustMesh.instanceColor.needsUpdate = true;
    scene.add(this.dustMesh);

    // 4. Rain Curtain Streaks
    const rainGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.4, 4);
    const rainMat = new THREE.MeshBasicMaterial({
      color: '#7dd3fc',
      transparent: true,
      opacity: 0.36,
    });
    this.rainMesh = new THREE.InstancedMesh(rainGeo, rainMat, RAIN_STREAK_COUNT);
    scene.add(this.rainMesh);

    // 5. Rear-Flank Downdraft Hail Core Stones
    const hailGeo = new THREE.IcosahedronGeometry(0.14, 0);
    const hailMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.85,
    });
    this.hailMesh = new THREE.InstancedMesh(hailGeo, hailMat, HAIL_STONE_COUNT);
    scene.add(this.hailMesh);
  }

  public setWindShear(shear: number) {
    this.funnelMat.uniforms.uShear.value = shear;
    this.outerSheathMat.uniforms.uShear.value = shear;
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
    const timeScale = isChaserGroundScale ? 0.48 : 1.0;
    const effectiveTime = elapsed * timeScale;
    const clampedWedge = THREE.MathUtils.clamp(wedgeFactor, 0, 1);

    this.funnelMat.uniforms.uTime.value = effectiveTime;
    this.funnelMat.uniforms.uWedgeFactor.value = clampedWedge;
    this.outerSheathMat.uniforms.uTime.value = effectiveTime;
    this.outerSheathMat.uniforms.uWedgeFactor.value = clampedWedge;

    const heightScale = isChaserGroundScale ? 1.45 : 1.0;
    const visualWidthScale = isChaserGroundScale ? widthScale * 1.15 : widthScale;

    this.funnelMesh.position.copy(tornadoPos);
    this.funnelMesh.scale.set(visualWidthScale, heightScale, visualWidthScale);

    this.outerSheathMesh.position.copy(tornadoPos);
    this.outerSheathMesh.scale.set(visualWidthScale, heightScale, visualWidthScale);

    // Ground-contact collar anchors the tornado base firmly to the earth
    this.baseCollarMesh.position.copy(tornadoPos);
    this.baseCollarMesh.rotation.y = -effectiveTime * 2.2;
    const collarWidth = visualWidthScale * (0.78 + clampedWedge * 0.45);
    this.baseCollarMesh.scale.set(collarWidth, heightScale * 0.9, collarWidth);

    // Update Orbiting Sub-Vortices (anchored inside the base collar and leaning up into the wall cloud)
    const showSubVortices =
      isMultiVortex || (weather.efScale >= 4 && widthScale >= 1.25);
    const activeSubCount = showSubVortices ? (weather.efScale >= 5 ? 4 : 3) : 0;
    for (let i = 0; i < SUB_VORTEX_COUNT; i++) {
      if (i >= activeSubCount) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.subVortexMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const orbitAngle =
        effectiveTime * (3.4 + (i % 2) * 0.8) +
        (i * Math.PI * 2) / activeSubCount;
      const orbitRadius =
        damageRadius * (0.48 + 0.1 * Math.sin(effectiveTime * 2.1 + i));
      this.dummy.position.set(
        tornadoPos.x + Math.cos(orbitAngle) * orbitRadius,
        tornadoPos.y,
        tornadoPos.z + Math.sin(orbitAngle) * orbitRadius
      );
      // Lean inward slightly toward the upper mesocyclone so sub-vortices stay anchored to the wall cloud
      this.dummy.rotation.set(
        -Math.sin(orbitAngle) * 0.1,
        orbitAngle * 2.0,
        Math.cos(orbitAngle) * 0.1
      );
      this.dummy.scale.set(
        visualWidthScale * 0.56,
        heightScale * 1.02,
        visualWidthScale * 0.56
      );
      this.dummy.updateMatrix();
      this.subVortexMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.subVortexMesh.instanceMatrix.needsUpdate = true;

    // Multi-tiered Rotating Mesocyclone Wall Cloud
    this.wallCloudGroup.position.set(
      tornadoPos.x + weather.windShear * 5.2 * heightScale,
      tornadoPos.y + 25.5 * heightScale,
      tornadoPos.z
    );
    const cloudWidth =
      (0.88 + visualWidthScale * 0.45) * (isChaserGroundScale ? 1.35 : 1.0);
    this.wallCloudGroup.scale.set(cloudWidth, heightScale, cloudWidth);
    this.wallCloudGroup.rotation.y = effectiveTime * 0.55;

    this.shelfCloudMesh.position.set(
      tornadoPos.x + 8.0,
      tornadoPos.y + 21.5 * heightScale,
      tornadoPos.z - 6.0
    );
    this.shelfCloudMesh.scale.set(cloudWidth, heightScale, cloudWidth);
    this.shelfCloudMesh.rotation.y = Math.sin(effectiveTime * 0.12) * 0.25;

    // Update Rain Curtain Streaks
    const activeRainCount = Math.floor(RAIN_STREAK_COUNT * weather.rainIntensity);
    for (let i = 0; i < RAIN_STREAK_COUNT; i++) {
      if (i >= activeRainCount) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const rx =
        tornadoPos.x + Math.sin(i * 17.3 + effectiveTime * 1.5) * (10 + (i % 22));
      const rz =
        tornadoPos.z + Math.cos(i * 23.1 + effectiveTime * 1.2) * (10 + (i % 22));
      const ry = 26 - ((elapsed * 22 + i * 1.7) % 26);

      this.dummy.position.set(rx, ry, rz);
      this.dummy.rotation.set(0, 0, -weather.windShear * 0.45);
      this.dummy.scale.setScalar(isChaserGroundScale ? 0.55 : 1);
      this.dummy.updateMatrix();
      this.rainMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.rainMesh.instanceMatrix.needsUpdate = true;

    // Update Rear-Flank Downdraft Hail Core (EF2+ storms with rain)
    const showHail = weather.efScale >= 2 && weather.rainIntensity > 0.25;
    for (let i = 0; i < HAIL_STONE_COUNT; i++) {
      if (!showHail) {
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.hailMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      const hx =
        tornadoPos.x - 6.0 + Math.sin(i * 11.7 + effectiveTime) * (4 + (i % 9));
      const hz =
        tornadoPos.z + 4.0 + Math.cos(i * 19.3 + effectiveTime) * (4 + (i % 9));
      const hy = 24 - ((elapsed * 26 + i * 2.1) % 24);
      this.dummy.position.set(hx, hy, hz);
      this.dummy.rotation.set(elapsed * 4 + i, elapsed * 3, 0);
      this.dummy.scale.setScalar(isChaserGroundScale ? 0.35 : 0.9);
      this.dummy.updateMatrix();
      this.hailMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.hailMesh.instanceMatrix.needsUpdate = true;

    // Update Ground Dust & Debris Skirt
    const dustScaleMult = isChaserGroundScale ? 0.36 : 1.0;
    for (let i = 0; i < DUST_PARTICLE_COUNT; i++) {
      const angle = effectiveTime * (3.4 + (i % 5) * 0.65) + i;
      const r = damageRadius * (0.42 + (i % 12) * 0.085);
      const y = tornadoPos.y + ((effectiveTime * 2.8 + i * 0.32) % 4.2);
      this.dummy.position.set(
        tornadoPos.x + Math.cos(angle) * r,
        y,
        tornadoPos.z + Math.sin(angle) * r
      );
      this.dummy.rotation.set(angle, angle * 0.5, 0);
      this.dummy.scale.setScalar((0.48 + widthScale * 0.36) * dustScaleMult);
      this.dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
  }
}
