import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { api } from '../services/api';
import { useSEO } from '../hooks/useSEO';
import { ROUTES, onboardingCategoryPath } from '../routes';
import { CategoryIcon, getAccentStyle } from '../utils/onboardingTheme';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CreditCardIcon,
  SearchIcon,
  ShieldIcon,
  SparklesIcon,
} from '../components/Icons';

export const OnboardingCategoryPage = () => {
  useSEO({
    title: 'Partner Onboarding Categories',
    description:
      'Choose your business category — Doctor, Makeup Artist, Salon, Gym, Photography, or Coaching — and complete instant verified onboarding with Razorpay.',
  });

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeGroup, setActiveGroup] = useState('All');
  const [search, setSearch] = useState('');

  const loadCategories = async (forceRefresh = false) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.onboarding.listCategories({ forceRefresh });
      setCategories(res?.categories || []);
    } catch (err) {
      setError(err?.message || 'Unable to load onboarding categories. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories(false);
  }, []);

  const groups = useMemo(() => {
    const unique = Array.from(new Set(categories.map((c) => c.group).filter(Boolean)));
    return ['All', ...unique];
  }, [categories]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((cat) => {
      if (activeGroup !== 'All' && cat.group !== activeGroup) return false;
      if (!q) return true;
      return (
        cat.title.toLowerCase().includes(q) ||
        cat.tagline.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q) ||
        cat.group.toLowerCase().includes(q)
      );
    });
  }, [categories, activeGroup, search]);

  return (
    <div className="relative min-h-[calc(100vh-8rem)] overflow-hidden px-3.5 sm:px-6 lg:px-8 py-4 sm:py-10">
      {/* Multi-tone Ambient Aurora Backdrop */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-28 -left-24 w-[480px] h-[480px] sm:w-[680px] sm:h-[680px] rounded-full bg-gradient-to-br from-cyan-400/30 via-sky-500/20 to-indigo-500/20 dark:from-cyan-500/22 dark:via-sky-600/18 dark:to-indigo-600/20 blur-[120px] animate-blob" />
        <div className="absolute top-[16%] -right-24 w-[460px] h-[460px] sm:w-[620px] sm:h-[620px] rounded-full bg-gradient-to-bl from-rose-400/28 via-fuchsia-400/22 to-violet-500/20 dark:from-rose-500/20 dark:via-fuchsia-600/18 dark:to-violet-600/20 blur-[125px] animate-blob-delayed" />
        <div className="absolute -bottom-32 left-[24%] w-[520px] h-[520px] sm:w-[700px] sm:h-[700px] rounded-full bg-gradient-to-tr from-emerald-400/25 via-teal-400/20 to-amber-300/18 dark:from-emerald-500/18 dark:via-teal-500/16 dark:to-amber-500/12 blur-[130px] animate-drift-slow" />
      </div>

      <div className="max-w-6xl mx-auto space-y-5 sm:space-y-8">
        {/* Top Navigation Pill Bar */}
        <div className="flex items-center justify-between gap-2.5">
          <Link
            to={ROUTES.home}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3.5 py-2.5 sm:py-2 rounded-full text-xs sm:text-xs font-bold text-charcoal-700 dark:text-charcoal-200 bg-white/60 dark:bg-white/[0.06] hover:bg-white/85 dark:hover:bg-white/[0.12] border border-white/80 dark:border-white/15 backdrop-blur-xl shadow-sm transition-all"
          >
            <ArrowLeftIcon size={14} />
            <span>Back</span>
          </Link>

          <div className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full text-xs sm:text-[11px] font-bold tracking-wide uppercase bg-white/65 dark:bg-white/[0.07] border border-white/80 dark:border-white/15 backdrop-blur-xl text-charcoal-700 dark:text-charcoal-200 shadow-sm">
            <ShieldIcon size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Razorpay Verified</span>
          </div>
        </div>

        {/* Glassmorphic Hero Header */}
        <section className="relative rounded-[24px] sm:rounded-[32px] p-5 sm:p-10 backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/15 shadow-[0_28px_80px_-24px_rgba(15,23,42,0.18)] dark:shadow-[0_28px_80px_-24px_rgba(0,0,0,0.78)] overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-white/40 to-transparent"
            aria-hidden="true"
          />

          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-cyan-500/15 via-violet-500/15 to-rose-500/15 border border-white/80 dark:border-white/15 text-charcoal-800 dark:text-charcoal-100 text-xs sm:text-[11px] font-extrabold tracking-wider uppercase mb-3.5 sm:mb-4">
              <SparklesIcon size={13} className="text-violet-600 dark:text-violet-400 shrink-0" />
              <span>Partner Onboarding Hub</span>
            </div>

            <h1 className="text-[28px] sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.14] text-charcoal-900 dark:text-white">
              Choose your business{' '}
              <span className="bg-gradient-to-r from-cyan-600 via-violet-600 to-rose-500 dark:from-cyan-300 dark:via-violet-300 dark:to-rose-300 bg-clip-text text-transparent">
                category to begin
              </span>
            </h1>

            <p className="text-[14.5px] sm:text-base text-charcoal-600 dark:text-charcoal-300 mt-3 sm:mt-4 leading-relaxed max-w-2xl">
              Select your profession or studio below to open a tailored onboarding form. Complete
              your details, verify via a one-time Razorpay payment, and unlock your verified partner
              status instantly.
            </p>
          </div>

          {/* Search & Group Filter Toolbar */}
          <div className="mt-5 sm:mt-8 flex flex-col-reverse lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap pb-0.5 sm:pb-0">
              {groups.map((group) => {
                const active = activeGroup === group;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setActiveGroup(group)}
                    className={`shrink-0 whitespace-nowrap px-4 py-2 sm:px-3.5 sm:py-1.5 rounded-full text-[13px] sm:text-xs font-bold border transition-all cursor-pointer backdrop-blur-xl ${
                      active
                        ? 'bg-charcoal-900 text-white dark:bg-white dark:text-charcoal-900 border-charcoal-900 dark:border-white shadow-md'
                        : 'bg-white/60 dark:bg-white/[0.06] text-charcoal-700 dark:text-charcoal-300 border-white/80 dark:border-white/12 hover:bg-white/85 dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400">
                <SearchIcon size={16} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search doctor, makeup, salon, gym..."
                aria-label="Search onboarding categories"
                className="w-full pl-10 pr-4 py-3 sm:py-2.5 rounded-2xl sm:rounded-full text-base sm:text-xs font-medium sm:font-semibold bg-white/75 dark:bg-white/[0.07] border border-white/85 dark:border-white/15 backdrop-blur-xl text-charcoal-900 dark:text-white placeholder:text-charcoal-400 focus:outline-none focus:border-violet-500/60 focus:shadow-[0_0_0_4px_rgba(139,92,246,0.12)] transition-all"
              />
            </div>
          </div>
        </section>

        {/* Error Banner */}
        {error && (
          <div className="rounded-3xl p-6 backdrop-blur-2xl bg-rose-50/80 dark:bg-rose-950/40 border border-rose-300/80 dark:border-rose-500/35 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-sm font-semibold text-rose-700 dark:text-rose-200">{error}</div>
            <button
              type="button"
              onClick={() => loadCategories(true)}
              className="px-4 py-2 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition-colors cursor-pointer shrink-0"
            >
              Retry
            </button>
          </div>
        )}

        {/* Glassmorphic Category Cards Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-[28px] p-6 backdrop-blur-2xl bg-white/50 dark:bg-charcoal-900/45 border border-white/70 dark:border-white/10 h-72 animate-pulse"
              />
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="rounded-[28px] p-12 text-center backdrop-blur-2xl bg-white/60 dark:bg-charcoal-900/50 border border-white/80 dark:border-white/15 space-y-3">
            <div className="text-lg font-extrabold text-charcoal-900 dark:text-white">
              No matching categories found
            </div>
            <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
              Try a different keyword or reset the category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveGroup('All');
                setSearch('');
              }}
              className="mt-2 px-4 py-2 rounded-full text-xs font-bold bg-charcoal-900 text-white dark:bg-white dark:text-charcoal-900 cursor-pointer"
            >
              Show All Categories
            </button>
          </div>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {filteredCategories.map((cat) => {
              const style = getAccentStyle(cat.accent);
              const detailFieldCount = (cat.fields || []).filter((f) => f.section === 'details').length;
              return (
                <Link
                  key={cat.slug}
                  to={onboardingCategoryPath(cat.slug)}
                  className={`group relative flex flex-col justify-between rounded-[24px] sm:rounded-[28px] p-5 sm:p-7 backdrop-blur-2xl bg-white/65 dark:bg-charcoal-900/55 border border-white/85 dark:border-white/12 shadow-[0_20px_50px_-22px_rgba(15,23,42,0.18)] dark:shadow-[0_20px_50px_-22px_rgba(0,0,0,0.72)] transition-all duration-300 hover:-translate-y-1.5 active:scale-[0.99] overflow-hidden ${style.cardGlow}`}
                >
                  {/* Subtle category gradient wash */}
                  <div
                    className={`pointer-events-none absolute inset-0 bg-gradient-to-br opacity-80 transition-opacity duration-300 group-hover:opacity-100 ${style.cardTint}`}
                    aria-hidden="true"
                  />
                  {/* Specular top rim */}
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-white/35 to-transparent"
                    aria-hidden="true"
                  />

                  <div className="relative z-10">
                    <div className="flex items-start justify-between gap-3 mb-4 sm:mb-5">
                      <div
                        className={`w-[52px] h-[52px] rounded-2xl bg-gradient-to-br ${style.iconBg} text-white flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-2`}
                      >
                        <CategoryIcon name={cat.icon} size={24} />
                      </div>
                      <span
                        className={`text-xs sm:text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-gradient-to-r border ${style.badge}`}
                      >
                        {cat.group}
                      </span>
                    </div>

                    <h2 className="text-[22px] sm:text-xl font-extrabold tracking-tight text-charcoal-900 dark:text-white leading-snug">
                      {cat.title}
                    </h2>
                    <p className={`text-[13px] sm:text-xs font-bold mt-1 ${style.accentText}`}>{cat.tagline}</p>
                    <p className="text-[14px] sm:text-xs text-charcoal-600 dark:text-charcoal-300 mt-2.5 sm:mt-3 leading-relaxed">
                      {cat.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-4">
                      <span className="text-xs sm:text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white/65 dark:bg-white/[0.06] border border-white/80 dark:border-white/10 text-charcoal-600 dark:text-charcoal-300">
                        {cat.fields.length} smart fields
                      </span>
                      {detailFieldCount > 0 && (
                        <span className="text-xs sm:text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white/65 dark:bg-white/[0.06] border border-white/80 dark:border-white/10 text-charcoal-600 dark:text-charcoal-300">
                          Custom profile
                        </span>
                      )}
                      <span className="text-xs sm:text-[10px] font-semibold px-2.5 py-1 rounded-full bg-white/65 dark:bg-white/[0.06] border border-white/80 dark:border-white/10 text-charcoal-600 dark:text-charcoal-300">
                        Instant receipt
                      </span>
                    </div>
                  </div>

                  <div className="relative z-10 mt-5 sm:mt-6 pt-4 border-t border-charcoal-900/10 dark:border-white/10 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-charcoal-400 block">
                        One-time fee
                      </span>
                      <span className="font-mono font-black text-xl sm:text-lg text-charcoal-900 dark:text-white">
                        ₹{cat.fee_rupees}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 px-5 py-2.5 sm:px-4 sm:py-2 rounded-2xl text-[14px] sm:text-xs font-extrabold text-white bg-gradient-to-r shadow-md transition-all group-hover:gap-2.5 ${style.cta}`}
                    >
                      <span>Get Started</span>
                      <ArrowRightIcon size={15} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </section>
        )}

        {/* Universal 3-Step Flow Strip */}
        <section className="rounded-[24px] sm:rounded-[28px] p-5 sm:p-7 backdrop-blur-2xl bg-white/55 dark:bg-charcoal-900/50 border border-white/80 dark:border-white/12 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                icon: SparklesIcon,
                title: '1. Select Your Category',
                text: 'Pick your exact business vertical to load fields tailored for your brand.',
              },
              {
                icon: CreditCardIcon,
                title: '2. Review & Pay ₹500',
                text: 'Complete one-time verification via Razorpay (UPI, Cards, NetBanking, Wallets).',
              },
              {
                icon: CheckCircleIcon,
                title: '3. Instant Verified Status',
                text: 'Receive your unique partner reference ID and PAYMENT_DONE confirmation right away.',
              },
            ].map(({ icon: StepIcon, title, text }) => (
              <div key={title} className="flex items-start gap-3.5">
                <div className="w-11 h-11 sm:w-10 sm:h-10 rounded-2xl bg-white/75 dark:bg-white/[0.08] border border-white/85 dark:border-white/15 flex items-center justify-center text-charcoal-800 dark:text-white shrink-0 shadow-sm">
                  <StepIcon size={19} />
                </div>
                <div>
                  <div className="text-[15px] sm:text-sm font-extrabold text-charcoal-900 dark:text-white">{title}</div>
                  <p className="text-[13.5px] sm:text-xs text-charcoal-600 dark:text-charcoal-400 mt-0.5 leading-relaxed">
                    {text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
