import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSEO } from '../hooks/useSEO';
import { ROUTES, courseDetailPath } from '../routes';
import { ContestRankMap } from '../components/ContestRankMap';
import { Confetti } from '../components/Confetti';
import { loadRazorpayScript } from '../utils/loadRazorpay';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircleIcon,
  CoinsIcon,
  CreditCardIcon,
  PlayIcon,
  ShieldIcon,
  SparklesIcon,
  TrophyIcon,
} from '../components/Icons';

export const ContestDetailPage = ({ onStartTest, onOpenAuthModal }) => {
  const { contestId } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();

  const [contest, setContest] = useState(null);
  const [rankMap, setRankMap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showConfetti, setShowConfetti] = useState(Boolean(state?.justRegistered));

  useSEO({
    title: contest ? `${contest.title} — Live Rank Map` : 'Contest Arena',
    description:
      contest?.description ||
      'Contest instructions, integrated course, live users, and real-time rank map.',
  });

  const loadAll = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError('');
      try {
        const [contestRes, rankRes] = await Promise.all([
          api.contests.getDetail(contestId),
          api.contests.getRankMap(contestId),
        ]);
        setContest(contestRes);
        setRankMap(rankRes);
      } catch (err) {
        setError(err?.message || 'Could not load contest arena.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [contestId]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll, user?.id]);

  // Keep live users & rank map fresh every 25s while on the page
  useEffect(() => {
    const timer = setInterval(() => {
      loadAll({ silent: true });
    }, 25000);
    return () => clearInterval(timer);
  }, [loadAll]);

  useEffect(() => {
    if (!showConfetti) return;
    const t = setTimeout(() => setShowConfetti(false), 4000);
    return () => clearTimeout(t);
  }, [showConfetti]);

  const handleRegister = async () => {
    if (!user) {
      onOpenAuthModal?.('login');
      return;
    }
    if (!contest) return;
    setError('');
    setBusy(true);

    try {
      if (contest.entry_fee_rupees <= 0) {
        await api.contests.registerFree(contest.id);
        setShowConfetti(true);
        await loadAll({ silent: true });
        setBusy(false);
        return;
      }

      const scriptOk = await loadRazorpayScript();
      if (!scriptOk) {
        throw new Error('Could not load Razorpay Checkout. Check your internet connection.');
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
            await api.contests.verifyPayment(contest.id, {
              order_id: response.razorpay_order_id,
              payment_id: response.razorpay_payment_id,
              signature: response.razorpay_signature,
            });
            setShowConfetti(true);
            await loadAll({ silent: true });
          } catch (verifyErr) {
            setError(verifyErr?.message || 'Payment verification failed.');
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => setBusy(false),
        },
      });
      rzp.on('payment.failed', (resp) => {
        setError(resp?.error?.description || 'Payment failed. Please try again.');
        setBusy(false);
      });
      rzp.open();
    } catch (err) {
      setError(err?.message || 'Could not initiate registration.');
      setBusy(false);
    }
  };

  if (loading && !contest) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-full border-[3px] border-institutional-200 border-t-institutional-600 animate-spin" />
          <p className="text-xs font-semibold text-charcoal-500">Loading Contest Arena...</p>
        </div>
      </div>
    );
  }

  if (error && !contest) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-xl font-extrabold text-charcoal-900 dark:text-white">
          Contest Unavailable
        </h1>
        <p className="text-xs text-charcoal-500">{error}</p>
        <Link
          to={ROUTES.contests}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-institutional-600 text-white text-xs font-extrabold"
        >
          <ArrowLeftIcon size={14} />
          <span>Back to Contests</span>
        </Link>
      </div>
    );
  }

  const course = contest.linked_course;

  return (
    <div className="relative min-h-[calc(100vh-8rem)] px-3.5 sm:px-6 lg:px-8 py-4 sm:py-10">
      {showConfetti && <Confetti duration={3800} />}

      <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to={ROUTES.contests}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold bg-white/65 dark:bg-white/[0.06] border border-white/85 dark:border-white/15 backdrop-blur-xl text-charcoal-700 dark:text-charcoal-200"
          >
            <ArrowLeftIcon size={14} />
            <span>All Contests</span>
          </Link>

          <Link
            to={`${ROUTES.dashboard}/contest`}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-bold bg-white/65 dark:bg-white/[0.06] border border-white/85 dark:border-white/15 backdrop-blur-xl text-institutional-700 dark:text-institutional-300"
          >
            <TrophyIcon size={14} />
            <span>Dashboard Contest</span>
          </Link>
        </div>

        {error && (
          <div className="rounded-2xl px-4 py-3 text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200">
            {error}
          </div>
        )}

        {/* Contest Header Banner */}
        <section className="relative rounded-[24px] sm:rounded-[32px] p-5 sm:p-9 backdrop-blur-2xl bg-white/70 dark:bg-charcoal-900/60 border border-white/85 dark:border-white/15 shadow-xl">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full border ${
                    contest.status === 'LIVE'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                      : 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30'
                  }`}
                >
                  {contest.status === 'LIVE' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  )}
                  {contest.status}
                </span>

                {contest.is_registered && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase px-3 py-1 rounded-full bg-emerald-600 text-white shadow-sm">
                    <CheckCircleIcon size={13} />
                    <span>Registered • Payment Done</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-charcoal-900 dark:text-white leading-tight">
                {contest.title}
              </h1>
              <p className="text-sm text-charcoal-600 dark:text-charcoal-300 leading-relaxed">
                {contest.description || contest.tagline}
              </p>

              <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                  <TrophyIcon size={13} />
                  ₹{contest.total_cash_prize_pool.toLocaleString()} Cash Pool
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30">
                  <CoinsIcon size={13} />
                  {contest.consolation_prep_coins} PrepCoins (Rank 6+)
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/70 dark:bg-white/[0.08] text-charcoal-700 dark:text-charcoal-200 border border-white/85 dark:border-white/15">
                  <SparklesIcon size={13} className="text-emerald-500" />
                  {contest.registered_count} Live Users
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full lg:w-auto shrink-0 lg:min-w-[230px]">
              {!contest.is_registered ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRegister}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-institutional-600 hover:bg-institutional-700 text-white text-sm font-extrabold shadow-lg transition-all cursor-pointer disabled:opacity-60"
                >
                  <CreditCardIcon size={18} />
                  <span>
                    {busy
                      ? 'Processing...'
                      : contest.entry_fee_rupees > 0
                        ? `Pay ₹${contest.entry_fee_rupees} & Enter Contest`
                        : 'Register Free & Enter'}
                  </span>
                </button>
              ) : (
                contest.test_id &&
                onStartTest && (
                  <button
                    type="button"
                    onClick={() => onStartTest(contest.test_id)}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-extrabold shadow-lg transition-all cursor-pointer"
                  >
                    <PlayIcon size={16} />
                    <span>Start Contest Exam</span>
                  </button>
                )
              )}

              {course && (
                <Link
                  to={courseDetailPath(course.id)}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-white/75 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.15] border border-white/85 dark:border-white/15 text-charcoal-900 dark:text-white text-xs font-extrabold transition-all"
                >
                  <BookOpenIcon size={15} />
                  <span>Open Integrated Course</span>
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* Instructions + Integrated Course Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Contest Instructions */}
          <section className="lg:col-span-7 rounded-[26px] p-5 sm:p-7 backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/15 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-base font-extrabold text-charcoal-900 dark:text-white">
              <ShieldIcon size={18} className="text-institutional-600 dark:text-institutional-400" />
              <span>Contest Instructions & Rules</span>
            </div>
            <ul className="space-y-2.5 text-sm text-charcoal-700 dark:text-charcoal-300">
              {(contest.instructions || []).map((rule, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-institutional-600/12 text-institutional-700 dark:text-institutional-300 font-mono font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{rule}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Integrated Course Card */}
          <section className="lg:col-span-5 rounded-[26px] p-5 sm:p-7 backdrop-blur-2xl bg-gradient-to-br from-institutional-500/[0.08] via-white/70 to-cyan-500/[0.08] dark:from-institutional-500/15 dark:via-charcoal-900/60 dark:to-cyan-500/10 border border-white/85 dark:border-white/15 shadow-sm flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-institutional-700 dark:text-institutional-300">
                <BookOpenIcon size={14} />
                <span>Integrated Course</span>
              </div>

              {course ? (
                <>
                  <h2 className="text-xl font-extrabold text-charcoal-900 dark:text-white">
                    {course.title}
                  </h2>
                  <p className="text-xs text-charcoal-600 dark:text-charcoal-300 leading-relaxed">
                    {course.tagline || 'Prepare for the live contest with structured mock tests and quizzes.'}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {course.target_exam && (
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/70 dark:bg-white/[0.08] border border-white/85 dark:border-white/12 text-charcoal-700 dark:text-charcoal-200">
                        {course.target_exam}
                      </span>
                    )}
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/70 dark:bg-white/[0.08] border border-white/85 dark:border-white/12 text-charcoal-700 dark:text-charcoal-200">
                      {course.total_quizzes} quizzes & tests
                    </span>
                    {course.is_enrolled && (
                      <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                        Unlocked ✓
                      </span>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
                  No specific course linked to this contest yet.
                </p>
              )}
            </div>

            {course && (
              <Link
                to={courseDetailPath(course.id)}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-charcoal-900 hover:bg-charcoal-800 dark:bg-white dark:hover:bg-charcoal-100 text-white dark:text-charcoal-900 text-xs font-extrabold transition-colors"
              >
                <span>Go to Course Dashboard</span>
                <ArrowRightIcon size={14} />
              </Link>
            )}
          </section>
        </div>

        {/* LIVE USERS & RANK MAP */}
        <ContestRankMap
          rankMap={rankMap}
          loading={loading}
          refreshing={refreshing}
          onRefresh={() => loadAll({ silent: true })}
        />
      </div>
    </div>
  );
};
