import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../services/api';
import { ROUTES, contestDetailPath } from '../routes';
import { ArrowRightIcon, CoinsIcon, TrophyIcon } from './Icons';

/**
 * Full-width, responsive Live Contest Banner placed just above the global Footer.
 * Styled to match PrepMagnet's deep institutional blue/indigo theme in both Light & Dark mode.
 * Pulls live contest metadata dynamically from the backend — zero hardcoded fake counts.
 */
export const LiveContestBanner = () => {
  const [liveContest, setLiveContest] = useState(null);

  useEffect(() => {
    let active = true;
    api.contests
      .list('LIVE')
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setLiveContest(list[0]);
        }
      })
      .catch(() => {
        // Fallback to general Contest Arena link if no live contest is active yet
      });
    return () => {
      active = false;
    };
  }, []);

  const targetHref = liveContest ? contestDetailPath(liveContest.id) : ROUTES.contests;

  return (
    <section aria-label="Live Contest Arena" className="pt-2 sm:pt-4">
      <Link
        to={targetHref}
        className="group relative block w-full overflow-hidden rounded-3xl p-5 sm:p-8 lg:p-10
                   bg-gradient-to-br from-institutional-950 via-institutional-900 to-charcoal-900
                   dark:from-institutional-950 dark:via-charcoal-900 dark:to-charcoal-950
                   border border-institutional-700/60 dark:border-institutional-800/80
                   shadow-xl shadow-institutional-950/15 dark:shadow-black/50
                   transition-all duration-300 hover:border-institutional-500/80 hover:-translate-y-0.5 active:scale-[0.997]"
      >
        {/* Subtle institutional grid + ambient radial diffusion (matches PrepMagnet aesthetic) */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-institutional-500/25 blur-3xl group-hover:bg-institutional-400/30 transition-colors"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-sky-500/15 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          {/* Left: Icon + Copy + Prize Summary */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 min-w-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white/10 border border-white/20 text-sky-300 flex items-center justify-center shadow-inner shrink-0 group-hover:scale-105 group-hover:bg-white/15 transition-all">
              <TrophyIcon size={26} />
            </div>

            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-[10.5px] sm:text-[11px] font-extrabold uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {liveContest ? 'Live Contest Open' : 'Live Contest Arena'}
                </span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-institutional-100 text-[10.5px] sm:text-[11px] font-bold">
                  <CoinsIcon size={12} className="text-sky-300" />
                  <span>₹8,500 Cash Pool + 100 PrepCoins</span>
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-[28px] font-black tracking-tight text-white leading-snug">
                {liveContest
                  ? liveContest.title
                  : 'Test Yourself Live on the All-India Rank Map'}
              </h2>

              <p className="text-xs sm:text-sm text-institutional-200/90 leading-relaxed max-w-2xl">
                {liveContest
                  ? `${liveContest.registered_count} registered • ${
                      liveContest.entry_fee_rupees > 0
                        ? `Entry ₹${liveContest.entry_fee_rupees}`
                        : 'Free Entry'
                    } • Rank 1 gets ₹5,000, Rank 2 gets ₹2,000, Ranks 3–5 get ₹500 each, and everyone else earns 100 PrepCoins.`
                  : 'Rank 1 wins ₹5,000, Rank 2 wins ₹2,000, Ranks 3–5 win ₹500 each, and all remaining registered participants receive 100 PrepCoins.'}
              </p>
            </div>
          </div>

          {/* Right: Crisp Institutional CTA */}
          <div className="w-full lg:w-auto flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0">
            <span className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 sm:px-7 py-3.5 rounded-full bg-white text-charcoal-950 font-extrabold text-sm shadow-lg hover:bg-institutional-50 group-hover:gap-3.5 transition-all whitespace-nowrap">
              <span>{liveContest ? 'Enter Live Contest' : 'View Live Contests'}</span>
              <ArrowRightIcon size={16} />
            </span>
            <span className="text-[11px] font-semibold text-institutional-200/80 text-center lg:text-right">
              Instant rank tracking • Integrated course access
            </span>
          </div>
        </div>
      </Link>
    </section>
  );
};
