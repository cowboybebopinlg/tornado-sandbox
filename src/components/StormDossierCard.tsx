/**
 * @fileoverview Shared Historical Storm Encyclopedia Card (Hero Image, Science, Timeline & Radar).
 *
 * Used by both `StormSelectorModal` (pre-launch Overview) and `StormDetailsModal` (in-game
 * Hamburger Menu -> Current Storm Details) to avoid duplicating UI logic.
 */

import React, { useState } from 'react';
import {
  BookOpen,
  ChevronRight,
  Clock,
  Info,
  MapPin,
  Radar,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { EF_SCALE_GUIDE, getStormMedia } from '../data/historicalTornadoes';
import { GeoProjection } from '../services/GeoProjection';
import { TILE_PROVIDERS } from '../services/MapTileService';
import { NoaaRadarService } from '../services/NoaaRadarService';
import type {
  HistoricalTimelineEvent,
  HistoricalTornado,
  TornadoWaypoint,
} from '../types/sandbox';
import { TimelineMomentModal } from './TimelineMomentModal';

export interface StormDossierCardProps {
  storm: HistoricalTornado;
  onInspectMoment?: () => void;
}

export const StormDossierCard: React.FC<StormDossierCardProps> = ({
  storm,
  onInspectMoment,
}) => {
  const [dossierTab, setDossierTab] = useState<'overview' | 'timeline' | 'radar'>(
    'overview'
  );
  const [selectedMoment, setSelectedMoment] = useState<{
    event: HistoricalTimelineEvent;
    waypoint: TornadoWaypoint;
  } | null>(null);

  const efMeta = EF_SCALE_GUIDE[storm.efRating] ?? EF_SCALE_GUIDE[3];
  const media = getStormMedia(storm);

  const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
    storm.centerGeo,
    storm.mapZoom
  );
  const osmTileUrl = TILE_PROVIDERS['osm-standard'].buildUrl(
    storm.mapZoom,
    Math.floor(tileX),
    Math.floor(tileY)
  );
  const peakRadarUtc =
    storm.nexrad.utcTimestamps[
      Math.floor(storm.nexrad.utcTimestamps.length / 2)
    ] ?? '1999-05-03T23:55:00Z';
  const nexradWmsUrl = NoaaRadarService.buildWmsRadarUrl(
    storm,
    peakRadarUtc,
    512,
    512
  );

  const toSvgCoord = (worldVal: number) =>
    Math.min(92, Math.max(8, ((worldVal + 55) / 110) * 100));
  const polylinePoints = storm.path
    .map((wp) => `${toSvgCoord(wp.x)},${toSvgCoord(wp.z)}`)
    .join(' ');

  const openMoment = (
    event: HistoricalTimelineEvent,
    waypoint: TornadoWaypoint
  ) => {
    setSelectedMoment({ event, waypoint });
    onInspectMoment?.();
  };

  return (
    <>
      <div className="doppler-panel overflow-hidden rounded-xl">
        {/* Hero Image Banner */}
        <div className="relative h-44 w-full bg-slate-950 sm:h-52">
          <img
            src={media.heroImageUrl}
            alt={storm.name}
            loading="lazy"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
            className="h-full w-full object-cover opacity-85"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
          <div className="absolute bottom-2 right-3 rounded-lg bg-slate-950/80 px-2.5 py-1 text-[10px] font-semibold text-slate-300 backdrop-blur">
            📷 {media.heroImageCredit}
          </div>
        </div>

        <div className="p-5">
          {/* Header */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1 text-xs font-black uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                {storm.nickname} • {storm.dossier.categoryBadge}
              </span>
              <h2 className="mt-0.5 text-2xl font-black text-white sm:text-3xl">
                {storm.name} ({storm.date})
              </h2>
              <p className="text-xs font-bold text-sky-300">
                {storm.region} • {storm.stormType}
              </p>
            </div>
            <div
              className={`flex flex-col items-center rounded-2xl bg-gradient-to-br ${efMeta.color} px-4 py-2 text-slate-950 shadow-lg`}
            >
              <span className="text-lg font-black">EF{storm.efRating}</span>
              <span className="text-[11px] font-extrabold">
                {storm.maxWindMph} MPH
              </span>
            </div>
          </div>

          {/* 4 Telemetry Pillars */}
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <StatTile label="Peak Wind" value={`${storm.maxWindMph} mph`} />
            <StatTile
              label="Max Width"
              value={`${storm.widthYards} yds (${(storm.widthYards / 1760).toFixed(1)} mi)`}
            />
            <StatTile label="Track Length" value={`${storm.lengthMiles} mi`} />
            <StatTile label="Duration" value={`${storm.durationMinutes} min`} />
          </div>

          {/* Uniform 1-line Sub-Tabs */}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-950 p-1.5">
            {(
              [
                { id: 'overview', label: 'Science', icon: BookOpen },
                { id: 'timeline', label: 'Timeline', icon: Clock },
                { id: 'radar', label: 'Radar', icon: Radar },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setDossierTab(id)}
                className={`flex items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-extrabold transition ${
                  dossierTab === id
                    ? 'bg-sky-400 text-slate-950 shadow'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: SCIENCE, STORY & ATTRIBUTION */}
          {dossierTab === 'overview' && (
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-200">
              <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-3.5">
                <div className="mb-1 font-black uppercase tracking-wider text-sky-300">
                  🌪️ How the Storm Formed (Meteorology)
                </div>
                <p>{storm.dossier.meteorologicalSetup}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-800/60 p-3.5">
                <div className="mb-1 font-black uppercase tracking-wider text-amber-300">
                  🔬 How It Changed Weather Science
                </div>
                <p>{storm.dossier.scientificLegacy}</p>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-sky-400/30 bg-sky-950/50 p-3.5 text-sky-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                <div>
                  <span className="font-black text-sky-300">DID YOU KNOW? </span>
                  {storm.funFact}
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/30 bg-emerald-950/40 p-3.5 text-emerald-200">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <span className="font-black text-emerald-300">
                    STORM CHASER SAFETY:{' '}
                  </span>
                  {storm.dossier.safetyLesson}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/80 p-3.5 text-[11px] text-slate-300">
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    <strong className="text-white">Impacted Corridor:</strong>{' '}
                    {storm.majorHighways.join(' • ')}
                  </span>
                  <span>
                    <strong className="text-white">NEXRAD Radar:</strong>{' '}
                    {storm.nexrad.stationId} ({storm.nexrad.stationName})
                  </span>
                </div>
                <div className="mt-2 border-t border-white/10 pt-2 text-[10px] text-slate-400">
                  📚 Data Attribution: {media.dataAttribution}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: TIMELINE WITH MAP THUMBNAILS & CLICKABLE CONE MOMENTS */}
          {dossierTab === 'timeline' && (
            <div className="mt-4 space-y-3">
              <div className="rounded-2xl border border-sky-400/25 bg-slate-950/90 p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-black uppercase tracking-wider text-sky-300">
                    🌪️ Cone Lifespan (Tap any stage)
                  </span>
                  <span className="whitespace-nowrap font-bold text-amber-300">
                    Peak: {storm.widthYards.toLocaleString()} yds
                  </span>
                </div>
                <div className="flex items-end justify-between gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {storm.path.map((wp, idx) => {
                    const wYards =
                      wp.widthYardsAtPoint ??
                      Math.round(storm.widthYards * (wp.intensityScale ?? 0.8));
                    const halfW = Math.max(6, Math.min(26, (wYards / 4600) * 26));
                    const fallbackEvent: HistoricalTimelineEvent =
                      storm.dossier.timeline[
                        Math.min(idx, storm.dossier.timeline.length - 1)
                      ] ?? {
                        time: `Pt ${idx + 1}`,
                        title: wp.landmark ?? 'Storm Track Point',
                        detail: `Cone width measured at ${wYards} yards.`,
                        efAtMoment: storm.efRating,
                      };
                    return (
                      <button
                        key={idx}
                        onClick={() => openMoment(fallbackEvent, wp)}
                        className="flex min-w-[72px] flex-1 flex-col items-center rounded-xl bg-slate-900/90 px-2 py-2 text-center transition hover:bg-slate-800 active:scale-95"
                      >
                        <svg viewBox="0 0 64 44" className="h-9 w-14">
                          <ellipse cx="32" cy="5" rx="26" ry="4" fill="#334155" />
                          <polygon
                            points={`14,7 50,7 ${32 + halfW},40 ${32 - halfW},40`}
                            fill="#38bdf8"
                            opacity="0.85"
                          />
                          <line
                            x1="6"
                            y1="40"
                            x2="58"
                            y2="40"
                            stroke="#64748b"
                            strokeWidth="1.5"
                          />
                        </svg>
                        <span className="mt-1 whitespace-nowrap text-[11px] font-black text-white">
                          {wYards} yd
                        </span>
                        <span className="w-full truncate text-[9px] text-slate-400">
                          {wp.landmark?.split('(')[0].trim() ?? `Pt ${idx + 1}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {storm.dossier.timeline.map((ev, idx) => {
                const evEf = EF_SCALE_GUIDE[ev.efAtMoment] ?? EF_SCALE_GUIDE[3];
                const wp =
                  storm.path[Math.min(idx, storm.path.length - 1)];
                const { tileX: mTx, tileY: mTy } =
                  GeoProjection.latLonToFractionalTile(
                    { lat: wp.lat, lon: wp.lon },
                    storm.mapZoom
                  );
                const miniMapUrl = TILE_PROVIDERS['osm-standard'].buildUrl(
                  storm.mapZoom,
                  Math.floor(mTx),
                  Math.floor(mTy)
                );
                return (
                  <button
                    key={idx}
                    onClick={() => openMoment(ev, wp)}
                    className="flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-slate-800/70 p-3 text-left transition hover:border-sky-400/50 hover:bg-slate-800 active:scale-[0.99]"
                  >
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-slate-950">
                      <img
                        src={miniMapUrl}
                        alt={ev.title}
                        crossOrigin="anonymous"
                        className="h-full w-full object-cover opacity-80"
                      />
                      <span className="absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-rose-500 shadow" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-slate-950 px-2 py-0.5 font-mono text-[10px] font-black text-sky-300">
                          {ev.time}
                        </span>
                        <span
                          className={`rounded-md bg-gradient-to-br ${evEf.color} px-1.5 py-0.5 text-[10px] font-black text-slate-950`}
                        >
                          EF{ev.efAtMoment}
                        </span>
                        <span className="truncate text-xs font-extrabold text-white">
                          {ev.title}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300">
                        {ev.detail}
                      </p>
                    </div>

                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                  </button>
                );
              })}
            </div>
          )}

          {/* TAB 3: ARCHIVED NOAA NEXRAD RADAR & GPS TRACK MAP */}
          {dossierTab === 'radar' && (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950">
                  <div className="border-b border-white/10 px-3 py-1.5 text-[11px] font-extrabold text-sky-300">
                    🗺️ OpenStreetMap Track ({storm.lengthMiles} mi)
                  </div>
                  <div className="relative h-40">
                    <img
                      src={osmTileUrl}
                      alt={storm.name}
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
                      {storm.path.map((wp, idx) => (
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

                <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950">
                  <div className="border-b border-white/10 px-3 py-1.5 text-[11px] font-extrabold text-fuchsia-300">
                    📡 NOAA NEXRAD {storm.nexrad.stationId} ({peakRadarUtc})
                  </div>
                  <div className="relative flex h-40 items-center justify-center bg-slate-950">
                    <img
                      src={osmTileUrl}
                      alt=""
                      crossOrigin="anonymous"
                      className="absolute inset-0 h-full w-full object-cover opacity-35"
                    />
                    {storm.nexrad.hasDigitalNexrad ? (
                      <img
                        src={nexradWmsUrl}
                        alt="Historical NOAA NEXRAD Scan"
                        crossOrigin="anonymous"
                        className="relative z-10 h-full w-full object-cover"
                      />
                    ) : (
                      <div className="relative z-10 p-4 text-center text-xs text-amber-300">
                        Pre-Digital Radar Era ({storm.date}) — 3D Simulation Reconstructs the Supercell Hook Echo!
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-800/70 p-3 text-xs text-slate-200">
                <div className="mb-1 font-extrabold text-sky-300">
                  📡 {storm.nexrad.stationName}:
                </div>
                <p>{storm.nexrad.radarHistoryNote}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {storm.path.map((wp, idx) => (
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

      {selectedMoment && (
        <TimelineMomentModal
          storm={storm}
          event={selectedMoment.event}
          waypoint={selectedMoment.waypoint}
          onClose={() => setSelectedMoment(null)}
        />
      )}
    </>
  );
};

const StatTile: React.FC<{ label: string; value: string }> = ({
  label,
  value,
}) => (
  <div className="rounded-2xl bg-slate-800/90 p-2.5 text-center">
    <div className="text-[10px] font-bold uppercase text-slate-400">
      {label}
    </div>
    <div className="text-sm font-black text-white">{value}</div>
  </div>
);
