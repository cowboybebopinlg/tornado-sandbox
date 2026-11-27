/**
 * @fileoverview Storm Chaser Photo & Radar Snapshot Scrapbook Modal.
 *
 * Displays timestamped, telemetry-stamped screenshots captured from the 3D Windshield/Chase
 * camera and stored locally in `localStorage`.
 */

import React from 'react';
import { Camera, Download, Trash2, X } from 'lucide-react';
import type { ChaserPhotoEntry } from '../types/sandbox';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xl">
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400 text-slate-950">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Storm Chaser Photo Scrapbook
              </h2>
              <p className="text-xs text-slate-400">
                {photos.length} {photos.length === 1 ? 'snapshot' : 'snapshots'} saved locally
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {photos.length > 0 && (
              <button
                onClick={onClearAll}
                className="rounded-xl bg-rose-500/20 px-3 py-1.5 text-xs font-bold text-rose-300 hover:bg-rose-500/30"
              >
                Clear All
              </button>
            )}
            <button
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700"
              aria-label="Close Scrapbook"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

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
