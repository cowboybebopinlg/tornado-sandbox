/**
 * @fileoverview Root React container for the Tornado Alley 3D Sandbox.
 */

import { useEffect, useRef, useState } from 'react';
import { ControlDrawer } from './components/ControlDrawer';
import { StormSelectorModal } from './components/StormSelectorModal';
import { HISTORICAL_TORNADOES } from './data/historicalTornadoes';
import { SceneManager } from './engine/SceneManager';
import type {
  ChaserCameraView,
  HistoricalTornado,
  LiveTelemetry,
  SimulationLaunchConfig,
  TerrainSettings,
  WeatherOverlayMode,
  WeatherSettings,
} from './types/sandbox';

const INITIAL_WEATHER: WeatherSettings = {
  efScale: HISTORICAL_TORNADOES[0].efRating,
  funnelWidth: 1.2,
  forwardSpeed: 1.0,
  windShear: 0.25,
  rainIntensity: 0.5,
  lightningFreq: 0.45,
  timeOfDay: 0.58,
};

const INITIAL_TERRAIN: TerrainSettings = {
  biome: 'town',
  relief: 0.22,
  roughness: 0.4,
  propDensity: 0.9,
  mapStyle: 'osm-standard',
  show3DRoads: true,
  useRealElevation: true,
  showConeLifespanSwath: true,
};

const INITIAL_OVERLAY: WeatherOverlayMode = 'none';

export function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneManager | null>(null);

  const [selectedTornado, setSelectedTornado] = useState<HistoricalTornado>(
    HISTORICAL_TORNADOES[0]
  );
  const [isSelectorOpen, setIsSelectorOpen] = useState(true);
  const [hasLaunchedOnce, setHasLaunchedOnce] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isSandbox, setIsSandbox] = useState(false);
  const [isChaserMode, setIsChaserMode] = useState(false);
  const [chaserCameraView, setChaserCameraView] =
    useState<ChaserCameraView>('chase');
  const [chaserAutoLook, setChaserAutoLook] = useState(false);
  const [overlayMode, setOverlayMode] =
    useState<WeatherOverlayMode>(INITIAL_OVERLAY);

  const [weather, setWeather] = useState<WeatherSettings>(INITIAL_WEATHER);
  const [terrain, setTerrain] = useState<TerrainSettings>(INITIAL_TERRAIN);

  const [telemetry, setTelemetry] = useState<LiveTelemetry>({
    currentWindMph: HISTORICAL_TORNADOES[0].maxWindMph,
    funnelWidthYards: HISTORICAL_TORNADOES[0].widthYards,
    destroyedCount: 0,
    totalProps: 250,
    housesHit: 0,
    barnsHit: 0,
    treesHit: 0,
    towersHit: 0,
    pressureMb: 920,
    currentLat: HISTORICAL_TORNADOES[0].centerGeo.lat,
    currentLon: HISTORICAL_TORNADOES[0].centerGeo.lon,
    nearestLandmark: HISTORICAL_TORNADOES[0].region,
    roadSegmentCount: 17,
    osmFeatureCount: 0,
    elevationFeet: 1240,
    hasRealDem: false,
    mapDataSource: 'curated-fallback',
    activeRadarUtc: HISTORICAL_TORNADOES[0].nexrad.utcTimestamps[0],
    radarStationId: HISTORICAL_TORNADOES[0].nexrad.stationId,
    hasRealNexradLoaded: true,
    chaser: {
      active: false,
      cameraView: 'chase',
      roadName: 'I-44',
      roadIndex: 0,
      onRoad: true,
      headingDeg: 45,
      vehicleSpeedMph: 0,
      engineRpm: 800,
      gearLabel: 'N',
      distanceToTornadoMiles: 1.4,
      inDangerZone: false,
      isAirborneInVortex: false,
      altitudeFeetAGL: 0,
    },
  });

  useEffect(() => {
    if (!mountRef.current) return;
    const engine = new SceneManager(
      mountRef.current,
      INITIAL_WEATHER,
      INITIAL_TERRAIN,
      (p) => setProgress(p),
      (t) => setTelemetry(t)
    );
    engine.loadHistoricalTornado(HISTORICAL_TORNADOES[0]);
    engine.setWeatherOverlay(INITIAL_OVERLAY);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStartSimulation = (config: SimulationLaunchConfig) => {
    const { tornado } = config;
    setSelectedTornado(tornado);
    setHasLaunchedOnce(true);
    setIsSelectorOpen(false);
    setIsPlaying(true);

    const updatedWeather: WeatherSettings = {
      ...weather,
      efScale: tornado.efRating,
      funnelWidth: Math.min(2.6, Math.max(0.7, tornado.widthYards / 1500)),
      forwardSpeed: config.playbackSpeed,
      timeOfDay: config.timeOfDay,
    };

    const updatedTerrain: TerrainSettings = {
      ...terrain,
      mapStyle: config.mapStyle,
      useRealElevation: config.useRealElevation,
      show3DRoads: config.show3DRoads,
      showConeLifespanSwath: config.showConeLifespanSwath,
    };

    setWeather(updatedWeather);
    setTerrain(updatedTerrain);
    setOverlayMode(config.overlayMode);

    engineRef.current?.applyWeatherSettings(updatedWeather);
    engineRef.current?.applyTerrainSettings(updatedTerrain);
    engineRef.current?.loadHistoricalTornado(tornado);
    engineRef.current?.setWeatherOverlay(config.overlayMode);

    if (config.mode === 'free-steer') {
      setIsSandbox(true);
      setIsChaserMode(false);
      engineRef.current?.setStormChaserMode(false);
      engineRef.current?.enableSandboxMode();
    } else if (config.mode === 'storm-chaser') {
      setIsSandbox(false);
      setIsChaserMode(true);
      engineRef.current?.setStormChaserMode(true, chaserCameraView);
    } else {
      setIsSandbox(false);
      setIsChaserMode(false);
      engineRef.current?.setStormChaserMode(false);
    }
  };

  const handleToggleSandbox = () => {
    if (isSandbox) {
      setIsSandbox(false);
      setIsPlaying(true);
      engineRef.current?.loadHistoricalTornado(selectedTornado);
    } else {
      setIsSandbox(true);
      setIsChaserMode(false);
      engineRef.current?.setStormChaserMode(false);
      engineRef.current?.enableSandboxMode();
    }
  };

  const handleToggleChaserMode = () => {
    const next = !isChaserMode;
    setIsChaserMode(next);
    if (next && isSandbox) {
      setIsSandbox(false);
      engineRef.current?.loadHistoricalTornado(selectedTornado);
    }
    engineRef.current?.setStormChaserMode(next, chaserCameraView);
  };

  const handleChangeChaserCameraView = (view: ChaserCameraView) => {
    setChaserCameraView(view);
    engineRef.current?.setChaserCameraView(view);
  };

  const handleToggleChaserAutoLook = () => {
    const next = !chaserAutoLook;
    setChaserAutoLook(next);
    engineRef.current?.setChaserAutoLook(next);
  };

  const handleWeatherChange = (w: WeatherSettings) => {
    setWeather(w);
    engineRef.current?.applyWeatherSettings(w);
  };

  const handleTerrainChange = (t: TerrainSettings) => {
    setTerrain(t);
    engineRef.current?.applyTerrainSettings(t);
  };

  const handleOverlayChange = (mode: WeatherOverlayMode) => {
    setOverlayMode(mode);
    engineRef.current?.setWeatherOverlay(mode);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-slate-950">
      {/* Fullscreen 3D Viewport */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Stage 1 & 2: Netflix-Style Turnstile Browser & Historical Dossier Launchpad */}
      <StormSelectorModal
        isOpen={isSelectorOpen}
        currentTornado={selectedTornado}
        canDismiss={hasLaunchedOnce}
        onStartSimulation={handleStartSimulation}
        onClose={() => setIsSelectorOpen(false)}
      />

      {/* Stage 3: Interactive 3D HUD, Storm Chaser Driving Dashboard & Slim Bottom Dock */}
      <ControlDrawer
        selectedTornado={selectedTornado}
        onOpenStormSelector={() => setIsSelectorOpen(true)}
        progress={progress}
        onSeekProgress={(val) => {
          setProgress(val);
          setIsSandbox(false);
          engineRef.current?.setReplayProgress(val);
        }}
        isPlaying={isPlaying}
        onTogglePlay={() => {
          const next = !isPlaying;
          setIsPlaying(next);
          engineRef.current?.setPlaying(next);
        }}
        isSandbox={isSandbox}
        onToggleSandbox={handleToggleSandbox}
        isChaserMode={isChaserMode}
        onToggleChaserMode={handleToggleChaserMode}
        chaserCameraView={chaserCameraView}
        onChangeChaserCameraView={handleChangeChaserCameraView}
        chaserAutoLook={chaserAutoLook}
        onToggleChaserAutoLook={handleToggleChaserAutoLook}
        onChaserThrottle={(t) => engineRef.current?.setChaserThrottle(t)}
        onChaserSteering={(s) => engineRef.current?.setChaserSteering(s)}
        onChaserSnapToRoad={() => engineRef.current?.snapChaserToRoad()}
        onRecenterCamera={() => engineRef.current?.recenterCamera()}
        weather={weather}
        onChangeWeather={handleWeatherChange}
        terrain={terrain}
        onChangeTerrain={handleTerrainChange}
        overlayMode={overlayMode}
        onChangeOverlay={handleOverlayChange}
        telemetry={telemetry}
        onResetTown={() => engineRef.current?.resetProps()}
      />
    </div>
  );
}

export default App;
