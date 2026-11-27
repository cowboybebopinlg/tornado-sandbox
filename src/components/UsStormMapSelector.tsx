/**
 * @fileoverview Interactive U.S. "Tornado Alley & Dixie Alley" Geographic Pin Map Selector.
 *
 * Projects all 15 historical NOAA tornadoes onto a clean stylized U.S. map by their real
 * `(lat, lon)` coordinates so kids can visually discover where famous storms struck!
 */

import React, { useState } from 'react';
import { MapPin, Play, Sliders, Sparkles } from 'lucide-react';
import { EF_SCALE_GUIDE, HISTORICAL_TORNADOES } from '../data/historicalTornadoes';
import type { HistoricalTornado } from '../types/sandbox';

export interface UsStormMapSelectorProps {
  selectedStormId: string;
  onInspectStorm: (storm: HistoricalTornado) => void;
  onQuickLaunchStorm: (storm: HistoricalTornado) => void;
}

/** Projects continental US lat/lon (`lat: 24..50`, `lon: -125..-66`) into SVG `0..1000 x 0..560`. */
function projectUsCoord(lat: number, lon: number): { x: number; y: number } {
  const minLon = -124;
  const maxLon = -67;
  const minLat = 24.5;
  const maxLat = 49.5;
  const x = ((lon - minLon) / (maxLon - minLon)) * 900 + 50;
  const y = ((maxLat - lat) / (maxLat - minLat)) * 460 + 50;
  return { x, y };
}

export const UsStormMapSelector: React.FC<UsStormMapSelectorProps> = ({
  selectedStormId,
  onInspectStorm,
  onQuickLaunchStorm,
}) => {
  const [focusedStorm, setFocusedStorm] = useState<HistoricalTornado>(
    () =>
      HISTORICAL_TORNADOES.find((t) => t.id === selectedStormId) ??
      HISTORICAL_TORNADOES[0]
  );

  const efMeta = EF_SCALE_GUIDE[focusedStorm.efRating] ?? EF_SCALE_GUIDE[3];

  return (
    <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 overflow-y-auto p-4 sm:p-6 lg:grid-cols-12">
      {/* LEFT: INTERACTIVE U.S. TORNADO ALLEY & DIXIE ALLEY SVG MAP */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-white/15 bg-slate-900/95 p-4 shadow-2xl lg:col-span-8">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-black uppercase tracking-wider text-sky-300 sm:text-base">
              🗺️ U.S. Tornado Alley & Dixie Alley Explorer
            </h2>
            <p className="text-[11px] text-slate-400">
              Tap any glowing EF storm pin to explore its real geographic location
            </p>
          </div>
          <div className="flex items-center gap-2 text-[10px] font-bold">
            <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-rose-300">
              ● EF5
            </span>
            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-amber-300">
              ● EF4
            </span>
            <span className="rounded-full bg-sky-500/20 px-2 py-0.5 text-sky-300">
              ● EF3
            </span>
          </div>
        </div>

        <div className="relative w-full overflow-hidden rounded-2xl border border-white/10 bg-slate-950">
          <svg
            viewBox="0 0 1000 560"
            className="h-auto w-full select-none"
            role="img"
            aria-label="United States Historical Tornado Map"
          >
            {/* Subtle Latitude/Longitude Grid */}
            <defs>
              <radialGradient id="tornadoAlleyGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="dixieAlleyGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Simplified Stylized Continental US Silhouette */}
            <path
              d="M 85 85 L 250 75 L 430 78 L 575 88 L 665 130 L 760 155 L 885 110 L 925 145 L 870 235 L 820 315 L 775 405 L 785 485 L 745 495 L 710 425 L 625 415 L 550 445 L 505 510 L 445 485 L 385 425 L 270 390 L 135 350 L 75 240 Z"
              fill="#0f172a"
              stroke="#334155"
              strokeWidth="3"
              strokeLinejoin="round"
            />

            {/* Tornado Alley & Dixie Alley Highlight Zones */}
            <ellipse
              cx="490"
              cy="285"
              rx="130"
              ry="145"
              fill="url(#tornadoAlleyGlow)"
            />
            <ellipse
              cx="655"
              cy="345"
              rx="105"
              ry="90"
              fill="url(#dixieAlleyGlow)"
            />

            <text
              x="445"
              y="170"
              fill="#38bdf8"
              fontSize="14"
              fontWeight="900"
              opacity="0.55"
            >
              TORNADO ALLEY
            </text>
            <text
              x="605"
              y="420"
              fill="#fbbf24"
              fontSize="13"
              fontWeight="900"
              opacity="0.55"
            >
              DIXIE ALLEY
            </text>

            {/* Storm Pins */}
            {HISTORICAL_TORNADOES.map((storm) => {
              const { x, y } = projectUsCoord(
                storm.centerGeo.lat,
                storm.centerGeo.lon
              );
              const isSelected = focusedStorm.id === storm.id;
              const pinColor =
                storm.efRating >= 5
                  ? '#fb7185'
                  : storm.efRating === 4
                  ? '#fbbf24'
                  : '#38bdf8';

              return (
                <g
                  key={storm.id}
                  onClick={() => setFocusedStorm(storm)}
                  className="cursor-pointer"
                >
                  {isSelected && (
                    <circle
                      cx={x}
                      cy={y}
                      r="22"
                      fill={pinColor}
                      opacity="0.25"
                    />
                  )}
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 11 : 8}
                    fill={pinColor}
                    stroke="#020617"
                    strokeWidth="2.5"
                  />
                  <text
                    x={x}
                    y={y - 14}
                    textAnchor="middle"
                    fill={isSelected ? '#ffffff' : '#cbd5e1'}
                    fontSize={isSelected ? '13' : '10'}
                    fontWeight="800"
                  >
                    {storm.state} • EF{storm.efRating}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* RIGHT: SELECTED PIN PREVIEW & LAUNCH CARD */}
      <div className="flex flex-col justify-between rounded-3xl border border-sky-400/30 bg-slate-900 p-5 shadow-2xl lg:col-span-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 text-[11px] font-black uppercase tracking-wider text-amber-300">
                <Sparkles className="h-3.5 w-3.5" />
                {focusedStorm.nickname}
              </span>
              <h3 className="mt-1 text-xl font-black text-white">
                {focusedStorm.name}
              </h3>
              <p className="flex items-center gap-1 text-xs font-bold text-sky-300">
                <MapPin className="h-3.5 w-3.5" />
                {focusedStorm.region} • {focusedStorm.date}
              </p>
            </div>
            <div
              className={`flex flex-col items-center rounded-2xl bg-gradient-to-br ${efMeta.color} px-3 py-1.5 text-slate-950 shadow`}
            >
              <span className="text-sm font-black">EF{focusedStorm.efRating}</span>
              <span className="text-[10px] font-extrabold">
                {focusedStorm.maxWindMph} mph
              </span>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-800/90 p-2">
              <div className="text-[9px] font-bold uppercase text-slate-400">
                Max Width
              </div>
              <div className="text-xs font-black text-white">
                {(focusedStorm.widthYards / 1760).toFixed(1)} mi
              </div>
            </div>
            <div className="rounded-xl bg-slate-800/90 p-2">
              <div className="text-[9px] font-bold uppercase text-slate-400">
                Track
              </div>
              <div className="text-xs font-black text-white">
                {focusedStorm.lengthMiles} mi
              </div>
            </div>
            <div className="rounded-xl bg-slate-800/90 p-2">
              <div className="text-[9px] font-bold uppercase text-slate-400">
                Radar
              </div>
              <div className="text-xs font-black text-sky-300">
                {focusedStorm.nexrad.stationId}
              </div>
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-200">
            {focusedStorm.summary}
          </p>

          <div className="mt-3 rounded-2xl border border-sky-400/20 bg-sky-950/40 p-3 text-xs text-sky-200">
            <span className="font-black text-sky-300">DID YOU KNOW? </span>
            {focusedStorm.funFact}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2 border-t border-white/10 pt-4">
          <button
            onClick={() => onInspectStorm(focusedStorm)}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-sky-400 py-3 text-xs font-black text-slate-950 shadow hover:bg-sky-300"
          >
            <Sliders className="h-4 w-4" />
            Dossier & Setup
          </button>
          <button
            onClick={() => onQuickLaunchStorm(focusedStorm)}
            className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-400 py-3 text-xs font-black text-slate-950 shadow hover:bg-emerald-300"
          >
            <Play className="h-4 w-4 fill-current" />
            Quick 3D Launch
          </button>
        </div>
      </div>
    </div>
  );
};
