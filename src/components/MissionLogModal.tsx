/**
 * @fileoverview Storm Chaser Mission Log & Achievement Badges Modal.
 */

import React from 'react';
import { Award, CheckCircle2, Lock, X } from 'lucide-react';

interface MissionBadgeDef {
  id: string;
  icon: string;
  title: string;
  description: string;
}

const MISSION_BADGES: MissionBadgeDef[] = [
  {
    id: 'probe-intercept',
    icon: '📡',
    title: 'Dorothy Probe Intercept',
    description: 'Deploy a weather probe and capture core telemetry inside a tornado.',
  },
  {
    id: 'vortex-lift',
    icon: '🌪️',
    title: 'Inside the Vortex',
    description: 'Drive the Storm Chaser pickup into the core and get lifted into the funnel!',
  },
  {
    id: 'storm-photographer',
    icon: '📸',
    title: 'Storm Photographer',
    description: 'Snap a stamped storm photo in First-Person or Drive Truck mode.',
  },
  {
    id: 'alley-explorer',
    icon: '🗺️',
    title: 'Tornado Alley Explorer',
    description: 'Launch and study at least 3 different historical NOAA tornadoes.',
  },
  {
    id: 'outbreak-architect',
    icon: '✏️',
    title: 'Outbreak Architect',
    description: 'Design and launch your own custom tornado track in Build Storm.',
  },
  {
    id: 'nws-surveyor',
    icon: '📋',
    title: 'NWS Field Surveyor',
    description: 'Tap damaged rubble or toppled trees in 3D to inspect an EF Damage Report.',
  },
  {
    id: 'ef5-survivor',
    icon: '⚡',
    title: 'EF5 Close Call',
    description: 'Drive the Storm Chaser pickup within 0.35 miles of an EF5 monster.',
  },
  {
    id: 'paparazzi-pro',
    icon: '🎞️',
    title: 'Storm Paparazzi',
    description: 'Collect 5 or more stamped storm snapshots in your Photo Scrapbook.',
  },
  {
    id: 'night-chaser',
    icon: '🌙',
    title: 'Nocturnal Chaser',
    description: 'Chase or observe a tornado at night with power flashes & lightning.',
  },
  {
    id: 'radar-meteorologist',
    icon: '🟢',
    title: 'Doppler Analyst',
    description: 'Activate the NOAA NEXRAD or Doppler Velocity rotation overlay.',
  },
  {
    id: 'offroad-wrangler',
    icon: '🌾',
    title: 'Off-Road Wrangler',
    description: 'Take the Storm Chaser truck off-road across plains at 30+ MPH.',
  },
  {
    id: 'storm-historian',
    icon: '📚',
    title: 'Storm Historian',
    description: 'Inspect a historical timeline moment map & funnel scale.',
  },
];

export interface MissionLogModalProps {
  isOpen: boolean;
  unlockedIds: string[];
  onClose: () => void;
}

export const MissionLogModal: React.FC<MissionLogModalProps> = ({
  isOpen,
  unlockedIds,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xl">
      <div className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
              <Award className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Storm Chaser Mission Log
              </h2>
              <p className="text-xs text-slate-400">
                {unlockedIds.length} of {MISSION_BADGES.length} badges unlocked
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700"
            aria-label="Close Mission Log"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {MISSION_BADGES.map((badge) => {
            const unlocked = unlockedIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`flex items-start gap-3 rounded-2xl border p-3.5 transition ${
                  unlocked
                    ? 'border-amber-400/50 bg-amber-500/10'
                    : 'border-white/10 bg-slate-950/60 opacity-65'
                }`}
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-xl">
                  {badge.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-xs font-black text-white">
                      {badge.title}
                    </span>
                    {unlocked ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                    )}
                  </div>
                  <p className="mt-1 text-[11px] leading-snug text-slate-300">
                    {badge.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
