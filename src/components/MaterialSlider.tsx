/**
 * @fileoverview Reusable Material Design 3 range slider card for touch-friendly mobile controls.
 *
 * SOLID Design:
 * - Single Responsibility Principle (SRP): Renders a labeled M3 surface card with a value badge
 *   and accessible range slider input.
 */

import React from 'react';

export interface MaterialSliderProps {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
}

export const MaterialSlider: React.FC<MaterialSliderProps> = ({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
}) => (
  <div className="rounded-2xl border border-white/10 bg-slate-800/80 px-3.5 py-2.5">
    <div className="mb-1.5 flex items-center justify-between text-xs">
      <span className="font-bold text-slate-200">{label}</span>
      <span className="rounded-md bg-slate-900 px-2 py-0.5 font-black text-sky-300">
        {valueLabel}
      </span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="h-2.5 w-full cursor-pointer accent-sky-400"
    />
  </div>
);
