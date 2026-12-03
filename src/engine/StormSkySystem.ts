/**
 * @fileoverview Procedural GLSL Supercell Skybox Dome.
 *
 * Renders an enclosing 360° atmospheric storm sky dome (`THREE.BackSide`) featuring:
 * - Eerie hail-core green/slate Tornado Alley supercell horizon gradients
 * - Drifting multi-octave FBM storm clouds & backlit mammatus cloud bellies
 * - Distant clear-slot sunset/daylight horizon glow
 * - Internal sheet-lightning cloud illumination synced with `SceneManager`
 */

import * as THREE from 'three';

export class StormSkySystem {
  private skyMesh: THREE.Mesh;
  private skyMat: THREE.ShaderMaterial;

  constructor(scene: THREE.Scene) {
    const geo = new THREE.SphereGeometry(240, 48, 32);

    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uTimeOfDay: { value: 0.58 },
        uEfScale: { value: 4.0 },
        uLightning: { value: 0.0 },
        uStormDir: { value: new THREE.Vector3(0.7, 0.0, -0.7) },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uTimeOfDay;
        uniform float uEfScale;
        uniform float uLightning;
        uniform vec3 uStormDir;
        varying vec3 vWorldDir;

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
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * noise(p);
            p = p * 2.05 + vec2(17.1, 31.4);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, -0.1, 1.0);

          // Day / Dusk / Night sky palettes
          vec3 nightZenith = vec3(0.02, 0.03, 0.07);
          vec3 nightHorizon = vec3(0.06, 0.11, 0.14);

          vec3 duskZenith = vec3(0.09, 0.11, 0.19);
          vec3 duskHorizon = vec3(0.24, 0.30, 0.28); // Eerie hail-green dusk

          vec3 dayZenith = vec3(0.11, 0.17, 0.26);
          vec3 dayHorizon = vec3(0.30, 0.40, 0.38); // Classic Tornado Alley green-gray

          vec3 zenith = uTimeOfDay < 0.5
            ? mix(nightZenith, duskZenith, uTimeOfDay * 2.0)
            : mix(duskZenith, dayZenith, (uTimeOfDay - 0.5) * 2.0);
          vec3 horizon = uTimeOfDay < 0.5
            ? mix(nightHorizon, duskHorizon, uTimeOfDay * 2.0)
            : mix(duskHorizon, dayHorizon, (uTimeOfDay - 0.5) * 2.0);

          // Darken sky slightly for stronger EF4/EF5 supercells
          float stormDarken = 1.0 - clamp(uEfScale / 5.0, 0.0, 1.0) * 0.28;
          vec3 baseSky = mix(horizon, zenith, pow(max(0.0, h), 0.55)) * stormDarken;

          // Clear-slot horizon glow opposite the main storm core
          float clearSlot = max(0.0, dot(normalize(vec3(dir.x, 0.0, dir.z)), -normalize(uStormDir)));
          float slotBand = pow(clearSlot, 3.0) * exp(-abs(h - 0.08) * 7.5);
          vec3 slotColor = mix(vec3(0.18, 0.24, 0.35), vec3(0.88, 0.52, 0.26), smoothstep(0.15, 0.65, uTimeOfDay));
          baseSky += slotColor * slotBand * 0.45 * uTimeOfDay;

          // Swirling Supercell Cloud Deck & Mammatus Texture
          vec2 cloudUv = dir.xz / (max(0.14, h + 0.16)) * 1.45;
          cloudUv += vec2(uTime * 0.018, uTime * 0.011);
          float c1 = fbm(cloudUv);
          float c2 = fbm(cloudUv * 2.2 - vec2(uTime * 0.025, 0.0));
          float cloudDensity = smoothstep(0.28, 0.82, c1 * 0.68 + c2 * 0.32);

          vec3 cloudDark = mix(vec3(0.03, 0.04, 0.08), vec3(0.12, 0.16, 0.21), uTimeOfDay);
          vec3 cloudLit = mix(vec3(0.09, 0.14, 0.18), vec3(0.42, 0.52, 0.50), uTimeOfDay);
          vec3 cloudCol = mix(cloudDark, cloudLit, smoothstep(0.35, 0.85, c2));

          // Internal Sheet-Lightning Flash inside the cloud deck
          float flashMask = smoothstep(0.35, 0.85, c1) * smoothstep(0.02, 0.5, h);
          cloudCol += vec3(0.55, 0.78, 1.0) * uLightning * flashMask * 0.85;

          float horizonFade = smoothstep(-0.02, 0.18, h);
          vec3 finalCol = mix(baseSky, cloudCol, cloudDensity * 0.85 * horizonFade);

          // Subtle horizon atmospheric haze
          finalCol = mix(horizon * stormDarken, finalCol, smoothstep(-0.04, 0.12, h));

          gl_FragColor = vec4(finalCol, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(geo, this.skyMat);
    scene.add(this.skyMesh);
  }

  public setVisible(visible: boolean) {
    this.skyMesh.visible = visible;
  }

  public update(
    elapsed: number,
    centerPos: THREE.Vector3,
    timeOfDay: number,
    efScale: number,
    lightningIntensity: number
  ) {
    this.skyMesh.position.set(centerPos.x, 0, centerPos.z);
    this.skyMat.uniforms.uTime.value = elapsed;
    this.skyMat.uniforms.uTimeOfDay.value = timeOfDay;
    this.skyMat.uniforms.uEfScale.value = efScale;
    this.skyMat.uniforms.uLightning.value = Math.min(1.0, lightningIntensity / 30);
  }
}
