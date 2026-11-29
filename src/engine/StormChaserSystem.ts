/**
 * @fileoverview True Physical & Temporal Scale Vehicle Physics, Multi-Node GLB Loader
 * (`/models/chaser_pickup.glb`), 4-Wheel Suspension & Tornado Vortex Lift for "Storm Chaser Mode".
 *
 * Physical & Temporal Scale Calibration:
 * - **Why Everything Felt Too Fast & Too Giant Before**:
 *   1. Our 110x110 3D terrain covers roughly **10 miles x 10 miles** (`11.0 world units = 1.0 mile`,
 *      or `1.0 world unit = 146 meters / 480 feet`).
 *   2. Previously, `TRUCK_SCALE = 0.78` made the 4.8-unit pickup mesh `3.74 world units` long—which
 *      is **1,800 feet long (a third of a mile!)**, and `MAX_ROAD_SPEED_UNITS = 15.5` moved the truck
 *      at **1.4 miles per second (5,000+ MPH)** across the map while the tornado finished a 38-mile
 *      track in 16 seconds!
 * - **Calibrated Life-Size Street Scale & Real-Time Chaser Pacing**:
 *   1. **Pickup Truck Scale (`TRUCK_SCALE = 0.085`)**: The pickup truck is now ~0.41 world units long
 *      and ~0.16 units wide—fitting properly inside a SINGLE lane of a 1.1-unit-wide two-lane highway,
 *      with houses (`0.26x`), barns (`0.30x`), and water towers (`0.38x`) towering naturally above the cab!
 *   2. **Vehicle Highway Speed (`MAX_ROAD_SPEED_UNITS = 1.05` units/sec)**: At `1.05 units/sec`, the
 *      pickup travels across the map at a true, controllable highway intercept pace (displayed as `0–85 MPH`
 *      on the speedometer) where you have plenty of time to steer down straightaways, take highway
 *      intersections, and pace the storm!
 *   3. **Tornado Translation Speed in Chase Mode (`0.14x` real-time pacing in `SceneManager`)**:
 *      When in Storm Chaser Mode, the tornado moves across the countryside at ~35–45% of the pickup's
 *      top highway speed (`~0.38 units/sec`), so the storm feels massive, ominous, and catchable!
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ChaserCameraView, StormChaserTelemetry } from '../types/sandbox';
import type { RoadNetworkSystem } from './RoadNetworkSystem';

/**
 * Life-size pickup scale relative to highway lanes and roadside houses.
 */
const TRUCK_SCALE = 0.085;

/**
 * Calibrated world-space speeds (`11.0 world units = 1.0 mile`).
 * Top highway speed of 1.05 units/sec corresponds to 85 MPH on the chaser speedometer
 * and lets the player comfortably steer along highways and intersections!
 */
const MAX_ROAD_SPEED_UNITS = 0.525; // 85 MPH on paved highways (50% reduced world speed)
const MAX_OFFROAD_SPEED_UNITS = 0.275; // 45 MPH off-road in dirt/grass
const ENGINE_FORCE = 0.95; // Smooth, progressive ~3.5s 0-60 MPH acceleration
const BRAKE_FORCE = 2.4; // Crisp hydraulic disc braking
const REVERSE_FORCE = 0.65;
const AERO_DRAG_COEFF = 0.22;
const ROLLING_RESIST_ROAD = 0.22;
const ROLLING_RESIST_DIRT = 0.58;
const GRAVITY_UNITS = 4.8;

export class StormChaserSystem {
  private truckGroup: THREE.Group;
  private dashCabRoot: THREE.Object3D | null = null;
  private exteriorTruckRoot: THREE.Object3D | null = null;
  private steeringWheelNode: THREE.Object3D | null = null;
  private radarDishNode: THREE.Object3D | null = null;
  private wheelNodes: THREE.Object3D[] = [];
  private cabLight!: THREE.PointLight;
  private headlightBeam!: THREE.SpotLight;
  private headlightTarget!: THREE.Object3D;
  private lightbarAmberMat!: THREE.MeshBasicMaterial;
  private lightbarBlueMat!: THREE.MeshBasicMaterial;

  private active = false;
  private cameraView: ChaserCameraView = 'chase';

  // Rigid-body vehicle kinematics
  private vehiclePos = new THREE.Vector3(0, 0, 15);
  private vehicleYaw = 0; // Radians: 0 = facing -Z (North)
  private forwardVel = 0; // Signed forward speed (world units/sec)
  private lateralVel = 0; // Sideways tire drift slip speed (world units/sec)
  private verticalVel = 0; // Vertical velocity when airborne
  private longitudinalAccel = 0; // Instantaneous G-force for suspension squat/dive
  private steerAngle = 0; // Smoothed wheel steering [-1, +1]
  private wheelSpinAngle = 0;

  // Spring-damper suspension state
  private suspPitch = 0;
  private suspRoll = 0;
  private suspBounceY = 0;
  private suspBounceVel = 0;

  // Tornado Vortex Airborne Flight State
  private isAirborneInVortex = false;
  private vortexOrbitAngle = 0;
  private vortexAltitudeAboveGround = 0;
  private airborneTumblePitch = 0;
  private airborneTumbleRoll = 0;
  private vortexFlightTimer = 0;

  // Player control inputs
  private throttleInput = 0;
  private steerInput = 0;

  // Camera free-look & target lock
  private lookYawOffset = 0;
  private lookPitchOffset = 0.04;
  private autoLookAtTornado = false;
  private gyroEnabled = false;
  private firstPersonZoom: 1 | 3 | 6 = 1;

  private smoothCamPos = new THREE.Vector3();
  private smoothLookTarget = new THREE.Vector3();

  constructor(scene: THREE.Scene) {
    this.truckGroup = new THREE.Group();
    this.truckGroup.visible = false;
    this.truckGroup.scale.setScalar(TRUCK_SCALE);
    scene.add(this.truckGroup);

    // Subtle interior cab fill light scaled for 0.085x truck group
    this.cabLight = new THREE.PointLight('#bae6fd', 0.012, 0.35, 1);
    this.cabLight.position.set(0, 1.54, -0.25);
    this.truckGroup.add(this.cabLight);

    // Pickup Truck Headlight SpotLight Beam + Amber/Blue Storm Chaser Roof Lightbar
    this.headlightTarget = new THREE.Object3D();
    this.headlightTarget.position.set(0, 0.2, -32);
    this.truckGroup.add(this.headlightTarget);

    this.headlightBeam = new THREE.SpotLight(
      '#fef9c3',
      3.5,
      14,
      Math.PI / 5,
      0.45,
      1.2
    );
    this.headlightBeam.position.set(0, 0.85, -2.2);
    this.headlightBeam.target = this.headlightTarget;
    this.truckGroup.add(this.headlightBeam);

    const strobeGeo = new THREE.BoxGeometry(0.46, 0.14, 0.22);
    this.lightbarAmberMat = new THREE.MeshBasicMaterial({ color: '#f59e0b' });
    this.lightbarBlueMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' });
    const leftStrobe = new THREE.Mesh(strobeGeo, this.lightbarAmberMat);
    leftStrobe.position.set(-0.28, 1.88, -0.2);
    const rightStrobe = new THREE.Mesh(strobeGeo, this.lightbarBlueMat);
    rightStrobe.position.set(0.28, 1.88, -0.2);
    this.truckGroup.add(leftStrobe, rightStrobe);

    this.buildProceduralFallbackHierarchy();
    this.loadMultiNodeGlbModel();
  }

  private loadMultiNodeGlbModel() {
    const loader = new GLTFLoader();
    const modelUrl = `${import.meta.env.BASE_URL}models/chaser_pickup.glb`;
    loader.load(
      modelUrl,
      (gltf) => {
        gltf.scene.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.material = new THREE.MeshStandardMaterial({
              vertexColors: true,
              roughness: 0.85,
              metalness: 0.05,
              flatShading: true,
            });
          }
        });

        const fallback = this.truckGroup.getObjectByName('FallbackRoot');
        if (fallback) {
          this.truckGroup.remove(fallback);
        }

        this.dashCabRoot = gltf.scene;
        this.dashCabRoot.visible = this.cameraView === 'dash' || !this.exteriorTruckRoot;
        this.truckGroup.add(gltf.scene);

        this.steeringWheelNode =
          gltf.scene.getObjectByName('SteeringWheel') ?? null;
        if (this.steeringWheelNode) {
          this.steeringWheelNode.rotation.x = -0.35;
        }
        this.radarDishNode = gltf.scene.getObjectByName('RadarDish') ?? null;

        const fl = gltf.scene.getObjectByName('WheelFL');
        const fr = gltf.scene.getObjectByName('WheelFR');
        const rl = gltf.scene.getObjectByName('WheelRL');
        const rr = gltf.scene.getObjectByName('WheelRR');
        if (fl && fr && rl && rr) {
          this.wheelNodes = [fl, fr, rl, rr];
        }
      },
      undefined,
      () => {
        // Keep procedural hierarchy if offline
      }
    );

    // Also load the detailed Kenney CC0 red pickup truck for exterior 3rd-Person & 1st-Person views
    const extUrl = `${import.meta.env.BASE_URL}models/racing/vehicle_truck_red.glb`;
    loader.load(
      extUrl,
      (gltf) => {
        const ext = gltf.scene;
        ext.scale.setScalar(2.65);
        ext.rotation.y = Math.PI;
        ext.visible = this.cameraView !== 'dash';
        this.exteriorTruckRoot = ext;
        this.truckGroup.add(ext);
        if (this.dashCabRoot) {
          this.dashCabRoot.visible = this.cameraView === 'dash';
        }
      },
      undefined,
      () => {
        // Fallback to dashCabRoot if offline
      }
    );
  }

  private buildProceduralFallbackHierarchy() {
    const root = new THREE.Group();
    root.name = 'FallbackRoot';

    const redMat = new THREE.MeshStandardMaterial({
      color: '#dc2626',
      roughness: 0.35,
      metalness: 0.25,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.7,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.25,
      metalness: 0.8,
    });

    const hood = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 0.24, 1.55),
      redMat
    );
    hood.position.set(0, 0.86, -1.55);
    const dash = new THREE.Mesh(
      new THREE.BoxGeometry(1.68, 0.36, 0.48),
      darkMat
    );
    dash.position.set(0, 0.96, -0.72);
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.56, 1.85), redMat);
    bed.position.set(0, 0.74, 1.65);
    root.add(hood, dash, bed);

    const steer = new THREE.Mesh(
      new THREE.TorusGeometry(0.21, 0.032, 10, 20),
      darkMat
    );
    steer.position.set(-0.38, 1.12, -0.42);
    steer.rotation.x = -0.35;
    root.add(steer);
    this.steeringWheelNode = steer;

    const dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 12, 10),
      chromeMat
    );
    dish.position.set(0, 1.45, 1.65);
    root.add(dish);
    this.radarDishNode = dish;

    this.truckGroup.add(root);
  }

  public setCameraView(view: ChaserCameraView) {
    this.cameraView = view;
    this.lookYawOffset = 0;
  }

  public getCameraView(): ChaserCameraView {
    return this.cameraView;
  }

  public setAutoLookAtTornado(enabled: boolean) {
    this.autoLookAtTornado = enabled;
    if (!enabled) {
      this.lookYawOffset = 0;
    }
  }

  public getAutoLookAtTornado(): boolean {
    return this.autoLookAtTornado;
  }

  public addLookOffset(deltaYawRad: number, deltaPitchRad: number) {
    this.autoLookAtTornado = false;
    this.lookYawOffset = THREE.MathUtils.clamp(
      this.lookYawOffset + deltaYawRad,
      -Math.PI * 0.85,
      Math.PI * 0.85
    );
    this.lookPitchOffset = THREE.MathUtils.clamp(
      this.lookPitchOffset + deltaPitchRad,
      -0.25,
      0.55
    );
  }

  public setActive(
    active: boolean,
    roadSystem: RoadNetworkSystem,
    tornadoPos: THREE.Vector3,
    sampleHeight: (x: number, z: number) => number
  ) {
    this.active = active;
    this.truckGroup.visible = active && this.cameraView !== 'first-person';
    this.resetPhysicsState();

    if (active) {
      this.spawnOnNearestInterceptRoad(roadSystem, tornadoPos, sampleHeight);
    }
  }

  private resetPhysicsState() {
    this.throttleInput = 0;
    this.steerInput = 0;
    this.forwardVel = 0;
    this.lateralVel = 0;
    this.verticalVel = 0;
    this.longitudinalAccel = 0;
    this.suspPitch = 0;
    this.suspRoll = 0;
    this.suspBounceY = 0;
    this.suspBounceVel = 0;
    this.isAirborneInVortex = false;
    this.vortexAltitudeAboveGround = 0;
    this.airborneTumblePitch = 0;
    this.airborneTumbleRoll = 0;
    this.vortexFlightTimer = 0;
    this.lookYawOffset = 0;
    this.lookPitchOffset = 0.04;
  }

  /**
   * Spawns the pickup truck on the closest highway ~7-10 world units (~0.7 to 0.9 miles) from the
   * tornado so the storm looms huge on the horizon and can be intercepted at realistic highway speed.
   */
  public spawnOnNearestInterceptRoad(
    roadSystem: RoadNetworkSystem,
    tornadoPos: THREE.Vector3,
    sampleHeight: (x: number, z: number) => number
  ) {
    this.resetPhysicsState();
    const segments = roadSystem.getSegments();
    let bestIdx = 0;
    let bestT = 0.4;
    let bestScore = Infinity;

    segments.forEach((seg, idx) => {
      for (const sampleT of [0.25, 0.5, 0.75]) {
        const pose = roadSystem.sampleChaserVehiclePose(
          idx,
          sampleT,
          sampleHeight
        );
        if (!pose) continue;
        const dist = Math.hypot(
          pose.position.x - tornadoPos.x,
          pose.position.z - tornadoPos.z
        );
        // Ideal starting intercept distance: ~8.5 units (~0.77 miles from tornado center)
        const score =
          Math.abs(dist - 8.5) + (seg.kind === 'interstate' ? -1.5 : 0);
        if (score < bestScore) {
          bestScore = score;
          bestIdx = idx;
          bestT = sampleT;
        }
      }
    });

    const pose = roadSystem.sampleChaserVehiclePose(
      bestIdx,
      bestT,
      sampleHeight
    );
    if (pose) {
      this.vehiclePos.copy(pose.position);
      const tx = Math.cos(pose.headingRad);
      const tz = Math.sin(pose.headingRad);
      const toStormX = tornadoPos.x - this.vehiclePos.x;
      const toStormZ = tornadoPos.z - this.vehiclePos.z;
      const sign = tx * toStormX + tz * toStormZ >= 0 ? 1 : -1;
      this.vehicleYaw = Math.atan2(-tx * sign, -tz * sign);
    } else {
      this.vehiclePos.set(
        tornadoPos.x,
        sampleHeight(tornadoPos.x, tornadoPos.z + 9) + 0.26,
        tornadoPos.z + 9
      );
      this.vehicleYaw = 0;
    }

    this.truckGroup.position.copy(this.vehiclePos);
    this.truckGroup.rotation.set(0, this.vehicleYaw, 0);
    this.computeCameraPose(
      tornadoPos,
      sampleHeight,
      this.smoothCamPos,
      this.smoothLookTarget
    );
  }

  public snapToClosestRoad(
    roadSystem: RoadNetworkSystem,
    tornadoPos: THREE.Vector3,
    sampleHeight: (x: number, z: number) => number
  ) {
    const wasAirborne = this.isAirborneInVortex;
    this.resetPhysicsState();

    if (wasAirborne) {
      const awayX = this.vehiclePos.x - tornadoPos.x;
      const awayZ = this.vehiclePos.z - tornadoPos.z;
      const len = Math.hypot(awayX, awayZ) || 1;
      this.vehiclePos.x = THREE.MathUtils.clamp(
        tornadoPos.x + (awayX / len) * 9.5,
        -44,
        44
      );
      this.vehiclePos.z = THREE.MathUtils.clamp(
        tornadoPos.z + (awayZ / len) * 9.5,
        -44,
        44
      );
    }

    const nearest = roadSystem.queryNearestRoad(
      this.vehiclePos.x,
      this.vehiclePos.z
    );
    this.vehiclePos.x = nearest.closestX;
    this.vehiclePos.z = nearest.closestZ;
    this.vehiclePos.y =
      sampleHeight(this.vehiclePos.x, this.vehiclePos.z) + 0.26;

    this.suspBounceVel = -0.35;

    const tx = Math.cos(nearest.tangentRad);
    const tz = Math.sin(nearest.tangentRad);
    const toStormX = tornadoPos.x - this.vehiclePos.x;
    const toStormZ = tornadoPos.z - this.vehiclePos.z;
    const sign = tx * toStormX + tz * toStormZ >= 0 ? 1 : -1;
    this.vehicleYaw = Math.atan2(-tx * sign, -tz * sign);

    this.computeCameraPose(
      tornadoPos,
      sampleHeight,
      this.smoothCamPos,
      this.smoothLookTarget
    );
  }

  public isActive(): boolean {
    return this.active;
  }

  public setThrottle(throttle: number) {
    this.throttleInput = THREE.MathUtils.clamp(throttle, -1, 1);
  }

  public setSteering(steer: number) {
    this.steerInput = THREE.MathUtils.clamp(steer, -1, 1);
  }

  public setGyroEnabled(enabled: boolean) {
    this.gyroEnabled = enabled;
    if (enabled) {
      this.autoLookAtTornado = false;
    }
  }

  public setGyroLook(yawRad: number, pitchRad: number) {
    if (!this.gyroEnabled) return;
    this.lookYawOffset = yawRad;
    this.lookPitchOffset = THREE.MathUtils.clamp(pitchRad, -0.38, 1.25);
  }

  public setFirstPersonZoom(zoom: 1 | 3 | 6) {
    this.firstPersonZoom = zoom;
  }

  public spawnAtPoint(
    x: number,
    z: number,
    tornadoPos: THREE.Vector3,
    sampleHeight: (px: number, pz: number) => number
  ) {
    this.resetPhysicsState();
    const clampedX = THREE.MathUtils.clamp(x, -49, 49);
    const clampedZ = THREE.MathUtils.clamp(z, -49, 49);
    this.vehiclePos.set(clampedX, sampleHeight(clampedX, clampedZ), clampedZ);
    const toStormX = tornadoPos.x - clampedX;
    const toStormZ = tornadoPos.z - clampedZ;
    this.vehicleYaw = Math.atan2(-toStormX, -toStormZ);
    this.computeCameraPose(
      tornadoPos,
      sampleHeight,
      this.smoothCamPos,
      this.smoothLookTarget
    );
  }

  private computeCameraPose(
    tornadoPos: THREE.Vector3,
    sampleHeight: (x: number, z: number) => number,
    outCamPos: THREE.Vector3,
    outLookTarget: THREE.Vector3
  ) {
    let viewYaw = this.vehicleYaw + this.lookYawOffset;
    if (this.autoLookAtTornado) {
      const toStormX = tornadoPos.x - this.vehiclePos.x;
      const toStormZ = tornadoPos.z - this.vehiclePos.z;
      viewYaw = Math.atan2(-toStormX, -toStormZ);
    }

    const lookDirX = -Math.sin(viewYaw);
    const lookDirZ = -Math.cos(viewYaw);

    if (this.cameraView === 'dash') {
      // FIRST-PERSON DASH VIEW:
      // Because `truckGroup.matrixWorld` includes `TRUCK_SCALE = 0.085`, transforming local coordinates
      // `(-0.38, 1.40, 0.16)` places the camera at the exact life-size driver's seat inside the cab!
      this.truckGroup.updateMatrixWorld(true);
      const localEye = new THREE.Vector3(-0.38, 1.4, 0.16);
      const localLook = new THREE.Vector3(
        -0.38 - Math.sin(this.lookYawOffset) * 25,
        1.4 + Math.tan(this.lookPitchOffset - 0.02) * 25,
        0.16 - Math.cos(this.lookYawOffset) * 25
      );

      outCamPos.copy(localEye).applyMatrix4(this.truckGroup.matrixWorld);
      if (this.autoLookAtTornado && !this.isAirborneInVortex) {
        outLookTarget.set(
          tornadoPos.x,
          this.vehiclePos.y + 1.8,
          tornadoPos.z
        );
      } else {
        outLookTarget.copy(localLook).applyMatrix4(this.truckGroup.matrixWorld);
      }
    } else if (this.cameraView === 'first-person') {
      // FIRST-PERSON STANDING STORM PHOTOGRAPHER / GYRO VIEWFINDER MODE:
      // Pure on-foot human eye-level view (~0.16 units above ground) with NO truck spawned,
      // looking freely 360° around and up to +72° into the wall cloud!
      const standGroundY = sampleHeight(this.vehiclePos.x, this.vehiclePos.z);
      const eyeY = Math.max(standGroundY + 0.16, this.vehiclePos.y + 0.08);

      outCamPos.set(this.vehiclePos.x, eyeY, this.vehiclePos.z);
      outLookTarget.set(
        this.vehiclePos.x + lookDirX * 18,
        eyeY + Math.tan(this.lookPitchOffset) * 18,
        this.vehiclePos.z + lookDirZ * 18
      );
    } else {
      // THIRD-PERSON CHASE VIEW:
      // Elevated & pulled back so the truck sits in the lower third of the frame
      // with a clear view of the road, terrain, and tornado ahead.
      const chaseDist = this.isAirborneInVortex ? 1.55 : 1.15;
      const camX = this.vehiclePos.x - lookDirX * chaseDist;
      const camZ = this.vehiclePos.z - lookDirZ * chaseDist;
      const groundY = sampleHeight(camX, camZ);
      const camY = Math.max(
        groundY + 0.45,
        this.vehiclePos.y + (this.isAirborneInVortex ? 0.72 : 0.56)
      );

      outCamPos.set(camX, camY, camZ);
      if (this.isAirborneInVortex) {
        outLookTarget.set(
          THREE.MathUtils.lerp(this.vehiclePos.x, tornadoPos.x, 0.35),
          this.vehiclePos.y + 0.15,
          THREE.MathUtils.lerp(this.vehiclePos.z, tornadoPos.z, 0.35)
        );
      } else {
        outLookTarget.set(
          this.vehiclePos.x + lookDirX * 12,
          this.vehiclePos.y + 0.42 + 12 * Math.tan(this.lookPitchOffset),
          this.vehiclePos.z + lookDirZ * 12
        );
      }
    }
  }

  public update(
    dt: number,
    elapsed: number,
    camera: THREE.PerspectiveCamera,
    controlsTarget: THREE.Vector3,
    roadSystem: RoadNetworkSystem,
    tornadoPos: THREE.Vector3,
    damageRadius: number,
    efScale: number,
    sampleHeight: (x: number, z: number) => number
  ): StormChaserTelemetry {
    if (!this.active) {
      return {
        active: false,
        cameraView: this.cameraView,
        roadName: 'Overhead God View',
        roadIndex: 0,
        onRoad: true,
        headingDeg: 0,
        vehicleSpeedMph: 0,
        engineRpm: 800,
        gearLabel: 'P',
        distanceToTornadoMiles: 0,
        inDangerZone: false,
        isAirborneInVortex: false,
        altitudeFeetAGL: 0,
        gyroEnabled: this.gyroEnabled,
      };
    }

    const roadQuery = roadSystem.queryNearestRoad(
      this.vehiclePos.x,
      this.vehiclePos.z
    );

    const distWorld = Math.hypot(
      tornadoPos.x - this.vehiclePos.x,
      tornadoPos.z - this.vehiclePos.z
    );
    const edgeDistWorld = Math.max(0.05, distWorld - damageRadius * 0.65);
    const distanceToTornadoMiles = Number((edgeDistWorld / 11.0).toFixed(2));
    const inDangerZone = distanceToTornadoMiles < 0.45;

    // Smooth steering wheel response & 3D interior steering wheel / front tire rotation
    this.steerAngle = THREE.MathUtils.lerp(
      this.steerAngle,
      this.steerInput,
      Math.min(1, dt * 10)
    );
    if (this.steeringWheelNode) {
      this.steeringWheelNode.rotation.set(-0.35, 0, this.steerAngle * 0.92);
    }
    if (this.radarDishNode) {
      this.radarDishNode.rotation.y = elapsed * 2.4;
    }

    // Check Tornado Vortex Core Lift Trigger (Disabled in First-Person Mode so observer is unaffected by storm)
    const liftRadius = damageRadius * 0.82;
    if (
      this.cameraView !== 'first-person' &&
      !this.isAirborneInVortex &&
      distWorld < liftRadius &&
      efScale >= 1
    ) {
      this.isAirborneInVortex = true;
      this.vortexOrbitAngle = Math.atan2(
        this.vehiclePos.z - tornadoPos.z,
        this.vehiclePos.x - tornadoPos.x
      );
      this.vortexAltitudeAboveGround = Math.max(
        0.08,
        this.vortexAltitudeAboveGround
      );
      this.verticalVel = 1.6 + efScale * 0.55;
      this.vortexFlightTimer = 0;
    }

    const baseGroundY = sampleHeight(this.vehiclePos.x, this.vehiclePos.z);

    if (this.isAirborneInVortex) {
      // ======================================================================
      // PHASE A: AIRBORNE INSIDE THE TORNADO VORTEX (Real-Time Paced Spiral!)
      // ======================================================================
      this.vortexFlightTimer += dt;

      // Realistic cyclonic orbit speed around the wide funnel wall
      const angularSpeed = 1.35 + efScale * 0.35;
      this.vortexOrbitAngle += angularSpeed * dt;

      const playerEscapeBoost =
        (Math.abs(this.throttleInput) + Math.abs(this.steerInput)) * 0.85;
      const targetOrbitRadius =
        damageRadius * (0.48 + Math.min(0.95, this.vortexFlightTimer * 0.06)) +
        playerEscapeBoost;

      const targetX =
        tornadoPos.x + Math.cos(this.vortexOrbitAngle) * targetOrbitRadius;
      const targetZ =
        tornadoPos.z + Math.sin(this.vortexOrbitAngle) * targetOrbitRadius;

      this.vehiclePos.x = THREE.MathUtils.lerp(
        this.vehiclePos.x,
        targetX,
        Math.min(1, dt * 4.5)
      );
      this.vehiclePos.z = THREE.MathUtils.lerp(
        this.vehiclePos.z,
        targetZ,
        Math.min(1, dt * 4.5)
      );

      // Updraft climbs smoothly up to ~1,800-3,200 ft AGL (3.8 to 7.5 world units)
      const maxVortexHeight = 3.2 + efScale * 0.95;
      const isFlungOut = this.vortexFlightTimer > 13.0 || efScale === 0;

      if (!isFlungOut && this.vortexAltitudeAboveGround < maxVortexHeight) {
        const updraftAccel =
          (1.1 + efScale * 0.45) *
          (1 - this.vortexAltitudeAboveGround / (maxVortexHeight + 1.5));
        this.verticalVel = THREE.MathUtils.lerp(
          this.verticalVel,
          updraftAccel,
          dt * 2.5
        );
      } else {
        this.verticalVel -= GRAVITY_UNITS * 0.55 * dt;
      }

      this.vortexAltitudeAboveGround += this.verticalVel * dt;

      this.vehicleYaw += (angularSpeed * 0.55 + this.steerAngle * 0.9) * dt;
      this.airborneTumblePitch =
        Math.sin(elapsed * 2.6) * 0.26 + this.throttleInput * 0.15;
      this.airborneTumbleRoll =
        Math.cos(elapsed * 3.1) * 0.32 - this.steerAngle * 0.22;

      this.wheelSpinAngle -= 14 * dt;

      if (this.vortexAltitudeAboveGround <= 0.02 && this.verticalVel < 0) {
        this.isAirborneInVortex = false;
        this.vortexAltitudeAboveGround = 0;
        this.verticalVel = 0;
        this.airborneTumblePitch = 0;
        this.airborneTumbleRoll = 0;
        this.forwardVel = 0.35;
        this.suspBounceVel = -0.45;
      }

      const roadLift = roadQuery.onPavedRoad ? 0.26 : 0.12;
      this.vehiclePos.y =
        baseGroundY + roadLift + Math.max(0, this.vortexAltitudeAboveGround);

      this.truckGroup.position.copy(this.vehiclePos);
      this.truckGroup.rotation.order = 'YXZ';
      this.truckGroup.rotation.set(
        this.airborneTumblePitch,
        this.vehicleYaw,
        this.airborneTumbleRoll
      );
    } else if (this.cameraView === 'first-person') {
      // ======================================================================
      // PHASE B0: ON-FOOT STORM OBSERVER WALKING (First-Person Mode)
      // ======================================================================
      const walkSpeed = 0.32;
      const viewYaw = this.vehicleYaw + this.lookYawOffset;
      const walkFwdX = -Math.sin(viewYaw);
      const walkFwdZ = -Math.cos(viewYaw);
      const walkRightX = Math.cos(viewYaw);
      const walkRightZ = -Math.sin(viewYaw);

      this.vehiclePos.x = THREE.MathUtils.clamp(
        this.vehiclePos.x +
          (walkFwdX * this.throttleInput - walkRightX * this.steerInput) *
            walkSpeed *
            dt,
        -49,
        49
      );
      this.vehiclePos.z = THREE.MathUtils.clamp(
        this.vehiclePos.z +
          (walkFwdZ * this.throttleInput - walkRightZ * this.steerInput) *
            walkSpeed *
            dt,
        -49,
        49
      );
      this.vehiclePos.y = sampleHeight(this.vehiclePos.x, this.vehiclePos.z);
    } else {
      // ======================================================================
      // PHASE B: CALIBRATED LIFE-SIZE HIGHWAY DRIVING & SUSPENSION PHYSICS
      // ======================================================================
      const maxSpeed = roadQuery.onPavedRoad
        ? MAX_ROAD_SPEED_UNITS
        : MAX_OFFROAD_SPEED_UNITS;
      const rollingResist = roadQuery.onPavedRoad
        ? ROLLING_RESIST_ROAD
        : ROLLING_RESIST_DIRT;

      const prevVel = this.forwardVel;

      let netForce = 0;
      if (this.throttleInput > 0.05) {
        if (this.forwardVel < -0.04) {
          netForce = this.throttleInput * BRAKE_FORCE;
        } else {
          const speedRatio = Math.min(1, Math.abs(this.forwardVel) / maxSpeed);
          const torqueCurve = 1.15 - speedRatio * 0.55;
          netForce = this.throttleInput * ENGINE_FORCE * torqueCurve;
        }
      } else if (this.throttleInput < -0.05) {
        if (this.forwardVel > 0.04) {
          netForce = this.throttleInput * BRAKE_FORCE;
        } else {
          netForce = this.throttleInput * REVERSE_FORCE;
        }
      }

      const aeroDrag =
        -AERO_DRAG_COEFF * this.forwardVel * Math.abs(this.forwardVel);
      const rollDrag =
        Math.abs(this.forwardVel) > 0.015
          ? -Math.sign(this.forwardVel) * rollingResist
          : 0;

      this.forwardVel += (netForce + aeroDrag + rollDrag) * dt;
      if (
        Math.abs(this.throttleInput) <= 0.05 &&
        Math.abs(this.forwardVel) < 0.025
      ) {
        this.forwardVel = 0;
      }

      this.forwardVel = THREE.MathUtils.clamp(
        this.forwardVel,
        -maxSpeed * 0.48,
        maxSpeed
      );

      const rawAccel = (this.forwardVel - prevVel) / Math.max(0.008, dt);
      this.longitudinalAccel = THREE.MathUtils.lerp(
        this.longitudinalAccel,
        rawAccel,
        Math.min(1, dt * 10)
      );

      // Realistic Highway Turning Radius
      let yawRate = 0;
      if (Math.abs(this.forwardVel) > 0.015) {
        const speedSign = Math.sign(this.forwardVel);
        const turnAuthority =
          Math.min(1, Math.abs(this.forwardVel) / 0.22) *
          (1 - Math.min(0.38, Math.abs(this.forwardVel) / (maxSpeed * 1.4)));
        yawRate = this.steerAngle * 1.35 * speedSign * turnAuthority;
        this.vehicleYaw += yawRate * dt;
      }

      const lateralGrip = roadQuery.onPavedRoad ? 10.0 : 4.5;
      const centrifugalSlip = -yawRate * this.forwardVel * 0.14;
      const distMilesPre =
        this.vehiclePos.distanceTo(tornadoPos) / 11.0;
      const rfdCrosswind =
        efScale >= 2 && distMilesPre < 1.15
          ? (1 - distMilesPre / 1.15) *
            (efScale / 5) *
            0.14 *
            Math.sin(elapsed * 2.7 + this.vehiclePos.x * 0.2)
          : 0;
      this.lateralVel = THREE.MathUtils.lerp(
        this.lateralVel,
        centrifugalSlip + rfdCrosswind,
        Math.min(1, dt * lateralGrip)
      );

      const fwdX = -Math.sin(this.vehicleYaw);
      const fwdZ = -Math.cos(this.vehicleYaw);
      const rightX = Math.cos(this.vehicleYaw);
      const rightZ = -Math.sin(this.vehicleYaw);

      this.vehiclePos.x = THREE.MathUtils.clamp(
        this.vehiclePos.x +
          (fwdX * this.forwardVel + rightX * this.lateralVel) * dt,
        -49,
        49
      );
      this.vehiclePos.z = THREE.MathUtils.clamp(
        this.vehiclePos.z +
          (fwdZ * this.forwardVel + rightZ * this.lateralVel) * dt,
        -49,
        49
      );

      // Outer Tornado Inflow Wind Pull (< 0.45 miles)
      let windRollTorque = 0;
      if (inDangerZone && efScale >= 1) {
        const pullIntensity =
          (0.45 - distanceToTornadoMiles) * (0.45 + efScale * 0.16);
        const toStormX = (tornadoPos.x - this.vehiclePos.x) / (distWorld || 1);
        const toStormZ = (tornadoPos.z - this.vehiclePos.z) / (distWorld || 1);
        this.vehiclePos.x += toStormX * pullIntensity * dt;
        this.vehiclePos.z += toStormZ * pullIntensity * dt;
        windRollTorque = Math.sin(elapsed * 18) * 0.09 * pullIntensity;
      }

      // Spring-Damper Suspension Squat, Braking Dive & Cornering Roll
      const targetSuspPitch = THREE.MathUtils.clamp(
        this.longitudinalAccel * 0.055,
        -0.1,
        0.08
      );
      const targetSuspRoll =
        THREE.MathUtils.clamp(
          -this.steerAngle * (this.forwardVel / MAX_ROAD_SPEED_UNITS) * 0.12,
          -0.13,
          0.13
        ) + windRollTorque;

      this.suspPitch = THREE.MathUtils.lerp(
        this.suspPitch,
        targetSuspPitch,
        Math.min(1, dt * 9)
      );
      this.suspRoll = THREE.MathUtils.lerp(
        this.suspRoll,
        targetSuspRoll,
        Math.min(1, dt * 9)
      );

      if (!roadQuery.onPavedRoad && Math.abs(this.forwardVel) > 0.06) {
        this.suspBounceVel +=
          Math.sin(elapsed * 22) * Math.abs(this.forwardVel) * 0.15 * dt;
      }
      const springK = 70.0;
      const damperC = 12.0;
      const springForce =
        -springK * this.suspBounceY - damperC * this.suspBounceVel;
      this.suspBounceVel += springForce * dt;
      this.suspBounceY += this.suspBounceVel * dt;

      const newGroundY = sampleHeight(this.vehiclePos.x, this.vehiclePos.z);
      const roadLift = roadQuery.onPavedRoad ? 0.26 : 0.12;
      this.vehiclePos.y = newGroundY + roadLift + this.suspBounceY;

      const frontGroundY = sampleHeight(
        this.vehiclePos.x + fwdX * 0.25,
        this.vehiclePos.z + fwdZ * 0.25
      );
      const terrainPitch = Math.atan2(frontGroundY - newGroundY, 0.25) * 0.55;

      this.truckGroup.position.copy(this.vehiclePos);
      this.truckGroup.rotation.order = 'YXZ';
      this.truckGroup.rotation.set(
        terrainPitch + this.suspPitch,
        this.vehicleYaw,
        this.suspRoll
      );

      // Wheel spin rate matched to life-size tire radius (0.43 * 0.085 = 0.0365 world units)
      this.wheelSpinAngle -= (this.forwardVel / 0.0365) * dt;
    }

    this.wheelNodes.forEach((w, idx) => {
      const isFront = idx < 2;
      w.rotation.order = 'YXZ';
      w.rotation.set(
        this.wheelSpinAngle,
        isFront ? this.steerAngle * 0.46 : 0,
        0
      );
    });

    this.truckGroup.visible = this.active && this.cameraView !== 'first-person';
    // Alternate amber/blue roof strobe lightbar
    const strobePhase = Math.floor(elapsed * 6) % 2 === 0;
    this.lightbarAmberMat.color.set(strobePhase ? '#fbbf24' : '#451a03');
    this.lightbarBlueMat.color.set(strobePhase ? '#082f49' : '#38bdf8');
    if (this.dashCabRoot && this.exteriorTruckRoot) {
      const isDash = this.cameraView === 'dash';
      this.dashCabRoot.visible = isDash;
      this.exteriorTruckRoot.visible = !isDash;
    }

    const targetCam = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    this.computeCameraPose(tornadoPos, sampleHeight, targetCam, targetLook);

    if (this.cameraView === 'dash' || this.cameraView === 'first-person') {
      this.smoothCamPos.copy(targetCam);
      this.smoothLookTarget.copy(targetLook);
    } else {
      const camLerp = Math.min(1, dt * 12);
      this.smoothCamPos.lerp(targetCam, camLerp);
      this.smoothLookTarget.lerp(targetLook, camLerp);
    }

    // Proximity camera tremor when driving inside the 0.45-mile danger zone (First-Person stays rock-steady)
    if (
      this.cameraView !== 'first-person' &&
      inDangerZone &&
      efScale >= 2 &&
      !this.isAirborneInVortex
    ) {
      const tremor = (0.45 - distanceToTornadoMiles) * efScale * 0.0045;
      this.smoothCamPos.x += (Math.random() - 0.5) * tremor;
      this.smoothCamPos.y += (Math.random() - 0.5) * tremor;
    }

    camera.position.copy(this.smoothCamPos);
    controlsTarget.copy(this.smoothLookTarget);
    camera.lookAt(this.smoothLookTarget);

    if (this.cameraView === 'dash' && this.isAirborneInVortex) {
      const truckUp = new THREE.Vector3(0, 1, 0).applyQuaternion(
        this.truckGroup.quaternion
      );
      camera.up.lerp(truckUp, Math.min(1, dt * 12));
    } else {
      camera.up.set(0, 1, 0);
    }

    // CRITICAL FOR LIFE-SIZE DASH VIEW:
    // Because TRUCK_SCALE = 0.085, the steering wheel is ~0.048 world units from the driver's eye.
    // Setting camera.near = 0.012 ensures the 3D steering wheel, dashboard gauges, and radar laptop
    // never get clipped by the near plane!
    const fpFov =
      this.firstPersonZoom === 6 ? 14 : this.firstPersonZoom === 3 ? 28 : 74;
    const desiredFov =
      this.cameraView === 'dash'
        ? 70
        : this.cameraView === 'first-person'
        ? fpFov
        : 55;
    const desiredNear = 0.012;
    if (
      Math.abs(camera.fov - desiredFov) > 0.5 ||
      Math.abs(camera.near - desiredNear) > 0.002
    ) {
      camera.fov = desiredFov;
      camera.near = desiredNear;
      camera.updateProjectionMatrix();
    }

    // Convert calibrated world velocity (max 1.05 units/sec) to 0-85 MPH speedometer readout
    const speedMph = this.isAirborneInVortex
      ? Math.round(65 + efScale * 25 + Math.sin(elapsed * 4) * 6)
      : Math.round((Math.abs(this.forwardVel) / MAX_ROAD_SPEED_UNITS) * 85);

    let gearLabel = '1';
    let engineRpm = 850;
    if (this.isAirborneInVortex) {
      gearLabel = 'AIR';
      engineRpm = 5800;
    } else if (this.forwardVel < -0.02) {
      gearLabel = 'R';
      engineRpm = Math.min(4800, Math.round(1000 + speedMph * 95));
    } else if (speedMph === 0 && Math.abs(this.throttleInput) < 0.05) {
      gearLabel = 'N';
      engineRpm = 800;
    } else {
      const gearThresholds = [0, 16, 34, 52, 70, 95];
      let g = 1;
      for (let i = 1; i < gearThresholds.length; i++) {
        if (speedMph >= gearThresholds[i - 1]) g = i;
      }
      gearLabel = String(g);
      const gearMin = gearThresholds[g - 1] ?? 0;
      const gearSpan = Math.max(12, (gearThresholds[g] ?? 95) - gearMin);
      const gearFrac = (speedMph - gearMin) / gearSpan;
      engineRpm = Math.round(
        THREE.MathUtils.clamp(
          1500 + gearFrac * 4200 + Math.abs(this.throttleInput) * 400,
          850,
          6400
        )
      );
    }

    const rawHeadingDeg =
      ((Math.round((-this.vehicleYaw * 180) / Math.PI) % 360) + 360) % 360;
    const fwdX = -Math.sin(this.vehicleYaw);
    const fwdZ = -Math.cos(this.vehicleYaw);
    const toTorX = tornadoPos.x - this.vehiclePos.x;
    const toTorZ = tornadoPos.z - this.vehiclePos.z;
    const dotFwd = toTorX * fwdX + toTorZ * fwdZ;
    const dotRight = toTorX * -fwdZ + toTorZ * fwdX;
    const bearingToTornadoDeg = Math.round(
      (Math.atan2(dotRight, dotFwd) * 180) / Math.PI
    );
    const altitudeFeetAGL = Math.max(
      0,
      Math.round(this.vortexAltitudeAboveGround * 420)
    );

    return {
      active: true,
      cameraView: this.cameraView,
      roadName: this.isAirborneInVortex
        ? '🌪️ AIRBORNE INSIDE TORNADO VORTEX!'
        : roadQuery.roadName,
      roadIndex: 0,
      onRoad: !this.isAirborneInVortex && roadQuery.onPavedRoad,
      headingDeg: rawHeadingDeg,
      vehicleSpeedMph: speedMph,
      engineRpm,
      gearLabel,
      distanceToTornadoMiles,
      inDangerZone,
      isAirborneInVortex: this.isAirborneInVortex,
      altitudeFeetAGL,
      gyroEnabled: this.gyroEnabled,
      bearingToTornadoDeg,
    };
  }

  public getVehiclePosition(): THREE.Vector3 {
    return this.vehiclePos.clone();
  }
}
