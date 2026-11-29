/**
 * @fileoverview Parental-Gated One-Time Pro Unlock Modal (Google Play IAP Option A).
 *
 * Includes a kid-safe Parental Gate (multiplication challenge) before exposing purchase
 * actions, aligning with Google Play Families Policy.
 */

import React, { useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Sparkles, X } from 'lucide-react';
import { EntitlementService } from '../services/EntitlementService';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-xl">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-amber-400/35 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400 text-slate-950">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-black text-white">
                Unlock Full Storm Archive
              </h2>
              <p className="text-[11px] text-slate-400">
                One-time family purchase • No ads • No subscriptions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-800 text-slate-300 hover:bg-slate-700"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 text-xs">
          <div className="space-y-2 rounded-2xl border border-white/10 bg-slate-950/70 p-3.5 text-slate-200">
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
