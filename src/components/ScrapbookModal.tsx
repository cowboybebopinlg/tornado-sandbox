/**
 * @fileoverview Storm Chaser Photo & Radar Snapshot Scrapbook Modal.
 *
 * Displays timestamped, telemetry-stamped screenshots captured from the 3D Windshield/Chase
 * camera and stored locally in `localStorage`.
 */

import React from 'react';
import { Camera, Download, Trash2, X } from 'lucide-react';
import type { ChaserPhotoEntry } from '../types/sandbox';
import { ConsoleHeader, SecondaryButton } from './ui/primitives';

export interface ScrapbookModalProps {
  isOpen: boolean;
  photos: ChaserPhotoEntry[];
  onClose: () => void;
  onDeletePhoto: (id: string) => void;
  onClearAll: () => void;
}

export const ScrapbookModal: React.FC<ScrapbookModalProps> = ({
  isOpen,
  photos,
  onClose,
  onDeletePhoto,
  onClearAll,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a10]/90 p-4 backdrop-blur-xl">
      <div className="doppler-panel flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl">
        <ConsoleHeader
          eyebrow="Field Archive"
          title="Storm Chaser Photo Scrapbook"
          subtitle={`${photos.length} ${photos.length === 1 ? 'snapshot' : 'snapshots'} saved locally`}
          accent="cyan"
          rightSlot={
            <>
              {photos.length > 0 && (
                <SecondaryButton tone="red" size="sm" onClick={onClearAll}>
                  Clear All
                </SecondaryButton>
              )}
              <SecondaryButton size="sm" onClick={onClose} aria-label="Close Scrapbook">
                <X className="h-4 w-4" />
              </SecondaryButton>
            </>
          }
        />

        <div className="flex-1 overflow-y-auto p-5">
          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Camera className="mb-3 h-12 w-12 text-slate-600" />
              <p className="text-sm font-black text-slate-300">
                No Storm Chaser Photos Yet!
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-400">
                Tap the 📸 Snap Photo button while driving or watching a tornado to save a
                telemetry-stamped postcard here.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950 shadow-lg"
                >
                  <img
                    src={photo.dataUrl}
                    alt={photo.stormName}
                    className="aspect-video w-full object-cover"
                  />
                  <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-white">
                        {photo.stormName} • EF{photo.efRating} ({photo.windMph} mph)
                      </div>
                      <div className="truncate font-mono text-[10px] text-slate-400">
                        {photo.timestamp} • {photo.gpsLabel}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <a
                        href={photo.dataUrl}
                        download={`${photo.stormName.replace(/\s+/g, '_')}.jpg`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-400/20 text-sky-300 hover:bg-sky-400/30"
                        title="Download Photo"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                      <button
                        onClick={() => onDeletePhoto(photo.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
                        title="Delete Photo"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
