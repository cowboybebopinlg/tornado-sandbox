/**
 * @fileoverview Credits, Data Attributions & Open-Source Licenses Modal.
 *
 * Provides transparent attribution for NOAA/NWS/SPC historical data, Wikimedia Commons
 * Public Domain/CC storm photos, OpenStreetMap, Esri, AWS Terrain Tiles, Kenney CC0
 * 3D/audio assets, and open-source libraries (required for Google Play Store compliance).
 */

import React from 'react';
import { FileText, X } from 'lucide-react';

export interface CreditsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xl">
      <div className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-400 text-slate-950">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Credits, Data Sources & Licenses
              </h2>
              <p className="text-xs text-slate-400">
                Open scientific data & open-source attributions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800 text-slate-200 hover:bg-slate-700"
            aria-label="Close Credits"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto p-5 text-xs leading-relaxed text-slate-300">
          <CreditSection
            title="🌪️ Historical Tornado & Weather Radar Data"
            items={[
              'NOAA National Weather Service (NWS) Storm Events Database & Storm Prediction Center (SPC) — Public Domain.',
              'Iowa Environmental Mesonet (IEM) / NOAA WSR-88D NEXRAD WMS-T Historical Reflectivity Archive.',
            ]}
          />
          <CreditSection
            title="📸 Historical Storm Photographs"
            items={[
              'NOAA Photo Library, NWS Forecast Offices, NASA Earth Observatory, and CIRA (U.S. Government Public Domain).',
              'Wikimedia Commons contributors (CC0 1.0, CC BY-SA 3.0 / 4.0) — individual credits shown on each Storm Overview page.',
            ]}
          />
          <CreditSection
            title="🗺️ Maps, Roads, Buildings & Elevation"
            items={[
              'OpenStreetMap & Overpass API — © OpenStreetMap contributors (ODbL).',
              'Esri World Imagery & CARTO Basemaps (Attribution as required by tile providers).',
              'AWS Open Data / Mapzen Terrarium USGS & NASA SRTM Digital Elevation Tiles.',
            ]}
          />
          <CreditSection
            title="🚗 3D Models & Sound Effects"
            items={[
              'Kenney 3D City, Nature, and Racing Kits & Audio Packs — CC0 1.0 Universal (Public Domain).',
            ]}
          />
          <CreditSection
            title="⚙️ Open-Source Software"
            items={[
              'Three.js (MIT), React (MIT), Tailwind CSS (MIT), Lucide Icons (ISC), and Vite (MIT).',
            ]}
          />
        </div>
      </div>
    </div>
  );
};

const CreditSection: React.FC<{ title: string; items: string[] }> = ({
  title,
  items,
}) => (
  <div className="rounded-2xl border border-white/10 bg-slate-950/70 p-3.5">
    <div className="mb-1.5 text-xs font-black text-sky-300">{title}</div>
    <ul className="list-disc space-y-1 pl-4 text-[11px] text-slate-300">
      {items.map((item, idx) => (
        <li key={idx}>{item}</li>
      ))}
    </ul>
  </div>
);
