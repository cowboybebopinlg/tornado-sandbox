/**
 * @fileoverview Interactive Timeline Moment Popup Modal.
 *
 * Displays a side-by-side geographic map pinpointing where a historical timeline event
 * occurred along with a non-interactive proportional SVG tornado silhouette showing the
 * funnel's exact cone width (in yards) at that moment relative to a scale reference house.
 */

import React from 'react';
import { MapPin, Wind, X } from 'lucide-react';
import { EF_SCALE_GUIDE } from '../data/historicalTornadoes';
import { GeoProjection } from '../services/GeoProjection';
import { TILE_PROVIDERS } from '../services/MapTileService';
import type {
  HistoricalTimelineEvent,
  HistoricalTornado,
  TornadoWaypoint,
} from '../types/sandbox';

export interface TimelineMomentModalProps {
  storm: HistoricalTornado;
  event: HistoricalTimelineEvent;
  waypoint: TornadoWaypoint;
  onClose: () => void;
}

export const TimelineMomentModal: React.FC<TimelineMomentModalProps> = ({
  storm,
  event,
  waypoint,
  onClose,
}) => {
  const efMeta = EF_SCALE_GUIDE[event.efAtMoment] ?? EF_SCALE_GUIDE[3];
  const widthYards =
    waypoint.widthYardsAtPoint ??
    Math.round(storm.widthYards * (waypoint.intensityScale ?? 0.8));

  const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
    { lat: waypoint.lat, lon: waypoint.lon },
    storm.mapZoom
  );
  const mapUrl = TILE_PROVIDERS['osm-standard'].buildUrl(
    storm.mapZoom,
    Math.floor(tileX),
    Math.floor(tileY)
  );

  const toSvgCoord = (v: number) =>
    Math.min(92, Math.max(8, ((v + 55) / 110) * 100));
  const polyline = storm.path
    .map((wp) => `${toSvgCoord(wp.x)},${toSvgCoord(wp.z)}`)
    .join(' ');

  // Funnel bottom width inside a 200x160 SVG canvas
  const bottomHalfW = Math.max(8, Math.min(82, (widthYards / 4600) * 82));

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xl"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-slate-950 px-2.5 py-0.5 font-mono text-xs font-black text-sky-300">
                {event.time}
              </span>
              <span
                className={`rounded-lg bg-gradient-to-br ${efMeta.color} px-2.5 py-0.5 text-xs font-black text-slate-950`}
              >
                EF{event.efAtMoment}
              </span>
            </div>
            <h3 className="mt-1.5 text-sm font-black leading-snug text-white sm:text-base">
              {event.title}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
            aria-label="Close Moment"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
          {/* Left: Geographic Map Location */}
          <div className="overflow-hidden rounded-2xl border border-white/15 bg-slate-950">
            <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2 text-[11px] font-black text-sky-300">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              <span className="truncate">{waypoint.landmark ?? storm.region}</span>
            </div>
            <div className="relative h-44">
              <img
                src={mapUrl}
                alt={waypoint.landmark ?? storm.name}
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
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  points={polyline}
                />
                <circle
                  cx={toSvgCoord(waypoint.x)}
                  cy={toSvgCoord(waypoint.z)}
                  r="6"
                  fill="#f43f5e"
                  stroke="#ffffff"
                  strokeWidth="1.5"
                />
              </svg>
            </div>
          </div>

          {/* Right: Non-Interactive Proportional Tornado Cone Visual */}
          <div className="flex flex-col justify-between rounded-2xl border border-white/15 bg-slate-950 p-4">
            <div className="flex items-center justify-between text-[11px] font-black">
              <span className="flex items-center gap-1 text-amber-300">
                <Wind className="h-3.5 w-3.5" />
                Cone Width at Moment
              </span>
              <span className="text-white">
                {widthYards.toLocaleString()} yds ({(widthYards / 1760).toFixed(2)} mi)
              </span>
            </div>

            <svg viewBox="0 0 200 130" className="my-2 h-32 w-full">
              {/* Wall cloud base */}
              <ellipse cx="100" cy="14" rx="88" ry="12" fill="#1e293b" />
              {/* Tapered Tornado Funnel */}
              <polygon
                points={`45,18 155,18 ${100 + bottomHalfW},114 ${100 - bottomHalfW},114`}
                fill="url(#funnelGrad)"
                opacity="0.92"
              />
              <defs>
                <linearGradient id="funnelGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="100%" stopColor="#94a3b8" />
                </linearGradient>
              </defs>
              {/* Ground line */}
              <line x1="8" y1="114" x2="192" y2="114" stroke="#475569" strokeWidth="2" />
              {/* Tiny reference house on right for scale */}
              <rect x="176" y="106" width="10" height="8" fill="#fbbf24" />
              <polygon points="175,106 181,100 187,106" fill="#ef4444" />
              <text x="181" y="126" textAnchor="middle" fill="#94a3b8" fontSize="8">
                House
              </text>
            </svg>

            <p className="text-xs leading-relaxed text-slate-300">
              {event.detail}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
