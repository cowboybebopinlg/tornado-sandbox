import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';

export type ButtonTone = 'cyan' | 'amber' | 'emerald' | 'red';

interface ActionButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: ButtonTone;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
}

const PRIMARY_TONE_CLASSES: Record<ButtonTone, string> = {
  cyan: 'bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 border-sky-300/70 shadow-[0_0_18px_rgba(14,165,233,0.28)]',
  amber:
    'bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-slate-950 border-amber-300/70 shadow-[0_0_18px_rgba(245,158,11,0.28)]',
  emerald:
    'bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 border-emerald-300/70 shadow-[0_0_18px_rgba(16,185,129,0.28)]',
  red: 'bg-red-500 hover:bg-red-400 active:bg-red-600 text-white border-red-300/70 shadow-[0_0_18px_rgba(239,68,68,0.28)]',
};

const SECONDARY_TONE_CLASSES: Record<ButtonTone, string> = {
  cyan: 'border-slate-600/80 hover:border-sky-400/70 text-slate-100 hover:text-sky-200',
  amber:
    'border-amber-500/45 hover:border-amber-400/80 text-amber-200 hover:text-amber-100',
  emerald:
    'border-emerald-500/45 hover:border-emerald-400/80 text-emerald-200 hover:text-emerald-100',
  red: 'border-red-500/45 hover:border-red-400/80 text-red-200 hover:text-red-100',
};

const SIZE_CLASSES: Record<'sm' | 'md', string> = {
  sm: 'h-9 px-3.5 text-xs',
  md: 'h-11 px-4.5 text-xs',
};

/**
 * Primary CTA — High-contrast tactical instrument action.
 */
export function PrimaryButton({
  tone = 'cyan',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ActionButtonProps) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-md border font-extrabold uppercase tracking-[0.08em] whitespace-nowrap transition-all active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none ${SIZE_CLASSES[size]} ${PRIMARY_TONE_CLASSES[tone]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Secondary Action — Structured dark tactical button with hairline border.
 */
export function SecondaryButton({
  tone = 'cyan',
  size = 'md',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ActionButtonProps) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-2 rounded-md border bg-[#131b2b] hover:bg-[#192338] font-bold uppercase tracking-[0.08em] whitespace-nowrap transition-all active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none ${SIZE_CLASSES[size]} ${SECONDARY_TONE_CLASSES[tone]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

/**
 * Tertiary / Ghost Utility — Low-profile console action.
 */
export function TertiaryButton({
  size = 'sm',
  fullWidth = false,
  className = '',
  children,
  ...rest
}: ActionButtonProps) {
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border border-transparent hover:border-slate-700/80 bg-transparent hover:bg-slate-800/65 text-slate-300 hover:text-white font-semibold uppercase tracking-[0.06em] whitespace-nowrap transition-all active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

interface ConsoleHeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  accent?: ButtonTone;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  className?: string;
}

const DOT_TONE: Record<ButtonTone, string> = {
  cyan: 'bg-sky-400 shadow-[0_0_8px_#38bdf8]',
  amber: 'bg-amber-400 shadow-[0_0_8px_#fbbf24]',
  emerald: 'bg-emerald-400 shadow-[0_0_8px_#34d399]',
  red: 'bg-red-500 shadow-[0_0_8px_#ef4444]',
};

/**
 * Standardized NWS Doppler Console Header for modals, drawers, and overlays.
 */
export function ConsoleHeader({
  eyebrow,
  title,
  subtitle,
  accent = 'cyan',
  leftSlot,
  rightSlot,
  className = '',
}: ConsoleHeaderProps) {
  return (
    <header
      className={`doppler-header flex items-center justify-between gap-3 px-4 py-3 sm:px-5 ${className}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {leftSlot}
        <div className="min-w-0">
          {eyebrow && (
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-slate-400">
              <span className={`inline-block w-1.5 h-1.5 rounded-full ${DOT_TONE[accent]}`} />
              <span className="truncate">{eyebrow}</span>
            </div>
          )}
          <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-slate-100 truncate">
            {title}
          </h2>
          {subtitle && (
            <p className="text-xs text-slate-400 truncate mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
    </header>
  );
}

/**
 * Standardized Drawer / Footer container with NWS Doppler instrument styling.
 */
export function ConsoleDrawer({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`doppler-drawer rounded-xl ${className}`}>
      {children}
    </div>
  );
}

export function ConsoleFooter({
  className = '',
  children,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <footer
      {...rest}
      className={`doppler-footer flex items-center justify-between gap-3 px-4 py-3 sm:px-5 ${className}`}
    >
      {children}
    </footer>
  );
}
