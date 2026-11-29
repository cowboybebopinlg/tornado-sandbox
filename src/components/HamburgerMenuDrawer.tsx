/**
 * @fileoverview Slide-Out Left Hamburger Navigation Drawer.
 *
 * Gives users clean, organized access to:
 * - Current Storm Overview & Details
 * - Storm Archive Turnstile / Map
 * - App Settings
 * - Photo Scrapbook & Mission Log
 * - Credits & Open-Source Licenses
 */

import React from 'react';
import {
  Award,
  BookOpen,
  Camera,
  FileText,
  Navigation,
  Settings,
  Wind,
  X,
} from 'lucide-react';
import type { HistoricalTornado } from '../types/sandbox';

export interface HamburgerMenuDrawerProps {
  isOpen: boolean;
  selectedTornado: HistoricalTornado;
  photoCount: number;
  missionCount: number;
  onClose: () => void;
  onOpenCurrentStormDetails: () => void;
  onOpenStormArchive: () => void;
  onOpenSettings: () => void;
  onOpenScrapbook: () => void;
  onOpenMissions: () => void;
  onOpenCredits: () => void;
}

export const HamburgerMenuDrawer: React.FC<HamburgerMenuDrawerProps> = ({
  isOpen,
  selectedTornado,
  photoCount,
  missionCount,
  onClose,
  onOpenCurrentStormDetails,
  onOpenStormArchive,
  onOpenSettings,
  onOpenScrapbook,
  onOpenMissions,
  onOpenCredits,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Left Slide-Out Panel */}
      <nav className="doppler-drawer relative z-10 flex h-full w-72 max-w-[85vw] flex-col justify-between border-r border-slate-700/70 p-4">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-md border border-sky-400/50 bg-sky-500/20 text-sky-300">
                <Wind className="h-4 w-4" />
              </div>
              <div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-sky-400">
                  NWS Command
                </div>
                <span className="text-sm font-extrabold tracking-tight text-white">
                  Tornado Alley 3D
                </span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
              aria-label="Close Menu"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Active Storm Summary Card */}
          <div className="rounded-2xl border border-sky-400/25 bg-slate-950/80 p-3">
            <div className="text-[10px] font-black uppercase tracking-wider text-sky-400">
              Active Storm
            </div>
            <div className="mt-0.5 truncate text-sm font-black text-white">
              {selectedTornado.name}
            </div>
            <div className="text-[11px] text-slate-400">
              EF{selectedTornado.efRating} • {selectedTornado.region}
            </div>
          </div>

          {/* Navigation Items */}
          <div className="space-y-1.5">
            <MenuButton
              icon={BookOpen}
              label="Current Storm Details"
              sublabel="Overview, timeline & radar"
              onClick={() => {
                onClose();
                onOpenCurrentStormDetails();
              }}
            />
            <MenuButton
              icon={Navigation}
              label="Browse All Storms"
              sublabel="Turnstile, U.S. map & custom"
              onClick={() => {
                onClose();
                onOpenStormArchive();
              }}
            />
            <MenuButton
              icon={Settings}
              label="App Settings"
              sublabel="Maps, terrain, audio & speed"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
            />
            <MenuButton
              icon={Camera}
              label={`Photo Scrapbook (${photoCount})`}
              sublabel="Saved windshield snapshots"
              onClick={() => {
                onClose();
                onOpenScrapbook();
              }}
            />
            <MenuButton
              icon={Award}
              label={`Mission Log (${missionCount}/12)`}
              sublabel="Storm chaser badges"
              onClick={() => {
                onClose();
                onOpenMissions();
              }}
            />
          </div>
        </div>

        <div className="border-t border-white/10 pt-3">
          <MenuButton
            icon={FileText}
            label="Credits & Licenses"
            sublabel="NOAA, OSM, Kenney CC0 & OSS"
            onClick={() => {
              onClose();
              onOpenCredits();
            }}
          />
        </div>
      </nav>
    </div>
  );
};

const MenuButton: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  sublabel: string;
  onClick: () => void;
}> = ({ icon: Icon, label, sublabel, onClick }) => (
  <button
    onClick={onClick}
    className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition hover:bg-slate-800 active:scale-[0.99]"
  >
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-sky-300">
      <Icon className="h-4 w-4" />
    </div>
    <div className="min-w-0 flex-1">
      <div className="truncate text-xs font-black text-white">{label}</div>
      <div className="truncate text-[10px] text-slate-400">{sublabel}</div>
    </div>
  </button>
);
