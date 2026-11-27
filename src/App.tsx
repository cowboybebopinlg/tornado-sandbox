/**
 * @fileoverview Root React container for the Tornado Alley 3D Sandbox.
 */

import { useEffect, useRef, useState } from 'react';
import { ControlDrawer } from './components/ControlDrawer';
import { ScrapbookModal } from './components/ScrapbookModal';
import { StormSelectorModal } from './components/StormSelectorModal';
import { HISTORICAL_TORNADOES } from './data/historicalTornadoes';
import { SceneManager } from './engine/SceneManager';
import { GyroOrientationService } from './services/GyroOrientationService';
import { StormAudioService } from './services/StormAudioService';
import type {
  ChaserCameraView,
  ChaserPhotoEntry,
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
const SCRAPBOOK_STORAGE_KEY = 'tornado_scrapbook_v1';

function loadSavedPhotos(): ChaserPhotoEntry[] {
  try {
    const raw = localStorage.getItem(SCRAPBOOK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ChaserPhotoEntry[]) : [];
  } catch {
    return [];
  }
}

export function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<SceneManager | null>(null);
  const audioRef = useRef<StormAudioService | null>(null);
  const gyroRef = useRef<GyroOrientationService | null>(null);

  const [selectedTornado, setSelectedTornado] = useState<HistoricalTornado>(
    HISTORICAL_TORNADOES[0]
  );
  const [isSelectorOpen, setIsSelectorOpen] = useState(true);
  const [isScrapbookOpen, setIsScrapbookOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [photos, setPhotos] = useState<ChaserPhotoEntry[]>(loadSavedPhotos);
  const [photoToast, setPhotoToast] = useState<string | null>(null);
  const [hasLaunchedOnce, setHasLaunchedOnce] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isSandbox, setIsSandbox] = useState(false);
  const [isChaserMode, setIsChaserMode] = useState(false);
  const [isFirstPersonMode, setIsFirstPersonMode] = useState(false);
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
      gyroEnabled: false,
    },
    probe: {
      deployed: false,
      intercepted: false,
      distanceToProbeMiles: 0,
      peakProbeWindMph: 0,
      lowestProbePressureMb: 1013,
      maxUpdraftMph: 0,
      interceptCount: 0,
    },
    powerFlashActive: false,
  });

  useEffect(() => {
    if (!mountRef.current) return;
    const audio = new StormAudioService();
    audioRef.current = audio;
    const gyro = new GyroOrientationService();
    gyroRef.current = gyro;

    const engine = new SceneManager(
      mountRef.current,
      INITIAL_WEATHER,
      INITIAL_TERRAIN,
      (p) => setProgress(p),
      (t) => setTelemetry(t),
      (evt) => {
        if (evt === 'thunder') audio.triggerThunder(0.75);
        else if (evt === 'power-flash') audio.triggerPowerFlash();
        else if (evt === 'probe-intercept') audio.triggerProbeIntercept();
      }
    );
    engine.loadHistoricalTornado(HISTORICAL_TORNADOES[0]);
    engine.setWeatherOverlay(INITIAL_OVERLAY);
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      audio.dispose();
      audioRef.current = null;
      gyro.stop();
      gyroRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.updateTelemetry(telemetry, isPlaying);
  }, [telemetry, isPlaying]);

  useEffect(() => {
    try {
      localStorage.setItem(SCRAPBOOK_STORAGE_KEY, JSON.stringify(photos));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [photos]);

  const handleStartSimulation = (config: SimulationLaunchConfig) => {
    audioRef.current?.unlock();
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
      setIsFirstPersonMode(false);
      void handleEnableGyro(false);
      engineRef.current?.setStormChaserMode(false);
      engineRef.current?.enableSandboxMode();
    } else if (config.mode === 'storm-chaser') {
      setIsSandbox(false);
      setIsChaserMode(true);
      setIsFirstPersonMode(false);
      void handleEnableGyro(false);
      const drivingView =
        chaserCameraView === 'first-person' ? 'chase' : chaserCameraView;
      engineRef.current?.setStormChaserMode(true, drivingView);
    } else if (config.mode === 'first-person') {
      setIsSandbox(false);
      setIsChaserMode(false);
      setIsFirstPersonMode(true);
      engineRef.current?.setStormChaserMode(true, 'first-person');
      void handleEnableGyro(true);
    } else {
      setIsSandbox(false);
      setIsChaserMode(false);
      setIsFirstPersonMode(false);
      void handleEnableGyro(false);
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
    setIsFirstPersonMode(false);
    void handleEnableGyro(false);
    if (next && isSandbox) {
      setIsSandbox(false);
      engineRef.current?.loadHistoricalTornado(selectedTornado);
    }
    const drivingView =
      chaserCameraView === 'first-person' ? 'chase' : chaserCameraView;
    engineRef.current?.setStormChaserMode(next, drivingView);
  };

  const handleToggleFirstPersonMode = () => {
    const next = !isFirstPersonMode;
    setIsFirstPersonMode(next);
    setIsChaserMode(false);
    if (next) {
      if (isSandbox) {
        setIsSandbox(false);
        engineRef.current?.loadHistoricalTornado(selectedTornado);
      }
      engineRef.current?.setStormChaserMode(true, 'first-person');
      void handleEnableGyro(true);
    } else {
      void handleEnableGyro(false);
      engineRef.current?.setStormChaserMode(false);
    }
  };

  const handleEnableGyro = async (enable: boolean) => {
    if (!enable) {
      gyroRef.current?.stop();
      setGyroEnabled(false);
      engineRef.current?.setChaserGyroEnabled(false);
      return;
    }
    const ok = await gyroRef.current?.start(({ yawRad, pitchRad }) => {
      engineRef.current?.setChaserGyroLook(yawRad, pitchRad);
    });
    if (ok) {
      setGyroEnabled(true);
      engineRef.current?.setChaserGyroEnabled(true);
    }
  };

  const handleChangeChaserCameraView = (view: ChaserCameraView) => {
    setChaserCameraView(view);
    engineRef.current?.setChaserCameraView(view);
    if (view === 'first-person' && !gyroEnabled) {
      void handleEnableGyro(true);
    }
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

  const handleToggleMute = () => {
    audioRef.current?.unlock();
    const next = !isMuted;
    setIsMuted(next);
    audioRef.current?.setMuted(next);
  };

  const handleDeployProbe = () => {
    audioRef.current?.unlock();
    engineRef.current?.deployWeatherProbe();
    audioRef.current?.triggerProbeDeploy();
  };

  const handleSnapPhoto = () => {
    audioRef.current?.unlock();
    const entry = engineRef.current?.captureWindshieldPhoto(telemetry);
    if (!entry) return;
    audioRef.current?.triggerShutterClick();
    setPhotos((prev) => [entry, ...prev].slice(0, 12));
    setPhotoToast(`Saved snapshot of ${entry.stormName}!`);
    window.setTimeout(() => setPhotoToast(null), 2400);
  };

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-slate-950"
      onPointerDown={() => audioRef.current?.unlock()}
    >
      {/* Fullscreen 3D Viewport */}
      <div ref={mountRef} className="h-full w-full" />

      {photoToast && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-2xl border border-fuchsia-400/50 bg-slate-900/95 px-4 py-2 text-xs font-black text-fuchsia-200 shadow-2xl">
          📸 {photoToast}
        </div>
      )}

      {/* Stage 1 & 2: Netflix-Style Turnstile Browser, U.S. Map & Custom Outbreak Builder */}
      <StormSelectorModal
        isOpen={isSelectorOpen}
        currentTornado={selectedTornado}
        canDismiss={hasLaunchedOnce}
        onStartSimulation={handleStartSimulation}
        onClose={() => setIsSelectorOpen(false)}
      />

      {/* Storm Chaser Photo & Radar Scrapbook */}
      <ScrapbookModal
        isOpen={isScrapbookOpen}
        photos={photos}
        onClose={() => setIsScrapbookOpen(false)}
        onDeletePhoto={(id) =>
          setPhotos((prev) => prev.filter((p) => p.id !== id))
        }
        onClearAll={() => setPhotos([])}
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
        isFirstPersonMode={isFirstPersonMode}
        onToggleFirstPersonMode={handleToggleFirstPersonMode}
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
        isMuted={isMuted}
        photoCount={photos.length}
        gyroEnabled={gyroEnabled}
        onToggleGyro={() => void handleEnableGyro(!gyroEnabled)}
        onRecalibrateGyro={() => gyroRef.current?.recalibrate()}
        onToggleMute={handleToggleMute}
        onOpenScrapbook={() => setIsScrapbookOpen(true)}
        onDeployProbe={handleDeployProbe}
        onSnapPhoto={handleSnapPhoto}
      />
    </div>
  );
}

export default App;
