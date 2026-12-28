import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  CheckCircleIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  SendIcon,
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

const GLASS_INPUT =
  'w-full px-3.5 py-3 sm:py-2.5 rounded-2xl border border-white/85 dark:border-white/15 bg-white/60 dark:bg-white/[0.06] backdrop-blur-xl text-base sm:text-sm font-medium text-charcoal-900 dark:text-white placeholder:text-charcoal-400 dark:placeholder:text-charcoal-500 focus:outline-none focus:bg-white/90 dark:focus:bg-white/[0.1] focus:border-institutional-500/70 focus:shadow-[0_0_0_4px_rgba(37,99,235,0.12)] transition-all';

export const JobApplicationModal = ({ job, isOpen, onClose, onSubmitted }) => {
  const { user } = useAuth();
  const [form, setForm] = useState(INITIAL_STATE);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setReceipt(null);
    setForm({
      ...INITIAL_STATE,
      full_name: user?.full_name || '',
      email: user?.email || '',
    });
  }, [isOpen, job?.id, user?.full_name, user?.email]);

  if (!isOpen || !job) return null;

  const setField = (key) => (e) => {
    setForm((prev) => ({ ...prev, [key]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.full_name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.phone.replace(/\D/g, '').length < 10) {
      setError('Please enter a valid phone number (at least 10 digits).');
      return;
    }
    if (form.city.trim().length < 2) {
      setError('Please enter your current city.');
      return;
    }
    if (form.motivation.trim().length < 10) {
      setError('Please write a short note (at least 10 characters) on why you are a good fit.');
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
        linkedin_url: form.linkedin_url.trim() || null,
        resume_url: form.resume_url.trim() || null,
        motivation: form.motivation.trim(),
      });
      setReceipt(data);
      onSubmitted?.(data);
    } catch (err) {
      setError(err?.message || 'Could not submit your application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-charcoal-950/60 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Apply for ${job.title}`}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full sm:max-w-xl max-h-[92vh] overflow-y-auto backdrop-blur-2xl bg-white/80 dark:bg-charcoal-900/75 border border-white/85 dark:border-white/15 rounded-t-[28px] sm:rounded-[32px] shadow-[0_32px_90px_-24px_rgba(15,23,42,0.35)] dark:shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)] p-5 sm:p-8 space-y-5"
      >
        {/* Top specular highlight */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white dark:via-sky-300/35 to-transparent"
          aria-hidden="true"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-charcoal-900/10 dark:border-white/10">
          <div className="min-w-0">
            <span className="inline-block text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-institutional-500/12 text-institutional-700 dark:text-sky-300 border border-institutional-500/25 mb-1.5">
              Submit Application
            </span>
            <h2 className="text-lg sm:text-xl font-black text-charcoal-950 dark:text-white leading-snug">
              {job.title}
            </h2>
            <p className="text-xs text-charcoal-500 dark:text-charcoal-400 mt-0.5">
              {job.department} • {job.location}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application modal"
            className="w-9 h-9 rounded-full flex items-center justify-center bg-white/70 dark:bg-white/[0.08] border border-white/80 dark:border-white/12 text-charcoal-600 dark:text-charcoal-300 hover:bg-white dark:hover:bg-white/[0.15] shrink-0 cursor-pointer"
          >
            <XIcon size={18} />
          </button>
        </div>

        {receipt ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/30">
              <CheckCircleIcon size={36} />
            </div>
            <div>
              <h3 className="text-xl font-black text-charcoal-950 dark:text-white">
                Application Received
              </h3>
              <p className="text-sm text-charcoal-600 dark:text-charcoal-300 mt-1.5 max-w-sm mx-auto">
                Thank you, <strong>{receipt.full_name}</strong>. Our team will review your profile
                and reach out shortly.
              </p>
            </div>
            <div className="inline-flex flex-col items-center px-6 py-3 rounded-2xl bg-white/70 dark:bg-white/[0.07] border border-white/85 dark:border-white/15">
              <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-500 dark:text-charcoal-400">
                Reference ID
              </span>
              <span className="font-mono font-black text-lg text-institutional-700 dark:text-sky-300">
                {receipt.application_number}
              </span>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-sm font-extrabold shadow-md cursor-pointer"
              >
                Back to Careers
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-2xl px-4 py-3 text-xs font-semibold bg-rose-50/85 dark:bg-rose-950/50 border border-rose-300/80 dark:border-rose-600/40 text-rose-700 dark:text-rose-200">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200 flex items-center gap-1.5">
                  <UserIcon size={13} className="text-institutional-600 dark:text-sky-400" />
                  Full Name <span className="text-institutional-600 dark:text-sky-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={setField('full_name')}
                  placeholder="Your full name"
                  className={GLASS_INPUT}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200 flex items-center gap-1.5">
                  <MailIcon size={13} className="text-institutional-600 dark:text-sky-400" />
                  Email Address <span className="text-institutional-600 dark:text-sky-400">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={setField('email')}
                  placeholder="you@example.com"
                  className={GLASS_INPUT}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200 flex items-center gap-1.5">
                  <PhoneIcon size={13} className="text-institutional-600 dark:text-sky-400" />
                  Phone / WhatsApp <span className="text-institutional-600 dark:text-sky-400">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={setField('phone')}
                  placeholder="+91 98765 43210"
                  className={GLASS_INPUT}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200 flex items-center gap-1.5">
                  <MapPinIcon size={13} className="text-institutional-600 dark:text-sky-400" />
                  City <span className="text-institutional-600 dark:text-sky-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.city}
                  onChange={setField('city')}
                  placeholder="e.g. Jaipur, Mumbai, Delhi"
                  className={GLASS_INPUT}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200">
                  Current Status <span className="text-institutional-600 dark:text-sky-400">*</span>
                </label>
                <select
                  value={form.current_status}
                  onChange={setField('current_status')}
                  className={GLASS_INPUT}
                >
                  <option value="Student" className="bg-white dark:bg-charcoal-900">Student</option>
                  <option value="Graduate" className="bg-white dark:bg-charcoal-900">Graduate</option>
                  <option value="Fresher" className="bg-white dark:bg-charcoal-900">Fresher</option>
                  <option value="Working Professional" className="bg-white dark:bg-charcoal-900">Working Professional</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200">
                  Availability
                </label>
                <select
                  value={form.availability}
                  onChange={setField('availability')}
                  className={GLASS_INPUT}
                >
                  <option value="Immediate" className="bg-white dark:bg-charcoal-900">Immediate</option>
                  <option value="Within 1 week" className="bg-white dark:bg-charcoal-900">Within 1 week</option>
                  <option value="Within 2 weeks" className="bg-white dark:bg-charcoal-900">Within 2 weeks</option>
                  <option value="Next month" className="bg-white dark:bg-charcoal-900">Next month</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200">
                  LinkedIn Profile <span className="text-charcoal-400 font-medium">(Optional)</span>
                </label>
                <input
                  type="url"
                  value={form.linkedin_url}
                  onChange={setField('linkedin_url')}
                  placeholder="https://linkedin.com/in/..."
                  className={GLASS_INPUT}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200">
                  Resume Link <span className="text-charcoal-400 font-medium">(Optional)</span>
                </label>
                <input
                  type="url"
                  value={form.resume_url}
                  onChange={setField('resume_url')}
                  placeholder="Google Drive / PDF URL"
                  className={GLASS_INPUT}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-charcoal-800 dark:text-charcoal-200">
                Why do you want to join PrepMagnet? <span className="text-institutional-600 dark:text-sky-400">*</span>
              </label>
              <textarea
                rows={3}
                required
                value={form.motivation}
                onChange={setField('motivation')}
                placeholder="Tell us about your communication strengths, interest in growth/automation, or relevant experience..."
                className={`${GLASS_INPUT} resize-none`}
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-full bg-white/70 dark:bg-white/[0.08] border border-white/85 dark:border-white/15 text-xs font-bold text-charcoal-700 dark:text-charcoal-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 sm:py-2.5 rounded-full bg-institutional-600 hover:bg-institutional-700 text-white text-sm font-extrabold shadow-lg shadow-institutional-600/25 disabled:opacity-60 cursor-pointer"
              >
                <SendIcon size={15} />
                <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};
