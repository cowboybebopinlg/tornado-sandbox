/**
 * @fileoverview Mobile-First Mapping, Science Learning & Arcade Storm Chaser Driving UI.
 *
 * Dual-Mode Architecture:
 * 1. **Exploration & Learning Mode (Default 3D Map View)**:
 *    - Slim bottom playback & mode dock with 5 clear tabs (`Storms`, `Chase Game`, `Learn & Cone`,
 *      `Tornado Lab`, `Map & Radar`).
 *    - Single-purpose bottom sheet card that never overlaps the top HUD or right-hand map FABs.
 * 2. **Arcade Storm Chaser Driving Mode (`isChaserMode === true`)**:
 *    - Transforms the bottom of the screen into a dual-thumb **Driving Game Controller**:
 *      - **Left Thumb Zone**: Large tactile `◀ LEFT` and `RIGHT ▶` steering wheel buttons.
 *      - **Center Digital Dash Console**: Live MPH speedometer, Highway vs. Off-Road surface indicator,
 *        1-tap `Snap to Road`, `1st-Person Dash / 3rd-Person Truck` camera switcher, and `Lock View on Tornado`.
 *      - **Right Thumb Zone**: Tactile `BRAKE / REV` and `GAS PEDAL` driving pedals!
 */

import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Camera,
  Car,
  Compass,
  Crosshair,
  Eye,
  Flame,
  Gauge,
  Globe,
  Hand,
  Layers,
  Map,
  Pause,
  Play,
  Radar,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { EF_SCALE_GUIDE } from '../data/historicalTornadoes';
import type { XrStatus } from '../engine/SceneManager';
import { GeoProjection } from '../services/GeoProjection';
import type {
  BiomeType,
  ChaserCameraView,
  DamageSurveyReport,
  HistoricalTornado,
  LiveTelemetry,
  MapBasemapStyle,
  TerrainSettings,
  WeatherOverlayMode,
  WeatherSettings,
} from '../types/sandbox';
import { MaterialSlider } from './MaterialSlider';
import { TopTelemetryHud } from './TopTelemetryHud';
import { VirtualThumbstick } from './VirtualThumbstick';

interface Props {
  selectedTornado: HistoricalTornado;
  progress: number;
  onSeekProgress: (val: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  isSandbox: boolean;
  onToggleSandbox: () => void;
  isChaserMode: boolean;
  onToggleChaserMode: () => void;
  isFirstPersonMode: boolean;
  isPlacingFirstPerson: boolean;
  onToggleFirstPersonMode: () => void;
  onCancelPlaceFirstPerson: () => void;
  onRelocateFirstPerson: () => void;
  chaserCameraView: ChaserCameraView;
  onChangeChaserCameraView: (view: ChaserCameraView) => void;
  chaserAutoLook: boolean;
  onToggleChaserAutoLook: () => void;
  onChaserThrottle: (throttle: number) => void;
  onChaserSteering: (steer: number) => void;
  onChaserSnapToRoad: () => void;
  onRecenterCamera: () => void;
  weather: WeatherSettings;
  onChangeWeather: (w: WeatherSettings) => void;
  terrain: TerrainSettings;
  onChangeTerrain: (t: TerrainSettings) => void;
  overlayMode: WeatherOverlayMode;
  onChangeOverlay: (mode: WeatherOverlayMode) => void;
  telemetry: LiveTelemetry;
  onResetTown: () => void;
  isMuted: boolean;
  photoCount: number;
  missionCount: number;
  gyroEnabled: boolean;
  firstPersonZoom: 1 | 3 | 6;
  surveyReport: DamageSurveyReport | null;
  onDismissSurvey: () => void;
  onChangeFirstPersonZoom: (zoom: 1 | 3 | 6) => void;
  onToggleGyro: () => void;
  onRecalibrateGyro: () => void;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onOpenScrapbook: () => void;
  onOpenMissions: () => void;
  onDeployProbe: () => void;
  onSnapPhoto: () => void;
  xrStatus: XrStatus;
  onToggleXrTabletop: () => void;
  onPlaceXrTabletop: () => void;
  onRepositionXrTabletop: () => void;
  onToggleXrLifeSize: () => void;
  onExitXr: () => void;
}

type ActivePanel = 'none' | 'learn' | 'lab' | 'layers';

const MAP_STYLE_ORDER: MapBasemapStyle[] = [
  'osm-standard',
  'esri-satellite',
  'carto-dark',
  'biome-procedural',
];

const OVERLAY_ORDER: WeatherOverlayMode[] = [
  'none',
  'noaa-nexrad',
  'radar',
  'velocity',
  'wind',
  'swath',
  'debris',
];

export const ControlDrawer: React.FC<Props> = ({
  selectedTornado,
  progress,
  onSeekProgress,
  isPlaying,
  onTogglePlay,
  isSandbox,
  onToggleSandbox,
  isChaserMode,
  onToggleChaserMode,
  isFirstPersonMode,
  isPlacingFirstPerson,
  onToggleFirstPersonMode,
  onCancelPlaceFirstPerson,
  onRelocateFirstPerson,
  chaserCameraView,
  onChangeChaserCameraView,
  chaserAutoLook,
  onToggleChaserAutoLook,
  onChaserThrottle,
  onChaserSteering,
  onChaserSnapToRoad,
  onRecenterCamera,
  weather,
  onChangeWeather,
  terrain,
  onChangeTerrain,
  overlayMode,
  onChangeOverlay,
  telemetry,
  onResetTown,
  isMuted,
  photoCount,
  missionCount,
  gyroEnabled,
  firstPersonZoom,
  surveyReport,
  onDismissSurvey,
  onChangeFirstPersonZoom,
  onToggleGyro,
  onRecalibrateGyro,
  onToggleMute,
  onOpenMenu,
  onOpenScrapbook,
  onOpenMissions,
  onDeployProbe,
  onSnapPhoto,
  xrStatus,
  onToggleXrTabletop,
  onPlaceXrTabletop,
  onRepositionXrTabletop,
  onToggleXrLifeSize,
  onExitXr,
}) => {
  const [openPanel, setOpenPanel] = useState<ActivePanel>('none');

  const efMeta = EF_SCALE_GUIDE[weather.efScale] ?? EF_SCALE_GUIDE[3];
  const activeChaserView = telemetry.chaser.active
    ? telemetry.chaser.cameraView
    : chaserCameraView;

  const togglePanel = (panel: ActivePanel) => {
    setOpenPanel((prev) => (prev === panel ? 'none' : panel));
  };

  const handleCycleMapStyle = () => {
    const idx = MAP_STYLE_ORDER.indexOf(terrain.mapStyle);
    const next = MAP_STYLE_ORDER[(idx + 1) % MAP_STYLE_ORDER.length];
    onChangeTerrain({ ...terrain, mapStyle: next });
  };

  const handleCycleOverlay = () => {
    const idx = OVERLAY_ORDER.indexOf(overlayMode);
    const next = OVERLAY_ORDER[(idx + 1) % OVERLAY_ORDER.length];
    onChangeOverlay(next);
  };

  return (
    <>
      {/* 0. FIRST-PERSON PICKUP WINDSHIELD COCKPIT OVERLAY (Subtle A-Pillar Vignette Only) */}
      {isChaserMode && !isFirstPersonMode && activeChaserView === 'dash' && (
        <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
          <div className="absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-slate-950/75 to-transparent sm:w-8" />
          <div className="absolute inset-y-0 right-0 w-3 bg-gradient-to-l from-slate-950/75 to-transparent sm:w-8" />
        </div>
      )}

      {/* 0b. DEDICATED FIRST-PERSON GYRO & STORM PHOTOGRAPHER MODE (Ultra-Clean Viewfinder) */}
      {isFirstPersonMode && (
        <div className="pointer-events-none fixed inset-0 z-30">
          {/* Subtle Viewfinder Corner Brackets */}
          <div className="pointer-events-none fixed inset-5 sm:inset-8">
            <div className="absolute top-0 left-0 h-5 w-5 border-t-2 border-l-2 border-white/35" />
            <div className="absolute top-0 right-0 h-5 w-5 border-t-2 border-r-2 border-white/35" />
            <div className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-white/35" />
            <div className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-white/35" />
          </div>

          {/* Minimal Top Bar: Clear Exit Pill on Left + Compact Location + Gyro/Relocate on Right */}
          <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={onToggleFirstPersonMode}
                className="flex items-center gap-1.5 rounded-full border border-white/20 bg-slate-950/85 px-3.5 py-2 text-xs font-black text-white shadow-lg backdrop-blur-md hover:bg-slate-900 active:scale-95"
              >
                <ArrowLeft className="h-4 w-4 text-sky-400" />
                <span>Exit</span>
              </button>

              <div className="hidden items-center gap-2 rounded-full border border-white/15 bg-slate-950/75 px-3 py-1.5 text-[11px] font-black text-white backdrop-blur-md sm:flex">
                <span className="truncate">{selectedTornado.name}</span>
                <span className="text-sky-300">
                  {telemetry.chaser.distanceToTornadoMiles} mi
                </span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                onClick={onRelocateFirstPerson}
                className="flex items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/80 px-3 py-2 text-xs font-black text-sky-300 backdrop-blur-md active:scale-95"
                title="Pick a new spot on the 3D map"
              >
                📍 Move
              </button>
              <button
                onClick={onToggleGyro}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-black backdrop-blur-md transition active:scale-95 ${
                  gyroEnabled
                    ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                    : 'border-white/15 bg-slate-950/80 text-slate-200'
                }`}
              >
                🧭 {gyroEnabled ? 'Gyro' : 'Drag'}
              </button>
              {gyroEnabled && (
                <button
                  onClick={onRecalibrateGyro}
                  className="rounded-full border border-sky-400/40 bg-slate-950/80 px-3 py-2 text-xs font-bold text-sky-300 backdrop-blur-md active:scale-95"
                >
                  Zero
                </button>
              )}
              <button
                onClick={onToggleXrLifeSize}
                title={
                  xrStatus.activeMode === 'life-size'
                    ? 'Exit Life-Size AR'
                    : 'View Life-Size 1:1 Storm in AR'
                }
                className={`flex items-center gap-1 rounded-full border px-3 py-2 text-xs font-black backdrop-blur-md transition active:scale-95 ${
                  xrStatus.activeMode === 'life-size'
                    ? 'border-cyan-400 bg-cyan-500/30 text-cyan-200'
                    : 'border-white/15 bg-slate-950/80 text-cyan-300'
                }`}
              >
                🥽 {xrStatus.activeMode === 'life-size' ? 'Exit AR' : 'AR 1:1'}
              </button>
            </div>
          </div>

          {/* 1st-Person AR Ground-Plane Selection Pill */}
          {xrStatus.activeMode === 'life-size' && (
            <div className="pointer-events-auto fixed top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-cyan-400/50 bg-slate-950/88 px-3.5 py-2 text-[11px] font-black text-white shadow-2xl backdrop-blur-xl">
              <span className="text-cyan-300">
                {xrStatus.isPlaced
                  ? '1:1 AR Anchored'
                  : 'Point at ground & tap Place'}
              </span>
              {!xrStatus.isPlaced ? (
                <button
                  onClick={onPlaceXrTabletop}
                  className="rounded-full bg-emerald-400 px-2.5 py-1 text-[10px] font-black text-slate-950 active:scale-95"
                >
                  Place
                </button>
              ) : (
                <button
                  onClick={onRepositionXrTabletop}
                  className="rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-black text-cyan-200 active:scale-95"
                >
                  Re-Anchor
                </button>
              )}
              <button
                onClick={onExitXr}
                className="rounded-full bg-rose-500/20 px-2.5 py-1 text-[10px] font-black text-rose-300 active:scale-95"
              >
                Exit AR
              </button>
            </div>
          )}

          {/* Minimal Bottom Optical Zoom (1x/3x/6x) & Shutter */}
          <div className="pointer-events-auto absolute inset-x-0 bottom-5 flex flex-col items-center gap-2.5">
            <div className="flex items-center gap-1 rounded-full border border-white/15 bg-slate-950/80 p-1 backdrop-blur-md">
              {([1, 3, 6] as const).map((z) => (
                <button
                  key={z}
                  onClick={() => onChangeFirstPersonZoom(z)}
                  className={`rounded-full px-3 py-1 text-xs font-black transition ${
                    firstPersonZoom === z
                      ? 'bg-amber-400 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {z}x
                </button>
              ))}
            </div>

            <button
              onClick={onSnapPhoto}
              className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white bg-rose-500 text-white shadow-[0_0_28px_rgba(244,63,94,0.65)] transition hover:scale-105 active:scale-90"
              title="Snap First-Person Storm Photo"
            >
              <Camera className="h-7 w-7" />
            </button>
          </div>
        </div>
      )}

      {/* 0c. MAP TAP-TO-PLACE BANNER FOR FIRST-PERSON ENTRY */}
      {isPlacingFirstPerson && !isFirstPersonMode && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border-2 border-fuchsia-400 bg-slate-950/95 px-4 py-2.5 text-xs font-black text-white shadow-[0_0_30px_rgba(232,121,249,0.5)] backdrop-blur-xl">
            <span className="text-fuchsia-300">
              📍 Tap anywhere on the 3D map to drop into First-Person Mode!
            </span>
            <button
              onClick={onCancelPlaceFirstPerson}
              className="rounded-xl bg-slate-800 px-3 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-700 active:scale-95"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* 0d. WINDSHIELD RAIN STREAKS OVERLAY (Inside Precipitation Core in Dash / 1st-Person) */}
      {(isChaserMode || isFirstPersonMode) &&
        weather.rainIntensity > 0.25 &&
        telemetry.chaser.distanceToTornadoMiles < 1.1 && (
          <div
            className="pointer-events-none fixed inset-0 z-10 opacity-30"
            style={{
              backgroundImage:
                'repeating-linear-gradient(108deg, transparent 0px, transparent 28px, rgba(186,230,253,0.28) 29px, transparent 31px)',
              backgroundSize: '90px 140px',
            }}
          />
        )}

      {/* 0e. NWS POST-STORM EF DAMAGE SURVEY CARD (When tapping damaged rubble in Map Mode) */}
      {surveyReport && !isChaserMode && !isFirstPersonMode && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-30 flex justify-center px-4">
          <div className="pointer-events-auto flex w-full max-w-md items-start justify-between gap-3 rounded-2xl border border-amber-400/50 bg-slate-950/95 p-3.5 text-xs shadow-2xl backdrop-blur-xl">
            <div>
              <div className="flex items-center gap-2 font-black text-amber-300">
                <span>📋 NWS DAMAGE SURVEY • EF{surveyReport.efRating}</span>
                <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] text-amber-200">
                  ~{surveyReport.estimatedWindMph} MPH
                </span>
              </div>
              <div className="mt-1 font-extrabold text-white">
                {surveyReport.damageIndicator}
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                {surveyReport.degreeOfDamage}
              </p>
            </div>
            <button
              onClick={onDismissSurvey}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
              aria-label="Close Damage Survey"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* 1. TOP MAPPING HEADER & RIGHT-EDGE FLOATING MAP ACTION BUTTONS (Hidden in First-Person Mode) */}
      {!isFirstPersonMode && (
        <TopTelemetryHud
          selectedTornado={selectedTornado}
          isSandbox={isSandbox}
          isChaserMode={isChaserMode}
          efScale={weather.efScale}
          telemetry={telemetry}
          mapStyle={terrain.mapStyle}
          overlayMode={overlayMode}
          isMuted={isMuted}
          photoCount={photoCount}
          missionCount={missionCount}
          onToggleMute={onToggleMute}
          onOpenMenu={onOpenMenu}
          onOpenScrapbook={onOpenScrapbook}
          onOpenMissions={onOpenMissions}
          onRecenterCamera={onRecenterCamera}
          onCycleMapStyle={handleCycleMapStyle}
          onCycleOverlay={handleCycleOverlay}
          onResetTown={onResetTown}
          xrStatus={xrStatus}
          onToggleXrTabletop={onToggleXrTabletop}
          onPlaceXrTabletop={onPlaceXrTabletop}
          onRepositionXrTabletop={onRepositionXrTabletop}
          onExitXr={onExitXr}
        />
      )}

      {/* =====================================================================
          MODE A: STREAMLINED ARCADE STORM CHASER DRIVING HUD
         ===================================================================== */}
      {isChaserMode && !isFirstPersonMode && (
        <>
          {/* Minimal Top Driving Bar (Replaces Overhead Map Header & Right FABs) */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-1.5 p-2 sm:gap-2 sm:p-4">
            <div className="pointer-events-auto flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-white/15 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-black text-white backdrop-blur-md sm:flex-initial sm:px-3">
              <span
                className={`truncate ${
                  telemetry.chaser.isAirborneInVortex
                    ? 'text-fuchsia-300'
                    : telemetry.chaser.onRoad
                    ? 'text-emerald-300'
                    : 'text-amber-300'
                }`}
              >
                {telemetry.chaser.isAirborneInVortex
                  ? `🌪️ ${telemetry.chaser.altitudeFeetAGL} ft`
                  : `${telemetry.chaser.onRoad ? '🛣️' : '🌾'} ${
                      telemetry.chaser.roadName
                    }`}
              </span>
              <span className="shrink-0 text-slate-500">•</span>
              <span className="shrink-0 text-sky-300">
                {telemetry.chaser.distanceToTornadoMiles} mi
              </span>
            </div>

            <div className="pointer-events-auto flex shrink-0 items-center gap-1 sm:gap-1.5">
              {/* Dash vs Truck Toggle */}
              <div className="flex rounded-full border border-white/15 bg-slate-950/80 p-0.5 backdrop-blur-md">
                <button
                  onClick={() => onChangeChaserCameraView('dash')}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black transition ${
                    activeChaserView === 'dash'
                      ? 'bg-sky-400 text-slate-950'
                      : 'text-slate-300'
                  }`}
                >
                  <Eye className="h-3 w-3" />
                  Dash
                </button>
                <button
                  onClick={() => onChangeChaserCameraView('chase')}
                  className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black transition ${
                    activeChaserView === 'chase'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300'
                  }`}
                >
                  <Camera className="h-3 w-3" />
                  Truck
                </button>
              </div>

              <button
                onClick={onToggleChaserAutoLook}
                className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition ${
                  chaserAutoLook
                    ? 'border-sky-400 bg-sky-500/25 text-sky-300'
                    : 'border-white/15 bg-slate-950/80 text-slate-300'
                }`}
                title="Lock View on Tornado"
              >
                <Crosshair className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={onToggleMute}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-slate-950/80 text-slate-200 backdrop-blur-md"
                title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {isMuted ? (
                  <VolumeX className="h-3.5 w-3.5 text-slate-400" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-emerald-300" />
                )}
              </button>

              <button
                onClick={onToggleChaserMode}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-rose-400/40 bg-slate-950/85 text-rose-300 backdrop-blur-md active:scale-95"
                title="Exit Drive Truck"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center p-2.5 sm:p-4">
            {/* Single Context Alert Banner (Airborne OR Probe Intercept OR Danger Zone) */}
            {telemetry.chaser.isAirborneInVortex ? (
              <div className="pointer-events-auto mb-2 flex items-center gap-2 rounded-full border border-fuchsia-300 bg-fuchsia-700/90 px-3.5 py-1.5 text-[11px] font-black text-white shadow-xl">
                <Wind className="h-3.5 w-3.5 animate-spin" />
                <span>AIRBORNE {telemetry.chaser.altitudeFeetAGL} FT!</span>
                <button
                  onClick={onChaserSnapToRoad}
                  className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-black text-slate-950"
                >
                  Land (R)
                </button>
              </div>
            ) : telemetry.probe.intercepted ? (
              <div className="pointer-events-auto mb-2 flex items-center gap-2 rounded-full border border-emerald-300/60 bg-emerald-950/90 px-3.5 py-1 text-[11px] font-black text-emerald-200 shadow-xl">
                <span>
                  🏆 PROBE HIT: {telemetry.probe.peakProbeWindMph} MPH •{' '}
                  {telemetry.probe.lowestProbePressureMb} mb
                </span>
              </div>
            ) : (
              telemetry.chaser.inDangerZone && (
                <div className="mb-2 flex animate-pulse items-center gap-1.5 rounded-full border border-rose-400 bg-rose-600/90 px-3.5 py-1 text-[11px] font-black text-white shadow-xl">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>
                    DANGER ZONE ({telemetry.chaser.distanceToTornadoMiles} MI)
                  </span>
                </div>
              )
            )}

            {/* Compact Steering Thumbstick + Separate Brake/Gas Pedals */}
            <div className="pointer-events-auto doppler-drawer flex w-full max-w-xl items-center justify-between gap-1.5 rounded-xl px-2.5 py-2 sm:gap-2 sm:px-4 sm:py-2.5">
              {/* LEFT THUMBSTICK: Proportional Steering */}
              <div className="shrink-0">
                <VirtualThumbstick
                  axis="x"
                  label="Steer"
                  accentColor="sky"
                  onChange={(x) => onChaserSteering(-x)}
                />
              </div>

              {/* CENTER: Speedometer + Bearing Compass + Probe/Snap Pills */}
              <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5">
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                  <div className="flex items-baseline gap-1">
                    <span className="rounded bg-slate-800 px-1 py-0.5 font-mono text-[10px] font-black text-sky-300">
                      {telemetry.chaser.gearLabel}
                    </span>
                    <span className="font-mono text-xl font-black tabular-nums text-white sm:text-2xl">
                      {telemetry.chaser.vehicleSpeedMph}
                    </span>
                    <span className="text-[9px] font-black text-amber-400 sm:text-[10px]">
                      MPH
                    </span>
                  </div>
                  <div
                    className={`flex items-center gap-0.5 rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      telemetry.chaser.inDangerZone
                        ? 'border-red-500/70 bg-red-500/20 text-red-200'
                        : 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                    }`}
                    title="Bearing & Distance to Tornado"
                  >
                    <span
                      className="inline-block transition-transform duration-100"
                      style={{
                        transform: `rotate(${telemetry.chaser.bearingToTornadoDeg ?? 0}deg)`,
                      }}
                    >
                      ▲
                    </span>
                    <span className="tabular-nums">
                      {telemetry.chaser.distanceToTornadoMiles}mi
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1 sm:gap-1.5">
                  <button
                    onClick={onDeployProbe}
                    className="rounded-lg bg-orange-500/20 px-2 py-1 text-[10px] font-black text-orange-300 ring-1 ring-orange-400/40 active:scale-95 sm:px-2.5"
                    title="Drop Weather Probe"
                  >
                    📡 Probe
                  </button>
                  <button
                    onClick={onSnapPhoto}
                    className="rounded-lg bg-fuchsia-500/20 px-2 py-1 text-[10px] font-black text-fuchsia-200 ring-1 ring-fuchsia-400/40 active:scale-95 sm:px-2.5"
                    title="Snap Photo"
                  >
                    📸
                  </button>
                  {!telemetry.chaser.onRoad && (
                    <button
                      onClick={onChaserSnapToRoad}
                      className="rounded-lg bg-sky-400 px-2 py-1 text-[10px] font-black text-slate-950 active:scale-95 sm:px-2.5"
                    >
                      Road
                    </button>
                  )}
                </div>
              </div>

              {/* RIGHT PEDALS: Separate Brake / Reverse & Gas Buttons */}
              <div className="flex shrink-0 items-center gap-1.5 select-none touch-none sm:gap-2">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    onChaserThrottle(-1);
                  }}
                  onPointerUp={() => onChaserThrottle(0)}
                  onPointerCancel={() => onChaserThrottle(0)}
                  className="flex h-16 w-12 flex-col items-center justify-center gap-0.5 rounded-lg border border-red-500/60 bg-red-950/75 text-red-200 shadow-inner transition active:scale-95 active:bg-red-600 active:text-white sm:h-20 sm:w-16 sm:gap-1"
                  aria-label="Brake or Reverse"
                >
                  <span className="font-mono text-xs font-black tracking-wider">
                    BRK
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-red-300/90">
                    Rev
                  </span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    onChaserThrottle(1);
                  }}
                  onPointerUp={() => onChaserThrottle(0)}
                  onPointerCancel={() => onChaserThrottle(0)}
                  className="flex h-16 w-12 flex-col items-center justify-center gap-0.5 rounded-lg border border-emerald-400/70 bg-emerald-950/80 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.2)] transition active:scale-95 active:bg-emerald-500 active:text-slate-950 sm:h-20 sm:w-16 sm:gap-1"
                  aria-label="Gas Throttle"
                >
                  <span className="font-mono text-xs font-black tracking-wider">
                    GAS
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-300/90">
                    Drive
                  </span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* =====================================================================
          MODE B: CLEAN 3D MAP & LEARNING DOCK (When in Overhead 3D Map Mode)
         ===================================================================== */}
      {!isChaserMode && !isFirstPersonMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center p-2.5 sm:p-4">
          {/* On-Demand Learning / Lab / Map Layers Bottom Sheet */}
          {openPanel !== 'none' && (
            <div className="pointer-events-auto doppler-panel doppler-scrollbar mb-2.5 max-h-[48dvh] w-full max-w-xl overflow-y-auto rounded-xl p-4">
              <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-xs font-black uppercase tracking-wider text-sky-300">
                  {openPanel === 'learn' &&
                    `Science & Cone Lifespan • ${selectedTornado.name}`}
                  {openPanel === 'lab' && 'Tornado Power Lab (EF0 – EF5)'}
                  {openPanel === 'layers' && 'Map, Radar & 3D GIS Layers'}
                </span>
                <button
                  onClick={() => setOpenPanel('none')}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
                  aria-label="Close panel"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* PANEL 1: SCIENCE LEARNING & CONE LIFESPAN PROFILE */}
              {openPanel === 'learn' && (
                <div className="space-y-3 text-xs">
                  {/* Visual Cone Width Lifespan Bar Chart */}
                  <div className="rounded-2xl border border-sky-400/25 bg-slate-950/90 p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[11px] font-black text-sky-300">
                        📐 Cone Width Lifespan (Touchdown → Peak → Rope-Out)
                      </span>
                      <button
                        onClick={() =>
                          onChangeTerrain({
                            ...terrain,
                            showConeLifespanSwath:
                              !terrain.showConeLifespanSwath,
                          })
                        }
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-black transition ${
                          terrain.showConeLifespanSwath
                            ? 'bg-sky-400 text-slate-950'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {terrain.showConeLifespanSwath
                          ? '3D Swath: ON'
                          : '3D Swath: OFF'}
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-5">
                      {selectedTornado.path.map((wp, idx) => {
                        const wYards =
                          wp.widthYardsAtPoint ??
                          Math.round(
                            selectedTornado.widthYards *
                              (wp.intensityScale ?? 0.8)
                          );
                        const pct = Math.max(
                          18,
                          Math.min(100, Math.round((wYards / 4600) * 100))
                        );
                        const isCurrent =
                          telemetry.nearestLandmark === wp.landmark;
                        return (
                          <div
                            key={idx}
                            className={`flex flex-col items-center rounded-xl p-1.5 text-center ${
                              isCurrent
                                ? 'bg-sky-500/20 ring-1 ring-sky-400'
                                : 'bg-slate-900'
                            }`}
                          >
                            <div className="flex h-8 w-full items-center justify-center">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-6 rounded-b-lg rounded-t-sm bg-gradient-to-b from-sky-400 via-amber-400 to-rose-500"
                              />
                            </div>
                            <span className="mt-1 text-[11px] font-black text-white">
                              {wYards} yd
                            </span>
                            <span className="w-full truncate text-[9px] text-slate-400">
                              {wp.landmark?.split('(')[0] ?? `Pt ${idx + 1}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <p className="leading-relaxed text-slate-200">
                    {selectedTornado.summary}
                  </p>
                  <div className="rounded-xl bg-sky-950/60 p-2.5 text-sky-200">
                    <span className="font-black text-sky-300">
                      DID YOU KNOW?{' '}
                    </span>
                    {selectedTornado.funFact}
                  </div>
                </div>
              )}

              {/* PANEL 2: TORNADO POWER LAB (EF0-EF5 & SLIDERS) */}
              {openPanel === 'lab' && (
                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="font-bold text-white">
                        {efMeta.label}
                      </span>
                      <span className="font-bold text-amber-300">
                        {efMeta.mph}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {EF_SCALE_GUIDE.map((item) => {
                        const selected = weather.efScale === item.ef;
                        return (
                          <button
                            key={item.ef}
                            onClick={() =>
                              onChangeWeather({ ...weather, efScale: item.ef })
                            }
                            className={`flex h-10 items-center justify-center rounded-xl text-xs font-black transition active:scale-95 ${
                              selected
                                ? `bg-gradient-to-br ${item.color} text-slate-950 shadow ring-2 ring-white`
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            EF{item.ef}
                          </button>
                        );
                      })}
                    </div>
                    <p className="mt-1.5 text-[11px] font-semibold text-sky-300">
                      {efMeta.kidEffect}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <MaterialSlider
                      label="Funnel Width"
                      valueLabel={`${weather.funnelWidth.toFixed(1)}x`}
                      min={0.5}
                      max={3.0}
                      step={0.1}
                      value={weather.funnelWidth}
                      onChange={(v) =>
                        onChangeWeather({ ...weather, funnelWidth: v })
                      }
                    />
                    <MaterialSlider
                      label="Track Speed"
                      valueLabel={`${weather.forwardSpeed.toFixed(1)}x`}
                      min={0}
                      max={2.5}
                      step={0.1}
                      value={weather.forwardSpeed}
                      onChange={(v) =>
                        onChangeWeather({ ...weather, forwardSpeed: v })
                      }
                    />
                    <MaterialSlider
                      label="Rope Tilt"
                      valueLabel={`${Math.round(weather.windShear * 100)}%`}
                      min={0}
                      max={1}
                      step={0.05}
                      value={weather.windShear}
                      onChange={(v) =>
                        onChangeWeather({ ...weather, windShear: v })
                      }
                    />
                    <MaterialSlider
                      label="Sky Brightness"
                      valueLabel={
                        weather.timeOfDay < 0.3
                          ? 'Night'
                          : weather.timeOfDay < 0.65
                          ? 'Dusk'
                          : 'Day'
                      }
                      min={0}
                      max={1}
                      step={0.05}
                      value={weather.timeOfDay}
                      onChange={(v) =>
                        onChangeWeather({ ...weather, timeOfDay: v })
                      }
                    />
                  </div>
                </div>
              )}

              {/* PANEL 3: UNIFIED MAPPING, RADAR & 3D GIS LAYERS */}
              {openPanel === 'layers' && (
                <div className="space-y-3">
                  {/* Section 1: Weather Radar Overlay */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-300">
                      <span>
                        📡 Weather Radar ({selectedTornado.nexrad.stationId} •{' '}
                        {telemetry.activeRadarUtc})
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                      {(
                        [
                          { id: 'none', label: '🌪️ Clean 3D', icon: Compass },
                          {
                            id: 'noaa-nexrad',
                            label: `📡 NOAA NEXRAD`,
                            icon: Radar,
                          },
                          {
                            id: 'radar',
                            label: '🌀 Hook Scanner',
                            icon: Radar,
                          },
                          {
                            id: 'velocity',
                            label: '🟢🔴 Velocity',
                            icon: Radar,
                          },
                          { id: 'wind', label: '💨 Wind Arrows', icon: Wind },
                          { id: 'swath', label: '🔥 Damage Map', icon: Flame },
                          {
                            id: 'debris',
                            label: '🎯 Debris Rings',
                            icon: Layers,
                          },
                        ] as const
                      ).map(({ id, label }) => (
                        <button
                          key={id}
                          onClick={() => onChangeOverlay(id)}
                          className={`rounded-xl border px-2.5 py-2 text-left text-xs font-extrabold transition ${
                            overlayMode === id
                              ? 'border-sky-300 bg-sky-400 text-slate-950 shadow'
                              : 'border-white/10 bg-slate-800 text-slate-200'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Section 2: 3D Ground Basemap */}
                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-300">
                      <span className="flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5 text-sky-400" />
                        Ground Cartography ({telemetry.elevationFeet} ft ASL)
                      </span>
                      <span className="font-mono text-[10px] text-emerald-300">
                        {GeoProjection.formatGps(
                          telemetry.currentLat,
                          telemetry.currentLon
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {(
                        [
                          { id: 'osm-standard', label: '🗺️ Street Map' },
                          { id: 'esri-satellite', label: '🛰️ Satellite' },
                          { id: 'carto-dark', label: '🌙 Dark Radar' },
                          { id: 'biome-procedural', label: '🌲 3D Colors' },
                        ] as { id: MapBasemapStyle; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          onClick={() =>
                            onChangeTerrain({ ...terrain, mapStyle: m.id })
                          }
                          className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                            terrain.mapStyle === m.id
                              ? 'border-sky-300 bg-sky-400 text-slate-950'
                              : 'border-white/10 bg-slate-800 text-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Section 3: 3D GIS Toggles & Building Biomes */}
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      onClick={() =>
                        onChangeTerrain({
                          ...terrain,
                          showConeLifespanSwath: !terrain.showConeLifespanSwath,
                        })
                      }
                      className={`flex-1 rounded-xl py-1.5 text-[11px] font-black transition ${
                        terrain.showConeLifespanSwath
                          ? 'bg-sky-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {terrain.showConeLifespanSwath
                        ? '📐 Cone Swath: ON'
                        : '📐 Cone Swath: OFF'}
                    </button>
                    <button
                      onClick={() =>
                        onChangeTerrain({
                          ...terrain,
                          show3DRoads: !terrain.show3DRoads,
                        })
                      }
                      className={`flex-1 rounded-xl py-1.5 text-[11px] font-black transition ${
                        terrain.show3DRoads
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {terrain.show3DRoads
                        ? '🛣️ 3D Roads: ON'
                        : '🛣️ 3D Roads: OFF'}
                    </button>
                    <button
                      onClick={() =>
                        onChangeTerrain({
                          ...terrain,
                          useRealElevation: !terrain.useRealElevation,
                        })
                      }
                      className={`flex-1 rounded-xl py-1.5 text-[11px] font-black transition ${
                        terrain.useRealElevation
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {terrain.useRealElevation
                        ? '⛰️ USGS DEM: ON'
                        : '⛰️ USGS DEM: OFF'}
                    </button>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'town', label: '🏘️ Town' },
                        { id: 'plains', label: '🚜 Farms' },
                        { id: 'hills', label: '⛰️ Hills' },
                        { id: 'valley', label: '🏞️ Valley' },
                      ] as { id: BiomeType; label: string }[]
                    ).map((b) => (
                      <button
                        key={b.id}
                        onClick={() =>
                          onChangeTerrain({ ...terrain, biome: b.id })
                        }
                        className={`rounded-xl border py-1.5 text-xs font-extrabold transition ${
                          terrain.biome === b.id
                            ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                            : 'border-white/10 bg-slate-800 text-slate-200'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SLIM PERMANENT BOTTOM DOCK: Playback Scrubber + 5 Ergonomic Mobile Destinations */}
          <div className="pointer-events-auto doppler-drawer flex w-full max-w-xl flex-col gap-2 rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              {!isSandbox ? (
                <>
                  <button
                    onClick={onTogglePlay}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-400 text-slate-950 shadow active:scale-95"
                    aria-label="Play or Pause"
                  >
                    {isPlaying ? (
                      <Pause className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                  </button>

                  <div className="flex flex-1 flex-col">
                    <div className="mb-0.5 flex items-center justify-between text-[10px] font-bold text-slate-300">
                      <span>
                        Cone:{' '}
                        <strong className="text-sky-300">
                          {telemetry.funnelWidthYards} yds
                        </strong>
                      </span>
                      <span className="text-slate-400">
                        {Math.round(progress * 100)}% •{' '}
                        {selectedTornado.lengthMiles} mi
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.005}
                      value={progress}
                      onChange={(e) =>
                        onSeekProgress(parseFloat(e.target.value))
                      }
                      className="h-2 w-full cursor-pointer accent-sky-400"
                    />
                  </div>
                </>
              ) : (
                <div className="flex flex-1 items-center gap-2 px-1 text-xs font-bold text-emerald-300">
                  <Hand className="h-4 w-4 shrink-0" />
                  <span>Drag anywhere on the 3D map to steer the tornado!</span>
                </div>
              )}

              <button
                onClick={onToggleSandbox}
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-black transition active:scale-95 ${
                  isSandbox
                    ? 'bg-emerald-400 text-slate-950 shadow'
                    : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                {isSandbox ? 'Track Mode' : 'Steer'}
              </button>
            </div>

            {/* 5 Clean Mobile Navigation Pills (Storm selector is in Top Header Pill) */}
            <div className="grid grid-cols-5 gap-1.5 border-t border-white/10 pt-2">
              <DockButton
                icon={Car}
                label="Storm Chaser"
                active={isChaserMode}
                highlight
                onClick={() => {
                  setOpenPanel('none');
                  onToggleChaserMode();
                }}
              />
              <DockButton
                icon={Compass}
                label="1st-Person"
                active={isFirstPersonMode}
                onClick={() => {
                  setOpenPanel('none');
                  onToggleFirstPersonMode();
                }}
              />
              <DockButton
                icon={BookOpen}
                label="Learn"
                active={openPanel === 'learn'}
                onClick={() => togglePanel('learn')}
              />
              <DockButton
                icon={Gauge}
                label="Power Lab"
                active={openPanel === 'lab'}
                onClick={() => togglePanel('lab')}
              />
              <DockButton
                icon={Map}
                label="Map & Radar"
                active={openPanel === 'layers'}
                onClick={() => togglePanel('layers')}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const DockButton: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
  highlight?: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, active, highlight, onClick }) => (
  <button
    onClick={onClick}
    className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 transition active:scale-95 ${
      active
        ? highlight
          ? 'border border-amber-300/70 bg-amber-500 text-slate-950 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
          : 'border border-sky-300/70 bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(14,165,233,0.3)]'
        : highlight
        ? 'border border-amber-500/35 bg-amber-500/12 text-amber-300 hover:bg-amber-500/20'
        : 'border border-transparent text-slate-300 hover:border-slate-700/70 hover:bg-slate-800/70'
    }`}
  >
    <Icon className="h-4 w-4" />
    <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
  </button>
);
