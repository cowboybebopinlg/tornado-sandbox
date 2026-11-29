/**
 * @fileoverview Parental-Gated One-Time Pro Unlock Modal (Google Play IAP Option A).
 *
 * Includes a kid-safe Parental Gate (multiplication challenge) before exposing purchase
 * actions, aligning with Google Play Families Policy.
 */

import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';
import { EntitlementService } from '../services/EntitlementService';
import { ConsoleHeader, SecondaryButton } from './ui/primitives';

export interface ProUnlockModalProps {
  isOpen: boolean;
  onUnlocked: () => void;
  onClose: () => void;
}

export const ProUnlockModal: React.FC<ProUnlockModalProps> = ({
  isOpen,
  onUnlocked,
  onClose,
}) => {
  const [gateAnswer, setGateAnswer] = useState('');
  const [gatePassed, setGatePassed] = useState(false);
  const [gateError, setGateError] = useState(false);

  if (!isOpen) return null;

  const handleVerifyGate = (e: React.FormEvent) => {
    e.preventDefault();
    if (gateAnswer.trim() === '56') {
      setGatePassed(true);
      setGateError(false);
    } else {
      setGateError(true);
    }
  };

  const handleCompletePurchase = () => {
    // Hook point for @capgo/capacitor-native-purchases (Google Play Billing v6+)
    EntitlementService.setProUnlocked(true);
    onUnlocked();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#070a10]/90 p-4 backdrop-blur-xl">
      <div className="doppler-panel w-full max-w-md overflow-hidden rounded-xl border-amber-500/40">
        <ConsoleHeader
          eyebrow="Family Archive Pass"
          title="Unlock Full Storm Archive"
          subtitle="One-time purchase • No ads • No subscriptions"
          accent="amber"
          rightSlot={
            <SecondaryButton size="sm" onClick={onClose} aria-label="Close">
              <X className="h-4 w-4" />
            </SecondaryButton>
          }
        />

        <div className="space-y-4 p-5 text-xs">
          <div className="space-y-2 rounded-lg border border-slate-700/60 bg-[#070a10]/80 p-3.5 text-slate-200">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>All 15 Historical NOAA Tornadoes & Dossiers</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>First-Person Gyro Photography Mode</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Build-Your-Own Custom Outbreak Designer</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Deployable "Turtle" Weather Probes</span>
            </div>
          </div>

          {!gatePassed ? (
            <form
              onSubmit={handleVerifyGate}
              className="space-y-3 rounded-2xl border border-sky-400/30 bg-sky-950/30 p-4"
            >
              <div className="flex items-center gap-2 font-black text-sky-300">
                <ShieldCheck className="h-4 w-4" />
                <span>Parents Only Gate</span>
              </div>
              <p className="text-[11px] text-slate-300">
                To continue, ask a parent to solve: <strong>What is 7 × 8?</strong>
              </p>
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  value={gateAnswer}
                  onChange={(e) => setGateAnswer(e.target.value)}
                  placeholder="Answer"
                  className="w-28 rounded-xl border border-white/15 bg-slate-950 px-3 py-2 text-sm font-black text-white outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  className="flex-1 rounded-xl bg-sky-400 py-2 text-xs font-black text-slate-950 hover:bg-sky-300"
                >
                  Verify Parent
                </button>
              </div>
              {gateError && (
                <p className="text-[11px] font-bold text-rose-400">
                  Incorrect answer — please try again.
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-2.5">
              <button
                onClick={handleCompletePurchase}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 py-3.5 text-sm font-black text-slate-950 shadow-lg active:scale-[0.99]"
              >
                <Lock className="h-4 w-4" />
                Unlock Everything • \$2.99 One-Time
              </button>
              <button
                onClick={handleCompletePurchase}
                className="w-full rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700"
              >
                Restore Previous Purchase
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
