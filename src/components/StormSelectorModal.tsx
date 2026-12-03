/**
 * @fileoverview Netflix-Style Turnstile Carousel & Storm Overview Launchpad.
 *
 * - **Stage A (`turnstile`)**: Clean full-screen 3D coverflow turnstile with zero top filter
 *   clutter. Includes all 15 historical storms plus dedicated **Build Your Own Storm** and
 *   **U.S. Tornado Alley Map** cards directly inside the turnstile itself.
 * - **Stage B (`detail`)**: Displays `StormDossierCard` (Hero Photo, Science, Clickable Map
 *   Timeline, Radar) alongside uniform-styled Startup Options and the **Launch 3D** CTA.
 */

import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Flame,
  Gauge,
  Globe,
  Hand,
  Layers,
  Map,
  Navigation,
  Pencil,
  Play,
  Radar,
  Sliders,
  Sparkles,
  Sun,
  Wind,
  X,
} from 'lucide-react';
import {
  EF_SCALE_GUIDE,
  HISTORICAL_TORNADOES,
} from '../data/historicalTornadoes';
import { EntitlementService } from '../services/EntitlementService';
import { GeoProjection } from '../services/GeoProjection';
import { TILE_PROVIDERS } from '../services/MapTileService';
import type {
  HistoricalTornado,
  MapBasemapStyle,
  SimulationLaunchConfig,
  TerrainSettings,
  WeatherOverlayMode,
} from '../types/sandbox';
import { CustomOutbreakBuilder } from './CustomOutbreakBuilder';
import { StormDossierCard } from './StormDossierCard';
import { UsStormMapSelector } from './UsStormMapSelector';

export interface StormSelectorModalProps {
  isOpen: boolean;
  currentTornado: HistoricalTornado;
  canDismiss: boolean;
  defaultTerrain?: TerrainSettings;
  defaultSpeed?: number;
  onInspectMoment?: () => void;
  onRequestProUnlock?: () => void;
  onStartSimulation: (config: SimulationLaunchConfig) => void;
  onClose: () => void;
}

type TurnstileItem =
  | { kind: 'storm'; storm: HistoricalTornado }
  | { kind: 'custom-builder' }
  | { kind: 'us-map' };

const TURNSTILE_ITEMS: TurnstileItem[] = [
  ...HISTORICAL_TORNADOES.map(
    (storm): TurnstileItem => ({ kind: 'storm', storm })
  ),
  ...(EntitlementService.isCustomContentEnabled()
    ? [{ kind: 'custom-builder' as const }]
    : []),
  { kind: 'us-map' },
];

export const StormSelectorModal: React.FC<StormSelectorModalProps> = ({
  isOpen,
  currentTornado,
  canDismiss,
  defaultTerrain,
  defaultSpeed = 1.0,
  onInspectMoment,
  onRequestProUnlock,
  onStartSimulation,
  onClose,
}) => {
  const [activeIndex, setActiveIndex] = useState<number>(() => {
    const idx = HISTORICAL_TORNADOES.findIndex((t) => t.id === currentTornado.id);
    return idx >= 0 ? idx : 0;
  });

  const [viewStage, setViewStage] = useState<
    'turnstile' | 'us-map' | 'custom' | 'detail'
  >('turnstile');
  const [customStormOverride, setCustomStormOverride] =
    useState<HistoricalTornado | null>(null);

  const [launchMode, setLaunchMode] = useState<
    'historical-replay' | 'free-steer' | 'storm-chaser' | 'first-person'
  >('historical-replay');
  const [launchMapStyle, setLaunchMapStyle] = useState<MapBasemapStyle>(
    defaultTerrain?.mapStyle ?? 'osm-standard'
  );
  const [launchOverlay, setLaunchOverlay] =
    useState<WeatherOverlayMode>('none');
  const [launchLighting, setLaunchLighting] = useState<
    'historical' | 'daylight' | 'night'
  >('historical');
  const [launchSpeed, setLaunchSpeed] = useState<number>(defaultSpeed);
  const [useRealElevation, setUseRealElevation] = useState<boolean>(
    defaultTerrain?.useRealElevation ?? true
  );
  const [show3DRoads, setShow3DRoads] = useState<boolean>(
    defaultTerrain?.show3DRoads ?? true
  );
  const [showConeLifespanSwath, setShowConeLifespanSwath] = useState<boolean>(
    defaultTerrain?.showConeLifespanSwath ?? true
  );
  const [showSetupOptions, setShowSetupOptions] = useState<boolean>(false);

  if (!isOpen) return null;

  const safeIndex = Math.min(
    TURNSTILE_ITEMS.length - 1,
    Math.max(0, activeIndex)
  );
  const activeItem = TURNSTILE_ITEMS[safeIndex];
  const focusedStorm =
    customStormOverride ??
    (activeItem.kind === 'storm' ? activeItem.storm : HISTORICAL_TORNADOES[0]);

  const handleStepCard = (delta: number) => {
    setActiveIndex((prev) => {
      const next = prev + delta;
      if (next < 0) return TURNSTILE_ITEMS.length - 1;
      if (next >= TURNSTILE_ITEMS.length) return 0;
      return next;
    });
  };

  const handleSelectItem = (index: number, item: TurnstileItem) => {
    if (index !== safeIndex) {
      setActiveIndex(index);
      return;
    }
    if (item.kind === 'custom-builder') {
      if (!EntitlementService.isFeatureUnlocked('custom-outbreak')) {
        onRequestProUnlock?.();
        return;
      }
      setViewStage('custom');
    } else if (item.kind === 'us-map') {
      setViewStage('us-map');
    } else {
      if (!EntitlementService.isStormUnlocked(item.storm.id)) {
        onRequestProUnlock?.();
        return;
      }
      setCustomStormOverride(null);
      setViewStage('detail');
    }
  };

  const computeInitialTimeOfDay = (storm: HistoricalTornado): number => {
    if (launchLighting === 'daylight') return 0.72;
    if (launchLighting === 'night') return 0.14;
    const isNocturnal = /night|nocturnal/i.test(
      storm.name + ' ' + storm.stormType
    );
    return isNocturnal ? 0.18 : 0.58;
  };

  const handleLaunchNow = (
    overrideMode?:
      | 'historical-replay'
      | 'free-steer'
      | 'storm-chaser'
      | 'first-person',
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

  const toSvgCoord = (worldVal: number) =>
    Math.min(92, Math.max(8, ((worldVal + 55) / 110) * 100));

  return (
    <div
      className={`doppler-grid-bg fixed inset-0 z-50 flex flex-col text-slate-100 ${
        canDismiss ? 'bg-[#070a10]/95 backdrop-blur-xl' : 'bg-[#070a10]'
      }`}
    >
      {/* CLEAN HEADER BAR (NWS Doppler Tactical Header) */}
      <div className="doppler-header flex items-center justify-between gap-2 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          {viewStage !== 'turnstile' ? (
            <button
              onClick={() => {
                setCustomStormOverride(null);
                setViewStage('turnstile');
              }}
              className="flex h-9 items-center gap-2 whitespace-nowrap rounded-md border border-slate-600/80 bg-[#131b2b] px-3.5 text-xs font-bold uppercase tracking-wider text-sky-300 hover:border-sky-400/70 hover:bg-[#192338] active:scale-95"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Turnstile</span>
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-md border border-sky-400/60 bg-sky-500/20 text-sky-300">
                <Wind className="h-5 w-5" />
              </div>
              <div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-sky-400">
                  NWS Doppler Archive
                </div>
                <h1 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                  TORNADO ALLEY 3D
                </h1>
              </div>
            </div>
          )}
        </div>

        {canDismiss && (
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* STAGE A: CLEAN FULL-SCREEN 3D TURNSTILE (Storms + Build Storm + U.S. Map) */}
      {viewStage === 'turnstile' && (
        <div className="flex flex-1 flex-col items-center justify-center overflow-hidden px-4 py-4 sm:px-8">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center">
            <div className="mb-3 flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/80 px-4 py-1.5 shadow-lg">
              <Sparkles className="h-4 w-4 text-sky-400" />
              <span className="text-xs font-black uppercase tracking-wider text-slate-200">
                {safeIndex + 1} / {TURNSTILE_ITEMS.length} • Tap Center Card
              </span>
            </div>

            <div className="relative flex h-[410px] w-full items-center justify-center sm:h-[460px]">
              <button
                onClick={() => handleStepCard(-1)}
                className="absolute left-1 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-900/90 text-white shadow-2xl backdrop-blur transition hover:bg-sky-400 hover:text-slate-950 active:scale-90 sm:left-4 sm:h-14 sm:w-14"
                aria-label="Previous Card"
              >
                <ChevronLeft className="h-7 w-7" />
              </button>

              <button
                onClick={() => handleStepCard(1)}
                className="absolute right-1 z-30 flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-slate-900/90 text-white shadow-2xl backdrop-blur transition hover:bg-sky-400 hover:text-slate-950 active:scale-90 sm:right-4 sm:h-14 sm:w-14"
                aria-label="Next Card"
              >
                <ChevronRight className="h-7 w-7" />
              </button>

              <div className="relative flex h-full w-full items-center justify-center">
                {TURNSTILE_ITEMS.map((item, idx) => {
                  let offset = idx - safeIndex;
                  const half = Math.floor(TURNSTILE_ITEMS.length / 2);
                  if (offset > half) offset -= TURNSTILE_ITEMS.length;
                  if (offset < -half) offset += TURNSTILE_ITEMS.length;
                  if (Math.abs(offset) > 2) return null;

                  const isCenter = offset === 0;
                  const isMobile =
                    typeof window !== 'undefined' && window.innerWidth < 640;
                  const translateX = offset * (isMobile ? 175 : 270);
                  const scale = isCenter
                    ? 1.04
                    : Math.abs(offset) === 1
                    ? 0.84
                    : 0.68;
                  const rotateY = offset * -18;
                  const zIndex = 20 - Math.abs(offset) * 5;
                  const opacity = isCenter
                    ? 1
                    : Math.abs(offset) === 1
                    ? 0.72
                    : 0.35;

                  if (item.kind !== 'storm') {
                    const isCustom = item.kind === 'custom-builder';
                    return (
                      <div
                        key={item.kind}
                        onClick={() => handleSelectItem(idx, item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            handleSelectItem(idx, item);
                          }
                        }}
                        style={{
                          transform: `translateX(${translateX}px) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
                          zIndex,
                          opacity,
                        }}
                        className={`absolute flex h-[380px] w-[285px] cursor-pointer flex-col items-center justify-between overflow-hidden rounded-xl border p-6 text-center transition-all duration-300 sm:h-[425px] sm:w-[340px] ${
                          isCenter
                            ? isCustom
                              ? 'border-emerald-400 bg-slate-900 shadow-[0_0_50px_rgba(52,211,153,0.3)] ring-2 ring-emerald-400'
                              : 'border-sky-400 bg-slate-900 shadow-[0_0_50px_rgba(56,189,248,0.3)] ring-2 ring-sky-400'
                            : 'border-white/15 bg-slate-900/90'
                        }`}
                      >
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-sky-300">
                          {isCustom ? (
                            <Pencil className="h-8 w-8 text-emerald-400" />
                          ) : (
                            <Map className="h-8 w-8 text-sky-400" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center justify-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                            <span>
                              {isCustom ? 'Sandbox Creator' : 'Geographic Explorer'}
                            </span>
                            {isCustom &&
                              !EntitlementService.isFeatureUnlocked('custom-outbreak') && (
                                <span className="rounded border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-black text-amber-300">
                                  PRO
                                </span>
                              )}
                          </div>
                          <h3 className="mt-1 text-2xl font-black text-white">
                            {isCustom ? 'Build a Storm' : 'U.S. Storm Map'}
                          </h3>
                          <p className="mt-2 text-xs leading-relaxed text-slate-300">
                            {isCustom
                              ? 'Draw your own tornado path on real maps, pick an EF rating, and chase it!'
                              : `Explore all ${HISTORICAL_TORNADOES.length} historical tornadoes pinned across the U.S.`}
                          </p>
                        </div>
                        {isCenter ? (
                          <div
                            className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-black text-slate-950 ${
                              isCustom ? 'bg-emerald-400' : 'bg-sky-400'
                            }`}
                          >
                            {isCustom ? 'Open Builder →' : 'Open Map →'}
                          </div>
                        ) : (
                          <div className="text-[11px] font-bold text-slate-400">
                            Tap to center
                          </div>
                        )}
                      </div>
                    );
                  }

                  const { storm } = item;
                  const cardEf =
                    EF_SCALE_GUIDE[storm.efRating] ?? EF_SCALE_GUIDE[3];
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

                  return (
                    <div
                      key={storm.id}
                      onClick={() => handleSelectItem(idx, item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          handleSelectItem(idx, item);
                        }
                      }}
                      style={{
                        transform: `translateX(${translateX}px) scale(${scale}) perspective(1000px) rotateY(${rotateY}deg)`,
                        zIndex,
                        opacity,
                      }}
                      className={`group absolute flex h-[380px] w-[285px] cursor-pointer flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition-all duration-300 sm:h-[425px] sm:w-[340px] sm:p-5 ${
                        isCenter
                          ? 'border-sky-400 bg-slate-900 shadow-[0_0_50px_rgba(56,189,248,0.35)] ring-2 ring-sky-400'
                          : 'border-white/15 bg-slate-900/90 hover:border-white/40'
                      }`}
                    >
                      <div>
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-extrabold text-sky-300">
                            {storm.date} • {storm.state}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {!EntitlementService.isStormUnlocked(storm.id) && (
                              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-black text-amber-300 border border-amber-400/40">
                                PRO
                              </span>
                            )}
                            <span
                              className={`rounded-xl bg-gradient-to-br ${cardEf.color} px-3 py-1 text-xs font-black text-slate-950 shadow`}
                            >
                              EF{storm.efRating}
                            </span>
                          </div>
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

                      <div className="relative my-2.5 h-32 w-full overflow-hidden rounded-2xl border border-white/15 bg-slate-950 sm:h-36">
                        <img
                          src={cardMapUrl}
                          alt={storm.name}
                          crossOrigin="anonymous"
                          loading="lazy"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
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
                          📡 {storm.nexrad.stationId}
                        </div>
                        <div className="absolute bottom-1.5 right-2 rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
                          {storm.durationMinutes} min
                        </div>
                      </div>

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
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setCustomStormOverride(null);
                              setViewStage('detail');
                            }}
                            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-sky-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow hover:bg-sky-300 active:scale-95"
                          >
                            <BookOpen className="h-4 w-4 shrink-0" />
                            <span>Storm Overview →</span>
                          </button>
                        ) : (
                          <div className="mt-3 text-center text-[11px] font-bold text-slate-400">
                            Tap to center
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

      {/* STAGE A2: INTERACTIVE U.S. TORNADO ALLEY MAP SELECTOR */}
      {viewStage === 'us-map' && (
        <UsStormMapSelector
          selectedStormId={focusedStorm.id}
          onInspectStorm={(storm) => {
            setCustomStormOverride(storm);
            setViewStage('detail');
          }}
          onQuickLaunchStorm={(storm) =>
            handleLaunchNow('historical-replay', storm)
          }
        />
      )}

      {/* STAGE A3: BUILD-YOUR-OWN HISTORICAL OUTBREAK TRACK DRAWER */}
      {viewStage === 'custom' && (
        <CustomOutbreakBuilder
          onLaunchCustomStorm={(storm, mode) => handleLaunchNow(mode, storm)}
        />
      )}

      {/* STAGE B: STORM OVERVIEW & UNIFORM LAUNCHPAD */}
      {viewStage === 'detail' && (
        <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
          {/* Mobile-First Immediate Launch Strip (Visible at top without scrolling) */}
          <div className="grid grid-cols-2 gap-2.5 lg:hidden">
            <button
              onClick={() => handleLaunchNow('historical-replay')}
              className="flex items-center justify-center gap-2 rounded-2xl bg-sky-400 px-4 py-3 text-xs font-black text-slate-950 shadow-lg active:scale-95"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Watch 3D</span>
            </button>
            <button
              onClick={() => handleLaunchNow('storm-chaser')}
              className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 px-4 py-3 text-xs font-black text-slate-950 shadow-lg active:scale-95"
            >
              <Compass className="h-4 w-4" />
              <span>Storm Chaser</span>
            </button>
          </div>

          <div className="flex flex-col space-y-4 lg:col-span-7">
            <StormDossierCard
              storm={focusedStorm}
              onInspectMoment={onInspectMoment}
            />
          </div>

          <div className="doppler-panel flex flex-col justify-between rounded-xl border-sky-400/30 p-5 lg:col-span-5">
            <div className="space-y-4">
              {/* Primary 1-Tap Launch CTAs */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
                <button
                  onClick={() => handleLaunchNow()}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 px-6 py-3.5 text-sm font-black tracking-wide text-slate-950 shadow-[0_0_24px_rgba(56,189,248,0.4)] transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Launch 3D</span>
                </button>
                <button
                  onClick={() => handleLaunchNow('storm-chaser')}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 px-5 py-3.5 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 active:scale-[0.99]"
                >
                  <Compass className="h-4 w-4" />
                  <span>Drive Storm Chaser</span>
                </button>
              </div>

              {/* Collapsible Options Accordion (Defaults to Collapsed) */}
              <button
                onClick={() => setShowSetupOptions((prev) => !prev)}
                className="flex w-full items-center justify-between gap-2 rounded-2xl border border-white/10 bg-slate-950/80 px-4 py-3 text-left transition hover:border-sky-400/40"
              >
                <div className="flex items-center gap-2.5">
                  <Sliders className="h-4 w-4 text-sky-400" />
                  <span className="text-xs font-black uppercase tracking-wider text-white">
                    Customize Options
                  </span>
                </div>
                {showSetupOptions ? (
                  <ChevronUp className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                )}
              </button>

              {showSetupOptions && (
                <div className="space-y-4 border-t border-white/10 pt-3">

              {/* 1. Mode */}
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  1. Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'historical-replay', label: '3D Map', icon: Navigation },
                      { id: 'storm-chaser', label: 'Storm Chaser', icon: Compass },
                      { id: 'first-person', label: '1st-Person', icon: Sparkles },
                      { id: 'free-steer', label: 'Steer', icon: Hand },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => setLaunchMode(id)}
                      className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
                        launchMode === id
                          ? 'border-sky-300 bg-sky-400 text-slate-950 shadow'
                          : 'border-white/10 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 2. Map Layer */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  <Globe className="h-3.5 w-3.5 text-sky-400" />
                  2. Map Layer
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'osm-standard', label: '🗺️ Street' },
                      { id: 'esri-satellite', label: '🛰️ Satellite' },
                      { id: 'carto-dark', label: '🌙 Dark' },
                      { id: 'biome-procedural', label: '🌲 3D' },
                    ] as { id: MapBasemapStyle; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setLaunchMapStyle(m.id)}
                      className={`flex items-center justify-center whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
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

              {/* 3. Weather Overlay */}
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                  <Radar className="h-3.5 w-3.5 text-sky-400" />
                  3. Radar Overlay
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'none', label: 'Clean', icon: Compass },
                      { id: 'noaa-nexrad', label: 'NEXRAD', icon: Radar },
                      { id: 'radar', label: 'Hook Echo', icon: Radar },
                      { id: 'velocity', label: 'Velocity', icon: Radar },
                      { id: 'wind', label: 'Wind', icon: Wind },
                      { id: 'swath', label: 'Damage', icon: Flame },
                      { id: 'debris', label: 'Debris', icon: Layers },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => setLaunchOverlay(id)}
                      className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-xs font-extrabold transition ${
                        launchOverlay === id
                          ? 'border-sky-300 bg-sky-400 text-slate-950 shadow'
                          : 'border-white/10 bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* 4. Sky & Speed */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-slate-300">
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                    4. Sky
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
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
                        className={`whitespace-nowrap rounded-xl border px-2 py-2.5 text-xs font-extrabold transition ${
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
                    5. Speed
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { val: 0.5, label: '0.5x' },
                      { val: 1.0, label: '1x' },
                      { val: 2.0, label: '2x' },
                    ].map((s) => (
                      <button
                        key={s.val}
                        onClick={() => setLaunchSpeed(s.val)}
                        className={`whitespace-nowrap rounded-xl border px-2 py-2.5 text-xs font-extrabold transition ${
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

              {/* 5. 3D Layers */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  onClick={() => setShowConeLifespanSwath(!showConeLifespanSwath)}
                  className={`whitespace-nowrap rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                    showConeLifespanSwath
                      ? 'border-sky-400/50 bg-sky-500/20 text-sky-300'
                      : 'border-white/10 bg-slate-800 text-slate-400'
                  }`}
                >
                  📐 Cone
                </button>
                <button
                  onClick={() => setShow3DRoads(!show3DRoads)}
                  className={`whitespace-nowrap rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                    show3DRoads
                      ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                      : 'border-white/10 bg-slate-800 text-slate-400'
                  }`}
                >
                  🛣️ Roads
                </button>
                <button
                  onClick={() => setUseRealElevation(!useRealElevation)}
                  className={`whitespace-nowrap rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                    useRealElevation
                      ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-white/10 bg-slate-800 text-slate-400'
                  }`}
                >
                  ⛰️ Terrain
                </button>
              </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
