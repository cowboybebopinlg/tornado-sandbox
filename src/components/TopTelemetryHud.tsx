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
  Camera,
  ChevronDown,
  Crosshair,
  Globe,
  MapPin,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EF_SCALE_GUIDE } from '../data/historicalTornadoes';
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
  onOpenScrapbook: () => void;
  onOpenMissions: () => void;
  onOpenStormSelector: () => void;
  onRecenterCamera: () => void;
  onCycleMapStyle: () => void;
  onCycleOverlay: () => void;
  onResetTown: () => void;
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
  onOpenScrapbook,
  onOpenMissions,
  onOpenStormSelector,
  onRecenterCamera,
  onCycleMapStyle,
  onResetTown,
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
      {/* TOP MAPPING HEADER: Storm Selector Pill + Compact Photos/Badges */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4">
        <button
          onClick={onOpenStormSelector}
          className="pointer-events-auto flex max-w-[68vw] items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/88 px-2.5 py-1.5 text-left shadow-xl backdrop-blur-xl transition hover:border-sky-400/60 active:scale-95 sm:max-w-md sm:px-3 sm:py-2"
        >
          <div
            className={`flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${efMeta.color} text-slate-950 shadow`}
          >
            <span className="text-[11px] font-black leading-none">EF{efScale}</span>
            <span className="mt-0.5 text-[9px] font-extrabold leading-none">
              {telemetry.currentWindMph}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1">
              <span className="truncate text-xs font-black text-white sm:text-sm">
                {isSandbox ? 'Free Steer Sandbox' : selectedTornado.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-sky-400" />
            </div>

            <div className="mt-0.5 flex items-center gap-1 text-[10px] font-semibold text-slate-300">
              <MapPin className="h-3 w-3 shrink-0 text-amber-400" />
              <span className="truncate text-amber-300">
                {telemetry.nearestLandmark}
              </span>
            </div>
          </div>
        </button>

        {/* Compact Top-Right Journal Pills (Photos & Missions) */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            onClick={onOpenScrapbook}
            title="Storm Chaser Photo Scrapbook"
            className="relative flex h-10 items-center gap-1 rounded-2xl border border-white/15 bg-slate-900/88 px-2.5 text-xs font-black text-fuchsia-300 shadow-xl backdrop-blur-xl active:scale-95"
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
            <span>{missionCount}/6</span>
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
      </aside>
    </>
  );
};
