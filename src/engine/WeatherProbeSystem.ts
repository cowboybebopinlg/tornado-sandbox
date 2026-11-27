/**
 * @fileoverview Deployable "Turtle / Dorothy" Armored Weather Probe Subsystem.
 *
 * Allows Storm Chasers to drop an armored meteorological sensor pod onto the highway ahead of
 * the tornado and record peak core wind speed, deepest barometric pressure drop, and updraft
 * velocity when the vortex core sweeps directly over the probe!
 */

import * as THREE from 'three';
import type { ProbeDeploymentTelemetry } from '../types/sandbox';

export interface ProbeUpdateResult {
  justIntercepted: boolean;
  telemetry: ProbeDeploymentTelemetry;
}

export class WeatherProbeSystem {
  private probeGroup: THREE.Group;
  private beaconRing: THREE.Mesh;
  private beaconMat: THREE.MeshBasicMaterial;
  private domeMat: THREE.MeshStandardMaterial;

  private deployed = false;
  private intercepted = false;
  private interceptCount = 0;
  private probePos = new THREE.Vector3();

  private peakProbeWindMph = 0;
  private lowestProbePressureMb = 1013;
  private maxUpdraftMph = 0;

  constructor(scene: THREE.Scene) {
    this.probeGroup = new THREE.Group();
    this.probeGroup.visible = false;

    // Armored aerodynamic "Turtle" base disc
    const baseGeo = new THREE.CylinderGeometry(0.65, 1.05, 0.38, 16);
    const baseMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      roughness: 0.35,
      metalness: 0.45,
      flatShading: true,
    });
    const baseMesh = new THREE.Mesh(baseGeo, baseMat);
    baseMesh.position.y = 0.19;
    this.probeGroup.add(baseMesh);

    // Anemometer sensor mast & spinning-cup dome
    const mastGeo = new THREE.CylinderGeometry(0.1, 0.14, 0.55, 8);
    const mastMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      metalness: 0.6,
      roughness: 0.3,
    });
    const mastMesh = new THREE.Mesh(mastGeo, mastMat);
    mastMesh.position.y = 0.6;
    this.probeGroup.add(mastMesh);

    const domeGeo = new THREE.SphereGeometry(0.22, 12, 10);
    this.domeMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const domeMesh = new THREE.Mesh(domeGeo, this.domeMat);
    domeMesh.position.y = 0.9;
    this.probeGroup.add(domeMesh);

    // Ground telemetry beacon ring
    const ringGeo = new THREE.RingGeometry(1.15, 1.45, 28);
    ringGeo.rotateX(-Math.PI / 2);
    this.beaconMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    this.beaconRing = new THREE.Mesh(ringGeo, this.beaconMat);
    this.beaconRing.position.y = 0.08;
    this.probeGroup.add(this.beaconRing);

    scene.add(this.probeGroup);
  }

  public deployProbe(
    x: number,
    z: number,
    sampleHeight: (px: number, pz: number) => number
  ): void {
    const y = sampleHeight(x, z);
    this.probePos.set(x, y, z);
    this.probeGroup.position.copy(this.probePos);
    this.probeGroup.visible = true;

    this.deployed = true;
    this.intercepted = false;
    this.peakProbeWindMph = 0;
    this.lowestProbePressureMb = 1013;
    this.maxUpdraftMph = 0;

    this.domeMat.color.set('#38bdf8');
    this.domeMat.emissive.set('#0284c7');
    this.beaconMat.color.set('#38bdf8');
  }

  public clearProbe(): void {
    this.deployed = false;
    this.intercepted = false;
    this.probeGroup.visible = false;
  }

  public update(
    elapsed: number,
    tornadoPos: THREE.Vector3,
    damageRadius: number,
    windMph: number,
    pressureMb: number,
    isChaserGroundScale: boolean
  ): ProbeUpdateResult {
    if (!this.deployed) {
      return {
        justIntercepted: false,
        telemetry: {
          deployed: false,
          intercepted: false,
          distanceToProbeMiles: 0,
          peakProbeWindMph: 0,
          lowestProbePressureMb: 1013,
          maxUpdraftMph: 0,
          interceptCount: this.interceptCount,
        },
      };
    }

    // Calibrated visual scale so the probe looks realistic next to the 0.085 truck
    // while still visible in overhead 3D map mode.
    const scale = isChaserGroundScale ? 0.15 : 0.65;
    this.probeGroup.scale.setScalar(scale);

    // Pulse beacon ring
    const pulse = 1 + Math.sin(elapsed * 5.5) * 0.18;
    this.beaconRing.scale.set(pulse, 1, pulse);

    const distUnits = Math.hypot(
      this.probePos.x - tornadoPos.x,
      this.probePos.z - tornadoPos.z
    );
    const distMiles = Number((distUnits / 11.0).toFixed(2));

    let justIntercepted = false;
    const hitRadius = Math.max(1.4, damageRadius * 0.85);

    if (distUnits <= hitRadius) {
      if (!this.intercepted) {
        this.intercepted = true;
        this.interceptCount++;
        justIntercepted = true;
        this.domeMat.color.set('#4ade80');
        this.domeMat.emissive.set('#16a34a');
        this.beaconMat.color.set('#4ade80');
      }
      const coreFactor = Math.max(0.65, 1.0 - (distUnits / hitRadius) * 0.35);
      const sampledWind = Math.round(windMph * coreFactor);
      const sampledPressure = Math.round(pressureMb - coreFactor * 8);
      const sampledUpdraft = Math.round(sampledWind * 0.48);

      this.peakProbeWindMph = Math.max(this.peakProbeWindMph, sampledWind);
      this.lowestProbePressureMb = Math.min(
        this.lowestProbePressureMb,
        sampledPressure
      );
      this.maxUpdraftMph = Math.max(this.maxUpdraftMph, sampledUpdraft);
    }

    return {
      justIntercepted,
      telemetry: {
        deployed: true,
        intercepted: this.intercepted,
        distanceToProbeMiles: distMiles,
        peakProbeWindMph: this.peakProbeWindMph,
        lowestProbePressureMb: this.lowestProbePressureMb,
        maxUpdraftMph: this.maxUpdraftMph,
        interceptCount: this.interceptCount,
      },
    };
  }
}
