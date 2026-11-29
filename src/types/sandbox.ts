/**
 * @fileoverview Core domain contracts and TypeScript interfaces for the Tornado Alley 3D Sandbox.
 *
 * Architectural Role:
 * - Serves as the single source of truth for data structures shared between the React UI layer,
 *   the geospatial/OSM/DEM/NEXRAD services (`src/services/`), and the Three.js simulation engine (`src/engine/`).
 * - Enforces Dependency Inversion (SOLID): neither UI components nor 3D subsystems depend on
 *   concrete implementations of one another; both depend strictly on these immutable contracts.
 */

export type BiomeType = 'plains' | 'hills' | 'valley' | 'town';

export type MapBasemapStyle =
  | 'osm-standard'
  | 'carto-dark'
  | 'esri-satellite'
  | 'biome-procedural';

export type GraphicsQuality = 'low' | 'medium' | 'high';

/**
 * Scientific meteorological overlays rendered inside the 3D scene:
 * - `'none'`: Clean 3D terrain & map view
 * - `'noaa-nexrad'`: Real archived NOAA / IEM WSR-88D NEXRAD historical radar reflectivity map
 * - `'radar'`: 3D animated Doppler hook-echo scanner disc around the funnel base
 * - `'wind'`: 3D cyclonic inflow wind arrows
 * - `'swath'`: EF thermal ground damage swath heatmap
 * - `'debris'`: Tornadic Debris Signature (TDS) danger radius rings
 */
export type WeatherOverlayMode =
  | 'none'
  | 'noaa-nexrad'
  | 'radar'
  | 'velocity'
  | 'wind'
  | 'swath'
  | 'debris';

/**
 * NWS Enhanced Fujita Post-Storm Damage Survey report when inspecting damaged structures/trees.
 */
export interface DamageSurveyReport {
  category: PropCategory;
  efRating: number;
  damageIndicator: string;
  degreeOfDamage: string;
  estimatedWindMph: number;
}

export type PropCategory = 'house' | 'barn' | 'tower' | 'tree';

export type RoadKind = 'interstate' | 'primary' | 'local';

/**
 * Camera perspective inside Storm Chaser Mode:
 * - `'dash'`: First-person driver's seat cockpit view looking over the steering wheel, radar laptop & hood.
 * - `'chase'`: Third-person exterior follow-cam behind the red Storm Chaser pickup truck.
 * - `'first-person'`: Standing storm photographer / gyro viewfinder mode outside the truck at human eye level.
 */
export type ChaserCameraView = 'dash' | 'chase' | 'first-person';

export interface GeoCoordinate {
  lat: number;
  lon: number;
}

export interface RoadPoint2D {
  x: number;
  z: number;
}

export interface RoadSegment {
  id: string;
  name: string;
  kind: RoadKind;
  points: RoadPoint2D[];
}

export interface SettlementZone {
  name: string;
  x: number;
  z: number;
  radius: number;
  density: 'urban' | 'suburban' | 'rural';
}

export interface RealWorldPropFeature {
  id: string;
  category: PropCategory;
  x: number;
  z: number;
  label?: string;
  rotY?: number;
  isRealOsm: boolean;
}

export interface RegionalMapContext {
  source: 'osm-overpass' | 'curated-fallback';
  roads: RoadSegment[];
  settlements: SettlementZone[];
  realProps: RealWorldPropFeature[];
  osmFeatureCount: number;
}

export interface RealElevationGrid {
  gridSize: number;
  minMeters: number;
  maxMeters: number;
  heights: Float32Array;
  meters: Float32Array;
}

/**
 * Archived NOAA WSR-88D (NEXRAD) radar station & timestamp metadata for a historical tornado.
 */
export interface NoaaNexradArchiveMeta {
  /** True if the storm occurred during the digital WSR-88D NEXRAD archive era (1995–present). */
  hasDigitalNexrad: boolean;
  /** Nearest NWS WSR-88D Doppler radar callsign (e.g., `'KTLX'`, `'KSGF'`, `'KBMX'`, `'KDDC'`). */
  stationId: string;
  /** Human-readable radar site location (e.g., `'Oklahoma City / Twin Lakes, OK'`). */
  stationName: string;
  /** Ordered sequence of ISO-8601 UTC radar scan timestamps (`YYYY-MM-DDTHH:mm:00Z`) from touchdown to lift. */
  utcTimestamps: string[];
  /** Kid-friendly historical note about how radar tracked (or couldn't yet track) this storm. */
  radarHistoryNote: string;
}

export interface TornadoWaypoint {
  x: number;
  z: number;
  lat: number;
  lon: number;
  landmark?: string;
  landUse?: 'urban' | 'suburban' | 'rural';
  intensityScale?: number;
  /** Exact historical cone/funnel width in yards at this waypoint along the lifespan. */
  widthYardsAtPoint?: number;
}

/**
 * Chronological event entry in a historical tornado's minute-by-minute timeline.
 */
export interface HistoricalTimelineEvent {
  /** Local time string (e.g., `'6:23 PM CDT'`). */
  time: string;
  /** Short event headline (e.g., `'Touchdown Near Amber, OK'`). */
  title: string;
  /** Kid-friendly narrative of what happened at this moment. */
  detail: string;
  /** EF intensity at this moment in the storm's lifecycle (`0` to `5`). */
  efAtMoment: number;
}

/**
 * Deep historical & meteorological dossier displayed in the Netflix-style Detail Sheet.
 */
export interface StormHistoricalDossier {
  /** Shelf category tag for Netflix-style browsing. */
  categoryBadge: string;
  /** Open-source / Public Domain historical photograph URL for the Storm Overview hero banner. */
  heroImageUrl?: string;
  /** Photo credit & license attribution (e.g., `'NOAA / NWS (Public Domain)'`). */
  heroImageCredit?: string;
  /** Meteorological & historical data source attribution. */
  dataAttribution?: string;
  /** Atmospheric setup that spawned the storm (CAPE, jet stream, dryline, etc.). */
  meteorologicalSetup: string;
  /** How this storm changed science, warning systems, or building codes. */
  scientificLegacy: string;
  /** Minute-by-minute chronological timeline from birth to dissipation. */
  timeline: HistoricalTimelineEvent[];
  /** Kid-friendly storm safety takeaway lesson from this event. */
  safetyLesson: string;
}

/**
 * Complete user-selected startup configuration chosen from the Storm Launchpad before entering 3D.
 */
export interface SimulationLaunchConfig {
  tornado: HistoricalTornado;
  mode: 'historical-replay' | 'free-steer' | 'storm-chaser' | 'first-person';
  mapStyle: MapBasemapStyle;
  overlayMode: WeatherOverlayMode;
  timeOfDay: number;
  playbackSpeed: number;
  useRealElevation: boolean;
  show3DRoads: boolean;
  showConeLifespanSwath: boolean;
}

export interface HistoricalTornado {
  id: string;
  name: string;
  nickname: string;
  date: string;
  state: string;
  region: string;
  efRating: number;
  maxWindMph: number;
  widthYards: number;
  lengthMiles: number;
  /** Total time on the ground in minutes. */
  durationMinutes: number;
  centerGeo: GeoCoordinate;
  mapZoom: number;
  summary: string;
  funFact: string;
  stormType: string;
  majorHighways: string[];
  nexrad: NoaaNexradArchiveMeta;
  /** In-depth historical dossier for the Netflix-style detail view. */
  dossier: StormHistoricalDossier;
  path: TornadoWaypoint[];
}

export interface WeatherSettings {
  efScale: number;
  funnelWidth: number;
  forwardSpeed: number;
  windShear: number;
  rainIntensity: number;
  lightningFreq: number;
  timeOfDay: number;
}

export interface TerrainSettings {
  biome: BiomeType;
  relief: number;
  roughness: number;
  propDensity: number;
  mapStyle: MapBasemapStyle;
  show3DRoads: boolean;
  useRealElevation: boolean;
  /** Renders the 3D historical cone width envelope ribbon along the entire track from birth to rope-out. */
  showConeLifespanSwath: boolean;
  /** Optional rendering resolution preset for mobile GPU thermal/battery tuning. */
  graphicsQuality?: GraphicsQuality;
}

/**
 * Live telemetry for the "Storm Chaser Mode" intercept vehicle driving along the 3D road network.
 */
export interface StormChaserTelemetry {
  active: boolean;
  cameraView: ChaserCameraView;
  roadName: string;
  roadIndex: number;
  /** True when the pickup truck's tires are on a paved road/highway; false when off-roading in fields! */
  onRoad: boolean;
  /** Compass heading in degrees (`0` = North, `90` = East, `180` = South, `270` = West). */
  headingDeg: number;
  vehicleSpeedMph: number;
  /** Current engine RPM (800 idle to 6500 redline) and automatic transmission gear (1–5 or R). */
  engineRpm: number;
  gearLabel: string;
  distanceToTornadoMiles: number;
  /** True when the chaser vehicle is dangerously close (< 0.45 miles) to the outer vortex edge! */
  inDangerZone: boolean;
  /** True when the pickup truck has been lifted off the ground into the spinning tornado vortex! */
  isAirborneInVortex: boolean;
  /** Height of the pickup truck above ground level in feet (0 ft on road, up to 2,500+ ft inside the funnel!). */
  altitudeFeetAGL: number;
  /** True when device gyroscope orientation is actively driving first-person camera look. */
  gyroEnabled: boolean;
  /** Relative bearing from truck heading to tornado in degrees (-180..180, 0 = straight ahead). */
  bearingToTornadoDeg?: number;
}

/**
 * Live telemetry for a deployed "Turtle / Dorothy" armored ground weather probe.
 */
export interface ProbeDeploymentTelemetry {
  deployed: boolean;
  intercepted: boolean;
  distanceToProbeMiles: number;
  peakProbeWindMph: number;
  lowestProbePressureMb: number;
  maxUpdraftMph: number;
  interceptCount: number;
}

/**
 * Snapshot entry saved in the Storm Chaser Photo & Radar Scrapbook (`localStorage`).
 */
export interface ChaserPhotoEntry {
  id: string;
  dataUrl: string;
  stormName: string;
  efRating: number;
  windMph: number;
  distanceMiles: number;
  gpsLabel: string;
  timestamp: string;
}

export interface LiveTelemetry {
  currentWindMph: number;
  funnelWidthYards: number;
  destroyedCount: number;
  totalProps: number;
  housesHit: number;
  barnsHit: number;
  treesHit: number;
  towersHit: number;
  pressureMb: number;
  currentLat: number;
  currentLon: number;
  nearestLandmark: string;
  roadSegmentCount: number;
  osmFeatureCount: number;
  elevationFeet: number;
  hasRealDem: boolean;
  mapDataSource: 'osm-overpass' | 'curated-fallback';
  activeRadarUtc: string;
  radarStationId: string;
  hasRealNexradLoaded: boolean;
  /** Live Storm Chaser vehicle telemetry when driving the roads at actual scale. */
  chaser: StormChaserTelemetry;
  /** Live deployable weather probe ("Turtle" pod) intercept telemetry. */
  probe: ProbeDeploymentTelemetry;
  /** True during an electrical transformer power flash arc burst. */
  powerFlashActive: boolean;
  /** Stereo pan position of the tornado relative to the camera [-1 left, +1 right]. */
  stormStereoPan: number;
  /** Category of the most recently damaged object for material-accurate audio. */
  lastDamagedCategory: PropCategory | null;
}
