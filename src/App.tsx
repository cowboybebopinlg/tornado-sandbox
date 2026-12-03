/**
 * @fileoverview Root React container for the Tornado Alley 3D Sandbox.
 */

import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { ControlDrawer } from './components/ControlDrawer';
import type { DrawerTab } from './components/ResizableDrawer';
import { StormSelectorModal } from './components/StormSelectorModal';
import type { ChaserVehicleId } from './data/chaserVehicles';
import { HISTORICAL_TORNADOES } from './data/historicalTornadoes';
import type { SceneManager, XrStatus } from './engine/SceneManager';
import { EntitlementService } from './services/EntitlementService';
import { GyroOrientationService } from './services/GyroOrientationService';
import { PlatformAchievementsService } from './services/PlatformAchievementsService';
import { StormAudioService } from './services/StormAudioService';
import type {
  ChaserCameraView,
  ChaserPhotoEntry,
  DamageSurveyReport,
  HistoricalTornado,
  LiveTelemetry,
  SimulationLaunchConfig,
  TerrainSettings,
  WeatherOverlayMode,
  WeatherSettings,
} from './types/sandbox';

const ScrapbookModal = lazy(() =>
  import('./components/ScrapbookModal').then((m) => ({
    default: m.ScrapbookModal,
  }))
);
const StormDetailsModal = lazy(() =>
  import('./components/StormDetailsModal').then((m) => ({
    default: m.StormDetailsModal,
  }))
);
const MissionLogModal = lazy(() =>
  import('./components/MissionLogModal').then((m) => ({
    default: m.MissionLogModal,
  }))
);
const ResizableDrawer = lazy(() =>
  import('./components/ResizableDrawer').then((m) => ({
    default: m.ResizableDrawer,
  }))
);
const AppSettingsModal = lazy(() =>
  import('./components/AppSettingsModal').then((m) => ({
    default: m.AppSettingsModal,
  }))
);
const CreditsModal = lazy(() =>
  import('./components/CreditsModal').then((m) => ({
    default: m.CreditsModal,
  }))
);
const StormSummaryModal = lazy(() =>
  import('./components/StormSummaryModal').then((m) => ({
    default: m.StormSummaryModal,
  }))
);
const ProUnlockModal = lazy(() =>
  import('./components/ProUnlockModal').then((m) => ({
    default: m.ProUnlockModal,
  }))
);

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
const MISSIONS_STORAGE_KEY = 'tornado_missions_v1';
const SETTINGS_STORAGE_KEY = 'tornado_settings_v1';

interface SavedSettings {
  weather?: Partial<WeatherSettings>;
  terrain?: Partial<TerrainSettings>;
  isMuted?: boolean;
}

function loadSavedSettings(): SavedSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedSettings;
  } catch {
    return {};
  }
}

function loadSavedMissions(): string[] {
  try {
    const raw = localStorage.getItem(MISSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
}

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
  const [isStormDetailsOpen, setIsStormDetailsOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('storm');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCreditsOpen, setIsCreditsOpen] = useState(false);
  const [isScrapbookOpen, setIsScrapbookOpen] = useState(false);
  const [isMissionsOpen, setIsMissionsOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [isProUnlockOpen, setIsProUnlockOpen] = useState(false);
  const [unlockedMissions, setUnlockedMissions] = useState<string[]>(
    loadSavedMissions
  );
  const stormsVisitedRef = useRef<string[]>([HISTORICAL_TORNADOES[0].id]);
  const [surveyReport, setSurveyReport] = useState<DamageSurveyReport | null>(
    null
  );
  const [isMuted, setIsMuted] = useState(() => Boolean(loadSavedSettings().isMuted));
  const [gyroEnabled, setGyroEnabled] = useState(false);
  const [firstPersonZoom, setFirstPersonZoom] = useState<1 | 3 | 6>(1);
  const [xrStatus, setXrStatus] = useState<XrStatus>({
    supported: false,
    activeMode: 'none',
    isPlaced: false,
  });
  const [photos, setPhotos] = useState<ChaserPhotoEntry[]>(loadSavedPhotos);
  const [photoToast, setPhotoToast] = useState<string | null>(null);
  const [hasLaunchedOnce, setHasLaunchedOnce] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);
  const [isChaserMode, setIsChaserMode] = useState(false);
  const [isFirstPersonMode, setIsFirstPersonMode] = useState(false);
  const [isPlacingFirstPerson, setIsPlacingFirstPerson] = useState(false);
  const [chaserCameraView, setChaserCameraView] =
    useState<ChaserCameraView>('chase');
  const [chaserVehicleId, setChaserVehicleId] =
    useState<ChaserVehicleId>('chaser-pickup');
  const [chaserAutoLook, setChaserAutoLook] = useState(false);
  const [overlayMode, setOverlayMode] =
    useState<WeatherOverlayMode>(INITIAL_OVERLAY);

  const [weather, setWeather] = useState<WeatherSettings>(() => ({
    ...INITIAL_WEATHER,
    ...loadSavedSettings().weather,
  }));
  const [terrain, setTerrain] = useState<TerrainSettings>(() => ({
    ...INITIAL_TERRAIN,
    ...loadSavedSettings().terrain,
  }));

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
    stormStereoPan: 0,
    lastDamagedCategory: null,
  });

  const pendingLaunchRef = useRef<SimulationLaunchConfig | null>(null);

  const unlockMission = (id: string) => {
    void PlatformAchievementsService.unlockAchievement(id);
    setUnlockedMissions((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try {
        localStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  };

  useEffect(() => {
    const audio = new StormAudioService();
    audioRef.current = audio;
    const gyro = new GyroOrientationService();
    gyroRef.current = gyro;
    void EntitlementService.syncWithStore();

    const handleVisibility = () => {
      if (document.hidden) {
        engineRef.current?.setPaused(true);
        audioRef.current?.suspend();
      } else {
        engineRef.current?.setPaused(false);
      }
    };

    const handlePageHide = () => {
      engineRef.current?.setPaused(true);
      audioRef.current?.suspend();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      audio.dispose();
      audioRef.current = null;
      gyro.stop();
      gyroRef.current = null;
    };
  }, []);

  // Android hardware Back button handling (Capacitor / Cordova WebView)
  useEffect(() => {
    const handleBackAction = () => {
      if (isProUnlockOpen) return setIsProUnlockOpen(false);
      if (isSettingsOpen) return setIsSettingsOpen(false);
      if (isCreditsOpen) return setIsCreditsOpen(false);
      if (isScrapbookOpen) return setIsScrapbookOpen(false);
      if (isMissionsOpen) return setIsMissionsOpen(false);
      if (isStormDetailsOpen) return setIsStormDetailsOpen(false);
      if (isSummaryOpen) return setIsSummaryOpen(false);
      if (isMenuOpen) return setIsMenuOpen(false);
      if (!isSelectorOpen) {
        setIsSelectorOpen(true);
      }
    };

    const onBackEvent = (e: Event) => {
      e.preventDefault();
      handleBackAction();
    };
    document.addEventListener('backbutton', onBackEvent);

    const win = window as unknown as {
      Capacitor?: {
        Plugins?: {
          App?: {
            addListener?: (
              event: string,
              cb: () => void
            ) => Promise<{ remove: () => void }> | { remove: () => void };
          };
        };
      };
    };
    let capHandle: { remove: () => void } | null = null;
    const maybePromise = win.Capacitor?.Plugins?.App?.addListener?.(
      'backButton',
      handleBackAction
    );
    if (maybePromise && 'then' in maybePromise) {
      void maybePromise.then((h) => {
        capHandle = h;
      });
    } else if (maybePromise) {
      capHandle = maybePromise;
    }

    return () => {
      document.removeEventListener('backbutton', onBackEvent);
      capHandle?.remove();
    };
  }, [
    isProUnlockOpen,
    isSettingsOpen,
    isCreditsOpen,
    isScrapbookOpen,
    isMissionsOpen,
    isStormDetailsOpen,
    isSummaryOpen,
    isMenuOpen,
    isSelectorOpen,
  ]);

  const handleEnableGyro = useCallback(async (enable: boolean) => {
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
  }, []);

  // Persist user settings (map style, speed, 3D layers, mute) across sessions
  useEffect(() => {
    try {
      localStorage.setItem(
        SETTINGS_STORAGE_KEY,
        JSON.stringify({ weather, terrain, isMuted })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [weather, terrain, isMuted]);

  // Mount and allocate the 3D SceneManager ONLY while the user is on the map screen.
  // Dynamic-importing SceneManager also splits Three.js out of the initial Turnstile bundle.
  useEffect(() => {
    if (isSelectorOpen || !mountRef.current) {
      audioRef.current?.suspend();
      gyroRef.current?.stop();
      return;
    }

    let cancelled = false;
    let mountedEngine: SceneManager | null = null;
    const containerEl = mountRef.current;

    const activeConfig = pendingLaunchRef.current;
    pendingLaunchRef.current = null;

    const initialWeather = activeConfig
      ? {
          ...weather,
          efScale: activeConfig.tornado.efRating,
          funnelWidth: Math.min(
            2.6,
            Math.max(0.7, activeConfig.tornado.widthYards / 1500)
          ),
          forwardSpeed: activeConfig.playbackSpeed,
          timeOfDay: activeConfig.timeOfDay,
        }
      : weather;

    const initialTerrain = activeConfig
      ? {
          ...terrain,
          mapStyle: activeConfig.mapStyle,
          useRealElevation: activeConfig.useRealElevation,
          show3DRoads: activeConfig.show3DRoads,
          showConeLifespanSwath: activeConfig.showConeLifespanSwath,
        }
      : terrain;

    void import('./engine/SceneManager').then(({ SceneManager: EngineClass }) => {
      if (cancelled || !containerEl) return;

      const engine = new EngineClass(
        containerEl,
        initialWeather,
        initialTerrain,
        (p) => setProgress(p),
        (t) => {
          setTelemetry(t);
          if (t.probe.intercepted) unlockMission('probe-intercept');
          if (t.chaser.isAirborneInVortex) unlockMission('vortex-lift');
          if (
            t.chaser.active &&
            t.chaser.distanceToTornadoMiles < 0.35 &&
            initialWeather.efScale >= 5
          ) {
            unlockMission('ef5-survivor');
          }
          if (
            t.chaser.active &&
            !t.chaser.onRoad &&
            t.chaser.vehicleSpeedMph >= 30
          ) {
            unlockMission('offroad-wrangler');
          }
          if (initialWeather.timeOfDay < 0.3 && t.chaser.active) {
            unlockMission('night-chaser');
          }
        },
        (evt) => {
          if (evt === 'thunder') audioRef.current?.triggerThunder(0.75);
          else if (evt === 'power-flash') audioRef.current?.triggerPowerFlash();
          else if (evt === 'probe-intercept') audioRef.current?.triggerProbeIntercept();
          else if (evt === 'track-complete') {
            setIsPlaying(false);
            setIsSummaryOpen(true);
          }
        }
      );

      engine.setOnSurveySelect((report) => {
        setSurveyReport(report);
        unlockMission('nws-surveyor');
      });
      engine.setOnXrStatus((status) => {
        setXrStatus(status);
        if (status.error) {
          setPhotoToast(status.error);
          window.setTimeout(() => setPhotoToast(null), 3200);
        }
      });

      const targetTornado = activeConfig?.tornado ?? selectedTornado;
      const targetOverlay = activeConfig?.overlayMode ?? overlayMode;
      engine.loadHistoricalTornado(targetTornado);
      engine.setWeatherOverlay(targetOverlay);

      if (activeConfig?.mode === 'free-steer' || (!activeConfig && isSandbox)) {
        engine.setStormChaserMode(false);
        engine.enableSandboxMode();
      } else if (
        activeConfig?.mode === 'storm-chaser' ||
        (!activeConfig && isChaserMode)
      ) {
        const drivingView =
          chaserCameraView === 'first-person' ? 'chase' : chaserCameraView;
        engine.setChaserVehicle(chaserVehicleId);
        engine.setStormChaserMode(true, drivingView);
      } else if (activeConfig?.mode === 'first-person') {
        engine.setStormChaserMode(false);
        engine.setFirstPersonPlacementMode((x, z) => {
          setIsPlacingFirstPerson(false);
          setIsFirstPersonMode(true);
          engine.enterFirstPersonAt(x, z);
          void handleEnableGyro(true);
        });
      } else {
        engine.setStormChaserMode(false);
      }

      engine.setPlaying(isPlaying);
      mountedEngine = engine;
      engineRef.current = engine;
    });

    return () => {
      cancelled = true;
      if (mountedEngine) {
        mountedEngine.dispose();
      }
      engineRef.current = null;
      audioRef.current?.suspend();
      gyroRef.current?.stop();
    };
    // Intentionally keyed on `isSelectorOpen` so the 3D scene is created on map entry
    // and completely unloaded from memory whenever the user returns to the Turnstile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSelectorOpen]);

  useEffect(() => {
    const activePlayback = isPlaying && !isSelectorOpen;
    engineRef.current?.setPlaying(activePlayback);
    audioRef.current?.updateTelemetry(telemetry, activePlayback);
  }, [telemetry, isPlaying, isSelectorOpen]);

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
    setSurveyReport(null);
    if (tornado.id.startsWith('custom-')) {
      unlockMission('outbreak-architect');
    } else if (!stormsVisitedRef.current.includes(tornado.id)) {
      stormsVisitedRef.current = [...stormsVisitedRef.current, tornado.id];
      if (stormsVisitedRef.current.length >= 3) {
        unlockMission('alley-explorer');
      }
    }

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

    pendingLaunchRef.current = config;
    setSelectedTornado(tornado);
    setHasLaunchedOnce(true);
    setWeather(updatedWeather);
    setTerrain(updatedTerrain);
    setOverlayMode(config.overlayMode);

    if (config.mode === 'free-steer') {
      setIsSandbox(true);
      setIsChaserMode(false);
      setIsFirstPersonMode(false);
      setIsPlacingFirstPerson(false);
      void handleEnableGyro(false);
    } else if (config.mode === 'storm-chaser') {
      setIsSandbox(false);
      setIsChaserMode(true);
      setIsFirstPersonMode(false);
      setIsPlacingFirstPerson(false);
      void handleEnableGyro(false);
    } else if (config.mode === 'first-person') {
      setIsSandbox(false);
      setIsChaserMode(false);
      setIsFirstPersonMode(false);
      setIsPlacingFirstPerson(true);
    } else {
      setIsSandbox(false);
      setIsChaserMode(false);
      setIsFirstPersonMode(false);
      setIsPlacingFirstPerson(false);
      void handleEnableGyro(false);
    }

    setIsPlaying(true);
    setIsSelectorOpen(false);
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

  const handleStartFirstPersonPlacement = () => {
    if (!EntitlementService.isFeatureUnlocked('first-person-gyro')) {
      setIsProUnlockOpen(true);
      return;
    }
    setIsChaserMode(false);
    setIsFirstPersonMode(false);
    setIsPlacingFirstPerson(true);
    void handleEnableGyro(false);
    engineRef.current?.setStormChaserMode(false);
    engineRef.current?.setFirstPersonPlacementMode((x, z) => {
      setIsPlacingFirstPerson(false);
      setIsFirstPersonMode(true);
      engineRef.current?.enterFirstPersonAt(x, z);
      void handleEnableGyro(true);
    });
  };

  const handleToggleFirstPersonMode = () => {
    if (isFirstPersonMode) {
      setIsFirstPersonMode(false);
      setIsPlacingFirstPerson(false);
      void handleEnableGyro(false);
      engineRef.current?.setFirstPersonPlacementMode(null);
      engineRef.current?.setStormChaserMode(false);
    } else if (isPlacingFirstPerson) {
      setIsPlacingFirstPerson(false);
      engineRef.current?.setFirstPersonPlacementMode(null);
    } else {
      handleStartFirstPersonPlacement();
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
    if (mode === 'noaa-nexrad' || mode === 'velocity') {
      unlockMission('radar-meteorologist');
    }
  };

  const handleToggleMute = () => {
    audioRef.current?.unlock();
    const next = !isMuted;
    setIsMuted(next);
    audioRef.current?.setMuted(next);
  };

  const handleDeployProbe = () => {
    if (!EntitlementService.isFeatureUnlocked('weather-probe')) {
      setIsProUnlockOpen(true);
      return;
    }
    audioRef.current?.unlock();
    engineRef.current?.deployWeatherProbe();
    audioRef.current?.triggerProbeDeploy();
  };

  const handleToggleXrTabletop = async () => {
    if (!engineRef.current) return;
    if (xrStatus.activeMode === 'tabletop') {
      await engineRef.current.exitXrMode();
    } else {
      await engineRef.current.enterXrMode('tabletop');
    }
  };

  const handleToggleXrLifeSize = async () => {
    if (!engineRef.current) return;
    if (xrStatus.activeMode === 'life-size') {
      await engineRef.current.exitXrMode();
    } else {
      await engineRef.current.enterXrMode('life-size');
    }
  };

  const handleSnapPhoto = () => {
    audioRef.current?.unlock();
    const entry = engineRef.current?.captureWindshieldPhoto(telemetry);
    if (!entry) return;
    audioRef.current?.triggerShutterClick();
    unlockMission('storm-photographer');
    setPhotos((prev) => {
      const next = [entry, ...prev].slice(0, 12);
      if (next.length >= 5) unlockMission('paparazzi-pro');
      return next;
    });
    setPhotoToast(`Saved snapshot of ${entry.stormName}!`);
    window.setTimeout(() => setPhotoToast(null), 2400);
  };

  return (
    <div
      className={`relative h-full w-full overflow-hidden ${
        xrStatus.activeMode !== 'none' ? 'bg-transparent' : 'bg-[#070a10]'
      }`}
      onPointerDown={() => {
        if (!isSelectorOpen) {
          audioRef.current?.unlock();
        }
      }}
    >
      {/* Fullscreen 3D Viewport */}
      <div ref={mountRef} className="h-full w-full" />

      {photoToast && (
        <div className="pointer-events-none fixed top-20 left-1/2 z-50 -translate-x-1/2 rounded-2xl border border-fuchsia-400/50 bg-slate-900/95 px-4 py-2 text-xs font-black text-fuchsia-200 shadow-2xl">
          📸 {photoToast}
        </div>
      )}

      {/* Stage 1 & 2: Eagerly Rendered Turnstile & Overview (Zero 3D Map Flash on Startup) */}
      <StormSelectorModal
        isOpen={isSelectorOpen}
        currentTornado={selectedTornado}
        canDismiss={hasLaunchedOnce}
        defaultTerrain={terrain}
        defaultSpeed={weather.forwardSpeed}
        onInspectMoment={() => unlockMission('storm-historian')}
        onRequestProUnlock={() => setIsProUnlockOpen(true)}
        onStartSimulation={handleStartSimulation}
        onClose={() => setIsSelectorOpen(false)}
      />

      {/* Lazy-Loaded Secondary Modals */}
      <Suspense fallback={null}>
        <StormDetailsModal
          isOpen={isStormDetailsOpen}
          storm={selectedTornado}
          onInspectMoment={() => unlockMission('storm-historian')}
          onClose={() => setIsStormDetailsOpen(false)}
        />

        <ResizableDrawer
          isOpen={isMenuOpen}
          activeTab={drawerTab}
          onChangeTab={setDrawerTab}
          onClose={() => setIsMenuOpen(false)}
          selectedTornado={selectedTornado}
          weather={weather}
          onChangeWeather={handleWeatherChange}
          terrain={terrain}
          onChangeTerrain={handleTerrainChange}
          overlayMode={overlayMode}
          onChangeOverlay={handleOverlayChange}
          telemetry={telemetry}
          isMuted={isMuted}
          photoCount={photos.length}
          missionCount={unlockedMissions.length}
          xrStatus={xrStatus}
          onToggleMute={handleToggleMute}
          onRecenterCamera={() => engineRef.current?.recenterCamera()}
          onResetTown={() => engineRef.current?.resetProps()}
          onToggleXrTabletop={() => void handleToggleXrTabletop()}
          onOpenCurrentStormDetails={() => setIsStormDetailsOpen(true)}
          onOpenStormArchive={() => setIsSelectorOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenScrapbook={() => setIsScrapbookOpen(true)}
          onOpenMissions={() => setIsMissionsOpen(true)}
          onOpenCredits={() => setIsCreditsOpen(true)}
        />

        <AppSettingsModal
          isOpen={isSettingsOpen}
          terrain={terrain}
          weather={weather}
          isMuted={isMuted}
          onChangeTerrain={handleTerrainChange}
          onChangeWeather={handleWeatherChange}
          onToggleMute={handleToggleMute}
          onClose={() => setIsSettingsOpen(false)}
        />

        <CreditsModal
          isOpen={isCreditsOpen}
          onClose={() => setIsCreditsOpen(false)}
        />

        <ScrapbookModal
          isOpen={isScrapbookOpen}
          photos={photos}
          onClose={() => setIsScrapbookOpen(false)}
          onDeletePhoto={(id) =>
            setPhotos((prev) => prev.filter((p) => p.id !== id))
          }
          onClearAll={() => setPhotos([])}
        />

        <MissionLogModal
          isOpen={isMissionsOpen}
          unlockedIds={unlockedMissions}
          onClose={() => setIsMissionsOpen(false)}
        />

        <StormSummaryModal
          isOpen={isSummaryOpen}
          storm={selectedTornado}
          telemetry={telemetry}
          onReplay={() => {
            setIsSummaryOpen(false);
            setProgress(0);
            engineRef.current?.setReplayProgress(0);
            engineRef.current?.resetProps();
            setIsPlaying(true);
            engineRef.current?.setPlaying(true);
          }}
          onOpenArchive={() => {
            setIsSummaryOpen(false);
            setIsSelectorOpen(true);
          }}
          onClose={() => setIsSummaryOpen(false)}
        />

        <ProUnlockModal
          isOpen={isProUnlockOpen}
          onUnlocked={() => setIsProUnlockOpen(false)}
          onClose={() => setIsProUnlockOpen(false)}
        />
      </Suspense>

      {/* Stage 3: Interactive 3D HUD, Storm Chaser Driving Dashboard & Slim Bottom Dock */}
      {!isSelectorOpen && (
        <ControlDrawer
          selectedTornado={selectedTornado}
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
          onToggleChaserMode={() => {
            setIsMenuOpen(false);
            handleToggleChaserMode();
          }}
          isFirstPersonMode={isFirstPersonMode}
          isPlacingFirstPerson={isPlacingFirstPerson}
          onToggleFirstPersonMode={() => {
            setIsMenuOpen(false);
            handleToggleFirstPersonMode();
          }}
          onCancelPlaceFirstPerson={() => {
            setIsPlacingFirstPerson(false);
            engineRef.current?.setFirstPersonPlacementMode(null);
          }}
          onRelocateFirstPerson={handleStartFirstPersonPlacement}
          chaserCameraView={chaserCameraView}
          onChangeChaserCameraView={handleChangeChaserCameraView}
          chaserVehicleId={chaserVehicleId}
          onChangeChaserVehicle={(id) => {
            setChaserVehicleId(id);
            engineRef.current?.setChaserVehicle(id);
          }}
          chaserAutoLook={chaserAutoLook}
          onToggleChaserAutoLook={handleToggleChaserAutoLook}
          onChaserThrottle={(t) => engineRef.current?.setChaserThrottle(t)}
          onChaserSteering={(s) => engineRef.current?.setChaserSteering(s)}
          onChaserSnapToRoad={() => engineRef.current?.snapChaserToRoad()}
          weather={weather}
          telemetry={telemetry}
          isMuted={isMuted}
          gyroEnabled={gyroEnabled}
          firstPersonZoom={firstPersonZoom}
          surveyReport={surveyReport}
          onDismissSurvey={() => setSurveyReport(null)}
          onChangeFirstPersonZoom={(z) => {
            setFirstPersonZoom(z);
            engineRef.current?.setFirstPersonZoom(z);
          }}
          onToggleGyro={() => void handleEnableGyro(!gyroEnabled)}
          onRecalibrateGyro={() => gyroRef.current?.recalibrate()}
          onToggleMute={handleToggleMute}
          isDrawerOpen={isMenuOpen}
          onOpenDrawer={() => setIsMenuOpen((prev) => !prev)}
          onOpenStormTab={() => {
            setDrawerTab('storm');
            setIsMenuOpen(true);
          }}
          onDeployProbe={handleDeployProbe}
          onSnapPhoto={handleSnapPhoto}
          xrStatus={xrStatus}
          onPlaceXrTabletop={() => engineRef.current?.placeTabletopAtReticle()}
          onRepositionXrTabletop={() => engineRef.current?.repositionXrTabletop()}
          onToggleXrLifeSize={() => void handleToggleXrLifeSize()}
          onExitXr={() => void engineRef.current?.exitXrMode()}
        />
      )}
    </div>
  );
}

export default App;
