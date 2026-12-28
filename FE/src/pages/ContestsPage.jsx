import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSEO } from '../hooks/useSEO';
import { ROUTES, contestDetailPath } from '../routes';
import { loadRazorpayScript } from '../utils/loadRazorpay';
import {
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircleIcon,
  CoinsIcon,
  CreditCardIcon,
  ShieldIcon,
  SparklesIcon,
  TrophyIcon,
} from '../components/Icons';

export const ContestsPage = ({ onOpenAuthModal }) => {
  useSEO({
    title: 'Live Contests & Scholarship Rank Map',
    description:
      'Compete in live ranked contests with integrated courses. Win ₹5,000, ₹2,000, ₹500 cash prizes, and 100 PrepCoins for all registered participants.',
  });

  const navigate = useNavigate();
  const { user } = useAuth();
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');

  const load = async (statusFilter = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await api.contests.list(statusFilter === 'ALL' ? '' : statusFilter);
      setContests(data || []);
    } catch (err) {
      setError(err?.message || 'Unable to load contests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(filter);
  }, [filter, user?.id]);

  const handleJoin = async (contest) => {
    if (!user) {
      onOpenAuthModal?.('login');
      return;
    }
    if (contest.is_registered) {
      navigate(contestDetailPath(contest.id));
      return;
    }
    setError('');
    setBusyId(contest.id);

    try {
      if (contest.entry_fee_rupees <= 0) {
        const reg = await api.contests.registerFree(contest.id);
        navigate(reg?.redirect_path || contestDetailPath(contest.id));
        return;
      }

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk) {
        throw new Error('Could not load Razorpay Checkout. Please check your internet connection.');
      }

      const order = await api.contests.createOrder(contest.id);
      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount_paise,
        currency: order.currency || 'INR',
        name: 'PrepMagnet Contest',
        description: contest.title,
        order_id: order.order_id,
        image: '/prepmagnet.png',
        prefill: {
          name: user.full_name || '',
          email: user.email || '',
        },
        theme: { color: '#2563EB' },
        handler: async (response) => {
          try {
            const reg = await api.contests.verifyPayment(contest.id, {
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            // Payment is done -> navigate straight to the Contest Arena page!
            navigate(reg?.redirect_path || contestDetailPath(contest.id), {
              state: { justRegistered: true },
            });
          } catch (verifyErr) {
            setError(verifyErr?.message || 'Payment verification failed.');
            setBusyId(null);
          }
        },
        modal: {
          ondismiss: () => setBusyId(null),
        },
      });
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setBusyId(null);
      });
      rzp.open();
    } catch (err) {
      setError(err?.message || 'Could not start contest registration.');
      setBusyId(null);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-8rem)] px-3.5 sm:px-6 lg:px-8 py-4 sm:py-10">
      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Hero */}
        <section className="relative rounded-[24px] sm:rounded-[32px] p-5 sm:p-10 backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/15 shadow-xl overflow-hidden">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-institutional-500/12 border border-institutional-500/25 text-institutional-700 dark:text-sky-300 text-xs font-extrabold uppercase tracking-wider">
              <TrophyIcon size={14} />
              <span>PrepMagnet Live Contests</span>
            </div>
            <h1 className="text-[28px] sm:text-4xl lg:text-5xl font-black tracking-tight text-charcoal-950 dark:text-white leading-tight">
              Compete live, track your{' '}
              <span className="bg-gradient-to-r from-institutional-600 via-sky-500 to-indigo-600 dark:from-sky-300 dark:via-blue-300 dark:to-indigo-300 bg-clip-text text-transparent">
                Rank Map & win prizes
              </span>
            </h1>
            <p className="text-sm sm:text-base text-charcoal-600 dark:text-charcoal-300 leading-relaxed">
              Every contest includes an integrated course, clear rules, and a real-time rank map strictly across registered users.
            </p>
          </div>

          {/* Prize Pool Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-6">
            {[
              { label: '1st Rank', value: '₹5,000', sub: 'Cash Prize', cls: 'border-amber-400/50 bg-amber-50/70 dark:bg-amber-950/30' },
              { label: '2nd Rank', value: '₹2,000', sub: 'Cash Prize', cls: 'border-slate-300/70 bg-white/70 dark:bg-slate-800/50' },
              { label: '3rd – 5th Rank', value: '₹500', sub: 'Each Cash Prize', cls: 'border-orange-300/60 bg-orange-50/60 dark:bg-orange-950/30' },
              { label: 'Rank 6 & Rest', value: '100', sub: 'PrepCoins Each', cls: 'border-indigo-300/60 bg-indigo-50/60 dark:bg-indigo-950/30' },
            ].map((p) => (
              <div key={p.label} className={`rounded-2xl p-3.5 border backdrop-blur-xl ${p.cls}`}>
                <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-charcoal-400 block">
                  {p.label}
                </span>
                <span className="font-mono font-black text-2xl text-charcoal-900 dark:text-white">
                  {p.value}
                </span>
                <span className="text-xs font-semibold text-charcoal-600 dark:text-charcoal-300 block">
                  {p.sub}
                </span>
              </div>
            ))}
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 mt-6">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full">
              {['ALL', 'LIVE', 'UPCOMING', 'COMPLETED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilter(st)}
                  className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    filter === st
                      ? 'bg-charcoal-900 text-white dark:bg-white dark:text-charcoal-900 border-charcoal-900 dark:border-white'
                      : 'bg-white/60 dark:bg-white/[0.06] text-charcoal-700 dark:text-charcoal-300 border-white/80 dark:border-white/12'
                  }`}
                >
                  {st === 'ALL' ? 'All Contests' : st}
                </button>
              ))}
            </div>
            {user && (
              <Link
                to={`${ROUTES.dashboard}/contest`}
                className="w-full sm:w-auto sm:ml-auto shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-full text-xs font-bold bg-institutional-600/10 text-institutional-700 dark:text-institutional-300 border border-institutional-500/25 hover:bg-institutional-600/20"
              >
                <span>My Contest Dashboard</span>
                <ArrowRightIcon size={13} />
              </Link>
            )}
          </div>
        </section>

        {error && (
          <div className="rounded-2xl px-4 py-3 text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[1, 2].map((i) => (
              <div key={i} className="h-64 rounded-[26px] bg-white/55 dark:bg-charcoal-900/50 border border-white/75 dark:border-white/10 animate-pulse" />
            ))}
          </div>
        ) : contests.length === 0 ? (
          <div className="rounded-[26px] p-12 text-center backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/15 space-y-3">
            <TrophyIcon size={40} className="mx-auto text-amber-500" />
            <h2 className="text-lg font-extrabold text-charcoal-900 dark:text-white">
              No contests available right now
            </h2>
            <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
              Check back soon for upcoming ranked contests with cash prizes and PrepCoins rewards.
            </p>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {contests.map((contest) => (
              <article
                key={contest.id}
                className="rounded-[26px] p-5 sm:p-7 backdrop-blur-2xl bg-white/70 dark:bg-charcoal-900/60 border border-white/85 dark:border-white/15 shadow-lg flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
                        contest.status === 'LIVE'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                          : contest.status === 'COMPLETED'
                            ? 'bg-charcoal-100 dark:bg-charcoal-800 text-charcoal-600 dark:text-charcoal-300 border-charcoal-200 dark:border-charcoal-700'
                            : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {contest.status === 'LIVE' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      )}
                      {contest.status}
                    </span>

                    <span className="text-xs font-mono font-bold text-charcoal-500 dark:text-charcoal-400">
                      {contest.registered_count} registered
                    </span>
                  </div>

                  <div>
                    <h2 className="text-xl font-extrabold text-charcoal-900 dark:text-white leading-snug">
                      {contest.title}
                    </h2>
                    {contest.tagline && (
                      <p className="text-xs font-semibold text-institutional-600 dark:text-institutional-400 mt-1">
                        {contest.tagline}
                      </p>
                    )}
                    {contest.description && (
                      <p className="text-xs text-charcoal-600 dark:text-charcoal-300 mt-2 line-clamp-2 leading-relaxed">
                        {contest.description}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-800 dark:text-amber-300 border border-amber-500/25">
                      <TrophyIcon size={12} />
                      ₹{contest.total_cash_prize_pool.toLocaleString()} Prize Pool
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25">
                      <CoinsIcon size={12} />
                      {contest.consolation_prep_coins} PrepCoins Guaranteed
                    </span>
                    {contest.linked_course && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-800 dark:text-cyan-300 border border-cyan-500/25">
                        <BookOpenIcon size={12} />
                        {contest.linked_course.title}
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-4 border-t border-charcoal-900/10 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">
                      Entry Fee
                    </span>
                    <span className="font-mono font-black text-xl text-charcoal-900 dark:text-white">
                      {contest.entry_fee_rupees > 0 ? `₹${contest.entry_fee_rupees}` : 'FREE'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2 w-full sm:w-auto">
                    <Link
                      to={contestDetailPath(contest.id)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-3 sm:py-2.5 rounded-xl border border-charcoal-200 dark:border-charcoal-700 bg-white/70 dark:bg-white/[0.06] text-xs font-bold text-charcoal-800 dark:text-white hover:bg-white dark:hover:bg-white/[0.12]"
                    >
                      <span>View Arena</span>
                    </Link>

                    <button
                      type="button"
                      disabled={busyId === contest.id}
                      onClick={() => handleJoin(contest)}
                      className={`inline-flex items-center justify-center gap-1.5 px-4 sm:px-5 py-3 sm:py-2.5 rounded-xl text-xs font-extrabold text-white shadow-md transition-all cursor-pointer disabled:opacity-60 ${
                        contest.is_registered
                          ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-institutional-600 hover:bg-institutional-700'
                      }`}
                    >
                      {contest.is_registered ? (
                        <>
                          <CheckCircleIcon size={14} />
                          <span>Open Rank Map</span>
                        </>
                      ) : contest.entry_fee_rupees > 0 ? (
                        <>
                          <CreditCardIcon size={14} />
                          <span>{busyId === contest.id ? 'Processing...' : `Pay ₹${contest.entry_fee_rupees}`}</span>
                        </>
                      ) : (
                        <>
                          <SparklesIcon size={14} />
                          <span>{busyId === contest.id ? 'Joining...' : 'Join Free'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        )}

        <div className="flex items-center justify-center gap-2 text-xs text-charcoal-500 dark:text-charcoal-400 font-medium">
          <ShieldIcon size={14} className="text-emerald-600 dark:text-emerald-400" />
          <span>Payments secured by Razorpay • Instant redirect to your live Contest Arena & Rank Map</span>
        </div>
      </div>
    </div>
  );
};
