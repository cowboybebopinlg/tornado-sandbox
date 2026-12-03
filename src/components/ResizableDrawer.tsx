/**
 * @fileoverview Unified, Resizable Command Drawer for the Runtime 3D Map.
 *
 * - Desktop / Landscape (>= 640px): Left-docked drawer with a draggable right-edge handle.
 * - Mobile Portrait (< 640px): Bottom-docked sheet with a draggable top grip handle.
 * - Persists user-chosen width/height in localStorage and uses a light backdrop so
 *   live 3D storm/layer changes remain visible behind/beside the drawer.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Box,
  Camera,
  Compass,
  Crosshair,
  FileText,
  Flame,
  Gauge,
  Globe,
  Layers,
  Map,
  Navigation,
  Radar,
  RotateCcw,
  Settings,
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
  HistoricalTornado,
  LiveTelemetry,
  MapBasemapStyle,
  TerrainSettings,
  WeatherOverlayMode,
  WeatherSettings,
} from '../types/sandbox';
import { MaterialSlider } from './MaterialSlider';
import { SecondaryButton } from './ui/primitives';

export type DrawerTab = 'storm' | 'lab' | 'layers' | 'more';

export interface ResizableDrawerProps {
  isOpen: boolean;
  activeTab: DrawerTab;
  onChangeTab: (tab: DrawerTab) => void;
  onClose: () => void;
  selectedTornado: HistoricalTornado;
  weather: WeatherSettings;
  onChangeWeather: (w: WeatherSettings) => void;
  terrain: TerrainSettings;
  onChangeTerrain: (t: TerrainSettings) => void;
  overlayMode: WeatherOverlayMode;
  onChangeOverlay: (mode: WeatherOverlayMode) => void;
  telemetry: LiveTelemetry;
  isMuted: boolean;
  photoCount: number;
  missionCount: number;
  xrStatus: XrStatus;
  onToggleMute: () => void;
  onRecenterCamera: () => void;
  onResetTown: () => void;
  onToggleXrTabletop: () => void;
  onOpenCurrentStormDetails: () => void;
  onOpenStormArchive: () => void;
  onOpenSettings: () => void;
  onOpenScrapbook: () => void;
  onOpenMissions: () => void;
  onOpenCredits: () => void;
}

const WIDTH_STORAGE_KEY = 'tornado-drawer-width-px';
const HEIGHT_STORAGE_KEY = 'tornado-drawer-height-vh';
const DEFAULT_WIDTH_PX = 340;
const MIN_WIDTH_PX = 280;
const MAX_WIDTH_PX = 560;
const DEFAULT_HEIGHT_VH = 56;
const MIN_HEIGHT_VH = 32;
const MAX_HEIGHT_VH = 88;

function loadStoredNumber(key: string, fallback: number, min: number, max: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(max, Math.max(min, parsed));
  } catch {
    return fallback;
  }
}

export const ResizableDrawer: React.FC<ResizableDrawerProps> = ({
  isOpen,
  activeTab,
  onChangeTab,
  onClose,
  selectedTornado,
  weather,
  onChangeWeather,
  terrain,
  onChangeTerrain,
  overlayMode,
  onChangeOverlay,
  telemetry,
  isMuted,
  photoCount,
  missionCount,
  xrStatus,
  onToggleMute,
  onRecenterCamera,
  onResetTown,
  onToggleXrTabletop,
  onOpenCurrentStormDetails,
  onOpenStormArchive,
  onOpenSettings,
  onOpenScrapbook,
  onOpenMissions,
  onOpenCredits,
}) => {
  const [widthPx, setWidthPx] = useState<number>(() =>
    loadStoredNumber(WIDTH_STORAGE_KEY, DEFAULT_WIDTH_PX, MIN_WIDTH_PX, MAX_WIDTH_PX)
  );
  const [heightVh, setHeightVh] = useState<number>(() =>
    loadStoredNumber(HEIGHT_STORAGE_KEY, DEFAULT_HEIGHT_VH, MIN_HEIGHT_VH, MAX_HEIGHT_VH)
  );
  const [isDesktop, setIsDesktop] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [isDragging, setIsDragging] = useState(false);

  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startWidth: number;
    startHeight: number;
  } | null>(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const handleResizeStart = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDragging(true);
      dragStartRef.current = {
        pointerX: e.clientX,
        pointerY: e.clientY,
        startWidth: widthPx,
        startHeight: heightVh,
      };
    },
    [widthPx, heightVh]
  );

  const handleResizeMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragStartRef.current) return;
      if (isDesktop) {
        const deltaX = e.clientX - dragStartRef.current.pointerX;
        const maxAllowed = Math.min(MAX_WIDTH_PX, window.innerWidth - 48);
        const next = Math.min(maxAllowed, Math.max(MIN_WIDTH_PX, dragStartRef.current.startWidth + deltaX));
        setWidthPx(Math.round(next));
      } else {
        const deltaY = dragStartRef.current.pointerY - e.clientY;
        const deltaVh = (deltaY / Math.max(1, window.innerHeight)) * 100;
        const next = Math.min(MAX_HEIGHT_VH, Math.max(MIN_HEIGHT_VH, dragStartRef.current.startHeight + deltaVh));
        setHeightVh(Math.round(next));
      }
    },
    [isDesktop]
  );

  const handleResizeEnd = useCallback(() => {
    if (!dragStartRef.current) return;
    dragStartRef.current = null;
    setIsDragging(false);
    try {
      localStorage.setItem(WIDTH_STORAGE_KEY, String(widthPx));
      localStorage.setItem(HEIGHT_STORAGE_KEY, String(heightVh));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [widthPx, heightVh]);

  if (!isOpen) return null;

  const efMeta = EF_SCALE_GUIDE[weather.efScale] ?? EF_SCALE_GUIDE[3];

  const tabs: { id: DrawerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'storm', label: 'Storm', icon: BookOpen },
    { id: 'lab', label: 'Lab', icon: Gauge },
    { id: 'layers', label: 'Layers', icon: Map },
    { id: 'more', label: 'More', icon: Settings },
  ];

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Light non-obstructive backdrop so 3D scene updates remain visible */}
      <div
        className="fixed inset-0 bg-slate-950/35 transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-label="Storm Command Drawer"
        style={
          isDesktop
            ? { width: `${widthPx}px` }
            : { height: `${heightVh}dvh` }
        }
        className={`doppler-drawer fixed z-10 flex flex-col overflow-hidden ${
          isDesktop
            ? 'inset-y-0 left-0 border-r border-slate-700/70'
            : 'inset-x-0 bottom-0 rounded-t-2xl border-t border-slate-700/70'
        } ${isDragging ? '' : 'transition-[width,height] duration-150 ease-out'}`}
      >
        {/* Mobile Top Drag Handle */}
        {!isDesktop && (
          <div
            onPointerDown={handleResizeStart}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeEnd}
            onPointerCancel={handleResizeEnd}
            className="flex cursor-ns-resize touch-none items-center justify-center py-2"
            title="Drag to resize drawer"
          >
            <div className="h-1.5 w-12 rounded-full bg-slate-500/70" />
          </div>
        )}

        {/* Drawer Header */}
        <header className="doppler-header flex items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-300">
              <Wind className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-sky-400">
                Storm Command
              </div>
              <div className="truncate text-sm font-extrabold text-slate-100">
                {selectedTornado.name}
              </div>
            </div>
          </div>
          <SecondaryButton size="sm" onClick={onClose} aria-label="Close Drawer">
            <X className="h-4 w-4" />
          </SecondaryButton>
        </header>

        {/* Consistent 4-Tab Navigation Bar */}
        <nav className="grid grid-cols-4 gap-1.5 border-b border-slate-800 bg-[#090d16]/80 px-3 py-2">
          {tabs.map(({ id, label, icon: Icon }) => {
            const isSelected = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => onChangeTab(id)}
                className={`flex h-9 items-center justify-center gap-1.5 rounded-lg border text-[11px] font-extrabold uppercase tracking-wider transition active:scale-95 ${
                  isSelected
                    ? 'border-sky-300/70 bg-sky-500 text-slate-950 shadow-[0_0_12px_rgba(14,165,233,0.28)]'
                    : 'border-slate-700/70 bg-[#131b2b] text-slate-300 hover:border-sky-400/50 hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Scrollable Tab Body */}
        <div className="doppler-scrollbar flex-1 space-y-3 overflow-y-auto p-4 text-xs">
          {/* TAB 1: STORM & LEARN */}
          {activeTab === 'storm' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-sky-400/25 bg-[#070a10]/80 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-wider text-sky-400">
                      EF{selectedTornado.efRating} • {selectedTornado.region}
                    </div>
                    <div className="mt-0.5 text-sm font-black text-white">
                      {selectedTornado.name}
                    </div>
                  </div>
                  <SecondaryButton
                    size="sm"
                    onClick={() => {
                      onClose();
                      onOpenStormArchive();
                    }}
                  >
                    <Navigation className="h-3.5 w-3.5" />
                    Switch
                  </SecondaryButton>
                </div>
                <div className="mt-2.5 flex gap-2">
                  <SecondaryButton
                    size="sm"
                    fullWidth
                    onClick={() => {
                      onClose();
                      onOpenCurrentStormDetails();
                    }}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Full Dossier & Timeline
                  </SecondaryButton>
                </div>
              </div>

              {/* Cone Width Lifespan Chart */}
              <div className="rounded-xl border border-slate-700/60 bg-[#070a10]/80 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-black text-sky-300">
                    Cone Width Lifespan
                  </span>
                  <button
                    onClick={() =>
                      onChangeTerrain({
                        ...terrain,
                        showConeLifespanSwath: !terrain.showConeLifespanSwath,
                      })
                    }
                    className={`rounded-lg border px-2 py-1 text-[10px] font-black transition ${
                      terrain.showConeLifespanSwath
                        ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                        : 'border-slate-700/70 bg-[#131b2b] text-slate-300'
                    }`}
                  >
                    {terrain.showConeLifespanSwath ? '3D Swath: ON' : '3D Swath: OFF'}
                  </button>
                </div>

                <div className="grid grid-cols-4 gap-1.5">
                  {selectedTornado.path.map((wp, idx) => {
                    const wYards =
                      wp.widthYardsAtPoint ??
                      Math.round(
                        selectedTornado.widthYards * (wp.intensityScale ?? 0.8)
                      );
                    const pct = Math.max(
                      18,
                      Math.min(100, Math.round((wYards / 4600) * 100))
                    );
                    const isCurrent = telemetry.nearestLandmark === wp.landmark;
                    return (
                      <div
                        key={idx}
                        className={`flex flex-col items-center rounded-lg p-1.5 text-center ${
                          isCurrent
                            ? 'bg-sky-500/20 ring-1 ring-sky-400'
                            : 'bg-slate-900/90'
                        }`}
                      >
                        <div className="flex h-7 w-full items-center justify-center">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-5 rounded-b-lg rounded-t-sm bg-gradient-to-b from-sky-400 via-amber-400 to-rose-500"
                          />
                        </div>
                        <span className="mt-1 text-[10px] font-black text-white">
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

              <div className="rounded-xl border border-sky-400/20 bg-sky-950/50 p-3 text-sky-200">
                <span className="font-black text-sky-300">DID YOU KNOW? </span>
                {selectedTornado.funFact}
              </div>
            </div>
          )}

          {/* TAB 2: POWER LAB */}
          {activeTab === 'lab' && (
            <div className="space-y-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-bold text-white">{efMeta.label}</span>
                  <span className="font-bold text-amber-300">{efMeta.mph}</span>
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
                        className={`flex h-10 items-center justify-center rounded-lg border text-xs font-black transition active:scale-95 ${
                          selected
                            ? `border-white bg-gradient-to-br ${item.color} text-slate-950 shadow`
                            : 'border-slate-700/70 bg-[#131b2b] text-slate-300 hover:border-sky-400/50'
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

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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

              <div className="pt-1">
                <SecondaryButton
                  tone="amber"
                  size="sm"
                  fullWidth
                  onClick={onResetTown}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Rebuild Town & Trees
                </SecondaryButton>
              </div>
            </div>
          )}

          {/* TAB 3: MAP & RADAR LAYERS */}
          {activeTab === 'layers' && (
            <div className="space-y-3">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span>
                    Weather Radar ({selectedTornado.nexrad.stationId} •{' '}
                    {telemetry.activeRadarUtc})
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'Clean 3D', icon: Compass },
                      { id: 'noaa-nexrad', label: 'NOAA NEXRAD', icon: Radar },
                      { id: 'radar', label: 'Hook Scanner', icon: Radar },
                      { id: 'velocity', label: 'Velocity', icon: Radar },
                      { id: 'wind', label: 'Wind Arrows', icon: Wind },
                      { id: 'swath', label: 'Damage Map', icon: Flame },
                      { id: 'debris', label: 'Debris Rings', icon: Layers },
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => onChangeOverlay(id)}
                      className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-extrabold transition ${
                        overlayMode === id
                          ? 'border-sky-300/70 bg-sky-500 text-slate-950 shadow'
                          : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-300">
                  <span className="flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-sky-400" />
                    Ground Map ({telemetry.elevationFeet} ft ASL)
                  </span>
                  <span className="font-mono text-[10px] text-emerald-300">
                    {GeoProjection.formatGps(
                      telemetry.currentLat,
                      telemetry.currentLon
                    )}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'osm-standard', label: 'Street Map' },
                      { id: 'esri-satellite', label: 'Satellite' },
                      { id: 'carto-dark', label: 'Dark Radar' },
                      { id: 'biome-procedural', label: '3D Colors' },
                    ] as { id: MapBasemapStyle; label: string }[]
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() =>
                        onChangeTerrain({ ...terrain, mapStyle: m.id })
                      }
                      className={`rounded-lg border py-2 text-xs font-extrabold transition ${
                        terrain.mapStyle === m.id
                          ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                          : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-sky-400/50'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={() =>
                    onChangeTerrain({
                      ...terrain,
                      showConeLifespanSwath: !terrain.showConeLifespanSwath,
                    })
                  }
                  className={`rounded-lg border py-2 text-[11px] font-black transition ${
                    terrain.showConeLifespanSwath
                      ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                      : 'border-slate-700/70 bg-[#131b2b] text-slate-300'
                  }`}
                >
                  Cone Swath
                </button>
                <button
                  onClick={() =>
                    onChangeTerrain({
                      ...terrain,
                      show3DRoads: !terrain.show3DRoads,
                    })
                  }
                  className={`rounded-lg border py-2 text-[11px] font-black transition ${
                    terrain.show3DRoads
                      ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                      : 'border-slate-700/70 bg-[#131b2b] text-slate-300'
                  }`}
                >
                  3D Roads
                </button>
                <button
                  onClick={() =>
                    onChangeTerrain({
                      ...terrain,
                      useRealElevation: !terrain.useRealElevation,
                    })
                  }
                  className={`rounded-lg border py-2 text-[11px] font-black transition ${
                    terrain.useRealElevation
                      ? 'border-sky-300/70 bg-sky-500 text-slate-950'
                      : 'border-slate-700/70 bg-[#131b2b] text-slate-300'
                  }`}
                >
                  USGS DEM
                </button>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'town', label: 'Town' },
                    { id: 'plains', label: 'Farms' },
                    { id: 'hills', label: 'Hills' },
                    { id: 'valley', label: 'Valley' },
                  ] as { id: BiomeType; label: string }[]
                ).map((b) => (
                  <button
                    key={b.id}
                    onClick={() =>
                      onChangeTerrain({ ...terrain, biome: b.id })
                    }
                    className={`rounded-lg border py-2 text-xs font-extrabold transition ${
                      terrain.biome === b.id
                        ? 'border-emerald-300/70 bg-emerald-500 text-slate-950'
                        : 'border-slate-700/70 bg-[#131b2b] text-slate-200 hover:border-emerald-400/50'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>

              <SecondaryButton
                tone="cyan"
                size="sm"
                fullWidth
                onClick={onToggleXrTabletop}
              >
                <Box className="h-3.5 w-3.5" />
                {xrStatus.activeMode === 'tabletop'
                  ? 'Exit AR Tabletop'
                  : 'Launch AR Tabletop'}
              </SecondaryButton>
            </div>
          )}

          {/* TAB 4: JOURNAL & APP */}
          {activeTab === 'more' && (
            <div className="space-y-2">
              <DrawerActionButton
                icon={Camera}
                label={`Photo Scrapbook (${photoCount})`}
                sublabel="Saved windshield & viewfinder snapshots"
                onClick={() => {
                  onClose();
                  onOpenScrapbook();
                }}
              />
              <DrawerActionButton
                icon={Award}
                label={`Mission Log (${missionCount}/12)`}
                sublabel="Storm chaser badges & milestones"
                onClick={() => {
                  onClose();
                  onOpenMissions();
                }}
              />
              <DrawerActionButton
                icon={Crosshair}
                label="Recenter 3D Camera"
                sublabel="Snap view back onto active tornado"
                onClick={() => {
                  onRecenterCamera();
                  onClose();
                }}
              />
              <DrawerActionButton
                icon={isMuted ? VolumeX : Volume2}
                label={isMuted ? 'Audio: Muted' : 'Audio: Enabled'}
                sublabel="Toggle wind, sirens & engine sound"
                active={!isMuted}
                onClick={onToggleMute}
              />
              <DrawerActionButton
                icon={Settings}
                label="App Settings"
                sublabel="Graphics quality, defaults & audio"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
              />
              <DrawerActionButton
                icon={FileText}
                label="Credits & Licenses"
                sublabel="NOAA, OSM, Kenney CC0 & OSS"
                onClick={() => {
                  onClose();
                  onOpenCredits();
                }}
              />
            </div>
          )}
        </div>

        {/* Desktop Right-Edge Drag Handle */}
        {isDesktop && (
          <div
            onPointerDown={handleResizeStart}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeEnd}
            onPointerCancel={handleResizeEnd}
            className="group absolute inset-y-0 right-0 flex w-2.5 cursor-ew-resize touch-none items-center justify-center hover:bg-sky-400/20"
            title="Drag to resize drawer"
          >
            <div className="h-10 w-1 rounded-full bg-slate-600 transition group-hover:bg-sky-400" />
          </div>
        )}
      </aside>
    </div>
  );
};

const DrawerActionButton: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  sublabel: string;
  active?: boolean;
  onClick: () => void;
}> = ({ icon: Icon, label, sublabel, active = false, onClick }) => (
  <button
    onClick={onClick}
    className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition active:scale-[0.99] ${
      active
        ? 'border-emerald-400/50 bg-emerald-500/15 text-white'
        : 'border-slate-700/70 bg-[#131b2b] text-slate-100 hover:border-sky-400/50 hover:bg-[#192338]'
    }`}
  >
    <div
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
        active ? 'bg-emerald-500/25 text-emerald-300' : 'bg-slate-800 text-sky-300'
      }`}
    >
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0 flex-1">
      <div className="truncate text-xs font-black">{label}</div>
      <div className="truncate text-[10px] text-slate-400">{sublabel}</div>
    </div>
  </button>
);
