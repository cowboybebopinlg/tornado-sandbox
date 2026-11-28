/**
 * @fileoverview Netflix-Style Turnstile Carousel & In-Depth Historical Storm Launchpad.
 *
 * Two-Step Selection Architecture:
 * - **Stage A (`turnstile`)**: Netflix-style horizontal 3D coverflow turnstile + category filter pills
 *   and featured Hero Banner. Users swipe, click arrows, or tap any storm card in the turnstile to
 *   center it, or click "OPEN STORM DOSSIER & LAUNCH OPTIONS" to inspect it in depth.
 * - **Stage B (`detail-launchpad`)**: Pulls up a comprehensive, kid-friendly Historical Encyclopedia
 *   Dossier (Meteorological Setup, Minute-by-Minute Timeline, Doppler Radar Archive Preview,
 *   Scientific Legacy & Safety Lesson) paired with a customizable **Startup Options Panel**
 *   (Replay vs. Free-Steer Mode, 3D Map Basemap, Initial Weather Radar Overlay, Lighting Time-of-Day,
 *   and Playback Speed). Clicking **"START 3D SIMULATION"** launches the interactive 3D view.
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Gauge,
  Globe,
  Hand,
  Info,
  Layers,
  Map,
  MapPin,
  Navigation,
  Pencil,
  Play,
  Radar,
  ShieldAlert,
  Sliders,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import { EF_SCALE_GUIDE, HISTORICAL_TORNADOES } from '../data/historicalTornadoes';
import { GeoProjection } from '../services/GeoProjection';
import { TILE_PROVIDERS } from '../services/MapTileService';
import { NoaaRadarService } from '../services/NoaaRadarService';
import type {
  HistoricalTornado,
  MapBasemapStyle,
  SimulationLaunchConfig,
  WeatherOverlayMode,
} from '../types/sandbox';
import { CustomOutbreakBuilder } from './CustomOutbreakBuilder';
import { UsStormMapSelector } from './UsStormMapSelector';

export interface StormSelectorModalProps {
  isOpen: boolean;
  currentTornado: HistoricalTornado;
  canDismiss: boolean;
  onStartSimulation: (config: SimulationLaunchConfig) => void;
  onClose: () => void;
}

type FilterShelf = 'all' | 'ef5' | 'mega-wedge' | 'night';

export const StormSelectorModal: React.FC<StormSelectorModalProps> = ({
  isOpen,
  currentTornado,
  canDismiss,
  onStartSimulation,
  onClose,
}) => {
  const [activeShelf, setActiveShelf] = useState<FilterShelf>('all');
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const idx = HISTORICAL_TORNADOES.findIndex((t) => t.id === currentTornado.id);
    return idx >= 0 ? idx : 0;
  });

  // 'turnstile' = Netflix coverflow; 'us-map' = US Tornado Alley map; 'custom' = Draw-your-own storm; 'detail' = Dossier & Launchpad
  const [viewStage, setViewStage] = useState<'turnstile' | 'us-map' | 'custom' | 'detail'>('turnstile');
  const [customStormOverride, setCustomStormOverride] = useState<HistoricalTornado | null>(null);
  const [dossierTab, setDossierTab] = useState<'overview' | 'timeline' | 'radar'>('overview');

  // User-customizable Startup Options for the selected storm
  const [launchMode, setLaunchMode] = useState<
    'historical-replay' | 'free-steer' | 'storm-chaser' | 'first-person'
  >('historical-replay');
  const [launchMapStyle, setLaunchMapStyle] =
    useState<MapBasemapStyle>('osm-standard');
  const [launchOverlay, setLaunchOverlay] =
    useState<WeatherOverlayMode>('none');
  const [launchLighting, setLaunchLighting] = useState<'historical' | 'daylight' | 'night'>(
    'historical'
  );
  const [launchSpeed, setLaunchSpeed] = useState<number>(1.0);
  const [useRealElevation, setUseRealElevation] = useState<boolean>(true);
  const [show3DRoads, setShow3DRoads] = useState<boolean>(true);
  const [showConeLifespanSwath, setShowConeLifespanSwath] =
    useState<boolean>(true);

  if (!isOpen) return null;

  const filteredStorms = HISTORICAL_TORNADOES.filter((t) => {
    if (activeShelf === 'ef5') return t.efRating === 5;
    if (activeShelf === 'mega-wedge') return t.widthYards >= 1760;
    if (activeShelf === 'night')
      return /night|nocturnal/i.test(t.name + ' ' + t.stormType);
    return true;
  });

  const safeIndex = Math.min(
    filteredStorms.length - 1,
    Math.max(0, activeIndex)
  );
  const focusedStorm =
    customStormOverride ?? filteredStorms[safeIndex] ?? HISTORICAL_TORNADOES[0];
  const efMeta = EF_SCALE_GUIDE[focusedStorm.efRating] ?? EF_SCALE_GUIDE[3];

  const handleStepCard = (delta: number) => {
    setActiveIndex((prev) => {
      const next = prev + delta;
      if (next < 0) return filteredStorms.length - 1;
      if (next >= filteredStorms.length) return 0;
      return next;
    });
  };

  const handleSelectCard = (index: number) => {
    if (index === safeIndex) {
      setViewStage('detail');
    } else {
      setActiveIndex(index);
    }
  };

  const computeInitialTimeOfDay = (storm: HistoricalTornado): number => {
    if (launchLighting === 'daylight') return 0.72;
    if (launchLighting === 'night') return 0.14;
    const isNocturnal = /night|nocturnal/i.test(storm.name + ' ' + storm.stormType);
    return isNocturnal ? 0.18 : 0.58;
  };

  const handleLaunchNow = (
    overrideMode?: 'historical-replay' | 'free-steer' | 'storm-chaser' | 'first-person',
    overrideStorm?: HistoricalTornado
  ) => {
    const stormToRun = overrideStorm ?? focusedStorm;
    onStartSimulation({
      tornado: stormToRun,
      mode: overrideMode ?? launchMode,
      mapStyle: launchMapStyle,
      overlayMode: launchOverlay,
      timeOfDay: computeInitialTimeOfDay(stormToRun),
      playbackSpeed: launchSpeed,
      useRealElevation,
      show3DRoads,
      showConeLifespanSwath,
    });
  };

  // Map & Radar preview URLs
  const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
    focusedStorm.centerGeo,
    focusedStorm.mapZoom
  );
  const osmTileUrl = TILE_PROVIDERS['osm-standard'].buildUrl(
    focusedStorm.mapZoom,
    Math.floor(tileX),
    Math.floor(tileY)
  );
  const peakRadarUtc =
    focusedStorm.nexrad.utcTimestamps[
      Math.floor(focusedStorm.nexrad.utcTimestamps.length / 2)
    ] ?? '1999-05-03T23:55:00Z';
  const nexradWmsUrl = NoaaRadarService.buildWmsRadarUrl(
    focusedStorm,
    peakRadarUtc,
    512,
    512
  );

  const toSvgCoord = (worldVal: number) =>
    Math.min(92, Math.max(8, ((worldVal + 55) / 110) * 100));

  const polylinePoints = focusedStorm.path
    .map((wp) => `${toSvgCoord(wp.x)},${toSvgCoord(wp.z)}`)
    .join(' ');

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-slate-100 backdrop-blur-xl">
      {/* TOP NETFLIX-STYLE HEADER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-950/90 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          {viewStage === 'detail' ? (
            <button
              onClick={() => {
                setCustomStormOverride(null);
                setViewStage('turnstile');
              }}
              className="flex items-center gap-1.5 rounded-xl bg-slate-800 px-3 py-1.5 text-xs font-black text-sky-300 hover:bg-slate-700 active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Storm Turnstile
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-slate-950 shadow-lg">
                <Wind className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-black tracking-tight text-white sm:text-lg">
                  TORNADO ALLEY 3D • HISTORICAL ARCHIVE
                </h1>
                <p className="hidden text-[11px] font-medium text-slate-400 sm:block">
                  Spin the turnstile, explore the U.S. map, or build your own outbreak
                </p>
              </div>
            </div>
          )}
        </div>

        {/* View Mode Switcher (Turnstile | U.S. Map | Custom Outbreak) */}
        {viewStage !== 'detail' && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex rounded-xl bg-slate-900 p-0.5 ring-1 ring-white/10">
              <button
                onClick={() => {
                  setCustomStormOverride(null);
                  setViewStage('turnstile');
                }}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black transition ${
                  viewStage === 'turnstile'
                    ? 'bg-sky-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                Turnstile
              </button>
              <button
                onClick={() => {
                  setCustomStormOverride(null);
                  setViewStage('us-map');
                }}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black transition ${
                  viewStage === 'us-map'
                    ? 'bg-sky-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Map className="h-3.5 w-3.5" />
                U.S. Map
              </button>
              <button
                onClick={() => setViewStage('custom')}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black transition ${
                  viewStage === 'custom'
                    ? 'bg-emerald-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" />
                Build Storm
              </button>
            </div>

            {viewStage === 'turnstile' && (
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'all', label: 'All 15' },
                    { id: 'ef5', label: 'EF5' },
                    { id: 'mega-wedge', label: '1+ Mi' },
                    { id: 'night', label: 'Night' },
                  ] as { id: FilterShelf; label: string }[]
                ).map((shelf) => {
                  const active = activeShelf === shelf.id;
                  return (
                    <button
                      key={shelf.id}
                      onClick={() => {
                        setActiveShelf(shelf.id);
                        setActiveIndex(0);
                      }}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold transition ${
                        active
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {shelf.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {canDismiss && (
          <button
            onClick={onClose}
            className="flex h-9 items-center gap-1.5 rounded-full bg-slate-800 px-3.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
          >
            <span>Resume 3D</span>
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* =====================================================================
          STAGE A: FULL-SCREEN 3D NETFLIX TURNSTILE CAROUSEL (NO TOP HERO CLUTTER)
         ===================================================================== */}
      {viewStage === 'turnstile' && (
        <div className="flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-4 sm:px-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center">
            {/* Compact Turnstile Counter Pill */}
            <div className="mb-3 flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/80 px-4 py-1.5 shadow-lg">
              <Sparkles className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                Storm {safeIndex + 1} of {filteredStorms.length} • Tap Center Card to Open Dossier & Launch Options
              </span>
            </div>

            {/* Full-Screen 3D Perspective Turnstile Stage */}
            <div className="relative flex h-[410px] w-full items-center justify-center sm:h-[460px]">
              {/* Left & Right Turnstile Navigation Paddles */}
              <button
                onClick={() => handleStepCard(-1)}
                className="absolute left-1 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-900/90 text-white shadow-2xl backdrop-blur transition hover:bg-sky-400 hover:text-slate-950 active:scale-90 sm:left-4 sm:h-14 sm:w-14"
                aria-label="Spin Turnstile Left"
              >
                <ChevronLeft className="h-7 w-7" />
              </button>

              <button
                onClick={() => handleStepCard(1)}
                className="absolute right-1 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-900/90 text-white shadow-2xl backdrop-blur transition hover:bg-sky-400 hover:text-slate-950 active:scale-90 sm:right-4 sm:h-14 sm:w-14"
                aria-label="Spin Turnstile Right"
              >
                <ChevronRight className="h-7 w-7" />
              </button>

              {/* Turnstile Cards */}
              <div className="relative flex h-full w-full items-center justify-center">
                {filteredStorms.map((storm, idx) => {
                  let offset = idx - safeIndex;
                  const half = Math.floor(filteredStorms.length / 2);
                  if (offset > half) offset -= filteredStorms.length;
                  if (offset < -half) offset += filteredStorms.length;

                  if (Math.abs(offset) > 2) return null;

                  const isCenter = offset === 0;
                  const cardEf = EF_SCALE_GUIDE[storm.efRating] ?? EF_SCALE_GUIDE[3];

                  const { tileX: tx, tileY: ty } =
                    GeoProjection.latLonToFractionalTile(
                      storm.centerGeo,
                      storm.mapZoom
                    );
                  const cardMapUrl = TILE_PROVIDERS['osm-standard'].buildUrl(
                    storm.mapZoom,
                    Math.floor(tx),
                    Math.floor(ty)
                  );

                  const cardPolyline = storm.path
                    .map((wp) => `${toSvgCoord(wp.x)},${toSvgCoord(wp.z)}`)
                    .join(' ');

                  const isMobileScreen =
                    typeof window !== 'undefined' && window.innerWidth < 640;
                  const translateX = offset * (isMobileScreen ? 175 : 270);
                  const scale = isCenter ? 1.04 : Math.abs(offset) === 1 ? 0.84 : 0.68;
                  const rotateY = offset * -18;
                  const zIndex = 20 - Math.abs(offset) * 5;
                  const opacity = isCenter ? 1 : Math.abs(offset) === 1 ? 0.72 : 0.35;

                  return (
                    <div
                      key={storm.id}
                      onClick={() => handleSelectCard(idx)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          handleSelectCard(idx);
                        }
                      }}
                      style={{
                        transform: `translateX(${translateX}px) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
                        zIndex,
                        opacity,
                      }}
                      className={`group absolute flex h-[380px] w-[285px] cursor-pointer flex-col justify-between overflow-hidden rounded-3xl border p-4 text-left transition-all duration-300 sm:h-[425px] sm:w-[340px] sm:p-5 ${
                        isCenter
                          ? 'border-sky-400 bg-slate-900 shadow-[0_0_50px_rgba(56,189,248,0.35)] ring-2 ring-sky-400'
                          : 'border-white/15 bg-slate-900/90 hover:border-white/40'
                      }`}
                    >
                      {/* Top Section: Date, State & EF Rating Badge */}
                      <div>
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-extrabold text-sky-300">
                            {storm.date} • {storm.state}
                          </span>
                          <span
                            className={`rounded-xl bg-gradient-to-br ${cardEf.color} px-3 py-1 text-xs font-black text-slate-950 shadow`}
                          >
                            EF{storm.efRating}
                          </span>
                        </div>

                        <div className="mt-2.5 text-[11px] font-black uppercase tracking-wider text-amber-300">
                          {storm.nickname}
                        </div>
                        <h3 className="truncate text-xl font-black text-white sm:text-2xl">
                          {storm.name}
                        </h3>
                        <p className="text-[11px] font-semibold text-slate-400">
                          {storm.region} • {storm.dossier.categoryBadge}
                        </p>
                      </div>

                      {/* Middle Section: Embedded 2D OpenStreetMap Track Thumbnail */}
                      <div className="relative my-2.5 h-32 w-full overflow-hidden rounded-2xl border border-white/15 bg-slate-950 sm:h-36">
                        <img
                          src={cardMapUrl}
                          alt={storm.name}
                          crossOrigin="anonymous"
                          className="h-full w-full object-cover opacity-80 transition group-hover:scale-105"
                        />
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute inset-0 h-full w-full"
                        >
                          <polyline
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={cardPolyline}
                          />
                          {storm.path.map((wp, wIdx) => (
                            <circle
                              key={wIdx}
                              cx={toSvgCoord(wp.x)}
                              cy={toSvgCoord(wp.z)}
                              r="3.8"
                              fill={wIdx === 0 ? '#22c55e' : '#facc15'}
                              stroke="#0f172a"
                              strokeWidth="1.2"
                            />
                          ))}
                        </svg>
                        <div className="absolute bottom-1.5 left-2 rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                          📡 Radar: {storm.nexrad.stationId}
                        </div>
                        <div className="absolute bottom-1.5 right-2 rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                          {storm.durationMinutes} min
                        </div>
                      </div>

                      {/* Bottom Section: 3 Stat Pills + Summary & Action Buttons */}
                      <div>
                        <div className="grid grid-cols-3 gap-1.5 text-center">
                          <div className="rounded-xl bg-slate-800/90 py-1.5">
                            <div className="text-[9px] font-bold uppercase text-slate-400">
                              Wind
                            </div>
                            <div className="text-xs font-black text-white">
                              {storm.maxWindMph} mph
                            </div>
                          </div>
                          <div className="rounded-xl bg-slate-800/90 py-1.5">
                            <div className="text-[9px] font-bold uppercase text-slate-400">
                              Width
                            </div>
                            <div className="text-xs font-black text-white">
                              {(storm.widthYards / 1760).toFixed(1)} mi
                            </div>
                          </div>
                          <div className="rounded-xl bg-slate-800/90 py-1.5">
                            <div className="text-[9px] font-bold uppercase text-slate-400">
                              Track
                            </div>
                            <div className="text-xs font-black text-white">
                              {storm.lengthMiles} mi
                            </div>
                          </div>
                        </div>

                        {isCenter ? (
                          <div className="mt-3 grid grid-cols-5 gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setViewStage('detail');
                              }}
                              className="col-span-3 flex items-center justify-center gap-1 rounded-xl bg-sky-400 py-2.5 text-xs font-black text-slate-950 shadow hover:bg-sky-300"
                            >
                              <Sliders className="h-3.5 w-3.5" />
                              DOSSIER & OPTIONS
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLaunchNow('historical-replay');
                              }}
                              className="col-span-2 flex items-center justify-center gap-1 rounded-xl border border-white/20 bg-slate-800 py-2.5 text-xs font-black text-white hover:bg-slate-700"
                            >
                              <Play className="h-3.5 w-3.5 fill-current text-sky-400" />
                              QUICK 3D
                            </button>
                          </div>
                        ) : (
                          <div className="mt-3 text-center text-[11px] font-bold text-slate-400">
                            Tap to rotate into center
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          STAGE A2: INTERACTIVE U.S. TORNADO ALLEY MAP SELECTOR
         ===================================================================== */}
      {viewStage === 'us-map' && (
        <UsStormMapSelector
          selectedStormId={focusedStorm.id}
          onInspectStorm={(storm) => {
            setCustomStormOverride(storm);
            setViewStage('detail');
          }}
          onQuickLaunchStorm={(storm) => handleLaunchNow('historical-replay', storm)}
        />
      )}

      {/* =====================================================================
          STAGE A3: BUILD-YOUR-OWN HISTORICAL OUTBREAK TRACK DRAWER
         ===================================================================== */}
      {viewStage === 'custom' && (
        <CustomOutbreakBuilder
          onLaunchCustomStorm={(storm, mode) => handleLaunchNow(mode, storm)}
        />
      )}

      {/* =====================================================================
          STAGE B: IN-DEPTH HISTORICAL DOSSIER & STARTUP CONFIGURATION LAUNCHPAD
         ===================================================================== */}
      {viewStage === 'detail' && (
        <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
          {/* LEFT COLUMN (7 Cols): IN-DEPTH HISTORICAL STORM ENCYCLOPEDIA DOSSIER */}
          <div className="flex flex-col space-y-4 lg:col-span-7">
            {/* Storm Header Card */}
            <div className="rounded-3xl border border-white/15 bg-slate-900 p-5 shadow-xl">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-amber-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    {focusedStorm.nickname} • {focusedStorm.dossier.categoryBadge}
                  </span>
                  <h2 className="mt-0.5 text-2xl font-black text-white sm:text-3xl">
                    {focusedStorm.name} ({focusedStorm.date})
                  </h2>
                  <p className="text-xs font-bold text-sky-300">
                    {focusedStorm.region} • {focusedStorm.stormType}
                  </p>
                </div>
                <div
                  className={`flex flex-col items-center rounded-2xl bg-gradient-to-br ${efMeta.color} px-4 py-2 text-slate-950 shadow-lg`}
                >
                  <span className="text-lg font-black">
                    EF{focusedStorm.efRating}
                  </span>
                  <span className="text-[11px] font-extrabold">
                    {focusedStorm.maxWindMph} MPH
                  </span>
                </div>
              </div>

              {/* 4 Telemetry Pillars */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-2xl bg-slate-800/90 p-2.5 text-center">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Peak Wind
                  </div>
                  <div className="text-sm font-black text-white">
                    {focusedStorm.maxWindMph} mph
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-800/90 p-2.5 text-center">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Max Width
                  </div>
                  <div className="text-sm font-black text-white">
                    {focusedStorm.widthYards} yds ({(focusedStorm.widthYards / 1760).toFixed(1)} mi)
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-800/90 p-2.5 text-center">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Track Length
                  </div>
                  <div className="text-sm font-black text-white">
                    {focusedStorm.lengthMiles} miles
                  </div>
                </div>
                <div className="rounded-2xl bg-slate-800/90 p-2.5 text-center">
                  <div className="text-[10px] font-bold uppercase text-slate-400">
                    Duration
                  </div>
                  <div className="text-sm font-black text-white">
                    {focusedStorm.durationMinutes} minutes
                  </div>
                </div>
              </div>

              {/* Sub-Tabs for Deep Historical Exploration */}
              <div className="mt-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-950 p-1.5">
                {(
                  [
                    { id: 'overview', label: 'Science & Story', icon: BookOpen },
                    { id: 'timeline', label: 'Storm Timeline', icon: Clock },
                    { id: 'radar', label: 'Radar & Track Map', icon: Radar },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    onClick={() => setDossierTab(id)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-extrabold transition ${
                      dossierTab === id
                        ? 'bg-sky-400 text-slate-950 shadow'
                        : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                ))}
              </div>

              {/* DOSSIER TAB 1: SCIENCE, STORY & SAFETY LESSON */}
              {dossierTab === 'overview' && (
                <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-200">
                  <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-3.5">
                    <div className="mb-1 font-black uppercase tracking-wider text-sky-300">
                      🌪️ How the Storm Formed (Meteorology)
                    </div>
                    <p>{focusedStorm.dossier.meteorologicalSetup}</p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-3.5">
                    <div className="mb-1 font-black uppercase tracking-wider text-amber-300">
                      🔬 How It Changed Weather Science
                    </div>
                    <p>{focusedStorm.dossier.scientificLegacy}</p>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl border border-sky-400/30 bg-sky-950/50 p-3.5 text-sky-200">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <div>
                      <span className="font-black text-sky-300">DID YOU KNOW? </span>
                      {focusedStorm.funFact}
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-950/40 p-3.5 text-emerald-200">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    <div>
                      <span className="font-black text-emerald-300">
                        STORM CHASER SAFETY TAKEAWAY:{' '}
                      </span>
                      {focusedStorm.dossier.safetyLesson}
                    </div>
                  </div>
                </div>
              )}

              {/* DOSSIER TAB 2: MINUTE-BY-MINUTE CHRONOLOGICAL TIMELINE & CONE WIDTH LIFESPAN */}
              {dossierTab === 'timeline' && (
                <div className="mt-4 space-y-3">
                  {/* Visual Cone Diameter Lifespan Profile Bar Chart */}
                  <div className="rounded-2xl border border-sky-400/30 bg-slate-950/90 p-3.5">
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-black uppercase tracking-wider text-sky-300">
                        🌪️ Cone Size Across Lifespan (Touchdown → Peak → Rope-Out)
                      </span>
                      <span className="font-bold text-amber-300">
                        Peak: {focusedStorm.widthYards} yds ({(focusedStorm.widthYards / 1760).toFixed(1)} mi)
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {focusedStorm.path.map((wp, idx) => {
                        const wYards =
                          wp.widthYardsAtPoint ??
                          Math.round(
                            focusedStorm.widthYards * (wp.intensityScale ?? 0.8)
                          );
                        const pct = Math.max(
                          18,
                          Math.min(100, Math.round((wYards / 4600) * 100))
                        );
                        return (
                          <div
                            key={idx}
                            className="flex flex-col items-center justify-end rounded-xl bg-slate-900 p-2 text-center"
                          >
                            {/* Visual Funnel Cone Trapezoid Indicator */}
                            <div className="flex h-12 w-full items-center justify-center">
                              <div
                                style={{ width: `${pct}%` }}
                                className="h-9 rounded-b-xl rounded-t-sm bg-gradient-to-b from-sky-400 via-amber-400 to-rose-500 shadow"
                              />
                            </div>
                            <span className="mt-1 text-xs font-black text-white">
                              {wYards} yds
                            </span>
                            <span className="w-full truncate text-[10px] text-slate-400">
                              {wp.landmark?.split('(')[0] ?? `Pt ${idx + 1}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {focusedStorm.dossier.timeline.map((ev, idx) => {
                    const evEf = EF_SCALE_GUIDE[ev.efAtMoment] ?? EF_SCALE_GUIDE[3];
                    return (
                      <div
                        key={idx}
                        className="flex items-start gap-3 rounded-2xl border border-white/10 bg-slate-800/70 p-3"
                      >
                        <div className="flex flex-col items-center gap-1">
                          <span className="rounded-lg bg-slate-950 px-2 py-1 font-mono text-[10px] font-black text-sky-300">
                            {ev.time}
                          </span>
                          <span
                            className={`rounded-md bg-gradient-to-br ${evEf.color} px-2 py-0.5 text-[10px] font-black text-slate-950`}
                          >
                            EF{ev.efAtMoment}
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-extrabold text-white">
                            {ev.title}
                          </div>
                          <p className="mt-0.5 text-xs leading-relaxed text-slate-300">
                            {ev.detail}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* DOSSIER TAB 3: ARCHIVED NOAA NEXRAD RADAR & GPS TRACK MAP */}
              {dossierTab === 'radar' && (
                <div className="mt-4 space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {/* Left: OpenStreetMap GPS Ground Track */}
                    <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950">
                      <div className="border-b border-white/10 px-3 py-1.5 text-[11px] font-extrabold text-sky-300">
                        🗺️ OpenStreetMap GPS Track ({focusedStorm.lengthMiles} mi)
                      </div>
                      <div className="relative h-40">
                        <img
                          src={osmTileUrl}
                          alt={focusedStorm.name}
                          crossOrigin="anonymous"
                          className="h-full w-full object-cover opacity-85"
                        />
                        <svg
                          viewBox="0 0 100 100"
                          preserveAspectRatio="none"
                          className="pointer-events-none absolute inset-0 h-full w-full"
                        >
                          <polyline
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            points={polylinePoints}
                          />
                          {focusedStorm.path.map((wp, idx) => (
                            <circle
                              key={idx}
                              cx={toSvgCoord(wp.x)}
                              cy={toSvgCoord(wp.z)}
                              r="3.8"
                              fill={idx === 0 ? '#22c55e' : '#facc15'}
                              stroke="#0f172a"
                              strokeWidth="1.2"
                            />
                          ))}
                        </svg>
                      </div>
                    </div>

                    {/* Right: Historical NOAA NEXRAD Reflectivity Archive Preview */}
                    <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950">
                      <div className="border-b border-white/10 px-3 py-1.5 text-[11px] font-extrabold text-fuchsia-300">
                        📡 NOAA NEXRAD {focusedStorm.nexrad.stationId} ({peakRadarUtc})
                      </div>
                      <div className="relative flex h-40 items-center justify-center bg-slate-950">
                        <img
                          src={osmTileUrl}
                          alt=""
                          crossOrigin="anonymous"
                          className="absolute inset-0 h-full w-full object-cover opacity-35"
                        />
                        {focusedStorm.nexrad.hasDigitalNexrad ? (
                          <img
                            src={nexradWmsUrl}
                            alt="Historical NOAA NEXRAD Scan"
                            crossOrigin="anonymous"
                            className="relative z-10 h-full w-full object-cover"
                          />
                        ) : (
                          <div className="relative z-10 p-4 text-center text-xs text-amber-300">
                            Pre-Digital Radar Era ({focusedStorm.date}) — 3D Simulation Reconstructs the Supercell Hook Echo!
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-slate-800/70 p-3 text-xs text-slate-200">
                    <div className="mb-1 font-extrabold text-sky-300">
                      📡 {focusedStorm.nexrad.stationName}:
                    </div>
                    <p>{focusedStorm.nexrad.radarHistoryNote}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {focusedStorm.path.map((wp, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[11px] text-slate-300"
                        >
                          <MapPin className="h-3 w-3 text-amber-400" />
                          {wp.landmark}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN (5 Cols): CUSTOMIZABLE STARTUP OPTIONS LAUNCHPAD */}
          <div className="flex flex-col justify-between rounded-3xl border border-sky-400/30 bg-slate-900 p-5 shadow-2xl lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                <Sliders className="h-5 w-5 text-sky-400" />
                <div>
                  <h3 className="text-base font-black text-white">
                    Simulation Startup Options
                  </h3>
                  <p className="text-xs text-slate-400">
                    Customize your 3D map, radar layer, and steering mode before launch
                  </p>
                </div>
              </div>

              {/* Option 1: Experience Mode */}
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  1. Camera & Driving Mode
                </label>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  <button
                    onClick={() => setLaunchMode('historical-replay')}
                    className={`flex flex-col items-start rounded-2xl border p-2.5 text-left transition ${
                      launchMode === 'historical-replay'
                        ? 'border-sky-400 bg-sky-500/20 shadow'
                        : 'border-white/10 bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-xs font-black text-white">
                      <Navigation className="h-3.5 w-3.5 text-sky-400" />
                      3D Map
                    </div>
                    <span className="mt-1 text-[10px] leading-snug text-slate-300">
                      Overhead NOAA GPS replay
                    </span>
                  </button>

                  <button
                    onClick={() => setLaunchMode('storm-chaser')}
                    className={`flex flex-col items-start rounded-2xl border p-2.5 text-left transition ${
                      launchMode === 'storm-chaser'
                        ? 'border-amber-400 bg-amber-500/20 shadow ring-1 ring-amber-400'
                        : 'border-white/10 bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-xs font-black text-amber-300">
                      <Compass className="h-3.5 w-3.5 text-amber-400" />
                      Drive Truck
                    </div>
                    <span className="mt-1 text-[10px] leading-snug text-slate-300">
                      Chase on highways at true scale
                    </span>
                  </button>

                  <button
                    onClick={() => setLaunchMode('first-person')}
                    className={`flex flex-col items-start rounded-2xl border p-2.5 text-left transition ${
                      launchMode === 'first-person'
                        ? 'border-fuchsia-400 bg-fuchsia-500/20 shadow ring-1 ring-fuchsia-400'
                        : 'border-white/10 bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-xs font-black text-fuchsia-300">
                      <Sparkles className="h-3.5 w-3.5 text-fuchsia-400" />
                      1st-Person
                    </div>
                    <span className="mt-1 text-[10px] leading-snug text-slate-300">
                      Gyro look & storm photography
                    </span>
                  </button>

                  <button
                    onClick={() => setLaunchMode('free-steer')}
                    className={`flex flex-col items-start rounded-2xl border p-2.5 text-left transition ${
                      launchMode === 'free-steer'
                        ? 'border-emerald-400 bg-emerald-500/20 shadow'
                        : 'border-white/10 bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-1 text-xs font-black text-white">
                      <Hand className="h-3.5 w-3.5 text-emerald-400" />
                      Free Steer
                    </div>
                    <span className="mt-1 text-[10px] leading-snug text-slate-300">
                      Drag tornado path anywhere
                    </span>
                  </button>
                </div>
              </div>

              {/* Option 2: 3D Ground Cartography Basemap */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  <Globe className="h-3.5 w-3.5 text-sky-400" />
                  2. 3D Ground Map Layer
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'osm-standard', label: '🗺️ Street Map (OSM)' },
                      { id: 'esri-satellite', label: '🛰️ Satellite Imagery' },
                      { id: 'carto-dark', label: '🌙 Dark Radar Map' },
                      { id: 'biome-procedural', label: '🌲 3D Biome Colors' },
                    ] as { id: MapBasemapStyle; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setLaunchMapStyle(m.id)}
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-extrabold transition ${
                        launchMapStyle === m.id
                          ? 'border-sky-300 bg-sky-400 text-slate-950 shadow'
                          : 'border-white/10 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Option 3: Initial Weather Radar / Science Overlay */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  <Radar className="h-3.5 w-3.5 text-sky-400" />
                  3. Starting Weather Radar Overlay
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'none', label: '🌪️ Clean 3D Funnel', icon: Compass },
                      {
                        id: 'noaa-nexrad',
                        label: `📡 NOAA NEXRAD (${focusedStorm.nexrad.stationId})`,
                        icon: Radar,
                      },
                      { id: 'radar', label: '🌀 3D Hook Scanner', icon: Radar },
                      { id: 'velocity', label: '🟢🔴 Doppler Velocity', icon: Radar },
                      { id: 'wind', label: '💨 3D Wind Arrows', icon: Wind },
                      { id: 'swath', label: '🔥 Damage Heatmap', icon: Flame },
                      { id: 'debris', label: '🎯 Debris Rings', icon: Layers },
                    ] as const
                  ).map(({ id, label }) => (
                    <button
                      key={id}
                      onClick={() => setLaunchOverlay(id)}
                      className={`truncate rounded-xl border px-2.5 py-2 text-left text-xs font-extrabold transition ${
                        launchOverlay === id
                          ? 'border-sky-300 bg-sky-400 text-slate-950 shadow'
                          : 'border-white/10 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Option 4: Sky Lighting & Playback Speed */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    4. Sky Lighting
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'historical', label: 'Auto' },
                        { id: 'daylight', label: 'Day' },
                        { id: 'night', label: 'Night' },
                      ] as const
                    ).map((l) => (
                      <button
                        key={l.id}
                        onClick={() => setLaunchLighting(l.id)}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                          launchLighting === l.id
                            ? 'border-amber-300 bg-amber-400 text-slate-950'
                            : 'border-white/10 bg-slate-800 text-slate-300'
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                    <Gauge className="h-3.5 w-3.5 text-sky-400" />
                    5. Storm Speed
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { val: 0.5, label: '0.5x Slow' },
                      { val: 1.0, label: '1x Normal' },
                      { val: 2.0, label: '2x Fast' },
                    ].map((s) => (
                      <button
                        key={s.val}
                        onClick={() => setLaunchSpeed(s.val)}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                          launchSpeed === s.val
                            ? 'border-sky-300 bg-sky-400 text-slate-950'
                            : 'border-white/10 bg-slate-800 text-slate-300'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Option 5: Real GIS Elevation, 3D Highways & Cone Lifespan Swath Toggles */}
              <div className="grid grid-cols-3 gap-1.5 pt-1">
                <button
                  onClick={() => setShowConeLifespanSwath(!showConeLifespanSwath)}
                  className={`rounded-xl border py-2 text-[11px] font-black transition ${
                    showConeLifespanSwath
                      ? 'border-sky-400/50 bg-sky-500/20 text-sky-300'
                      : 'border-white/10 bg-slate-800 text-slate-400'
                  }`}
                >
                  {showConeLifespanSwath ? '📐 Cone Lifespan: ON' : '📐 Cone Lifespan: OFF'}
                </button>
                <button
                  onClick={() => setShow3DRoads(!show3DRoads)}
                  className={`rounded-xl border py-2 text-[11px] font-black transition ${
                    show3DRoads
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                      : 'border-white/10 bg-slate-800 text-slate-400'
                  }`}
                >
                  {show3DRoads ? '🛣️ 3D Roads: ON' : '🛣️ 3D Roads: OFF'}
                </button>
                <button
                  onClick={() => setUseRealElevation(!useRealElevation)}
                  className={`rounded-xl border py-2 text-[11px] font-black transition ${
                    useRealElevation
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/10 bg-slate-800 text-slate-400'
                  }`}
                >
                  {useRealElevation ? '⛰️ USGS DEM: ON' : '⛰️ USGS DEM: OFF'}
                </button>
              </div>
            </div>

            {/* FINAL LAUNCH CTA BUTTON */}
            <div className="mt-5 border-t border-white/10 pt-4">
              <button
                onClick={() => handleLaunchNow()}
                className="flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 py-4 text-base font-black tracking-wide text-slate-950 shadow-[0_0_30px_rgba(56,189,248,0.4)] transition hover:brightness-110 active:scale-[0.99]"
              >
                <Play className="h-5 w-5 fill-current" />
                START 3D SIMULATION • {focusedStorm.name.toUpperCase()}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
