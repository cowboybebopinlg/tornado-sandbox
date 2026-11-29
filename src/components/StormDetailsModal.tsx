/**
 * @fileoverview Standalone Storm Details Modal (Opened from Hamburger Menu -> Current Storm Details).
 *
 * Unlike `StormSelectorModal`, this view has NO "Back to Turnstile", NO "Resume 3D", and NO
 * "Launch 3D" button—it strictly displays the active storm's encyclopedia dossier and closes
 * cleanly back to the running 3D simulation.
 */

import React from 'react';
import { BookOpen, X } from 'lucide-react';
import type { HistoricalTornado } from '../types/sandbox';
import { StormDossierCard } from './StormDossierCard';

export interface StormDetailsModalProps {
  isOpen: boolean;
  storm: HistoricalTornado;
  onInspectMoment?: () => void;
  onClose: () => void;
}

export const StormDetailsModal: React.FC<StormDetailsModalProps> = ({
  isOpen,
  storm,
  onInspectMoment,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-slate-100 backdrop-blur-xl">
      <div className="flex items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400 text-slate-950">
            <BookOpen className="h-4 w-4" />
          </div>
          <span className="truncate text-sm font-black text-white sm:text-base">
            {storm.name} • Storm Details
          </span>
        </div>

        <button
          onClick={onClose}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700"
          aria-label="Close Storm Details"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mx-auto w-full max-w-3xl flex-1 overflow-y-auto p-4 sm:p-6">
        <StormDossierCard storm={storm} onInspectMoment={onInspectMoment} />
      </div>
    </div>
  );
};
