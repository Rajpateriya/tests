import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  BuildingIcon,
  CheckCircleIcon,
  CheckIcon,
  ClockIcon,
  FileTextIcon,
  LinkedinIcon,
  LockIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  SendIcon,
  SparklesIcon,
  UserIcon,
  XIcon,
} from './Icons';

const INITIAL_STATE = {
  full_name: '',
  email: '',
  phone: '',
  city: '',
  current_status: 'Student',
  availability: 'Immediate',
  linkedin_url: '',
  resume_url: '',
  motivation: '',
};

const STATUS_OPTIONS = ['Student', 'Graduate', 'Fresher', 'Working Professional'];
const AVAILABILITY_OPTIONS = ['Immediate', 'Within 1 week', 'Within 2 weeks', 'Next month'];

const formatEnumLabel = (val = '') =>
  val
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1).toLowerCase() : ''))
    .join('-');

const normalizeUrl = (raw) => {
  const cleaned = (raw || '').trim();
  if (!cleaned) return { ok: true, value: null };
  const candidate = /^https?:\/\//i.test(cleaned) ? cleaned : `https://${cleaned}`;
  try {
    const parsed = new URL(candidate);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
      return { ok: false, value: null };
    }
    return { ok: true, value: candidate };
  } catch {
    return { ok: false, value: null };
  }
};

const CopyGlyph = ({ size = 14 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

const FieldShell = ({ label, icon: Icon, required, optional, error, hint, children }) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between gap-2">
      <label className="text-xs font-bold tracking-wide text-charcoal-800 dark:text-charcoal-200 flex items-center gap-1.5">
        {Icon && <Icon size={13} className="text-institutional-600 dark:text-sky-400 shrink-0" />}
        <span>{label}</span>
        {required ? (
          <span className="text-institutional-600 dark:text-sky-400">*</span>
        ) : optional ? (
          <span className="text-[11px] font-medium text-charcoal-400 dark:text-charcoal-500">
            (Optional)
          </span>
        ) : null}
      </label>
      {hint && <span className="text-[11px] font-medium text-charcoal-400">{hint}</span>}
    </div>
    {children}
    {error && (
      <p className="text-[11.5px] font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1 pl-0.5">
        <AlertTriangleIcon size={12} className="shrink-0" />
        <span>{error}</span>
      </p>
    )}
  </div>
);

const inputClass = (hasError, withLeftIcon = false) =>
  `w-full ${withLeftIcon ? 'pl-10 pr-3.5' : 'px-3.5'} py-2.5 rounded-xl border text-base sm:text-sm font-medium text-charcoal-900 dark:text-white placeholder:text-charcoal-400 dark:placeholder:text-charcoal-500 transition-all duration-150 focus:outline-none ${
    hasError
      ? 'border-rose-400 dark:border-rose-500/70 bg-rose-50/70 dark:bg-rose-950/30 focus:ring-4 focus:ring-rose-500/15'
      : 'border-charcoal-200 dark:border-charcoal-700 bg-charcoal-50/70 dark:bg-charcoal-800/70 hover:border-charcoal-300 dark:hover:border-charcoal-600 focus:bg-white dark:focus:bg-charcoal-800 focus:border-institutional-500 dark:focus:border-sky-400 focus:ring-4 focus:ring-institutional-500/10 dark:focus:ring-sky-400/15'
  }`;

export const JobApplicationModal = ({ job, isOpen, onClose, onSubmitted }) => {
  const { user } = useAuth();
  const [form, setForm] = useState(INITIAL_STATE);
  const [step, setStep] = useState(1); // 1 = Your Details, 2 = Profile & Pitch
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const scrollPaneRef = useRef(null);

  // Reset form cleanly when modal opens for a role
  useEffect(() => {
    if (!isOpen) return;
    setStep(1);
    setFieldErrors({});
    setSubmitError('');
    setReceipt(null);
    setCopiedRef(false);
    setForm({
      ...INITIAL_STATE,
      full_name: user?.full_name || '',
      email: user?.email || '',
      phone: user?.profile?.phone_number || '',
    });
  }, [isOpen, job?.id, user?.full_name, user?.email, user?.profile?.phone_number]);

  // Body scroll lock while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  // Escape key handler (disabled while submitting)
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, submitting, onClose]);

  // Scroll right pane back to top when switching steps or showing receipt
  useEffect(() => {
    if (scrollPaneRef.current) {
      scrollPaneRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [step, receipt]);

  // Live completion progress across the 5 required fields
  const completionPct = useMemo(() => {
    let done = 0;
    if (form.full_name.trim().length >= 2) done += 1;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) done += 1;
    if (form.phone.replace(/\D/g, '').length >= 10) done += 1;
    if (form.city.trim().length >= 2) done += 1;
    if (form.motivation.trim().length >= 10) done += 1;
    return Math.round((done / 5) * 100);
  }, [form]);

  if (!isOpen || !job) return null;

  const setValue = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError('');
  };

  const setField = (key) => (e) => setValue(key, e.target.value);

  const validateStep1 = () => {
    const errs = {};
    if (form.full_name.trim().length < 2) {
      errs.full_name = 'Enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errs.email = 'Enter a valid email address.';
    }
    const digits = form.phone.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 15) {
      errs.phone = 'Enter a valid 10–15 digit phone or WhatsApp number.';
    }
    if (form.city.trim().length < 2) {
      errs.city = 'Enter your current city.';
    }
    if (!form.current_status.trim()) {
      errs.current_status = 'Select your current status.';
    }
    return errs;
  };

  const validateStep2 = () => {
    const errs = {};
    const li = normalizeUrl(form.linkedin_url);
    if (!li.ok) {
      errs.linkedin_url = 'Enter a valid URL (e.g. linkedin.com/in/yourname).';
    }
    const res = normalizeUrl(form.resume_url);
    if (!res.ok) {
      errs.resume_url = 'Enter a valid shareable link (e.g. Google Drive or PDF URL).';
    }
    if (form.motivation.trim().length < 10) {
      errs.motivation = 'Please write at least 10 characters about why you are a great fit.';
    } else if (form.motivation.trim().length > 2000) {
      errs.motivation = 'Please keep your response under 2,000 characters.';
    }
    return { errs, linkedin: li.value, resume: res.value };
  };

  const handleNext = () => {
    const errs = validateStep1();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setSubmitError('');
    setStep(2);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (step === 1) {
      handleNext();
      return;
    }

    const step1Errs = validateStep1();
    if (Object.keys(step1Errs).length > 0) {
      setFieldErrors(step1Errs);
      setStep(1);
      return;
    }

    const { errs: step2Errs, linkedin, resume } = validateStep2();
    if (Object.keys(step2Errs).length > 0) {
      setFieldErrors(step2Errs);
      return;
    }

    setSubmitting(true);
    try {
      const data = await api.careers.apply(job.id, {
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        current_status: form.current_status.trim() || 'Student',
        availability: form.availability.trim() || 'Immediate',
        linkedin_url: linkedin,
        resume_url: resume,
        motivation: form.motivation.trim(),
      });
      setReceipt(data);
      onSubmitted?.(data);
    } catch (err) {
      setSubmitError(err?.message || 'Could not submit your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyRef = async () => {
    if (!receipt?.application_number) return;
    try {
      await navigator.clipboard.writeText(receipt.application_number);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    } catch {
      // Clipboard API unavailable; silently ignore
    }
  };

  const motivationLen = form.motivation.trim().length;
  const step1Complete =
    form.full_name.trim().length >= 2 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) &&
    form.phone.replace(/\D/g, '').length >= 10 &&
    form.city.trim().length >= 2;

  return createPortal(
    <div
      className="fixed inset-0 z-[1100] flex items-end sm:items-center justify-center p-0 sm:p-5 bg-charcoal-950/65 backdrop-blur-md animate-fade-in"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="apply-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-4xl max-h-[94vh] flex flex-col lg:flex-row overflow-hidden rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-charcoal-900 border border-charcoal-200/80 dark:border-white/10 shadow-[0_32px_90px_-20px_rgba(11,28,51,0.45)] dark:shadow-[0_32px_90px_-20px_rgba(0,0,0,0.85)] animate-slide-up"
      >
        {/* ── Left Brand & Role Context Rail (Desktop) ── */}
        <aside className="hidden lg:flex lg:w-[37%] shrink-0 flex-col justify-between relative overflow-hidden p-8 bg-gradient-to-br from-institutional-950 via-institutional-900 to-charcoal-950 text-white">
          {/* Decorative blueprint mesh & glow orbs */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30 bg-blueprint-pattern"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -top-20 -right-16 w-60 h-60 rounded-full bg-sky-400/20 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-indigo-500/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative space-y-6">
            {/* Brand pill */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-md text-[11px] font-bold tracking-wide text-sky-200">
              <SparklesIcon size={12} className="text-sky-300" />
              <span>PrepMagnet Careers</span>
            </div>

            {/* Role title & meta */}
            <div className="space-y-3">
              <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider text-sky-300">
                {job.department}
              </span>
              <h2
                id="apply-modal-title"
                className="text-xl font-black leading-snug tracking-tight text-white"
              >
                {job.title}
              </h2>
              <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-semibold text-institutional-100">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10">
                  <BuildingIcon size={11} className="text-sky-300" />
                  {formatEnumLabel(job.work_mode)}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10">
                  <MapPinIcon size={11} className="text-sky-300" />
                  {job.location}
                </span>
                {job.duration && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 border border-white/10">
                    <ClockIcon size={11} className="text-sky-300" />
                    {job.duration}
                  </span>
                )}
              </div>
            </div>

            {/* Live step tracker */}
            <div className="space-y-4 pt-4 border-t border-white/10">
              {[
                {
                  num: 1,
                  title: 'Personal Details',
                  sub: 'Contact info & current status',
                  done: receipt ? true : step > 1 || step1Complete,
                  active: !receipt && step === 1,
                },
                {
                  num: 2,
                  title: 'Profile & Motivation',
                  sub: 'Links, availability & short pitch',
                  done: Boolean(receipt),
                  active: !receipt && step === 2,
                },
              ].map((s) => (
                <div key={s.num} className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-extrabold border transition-all duration-300 ${
                      s.done
                        ? 'bg-emerald-500 text-white border-emerald-400 shadow-[0_6px_18px_-4px_rgba(16,185,129,0.55)]'
                        : s.active
                          ? 'bg-gradient-to-br from-sky-400 to-institutional-500 text-white border-sky-300/60 shadow-[0_6px_18px_-4px_rgba(56,189,248,0.5)]'
                          : 'bg-white/5 text-institutional-300 border-white/15'
                    }`}
                  >
                    {s.done ? <CheckIcon size={14} /> : `0${s.num}`}
                  </div>
                  <div className="pt-0.5">
                    <p
                      className={`text-sm font-bold leading-tight ${
                        s.active || s.done ? 'text-white' : 'text-institutional-300'
                      }`}
                    >
                      {s.title}
                    </p>
                    <p className="text-[11.5px] text-institutional-300/90 mt-0.5">{s.sub}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Completion bar */}
            {!receipt && (
              <div className="space-y-1.5 pt-2">
                <div className="flex items-center justify-between text-[11px] font-bold text-institutional-200">
                  <span>Application Progress</span>
                  <span className="font-mono text-sky-300">{completionPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-institutional-400 to-emerald-400 transition-all duration-500 ease-out"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Trust footer */}
          <div className="relative pt-6 mt-6 border-t border-white/10 space-y-2 text-[11.5px] text-institutional-200">
            <div className="flex items-center gap-2">
              <CheckCircleIcon size={13} className="text-emerald-400 shrink-0" />
              <span>Takes under 2 minutes to complete</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircleIcon size={13} className="text-emerald-400 shrink-0" />
              <span>Instant reference ID upon submission</span>
            </div>
            <div className="flex items-center gap-2">
              <LockIcon size={13} className="text-sky-300 shrink-0" />
              <span>Shared solely with PrepMagnet hiring team</span>
            </div>
          </div>
        </aside>

        {/* ── Right Form / Receipt Panel ── */}
        <div className="flex-1 flex flex-col min-h-0 max-h-[94vh] bg-white dark:bg-charcoal-900">
          {/* Mobile compact institutional header */}
          <div className="lg:hidden relative overflow-hidden px-5 pt-4 pb-4 bg-gradient-to-r from-institutional-950 via-institutional-900 to-institutional-800 text-white shrink-0">
            <div
              className="pointer-events-none absolute -top-12 -right-8 w-36 h-36 rounded-full bg-sky-400/20 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                  <SparklesIcon size={11} />
                  {job.department}
                </span>
                <h2 className="text-base font-black leading-snug text-white truncate mt-0.5">
                  {job.title}
                </h2>
                <p className="text-[11px] text-institutional-200 mt-0.5">
                  {formatEnumLabel(job.work_mode)} • {job.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!submitting) onClose();
                }}
                aria-label="Close application modal"
                className="w-8 h-8 rounded-full flex items-center justify-center bg-white/10 hover:bg-white/20 border border-white/15 text-white shrink-0 cursor-pointer transition-colors"
              >
                <XIcon size={16} />
              </button>
            </div>
            {!receipt && (
              <div className="relative mt-3 flex items-center gap-2">
                <div className="flex-1 h-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-300 to-emerald-400 transition-all duration-500"
                    style={{ width: `${completionPct}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono font-bold text-sky-200 shrink-0">
                  Step {step}/2
                </span>
              </div>
            )}
          </div>

          {/* Desktop top header bar */}
          <div className="hidden lg:flex items-center justify-between px-8 pt-6 pb-4 border-b border-charcoal-150 dark:border-charcoal-800 shrink-0">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-institutional-600 dark:text-sky-400">
                {receipt ? 'Confirmation' : `Step ${step} of 2`}
              </p>
              <h3 className="text-lg font-black text-charcoal-950 dark:text-white tracking-tight">
                {receipt
                  ? 'Application Submitted'
                  : step === 1
                    ? 'Tell us about yourself'
                    : 'Share your profile & pitch'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                if (!submitting) onClose();
              }}
              aria-label="Close application modal"
              className="w-9 h-9 rounded-full flex items-center justify-center bg-charcoal-100 hover:bg-charcoal-200 dark:bg-charcoal-800 dark:hover:bg-charcoal-700 text-charcoal-600 dark:text-charcoal-300 transition-colors cursor-pointer"
            >
              <XIcon size={18} />
            </button>
          </div>

          {/* Scrollable body */}
          <div ref={scrollPaneRef} className="flex-1 overflow-y-auto px-5 sm:px-8 py-5 sm:py-6">
            {receipt ? (
              <div className="py-4 sm:py-6 text-center space-y-6 animate-fade-in">
                <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
                  <span
                    className="absolute inset-0 rounded-full bg-emerald-400/25 animate-pulse-ring"
                    aria-hidden="true"
                  />
                  <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30">
                    <CheckCircleIcon size={34} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-xl sm:text-2xl font-black text-charcoal-950 dark:text-white tracking-tight">
                    Application Received!
                  </h4>
                  <p className="text-sm text-charcoal-600 dark:text-charcoal-300 max-w-md mx-auto leading-relaxed">
                    Thank you, <strong className="text-charcoal-900 dark:text-white">{receipt.full_name}</strong>. We have saved your application for{' '}
                    <strong className="text-charcoal-900 dark:text-white">{receipt.job_title}</strong> and sent it to our hiring team.
                  </p>
                </div>

                {/* Reference ID Card with copy button */}
                <div className="max-w-sm mx-auto rounded-2xl p-4 bg-institutional-50 dark:bg-institutional-950/60 border border-institutional-200 dark:border-institutional-800 flex items-center justify-between gap-3">
                  <div className="text-left">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-institutional-600 dark:text-sky-400 block">
                      Reference ID
                    </span>
                    <span className="font-mono font-black text-lg text-institutional-900 dark:text-white tracking-wide">
                      {receipt.application_number}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyRef}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-charcoal-800 border border-institutional-200 dark:border-institutional-700 text-xs font-bold text-institutional-700 dark:text-sky-300 hover:bg-institutional-100 dark:hover:bg-charcoal-700 transition-colors cursor-pointer"
                  >
                    {copiedRef ? <CheckIcon size={13} className="text-emerald-500" /> : <CopyGlyph size={13} />}
                    <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                {/* Mini Next Steps */}
                <div className="max-w-md mx-auto rounded-2xl p-4 bg-charcoal-50 dark:bg-charcoal-800/50 border border-charcoal-150 dark:border-charcoal-800 text-left space-y-2.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-charcoal-500 dark:text-charcoal-400">
                    What happens next
                  </p>
                  <div className="flex items-start gap-2.5 text-xs text-charcoal-700 dark:text-charcoal-300">
                    <span className="w-5 h-5 rounded-full bg-institutional-100 dark:bg-institutional-900 text-institutional-700 dark:text-sky-300 font-extrabold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>Our team reviews your profile and short pitch.</span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs text-charcoal-700 dark:text-charcoal-300">
                    <span className="w-5 h-5 rounded-full bg-institutional-100 dark:bg-institutional-900 text-institutional-700 dark:text-sky-300 font-extrabold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Shortlisted candidates receive an update on{' '}
                      <strong className="text-charcoal-900 dark:text-white">{receipt.email}</strong> or WhatsApp.
                    </span>
                  </div>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full sm:w-auto px-8 py-3 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-sm font-extrabold shadow-lg shadow-institutional-600/25 transition-all cursor-pointer"
                  >
                    Back to Careers
                  </button>
                </div>
              </div>
            ) : (
              <form id="career-apply-form" onSubmit={handleSubmit} noValidate className="space-y-5">
                {submitError && (
                  <div
                    role="alert"
                    className="rounded-xl px-4 py-3 text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-700/50 text-rose-700 dark:text-rose-200 flex items-start gap-2.5"
                  >
                    <AlertTriangleIcon size={15} className="shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {step === 1 ? (
                  <div className="space-y-4 animate-fade-in">
                    <div className="lg:hidden">
                      <h3 className="text-base font-black text-charcoal-950 dark:text-white">
                        Tell us about yourself
                      </h3>
                      <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
                        Basic details so our team can reach you.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldShell
                        label="Full Name"
                        required
                        error={fieldErrors.full_name}
                      >
                        <div className="relative">
                          <UserIcon
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none"
                          />
                          <input
                            type="text"
                            autoComplete="name"
                            value={form.full_name}
                            onChange={setField('full_name')}
                            placeholder="e.g. Aarav Sharma"
                            className={inputClass(Boolean(fieldErrors.full_name), true)}
                          />
                        </div>
                      </FieldShell>

                      <FieldShell
                        label="Email Address"
                        required
                        error={fieldErrors.email}
                      >
                        <div className="relative">
                          <MailIcon
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none"
                          />
                          <input
                            type="email"
                            autoComplete="email"
                            value={form.email}
                            onChange={setField('email')}
                            placeholder="you@example.com"
                            className={inputClass(Boolean(fieldErrors.email), true)}
                          />
                        </div>
                      </FieldShell>

                      <FieldShell
                        label="Phone / WhatsApp"
                        required
                        error={fieldErrors.phone}
                      >
                        <div className="relative">
                          <PhoneIcon
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none"
                          />
                          <input
                            type="tel"
                            autoComplete="tel"
                            value={form.phone}
                            onChange={setField('phone')}
                            placeholder="+91 98765 43210"
                            className={inputClass(Boolean(fieldErrors.phone), true)}
                          />
                        </div>
                      </FieldShell>

                      <FieldShell
                        label="City"
                        required
                        error={fieldErrors.city}
                      >
                        <div className="relative">
                          <MapPinIcon
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none"
                          />
                          <input
                            type="text"
                            autoComplete="address-level2"
                            value={form.city}
                            onChange={setField('city')}
                            placeholder="e.g. Jaipur, Delhi, Mumbai"
                            className={inputClass(Boolean(fieldErrors.city), true)}
                          />
                        </div>
                      </FieldShell>
                    </div>

                    <FieldShell
                      label="Current Status"
                      required
                      error={fieldErrors.current_status}
                    >
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                        {STATUS_OPTIONS.map((opt) => {
                          const active = form.current_status === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setValue('current_status', opt)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'bg-institutional-600 text-white border-institutional-600 shadow-md shadow-institutional-600/20'
                                  : 'bg-charcoal-50 dark:bg-charcoal-800/70 text-charcoal-700 dark:text-charcoal-300 border-charcoal-200 dark:border-charcoal-700 hover:border-institutional-400 dark:hover:border-sky-500/50 hover:text-institutional-700 dark:hover:text-sky-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </FieldShell>
                  </div>
                ) : (
                  <div className="space-y-4 animate-fade-in">
                    {/* Compact applicant recap */}
                    <div className="flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 bg-institutional-50/80 dark:bg-institutional-950/50 border border-institutional-150 dark:border-institutional-800/80">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-institutional-600 dark:text-sky-400 uppercase tracking-wider">
                          Applying as
                        </p>
                        <p className="text-xs font-bold text-charcoal-900 dark:text-white truncate">
                          {form.full_name} • {form.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-[11.5px] font-extrabold text-institutional-700 dark:text-sky-300 hover:underline shrink-0 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>

                    <FieldShell label="Availability">
                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
                        {AVAILABILITY_OPTIONS.map((opt) => {
                          const active = form.availability === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => setValue('availability', opt)}
                              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                                active
                                  ? 'bg-institutional-600 text-white border-institutional-600 shadow-md shadow-institutional-600/20'
                                  : 'bg-charcoal-50 dark:bg-charcoal-800/70 text-charcoal-700 dark:text-charcoal-300 border-charcoal-200 dark:border-charcoal-700 hover:border-institutional-400 dark:hover:border-sky-500/50 hover:text-institutional-700 dark:hover:text-sky-300'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    </FieldShell>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <FieldShell
                        label="LinkedIn Profile"
                        optional
                        error={fieldErrors.linkedin_url}
                      >
                        <div className="relative">
                          <LinkedinIcon
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none"
                          />
                          <input
                            type="text"
                            inputMode="url"
                            value={form.linkedin_url}
                            onChange={setField('linkedin_url')}
                            placeholder="linkedin.com/in/yourname"
                            className={inputClass(Boolean(fieldErrors.linkedin_url), true)}
                          />
                        </div>
                      </FieldShell>

                      <FieldShell
                        label="Resume Link"
                        optional
                        error={fieldErrors.resume_url}
                      >
                        <div className="relative">
                          <FileTextIcon
                            size={15}
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400 pointer-events-none"
                          />
                          <input
                            type="text"
                            inputMode="url"
                            value={form.resume_url}
                            onChange={setField('resume_url')}
                            placeholder="Google Drive / PDF link"
                            className={inputClass(Boolean(fieldErrors.resume_url), true)}
                          />
                        </div>
                      </FieldShell>
                    </div>

                    <FieldShell
                      label="Why do you want to join PrepMagnet?"
                      required
                      error={fieldErrors.motivation}
                      hint={
                        <span
                          className={
                            motivationLen >= 10
                              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                              : 'text-charcoal-400'
                          }
                        >
                          {motivationLen}/2000
                        </span>
                      }
                    >
                      <textarea
                        rows={4}
                        maxLength={2000}
                        value={form.motivation}
                        onChange={setField('motivation')}
                        placeholder="Highlight your communication strengths, interest in automation/growth, or anything that makes you stand out..."
                        className={`${inputClass(Boolean(fieldErrors.motivation), false)} resize-none leading-relaxed`}
                      />
                    </FieldShell>
                  </div>
                )}
              </form>
            )}
          </div>

          {/* Sticky Footer Actions */}
          {!receipt && (
            <div className="px-5 sm:px-8 py-4 border-t border-charcoal-150 dark:border-charcoal-800 bg-charcoal-50/70 dark:bg-charcoal-900/90 flex items-center justify-between gap-3 shrink-0">
              {step === 1 ? (
                <>
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-5 py-2.5 rounded-full text-xs font-bold text-charcoal-600 dark:text-charcoal-300 hover:bg-charcoal-200/70 dark:hover:bg-charcoal-800 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-sm font-extrabold shadow-lg shadow-institutional-600/25 hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    <span>Continue</span>
                    <ArrowRightIcon size={15} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => {
                      setFieldErrors({});
                      setSubmitError('');
                      setStep(1);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-charcoal-700 dark:text-charcoal-200 hover:bg-charcoal-200/70 dark:hover:bg-charcoal-800 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <ArrowLeftIcon size={14} />
                    <span>Back</span>
                  </button>
                  <button
                    type="submit"
                    form="career-apply-form"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-gradient-to-r from-institutional-600 to-institutional-700 hover:from-institutional-700 hover:to-institutional-800 text-white text-sm font-extrabold shadow-lg shadow-institutional-600/25 hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0 transition-all cursor-pointer"
                  >
                    <SendIcon size={15} />
                    <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
