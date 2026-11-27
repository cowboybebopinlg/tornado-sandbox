/**
 * @fileoverview Interactive 2D OpenStreetMap Historical Track & Live GPS Locator Card.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Renders a 2D geographic overview of the selected
 *   historical tornado's real-world OpenStreetMap tile, SVG track polyline, waypoint markers,
 *   and live tornado vortex position marker.
 */

import React from 'react';
import { Globe, MapPin, Navigation } from 'lucide-react';
import { GeoProjection } from '../services/GeoProjection';
import { TILE_PROVIDERS } from '../services/MapTileService';
import type {
  HistoricalTornado,
  LiveTelemetry,
  MapBasemapStyle,
} from '../types/sandbox';

export interface RealMapInsetCardProps {
  tornado: HistoricalTornado;
  telemetry: LiveTelemetry;
  mapStyle: MapBasemapStyle;
  onChangeMapStyle: (style: MapBasemapStyle) => void;
}

export const RealMapInsetCard: React.FC<RealMapInsetCardProps> = ({
  tornado,
  telemetry,
  mapStyle,
  onChangeMapStyle,
}) => {
  // Compute center slippy map tile for the 2D locator thumbnail
  const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
    tornado.centerGeo,
    tornado.mapZoom
  );
  const centerTx = Math.floor(tileX);
  const centerTy = Math.floor(tileY);
  const activeTileStyle =
    mapStyle === 'biome-procedural' ? 'osm-standard' : mapStyle;
  const tileUrl = TILE_PROVIDERS[activeTileStyle].buildUrl(
    tornado.mapZoom,
    centerTx,
    centerTy
  );

  // Convert normalized 3D track waypoints [-45, 45] into SVG percentage coordinates [5%, 95%]
  const toSvgCoord = (worldVal: number) =>
    Math.min(95, Math.max(5, ((worldVal + 55) / 110) * 100));

  const polylinePoints = tornado.path
    .map((wp) => `${toSvgCoord(wp.x)},${toSvgCoord(wp.z)}`)
    .join(' ');

  return (
    <div className="rounded-2xl border border-sky-400/30 bg-slate-800/85 p-3 shadow-inner">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Globe className="h-4 w-4 text-sky-400" />
          <span className="text-xs font-black uppercase tracking-wider text-white">
            Real-World GPS Map • {tornado.region}
          </span>
        </div>
        <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-300">
          {GeoProjection.formatGps(telemetry.currentLat, telemetry.currentLon)}
        </span>
      </div>

      {/* 3D Terrain Map Basemap Switcher Pills */}
      <div className="mb-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
        {(
          [
            { id: 'osm-standard', label: '🗺️ Street Map (OSM)' },
            { id: 'esri-satellite', label: '🛰️ Satellite View' },
            { id: 'carto-dark', label: '🌙 Dark Radar Map' },
            { id: 'biome-procedural', label: '🌲 3D Biome Colors' },
          ] as { id: MapBasemapStyle; label: string }[]
        ).map((item) => {
          const active = mapStyle === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onChangeMapStyle(item.id)}
              className={`rounded-xl border px-2.5 py-2 text-xs font-extrabold transition active:scale-95 ${
                active
                  ? 'border-sky-300 bg-sky-400 text-slate-950 shadow'
                  : 'border-white/10 bg-slate-900/90 text-slate-200 hover:bg-slate-700'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Live 2D OpenStreetMap Track Preview & Waypoint Timeline */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {/* 2D Map Tile + SVG Track Overlay */}
        <div className="relative h-28 overflow-hidden rounded-xl border border-white/15 bg-slate-950">
          <img
            src={tileUrl}
            alt={`${tornado.name} map tile`}
            crossOrigin="anonymous"
            className="h-full w-full object-cover opacity-80"
          />
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="
              pointer-events-none absolute inset-0 h-full w-full
            "
          >
            {/* Historical NOAA Track Line */}
            <polyline
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polylinePoints}
            />
            {/* Waypoint Dots */}
            {tornado.path.map((wp, idx) => (
              <circle
                key={idx}
                cx={toSvgCoord(wp.x)}
                cy={toSvgCoord(wp.z)}
                r="3.2"
                fill={idx === 0 ? '#22c55e' : '#facc15'}
                stroke="#0f172a"
                strokeWidth="1.2"
              />
            ))}
          </svg>
          <div className="absolute bottom-1 right-1.5 rounded bg-slate-950/80 px-1.5 py-0.5 text-[9px] text-slate-300">
            © OpenStreetMap
          </div>
        </div>

        {/* Historical Landmarks Passed Along Track */}
        <div className="flex flex-col justify-between rounded-xl bg-slate-900/90 p-2.5 sm:col-span-2">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-sky-300">
            <span className="flex items-center gap-1">
              <Navigation className="h-3 w-3" />
              Real Towns & Landmarks Along Track:
            </span>
            <span className="text-amber-300">{tornado.lengthMiles} miles total</span>
          </div>

          <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {tornado.path.map((wp, idx) => {
              const isCurrent = telemetry.nearestLandmark === wp.landmark;
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] ${
                    isCurrent
                      ? 'bg-sky-500/25 font-extrabold text-white ring-1 ring-sky-400'
                      : 'bg-slate-800/70 text-slate-300'
                  }`}
                >
                  <MapPin
                    className={`h-3 w-3 shrink-0 ${
                      isCurrent ? 'text-amber-400' : 'text-sky-400'
                    }`}
                  />
                  <span className="truncate">
                    {wp.landmark ?? `Waypoint ${idx + 1}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
