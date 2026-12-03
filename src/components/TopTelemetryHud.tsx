/**
 * @fileoverview Clean Mobile Mapping & Learning Top Header Pill + Minimal Right-Edge FAB Stack.
 *
 * Simplified UX:
 * - **Overhead 3D Map Mode**:
 *   - Top-left: Single tap-to-switch Storm Pill (`EF5 • Moore 1999 • Landmark ▾`).
 *   - Top-right: Compact `Photos` & `Missions` icon pills.
 *   - Right-edge: Minimal 4-button map stack (`Center`, `Audio`, `Reset`, `Map Layer`).
 * - **Drive Truck Mode**: Hides top map header and right-edge FAB stack completely so the
 *   driving HUD has an unobstructed windshield/chase view!
 */

import React from 'react';
import {
  Award,
  Box,
  Camera,
  Crosshair,
  Globe,
  MapPin,
  Menu,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EF_SCALE_GUIDE } from '../data/historicalTornadoes';
import type { XrStatus } from '../engine/SceneManager';
import type {
  HistoricalTornado,
  LiveTelemetry,
  MapBasemapStyle,
  WeatherOverlayMode,
} from '../types/sandbox';

export interface TopTelemetryHudProps {
  selectedTornado: HistoricalTornado;
  isSandbox: boolean;
  isChaserMode: boolean;
  efScale: number;
  telemetry: LiveTelemetry;
  mapStyle: MapBasemapStyle;
  overlayMode: WeatherOverlayMode;
  isMuted: boolean;
  photoCount: number;
  missionCount: number;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onOpenScrapbook: () => void;
  onOpenMissions: () => void;
  onRecenterCamera: () => void;
  onCycleMapStyle: () => void;
  onCycleOverlay: () => void;
  onResetTown: () => void;
  xrStatus: XrStatus;
  onToggleXrTabletop: () => void;
  onPlaceXrTabletop: () => void;
  onRepositionXrTabletop: () => void;
  onExitXr: () => void;
}

export const TopTelemetryHud: React.FC<TopTelemetryHudProps> = ({
  selectedTornado,
  isSandbox,
  isChaserMode,
  efScale,
  telemetry,
  mapStyle,
  isMuted,
  photoCount,
  missionCount,
  onToggleMute,
  onOpenMenu,
  onOpenScrapbook,
  onOpenMissions,
  onRecenterCamera,
  onCycleMapStyle,
  onResetTown,
  xrStatus,
  onToggleXrTabletop,
  onPlaceXrTabletop,
  onRepositionXrTabletop,
  onExitXr,
}) => {
  if (isChaserMode) return null;

  const efMeta = EF_SCALE_GUIDE[efScale] ?? EF_SCALE_GUIDE[3];

  const mapStyleShortLabel: Record<MapBasemapStyle, string> = {
    'osm-standard': 'Street',
    'esri-satellite': 'Sat',
    'carto-dark': 'Dark',
    'biome-procedural': '3D',
  };

  return (
    <>
      {/* TOP MAPPING HEADER: Hamburger Menu + Storm Selector Pill + Compact Photos/Badges */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4">
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            onClick={onOpenMenu}
            title="Open Navigation Menu"
            className="doppler-drawer flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition hover:border-sky-400/70 active:scale-95"
            aria-label="Open Menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="doppler-drawer flex max-w-[56vw] items-center gap-2 rounded-xl px-2.5 py-1.5 text-left sm:max-w-md sm:px-3 sm:py-2">
            <div
              className={`flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-gradient-to-br ${efMeta.color} font-mono text-slate-950 shadow`}
            >
              <span className="text-[11px] font-black leading-none">EF{efScale}</span>
              <span className="mt-0.5 text-[9px] font-extrabold leading-none tabular-nums">
                {telemetry.currentWindMph}
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-black text-white sm:text-sm">
                {isSandbox ? 'Free Steer Sandbox' : selectedTornado.name}
              </div>

              <div className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-300">
                <MapPin className="h-3 w-3 shrink-0 text-amber-400" />
                <span className="truncate text-amber-300">
                  {telemetry.nearestLandmark}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Top-Right Journal Pills (Photos & Missions) */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            onClick={onOpenScrapbook}
            title="Storm Chaser Photo Scrapbook"
            className="doppler-drawer relative flex h-10 items-center gap-1 rounded-xl px-2.5 font-mono text-xs font-black text-fuchsia-300 transition hover:border-fuchsia-400/60 active:scale-95"
          >
            <Camera className="h-4 w-4" />
            {photoCount > 0 && <span>{photoCount}</span>}
          </button>

          <button
            onClick={onOpenMissions}
            title="Storm Chaser Mission Log"
            className="flex h-10 items-center gap-1 rounded-2xl border border-white/15 bg-slate-900/88 px-2.5 text-xs font-black text-amber-300 shadow-xl backdrop-blur-xl active:scale-95"
          >
            <Award className="h-4 w-4" />
            <span>{missionCount}/12</span>
          </button>
        </div>
      </header>

      {/* MINIMAL RIGHT-EDGE MAP ACTION STACK (4 Essential FABs Only) */}
      <aside className="pointer-events-none fixed top-20 right-2.5 z-20 flex flex-col gap-2 sm:right-4">
        <button
          onClick={onRecenterCamera}
          title="Recenter Camera on Tornado"
          className="pointer-events-auto flex h-10 w-10 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/88 text-sky-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <Crosshair className="h-4 w-4" />
          <span className="text-[7px] font-black uppercase">Center</span>
        </button>

        <button
          onClick={onCycleMapStyle}
          title="Switch 3D Ground Map Layer"
          className="pointer-events-auto flex h-10 w-10 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/88 text-emerald-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <Globe className="h-4 w-4" />
          <span className="text-[7px] font-black uppercase">
            {mapStyleShortLabel[mapStyle]}
          </span>
        </button>

        <button
          onClick={onToggleMute}
          title={isMuted ? 'Unmute Storm Audio' : 'Mute Storm Audio'}
          className={`pointer-events-auto flex h-10 w-10 flex-col items-center justify-center rounded-2xl border shadow-xl backdrop-blur-xl transition active:scale-90 ${
            isMuted
              ? 'border-white/15 bg-slate-900/88 text-slate-400'
              : 'border-emerald-400/40 bg-slate-900/88 text-emerald-300'
          }`}
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
          <span className="text-[7px] font-black uppercase">
            {isMuted ? 'Mute' : 'Audio'}
          </span>
        </button>

        <button
          onClick={onResetTown}
          title="Rebuild All Buildings & Trees"
          className="pointer-events-auto flex h-10 w-10 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/88 text-amber-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <RotateCcw className="h-4 w-4" />
          <span className="text-[7px] font-black uppercase">Reset</span>
        </button>

        <button
          onClick={onToggleXrTabletop}
          title={
            xrStatus.activeMode === 'tabletop'
              ? 'Exit AR Tabletop'
              : 'Launch AR Tabletop (Horizontal Plane)'
          }
          className={`pointer-events-auto flex h-10 w-10 flex-col items-center justify-center rounded-2xl border shadow-xl backdrop-blur-xl transition active:scale-90 ${
            xrStatus.activeMode === 'tabletop'
              ? 'border-cyan-400 bg-cyan-500/30 text-cyan-200'
              : 'border-white/15 bg-slate-900/88 text-cyan-300 hover:bg-slate-800'
          }`}
        >
          <Box className="h-4 w-4" />
          <span className="text-[7px] font-black uppercase">AR</span>
        </button>
      </aside>

      {/* AR Tabletop Placement / Reposition Controls */}
      {xrStatus.activeMode === 'tabletop' && (
        <div className="pointer-events-auto fixed top-16 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-cyan-400/50 bg-slate-950/88 px-3.5 py-2 text-[11px] font-black text-white shadow-2xl backdrop-blur-xl">
          <span className="text-cyan-300">
            {xrStatus.isPlaced
              ? 'AR Active • Drag/Pinch'
              : 'Point at flat table/floor & tap Place'}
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
    </>
  );
};
