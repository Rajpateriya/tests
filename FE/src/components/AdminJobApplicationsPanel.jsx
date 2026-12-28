import React, { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { api } from '../services/api';
import {
  CheckCircleIcon,
  ChevronDownIcon,
  EyeIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
  RefreshCwIcon,
  SearchIcon,
  UserCheckIcon,
  XIcon,
} from './Icons';

const STATUS_META = {
  NEW: {
    label: 'New',
    cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
  },
  SHORTLISTED: {
    label: 'Shortlisted',
    cls: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  },
  INTERVIEW: {
    label: 'Interview',
    cls: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  },
  SELECTED: {
    label: 'Selected',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  REJECTED: {
    label: 'Rejected',
    cls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  },
};

const ALL_STATUSES = ['NEW', 'SHORTLISTED', 'INTERVIEW', 'SELECTED', 'REJECTED'];

export const AdminJobApplicationsPanel = ({ onToast }) => {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    new: 0,
    shortlisted: 0,
    interview: 0,
    selected: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters
  const [selectedJobId, setSelectedJobId] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [search, setSearch] = useState('');

  // Detail & status update modal
  const [activeApp, setActiveApp] = useState(null);
  const [editStatus, setEditStatus] = useState('NEW');
  const [editNote, setEditNote] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(
    async ({ jobId = selectedJobId, status = selectedStatus, q = search } = {}) => {
      setLoading(true);
      setError('');
      try {
        const [jobsRes, appsRes] = await Promise.all([
          api.careers.adminListJobs(),
          api.careers.adminListApplications({
            job_id: jobId,
            status,
            search: q,
          }),
        ]);
        setJobs(jobsRes || []);
        setApplications(appsRes?.items || []);
        setStats(
          appsRes?.stats || {
            total: 0,
            new: 0,
            shortlisted: 0,
            interview: 0,
            selected: 0,
            rejected: 0,
          }
        );
      } catch (err) {
        const msg = err?.message || 'Could not load job applications (admin access required).';
        setError(msg);
        onToast?.('error', msg);
      } finally {
        setLoading(false);
      }
    },
    [selectedJobId, selectedStatus, search, onToast]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData({ jobId: selectedJobId, status: selectedStatus, q: search });
    }, 200);
    return () => clearTimeout(timer);
  }, [selectedJobId, selectedStatus, search, loadData]);

  const openDetail = (app) => {
    setActiveApp(app);
    setEditStatus(app.status || 'NEW');
    setEditNote(app.admin_note || '');
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!activeApp) return;
    setSaving(true);
    try {
      const updated = await api.careers.adminUpdateApplicationStatus(activeApp.id, {
        status: editStatus,
        admin_note: editNote.trim() || null,
      });
      setActiveApp(updated);
      onToast?.('success', `${updated.application_number} marked ${updated.status}`);
      await loadData();
    } catch (err) {
      onToast?.('error', err?.message || 'Failed to update application status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-charcoal-900 border border-charcoal-200 dark:border-charcoal-800 rounded-3xl p-5 sm:p-6 shadow-card space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-charcoal-150 dark:border-charcoal-800">
        <div>
          <div className="flex items-center gap-2">
            <UserCheckIcon size={18} className="text-institutional-600 dark:text-institutional-400" />
            <h2 className="text-base sm:text-lg font-extrabold text-charcoal-950 dark:text-white">
              Careers & Job Applications
            </h2>
            <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
              Admin Only
            </span>
          </div>
          <p className="text-xs text-charcoal-500 dark:text-charcoal-400 mt-0.5">
            Filter by job opening, inspect candidate responses, and track hiring statuses.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadData()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-charcoal-200 dark:border-charcoal-700 bg-charcoal-50 dark:bg-charcoal-800 hover:bg-charcoal-100 dark:hover:bg-charcoal-750 text-xs font-bold text-charcoal-800 dark:text-white cursor-pointer disabled:opacity-60 shrink-0"
        >
          <RefreshCwIcon size={14} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Pipeline KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
        {[
          { key: 'total', label: 'Total', value: stats.total ?? 0, filter: '' },
          { key: 'new', label: 'New', value: stats.new ?? 0, filter: 'NEW' },
          { key: 'shortlisted', label: 'Shortlisted', value: stats.shortlisted ?? 0, filter: 'SHORTLISTED' },
          { key: 'interview', label: 'Interview', value: stats.interview ?? 0, filter: 'INTERVIEW' },
          { key: 'selected', label: 'Selected', value: stats.selected ?? 0, filter: 'SELECTED' },
          { key: 'rejected', label: 'Rejected', value: stats.rejected ?? 0, filter: 'REJECTED' },
        ].map((card) => {
          const isActive = selectedStatus === card.filter;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setSelectedStatus(card.filter)}
              className={`rounded-2xl p-3 text-left border transition-all cursor-pointer ${
                isActive
                  ? 'bg-institutional-600 text-white border-institutional-600 shadow-sm'
                  : 'bg-charcoal-50/70 dark:bg-charcoal-800/60 border-charcoal-200/80 dark:border-charcoal-700/80 hover:border-institutional-400'
              }`}
            >
              <span
                className={`text-[10px] font-extrabold uppercase tracking-wider block ${
                  isActive ? 'text-institutional-100' : 'text-charcoal-500 dark:text-charcoal-400'
                }`}
              >
                {card.label}
              </span>
              <span
                className={`font-mono font-black text-xl block mt-0.5 ${
                  isActive ? 'text-white' : 'text-charcoal-950 dark:text-white'
                }`}
              >
                {card.value}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filters Row: Job Filter, Status Filter, Search */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="relative">
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            aria-label="Filter by job opening"
            className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-charcoal-200 dark:border-charcoal-700 bg-charcoal-50 dark:bg-charcoal-800 text-xs font-bold text-charcoal-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-institutional-500 cursor-pointer"
          >
            <option value="">All Job Openings ({jobs.length})</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title} ({job.applications_count || 0})
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400">
            <ChevronDownIcon size={15} />
          </span>
        </div>

        <div className="relative">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Filter by application status"
            className="w-full appearance-none pl-3.5 pr-9 py-2.5 rounded-xl border border-charcoal-200 dark:border-charcoal-700 bg-charcoal-50 dark:bg-charcoal-800 text-xs font-bold text-charcoal-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-institutional-500 cursor-pointer"
          >
            <option value="">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {STATUS_META[st].label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400">
            <ChevronDownIcon size={15} />
          </span>
        </div>

        <div className="relative sm:col-span-2 lg:col-span-1">
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal-400">
            <SearchIcon size={15} />
          </span>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, city, APP ID..."
            aria-label="Search job applications"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-charcoal-200 dark:border-charcoal-700 bg-charcoal-50 dark:bg-charcoal-800 text-xs font-medium text-charcoal-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-institutional-500"
          />
        </div>
      </div>

      {error && (
        <div className="rounded-xl px-4 py-3 text-xs font-semibold bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Results */}
      {loading && applications.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-20 rounded-2xl bg-charcoal-100 dark:bg-charcoal-800/70 animate-pulse"
            />
          ))}
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-2xl p-10 text-center border border-dashed border-charcoal-300 dark:border-charcoal-700 space-y-2">
          <UserCheckIcon size={32} className="mx-auto text-charcoal-400" />
          <h3 className="text-sm font-extrabold text-charcoal-900 dark:text-white">
            No applications match the current filters
          </h3>
          <p className="text-xs text-charcoal-500 dark:text-charcoal-400">
            Once candidates apply from <code className="font-mono">/careers</code>, their profiles and responses appear here.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="md:hidden space-y-3">
            {applications.map((app) => {
              const st = STATUS_META[app.status] || STATUS_META.NEW;
              return (
                <article
                  key={app.id}
                  className="rounded-2xl p-4 bg-charcoal-50/70 dark:bg-charcoal-800/50 border border-charcoal-200/80 dark:border-charcoal-700/80 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-bold text-charcoal-400">
                        {app.application_number}
                      </span>
                      <h3 className="text-sm font-extrabold text-charcoal-950 dark:text-white truncate">
                        {app.full_name}
                      </h3>
                      <p className="text-xs text-institutional-700 dark:text-sky-300 font-semibold truncate">
                        {app.job_title}
                      </p>
                    </div>
                    <span className={`shrink-0 text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${st.cls}`}>
                      {st.label}
                    </span>
                  </div>

                  <div className="text-xs text-charcoal-600 dark:text-charcoal-300 space-y-1">
                    <div className="truncate">{app.email}</div>
                    <div className="font-mono">{app.phone} • {app.city}</div>
                    <p className="text-charcoal-500 dark:text-charcoal-400 line-clamp-2 pt-1">
                      “{app.motivation}”
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDetail(app)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-institutional-600 hover:bg-institutional-700 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <EyeIcon size={14} />
                    <span>View Full Response</span>
                  </button>
                </article>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-2xl border border-charcoal-200 dark:border-charcoal-800">
            <table className="w-full text-left text-xs min-w-[820px]">
              <thead className="bg-charcoal-50 dark:bg-charcoal-800/80 text-[10px] font-extrabold uppercase tracking-wider text-charcoal-500 dark:text-charcoal-400">
                <tr>
                  <th className="px-4 py-3">Applicant</th>
                  <th className="px-4 py-3">Job Role</th>
                  <th className="px-4 py-3">Contact & City</th>
                  <th className="px-4 py-3">Profile / Links</th>
                  <th className="px-4 py-3">Response Preview</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-150 dark:divide-charcoal-800">
                {applications.map((app) => {
                  const st = STATUS_META[app.status] || STATUS_META.NEW;
                  return (
                    <tr
                      key={app.id}
                      className="hover:bg-charcoal-50/70 dark:hover:bg-charcoal-800/40 transition-colors"
                    >
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-extrabold text-charcoal-950 dark:text-white">
                          {app.full_name}
                        </div>
                        <div className="font-mono text-[10px] text-charcoal-400 mt-0.5">
                          {app.application_number} • {app.current_status}
                        </div>
                        <div className="text-[10px] text-charcoal-400 mt-0.5">
                          {new Date(app.created_at).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top max-w-[180px]">
                        <div className="font-bold text-charcoal-800 dark:text-charcoal-100 line-clamp-2">
                          {app.job_title}
                        </div>
                        <div className="text-[10px] text-institutional-600 dark:text-sky-400 font-semibold mt-0.5">
                          {app.department}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="text-charcoal-800 dark:text-charcoal-200">{app.email}</div>
                        <div className="font-mono text-[11px] text-charcoal-600 dark:text-charcoal-400 mt-0.5">
                          {app.phone}
                        </div>
                        <div className="text-[11px] text-charcoal-500 mt-0.5">{app.city}</div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <div className="text-[11px] text-charcoal-500 mb-1">
                          Avail: <strong className="text-charcoal-700 dark:text-charcoal-200">{app.availability || 'Immediate'}</strong>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {app.linkedin_url && (
                            <a
                              href={app.linkedin_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-0.5 rounded bg-sky-500/12 text-sky-700 dark:text-sky-300 font-bold text-[10px] hover:underline"
                            >
                              LinkedIn ↗
                            </a>
                          )}
                          {app.resume_url && (
                            <a
                              href={app.resume_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-0.5 rounded bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 font-bold text-[10px] hover:underline"
                            >
                              Resume ↗
                            </a>
                          )}
                          {!app.linkedin_url && !app.resume_url && (
                            <span className="text-[10px] text-charcoal-400">None</span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 align-top max-w-[220px]">
                        <p className="text-[11px] text-charcoal-600 dark:text-charcoal-300 line-clamp-3 leading-relaxed">
                          {app.motivation}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <span className={`inline-flex text-[10px] font-extrabold uppercase px-2.5 py-1 rounded-full border ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 align-top text-right">
                        <button
                          type="button"
                          onClick={() => openDetail(app)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-institutional-300 dark:border-institutional-800 text-institutional-700 dark:text-sky-300 hover:bg-institutional-50 dark:hover:bg-institutional-950/40 font-bold text-[11px] cursor-pointer"
                        >
                          <EyeIcon size={13} />
                          <span>Review</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Full Response Review & Status Modal */}
      {activeApp &&
        createPortal(
          <div
            className="fixed inset-0 z-[1150] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-charcoal-950/65 backdrop-blur-sm animate-fade-in"
            onClick={() => setActiveApp(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto bg-white dark:bg-charcoal-900 border border-charcoal-200 dark:border-charcoal-800 rounded-t-3xl sm:rounded-3xl shadow-2xl p-5 sm:p-7 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-charcoal-150 dark:border-charcoal-800">
                <div>
                  <span className="font-mono text-[11px] font-bold text-charcoal-400">
                    {activeApp.application_number} • Applied {new Date(activeApp.created_at).toLocaleString()}
                  </span>
                  <h3 className="text-xl font-black text-charcoal-950 dark:text-white mt-0.5">
                    {activeApp.full_name}
                  </h3>
                  <p className="text-xs font-bold text-institutional-600 dark:text-sky-400 mt-0.5">
                    {activeApp.job_title}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveApp(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center text-charcoal-500 hover:bg-charcoal-100 dark:hover:bg-charcoal-800 cursor-pointer"
                >
                  <XIcon size={17} />
                </button>
              </div>

              {/* Candidate Contact Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-charcoal-50 dark:bg-charcoal-800/70 flex items-center gap-2">
                  <MailIcon size={14} className="text-institutional-600 shrink-0" />
                  <span className="truncate font-semibold text-charcoal-800 dark:text-charcoal-100">{activeApp.email}</span>
                </div>
                <div className="p-3 rounded-xl bg-charcoal-50 dark:bg-charcoal-800/70 flex items-center gap-2">
                  <PhoneIcon size={14} className="text-institutional-600 shrink-0" />
                  <span className="font-mono font-semibold text-charcoal-800 dark:text-charcoal-100">{activeApp.phone}</span>
                </div>
                <div className="p-3 rounded-xl bg-charcoal-50 dark:bg-charcoal-800/70 flex items-center gap-2">
                  <MapPinIcon size={14} className="text-institutional-600 shrink-0" />
                  <span className="font-semibold text-charcoal-800 dark:text-charcoal-100">{activeApp.city}</span>
                </div>
                <div className="p-3 rounded-xl bg-charcoal-50 dark:bg-charcoal-800/70">
                  <span className="text-charcoal-500">Status / Avail: </span>
                  <strong className="text-charcoal-900 dark:text-white">
                    {activeApp.current_status} • {activeApp.availability || 'Immediate'}
                  </strong>
                </div>
              </div>

              {/* External Links */}
              {(activeApp.linkedin_url || activeApp.resume_url) && (
                <div className="flex flex-wrap gap-2">
                  {activeApp.linkedin_url && (
                    <a
                      href={activeApp.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-700 dark:text-sky-300 text-xs font-extrabold hover:bg-sky-500/20"
                    >
                      Open LinkedIn Profile ↗
                    </a>
                  )}
                  {activeApp.resume_url && (
                    <a
                      href={activeApp.resume_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold hover:bg-emerald-500/20"
                    >
                      Open Resume / CV ↗
                    </a>
                  )}
                </div>
              )}

              {/* Full Form Response */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-charcoal-400">
                  Applicant’s Response / Motivation
                </span>
                <div className="p-4 rounded-2xl bg-charcoal-50 dark:bg-charcoal-800/70 border border-charcoal-200/80 dark:border-charcoal-700 text-sm text-charcoal-800 dark:text-charcoal-100 leading-relaxed whitespace-pre-line">
                  {activeApp.motivation}
                </div>
              </div>

              {/* Admin Pipeline Update Form */}
              <form onSubmit={handleSaveStatus} className="pt-4 border-t border-charcoal-150 dark:border-charcoal-800 space-y-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-charcoal-700 dark:text-charcoal-200">
                    Update Hiring Status
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-200 dark:border-charcoal-700 bg-charcoal-50 dark:bg-charcoal-800 text-xs font-bold text-charcoal-900 dark:text-white"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-charcoal-700 dark:text-charcoal-200">
                    Internal Admin Note (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Interview feedback, call summary, follow-up notes..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-charcoal-200 dark:border-charcoal-700 bg-charcoal-50 dark:bg-charcoal-800 text-xs text-charcoal-900 dark:text-white resize-none"
                  />
                </div>

                <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setActiveApp(null)}
                    className="px-4 py-2.5 rounded-xl border border-charcoal-200 dark:border-charcoal-700 text-xs font-bold text-charcoal-700 dark:text-charcoal-300 cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-institutional-600 hover:bg-institutional-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                  >
                    <CheckCircleIcon size={14} />
                    <span>{saving ? 'Saving...' : 'Save Update'}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
