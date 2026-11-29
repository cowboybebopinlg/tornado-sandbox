/**
 * @fileoverview Multi-Touch Proportional Virtual Thumbstick for Mobile Driving Controls.
 *
 * Uses Pointer Events + `setPointerCapture` so left-thumb steering and right-thumb
 * throttle/brake operate independently at the same time on touchscreens.
 */

import React, { useRef, useState } from 'react';

export interface VirtualThumbstickProps {
  /** Restricts visual & output movement to horizontal (`x`), vertical (`y`), or both (`both`). */
  axis?: 'x' | 'y' | 'both';
  label: string;
  accentColor?: 'sky' | 'emerald';
  onChange: (x: number, y: number) => void;
}

export const VirtualThumbstick: React.FC<VirtualThumbstickProps> = ({
  axis = 'both',
  label,
  accentColor = 'sky',
  onChange,
}) => {
  const padRef = useRef<HTMLDivElement>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  const maxRadius = 28;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = axis === 'y' ? 0 : clientX - cx;
    let dy = axis === 'x' ? 0 : clientY - cy;

    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    // Normalize to [-1, +1] (y is inverted so pushing up = +1 gas, pulling down = -1 brake)
    const normX = Number((dx / maxRadius).toFixed(3));
    const normY = Number((-dy / maxRadius).toFixed(3));
    onChange(normX, normY);
  };

  const resetStick = () => {
    activePointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onChange(0, 0);
  };

  const knobColor =
    accentColor === 'emerald'
      ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_16px_rgba(52,211,153,0.55)]'
      : 'bg-sky-400 border-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.55)]';

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.preventDefault();
          activePointerId.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          updateFromClient(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointerId.current !== e.pointerId) return;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          resetStick();
        }}
        onPointerCancel={resetStick}
        className="relative flex h-20 w-20 touch-none items-center justify-center rounded-full border border-white/20 bg-slate-900/90 shadow-inner sm:h-24 sm:w-24"
      >
        {/* Axis Guide Lines */}
        {axis === 'x' && (
          <div className="pointer-events-none absolute inset-x-3 h-0.5 rounded-full bg-white/15" />
        )}
        {axis === 'y' && (
          <div className="pointer-events-none absolute inset-y-3 w-0.5 rounded-full bg-white/15" />
        )}

        {/* Movable Thumb Knob */}
        <div
          style={{
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className={`pointer-events-none h-9 w-9 rounded-full border-2 transition-transform duration-75 sm:h-10 sm:w-10 ${knobColor}`}
        />
      </div>
      <span className="text-[9px] font-black uppercase tracking-wider text-slate-300">
        {label}
      </span>
    </div>
  );
};
