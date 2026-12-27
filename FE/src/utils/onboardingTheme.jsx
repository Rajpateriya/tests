import React from 'react';

// Static Tailwind accent maps so JIT never strips dynamic class names.
export const ACCENT_STYLES = {
  cyan: {
    orbA: 'from-cyan-400/35 via-sky-500/25 to-blue-600/20 dark:from-cyan-500/25 dark:via-sky-600/20 dark:to-blue-700/20',
    orbB: 'from-emerald-400/30 via-teal-400/25 to-cyan-500/15 dark:from-emerald-500/20 dark:via-teal-500/18 dark:to-cyan-600/15',
    badge: 'from-cyan-500/15 to-emerald-500/15 border-cyan-500/25 dark:border-cyan-400/25 text-cyan-800 dark:text-cyan-300',
    iconBg: 'from-cyan-500 to-blue-600 shadow-cyan-500/30',
    cardGlow: 'hover:border-cyan-400/70 dark:hover:border-cyan-400/40 hover:shadow-[0_24px_60px_-20px_rgba(8,145,178,0.32)]',
    cardTint: 'from-cyan-500/[0.07] via-transparent to-emerald-500/[0.06]',
    gradientText: 'from-cyan-600 via-blue-600 to-emerald-500 dark:from-cyan-300 dark:via-sky-300 dark:to-emerald-300',
    cta: 'from-cyan-600 via-blue-600 to-emerald-600 hover:from-cyan-500 hover:via-blue-500 hover:to-emerald-500 shadow-[0_14px_34px_-10px_rgba(8,145,178,0.65)]',
    focusBorder: 'focus-within:border-cyan-500/70 dark:focus-within:border-cyan-400/60 focus-within:shadow-[0_0_0_4px_rgba(6,182,212,0.14)]',
    focusIcon: 'group-focus-within:text-cyan-600 dark:group-focus-within:text-cyan-400',
    accentText: 'text-cyan-700 dark:text-cyan-400',
    stepActive: 'from-cyan-500 to-blue-600 border-cyan-300/70 shadow-[0_6px_22px_-4px_rgba(6,182,212,0.55)]',
    summaryCard: 'from-cyan-500/[0.09] via-blue-500/[0.07] to-emerald-500/[0.09] border-cyan-500/25 dark:border-cyan-400/20',
    razorpayColor: '#0891B2',
  },
  rose: {
    orbA: 'from-rose-400/35 via-pink-500/25 to-fuchsia-500/20 dark:from-rose-500/25 dark:via-pink-600/20 dark:to-fuchsia-700/20',
    orbB: 'from-amber-400/25 via-rose-400/20 to-pink-500/15 dark:from-amber-500/18 dark:via-rose-500/18 dark:to-pink-600/15',
    badge: 'from-rose-500/15 to-pink-500/15 border-rose-500/25 dark:border-rose-400/25 text-rose-800 dark:text-rose-300',
    iconBg: 'from-rose-500 to-pink-600 shadow-rose-500/30',
    cardGlow: 'hover:border-rose-400/70 dark:hover:border-rose-400/40 hover:shadow-[0_24px_60px_-20px_rgba(225,29,72,0.3)]',
    cardTint: 'from-rose-500/[0.07] via-transparent to-pink-500/[0.06]',
    gradientText: 'from-rose-600 via-pink-600 to-fuchsia-500 dark:from-rose-300 dark:via-pink-300 dark:to-fuchsia-300',
    cta: 'from-rose-600 via-pink-600 to-fuchsia-600 hover:from-rose-500 hover:via-pink-500 hover:to-fuchsia-500 shadow-[0_14px_34px_-10px_rgba(225,29,72,0.6)]',
    focusBorder: 'focus-within:border-rose-500/70 dark:focus-within:border-rose-400/60 focus-within:shadow-[0_0_0_4px_rgba(244,63,94,0.14)]',
    focusIcon: 'group-focus-within:text-rose-600 dark:group-focus-within:text-rose-400',
    accentText: 'text-rose-700 dark:text-rose-400',
    stepActive: 'from-rose-500 to-pink-600 border-rose-300/70 shadow-[0_6px_22px_-4px_rgba(244,63,94,0.55)]',
    summaryCard: 'from-rose-500/[0.09] via-pink-500/[0.07] to-fuchsia-500/[0.09] border-rose-500/25 dark:border-rose-400/20',
    razorpayColor: '#E11D48',
  },
  violet: {
    orbA: 'from-violet-400/35 via-purple-500/25 to-fuchsia-500/20 dark:from-violet-500/25 dark:via-purple-600/20 dark:to-fuchsia-700/20',
    orbB: 'from-indigo-400/25 via-violet-400/20 to-pink-400/15 dark:from-indigo-500/20 dark:via-violet-500/18 dark:to-pink-500/15',
    badge: 'from-violet-500/15 to-fuchsia-500/15 border-violet-500/25 dark:border-violet-400/25 text-violet-800 dark:text-violet-300',
    iconBg: 'from-violet-500 to-purple-600 shadow-violet-500/30',
    cardGlow: 'hover:border-violet-400/70 dark:hover:border-violet-400/40 hover:shadow-[0_24px_60px_-20px_rgba(124,58,237,0.3)]',
    cardTint: 'from-violet-500/[0.07] via-transparent to-fuchsia-500/[0.06]',
    gradientText: 'from-violet-600 via-purple-600 to-fuchsia-500 dark:from-violet-300 dark:via-purple-300 dark:to-fuchsia-300',
    cta: 'from-violet-600 via-purple-600 to-fuchsia-600 hover:from-violet-500 hover:via-purple-500 hover:to-fuchsia-500 shadow-[0_14px_34px_-10px_rgba(124,58,237,0.6)]',
    focusBorder: 'focus-within:border-violet-500/70 dark:focus-within:border-violet-400/60 focus-within:shadow-[0_0_0_4px_rgba(139,92,246,0.14)]',
    focusIcon: 'group-focus-within:text-violet-600 dark:group-focus-within:text-violet-400',
    accentText: 'text-violet-700 dark:text-violet-400',
    stepActive: 'from-violet-500 to-purple-600 border-violet-300/70 shadow-[0_6px_22px_-4px_rgba(139,92,246,0.55)]',
    summaryCard: 'from-violet-500/[0.09] via-purple-500/[0.07] to-fuchsia-500/[0.09] border-violet-500/25 dark:border-violet-400/20',
    razorpayColor: '#7C3AED',
  },
  emerald: {
    orbA: 'from-emerald-400/35 via-teal-500/25 to-cyan-500/20 dark:from-emerald-500/25 dark:via-teal-600/20 dark:to-cyan-700/20',
    orbB: 'from-lime-400/25 via-emerald-400/20 to-teal-500/15 dark:from-lime-500/15 dark:via-emerald-500/18 dark:to-teal-600/15',
    badge: 'from-emerald-500/15 to-teal-500/15 border-emerald-500/25 dark:border-emerald-400/25 text-emerald-800 dark:text-emerald-300',
    iconBg: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
    cardGlow: 'hover:border-emerald-400/70 dark:hover:border-emerald-400/40 hover:shadow-[0_24px_60px_-20px_rgba(5,150,105,0.3)]',
    cardTint: 'from-emerald-500/[0.07] via-transparent to-teal-500/[0.06]',
    gradientText: 'from-emerald-600 via-teal-600 to-cyan-500 dark:from-emerald-300 dark:via-teal-300 dark:to-cyan-300',
    cta: 'from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:via-teal-500 hover:to-cyan-500 shadow-[0_14px_34px_-10px_rgba(5,150,105,0.6)]',
    focusBorder: 'focus-within:border-emerald-500/70 dark:focus-within:border-emerald-400/60 focus-within:shadow-[0_0_0_4px_rgba(16,185,129,0.14)]',
    focusIcon: 'group-focus-within:text-emerald-600 dark:group-focus-within:text-emerald-400',
    accentText: 'text-emerald-700 dark:text-emerald-400',
    stepActive: 'from-emerald-500 to-teal-600 border-emerald-300/70 shadow-[0_6px_22px_-4px_rgba(16,185,129,0.55)]',
    summaryCard: 'from-emerald-500/[0.09] via-teal-500/[0.07] to-cyan-500/[0.09] border-emerald-500/25 dark:border-emerald-400/20',
    razorpayColor: '#059669',
  },
  amber: {
    orbA: 'from-amber-400/35 via-orange-400/25 to-rose-400/20 dark:from-amber-500/22 dark:via-orange-600/18 dark:to-rose-700/18',
    orbB: 'from-yellow-400/25 via-amber-400/20 to-orange-500/15 dark:from-yellow-500/15 dark:via-amber-500/18 dark:to-orange-600/15',
    badge: 'from-amber-500/15 to-orange-500/15 border-amber-500/30 dark:border-amber-400/25 text-amber-800 dark:text-amber-300',
    iconBg: 'from-amber-500 to-orange-600 shadow-amber-500/30',
    cardGlow: 'hover:border-amber-400/70 dark:hover:border-amber-400/40 hover:shadow-[0_24px_60px_-20px_rgba(217,119,6,0.3)]',
    cardTint: 'from-amber-500/[0.07] via-transparent to-orange-500/[0.06]',
    gradientText: 'from-amber-600 via-orange-500 to-rose-500 dark:from-amber-300 dark:via-orange-300 dark:to-rose-300',
    cta: 'from-amber-600 via-orange-600 to-rose-600 hover:from-amber-500 hover:via-orange-500 hover:to-rose-500 shadow-[0_14px_34px_-10px_rgba(217,119,6,0.6)]',
    focusBorder: 'focus-within:border-amber-500/70 dark:focus-within:border-amber-400/60 focus-within:shadow-[0_0_0_4px_rgba(245,158,11,0.14)]',
    focusIcon: 'group-focus-within:text-amber-600 dark:group-focus-within:text-amber-400',
    accentText: 'text-amber-700 dark:text-amber-400',
    stepActive: 'from-amber-500 to-orange-600 border-amber-300/70 shadow-[0_6px_22px_-4px_rgba(245,158,11,0.55)]',
    summaryCard: 'from-amber-500/[0.09] via-orange-500/[0.07] to-rose-500/[0.09] border-amber-500/25 dark:border-amber-400/20',
    razorpayColor: '#D97706',
  },
  indigo: {
    orbA: 'from-indigo-400/35 via-blue-500/25 to-violet-500/20 dark:from-indigo-500/25 dark:via-blue-600/20 dark:to-violet-700/20',
    orbB: 'from-sky-400/25 via-indigo-400/20 to-purple-500/15 dark:from-sky-500/18 dark:via-indigo-500/18 dark:to-purple-600/15',
    badge: 'from-indigo-500/15 to-blue-500/15 border-indigo-500/25 dark:border-indigo-400/25 text-indigo-800 dark:text-indigo-300',
    iconBg: 'from-indigo-500 to-blue-600 shadow-indigo-500/30',
    cardGlow: 'hover:border-indigo-400/70 dark:hover:border-indigo-400/40 hover:shadow-[0_24px_60px_-20px_rgba(79,70,229,0.3)]',
    cardTint: 'from-indigo-500/[0.07] via-transparent to-blue-500/[0.06]',
    gradientText: 'from-indigo-600 via-blue-600 to-violet-500 dark:from-indigo-300 dark:via-blue-300 dark:to-violet-300',
    cta: 'from-indigo-600 via-blue-600 to-violet-600 hover:from-indigo-500 hover:via-blue-500 hover:to-violet-500 shadow-[0_14px_34px_-10px_rgba(79,70,229,0.6)]',
    focusBorder: 'focus-within:border-indigo-500/70 dark:focus-within:border-indigo-400/60 focus-within:shadow-[0_0_0_4px_rgba(99,102,241,0.14)]',
    focusIcon: 'group-focus-within:text-indigo-600 dark:group-focus-within:text-indigo-400',
    accentText: 'text-indigo-700 dark:text-indigo-400',
    stepActive: 'from-indigo-500 to-blue-600 border-indigo-300/70 shadow-[0_6px_22px_-4px_rgba(99,102,241,0.55)]',
    summaryCard: 'from-indigo-500/[0.09] via-blue-500/[0.07] to-violet-500/[0.09] border-indigo-500/25 dark:border-indigo-400/20',
    razorpayColor: '#4F46E5',
  },
};

export const getAccentStyle = (accent) => ACCENT_STYLES[accent] || ACCENT_STYLES.cyan;

export const CategoryIcon = ({ name, size = 22, className = '' }) => {
  switch (name) {
    case 'stethoscope':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
          <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
          <circle cx="20" cy="10" r="2" />
        </svg>
      );
    case 'sparkles':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
          <path d="M5 3v4" />
          <path d="M19 17v4" />
          <path d="M3 5h4" />
          <path d="M17 19h4" />
        </svg>
      );
    case 'scissors':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <circle cx="6" cy="6" r="3" />
          <path d="M8.12 8.12 12 12" />
          <path d="M20 4 8.12 15.88" />
          <circle cx="6" cy="18" r="3" />
          <path d="M14.8 14.8 20 20" />
        </svg>
      );
    case 'dumbbell':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="m6.5 6.5 11 11" />
          <path d="m21 21-1-1" />
          <path d="m3 3 1 1" />
          <path d="m18 22 4-4" />
          <path d="m2 6 4-4" />
          <path d="m3 10 7-7" />
          <path d="m14 21 7-7" />
        </svg>
      );
    case 'camera':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
          <circle cx="12" cy="13" r="3" />
        </svg>
      );
    case 'graduation':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z" />
          <path d="M22 10v6" />
          <path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5" />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
          <rect width="16" height="20" x="4" y="2" rx="2" />
          <path d="M9 22v-4h6v4" />
        </svg>
      );
  }
};

export const WhatsAppIcon = ({ size = 17, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
    <path d="M9 10a.5.5 0 0 0 1 0V9a.5.5 0 0 0-1 0v1a5 5 0 0 0 5 5h1a.5.5 0 0 0 0-1h-1" />
  </svg>
);

export const GlobeIcon = ({ size = 17, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
    <path d="M2 12h20" />
  </svg>
);

export const HashIcon = ({ size = 17, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="4" x2="20" y1="9" y2="9" />
    <line x1="4" x2="20" y1="15" y2="15" />
    <line x1="10" x2="8" y1="3" y2="21" />
    <line x1="16" x2="14" y1="3" y2="21" />
  </svg>
);

export const CopyIcon = ({ size = 15, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);
