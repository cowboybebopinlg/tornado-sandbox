/**
 * @fileoverview End-of-Track Storm Summary Modal.
 *
 * Displays post-track damage totals, peak intensity, and weather probe telemetry
 * when a historical tornado completes 100% of its path.
 */

import React from 'react';
import { RotateCcw, Wind, X } from 'lucide-react';
import type { HistoricalTornado, LiveTelemetry } from '../types/sandbox';
import {
  ConsoleFooter,
  ConsoleHeader,
  PrimaryButton,
  SecondaryButton,
} from './ui/primitives';

export interface StormSummaryModalProps {
  isOpen: boolean;
  storm: HistoricalTornado;
  telemetry: LiveTelemetry;
  onReplay: () => void;
  onOpenArchive: () => void;
  onClose: () => void;
}

export const StormSummaryModal: React.FC<StormSummaryModalProps> = ({
  isOpen,
  storm,
  telemetry,
  onReplay,
  onOpenArchive,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a10]/90 p-4 backdrop-blur-xl">
      <div className="doppler-panel flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-xl">
        <ConsoleHeader
          eyebrow="Track Complete • Post-Storm Survey"
          title={storm.name}
          subtitle={`EF${storm.efRating} • ${storm.lengthMiles} mi path • ${storm.date}`}
          accent="amber"
          rightSlot={
            <SecondaryButton size="sm" onClick={onClose} aria-label="Close Summary">
              <X className="h-4 w-4" />
            </SecondaryButton>
          }
        />

        <div className="doppler-scrollbar space-y-4 overflow-y-auto p-5 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <StatTile label="Peak Wind" value={`${storm.maxWindMph} mph`} accent="text-amber-300" />
            <StatTile label="Max Width" value={`${storm.widthYards} yds`} accent="text-sky-300" />
            <StatTile label="Objects Hit" value={`${telemetry.destroyedCount}`} accent="text-rose-300" />
          </div>

          <div className="rounded-lg border border-slate-700/60 bg-[#070a10]/80 p-3.5">
            <div className="mb-2 font-mono text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Structural & Vegetation Impact
            </div>
            <div className="grid grid-cols-2 gap-2 text-slate-200 sm:grid-cols-4">
              <ImpactChip label="Houses" count={telemetry.housesHit} />
              <ImpactChip label="Barns" count={telemetry.barnsHit} />
              <ImpactChip label="Trees" count={telemetry.treesHit} />
              <ImpactChip label="Towers" count={telemetry.towersHit} />
            </div>
          </div>

          <div className="rounded-lg border border-sky-500/30 bg-sky-950/25 p-3.5">
            <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest text-sky-300">
              <Wind className="h-3.5 w-3.5" />
              <span>Weather Probe Telemetry</span>
            </div>
            {telemetry.probe.intercepted ? (
              <div className="grid grid-cols-3 gap-2 font-mono text-xs text-slate-100">
                <div>
                  <div className="text-[10px] text-slate-400">Peak Wind</div>
                  <div className="font-black text-emerald-300">
                    {telemetry.probe.peakProbeWindMph} mph
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Min Pressure</div>
                  <div className="font-black text-sky-300">
                    {telemetry.probe.lowestProbePressureMb} mb
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400">Intercepts</div>
                  <div className="font-black text-amber-300">
                    {telemetry.probe.interceptCount}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">
                No Dorothy probe intercepted during this run. Park ahead of the track in Storm Chaser Mode and drop a probe!
              </p>
            )}
          </div>
        </div>

        <ConsoleFooter>
          <SecondaryButton onClick={onOpenArchive} className="flex-1">
            Storm Archive
          </SecondaryButton>
          <PrimaryButton tone="cyan" onClick={onReplay} className="flex-1">
            <RotateCcw className="h-3.5 w-3.5" />
            Replay Track
          </PrimaryButton>
        </ConsoleFooter>
      </div>
    </div>
  );
};

const StatTile: React.FC<{ label: string; value: string; accent: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="rounded-lg border border-slate-700/60 bg-[#070a10]/80 p-2.5 text-center">
    <div className="font-mono text-[9px] font-bold uppercase tracking-wider text-slate-400">
      {label}
    </div>
    <div className={`mt-1 font-mono text-sm font-black tabular-nums ${accent}`}>
      {value}
    </div>
  </div>
);

const ImpactChip: React.FC<{ label: string; count: number }> = ({ label, count }) => (
  <div className="flex items-center justify-between rounded border border-slate-800 bg-slate-900/70 px-2.5 py-1.5">
    <span className="text-[11px] text-slate-400">{label}</span>
    <span className="font-mono text-xs font-black tabular-nums text-white">{count}</span>
  </div>
);
