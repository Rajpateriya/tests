import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  TargetIcon,
  XIcon,
} from './Icons';

const formatEnumLabel = (val = '') =>
  val
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join('-');

export const JobDetailModal = ({ job, isOpen, onClose, onApply }) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || !job) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[1050] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-charcoal-950/60 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={job.title}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto backdrop-blur-2xl bg-white/80 dark:bg-charcoal-900/75 border border-white/85 dark:border-white/15 rounded-t-[28px] sm:rounded-[32px] shadow-[0_32px_90px_-24px_rgba(15,23,42,0.35)] dark:shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)]"
      >
        {/* Top specular highlight */}
        <div
          className="pointer-events-none sticky top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-sky-300/35 to-transparent"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="sticky top-0 z-10 backdrop-blur-2xl bg-white/75 dark:bg-charcoal-900/75 px-5 sm:px-8 py-5 border-b border-charcoal-900/10 dark:border-white/10 flex items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-0.5 rounded-full bg-institutional-500/10 text-institutional-700 dark:text-sky-300 border border-institutional-500/25">
                {job.department}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/70 dark:bg-white/[0.08] text-charcoal-700 dark:text-charcoal-200 border border-charcoal-200/70 dark:border-white/15">
                {formatEnumLabel(job.employment_type)}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25">
                {job.openings} {job.openings === 1 ? 'Opening' : 'Openings'}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-charcoal-950 dark:text-white leading-snug">
              {job.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close job details"
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/70 dark:bg-white/[0.08] border border-white/80 dark:border-white/15 text-charcoal-600 dark:text-charcoal-300 hover:bg-white dark:hover:bg-white/[0.15] shrink-0 cursor-pointer"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="px-5 sm:px-8 py-6 space-y-6">
          {/* Quick Glass Metadata Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-white/[0.06] border border-white/80 dark:border-white/10">
              <span className="text-[10px] font-bold uppercase text-charcoal-400 flex items-center gap-1">
                <BuildingIcon size={11} /> Work Mode
              </span>
              <span className="font-bold text-charcoal-900 dark:text-white block mt-1">
                {job.work_mode_note || formatEnumLabel(job.work_mode)}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-white/[0.06] border border-white/80 dark:border-white/10">
              <span className="text-[10px] font-bold uppercase text-charcoal-400 flex items-center gap-1">
                <MapPinIcon size={11} /> Location
              </span>
              <span className="font-bold text-charcoal-900 dark:text-white block mt-1">
                {job.location}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-white/60 dark:bg-white/[0.06] border border-white/80 dark:border-white/10">
              <span className="text-[10px] font-bold uppercase text-charcoal-400 flex items-center gap-1">
                <ClockIcon size={11} /> Duration
              </span>
              <span className="font-bold text-charcoal-900 dark:text-white block mt-1">
                {job.duration || 'Flexible'}
              </span>
            </div>
            <div className="p-3.5 rounded-2xl bg-institutional-500/[0.09] border border-institutional-500/20">
              <span className="text-[10px] font-bold uppercase text-institutional-700 dark:text-sky-300 block">
                Compensation
              </span>
              <span className="font-extrabold text-charcoal-950 dark:text-white block mt-1">
                Performance-Based
              </span>
            </div>
          </div>

          {/* Role Goal Callout */}
          {job.performance_target && (
            <div className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-institutional-950 via-institutional-900 to-charcoal-950 text-white border border-institutional-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
                  <TargetIcon size={14} />
                  <span>Milestone & Incentives</span>
                </div>
                <p className="text-sm font-bold text-white">
                  {job.performance_target}
                </p>
                <p className="text-xs text-institutional-200">
                  Performance-based stipend and recognition details are shared during screening.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onApply(job)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-white text-charcoal-950 hover:bg-institutional-50 text-xs font-extrabold shadow-md shrink-0 cursor-pointer"
              >
                <span>Apply Now</span>
                <ArrowRightIcon size={14} />
              </button>
            </div>
          )}

          {/* About the Role */}
          <section className="space-y-2">
            <h3 className="text-base font-extrabold text-charcoal-950 dark:text-white">
              About the Role
            </h3>
            <p className="text-sm text-charcoal-600 dark:text-charcoal-300 leading-relaxed whitespace-pre-line">
              {job.about_role}
            </p>
          </section>

          {/* Target Industries */}
          {job.target_industries?.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-base font-extrabold text-charcoal-950 dark:text-white">
                Target Industries
              </h3>
              <div className="flex flex-wrap gap-2">
                {job.target_industries.map((ind) => (
                  <span
                    key={ind}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white/65 dark:bg-white/[0.06] text-charcoal-800 dark:text-charcoal-200 border border-white/85 dark:border-white/15"
                  >
                    {ind}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Responsibilities */}
          {job.responsibilities?.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-base font-extrabold text-charcoal-950 dark:text-white">
                Responsibilities
              </h3>
              <ul className="space-y-2 text-sm text-charcoal-700 dark:text-charcoal-300">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircleIcon
                      size={16}
                      className="text-institutional-600 dark:text-sky-400 shrink-0 mt-0.5"
                    />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Eligibility */}
          {job.eligibility?.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="text-base font-extrabold text-charcoal-950 dark:text-white">
                Eligibility
              </h3>
              <ul className="space-y-2 text-sm text-charcoal-700 dark:text-charcoal-300">
                {job.eligibility.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-institutional-500 shrink-0 mt-2" />
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Bottom Actions */}
          <div className="pt-4 border-t border-charcoal-900/10 dark:border-white/10 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-full bg-white/70 dark:bg-white/[0.08] border border-white/85 dark:border-white/15 text-xs font-bold text-charcoal-700 dark:text-charcoal-200 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => onApply(job)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-sm font-extrabold shadow-lg shadow-institutional-600/25 cursor-pointer"
            >
              <span>Apply for This Role</span>
              <ArrowRightIcon size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
