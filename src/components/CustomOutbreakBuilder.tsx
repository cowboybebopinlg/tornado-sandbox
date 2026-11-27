/**
 * @fileoverview "Build-Your-Own Historical Outbreak" Custom Track Drawer.
 *
 * Lets kids pick a real US Tornado Alley region preset, customize their storm's EF rating,
 * cone width, and name, tap 3–6 waypoints directly onto an OpenStreetMap basemap pad, and
 * launch their custom-drawn tornado straight into 3D Replay or Storm Chaser Mode!
 */

import React, { useState } from 'react';
import { Car, Eraser, MapPin, Play, Sparkles, Undo2 } from 'lucide-react';
import { EF_SCALE_GUIDE, HISTORICAL_TORNADOES } from '../data/historicalTornadoes';
import { GeoProjection } from '../services/GeoProjection';
import { TILE_PROVIDERS } from '../services/MapTileService';
import type { HistoricalTornado, TornadoWaypoint } from '../types/sandbox';

export interface CustomOutbreakBuilderProps {
  onLaunchCustomStorm: (
    storm: HistoricalTornado,
    mode: 'historical-replay' | 'storm-chaser'
  ) => void;
}

interface DrawnPoint {
  x: number;
  z: number;
  widthYards: number;
}

const REGION_PRESETS = [
  HISTORICAL_TORNADOES[0], // Moore / OKC
  HISTORICAL_TORNADOES[1], // El Reno
  HISTORICAL_TORNADOES[2], // Joplin
  HISTORICAL_TORNADOES[3], // Tuscaloosa
  HISTORICAL_TORNADOES[7], // Greensburg
];

export const CustomOutbreakBuilder: React.FC<CustomOutbreakBuilderProps> = ({
  onLaunchCustomStorm,
}) => {
  const [templateStorm, setTemplateStorm] = useState<HistoricalTornado>(
    REGION_PRESETS[0]
  );
  const [stormName, setStormName] = useState('Supercell Alpha');
  const [efRating, setEfRating] = useState(4);
  const [peakWidthYards, setPeakWidthYards] = useState(1400);
  const [points, setPoints] = useState<DrawnPoint[]>([
    { x: -30, z: 24, widthYards: 320 },
    { x: -8, z: 6, widthYards: 950 },
    { x: 16, z: -12, widthYards: 1400 },
    { x: 34, z: -28, widthYards: 420 },
  ]);

  const { tileX, tileY } = GeoProjection.latLonToFractionalTile(
    templateStorm.centerGeo,
    templateStorm.mapZoom
  );
  const mapUrl = TILE_PROVIDERS['osm-standard'].buildUrl(
    templateStorm.mapZoom,
    Math.floor(tileX),
    Math.floor(tileY)
  );

  const handlePadClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (points.length >= 7) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const nz = (e.clientY - rect.top) / rect.height;
    const worldX = Math.round((nx - 0.5) * 92);
    const worldZ = Math.round((nz - 0.5) * 92);

    const w =
      points.length === 0
        ? Math.round(peakWidthYards * 0.25)
        : Math.round(peakWidthYards * (0.55 + Math.random() * 0.45));
    setPoints((prev) => [...prev, { x: worldX, z: worldZ, widthYards: w }]);
  };

  const toSvg = (val: number) =>
    Math.min(95, Math.max(5, ((val + 55) / 110) * 100));

  const buildCustomStorm = (): HistoricalTornado => {
    const validPts =
      points.length >= 2
        ? points
        : [
            { x: -28, z: 22, widthYards: 300 },
            { x: 28, z: -22, widthYards: peakWidthYards },
          ];

    const waypoints: TornadoWaypoint[] = validPts.map((pt, idx) => {
      const geo = GeoProjection.worldToGeo(pt.x, pt.z, templateStorm);
      const frac = idx / Math.max(1, validPts.length - 1);
      const bell = Math.sin(frac * Math.PI);
      const intensityScale = Number((0.45 + bell * 0.65).toFixed(2));
      return {
        x: pt.x,
        z: pt.z,
        lat: geo.coord.lat,
        lon: geo.coord.lon,
        landmark:
          idx === 0
            ? 'Touchdown Point'
            : idx === validPts.length - 1
            ? 'Rope-Out Dissipation'
            : `Waypoint #${idx + 1}`,
        landUse: idx === Math.floor(validPts.length / 2) ? 'urban' : 'suburban',
        intensityScale,
        widthYardsAtPoint: pt.widthYards,
      };
    });

    const efMeta = EF_SCALE_GUIDE[efRating] ?? EF_SCALE_GUIDE[4];
    const maxWind = [80, 105, 130, 160, 195, 250][efRating] ?? 185;

    return {
      ...templateStorm,
      id: `custom-${Date.now()}`,
      name: stormName.trim() || 'Custom Supercell',
      nickname: 'Custom Player-Built Outbreak',
      date: 'Custom Sandbox Scenario',
      efRating,
      maxWindMph: maxWind,
      widthYards: peakWidthYards,
      lengthMiles: Number((validPts.length * 3.8).toFixed(1)),
      durationMinutes: validPts.length * 8,
      stormType: efRating >= 4 ? 'Multi-Vortex Custom Supercell' : 'Custom Cone Tornado',
      summary: `Custom ${efMeta.label} tornado drawn across ${templateStorm.region} with a peak width of ${peakWidthYards} yards.`,
      funFact:
        'Storm scientists use computer models to test how different tracks and funnel widths affect towns!',
      path: waypoints,
    };
  };

  const efMeta = EF_SCALE_GUIDE[efRating] ?? EF_SCALE_GUIDE[4];

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
      {/* LEFT: INTERACTIVE TRACK DRAWING PAD */}
      <div className="flex flex-col rounded-3xl border border-white/15 bg-slate-900 p-4 shadow-2xl lg:col-span-7">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-emerald-300 sm:text-base">
              ✏️ Tap the Map to Draw Your Tornado Path
            </h2>
            <p className="text-[11px] text-slate-400">
              Place 2 to 7 waypoints ({points.length}/7 placed) over {templateStorm.region}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPoints((p) => p.slice(0, -1))}
              disabled={points.length === 0}
              className="flex items-center gap-1 rounded-xl bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
            </button>
            <button
              onClick={() => setPoints([])}
              disabled={points.length === 0}
              className="flex items-center gap-1 rounded-xl bg-rose-500/20 px-2.5 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/30 disabled:opacity-40"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </button>
          </div>
        </div>

        <div
          onClick={handlePadClick}
          className="relative h-72 w-full cursor-crosshair overflow-hidden rounded-2xl border-2 border-dashed border-sky-400/40 bg-slate-950 sm:h-96"
        >
          <img
            src={mapUrl}
            alt={templateStorm.region}
            crossOrigin="anonymous"
            className="h-full w-full object-cover opacity-75"
          />
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            {points.length >= 2 && (
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points.map((p) => `${toSvg(p.x)},${toSvg(p.z)}`).join(' ')}
              />
            )}
            {points.map((pt, idx) => (
              <g key={idx}>
                <circle
                  cx={toSvg(pt.x)}
                  cy={toSvg(pt.z)}
                  r={Math.max(2.5, Math.min(7, pt.widthYards / 350))}
                  fill={idx === 0 ? '#4ade80' : '#facc15'}
                  fillOpacity="0.45"
                  stroke="#ffffff"
                  strokeWidth="1"
                />
                <text
                  x={toSvg(pt.x)}
                  y={toSvg(pt.z) - 4}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="3.8"
                  fontWeight="900"
                >
                  {idx + 1}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* RIGHT: STORM CUSTOMIZATION & LAUNCH */}
      <div className="flex flex-col justify-between rounded-3xl border border-emerald-400/30 bg-slate-900 p-5 shadow-2xl lg:col-span-5">
        <div className="space-y-4">
          <div className="flex items-center gap-2 border-b border-white/10 pb-3">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <h3 className="text-base font-black text-white">
              Custom Outbreak Designer
            </h3>
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold uppercase text-slate-300">
              1. Storm Name
            </label>
            <input
              type="text"
              value={stormName}
              onChange={(e) => setStormName(e.target.value)}
              maxLength={32}
              className="w-full rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm font-bold text-white outline-none focus:border-sky-400"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold uppercase text-slate-300">
              2. Real-World Terrain Location
            </label>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {REGION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => setTemplateStorm(preset)}
                  className={`flex items-center gap-1 truncate rounded-xl border px-2.5 py-2 text-[11px] font-extrabold transition ${
                    templateStorm.id === preset.id
                      ? 'border-sky-300 bg-sky-400 text-slate-950'
                      : 'border-white/10 bg-slate-800 text-slate-200'
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{preset.region}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-extrabold uppercase text-slate-300">
                3. Intensity Rating
              </span>
              <span className="font-black text-amber-300">{efMeta.mph}</span>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {EF_SCALE_GUIDE.map((item) => (
                <button
                  key={item.ef}
                  onClick={() => setEfRating(item.ef)}
                  className={`h-9 rounded-xl text-xs font-black transition ${
                    efRating === item.ef
                      ? `bg-gradient-to-br ${item.color} text-slate-950 ring-2 ring-white`
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  EF{item.ef}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-extrabold uppercase text-slate-300">
                4. Peak Funnel Cone Width
              </span>
              <span className="font-black text-sky-300">{peakWidthYards} yds</span>
            </div>
            <input
              type="range"
              min={200}
              max={3500}
              step={100}
              value={peakWidthYards}
              onChange={(e) => setPeakWidthYards(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-sky-400"
            />
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2 border-t border-white/10 pt-4 sm:grid-cols-2">
          <button
            onClick={() =>
              onLaunchCustomStorm(buildCustomStorm(), 'historical-replay')
            }
            disabled={points.length < 2}
            className="flex items-center justify-center gap-2 rounded-2xl bg-sky-400 py-3.5 text-xs font-black text-slate-950 shadow hover:bg-sky-300 disabled:opacity-40"
          >
            <Play className="h-4 w-4 fill-current" />
            WATCH IN 3D
          </button>
          <button
            onClick={() =>
              onLaunchCustomStorm(buildCustomStorm(), 'storm-chaser')
            }
            disabled={points.length < 2}
            className="flex items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3.5 text-xs font-black text-slate-950 shadow hover:bg-amber-300 disabled:opacity-40"
          >
            <Car className="h-4 w-4" />
            CHASE IN TRUCK
          </button>
        </div>
      </div>
    </div>
  );
};
