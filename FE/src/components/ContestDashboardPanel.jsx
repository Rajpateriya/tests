import React, { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../services/api';
import { ROUTES, contestDetailPath, courseDetailPath } from '../routes';
import {
  ArrowRightIcon,
  BookOpenIcon,
  CoinsIcon,
  PlayIcon,
  SparklesIcon,
  TrophyIcon,
} from './Icons';

export const ContestDashboardPanel = ({ onStartTest }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.contests.getMyDashboard();
        if (active) setItems(res || []);
      } catch (err) {
        if (active) setError(err?.message || 'Could not load your contest dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="h-48 rounded-2xl bg-white/70 dark:bg-charcoal-900 border border-charcoal-200 dark:border-charcoal-800 animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="rounded-2xl p-5 sm:p-6 bg-gradient-to-br from-amber-500/12 via-indigo-500/10 to-emerald-500/10 border border-amber-400/30 dark:border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <TrophyIcon size={14} />
            <span>Dashboard Contest Arena</span>
          </div>
          <h3 className="text-lg sm:text-xl font-extrabold text-charcoal-900 dark:text-white">
            Live Contests • ₹8,500 Cash Pool + 100 PrepCoins
          </h3>
          <p className="text-xs text-charcoal-600 dark:text-charcoal-300">
            Rank 1: ₹5,000 • Rank 2: ₹2,000 • Ranks 3–5: ₹500 each • All others: 100 PrepCoins each
          </p>
        </div>

        <Link
          to={ROUTES.contests}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-institutional-600 hover:bg-institutional-700 text-white text-xs font-extrabold shadow-sm transition-all shrink-0"
        >
          <SparklesIcon size={14} />
          <span>Explore Contests</span>
          <ArrowRightIcon size={14} />
        </Link>
      </div>

      {error && (
        <div className="rounded-xl px-4 py-3 text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          {error}
        </div>
      )}

      {items.length === 0 ? (
        <div className="rounded-2xl p-10 text-center bg-white dark:bg-charcoal-900 border border-charcoal-200 dark:border-charcoal-800 space-y-3">
          <TrophyIcon size={36} className="mx-auto text-amber-500" />
          <h4 className="text-base font-extrabold text-charcoal-900 dark:text-white">
            No contests registered yet
          </h4>
          <p className="text-xs text-charcoal-500 dark:text-charcoal-400 max-w-sm mx-auto">
            Register for a live contest to unlock its integrated course, compete on the live rank map, and win cash prizes or PrepCoins.
          </p>
          <Link
            to={ROUTES.contests}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-charcoal-900 text-white dark:bg-white dark:text-charcoal-900 text-xs font-extrabold"
          >
            <span>Browse Live Contests</span>
            <ArrowRightIcon size={13} />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const c = item.contest;
            return (
              <article
                key={c.id}
                className="rounded-2xl p-5 bg-white dark:bg-charcoal-900 border border-charcoal-200 dark:border-charcoal-800 shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                          c.status === 'LIVE'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                            : c.status === 'COMPLETED'
                              ? 'bg-charcoal-100 dark:bg-charcoal-800 text-charcoal-600 dark:text-charcoal-300 border-charcoal-200 dark:border-charcoal-700'
                              : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                        }`}
                      >
                        {c.status}
                      </span>
                      <h4 className="text-base font-extrabold text-charcoal-900 dark:text-white mt-1.5">
                        {c.title}
                      </h4>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="text-[10px] font-bold uppercase text-charcoal-400 block">
                        Your Rank
                      </span>
                      <span className="font-mono font-black text-xl text-institutional-600 dark:text-institutional-400">
                        {item.rank ? `#${item.rank}` : '—'}
                        <span className="text-xs font-semibold text-charcoal-400">
                          /{item.total_registered}
                        </span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="p-2.5 rounded-xl bg-charcoal-50 dark:bg-charcoal-800/70">
                      <span className="text-[10px] font-bold uppercase text-charcoal-400 block">
                        Score
                      </span>
                      <span className="font-mono font-extrabold text-charcoal-900 dark:text-white">
                        {item.has_attempted ? item.score : 'Pending'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-charcoal-50 dark:bg-charcoal-800/70">
                      <span className="text-[10px] font-bold uppercase text-charcoal-400 block">
                        Accuracy
                      </span>
                      <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                        {item.has_attempted ? `${item.accuracy_percentage}%` : '—'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-charcoal-50 dark:bg-charcoal-800/70">
                      <span className="text-[10px] font-bold uppercase text-charcoal-400 block">
                        Reward
                      </span>
                      <span className="font-bold text-charcoal-900 dark:text-white inline-flex items-center gap-1 truncate">
                        {item.projected_reward_type === 'PREP_COINS' ? (
                          <CoinsIcon size={12} className="text-indigo-500 shrink-0" />
                        ) : (
                          <TrophyIcon size={12} className="text-amber-500 shrink-0" />
                        )}
                        <span className="truncate">
                          {item.projected_reward_type === 'CASH'
                            ? `₹${item.projected_reward_amount}`
                            : '100 Coins'}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-charcoal-150 dark:border-charcoal-800">
                  <Link
                    to={contestDetailPath(c.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-institutional-600 hover:bg-institutional-700 text-white text-xs font-extrabold transition-colors"
                  >
                    <span>Open Rank Map</span>
                    <ArrowRightIcon size={13} />
                  </Link>
                  {c.linked_course && (
                    <Link
                      to={courseDetailPath(c.linked_course.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-charcoal-200 dark:border-charcoal-700 text-charcoal-700 dark:text-charcoal-200 text-xs font-bold hover:bg-charcoal-50 dark:hover:bg-charcoal-800"
                    >
                      <BookOpenIcon size={13} />
                      <span>Course</span>
                    </Link>
                  )}
                  {c.test_id && onStartTest && (
                    <button
                      type="button"
                      onClick={() => onStartTest(c.test_id)}
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <PlayIcon size={12} />
                      <span>Start</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
