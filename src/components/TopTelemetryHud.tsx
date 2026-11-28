/**
 * @fileoverview Clean Mobile Mapping & Learning Top Header Pill + Right-Edge Map Action Stack.
 *
 * UX Alignment:
 * - **Mapping App Convention (Google Maps / Apple Maps / Google Earth)**:
 *   1. Top floating search/location pill bar showing the active historical storm, current town landmark,
 *      live wind speed (MPH), and cone width.
 *   2. Right-edge vertical floating action button (FAB) column for 1-tap camera recentering,
 *      map basemap cycling (Street / Satellite / Dark), radar overlay cycling, and town rebuild.
 */

import React from 'react';
import {
  Award,
  Camera,
  ChevronDown,
  Crosshair,
  Globe,
  Home,
  MapPin,
  Radar,
  RotateCcw,
  Trees,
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
  overlayMode,
  isMuted,
  photoCount,
  missionCount,
  onToggleMute,
  onOpenScrapbook,
  onOpenMissions,
  onOpenStormSelector,
  onRecenterCamera,
  onCycleMapStyle,
  onCycleOverlay,
  onResetTown,
}) => {
  const efMeta = EF_SCALE_GUIDE[efScale] ?? EF_SCALE_GUIDE[3];

  const mapStyleShortLabel: Record<MapBasemapStyle, string> = {
    'osm-standard': 'Street',
    'esri-satellite': 'Sat',
    'carto-dark': 'Dark',
    'biome-procedural': '3D',
  };

  const overlayShortLabel: Record<WeatherOverlayMode, string> = {
    none: 'Off',
    'noaa-nexrad': 'NEXRAD',
    radar: 'Hook',
    velocity: 'Vel',
    wind: 'Wind',
    swath: 'Swath',
    debris: 'Rings',
  };

  return (
    <>
      {/* TOP MAPPING & LEARNING PILL BAR */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4">
        {/* Left: Primary Location & Storm Search Pill */}
        <button
          onClick={onOpenStormSelector}
          className="pointer-events-auto flex max-w-[74vw] items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-900/90 px-3 py-2 text-left shadow-xl backdrop-blur-xl transition hover:border-sky-400/60 active:scale-95 sm:max-w-md"
        >
          <div
            className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-br ${efMeta.color} text-slate-950 shadow`}
          >
            <span className="text-xs font-black leading-none">EF{efScale}</span>
            <span className="mt-0.5 text-[9px] font-extrabold leading-none">
              {telemetry.currentWindMph}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-black text-white sm:text-sm">
                {isSandbox ? 'Free Steer Sandbox' : selectedTornado.name}
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-extrabold text-sky-300">
                Storms
                <ChevronDown className="h-3 w-3" />
              </span>
            </div>

            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
              <MapPin className="h-3 w-3 shrink-0 text-amber-400" />
              <span className="truncate text-amber-300">
                {telemetry.nearestLandmark}
              </span>
              <span className="hidden text-slate-500 sm:inline">•</span>
              <span className="hidden shrink-0 text-sky-300 sm:inline">
                {telemetry.funnelWidthYards} yds wide
              </span>
            </div>
          </div>
        </button>

        {/* Top-Right Compact Impact Score Pill */}
        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-white/15 bg-slate-900/90 px-3 py-2 shadow-xl backdrop-blur-xl">
          <div
            className="flex items-center gap-1 text-xs font-bold text-amber-300"
            title="Buildings Lifted"
          >
            <Home className="h-3.5 w-3.5 text-amber-400" />
            <span>{telemetry.housesHit + telemetry.barnsHit + telemetry.towersHit}</span>
          </div>
          <span className="text-slate-700">|</span>
          <div
            className="flex items-center gap-1 text-xs font-bold text-emerald-300"
            title="Trees Uprooted"
          >
            <Trees className="h-3.5 w-3.5 text-emerald-400" />
            <span>{telemetry.treesHit}</span>
          </div>
        </div>
      </header>

      {/* RIGHT-EDGE FLOATING MAP & 3D ACTION STACK (Google Earth / Maps Ergonomics) */}
      <aside
        className={`pointer-events-none fixed right-2.5 z-20 flex flex-col gap-2 sm:right-4 ${
          isChaserMode ? 'top-16' : 'top-20'
        }`}
      >
        {/* 1. Recenter / Target Lock Camera FAB */}
        <button
          onClick={onRecenterCamera}
          title="Recenter Camera on Tornado"
          className="pointer-events-auto flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/90 text-sky-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <Crosshair className="h-4 w-4" />
          <span className="text-[8px] font-black uppercase">Center</span>
        </button>

        {/* 2. Quick Map Layer Cycle FAB */}
        <button
          onClick={onCycleMapStyle}
          title="Switch 3D Ground Map Layer"
          className="pointer-events-auto flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/90 text-emerald-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <Globe className="h-4 w-4" />
          <span className="text-[8px] font-black uppercase">
            {mapStyleShortLabel[mapStyle]}
          </span>
        </button>

        {/* 3. Quick Weather Radar Cycle FAB */}
        <button
          onClick={onCycleOverlay}
          title="Cycle Weather Radar Overlay"
          className={`pointer-events-auto flex h-11 w-11 flex-col items-center justify-center rounded-2xl border shadow-xl backdrop-blur-xl transition active:scale-90 ${
            overlayMode !== 'none'
              ? 'border-sky-400 bg-sky-400 text-slate-950'
              : 'border-white/15 bg-slate-900/90 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Radar className="h-4 w-4" />
          <span className="text-[8px] font-black uppercase">
            {overlayShortLabel[overlayMode]}
          </span>
        </button>

        {/* 4. 1-Tap Rebuild Town FAB */}
        <button
          onClick={onResetTown}
          title="Rebuild All Buildings & Trees"
          className="pointer-events-auto flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/90 text-amber-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <RotateCcw className="h-4 w-4" />
          <span className="text-[8px] font-black uppercase">Reset</span>
        </button>

        {/* 5. Sound Mute / Unmute FAB */}
        <button
          onClick={onToggleMute}
          title={isMuted ? 'Unmute Storm Audio' : 'Mute Storm Audio'}
          className={`pointer-events-auto flex h-11 w-11 flex-col items-center justify-center rounded-2xl border shadow-xl backdrop-blur-xl transition active:scale-90 ${
            isMuted
              ? 'border-white/15 bg-slate-900/90 text-slate-400'
              : 'border-emerald-400/40 bg-slate-900/90 text-emerald-300'
          }`}
        >
          {isMuted ? (
            <VolumeX className="h-4 w-4" />
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
          <span className="text-[8px] font-black uppercase">
            {isMuted ? 'Muted' : 'Audio'}
          </span>
        </button>

        {/* 6. Storm Chaser Photo Scrapbook FAB */}
        <button
          onClick={onOpenScrapbook}
          title="Open Storm Chaser Photo Scrapbook"
          className="pointer-events-auto relative flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/90 text-fuchsia-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <Camera className="h-4 w-4" />
          <span className="text-[8px] font-black uppercase">Photos</span>
          {photoCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-fuchsia-500 px-1 text-[9px] font-black text-white shadow">
              {photoCount}
            </span>
          )}
        </button>

        {/* 7. Mission Log & Badges FAB */}
        <button
          onClick={onOpenMissions}
          title="Open Storm Chaser Mission Log"
          className="pointer-events-auto relative flex h-11 w-11 flex-col items-center justify-center rounded-2xl border border-white/15 bg-slate-900/90 text-amber-300 shadow-xl backdrop-blur-xl transition hover:bg-slate-800 active:scale-90"
        >
          <Award className="h-4 w-4" />
          <span className="text-[8px] font-black uppercase">{missionCount}/6</span>
        </button>
      </aside>
    </>
  );
};
