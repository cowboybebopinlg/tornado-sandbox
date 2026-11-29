/**
 * @fileoverview Application Settings Modal (Maps, Terrain, Audio & Simulation Defaults).
 */

import React from 'react';
import { Settings, Volume2, VolumeX, X } from 'lucide-react';
import type {
  MapBasemapStyle,
  TerrainSettings,
  WeatherSettings,
} from '../types/sandbox';

export interface AppSettingsModalProps {
  isOpen: boolean;
  terrain: TerrainSettings;
  weather: WeatherSettings;
  isMuted: boolean;
  onChangeTerrain: (t: TerrainSettings) => void;
  onChangeWeather: (w: WeatherSettings) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export const AppSettingsModal: React.FC<AppSettingsModalProps> = ({
  isOpen,
  terrain,
  weather,
  isMuted,
  onChangeTerrain,
  onChangeWeather,
  onToggleMute,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xl">
      <div className="flex max-h-[85dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400 text-slate-950">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">App Settings</h2>
              <p className="text-xs text-slate-400">
                Customize 3D maps, GIS layers, speed & sound
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700"
            aria-label="Close Settings"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-xs">
          {/* Audio */}
          <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 p-3.5">
            <div className="flex items-center gap-2.5">
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-slate-400" />
              ) : (
                <Volume2 className="h-4 w-4 text-emerald-400" />
              )}
              <div>
                <div className="font-black text-white">Sound Effects & Audio</div>
                <div className="text-[11px] text-slate-400">
                  Wind roar, V8 engine, thunder, sirens & hail
                </div>
              </div>
            </div>
            <button
              onClick={onToggleMute}
              className={`rounded-xl px-3 py-1.5 text-xs font-black transition ${
                isMuted
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-emerald-400 text-slate-950'
              }`}
            >
              {isMuted ? 'Muted' : 'Enabled'}
            </button>
          </div>

          {/* Ground Map Basemap */}
          <div>
            <div className="mb-1.5 font-extrabold uppercase tracking-wider text-slate-300">
              Default 3D Ground Map
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'osm-standard', label: '🗺️ Street Map (OSM)' },
                  { id: 'esri-satellite', label: '🛰️ Satellite Imagery' },
                  { id: 'carto-dark', label: '🌙 Dark Radar' },
                  { id: 'biome-procedural', label: '🌲 3D Biome Colors' },
                ] as { id: MapBasemapStyle; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => onChangeTerrain({ ...terrain, mapStyle: m.id })}
                  className={`rounded-xl border px-3 py-2 text-left font-extrabold transition ${
                    terrain.mapStyle === m.id
                      ? 'border-sky-300 bg-sky-400 text-slate-950'
                      : 'border-white/10 bg-slate-800 text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* GIS & Visual Toggles */}
          <div className="space-y-2">
            <div className="font-extrabold uppercase tracking-wider text-slate-300">
              3D GIS & Visual Layers
            </div>
            <SettingToggle
              label="USGS / SRTM Real Terrain Elevation"
              enabled={terrain.useRealElevation}
              onToggle={() =>
                onChangeTerrain({
                  ...terrain,
                  useRealElevation: !terrain.useRealElevation,
                })
              }
            />
            <SettingToggle
              label="3D OpenStreetMap Highways & Roads"
              enabled={terrain.show3DRoads}
              onToggle={() =>
                onChangeTerrain({ ...terrain, show3DRoads: !terrain.show3DRoads })
              }
            />
            <SettingToggle
              label="3D Historical Cone Lifespan Swath"
              enabled={terrain.showConeLifespanSwath}
              onToggle={() =>
                onChangeTerrain({
                  ...terrain,
                  showConeLifespanSwath: !terrain.showConeLifespanSwath,
                })
              }
            />
          </div>

          {/* Default Replay Speed */}
          <div>
            <div className="mb-1.5 font-extrabold uppercase tracking-wider text-slate-300">
              Storm Playback Speed ({weather.forwardSpeed.toFixed(1)}x)
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[0.5, 1.0, 2.0].map((spd) => (
                <button
                  key={spd}
                  onClick={() => onChangeWeather({ ...weather, forwardSpeed: spd })}
                  className={`rounded-xl border py-2 font-black transition ${
                    Math.abs(weather.forwardSpeed - spd) < 0.05
                      ? 'border-sky-300 bg-sky-400 text-slate-950'
                      : 'border-white/10 bg-slate-800 text-slate-300'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const SettingToggle: React.FC<{
  label: string;
  enabled: boolean;
  onToggle: () => void;
}> = ({ label, enabled, onToggle }) => (
  <button
    onClick={onToggle}
    className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-slate-950/70 px-3.5 py-2.5 text-left"
  >
    <span className="font-bold text-slate-200">{label}</span>
    <span
      className={`rounded-lg px-2.5 py-1 text-[10px] font-black ${
        enabled ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-400'
      }`}
    >
      {enabled ? 'ON' : 'OFF'}
    </span>
  </button>
);
