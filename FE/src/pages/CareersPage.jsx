import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { useSEO } from '../hooks/useSEO';
import { JobDetailModal } from '../components/JobDetailModal';
import { JobApplicationModal } from '../components/JobApplicationModal';
import {
  ArrowRightIcon,
  AwardIcon,
  BuildingIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  LayersIcon,
  MapPinIcon,
  SearchIcon,
  SparklesIcon,
  TargetIcon,
  ZapIcon,
} from '../components/Icons';

const formatEnumLabel = (val = '') =>
  val
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join('-');

const WHY_JOIN = [
  {
    num: '01',
    icon: LayersIcon,
    title: 'Real-World Experience',
    description:
      'Work directly on live digital solutions, automation workflows, and real business development initiatives.',
  },
  {
    num: '02',
    icon: SparklesIcon,
    title: 'Skill Development',
    description:
      'Sharpen your communication, product strategy, marketing, and problem-solving capabilities every week.',
  },
  {
    num: '03',
    icon: TargetIcon,
    title: 'Growth Opportunities',
    description:
      'Own meaningful outcomes from day one and accelerate your career through real-world challenges.',
  },
  {
    num: '04',
    icon: AwardIcon,
    title: 'Performance Recognition',
    description:
      'High-impact contributors are recognized with performance-based incentives and long-term growth paths.',
  },
];

const GLASS_PANEL =
  'backdrop-blur-2xl bg-white/70 dark:bg-charcoal-900/55 border border-white/90 dark:border-white/10 shadow-[0_18px_50px_-22px_rgba(15,23,42,0.16)] dark:shadow-[0_18px_50px_-22px_rgba(0,0,0,0.72)]';

const GLASS_SELECT =
  'w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-charcoal-200/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] backdrop-blur-xl text-base sm:text-xs font-semibold text-charcoal-800 dark:text-white focus:outline-none focus:border-institutional-500 focus:ring-4 focus:ring-institutional-500/10 transition-all cursor-pointer';

export const CareersPage = () => {
  useSEO({
    title: 'Careers — Build Your Career at PrepMagnet',
    description:
      'Join PrepMagnet and work on innovative digital solutions, AI-powered technologies, and business automation products.',
  });

  const [jobs, setJobs] = useState([]);
  const [meta, setMeta] = useState({ departments: [], employment_types: [], work_modes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [department, setDepartment] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [search, setSearch] = useState('');

  const [detailJob, setDetailJob] = useState(null);
  const [applyJob, setApplyJob] = useState(null);

  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      setLoading(true);
      setError('');
      try {
        const [jobsRes, metaRes] = await Promise.all([
          api.careers.listJobs(),
          api.careers.getMeta(),
        ]);
        if (!active) return;
        setJobs(jobsRes || []);
        setMeta(metaRes || { departments: [], employment_types: [], work_modes: [] });
      } catch (err) {
        if (active) setError(err?.message || 'Unable to load open positions right now.');
      } finally {
        if (active) setLoading(false);
      }
    };
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (department && job.department !== department) return false;
      if (employmentType && job.employment_type !== employmentType) return false;
      if (workMode && job.work_mode !== workMode) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q) ||
        job.short_description.toLowerCase().includes(q)
      );
    });
  }, [jobs, department, employmentType, workMode, search]);

  const hasActiveFilters = Boolean(department || employmentType || workMode || search.trim());

  const resetFilters = () => {
    setDepartment('');
    setEmploymentType('');
    setWorkMode('');
    setSearch('');
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleOpenApply = (job) => {
    setDetailJob(null);
    setApplyJob(job);
  };

  return (
    <div className="relative overflow-hidden">
      {/* Ambient Diffusion Backdrop (kept outside space-y wrapper so zero phantom top margin) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[720px] h-[420px] rounded-full bg-gradient-to-b from-institutional-500/20 via-sky-400/15 to-transparent dark:from-institutional-600/25 dark:via-sky-500/15 dark:to-transparent blur-[110px]" />
        <div className="absolute top-[36%] -left-28 w-[460px] h-[460px] rounded-full bg-gradient-to-tr from-sky-400/15 via-institutional-400/10 to-indigo-400/10 dark:from-sky-500/15 dark:via-institutional-600/15 dark:to-indigo-600/15 blur-[120px] animate-blob" />
        <div className="absolute bottom-[10%] -right-28 w-[500px] h-[500px] rounded-full bg-gradient-to-bl from-indigo-400/15 via-blue-500/10 to-cyan-400/10 dark:from-indigo-600/20 dark:via-blue-600/15 dark:to-cyan-500/10 blur-[130px] animate-blob-delayed" />
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-5 pb-10 space-y-14 sm:space-y-20">
        {/* 1. COMPACT, HIGH-IMPACT EDITORIAL HERO (Everything cleanly above the fold) */}
        <section className="relative text-center max-w-4xl mx-auto pt-2 sm:pt-4 space-y-5 sm:space-y-6 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full backdrop-blur-xl bg-white/80 dark:bg-white/[0.07] border border-white/90 dark:border-white/15 shadow-sm text-xs font-bold text-institutional-700 dark:text-sky-300">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>
              We’re Hiring
              {!loading && jobs.length > 0
                ? ` • ${jobs.length} Active Role${jobs.length === 1 ? '' : 's'}`
                : ''}
            </span>
          </div>

          <h1 className="text-[34px] sm:text-5xl lg:text-[3.9rem] font-black tracking-tight leading-[1.08] text-charcoal-950 dark:text-white">
            <span className="block">Build Your Career.</span>
            <span className="inline-block mt-1 pb-1 bg-gradient-to-r from-institutional-600 via-sky-500 to-indigo-600 dark:from-sky-300 dark:via-blue-300 dark:to-indigo-300 bg-clip-text text-transparent">
              Create Real Impact.
            </span>
          </h1>

          <p className="text-[15px] sm:text-lg text-charcoal-600 dark:text-charcoal-300 leading-relaxed max-w-2xl mx-auto">
            Join PrepMagnet and work on innovative digital solutions, AI-powered technologies, and
            business automation products built for growing teams across India.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => scrollToSection('open-positions')}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-sm font-extrabold shadow-lg shadow-institutional-600/25 hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <span>Explore Open Positions</span>
              <ArrowRightIcon size={16} />
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('why-join')}
              className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full backdrop-blur-xl bg-white/80 dark:bg-white/[0.07] hover:bg-white dark:hover:bg-white/[0.12] text-charcoal-900 dark:text-white border border-charcoal-200/80 dark:border-white/15 text-sm font-bold shadow-sm transition-all cursor-pointer"
            >
              <span>Why Join PrepMagnet?</span>
            </button>
          </div>

          {/* Crisp Glass Highlights Strip */}
          <div className={`mt-6 rounded-3xl p-4 sm:p-5 grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5 ${GLASS_PANEL}`}>
            {[
              { value: 'Remote-First', label: 'Flexible Hybrid & Remote' },
              { value: 'AI & SaaS', label: 'Automation Products' },
              { value: 'High Ownership', label: 'Ship Real Outcomes' },
              { value: 'Merit-Driven', label: 'Performance Recognition' },
            ].map((stat, idx) => (
              <div
                key={stat.value}
                className={`text-center space-y-0.5 ${
                  idx > 0 ? 'md:border-l md:border-charcoal-900/10 md:dark:border-white/10' : ''
                }`}
              >
                <div className="text-sm sm:text-base font-black text-charcoal-950 dark:text-white">
                  {stat.value}
                </div>
                <div className="text-xs text-charcoal-500 dark:text-charcoal-400 font-medium">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. WHY JOIN PREPMAGNET — GLASSMORPHISM WITH SHADY HOVER */}
        <section id="why-join" className="scroll-mt-24 space-y-7 sm:space-y-9">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-institutional-500/10 border border-institutional-500/20 text-[11px] font-extrabold uppercase tracking-widest text-institutional-700 dark:text-sky-300">
              Our Culture
            </span>
            <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-charcoal-950 dark:text-white">
              Why Join PrepMagnet?
            </h2>
            <p className="text-sm sm:text-[15px] text-charcoal-600 dark:text-charcoal-400">
              Built for ambitious builders who prefer real ownership and visible impact.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {WHY_JOIN.map(({ num, icon: Icon, title, description }) => (
              <article
                key={title}
                className="group relative rounded-[26px] p-6 backdrop-blur-2xl bg-white/55 dark:bg-white/[0.04] border border-white/85 dark:border-white/10 shadow-[0_12px_36px_-18px_rgba(15,23,42,0.14)] dark:shadow-[0_12px_36px_-18px_rgba(0,0,0,0.65)] hover:bg-white/80 dark:hover:bg-white/[0.08] hover:border-institutional-400/55 dark:hover:border-sky-400/35 hover:-translate-y-2 hover:shadow-[0_30px_70px_-20px_rgba(37,99,235,0.28)] dark:hover:shadow-[0_30px_75px_-18px_rgba(56,189,248,0.22)] transition-all duration-500 ease-out overflow-hidden"
              >
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-sky-300/45 to-transparent opacity-80 group-hover:opacity-100 transition-opacity duration-500"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-gradient-to-br from-institutional-500/20 via-sky-400/15 to-indigo-500/10 blur-2xl opacity-0 scale-75 group-hover:opacity-100 group-hover:scale-125 transition-all duration-700 ease-out"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-institutional-500/[0.06] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex flex-col h-full">
                  <div className="flex items-center justify-between mb-5">
                    <div className="w-11 h-11 rounded-2xl backdrop-blur-xl bg-white/80 dark:bg-white/[0.08] border border-white/95 dark:border-white/15 text-institutional-700 dark:text-sky-300 flex items-center justify-center shadow-sm group-hover:bg-institutional-600 group-hover:text-white group-hover:border-institutional-500 group-hover:shadow-lg group-hover:shadow-institutional-600/30 group-hover:scale-110 transition-all duration-300">
                      <Icon size={20} />
                    </div>
                    <span className="font-mono text-xs font-extrabold text-charcoal-300 dark:text-charcoal-600 group-hover:text-institutional-500/70 dark:group-hover:text-sky-400/70 transition-colors">
                      {num}
                    </span>
                  </div>

                  <h3 className="text-[15.5px] font-extrabold tracking-tight text-charcoal-950 dark:text-white">
                    {title}
                  </h3>
                  <p className="text-[13px] text-charcoal-600 dark:text-charcoal-300 mt-2 leading-relaxed">
                    {description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 3. OPEN POSITIONS — SLEEK GLASS BOARD */}
        <section id="open-positions" className="scroll-mt-24 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="space-y-1.5">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-institutional-500/10 border border-institutional-500/20 text-[11px] font-extrabold uppercase tracking-widest text-institutional-700 dark:text-sky-300">
                Open Roles
              </span>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-charcoal-950 dark:text-white">
                Open Positions
              </h2>
            </div>
            <p className="text-xs sm:text-sm font-semibold text-charcoal-500 dark:text-charcoal-400">
              {loading
                ? 'Loading active roles...'
                : `${filteredJobs.length} open ${filteredJobs.length === 1 ? 'role' : 'roles'} available`}
            </p>
          </div>

          {/* Filter Toolbar */}
          <div className={`rounded-2xl p-3 sm:p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 ${GLASS_PANEL}`}>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none">
                <SearchIcon size={15} />
              </span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search role or keyword..."
                aria-label="Search open positions"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-charcoal-200/80 dark:border-white/15 bg-white/80 dark:bg-white/[0.06] backdrop-blur-xl text-base sm:text-xs font-medium text-charcoal-900 dark:text-white placeholder:text-charcoal-400 focus:outline-none focus:border-institutional-500 focus:ring-4 focus:ring-institutional-500/10 transition-all"
              />
            </div>

            <div className="relative">
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                aria-label="Filter by department"
                className={GLASS_SELECT}
              >
                <option value="" className="bg-white dark:bg-charcoal-900">All Departments</option>
                {meta.departments.map((dept) => (
                  <option key={dept} value={dept} className="bg-white dark:bg-charcoal-900">
                    {dept}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400">
                <ChevronDownIcon size={15} />
              </span>
            </div>

            <div className="relative">
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                aria-label="Filter by employment type"
                className={GLASS_SELECT}
              >
                <option value="" className="bg-white dark:bg-charcoal-900">All Types</option>
                <option value="INTERNSHIP" className="bg-white dark:bg-charcoal-900">Internship</option>
                <option value="FULL_TIME" className="bg-white dark:bg-charcoal-900">Full-time</option>
                <option value="PART_TIME" className="bg-white dark:bg-charcoal-900">Part-time</option>
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400">
                <ChevronDownIcon size={15} />
              </span>
            </div>

            <div className="relative">
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                aria-label="Filter by work mode"
                className={GLASS_SELECT}
              >
                <option value="" className="bg-white dark:bg-charcoal-900">All Work Modes</option>
                <option value="REMOTE" className="bg-white dark:bg-charcoal-900">Remote</option>
                <option value="HYBRID" className="bg-white dark:bg-charcoal-900">Hybrid</option>
                <option value="ON_SITE" className="bg-white dark:bg-charcoal-900">On-site</option>
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400">
                <ChevronDownIcon size={15} />
              </span>
            </div>
          </div>

          {error && (
            <div className="rounded-2xl px-4 py-3 text-xs font-semibold backdrop-blur-xl bg-rose-50/85 dark:bg-rose-950/50 border border-rose-300/80 dark:border-rose-700/60 text-rose-700 dark:text-rose-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className={`rounded-3xl p-6 space-y-4 ${GLASS_PANEL}`}>
              {[1, 2].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-charcoal-200/45 dark:bg-white/5 animate-pulse" />
              ))}
            </div>
          ) : filteredJobs.length === 0 ? (
            <div className={`rounded-3xl p-12 text-center space-y-3 ${GLASS_PANEL}`}>
              <div className="w-14 h-14 rounded-2xl bg-institutional-500/10 text-institutional-600 dark:text-sky-300 flex items-center justify-center mx-auto">
                <SearchIcon size={24} />
              </div>
              <h3 className="text-lg font-extrabold text-charcoal-950 dark:text-white">
                No matching positions found
              </h3>
              <p className="text-sm text-charcoal-500 dark:text-charcoal-400 max-w-md mx-auto">
                Try clearing your filters or check back soon as new roles open regularly.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-2 px-5 py-2.5 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredJobs.map((job) => (
                <article
                  key={job.id}
                  className={`group relative rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 overflow-hidden hover:-translate-y-0.5 hover:border-institutional-400/60 dark:hover:border-sky-400/35 hover:shadow-[0_24px_60px_-20px_rgba(37,99,235,0.22)] transition-all duration-300 ${GLASS_PANEL}`}
                >
                  {/* Subtle left accent bar on hover */}
                  <div
                    className="pointer-events-none absolute inset-y-4 left-0 w-1 rounded-r-full bg-gradient-to-b from-institutional-600 to-sky-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    aria-hidden="true"
                  />

                  <div className="space-y-2.5 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                      <span className="px-2.5 py-0.5 rounded-full bg-institutional-500/10 text-institutional-700 dark:text-sky-300 border border-institutional-500/20">
                        {job.department}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/80 dark:bg-white/[0.08] text-charcoal-700 dark:text-charcoal-200 border border-charcoal-200/70 dark:border-white/15">
                        {formatEnumLabel(job.employment_type)}
                      </span>
                      {job.featured && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          Actively Hiring
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setDetailJob(job)}
                      className="text-left block w-full cursor-pointer"
                    >
                      <h3 className="text-lg sm:text-[22px] font-black tracking-tight text-charcoal-950 dark:text-white group-hover:text-institutional-700 dark:group-hover:text-sky-300 transition-colors leading-snug">
                        {job.title}
                      </h3>
                    </button>

                    <p className="text-[13.5px] sm:text-sm text-charcoal-600 dark:text-charcoal-300 leading-relaxed max-w-2xl">
                      {job.short_description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs font-semibold text-charcoal-500 dark:text-charcoal-400">
                      <span className="inline-flex items-center gap-1.5">
                        <BuildingIcon size={13} className="text-institutional-600 dark:text-sky-400" />
                        {formatEnumLabel(job.work_mode)}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <MapPinIcon size={13} className="text-institutional-600 dark:text-sky-400" />
                        {job.location}
                      </span>
                      {job.duration && (
                        <span className="inline-flex items-center gap-1.5">
                          <ClockIcon size={13} className="text-institutional-600 dark:text-sky-400" />
                          {job.duration}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircleIcon size={13} className="text-emerald-500" />
                        {job.openings} {job.openings === 1 ? 'opening' : 'openings'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-institutional-700 dark:text-sky-300 font-bold">
                        <SparklesIcon size={13} />
                        Performance-Based Stipend
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDetailJob(job)}
                      className="px-4 py-3 sm:py-2.5 rounded-full backdrop-blur-xl bg-white/80 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.14] border border-charcoal-200/80 dark:border-white/15 text-xs font-bold text-charcoal-800 dark:text-white transition-all cursor-pointer"
                    >
                      View Role
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenApply(job)}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-3 sm:py-2.5 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-xs font-extrabold shadow-md shadow-institutional-600/25 hover:-translate-y-0.5 transition-all cursor-pointer"
                    >
                      <span>Apply Now</span>
                      <ArrowRightIcon size={14} />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 4. SIMPLE 3-STEP HIRING PROCESS */}
        <section className={`rounded-3xl p-6 sm:p-8 ${GLASS_PANEL}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {[
              {
                icon: ZapIcon,
                step: '01',
                title: 'Apply Online',
                text: 'Share your profile in under two minutes through our streamlined glass application form.',
              },
              {
                icon: SparklesIcon,
                step: '02',
                title: 'Quick Conversation',
                text: 'Connect with our team to discuss your strengths, goals, and role alignment.',
              },
              {
                icon: AwardIcon,
                step: '03',
                title: 'Join & Build',
                text: 'Step into real projects with clear ownership, mentorship, and performance recognition.',
              },
            ].map(({ icon: StepIcon, step, title, text }) => (
              <div key={step} className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-institutional-600 to-indigo-600 text-white flex items-center justify-center shadow-md shadow-institutional-600/20 shrink-0">
                  <StepIcon size={19} />
                </div>
                <div>
                  <span className="font-mono text-[11px] font-extrabold text-institutional-600 dark:text-sky-400 uppercase tracking-widest">
                    Step {step}
                  </span>
                  <h3 className="text-base font-extrabold text-charcoal-950 dark:text-white mt-0.5">
                    {title}
                  </h3>
                  <p className="text-xs sm:text-[13px] text-charcoal-600 dark:text-charcoal-300 mt-1 leading-relaxed">
                    {text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Glassmorphic Modals */}
      <JobDetailModal
        job={detailJob}
        isOpen={Boolean(detailJob)}
        onClose={() => setDetailJob(null)}
        onApply={handleOpenApply}
      />
      <JobApplicationModal
        job={applyJob}
        isOpen={Boolean(applyJob)}
        onClose={() => setApplyJob(null)}
        onSubmitted={(app) => {
          setJobs((prev) =>
            prev.map((j) =>
              j.id === app.job_id
                ? { ...j, applications_count: (j.applications_count || 0) + 1 }
                : j
            )
          );
        }}
      />
    </div>
  );
};
