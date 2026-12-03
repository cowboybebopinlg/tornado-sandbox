/**
 * @fileoverview Minimal Canvas-First Top Header Pill for Overhead 3D Map Mode.
 *
 * Simplified UX:
 * - **Overhead 3D Map Mode**:
 *   - Top-left: Drawer toggle button + clickable Storm Status Pill (`EF5 • Moore 1999 • Landmark`).
 *   - Top-right & Right-edge: Clear of floating buttons so the 3D canvas stays unobstructed;
 *     touch OrbitControls handle pan/zoom/rotate, and tools live in the ResizableDrawer.
 * - **Drive Truck Mode**: Hides top map header completely for an unobstructed windshield/chase view.
 */

import React from 'react';
import { MapPin, Menu } from 'lucide-react';
import { EF_SCALE_GUIDE } from '../data/historicalTornadoes';
import type { XrStatus } from '../engine/SceneManager';
import type { HistoricalTornado, LiveTelemetry } from '../types/sandbox';

export interface TopTelemetryHudProps {
  selectedTornado: HistoricalTornado;
  isSandbox: boolean;
  isChaserMode: boolean;
  efScale: number;
  telemetry: LiveTelemetry;
  onOpenDrawer: () => void;
  onOpenStormTab: () => void;
  xrStatus: XrStatus;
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
  onOpenDrawer,
  onOpenStormTab,
  xrStatus,
  onPlaceXrTabletop,
  onRepositionXrTabletop,
  onExitXr,
}) => {
  if (isChaserMode) return null;

  const efMeta = EF_SCALE_GUIDE[efScale] ?? EF_SCALE_GUIDE[3];

  return (
    <>
      {/* TOP MAPPING HEADER: Drawer Toggle + Storm Status Pill */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2.5 sm:p-4">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={onOpenDrawer}
            title="Open Storm Command Drawer"
            className="doppler-drawer flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-100 transition hover:border-sky-400/70 active:scale-95"
            aria-label="Open Drawer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onOpenStormTab}
            title="Inspect Active Storm"
            className="doppler-drawer flex max-w-[68vw] items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition hover:border-sky-400/60 active:scale-[0.99] sm:max-w-md sm:px-3 sm:py-2"
          >
            <div
              className={`flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-md bg-gradient-to-br ${efMeta.color} font-mono text-slate-950 shadow`}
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
          </button>
        </div>
      </header>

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
