/**
 * @fileoverview Parental-Gated One-Time Pro Unlock Modal (Google Play IAP Option A).
 *
 * Includes a dynamic kid-safe Parental Gate (randomized multiplication challenge)
 * before exposing purchase or restore actions, aligning with Google Play Families Policy.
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

function createMathChallenge(): { a: number; b: number; answer: number } {
  const factors = [6, 7, 8, 9, 12];
  const a = factors[Math.floor(Math.random() * factors.length)];
  const b = factors[Math.floor(Math.random() * factors.length)];
  return { a, b, answer: a * b };
}

export const ProUnlockModal: React.FC<ProUnlockModalProps> = ({
  isOpen,
  onUnlocked,
  onClose,
}) => {
  if (!isOpen) return null;
  return <ProUnlockModalContent onUnlocked={onUnlocked} onClose={onClose} />;
};

const ProUnlockModalContent: React.FC<Omit<ProUnlockModalProps, 'isOpen'>> = ({
  onUnlocked,
  onClose,
}) => {
  const [challenge, setChallenge] = useState(createMathChallenge);
  const [gateAnswer, setGateAnswer] = useState('');
  const [gatePassed, setGatePassed] = useState(false);
  const [gateError, setGateError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [billingMessage, setBillingMessage] = useState<string | null>(null);

  const handleVerifyGate = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number.parseInt(gateAnswer.trim(), 10);
    if (parsed === challenge.answer) {
      setGatePassed(true);
      setGateError(false);
      setBillingMessage(null);
    } else {
      setGateError(true);
      setChallenge(createMathChallenge());
      setGateAnswer('');
    }
  };

  const handleCompletePurchase = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setBillingMessage(null);
    const res = await EntitlementService.purchasePro();
    setIsBusy(false);
    if (res.success) {
      onUnlocked();
      onClose();
    } else {
      setBillingMessage(res.error ?? 'Purchase did not complete.');
    }
  };

  const handleRestorePurchase = async () => {
    if (isBusy) return;
    setIsBusy(true);
    setBillingMessage(null);
    const res = await EntitlementService.restorePurchases();
    setIsBusy(false);
    if (res.restored) {
      onUnlocked();
      onClose();
    } else {
      setBillingMessage(res.error ?? 'No previous purchase found.');
    }
  };

  const handleSimulateTestUnlock = () => {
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
                To continue, ask a parent to solve:{' '}
                <strong>
                  What is {challenge.a} × {challenge.b}?
                </strong>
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
                  Incorrect answer — a new question has been generated.
                </p>
              )}
            </form>
          ) : (
            <div className="space-y-2.5">
              <button
                onClick={handleCompletePurchase}
                disabled={isBusy}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 to-orange-400 py-3.5 text-sm font-black text-slate-950 shadow-lg active:scale-[0.99] disabled:opacity-60"
              >
                <Lock className="h-4 w-4" />
                {isBusy
                  ? 'Connecting to Google Play...'
                  : 'Unlock Everything • $2.99 One-Time'}
              </button>
              <button
                onClick={handleRestorePurchase}
                disabled={isBusy}
                className="w-full rounded-xl bg-slate-800 py-2.5 text-xs font-bold text-slate-300 hover:bg-slate-700 disabled:opacity-60"
              >
                Restore Previous Purchase
              </button>
              {billingMessage && (
                <p className="text-center text-[11px] font-semibold text-amber-300">
                  {billingMessage}
                </p>
              )}
              {EntitlementService.isTestPurchaseAllowed() && (
                <button
                  onClick={handleSimulateTestUnlock}
                  className="w-full rounded-xl border border-emerald-400/40 bg-emerald-950/50 py-2 text-[11px] font-extrabold text-emerald-300 hover:bg-emerald-900/60"
                >
                  🧪 Pre-Launch Test: Simulate Pro Unlock
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
