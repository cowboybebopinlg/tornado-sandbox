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
  Box,
  Camera,
  Car,
  Compass,
  Crosshair,
  Hand,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import {
  CHASER_VEHICLES,
  getChaserVehicleById,
  type ChaserVehicleId,
} from '../data/chaserVehicles';
import type { XrStatus } from '../engine/SceneManager';
import type {
  ChaserCameraView,
  DamageSurveyReport,
  HistoricalTornado,
  LiveTelemetry,
  WeatherSettings,
} from '../types/sandbox';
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
  chaserVehicleId: ChaserVehicleId;
  onChangeChaserVehicle: (id: ChaserVehicleId) => void;
  chaserAutoLook: boolean;
  onToggleChaserAutoLook: () => void;
  onChaserThrottle: (throttle: number) => void;
  onChaserSteering: (steer: number) => void;
  onChaserSnapToRoad: () => void;
  weather: WeatherSettings;
  telemetry: LiveTelemetry;
  isMuted: boolean;
  gyroEnabled: boolean;
  firstPersonZoom: 1 | 3 | 6;
  surveyReport: DamageSurveyReport | null;
  onDismissSurvey: () => void;
  onChangeFirstPersonZoom: (zoom: 1 | 3 | 6) => void;
  onToggleGyro: () => void;
  onRecalibrateGyro: () => void;
  onToggleMute: () => void;
  isDrawerOpen: boolean;
  onOpenDrawer: () => void;
  onOpenStormTab: () => void;
  onDeployProbe: () => void;
  onSnapPhoto: () => void;
  xrStatus: XrStatus;
  onPlaceXrTabletop: () => void;
  onRepositionXrTabletop: () => void;
  onToggleXrLifeSize: () => void;
  onExitXr: () => void;
}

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
  chaserVehicleId,
  onChangeChaserVehicle,
  chaserAutoLook,
  onToggleChaserAutoLook,
  onChaserThrottle,
  onChaserSteering,
  onChaserSnapToRoad,
  weather,
  telemetry,
  isMuted,
  gyroEnabled,
  firstPersonZoom,
  surveyReport,
  onDismissSurvey,
  onChangeFirstPersonZoom,
  onToggleGyro,
  onRecalibrateGyro,
  onToggleMute,
  isDrawerOpen,
  onOpenDrawer,
  onOpenStormTab,
  onDeployProbe,
  onSnapPhoto,
  xrStatus,
  onPlaceXrTabletop,
  onRepositionXrTabletop,
  onToggleXrLifeSize,
  onExitXr,
}) => {
  const [fpSettingsOpen, setFpSettingsOpen] = useState(false);
  const [garageOpen, setGarageOpen] = useState(false);

  const activeVehicle = getChaserVehicleById(chaserVehicleId);

  return (
    <>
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

          {/* Minimal Top Bar: Clear Exit Button + Compact Location */}
          <div className="flex items-center justify-between gap-2 p-3 sm:p-4">
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                onClick={() => {
                  setFpSettingsOpen(false);
                  onToggleFirstPersonMode();
                }}
                className="doppler-drawer flex h-10 items-center gap-1.5 rounded-lg px-3 text-xs font-black text-white transition hover:border-sky-400/60 active:scale-95"
              >
                <ArrowLeft className="h-4 w-4 text-sky-400" />
                <span>Exit</span>
              </button>

              <div className="doppler-drawer flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-black text-white">
                <span className="max-w-[42vw] truncate">{selectedTornado.name}</span>
                <span className="text-sky-300 tabular-nums">
                  {telemetry.chaser.distanceToTornadoMiles} mi
                </span>
              </div>
            </div>
          </div>

          {/* 1st-Person AR Ground-Plane Selection Pill */}
          {xrStatus.activeMode === 'life-size' && (
            <div className="pointer-events-auto fixed top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-cyan-400/50 bg-slate-950/90 px-3.5 py-2 text-[11px] font-black text-white shadow-2xl backdrop-blur-xl">
              <span className="text-cyan-300">
                {xrStatus.isPlaced
                  ? '1:1 AR Anchored'
                  : 'Point at ground & tap Place'}
              </span>
              {!xrStatus.isPlaced ? (
                <button
                  onClick={onPlaceXrTabletop}
                  className="rounded-md bg-emerald-400 px-2.5 py-1 text-[10px] font-black text-slate-950 active:scale-95"
                >
                  Place
                </button>
              ) : (
                <button
                  onClick={onRepositionXrTabletop}
                  className="rounded-md bg-slate-800 px-2.5 py-1 text-[10px] font-black text-cyan-200 active:scale-95"
                >
                  Re-Anchor
                </button>
              )}
              <button
                onClick={onExitXr}
                className="rounded-md bg-rose-500/20 px-2.5 py-1 text-[10px] font-black text-rose-300 active:scale-95"
              >
                Exit AR
              </button>
            </div>
          )}

          {/* Bottom Anchored Camera Controls + Adjustable Viewfinder Settings */}
          <div className="pointer-events-auto absolute inset-x-0 bottom-4 flex flex-col items-center gap-2.5 px-3">
            {fpSettingsOpen && (
              <div className="doppler-drawer w-full max-w-sm rounded-xl p-3">
                <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                    Camera & Viewfinder
                  </span>
                  <button
                    onClick={() => setFpSettingsOpen(false)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-700/70 bg-[#131b2b] text-slate-300 hover:text-white"
                    aria-label="Close Camera Settings"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    onClick={() => {
                      setFpSettingsOpen(false);
                      onRelocateFirstPerson();
                    }}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-700/70 bg-[#131b2b] px-3 text-xs font-extrabold text-slate-200 transition hover:border-sky-400/50 active:scale-95"
                  >
                    <MapPin className="h-3.5 w-3.5 text-sky-400" />
                    <span>Move Spot</span>
                  </button>

                  <button
                    onClick={onToggleGyro}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-extrabold transition active:scale-95 ${
                      gyroEnabled
                        ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                        : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50'
                    }`}
                  >
                    <Compass className="h-3.5 w-3.5" />
                    <span>{gyroEnabled ? 'Gyro: ON' : 'Touch Drag'}</span>
                  </button>

                  {gyroEnabled && (
                    <button
                      onClick={onRecalibrateGyro}
                      className="flex h-10 items-center justify-center gap-1.5 rounded-lg border border-slate-700/70 bg-[#131b2b] px-3 text-xs font-extrabold text-slate-200 transition hover:border-sky-400/50 active:scale-95"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-sky-400" />
                      <span>Zero Gyro</span>
                    </button>
                  )}

                  <button
                    onClick={onToggleXrLifeSize}
                    className={`flex h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-extrabold transition active:scale-95 ${
                      xrStatus.activeMode === 'life-size'
                        ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                        : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50'
                    }`}
                  >
                    <Box className="h-3.5 w-3.5" />
                    <span>
                      {xrStatus.activeMode === 'life-size' ? 'Exit AR 1:1' : 'AR 1:1'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="doppler-drawer flex items-center gap-2 rounded-xl px-3 py-2">
              {/* Optical Zoom (1x/3x/6x) */}
              <div className="flex items-center gap-1">
                {([1, 3, 6] as const).map((z) => (
                  <button
                    key={z}
                    onClick={() => onChangeFirstPersonZoom(z)}
                    className={`h-9 rounded-lg border px-2.5 text-xs font-black transition active:scale-95 ${
                      firstPersonZoom === z
                        ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                        : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50'
                    }`}
                  >
                    {z}x
                  </button>
                ))}
              </div>

              {/* Shutter */}
              <button
                onClick={onSnapPhoto}
                className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-rose-500 text-white shadow-[0_0_20px_rgba(244,63,94,0.55)] transition hover:scale-105 active:scale-90"
                title="Snap First-Person Storm Photo"
                aria-label="Snap Photo"
              >
                <Camera className="h-5 w-5" />
              </button>

              {/* Viewfinder Settings Toggle */}
              <button
                onClick={() => setFpSettingsOpen((prev) => !prev)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition active:scale-95 ${
                  fpSettingsOpen
                    ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                    : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50'
                }`}
                title="Camera & Viewfinder Settings"
                aria-label="Camera Settings"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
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

      {/* 1. TOP MAPPING HEADER (Hidden in First-Person Mode) */}
      {!isFirstPersonMode && (
        <TopTelemetryHud
          selectedTornado={selectedTornado}
          isSandbox={isSandbox}
          isChaserMode={isChaserMode}
          efScale={weather.efScale}
          telemetry={telemetry}
          onOpenDrawer={onOpenDrawer}
          onOpenStormTab={onOpenStormTab}
          xrStatus={xrStatus}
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

            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5">
              {/* Vehicle Garage Selector */}
              <button
                onClick={() => setGarageOpen((prev) => !prev)}
                className={`flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-black transition active:scale-95 ${
                  garageOpen
                    ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                    : 'border-slate-700/70 bg-[#131b2b]/95 text-slate-100 hover:border-sky-400/60'
                }`}
                title="Switch Chaser Vehicle"
              >
                <Car className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{activeVehicle.name}</span>
                <span className="sm:hidden">Garage</span>
              </button>

              <button
                onClick={onToggleChaserAutoLook}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition active:scale-95 ${
                  chaserAutoLook
                    ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                    : 'border-slate-700/70 bg-[#131b2b]/95 text-slate-200 hover:border-sky-400/60'
                }`}
                title="Lock View on Tornado"
              >
                <Crosshair className="h-4 w-4" />
              </button>

              <button
                onClick={onToggleMute}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/70 bg-[#131b2b]/95 text-slate-200 transition hover:border-sky-400/60 active:scale-95"
                title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-emerald-300" />
                )}
              </button>

              <button
                onClick={() => {
                  setGarageOpen(false);
                  onToggleChaserMode();
                }}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-rose-500/40 bg-[#131b2b]/95 text-rose-300 transition hover:border-rose-400 active:scale-95"
                title="Exit Storm Chaser"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Anchored Vehicle Garage Popover */}
          {garageOpen && (
            <div className="pointer-events-auto fixed top-14 right-2 z-40 flex max-h-[72dvh] w-[min(92vw,340px)] flex-col rounded-xl border border-slate-700/80 bg-[#0b111d]/95 p-3 shadow-2xl backdrop-blur-xl sm:top-16 sm:right-4">
              <div className="mb-2 flex shrink-0 items-center justify-between border-b border-white/10 pb-1.5">
                <span className="text-[11px] font-black uppercase tracking-wider text-sky-300">
                  Chaser Garage ({CHASER_VEHICLES.length})
                </span>
                <button
                  onClick={() => setGarageOpen(false)}
                  className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-slate-300 hover:text-white"
                  aria-label="Close Garage"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="doppler-scrollbar space-y-2 overflow-y-auto pr-1">
                {CHASER_VEHICLES.map((v) => {
                  const selected = v.id === chaserVehicleId;
                  return (
                    <button
                      key={v.id}
                      onClick={() => {
                        onChangeChaserVehicle(v.id);
                        setGarageOpen(false);
                      }}
                      className={`w-full rounded-lg border p-2.5 text-left transition active:scale-[0.99] ${
                        selected
                          ? 'border-sky-300/70 bg-sky-500/15'
                          : 'border-slate-700/70 bg-[#131b2b] hover:border-sky-400/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-black text-white">
                            {v.name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {v.subtitle}
                          </div>
                        </div>
                        <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-black text-sky-300">
                          {v.topSpeedMph} MPH
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-1.5 text-[9px] font-bold text-slate-300">
                        <StatMini label="SPD" value={v.ratings.speed} />
                        <StatMini label="AGL" value={v.ratings.agility} />
                        <StatMini label="OFF" value={v.ratings.offroad} />
                        <StatMini label="WND" value={v.ratings.windGrip} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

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
          MODE B: CLEAN 3D MAP & MODE DOCK (When in Overhead 3D Map Mode)
         ===================================================================== */}
      {!isChaserMode && !isFirstPersonMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center p-2.5 sm:p-4">
          <div className="pointer-events-auto doppler-drawer flex w-full max-w-xl flex-col gap-2 rounded-xl px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              {!isSandbox ? (
                <>
                  <button
                    onClick={onTogglePlay}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sky-300/70 bg-sky-500 text-slate-950 shadow active:scale-95"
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
                className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-black transition active:scale-95 ${
                  isSandbox
                    ? 'border-emerald-300/70 bg-emerald-500 text-slate-950 shadow'
                    : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50 hover:bg-[#192338]'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                {isSandbox ? 'Track Mode' : 'Steer'}
              </button>
            </div>

            {/* Consistent 3-Button Mode & Drawer Bar (No pre-selected highlight) */}
            <div className="grid grid-cols-3 gap-1.5 border-t border-white/10 pt-2">
              <DockButton
                icon={Car}
                label="Storm Chaser"
                active={isChaserMode}
                onClick={onToggleChaserMode}
              />
              <DockButton
                icon={Compass}
                label="1st-Person"
                active={isFirstPersonMode || isPlacingFirstPerson}
                onClick={onToggleFirstPersonMode}
              />
              <DockButton
                icon={SlidersHorizontal}
                label="Controls"
                active={isDrawerOpen}
                onClick={onOpenDrawer}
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
  onClick: () => void;
}> = ({ icon: Icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-lg border py-1.5 transition active:scale-95 ${
      active
        ? 'border-sky-300/70 bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(14,165,233,0.3)]'
        : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50 hover:bg-[#192338]'
    }`}
  >
    <Icon className="h-4 w-4" />
    <span className="text-[10px] font-bold uppercase tracking-wider">{label}</span>
  </button>
);

const StatMini: React.FC<{ label: string; value: number }> = ({
  label,
  value,
}) => (
  <div>
    <div className="flex justify-between">
      <span>{label}</span>
      <span className="text-sky-300">{value}</span>
    </div>
    <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-slate-800">
      <div
        className="h-full rounded-full bg-sky-400"
        style={{ width: `${Math.min(100, value * 10)}%` }}
      />
    </div>
  </div>
);
