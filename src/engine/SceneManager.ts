/**
 * @fileoverview Facade & Orchestrator for the 3D Tornado Alley Sandbox simulation engine.
 *
 * Real-World Data Integration:
 * 1. **Real OpenStreetMap / Esri Satellite Basemap Tiles (`MapTileService`)**
 * 2. **Real USGS/SRTM Digital Elevation Model Heightmaps (`ElevationTileService`)**
 * 3. **Real OpenStreetMap Highways, Buildings, Water Towers, Barns & Forests (`OverpassMapService`)**
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HISTORICAL_TORNADOES } from '../data/historicalTornadoes';
import { ElevationTileService } from '../services/ElevationTileService';
import { GeoProjection } from '../services/GeoProjection';
import { MapTileService } from '../services/MapTileService';
import { NoaaRadarService } from '../services/NoaaRadarService';
import { OverpassMapService } from '../services/OverpassMapService';
import type {
  ChaserCameraView,
  ChaserPhotoEntry,
  DamageSurveyReport,
  GraphicsQuality,
  HistoricalTornado,
  LiveTelemetry,
  RealElevationGrid,
  RegionalMapContext,
  TerrainSettings,
  WeatherOverlayMode,
  WeatherSettings,
} from '../types/sandbox';
import { ConeLifespanSystem } from './ConeLifespanSystem';
import { LightningBoltSystem } from './LightningBoltSystem';
import { MapLabelSystem } from './MapLabelSystem';
import { PropPhysicsSystem } from './PropPhysicsSystem';
import { RoadNetworkSystem } from './RoadNetworkSystem';
import { StormChaserSystem } from './StormChaserSystem';
import { StormSkySystem } from './StormSkySystem';
import { VortexSystem } from './VortexSystem';
import { WeatherOverlaySystem } from './WeatherOverlaySystem';
import { WeatherProbeSystem } from './WeatherProbeSystem';

export type XrMode = 'none' | 'tabletop' | 'life-size';

export interface XrStatus {
  supported: boolean;
  activeMode: XrMode;
  isPlaced: boolean;
  tableScale?: number;
  error?: string;
}

interface NativeArCoreFrame {
  tracking: boolean;
  hasPlane: boolean;
  anchorPlaced: boolean;
  viewMatrix: number[];
  projMatrix: number[];
  reticleMatrix: number[];
  anchorMatrix: number[];
}

interface NativeArCorePlugin {
  isSupported?: () => Promise<{ supported: boolean }>;
  startSession?: (opts: {
    mode: 'tabletop' | 'life-size';
  }) => Promise<{ started: boolean }>;
  placeAnchor?: () => Promise<{ placed: boolean }>;
  clearAnchor?: () => Promise<void>;
  stopSession?: () => Promise<void>;
}

function getNativeArCorePlugin(): NativeArCorePlugin | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    Capacitor?: {
      Plugins?: { ArCore?: NativeArCorePlugin };
    };
  };
  return win.Capacitor?.Plugins?.ArCore ?? null;
}

const TERRAIN_SEGMENTS = 96;
const XR_TABLETOP_SCALE = 0.0075; // 110 world units -> ~0.825m tabletop diorama
const XR_LIFE_SIZE_SCALE = 12.0; // 1 world unit -> 12m (life-size truck/houses/tornado)

export class SceneManager {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private worldRoot: THREE.Group;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;

  // Terrain, Real DEM & Map Draping
  private terrainMesh!: THREE.Mesh;
  private terrainMat!: THREE.MeshStandardMaterial;
  private terrainGeo!: THREE.PlaneGeometry;
  private terrainBaseColors!: Float32Array;
  private terrainScarStrength!: Float32Array;
  private pathLine!: THREE.Line;
  private mapTileService = new MapTileService();
  private elevationService = new ElevationTileService();
  private overpassService = new OverpassMapService();
  private noaaRadarService = new NoaaRadarService();
  private regionalContext!: RegionalMapContext;
  private activeDemGrid: RealElevationGrid | null = null;
  private activeRadarUtc = '';
  private hasRealNexradLoaded = false;
  private isDisposed = false;

  // Delegated SOLID Subsystems
  private roadSystem!: RoadNetworkSystem;
  private labelSystem!: MapLabelSystem;
  private coneLifespanSystem!: ConeLifespanSystem;
  private chaserSystem!: StormChaserSystem;
  private skySystem!: StormSkySystem;
  private lightningBoltSystem!: LightningBoltSystem;
  private vortexSystem!: VortexSystem;
  private propSystem!: PropPhysicsSystem;
  private overlaySystem!: WeatherOverlaySystem;
  private probeSystem!: WeatherProbeSystem;

  // Lighting
  private ambientLight!: THREE.AmbientLight;
  private dirLight!: THREE.DirectionalLight;
  private lightningLight!: THREE.PointLight;
  private powerFlashLight!: THREE.PointLight;
  private powerFlashSphere!: THREE.Mesh;

  // Simulation State
  private tornadoPos = new THREE.Vector3(0, 0, 0);
  private tornadoHeading = 0;
  private targetPos: THREE.Vector3 | null = null;
  private activeTornado: HistoricalTornado = HISTORICAL_TORNADOES[0];
  private replayProgress = 0;
  private isPlaying = false;
  private sandboxMode = false;

  private weather: WeatherSettings;
  private terrain: TerrainSettings;

  // Pointer & Raycasting
  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private isDraggingStorm = false;
  private isLookingChaser = false;
  private lastLookX = 0;
  private lastLookY = 0;
  private placeDownX = 0;
  private placeDownY = 0;
  private placingFirstPersonCallback: ((x: number, z: number) => void) | null = null;
  private keysPressed = new Set<string>();

  private clock = new THREE.Clock();
  private animFrameId = 0;
  private telemetryTimer = 0;
  private onProgressCallback?: (progress: number) => void;
  private onTelemetryCallback?: (telemetry: LiveTelemetry) => void;
  private onAudioEventCallback?: (
    event: 'thunder' | 'power-flash' | 'probe-intercept' | 'track-complete'
  ) => void;
  private onSurveySelectCallback?: (report: DamageSurveyReport) => void;

  public setOnSurveySelect(cb: (report: DamageSurveyReport) => void) {
    this.onSurveySelectCallback = cb;
  }

  constructor(
    container: HTMLElement,
    initialWeather: WeatherSettings,
    initialTerrain: TerrainSettings,
    onProgress?: (progress: number) => void,
    onTelemetry?: (telemetry: LiveTelemetry) => void,
    onAudioEvent?: (
      event: 'thunder' | 'power-flash' | 'probe-intercept' | 'track-complete'
    ) => void
  ) {
    this.container = container;
    this.weather = { ...initialWeather };
    this.terrain = { ...initialTerrain };
    this.onProgressCallback = onProgress;
    this.onTelemetryCallback = onTelemetry;
    this.onAudioEventCallback = onAudioEvent;

    this.regionalContext = this.overpassService.buildCuratedRegionalContext(
      this.activeTornado
    );

    // Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#0f172a');
    this.scene.fog = new THREE.FogExp2('#0f172a', 0.0072);
    this.worldRoot = new THREE.Group();
    this.scene.add(this.worldRoot);

    // Camera
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.5, 420);
    this.camera.position.set(0, 36, 56);

    // Renderer (alpha: true enables transparent AR camera passthrough in WebXR)
    container.innerHTML = '';
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.setGraphicsQuality(this.terrain.graphicsQuality ?? 'high');
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost,
      false
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored,
      false
    );
    container.appendChild(this.renderer.domElement);

    // Touch-friendly OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.46;
    this.controls.minDistance = 14;
    this.controls.maxDistance = 120;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };

    this.setupLights();
    this.setupTerrain();
    this.setupPathLine();

    // Initialize Subsystems (all world subsystems attach to worldRoot; skySystem stays at scene root)
    const worldScene = this.worldRoot as unknown as THREE.Scene;
    this.roadSystem = new RoadNetworkSystem(worldScene);
    this.labelSystem = new MapLabelSystem(worldScene);
    this.coneLifespanSystem = new ConeLifespanSystem(worldScene);
    this.chaserSystem = new StormChaserSystem(worldScene);
    this.skySystem = new StormSkySystem(this.scene);
    this.lightningBoltSystem = new LightningBoltSystem(worldScene);
    this.vortexSystem = new VortexSystem(worldScene);
    this.propSystem = new PropPhysicsSystem(worldScene);
    this.overlaySystem = new WeatherOverlaySystem(worldScene);
    this.probeSystem = new WeatherProbeSystem(worldScene);
    this.setupXrReticle();

    this.bindEvents();
    this.applyTerrainSettings(this.terrain);
    this.applyWeatherSettings(this.weather);
    this.animate();
  }

  private setupLights() {
    this.ambientLight = new THREE.AmbientLight('#94a3b8', 1.3);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight('#f8fafc', 1.8);
    this.dirLight.position.set(35, 58, 28);
    this.worldRoot.add(this.dirLight);

    this.lightningLight = new THREE.PointLight('#bae6fd', 0, 160);
    this.lightningLight.position.set(0, 34, 0);
    this.worldRoot.add(this.lightningLight);

    // Blue-green electrical transformer arc flash when structures are lifted
    this.powerFlashLight = new THREE.PointLight('#22d3ee', 0, 56);
    this.worldRoot.add(this.powerFlashLight);

    const flashGeo = new THREE.SphereGeometry(1.4, 10, 8);
    const flashMat = new THREE.MeshBasicMaterial({
      color: '#5eead4',
      transparent: true,
      opacity: 0.9,
    });
    this.powerFlashSphere = new THREE.Mesh(flashGeo, flashMat);
    this.powerFlashSphere.visible = false;
    this.worldRoot.add(this.powerFlashSphere);
  }

  /**
   * Samples the 3D terrain height at `(x, z)`.
   * When real USGS/SRTM DEM elevation data (`this.activeDemGrid`) is loaded and `useRealElevation`
   * is enabled, returns real-world terrain topography scaled by the relief multiplier!
   */
  private sampleHeight = (x: number, z: number): number => {
    const { biome, relief, useRealElevation } = this.terrain;
    const amp = relief * 9.5;
    if (amp < 0.05) return 0;

    if (useRealElevation && this.activeDemGrid) {
      const sample = ElevationTileService.sampleGrid(this.activeDemGrid, x, z);
      return sample.normalizedHeight * amp;
    }

    const n1 = Math.sin(x * 0.08) * Math.cos(z * 0.08);
    const n2 = Math.sin(x * 0.19 + z * 0.14) * 0.4;

    if (biome === 'valley') {
      const channel = Math.min(1, Math.abs(x + Math.sin(z * 0.06) * 10) / 18);
      return (channel * 1.4 + n2 * 0.3) * amp;
    }
    if (biome === 'town') {
      return (n1 * 0.3 + n2 * 0.12) * amp;
    }
    return (n1 + n2) * amp;
  };

  /**
   * Samples the real-world elevation in feet above sea level at `(x, z)`.
   */
  private sampleElevationFeet(x: number, z: number): number {
    if (this.activeDemGrid) {
      const sample = ElevationTileService.sampleGrid(this.activeDemGrid, x, z);
      return Math.round(sample.elevationMeters * 3.28084);
    }
    // Fallback regional base elevation in feet (Great Plains ~1150 ft)
    return Math.round(1150 + this.sampleHeight(x, z) * 45);
  }

  private setupTerrain() {
    this.terrainGeo = new THREE.PlaneGeometry(
      110,
      110,
      TERRAIN_SEGMENTS,
      TERRAIN_SEGMENTS
    );
    this.terrainGeo.rotateX(-Math.PI / 2);

    const vCount = this.terrainGeo.attributes.position.count;
    this.terrainBaseColors = new Float32Array(vCount * 3);
    this.terrainScarStrength = new Float32Array(vCount);

    this.terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.86,
      metalness: 0.05,
      flatShading: true,
    });

    this.terrainMesh = new THREE.Mesh(this.terrainGeo, this.terrainMat);
    this.worldRoot.add(this.terrainMesh);
  }

  private setupPathLine() {
    const geo = new THREE.BufferGeometry();
    const mat = new THREE.LineBasicMaterial({ color: '#38bdf8', linewidth: 3 });
    this.pathLine = new THREE.Line(geo, mat);
    this.worldRoot.add(this.pathLine);
  }

  private async updateRealMapTiles() {
    const style = this.terrain.mapStyle;
    if (style === 'biome-procedural') {
      this.terrainMat.map = null;
      this.terrainMat.needsUpdate = true;
      this.refreshTerrainColors();
      return;
    }

    const texture = await this.mapTileService.loadTerrainMapTexture(
      this.activeTornado.centerGeo,
      this.activeTornado.mapZoom,
      style
    );
    if (this.isDisposed) return;
    if (texture && this.terrain.mapStyle === style) {
      this.terrainMat.map = texture;
      this.terrainMat.needsUpdate = true;
      this.refreshTerrainColors();
    }
  }

  /**
   * Fetches real USGS/SRTM Terrarium DEM elevation tiles and real OpenStreetMap Overpass
   * highways, buildings, water towers, barns, and woodlands for the active tornado.
   */
  private async updateRegionalRealWorldData(tornado: HistoricalTornado) {
    // 1. Immediate synchronous layout from curated historical GIS context
    this.regionalContext =
      this.overpassService.buildCuratedRegionalContext(tornado);
    this.rebuildGeometryForCurrentElevation();

    // 2. Parallel async fetch: Real DEM Elevation Grid + Real OSM Overpass Buildings & Roads
    const [demGrid, liveContext] = await Promise.all([
      this.elevationService.loadRealElevationGrid(
        tornado.centerGeo,
        tornado.mapZoom,
        TERRAIN_SEGMENTS + 1
      ),
      this.overpassService.fetchLiveOsmContext(tornado),
    ]);

    if (this.isDisposed || this.activeTornado.id !== tornado.id) return;

    let needsRebuild = false;
    if (demGrid) {
      this.activeDemGrid = demGrid;
      needsRebuild = true;
    }
    if (liveContext.source === 'osm-overpass') {
      this.regionalContext = liveContext;
      needsRebuild = true;
    }

    if (needsRebuild) {
      this.rebuildGeometryForCurrentElevation();
    }
  }

  private rebuildGeometryForCurrentElevation() {
    const posAttr = this.terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      posAttr.setY(i, this.sampleHeight(x, z));
    }
    posAttr.needsUpdate = true;
    this.terrainGeo.computeVertexNormals();

    const pts = this.activeTornado.path.map(
      (p) => new THREE.Vector3(p.x, this.sampleHeight(p.x, p.z) + 0.45, p.z)
    );
    this.pathLine.geometry.setFromPoints(pts);

    this.roadSystem.buildRoadMeshes(
      this.regionalContext.roads,
      this.sampleHeight
    );
    this.roadSystem.setVisible(this.terrain.show3DRoads);

    this.labelSystem.buildLabels(
      this.activeTornado,
      this.regionalContext.roads,
      this.sampleHeight
    );
    this.labelSystem.setVisible(
      this.terrain.show3DRoads && !this.chaserSystem.isActive()
    );

    this.coneLifespanSystem.buildLifespanEnvelope(
      this.activeTornado,
      this.sampleHeight
    );
    this.coneLifespanSystem.setVisible(this.terrain.showConeLifespanSwath);

    this.overlaySystem.conformNexradMeshToTerrain(this.sampleHeight);

    this.resetProps();
  }

  /**
   * Synchronizes the historical NOAA NEXRAD radar overlay texture whenever the storm or
   * timeline UTC radar scan timestamp advances.
   */
  private async syncHistoricalNexradFrame(
    tornado: HistoricalTornado,
    utcTimestamp: string
  ) {
    if (this.activeRadarUtc === utcTimestamp) return;
    this.activeRadarUtc = utcTimestamp;

    const { texture, isLiveNoaa } =
      await this.noaaRadarService.loadHistoricalNexradTexture(
        tornado,
        utcTimestamp
      );
    if (
      this.isDisposed ||
      this.activeTornado.id !== tornado.id ||
      this.activeRadarUtc !== utcTimestamp
    ) {
      return;
    }
    this.hasRealNexradLoaded = isLiveNoaa;
    this.overlaySystem.setNoaaNexradTexture(texture);
  }

  public setWeatherOverlay(mode: WeatherOverlayMode) {
    this.overlaySystem.setMode(mode);
    this.refreshTerrainColors();
    if (mode === 'noaa-nexrad') {
      const targetUtc = NoaaRadarService.getActiveUtcTimestamp(
        this.activeTornado,
        this.replayProgress
      );
      this.activeRadarUtc = '';
      void this.syncHistoricalNexradFrame(this.activeTornado, targetUtc);
    }
  }

  public resetProps() {
    if (this.terrainScarStrength) {
      this.terrainScarStrength.fill(0);
      this.refreshTerrainColors();
    }
    this.propSystem.resetProps(
      this.terrain.biome,
      this.sampleHeight,
      this.roadSystem,
      this.regionalContext
    );
  }

  public loadHistoricalTornado(tornado: HistoricalTornado) {
    this.activeTornado = tornado;
    this.activeDemGrid = null;
    this.activeRadarUtc = '';
    this.hasRealNexradLoaded = false;
    this.sandboxMode = false;
    this.replayProgress = 0;
    this.isPlaying = true;
    this.pathLine.visible = true;
    this.probeSystem.clearProbe();

    void this.updateRealMapTiles();
    void this.updateRegionalRealWorldData(tornado);
    const initialUtc = NoaaRadarService.getActiveUtcTimestamp(tornado, 0);
    void this.syncHistoricalNexradFrame(tornado, initialUtc);
  }

  public enableSandboxMode() {
    this.sandboxMode = true;
    this.pathLine.visible = false;
  }

  public setReplayProgress(val: number) {
    this.replayProgress = THREE.MathUtils.clamp(val, 0, 1);
    this.sandboxMode = false;
    this.pathLine.visible = true;
  }

  public setPlaying(playing: boolean) {
    this.isPlaying = playing;
  }

  /**
   * Toggles "Storm Chaser Mode" where the camera drops to street level on the 3D highways
   * behind a mobile Doppler radar truck so the user can drive and observe the tornado at actual scale.
   */
  public setStormChaserMode(enabled: boolean, view?: ChaserCameraView) {
    if (view) {
      this.chaserSystem.setCameraView(view);
    }
    this.chaserSystem.setActive(
      enabled,
      this.roadSystem,
      this.tornadoPos,
      this.sampleHeight
    );
    // Hide huge floating overhead map pins while driving at street level so the sky & horizon look realistic
    this.labelSystem.setVisible(this.terrain.show3DRoads && !enabled);

    if (!enabled) {
      this.camera.up.set(0, 1, 0);
      this.controls.enabled = true;
      this.camera.fov = 50;
      this.camera.near = 0.5;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(0, 36, 56);
      this.controls.target.set(0, 0, 0);
      this.controls.maxPolarAngle = Math.PI * 0.46;
      this.controls.minDistance = 14;
    } else {
      // Lock OrbitControls during Dash/Chase camera tracking so camera stays synced to the truck
      this.controls.enabled = false;
    }
  }

  public setChaserCameraView(view: ChaserCameraView) {
    this.chaserSystem.setCameraView(view);
  }

  public setChaserVehicle(vehicleId: string) {
    this.chaserSystem.setVehicle(vehicleId);
  }

  public setChaserThrottle(throttle: number) {
    this.chaserSystem.setThrottle(throttle);
  }

  public setChaserSteering(steer: number) {
    this.chaserSystem.setSteering(steer);
  }

  public setChaserAutoLook(enabled: boolean) {
    this.chaserSystem.setAutoLookAtTornado(enabled);
  }

  public getChaserAutoLook(): boolean {
    return this.chaserSystem.getAutoLookAtTornado();
  }

  public setChaserGyroEnabled(enabled: boolean) {
    this.chaserSystem.setGyroEnabled(enabled);
  }

  public setChaserGyroLook(yawRad: number, pitchRad: number) {
    this.chaserSystem.setGyroLook(yawRad, pitchRad);
  }

  public setFirstPersonZoom(zoom: 1 | 3 | 6) {
    this.chaserSystem.setFirstPersonZoom(zoom);
  }

  public setFirstPersonPlacementMode(
    onPick: ((x: number, z: number) => void) | null
  ) {
    this.placingFirstPersonCallback = onPick;
    this.renderer.domElement.style.cursor = onPick ? 'crosshair' : 'default';
  }

  public enterFirstPersonAt(x: number, z: number) {
    this.setFirstPersonPlacementMode(null);
    this.setStormChaserMode(true, 'first-person');
    this.chaserSystem.spawnAtPoint(x, z, this.tornadoPos, this.sampleHeight);
  }

  public snapChaserToRoad() {
    this.chaserSystem.snapToClosestRoad(
      this.roadSystem,
      this.tornadoPos,
      this.sampleHeight
    );
  }

  public deployWeatherProbe() {
    if (this.chaserSystem.isActive()) {
      const pos = this.chaserSystem.getVehiclePosition();
      this.probeSystem.deployProbe(pos.x, pos.z, this.sampleHeight);
    } else {
      // In overhead map mode, drop the probe ahead of the tornado along its current heading
      const aheadX = THREE.MathUtils.clamp(
        this.tornadoPos.x + Math.cos(this.tornadoHeading) * 7.5,
        -48,
        48
      );
      const aheadZ = THREE.MathUtils.clamp(
        this.tornadoPos.z + Math.sin(this.tornadoHeading) * 7.5,
        -48,
        48
      );
      this.probeSystem.deployProbe(aheadX, aheadZ, this.sampleHeight);
    }
  }

  public clearWeatherProbe() {
    this.probeSystem.clearProbe();
  }

  /**
   * Renders a fresh WebGL frame and composites a stamped Storm Chaser HUD photo card
   * without requiring `preserveDrawingBuffer: true` on the main WebGL context.
   */
  public captureWindshieldPhoto(telemetry: LiveTelemetry): ChaserPhotoEntry | null {
    this.renderer.render(this.scene, this.camera);
    const glCanvas = this.renderer.domElement;
    if (!glCanvas.width || !glCanvas.height) return null;

    const out = document.createElement('canvas');
    const targetW = Math.min(960, glCanvas.width);
    const targetH = Math.round((glCanvas.height / glCanvas.width) * targetW);
    out.width = targetW;
    out.height = targetH;

    const ctx = out.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(glCanvas, 0, 0, targetW, targetH);

    // Bottom HUD telemetry watermark strip
    const barH = Math.max(46, Math.round(targetH * 0.11));
    ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
    ctx.fillRect(0, targetH - barH, targetW, barH);

    ctx.fillStyle = '#38bdf8';
    ctx.font = `900 ${Math.max(13, Math.round(barH * 0.34))}px system-ui, sans-serif`;
    ctx.fillText(
      `🌪️ ${this.activeTornado.name.toUpperCase()} • EF${this.weather.efScale} • ${telemetry.currentWindMph} MPH`,
      16,
      targetH - barH + Math.round(barH * 0.44)
    );

    const gpsLabel = GeoProjection.formatGps(
      telemetry.currentLat,
      telemetry.currentLon
    );
    ctx.fillStyle = '#cbd5e1';
    ctx.font = `700 ${Math.max(11, Math.round(barH * 0.25))}px ui-monospace, monospace`;
    ctx.fillText(
      `GPS ${gpsLabel} • RANGE ${telemetry.chaser.active ? telemetry.chaser.distanceToTornadoMiles : 0} MI • CONE ${telemetry.funnelWidthYards} YDS`,
      16,
      targetH - barH + Math.round(barH * 0.78)
    );

    const dataUrl = out.toDataURL('image/jpeg', 0.84);
    return {
      id: `photo-${Date.now()}`,
      dataUrl,
      stormName: this.activeTornado.name,
      efRating: this.weather.efScale,
      windMph: telemetry.currentWindMph,
      distanceMiles: telemetry.chaser.active
        ? telemetry.chaser.distanceToTornadoMiles
        : 0,
      gpsLabel,
      timestamp: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
  }

  /**
   * Standard 3D/Mapping App Camera Recenter: returns camera smoothly to frame the active tornado.
   */
  public recenterCamera() {
    if (this.chaserSystem.isActive()) {
      this.chaserSystem.setAutoLookAtTornado(true);
      return;
    }
    this.camera.position.set(
      this.tornadoPos.x,
      this.tornadoPos.y + 34,
      this.tornadoPos.z + 48
    );
    this.controls.target.copy(this.tornadoPos);
    this.controls.update();
  }

  public applyWeatherSettings(settings: WeatherSettings) {
    this.weather = { ...settings };
    this.vortexSystem.setWindShear(settings.windShear);
    this.overlaySystem.setEfScale(settings.efScale);

    const dayFactor = settings.timeOfDay;
    const sky = new THREE.Color('#090d16').lerp(
      new THREE.Color('#334155'),
      dayFactor
    );
    this.scene.background = sky;
    if (this.scene.fog) this.scene.fog.color.copy(sky);
    this.ambientLight.intensity = 0.6 + dayFactor * 1.15;
    this.dirLight.intensity = 0.5 + dayFactor * 1.85;
  }

  public applyTerrainSettings(settings: TerrainSettings) {
    const styleChanged = this.terrain.mapStyle !== settings.mapStyle;
    const reliefChanged = this.terrain.relief !== settings.relief;
    const biomeChanged = this.terrain.biome !== settings.biome;
    const demToggled =
      this.terrain.useRealElevation !== settings.useRealElevation;

    this.terrain = { ...settings };
    this.setGraphicsQuality(settings.graphicsQuality ?? 'high');
    this.roadSystem.setVisible(settings.show3DRoads);
    this.labelSystem.setVisible(settings.show3DRoads);
    this.coneLifespanSystem.setVisible(settings.showConeLifespanSwath);

    const posAttr = this.terrainGeo.attributes.position;
    const c = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = this.sampleHeight(x, z);
      posAttr.setY(i, y);

      if (settings.mapStyle !== 'biome-procedural') {
        c.set('#ffffff');
      } else if (settings.biome === 'town') {
        c.set('#15803d').lerp(new THREE.Color('#166534'), Math.min(1, y / 6));
      } else if (settings.biome === 'valley') {
        c.set('#1d4ed8').lerp(new THREE.Color('#15803d'), Math.min(1, y / 3.5));
      } else {
        c.set('#14532d').lerp(
          new THREE.Color('#65a30d'),
          Math.min(1, (y + 4) / 10)
        );
      }

      this.terrainBaseColors[i * 3] = c.r;
      this.terrainBaseColors[i * 3 + 1] = c.g;
      this.terrainBaseColors[i * 3 + 2] = c.b;
    }

    if (
      reliefChanged ||
      biomeChanged ||
      demToggled ||
      this.roadSystem.getSegments().length === 0
    ) {
      this.rebuildGeometryForCurrentElevation();
    } else {
      this.refreshTerrainColors();
    }

    if (styleChanged || !this.terrainMat.map) {
      void this.updateRealMapTiles();
    }
  }

  private refreshTerrainColors() {
    const posAttr = this.terrainGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const mudColor = new THREE.Color('#78350f');
    const heatOuter = new THREE.Color('#facc15');
    const heatCore = new THREE.Color('#ef4444');
    const temp = new THREE.Color();
    const overlayMode = this.overlaySystem.getMode();

    for (let i = 0; i < posAttr.count; i++) {
      const s = this.terrainScarStrength[i];
      temp.setRGB(
        this.terrainBaseColors[i * 3],
        this.terrainBaseColors[i * 3 + 1],
        this.terrainBaseColors[i * 3 + 2]
      );

      if (s > 0.01) {
        if (overlayMode === 'swath') {
          temp.lerp(heatOuter, Math.min(1, s * 1.4));
          if (s > 0.45) {
            temp.lerp(heatCore, Math.min(1, (s - 0.45) * 1.8));
          }
        } else {
          temp.lerp(mudColor, Math.min(0.75, s * 0.8));
        }
      }

      colors[i * 3] = temp.r;
      colors[i * 3 + 1] = temp.g;
      colors[i * 3 + 2] = temp.b;
    }

    this.terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }

  private carveTerrainSwath(damageRadius: number) {
    const posAttr = this.terrainGeo.attributes.position;
    let changed = false;
    const tx = this.tornadoPos.x;
    const tz = this.tornadoPos.z;
    const maxR = damageRadius * 1.25;
    const efIntensity = 0.25 + (this.weather.efScale / 5) * 0.75;

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const dist = Math.hypot(vx - tx, vz - tz);
      if (dist < maxR) {
        const strength = (1 - dist / maxR) * efIntensity;
        if (strength > this.terrainScarStrength[i] + 0.02) {
          this.terrainScarStrength[i] = Math.min(1, strength);
          changed = true;
        }
      }
    }

    if (changed) {
      this.refreshTerrainColors();
    }
  }

  private bindEvents() {
    const dom = this.renderer.domElement;

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = dom.getBoundingClientRect();
      this.pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    // Touch gestures for scaling, rotating, and sliding placed AR Tabletop diorama
    let arTouchMode: 'none' | 'drag' | 'pinch' = 'none';
    let arLastX = 0;
    let arLastY = 0;
    let arLastPinchDist = 0;
    let arLastPinchAngle = 0;

    dom.addEventListener(
      'touchstart',
      (e) => {
        if (
          this.xrMode !== 'tabletop' ||
          !this.xrTablePlaced ||
          (!this.nativeArCoreActive && !this.xrSession)
        ) {
          arTouchMode = 'none';
          return;
        }
        if (e.touches.length === 1) {
          arTouchMode = 'drag';
          arLastX = e.touches[0].clientX;
          arLastY = e.touches[0].clientY;
        } else if (e.touches.length >= 2) {
          arTouchMode = 'pinch';
          const dx = e.touches[1].clientX - e.touches[0].clientX;
          const dy = e.touches[1].clientY - e.touches[0].clientY;
          arLastPinchDist = Math.hypot(dx, dy);
          arLastPinchAngle = Math.atan2(dy, dx);
        }
      },
      { passive: true }
    );

    dom.addEventListener(
      'touchmove',
      (e) => {
        if (arTouchMode === 'none' || this.xrMode !== 'tabletop' || !this.xrTablePlaced) {
          return;
        }
        if (e.touches.length === 1 && arTouchMode === 'drag') {
          const dx = e.touches[0].clientX - arLastX;
          const dy = e.touches[0].clientY - arLastY;
          arLastX = e.touches[0].clientX;
          arLastY = e.touches[0].clientY;

          const forward = new THREE.Vector3();
          this.camera.getWorldDirection(forward);
          forward.y = 0;
          if (forward.lengthSq() > 1e-5) forward.normalize();
          const right = new THREE.Vector3().crossVectors(
            forward,
            new THREE.Vector3(0, 1, 0)
          );
          const sensitivity = 0.0022;
          this.xrTableOffset.addScaledVector(right, dx * sensitivity);
          this.xrTableOffset.addScaledVector(forward, -dy * sensitivity);
        } else if (e.touches.length >= 2) {
          const dx = e.touches[1].clientX - e.touches[0].clientX;
          const dy = e.touches[1].clientY - e.touches[0].clientY;
          const dist = Math.hypot(dx, dy);
          const angle = Math.atan2(dy, dx);
          if (arLastPinchDist > 10 && dist > 10) {
            const ratio = dist / arLastPinchDist;
            this.xrTableScaleMultiplier = THREE.MathUtils.clamp(
              this.xrTableScaleMultiplier * ratio,
              0.35,
              3.0
            );
            let dAngle = angle - arLastPinchAngle;
            if (dAngle > Math.PI) dAngle -= Math.PI * 2;
            if (dAngle < -Math.PI) dAngle += Math.PI * 2;
            this.xrTableYawRad -= dAngle;
            this.emitXrStatus();
          }
          arLastPinchDist = dist;
          arLastPinchAngle = angle;
          arTouchMode = 'pinch';
        }
      },
      { passive: true }
    );

    dom.addEventListener('touchend', (e) => {
      if (e.touches.length === 0) {
        arTouchMode = 'none';
      } else if (e.touches.length === 1) {
        arTouchMode = 'drag';
        arLastX = e.touches[0].clientX;
        arLastY = e.touches[0].clientY;
      }
    });

    dom.addEventListener('pointerdown', (e) => {
      if (!e.isPrimary) return;

      if (this.placingFirstPersonCallback) {
        this.placeDownX = e.clientX;
        this.placeDownY = e.clientY;
        return;
      }

      // In Storm Chaser Mode, dragging on the 3D viewport pans the driver's head/camera look angle!
      if (this.chaserSystem.isActive()) {
        this.isLookingChaser = true;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
        return;
      }

      if (!this.placingFirstPersonCallback && !this.chaserSystem.isActive()) {
        this.placeDownX = e.clientX;
        this.placeDownY = e.clientY;
      }

      if (this.sandboxMode) {
        updatePointer(e.clientX, e.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObject(this.terrainMesh);
        if (hits.length > 0) {
          this.isDraggingStorm = true;
          this.controls.enabled = false;
          this.targetPos = hits[0].point.clone();
        }
      }
    });

    dom.addEventListener('pointermove', (e) => {
      if (!e.isPrimary) return;

      if (this.isLookingChaser && this.chaserSystem.isActive()) {
        const dx = e.clientX - this.lastLookX;
        const dy = e.clientY - this.lastLookY;
        this.lastLookX = e.clientX;
        this.lastLookY = e.clientY;
        this.chaserSystem.addLookOffset(-dx * 0.0055, -dy * 0.004);
        return;
      }

      if (!this.isDraggingStorm) return;
      updatePointer(e.clientX, e.clientY);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObject(this.terrainMesh);
      if (hits.length > 0) {
        this.targetPos = hits[0].point.clone();
      }
    });

    const endDrag = (e: PointerEvent) => {
      const wasCleanTap =
        e.isPrimary &&
        Math.hypot(e.clientX - this.placeDownX, e.clientY - this.placeDownY) < 10;

      if (this.placingFirstPersonCallback && wasCleanTap) {
        updatePointer(e.clientX, e.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObject(this.terrainMesh);
        if (hits.length > 0) {
          const cb = this.placingFirstPersonCallback;
          cb(hits[0].point.x, hits[0].point.z);
        }
      } else if (
        wasCleanTap &&
        !this.chaserSystem.isActive() &&
        !this.isDraggingStorm &&
        this.onSurveySelectCallback
      ) {
        updatePointer(e.clientX, e.clientY);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const hits = this.raycaster.intersectObject(this.terrainMesh);
        if (hits.length > 0) {
          const report = this.propSystem.inspectDamageAt(
            hits[0].point.x,
            hits[0].point.z,
            this.weather.efScale
          );
          if (report) {
            this.onSurveySelectCallback(report);
          }
        }
      }
      this.isLookingChaser = false;
      this.isDraggingStorm = false;
      if (!this.chaserSystem.isActive()) {
        this.controls.enabled = true;
      }
    };
    dom.addEventListener('pointerup', endDrag);
    dom.addEventListener('pointercancel', endDrag);

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);
  }

  private syncKeyboardDrivingInputs() {
    let throttle = 0;
    if (
      this.keysPressed.has('w') ||
      this.keysPressed.has('arrowup')
    ) {
      throttle += 1;
    }
    if (
      this.keysPressed.has('s') ||
      this.keysPressed.has('arrowdown')
    ) {
      throttle -= 1;
    }

    let steer = 0;
    if (
      this.keysPressed.has('a') ||
      this.keysPressed.has('arrowleft')
    ) {
      steer += 1;
    }
    if (
      this.keysPressed.has('d') ||
      this.keysPressed.has('arrowright')
    ) {
      steer -= 1;
    }

    this.chaserSystem.setThrottle(throttle);
    this.chaserSystem.setSteering(steer);
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.chaserSystem.isActive()) return;
    const k = e.key.toLowerCase();
    this.keysPressed.add(k);
    this.syncKeyboardDrivingInputs();

    if (k === 'v' || k === 'c') {
      const nextView =
        this.chaserSystem.getCameraView() === 'dash' ? 'chase' : 'dash';
      this.chaserSystem.setCameraView(nextView);
    } else if (k === 'r') {
      this.snapChaserToRoad();
    } else if (k === 'l') {
      this.chaserSystem.setAutoLookAtTornado(
        !this.chaserSystem.getAutoLookAtTornado()
      );
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (!this.chaserSystem.isActive()) return;
    const k = e.key.toLowerCase();
    this.keysPressed.delete(k);
    this.syncKeyboardDrivingInputs();
  };

  private handleResize = () => {
    if (!this.container) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private updateSimulation(dt: number, elapsed: number) {
    const prevX = this.tornadoPos.x;
    const prevZ = this.tornadoPos.z;

    let pathIntensity = 1.0;
    let currentConeWidthYards = this.activeTornado.widthYards;
    let currentLat = this.activeTornado.centerGeo.lat;
    let currentLon = this.activeTornado.centerGeo.lon;
    let nearestLandmark = this.activeTornado.region;

    if (!this.sandboxMode && this.activeTornado.path.length > 1) {
      if (this.isPlaying) {
        // Calibrated cinematic pacing (50% slower for relaxed storm study & driving):
        // - Overhead 3D Map Mode: ~142s per full track at 1.0x (0.007/sec)
        // - Ground Truck / 1st-Person Mode: ~8.7 min per full track at 1.0x (0.0019/sec)
        const replayRate = this.chaserSystem.isActive() ? 0.0019 : 0.007;
        this.replayProgress += dt * replayRate * this.weather.forwardSpeed;
        if (this.replayProgress >= 1) {
          this.replayProgress = 1;
          this.isPlaying = false;
          this.onProgressCallback?.(1);
          this.onAudioEventCallback?.('track-complete');
        } else {
          this.onProgressCallback?.(this.replayProgress);
        }
      }

      const pts = this.activeTornado.path;
      const scaled = this.replayProgress * (pts.length - 1);
      const idx = Math.min(Math.floor(scaled), pts.length - 2);
      const frac = scaled - idx;

      const p0 = pts[idx];
      const p1 = pts[idx + 1];
      const x = THREE.MathUtils.lerp(p0.x, p1.x, frac);
      const z = THREE.MathUtils.lerp(p0.z, p1.z, frac);
      currentLat = THREE.MathUtils.lerp(p0.lat, p1.lat, frac);
      currentLon = THREE.MathUtils.lerp(p0.lon, p1.lon, frac);
      nearestLandmark =
        (frac < 0.5 ? p0.landmark : p1.landmark) ?? this.activeTornado.region;

      pathIntensity = THREE.MathUtils.lerp(
        p0.intensityScale ?? 1,
        p1.intensityScale ?? 1,
        frac
      );

      const w0 =
        p0.widthYardsAtPoint ??
        this.activeTornado.widthYards * (p0.intensityScale ?? 0.8);
      const w1 =
        p1.widthYardsAtPoint ??
        this.activeTornado.widthYards * (p1.intensityScale ?? 0.8);
      currentConeWidthYards = Math.round(THREE.MathUtils.lerp(w0, w1, frac));

      this.tornadoPos.set(x, this.sampleHeight(x, z), z);
    } else {
      if (this.targetPos) {
        this.tornadoPos.lerp(this.targetPos, Math.min(1, dt * 8));
        this.tornadoPos.y = this.sampleHeight(
          this.tornadoPos.x,
          this.tornadoPos.z
        );
      }
      const geoInfo = GeoProjection.worldToGeo(
        this.tornadoPos.x,
        this.tornadoPos.z,
        this.activeTornado
      );
      currentLat = geoInfo.coord.lat;
      currentLon = geoInfo.coord.lon;
      nearestLandmark = geoInfo.nearestLandmark;
    }

    const dx = this.tornadoPos.x - prevX;
    const dz = this.tornadoPos.z - prevZ;
    if (Math.hypot(dx, dz) > 0.01) {
      this.tornadoHeading = Math.atan2(dz, dx);
    }

    const efFactor = 0.55 + this.weather.efScale * 0.28;
    const widthScale = efFactor * this.weather.funnelWidth * pathIntensity;
    const damageRadius = 3.4 * widthScale;

    if (this.weather.efScale >= 1) {
      this.carveTerrainSwath(damageRadius);
    }

    // Step historical NOAA NEXRAD UTC radar frame along the storm timeline
    const targetUtc = NoaaRadarService.getActiveUtcTimestamp(
      this.activeTornado,
      this.replayProgress
    );
    if (targetUtc !== this.activeRadarUtc) {
      void this.syncHistoricalNexradFrame(this.activeTornado, targetUtc);
    }

    const isChaserGroundScale = this.chaserSystem.isActive();
    const wedgeFactor = THREE.MathUtils.clamp(
      (currentConeWidthYards - 160) / 1850,
      0.05,
      1.0
    );
    const isMultiVortex = this.activeTornado.stormType
      .toLowerCase()
      .includes('multi-vortex');

    this.skySystem.update(
      elapsed,
      this.camera.position,
      this.weather.timeOfDay,
      this.weather.efScale,
      this.lightningLight.intensity
    );

    this.vortexSystem.update(
      elapsed,
      this.tornadoPos,
      widthScale,
      damageRadius,
      this.weather,
      isChaserGroundScale,
      wedgeFactor,
      isMultiVortex
    );

    this.overlaySystem.update(
      elapsed,
      this.tornadoPos,
      this.tornadoHeading,
      widthScale,
      damageRadius,
      this.weather.efScale,
      this.sampleHeight
    );

    const damageCounts = this.propSystem.update(
      dt,
      this.tornadoPos,
      damageRadius,
      this.weather.efScale,
      this.terrain,
      isChaserGroundScale
    );

    if (damageCounts.powerFlashPos) {
      this.powerFlashLight.intensity = 34;
      this.powerFlashLight.position.set(
        damageCounts.powerFlashPos.x,
        damageCounts.powerFlashPos.y + 3.0,
        damageCounts.powerFlashPos.z
      );
      this.powerFlashSphere.position.set(
        damageCounts.powerFlashPos.x,
        damageCounts.powerFlashPos.y + 1.2,
        damageCounts.powerFlashPos.z
      );
      this.powerFlashSphere.visible = true;
      this.powerFlashSphere.scale.setScalar(isChaserGroundScale ? 0.45 : 1.0);
      this.onAudioEventCallback?.('power-flash');
    } else {
      this.powerFlashLight.intensity *= 0.8;
      if (this.powerFlashLight.intensity < 1.5) {
        this.powerFlashSphere.visible = false;
      }
    }

    const activeCam =
      this.xrMode !== 'none' ? this.xrScratchCamera : this.camera;
    const chaserTelemetry = this.chaserSystem.update(
      dt,
      elapsed,
      activeCam,
      this.controls.target,
      this.roadSystem,
      this.tornadoPos,
      damageRadius,
      this.weather.efScale,
      this.sampleHeight
    );

    const simActive =
      this.isPlaying || this.sandboxMode || this.chaserSystem.isActive();

    if (
      simActive &&
      this.weather.lightningFreq > 0.05 &&
      Math.random() < this.weather.lightningFreq * dt * 2.6
    ) {
      const sx = this.tornadoPos.x + (Math.random() - 0.5) * 24;
      const sz = this.tornadoPos.z + (Math.random() - 0.5) * 24;
      this.lightningLight.intensity = 20 + Math.random() * 24;
      this.lightningLight.position.set(sx, 28, sz);
      this.lightningBoltSystem.triggerStrike(
        sx,
        sz,
        this.sampleHeight(sx, sz),
        26
      );
      this.onAudioEventCallback?.('thunder');
    } else {
      this.lightningLight.intensity *= 0.78;
    }
    this.lightningBoltSystem.update(dt);

    const baseMphByEf = [75, 100, 125, 155, 190, 265];
    const baseMph = !this.sandboxMode
      ? this.activeTornado.maxWindMph * (0.78 + 0.22 * pathIntensity)
      : baseMphByEf[this.weather.efScale] ?? 150;
    const jitter = Math.sin(elapsed * 7.3) * 4;
    const liveWindMph = Math.round(Math.max(55, baseMph + jitter));
    const livePressureMb = Math.round(
      1005 - this.weather.efScale * 18 * pathIntensity
    );

    const probeResult = this.probeSystem.update(
      elapsed,
      this.tornadoPos,
      damageRadius,
      liveWindMph,
      livePressureMb,
      isChaserGroundScale
    );
    if (probeResult.justIntercepted) {
      this.onAudioEventCallback?.('probe-intercept');
    }

    this.telemetryTimer += dt;
    if (this.telemetryTimer > 0.12 && this.onTelemetryCallback) {
      this.telemetryTimer = 0;
      const funnelWidthYards = !this.sandboxMode
        ? currentConeWidthYards
        : Math.round(widthScale * 1150);
      const elevationFeet = this.sampleElevationFeet(
        this.tornadoPos.x,
        this.tornadoPos.z
      );

      // Spatial stereo pan [-1 left .. +1 right] relative to camera's right vector
      const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(
        this.camera.quaternion
      );
      const toStorm = new THREE.Vector3()
        .subVectors(this.tornadoPos, this.camera.position)
        .setY(0)
        .normalize();
      const stormStereoPan = Number(
        THREE.MathUtils.clamp(camRight.dot(toStorm), -0.92, 0.92).toFixed(2)
      );

      this.onTelemetryCallback({
        currentWindMph: liveWindMph,
        funnelWidthYards,
        destroyedCount: damageCounts.destroyedCount,
        totalProps: damageCounts.totalProps,
        housesHit: damageCounts.housesHit,
        barnsHit: damageCounts.barnsHit,
        treesHit: damageCounts.treesHit,
        towersHit: damageCounts.towersHit,
        pressureMb: livePressureMb,
        currentLat,
        currentLon,
        nearestLandmark,
        roadSegmentCount: this.regionalContext.roads.length,
        osmFeatureCount: this.regionalContext.osmFeatureCount,
        elevationFeet: elevationFeet,
        hasRealDem: Boolean(this.activeDemGrid && this.terrain.useRealElevation),
        mapDataSource: this.regionalContext.source,
        activeRadarUtc:
          this.activeRadarUtc ||
          NoaaRadarService.getActiveUtcTimestamp(
            this.activeTornado,
            this.replayProgress
          ),
        radarStationId: this.activeTornado.nexrad.stationId,
        hasRealNexradLoaded: this.hasRealNexradLoaded,
        chaser: chaserTelemetry,
        probe: probeResult.telemetry,
        powerFlashActive: this.powerFlashLight.intensity > 3,
        stormStereoPan,
        lastDamagedCategory: damageCounts.newlyDamagedCategory,
      });
    }
  }

  private isPaused = false;

  // WebXR Tabletop (Horizontal Plane Hit-Test) & Life-Size First-Person AR
  // Includes Camera Passthrough fallback for Android WebView where WebXR is unavailable
  private xrMode: XrMode = 'none';
  private xrSession: XRSession | null = null;
  private xrHitTestSource: XRHitTestSource | null = null;
  private xrReticle!: THREE.Mesh;
  private xrTablePlaced = false;
  private xrTableScaleMultiplier = 1.0;
  private xrTableOffset = new THREE.Vector3(0, 0, 0);
  private xrTableYawRad = 0;
  private xrScratchCamera = new THREE.PerspectiveCamera(50, 1, 0.1, 420);
  private savedBgColor: THREE.Color | THREE.Texture | null = null;
  private savedFog: THREE.Scene['fog'] = null;
  private arVideoStream: MediaStream | null = null;
  private arVideoEl: HTMLVideoElement | null = null;
  private nativeArCoreActive = false;
  private onXrStatusCallback?: (status: XrStatus) => void;

  public static async isWebXrSupported(): Promise<boolean> {
    if (typeof navigator === 'undefined') return false;
    const arCore = getNativeArCorePlugin();
    if (arCore?.isSupported) {
      try {
        const res = await arCore.isSupported();
        if (res?.supported) return true;
      } catch {
        // Fall through to WebXR / camera passthrough
      }
    }
    if ('xr' in navigator && navigator.xr) {
      try {
        if (await navigator.xr.isSessionSupported('immersive-ar')) {
          return true;
        }
      } catch {
        // Fall through to camera passthrough check
      }
    }
    return Boolean(navigator.mediaDevices?.getUserMedia);
  }

  public setOnXrStatus(cb: (status: XrStatus) => void) {
    this.onXrStatusCallback = cb;
  }

  private emitXrStatus(error?: string) {
    this.onXrStatusCallback?.({
      supported: true,
      activeMode: this.xrMode,
      isPlaced: this.xrTablePlaced,
      tableScale: Number(this.xrTableScaleMultiplier.toFixed(2)),
      error,
    });
  }

  private setupXrReticle() {
    const ringGeo = new THREE.RingGeometry(0.11, 0.15, 36).rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    });
    this.xrReticle = new THREE.Mesh(ringGeo, ringMat);
    const dot = new THREE.Mesh(
      new THREE.CircleGeometry(0.035, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: '#10b981', side: THREE.DoubleSide })
    );
    this.xrReticle.add(dot);
    this.xrReticle.matrixAutoUpdate = false;
    this.xrReticle.visible = false;
    this.scene.add(this.xrReticle);
  }

  public async enterXrMode(mode: 'tabletop' | 'life-size'): Promise<boolean> {
    if (this.isDisposed) return false;
    if (typeof navigator === 'undefined') return false;

    try {
      if (this.xrSession || this.arVideoStream || this.nativeArCoreActive) {
        await this.exitXrMode();
      }

      const arCore = getNativeArCorePlugin();
      if (arCore?.isSupported && arCore.startSession) {
        const res = await arCore.isSupported().catch(() => ({ supported: false }));
        if (res?.supported) {
          return await this.enterNativeArCore(arCore, mode);
        }
      }

      const webXrSupported =
        'xr' in navigator && navigator.xr
          ? await navigator.xr.isSessionSupported('immersive-ar').catch(() => false)
          : false;

      if (!webXrSupported || !navigator.xr) {
        return await this.enterCameraPassthroughAr(mode);
      }

      const sessionInit: XRSessionInit = {
        requiredFeatures: ['local-floor'],
        optionalFeatures: ['hit-test', 'dom-overlay'],
        domOverlay: { root: document.body },
      };

      const session = await navigator.xr.requestSession('immersive-ar', sessionInit);
      this.xrSession = session;
      this.xrMode = mode;
      this.xrTablePlaced = mode === 'life-size';

      this.savedBgColor = this.scene.background;
      this.savedFog = this.scene.fog;
      this.scene.background = null;
      this.scene.fog = null;
      this.skySystem.setVisible(false);
      this.renderer.setClearAlpha(0);
      this.renderer.xr.enabled = true;
      this.renderer.xr.setReferenceSpaceType('local-floor');

      await this.renderer.xr.setSession(session);
      cancelAnimationFrame(this.animFrameId);

      if (mode === 'tabletop') {
        this.controls.enabled = false;
        this.worldRoot.visible = false;
        this.worldRoot.scale.setScalar(XR_TABLETOP_SCALE);
        try {
          const viewerSpace = await session.requestReferenceSpace('viewer');
          this.xrHitTestSource =
            (await session.requestHitTestSource?.({ space: viewerSpace })) ?? null;
        } catch {
          this.xrHitTestSource = null;
        }
        session.addEventListener('select', this.handleXrSelect);
      } else {
        // Life-size 1:1 First-Person AR: anchor the player's ground position at XR origin (0,0,0)
        this.controls.enabled = false;
        this.xrReticle.visible = false;
        this.worldRoot.visible = true;
        this.worldRoot.scale.setScalar(XR_LIFE_SIZE_SCALE);
        this.worldRoot.quaternion.identity();
        const playerPos = this.chaserSystem.getVehiclePosition();
        this.worldRoot.position.set(
          -playerPos.x * XR_LIFE_SIZE_SCALE,
          -playerPos.y * XR_LIFE_SIZE_SCALE,
          -playerPos.z * XR_LIFE_SIZE_SCALE
        );
        this.camera.far = 3600;
        this.camera.updateProjectionMatrix();
      }

      session.addEventListener('end', this.handleXrSessionEnd);
      this.renderer.setAnimationLoop(this.xrFrameLoop);
      this.emitXrStatus();
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to start WebXR AR session.';
      this.cleanupXrSession();
      this.emitXrStatus(msg);
      return false;
    }
  }

  private async enterNativeArCore(
    arCore: NativeArCorePlugin,
    mode: 'tabletop' | 'life-size'
  ): Promise<boolean> {
    try {
      await arCore.startSession?.({ mode });
      if (this.isDisposed) {
        await arCore.stopSession?.();
        return false;
      }

      this.nativeArCoreActive = true;
      this.xrMode = mode;
      this.xrTablePlaced = false;

      this.savedBgColor = this.scene.background;
      this.savedFog = this.scene.fog;
      this.scene.background = null;
      this.scene.fog = null;
      this.skySystem.setVisible(false);
      this.renderer.setClearAlpha(0);
      document.documentElement.style.background = 'transparent';
      document.body.style.background = 'transparent';
      const rootEl = document.getElementById('root');
      if (rootEl) rootEl.style.background = 'transparent';

      this.controls.enabled = false;
      this.camera.matrixAutoUpdate = false;

      this.worldRoot.visible = false;
      if (mode === 'tabletop') {
        this.worldRoot.scale.setScalar(XR_TABLETOP_SCALE);
      } else {
        this.worldRoot.scale.setScalar(XR_LIFE_SIZE_SCALE);
        this.worldRoot.quaternion.identity();
      }

      this.emitXrStatus();
      return true;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to start ARCore session.';
      this.cleanupXrSession();
      this.emitXrStatus(msg);
      return false;
    }
  }

  private async enterCameraPassthroughAr(
    mode: 'tabletop' | 'life-size'
  ): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.emitXrStatus('Camera AR is not supported on this device.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      if (this.isDisposed) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      this.arVideoStream = stream;
      const video = document.createElement('video');
      video.srcObject = stream;
      video.setAttribute('playsinline', 'true');
      video.muted = true;
      video.autoplay = true;
      video.style.position = 'absolute';
      video.style.inset = '0';
      video.style.width = '100%';
      video.style.height = '100%';
      video.style.objectFit = 'cover';
      video.style.zIndex = '0';
      video.style.pointerEvents = 'none';

      this.container.style.position = 'relative';
      this.renderer.domElement.style.position = 'relative';
      this.renderer.domElement.style.zIndex = '1';
      this.container.insertBefore(video, this.renderer.domElement);
      this.arVideoEl = video;
      void video.play().catch(() => {});

      this.xrMode = mode;
      this.xrTablePlaced = true;

      this.savedBgColor = this.scene.background;
      this.savedFog = this.scene.fog;
      this.scene.background = null;
      this.scene.fog = null;
      this.skySystem.setVisible(false);
      this.renderer.setClearAlpha(0);

      if (mode === 'tabletop') {
        this.worldRoot.visible = true;
        this.worldRoot.scale.setScalar(0.022);
        this.worldRoot.position.set(0, -0.22, 0);
        this.worldRoot.quaternion.identity();
        this.controls.enabled = true;
        this.controls.minDistance = 0.65;
        this.controls.maxDistance = 4.5;
        this.controls.target.set(0, -0.1, 0);
        this.camera.position.set(0, 1.05, 1.85);
        this.controls.update();
      } else {
        this.worldRoot.visible = true;
        this.worldRoot.scale.setScalar(1);
        this.worldRoot.position.set(0, 0, 0);
        this.worldRoot.quaternion.identity();
      }

      this.emitXrStatus();
      return true;
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Camera permission is required for AR mode.';
      this.cleanupXrSession();
      this.emitXrStatus(msg);
      return false;
    }
  }

  public placeTabletopAtReticle(): boolean {
    if (
      this.nativeArCoreActive &&
      (this.xrMode === 'tabletop' || this.xrMode === 'life-size')
    ) {
      const arCore = getNativeArCorePlugin();
      void arCore?.placeAnchor?.().then((res) => {
        if (res?.placed) {
          this.xrTablePlaced = true;
          this.xrReticle.visible = false;
          this.worldRoot.visible = true;
          this.emitXrStatus();
        }
      });
      return true;
    }
    if (this.xrMode !== 'tabletop' || !this.xrReticle.visible) return false;
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    this.xrReticle.matrix.decompose(pos, quat, scl);
    this.worldRoot.position.copy(pos);
    this.worldRoot.quaternion.copy(quat);
    this.worldRoot.scale.setScalar(XR_TABLETOP_SCALE);
    this.worldRoot.visible = true;
    this.xrReticle.visible = false;
    this.xrTablePlaced = true;
    this.emitXrStatus();
    return true;
  }

  public adjustXrTabletop(delta: {
    scaleFactor?: number;
    yawDeltaRad?: number;
    offsetX?: number;
    offsetZ?: number;
    offsetY?: number;
    reset?: boolean;
  }) {
    if (delta.reset) {
      this.xrTableScaleMultiplier = 1.0;
      this.xrTableOffset.set(0, 0, 0);
      this.xrTableYawRad = 0;
      this.emitXrStatus();
      return;
    }
    if (delta.scaleFactor) {
      this.xrTableScaleMultiplier = THREE.MathUtils.clamp(
        this.xrTableScaleMultiplier * delta.scaleFactor,
        0.35,
        3.0
      );
    }
    if (delta.yawDeltaRad) {
      this.xrTableYawRad += delta.yawDeltaRad;
    }
    if (delta.offsetX || delta.offsetZ || delta.offsetY) {
      const forward = new THREE.Vector3();
      this.camera.getWorldDirection(forward);
      forward.y = 0;
      if (forward.lengthSq() > 1e-5) {
        forward.normalize();
      } else {
        forward.set(0, 0, -1);
      }
      const right = new THREE.Vector3().crossVectors(
        forward,
        new THREE.Vector3(0, 1, 0)
      );
      if (delta.offsetX) {
        this.xrTableOffset.addScaledVector(right, delta.offsetX);
      }
      if (delta.offsetZ) {
        this.xrTableOffset.addScaledVector(forward, delta.offsetZ);
      }
      if (delta.offsetY) {
        this.xrTableOffset.y = THREE.MathUtils.clamp(
          this.xrTableOffset.y + delta.offsetY,
          -0.6,
          0.8
        );
      }
    }
    if (this.xrSession && this.xrMode === 'tabletop' && this.xrTablePlaced) {
      this.worldRoot.scale.setScalar(
        XR_TABLETOP_SCALE * this.xrTableScaleMultiplier
      );
    }
    this.emitXrStatus();
  }

  public repositionXrTabletop() {
    this.xrTableScaleMultiplier = 1.0;
    this.xrTableOffset.set(0, 0, 0);
    this.xrTableYawRad = 0;
    if (this.xrMode !== 'tabletop' && this.xrMode !== 'life-size') return;
    if (this.nativeArCoreActive) {
      void getNativeArCorePlugin()?.clearAnchor?.();
      this.xrTablePlaced = false;
      this.worldRoot.visible = false;
      this.emitXrStatus();
      return;
    }
    if (this.arVideoStream) {
      this.controls.target.set(0, -0.1, 0);
      this.camera.position.set(0, 1.05, 1.85);
      this.controls.update();
      this.emitXrStatus();
      return;
    }
    this.xrTablePlaced = false;
    this.worldRoot.visible = false;
    this.emitXrStatus();
  }

  public async exitXrMode() {
    if (this.xrSession) {
      try {
        await this.xrSession.end();
      } catch {
        this.cleanupXrSession();
      }
    } else {
      this.cleanupXrSession();
    }
  }

  private handleXrSelect = () => {
    if (this.xrMode === 'tabletop' && !this.xrTablePlaced) {
      this.placeTabletopAtReticle();
    }
  };

  private handleXrSessionEnd = () => {
    this.cleanupXrSession();
  };

  private cleanupXrSession() {
    this.renderer.setAnimationLoop(null);
    if (this.xrSession) {
      this.xrSession.removeEventListener('select', this.handleXrSelect);
      this.xrSession.removeEventListener('end', this.handleXrSessionEnd);
    }
    this.xrHitTestSource?.cancel?.();
    this.xrHitTestSource = null;
    this.xrSession = null;
    if (this.arVideoStream) {
      this.arVideoStream.getTracks().forEach((t) => t.stop());
      this.arVideoStream = null;
    }
    if (this.arVideoEl) {
      this.arVideoEl.srcObject = null;
      this.arVideoEl.remove();
      this.arVideoEl = null;
    }
    if (this.nativeArCoreActive) {
      void getNativeArCorePlugin()?.stopSession?.();
      this.nativeArCoreActive = false;
    }
    this.camera.matrixAutoUpdate = true;
    document.documentElement.style.background = '';
    document.body.style.background = '';
    const rootEl = document.getElementById('root');
    if (rootEl) rootEl.style.background = '';
    this.xrMode = 'none';
    this.xrTablePlaced = false;
    this.xrTableScaleMultiplier = 1.0;
    this.xrTableOffset.set(0, 0, 0);
    this.xrTableYawRad = 0;
    this.xrReticle.visible = false;

    this.renderer.xr.enabled = false;
    this.renderer.setClearAlpha(1);
    this.scene.background = this.savedBgColor ?? new THREE.Color('#0f172a');
    this.scene.fog = this.savedFog ?? new THREE.FogExp2('#0f172a', 0.0072);
    this.skySystem.setVisible(true);

    this.worldRoot.visible = true;
    this.worldRoot.position.set(0, 0, 0);
    this.worldRoot.quaternion.identity();
    this.worldRoot.scale.setScalar(1);

    this.camera.far = 420;
    this.camera.updateProjectionMatrix();
    this.controls.minDistance = 14;
    this.controls.maxDistance = 120;
    this.controls.enabled = !this.chaserSystem.isActive();

    this.emitXrStatus();
    if (!this.isDisposed && !this.isPaused) {
      this.clock.getDelta();
      this.animate();
    }
  }

  private xrFrameLoop = (_time: number, frame?: XRFrame) => {
    if (this.isDisposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    if (
      this.xrMode === 'tabletop' &&
      !this.xrTablePlaced &&
      frame &&
      this.xrHitTestSource
    ) {
      const refSpace = this.renderer.xr.getReferenceSpace();
      if (refSpace) {
        const hits = frame.getHitTestResults(this.xrHitTestSource);
        let foundHorizontal = false;
        for (const hit of hits) {
          const pose = hit.getPose(refSpace);
          if (pose) {
            // Matrix element [5] is the Y component of the surface up-normal;
            // > 0.78 filters strictly for horizontal planes (tables, floors).
            const m = pose.transform.matrix;
            if (m[5] > 0.78) {
              this.xrReticle.visible = true;
              this.xrReticle.matrix.fromArray(m);
              foundHorizontal = true;
              break;
            }
          }
        }
        if (!foundHorizontal) {
          this.xrReticle.visible = false;
        }
      }
    }

    this.updateSimulation(dt, elapsed);

    if (this.xrMode === 'life-size') {
      const playerPos = this.chaserSystem.getVehiclePosition();
      this.worldRoot.position.set(
        -playerPos.x * XR_LIFE_SIZE_SCALE,
        -playerPos.y * XR_LIFE_SIZE_SCALE,
        -playerPos.z * XR_LIFE_SIZE_SCALE
      );
    }

    this.renderer.render(this.scene, this.camera);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.setPaused(true);
  };

  private handleContextRestored = () => {
    this.setPaused(false);
  };

  public setGraphicsQuality(quality: GraphicsQuality) {
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const cap = quality === 'low' ? 1 : quality === 'medium' ? 1.5 : 2;
    this.renderer.setPixelRatio(Math.min(dpr, cap));
  }

  public setPaused(paused: boolean) {
    if (this.isDisposed || this.isPaused === paused) return;
    this.isPaused = paused;
    if (paused) {
      cancelAnimationFrame(this.animFrameId);
    } else {
      this.clock.getDelta();
      this.animate();
    }
  }

  private animate = () => {
    if (this.isPaused || this.isDisposed) return;
    this.animFrameId = requestAnimationFrame(this.animate);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    this.updateSimulation(dt, elapsed);
    if (this.nativeArCoreActive) {
      const f = (window as unknown as { __arCoreFrame?: NativeArCoreFrame })
        .__arCoreFrame;
      if (f?.tracking) {
        this.camera.matrixWorldInverse.fromArray(f.viewMatrix);
        this.camera.matrixWorld.copy(this.camera.matrixWorldInverse).invert();
        this.camera.projectionMatrix.fromArray(f.projMatrix);

        if (this.xrMode === 'tabletop') {
          if (f.anchorPlaced) {
            this.xrReticle.visible = false;
            this.worldRoot.visible = true;
            const anchorMat = new THREE.Matrix4().fromArray(f.anchorMatrix);
            const anchorPos = new THREE.Vector3();
            const anchorQuat = new THREE.Quaternion();
            anchorMat.decompose(anchorPos, anchorQuat, new THREE.Vector3());
            this.worldRoot.position.copy(anchorPos).add(this.xrTableOffset);
            const yawQuat = new THREE.Quaternion().setFromAxisAngle(
              new THREE.Vector3(0, 1, 0),
              this.xrTableYawRad
            );
            this.worldRoot.quaternion.copy(anchorQuat).multiply(yawQuat);
            this.worldRoot.scale.setScalar(
              XR_TABLETOP_SCALE * this.xrTableScaleMultiplier
            );
            if (!this.xrTablePlaced) {
              this.xrTablePlaced = true;
              this.emitXrStatus();
            }
          } else {
            this.worldRoot.visible = false;
            if (f.hasPlane) {
              this.xrReticle.visible = true;
              this.xrReticle.matrix.fromArray(f.reticleMatrix);
            } else {
              this.xrReticle.visible = false;
            }
          }
        } else if (this.xrMode === 'life-size') {
          if (f.anchorPlaced) {
            this.xrReticle.visible = false;
            this.worldRoot.visible = true;
            this.worldRoot.scale.setScalar(XR_LIFE_SIZE_SCALE);
            const playerPos = this.chaserSystem.getVehiclePosition();
            const anchorMat = new THREE.Matrix4().fromArray(f.anchorMatrix);
            const anchorPos = new THREE.Vector3();
            const anchorQuat = new THREE.Quaternion();
            anchorMat.decompose(anchorPos, anchorQuat, new THREE.Vector3());
            this.worldRoot.quaternion.copy(anchorQuat);
            const localOffset = new THREE.Vector3(
              -playerPos.x * XR_LIFE_SIZE_SCALE,
              -playerPos.y * XR_LIFE_SIZE_SCALE,
              -playerPos.z * XR_LIFE_SIZE_SCALE
            ).applyQuaternion(anchorQuat);
            this.worldRoot.position.copy(anchorPos).add(localOffset);
            if (!this.xrTablePlaced) {
              this.xrTablePlaced = true;
              this.emitXrStatus();
            }
          } else {
            this.worldRoot.visible = false;
            if (f.hasPlane) {
              this.xrReticle.visible = true;
              this.xrReticle.matrix.fromArray(f.reticleMatrix);
            } else {
              this.xrReticle.visible = false;
            }
          }
        }
      }
    } else if (!this.chaserSystem.isActive()) {
      // CRITICAL: Only run OrbitControls.update() when NOT in Storm Chaser Mode,
      // otherwise OrbitControls overwrites camera.position back to 56 units up in the sky!
      this.controls.update();
    }
    this.renderer.render(this.scene, this.camera);
  };

  public dispose() {
    this.isDisposed = true;
    cancelAnimationFrame(this.animFrameId);
    this.renderer.setAnimationLoop(null);
    if (this.xrSession) {
      void this.xrSession.end().catch(() => {});
      this.xrSession = null;
    }
    if (this.nativeArCoreActive) {
      void getNativeArCorePlugin()?.stopSession?.();
      this.nativeArCoreActive = false;
      document.documentElement.style.background = '';
      document.body.style.background = '';
      const rootEl = document.getElementById('root');
      if (rootEl) rootEl.style.background = '';
    }
    if (this.arVideoStream) {
      this.arVideoStream.getTracks().forEach((t) => t.stop());
      this.arVideoStream = null;
    }
    if (this.arVideoEl) {
      this.arVideoEl.srcObject = null;
      this.arVideoEl.remove();
      this.arVideoEl = null;
    }
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.scene.traverse((obj) => {
      const renderable = obj as THREE.Mesh;
      if (renderable.geometry) {
        renderable.geometry.dispose();
      }
      const mat = renderable.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => m.dispose());
      } else if (mat) {
        mat.dispose();
      }
    });
    this.scene.clear();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
