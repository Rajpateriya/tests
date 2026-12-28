import React, { useMemo, useState } from 'react';
import {
  ClockIcon,
  CoinsIcon,
  CrownIcon,
  RefreshCwIcon,
  SearchIcon,
  SparklesIcon,
  TargetIcon,
  TrophyIcon,
} from './Icons';

const TIER_STYLES = {
  CHAMPION: {
    ring: 'border-amber-400/70 dark:border-amber-400/45 bg-gradient-to-br from-amber-50/90 via-yellow-50/70 to-white/70 dark:from-amber-950/45 dark:via-yellow-950/25 dark:to-charcoal-900/60',
    badge: 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/35',
    iconBg: 'from-amber-400 to-yellow-500',
  },
  RUNNER_UP: {
    ring: 'border-slate-300/80 dark:border-slate-500/40 bg-gradient-to-br from-slate-50/90 via-white/75 to-sky-50/50 dark:from-slate-800/60 dark:via-charcoal-900/60 dark:to-slate-900/60',
    badge: 'bg-slate-500/15 text-slate-700 dark:text-slate-200 border-slate-400/35',
    iconBg: 'from-slate-400 to-slate-600',
  },
  TOP_FIVE: {
    ring: 'border-orange-300/75 dark:border-orange-500/35 bg-gradient-to-br from-orange-50/85 via-white/70 to-amber-50/50 dark:from-orange-950/35 dark:via-charcoal-900/60 dark:to-amber-950/25',
    badge: 'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30',
    iconBg: 'from-orange-400 to-amber-600',
  },
  PARTICIPANT: {
    ring: 'border-indigo-300/60 dark:border-indigo-500/30 bg-white/60 dark:bg-white/[0.05]',
    badge: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    iconBg: 'from-indigo-500 to-blue-600',
  },
};

function formatDuration(seconds = 0) {
  if (!seconds || seconds <= 0) return '—';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
}

export const ContestRankMap = ({ rankMap, loading = false, onRefresh, refreshing = false }) => {
  const [search, setSearch] = useState('');
  const [onlyAttempted, setOnlyAttempted] = useState(false);

  const filteredLeaderboard = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rankMap?.leaderboard || []).filter((row) => {
      if (onlyAttempted && !row.has_attempted) return false;
      if (!q) return true;
      return row.user_name.toLowerCase().includes(q) || String(row.rank) === q;
    });
  }, [rankMap, search, onlyAttempted]);

  if (loading && !rankMap) {
    return (
      <div className="rounded-[26px] p-6 sm:p-8 backdrop-blur-2xl bg-white/60 dark:bg-charcoal-900/55 border border-white/80 dark:border-white/15 animate-pulse space-y-4">
        <div className="h-6 w-48 rounded-lg bg-charcoal-200/70 dark:bg-white/10" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="h-28 rounded-2xl bg-charcoal-200/60 dark:bg-white/10" />
          <div className="h-28 rounded-2xl bg-charcoal-200/60 dark:bg-white/10" />
          <div className="h-28 rounded-2xl bg-charcoal-200/60 dark:bg-white/10" />
        </div>
        <div className="h-52 rounded-2xl bg-charcoal-200/50 dark:bg-white/10" />
      </div>
    );
  }

  if (!rankMap) return null;

  const me = rankMap.current_user_entry;
  const podium = rankMap.podium || [];
  const tiers = rankMap.tier_distribution || [];

  return (
    <div className="space-y-6">
      {/* Header + Live Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live Contest Rank Map</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-charcoal-900 dark:text-white mt-0.5">
            {rankMap.total_registered} Registered • {rankMap.total_attempted} Live Scored
          </h2>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold bg-white/70 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.15] border border-white/85 dark:border-white/15 backdrop-blur-xl text-charcoal-800 dark:text-white shadow-sm transition-all cursor-pointer disabled:opacity-60"
          >
            <RefreshCwIcon size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Syncing...' : 'Refresh Ranks'}</span>
          </button>
        )}
      </div>

      {/* YOUR LIVE POSITION CARD */}
      {me && (
        <div className="relative rounded-[26px] p-5 sm:p-6 backdrop-blur-2xl bg-gradient-to-br from-institutional-600/12 via-indigo-500/10 to-emerald-500/12 dark:from-institutional-500/20 dark:via-indigo-500/15 dark:to-emerald-500/15 border border-institutional-400/40 dark:border-institutional-400/30 shadow-lg overflow-hidden">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-institutional-600 to-indigo-600 text-white flex flex-col items-center justify-center shadow-lg shrink-0">
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">Rank</span>
                <span className="font-mono font-black text-2xl leading-none">#{me.rank}</span>
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-institutional-700 dark:text-institutional-300">
                  Your Live Position ({me.rank} of {rankMap.total_registered})
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-charcoal-900 dark:text-white mt-0.5">
                  {me.reward_label}
                  {me.reward_credited && (
                    <span className="ml-2 text-xs font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                      Credited ✓
                    </span>
                  )}
                </div>
                <p className="text-xs text-charcoal-600 dark:text-charcoal-300 mt-1">
                  {rankMap.current_user_percentile !== null
                    ? `Top ${Math.max(0.1, Number((100 - rankMap.current_user_percentile + 0.1).toFixed(1)))}% among registered participants`
                    : ''}
                  {rankMap.score_to_next_tier !== null && rankMap.score_to_next_tier > 0 && rankMap.next_tier_label
                    ? ` • +${rankMap.score_to_next_tier} marks to reach ${rankMap.next_tier_label}`
                    : ''}
                  {!me.has_attempted ? ' • Attempt the linked contest test to climb the leaderboard!' : ''}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
              <div className="px-3 py-2 rounded-2xl bg-white/70 dark:bg-white/[0.08] border border-white/80 dark:border-white/10 text-center">
                <span className="text-[10px] font-bold uppercase text-charcoal-500 dark:text-charcoal-400 block">
                  Score
                </span>
                <span className="font-mono font-black text-base text-charcoal-900 dark:text-white">
                  {me.has_attempted ? me.score : '—'}
                </span>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-white/70 dark:bg-white/[0.08] border border-white/80 dark:border-white/10 text-center">
                <span className="text-[10px] font-bold uppercase text-charcoal-500 dark:text-charcoal-400 block">
                  Accuracy
                </span>
                <span className="font-mono font-black text-base text-emerald-700 dark:text-emerald-400">
                  {me.has_attempted ? `${me.accuracy_percentage}%` : '—'}
                </span>
              </div>
              <div className="px-3 py-2 rounded-2xl bg-white/70 dark:bg-white/[0.08] border border-white/80 dark:border-white/10 text-center">
                <span className="text-[10px] font-bold uppercase text-charcoal-500 dark:text-charcoal-400 block">
                  Time
                </span>
                <span className="font-mono font-bold text-sm text-charcoal-800 dark:text-charcoal-100">
                  {formatDuration(me.time_taken_seconds)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VISUAL PRIZE TIER LADDER (RANK MAP) */}
      <div className="rounded-[26px] p-5 sm:p-6 backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/15 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold text-charcoal-900 dark:text-white">
            <TargetIcon size={17} className="text-institutional-600 dark:text-institutional-400" />
            <span>Prize Pool & Rank Tier Map</span>
          </div>
          <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            ₹{rankMap.total_cash_prize_pool.toLocaleString()} Cash Pool + {rankMap.consolation_prep_coins} PrepCoins for All Others
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {tiers.map((tier) => {
            const st = TIER_STYLES[tier.tier] || TIER_STYLES.PARTICIPANT;
            const isMyTier = me?.tier === tier.tier;
            return (
              <div
                key={tier.tier}
                className={`relative rounded-2xl p-4 border transition-all ${st.ring} ${
                  isMyTier ? 'ring-2 ring-institutional-500 shadow-md scale-[1.01]' : ''
                }`}
              >
                {isMyTier && (
                  <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-institutional-600 text-white shadow-sm">
                    You Are Here
                  </span>
                )}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full border ${st.badge}`}>
                    {tier.label}
                  </span>
                  <span className="text-xs font-mono font-bold text-charcoal-500 dark:text-charcoal-400">
                    {tier.filled_count} user{tier.filled_count === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="font-mono font-black text-xl text-charcoal-900 dark:text-white">
                  {tier.display}
                </div>
                <div className="text-[11px] font-semibold text-charcoal-500 dark:text-charcoal-400 mt-1 flex items-center gap-1">
                  {tier.reward_type === 'CASH' ? (
                    <>
                      <TrophyIcon size={12} className="text-amber-500" />
                      <span>Cash Prize Pool</span>
                    </>
                  ) : (
                    <>
                      <CoinsIcon size={12} className="text-indigo-500" />
                      <span>PrepMagnet Wallet</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* TOP 3 PODIUM */}
      {podium.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {podium.map((entry) => {
            const st = TIER_STYLES[entry.tier] || TIER_STYLES.TOP_FIVE;
            return (
              <div
                key={entry.user_id}
                className={`rounded-3xl p-5 border backdrop-blur-xl shadow-sm flex flex-col justify-between gap-3 ${st.ring} ${
                  entry.is_current_user ? 'ring-2 ring-institutional-500' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className={`w-10 h-10 rounded-2xl bg-gradient-to-br text-white font-mono font-black flex items-center justify-center shadow-md ${st.iconBg}`}>
                    {entry.rank === 1 ? <CrownIcon size={18} /> : `#${entry.rank}`}
                  </div>
                  <span className={`text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${st.badge}`}>
                    {entry.reward_label}
                  </span>
                </div>
                <div>
                  <div className="font-extrabold text-base text-charcoal-900 dark:text-white truncate">
                    {entry.user_name} {entry.is_current_user && <span className="text-xs text-institutional-600 dark:text-institutional-400">(You)</span>}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-charcoal-600 dark:text-charcoal-300 mt-1.5 font-mono">
                    <span className="font-extrabold">{entry.has_attempted ? `${entry.score} pts` : 'Pending'}</span>
                    {entry.has_attempted && <span>{entry.accuracy_percentage}% acc</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* FULL REGISTERED PARTICIPANTS LEADERBOARD */}
      <div className="rounded-[26px] backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/15 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-charcoal-900/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm font-extrabold text-charcoal-900 dark:text-white flex items-center gap-2">
            <SparklesIcon size={16} className="text-amber-500" />
            <span>Registered Participants Leaderboard ({filteredLeaderboard.length})</span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyAttempted((v) => !v)}
              className={`px-3 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                onlyAttempted
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white/70 dark:bg-white/[0.06] text-charcoal-700 dark:text-charcoal-300 border-white/80 dark:border-white/12'
              }`}
            >
              {onlyAttempted ? '✓ Scored Only' : 'Show Scored Only'}
            </button>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal-400">
                <SearchIcon size={14} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or rank..."
                className="w-full sm:w-52 pl-8 pr-3 py-2 rounded-full text-xs font-semibold bg-white/75 dark:bg-white/[0.07] border border-white/85 dark:border-white/15 text-charcoal-900 dark:text-white focus:outline-none focus:border-institutional-500"
              />
            </div>
          </div>
        </div>

        {filteredLeaderboard.length === 0 ? (
          <div className="py-12 px-4 text-center text-sm sm:text-xs font-semibold text-charcoal-500 dark:text-charcoal-400">
            No registered participants match yet. Once users register for this contest, their live rank appears here.
          </div>
        ) : (
          <>
            {/* Mobile Card List (zero horizontal scroll on phones) */}
            <div className="sm:hidden divide-y divide-charcoal-900/10 dark:divide-white/10">
              {filteredLeaderboard.map((row) => {
                const st = TIER_STYLES[row.tier] || TIER_STYLES.PARTICIPANT;
                return (
                  <div
                    key={row.user_id}
                    className={`p-4 space-y-2.5 ${
                      row.is_current_user
                        ? 'bg-institutional-500/10 dark:bg-institutional-500/15'
                        : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-charcoal-900/5 dark:bg-white/10 font-mono font-black text-sm text-charcoal-900 dark:text-white flex items-center justify-center shrink-0">
                          #{row.rank}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-charcoal-900 dark:text-white truncate">
                            {row.user_name}
                            {row.is_current_user && (
                              <span className="ml-1.5 text-[10px] font-black px-1.5 py-0.5 rounded-full bg-institutional-600 text-white">
                                YOU
                              </span>
                            )}
                          </div>
                          {!row.has_attempted && (
                            <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                              Registered • Attempt pending
                            </span>
                          )}
                        </div>
                      </div>
                      <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${st.badge}`}>
                        {row.reward_type === 'CASH' ? <TrophyIcon size={11} /> : <CoinsIcon size={11} />}
                        {row.reward_type === 'CASH' ? `₹${row.reward_amount}` : `${row.reward_amount} Coins`}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs">
                      <div className="rounded-xl bg-white/60 dark:bg-white/[0.06] px-2.5 py-1.5 text-center">
                        <span className="text-[10px] font-bold uppercase text-charcoal-400 block">Score</span>
                        <span className="font-mono font-extrabold text-charcoal-900 dark:text-white">
                          {row.has_attempted ? row.score : '—'}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white/60 dark:bg-white/[0.06] px-2.5 py-1.5 text-center">
                        <span className="text-[10px] font-bold uppercase text-charcoal-400 block">Acc</span>
                        <span className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400">
                          {row.has_attempted ? `${row.accuracy_percentage}%` : '—'}
                        </span>
                      </div>
                      <div className="rounded-xl bg-white/60 dark:bg-white/[0.06] px-2.5 py-1.5 text-center">
                        <span className="text-[10px] font-bold uppercase text-charcoal-400 block">Time</span>
                        <span className="font-mono font-bold text-charcoal-700 dark:text-charcoal-200">
                          {formatDuration(row.time_taken_seconds)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet & Desktop Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[600px]">
                <thead className="bg-charcoal-900/[0.03] dark:bg-white/[0.03] text-[10px] font-extrabold uppercase tracking-wider text-charcoal-500 dark:text-charcoal-400">
                  <tr>
                    <th className="px-4 py-3">Rank</th>
                    <th className="px-4 py-3">Participant</th>
                    <th className="px-4 py-3">Score</th>
                    <th className="px-4 py-3">Accuracy</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3 text-right">Prize / Reward</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal-900/5 dark:divide-white/5">
                  {filteredLeaderboard.map((row) => {
                    const st = TIER_STYLES[row.tier] || TIER_STYLES.PARTICIPANT;
                    return (
                      <tr
                        key={row.user_id}
                        className={`transition-colors ${
                          row.is_current_user
                            ? 'bg-institutional-500/10 dark:bg-institutional-500/15 font-bold'
                            : 'hover:bg-white/50 dark:hover:bg-white/[0.03]'
                        }`}
                      >
                        <td className="px-4 py-3 font-mono font-black text-sm text-charcoal-900 dark:text-white">
                          #{row.rank}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-charcoal-900 dark:text-white">
                            {row.user_name}
                            {row.is_current_user && (
                              <span className="ml-2 text-[10px] font-black px-2 py-0.5 rounded-full bg-institutional-600 text-white">
                                YOU
                              </span>
                            )}
                          </div>
                          {!row.has_attempted && (
                            <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                              Registered • Attempt pending
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono font-extrabold text-charcoal-900 dark:text-white">
                          {row.has_attempted ? row.score : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                          {row.has_attempted ? `${row.accuracy_percentage}%` : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono text-charcoal-600 dark:text-charcoal-300">
                          <span className="inline-flex items-center gap-1">
                            <ClockIcon size={12} className="text-charcoal-400" />
                            {formatDuration(row.time_taken_seconds)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${st.badge}`}>
                            {row.reward_type === 'CASH' ? <TrophyIcon size={11} /> : <CoinsIcon size={11} />}
                            {row.reward_label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
