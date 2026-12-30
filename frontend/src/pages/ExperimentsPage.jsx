import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Check,
  Copy,
  Edit3,
  FlaskConical,
  GitCompare,
  History,
  Play,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CategoryBadge } from '../components/DomainIcon';
import { ExperimentReplayModal } from '../components/ExperimentReplayModal';
import { ScenarioDNA } from '../components/ScenarioDNA';
import { api } from '../lib/api';
import {
  deleteExperimentItem,
  fetchExperiments,
  renameExperimentItem,
} from '../lib/experimentStore';
import { buildShareUrl, formatDateTime, formatPrimaryValue } from '../lib/formatters';

export function ExperimentsPage({ onNotify }) {
  const [experiments, setExperiments] = useState([]);
  const [source, setSource] = useState('server');
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [replayExp, setReplayExp] = useState(null);
  const [dnaPair, setDnaPair] = useState([]);
  const [versionsView, setVersionsView] = useState(null);

  const handleDuplicate = async (exp) => {
    try {
      const copy = await api.duplicateExperiment(exp.id);
      setExperiments((prev) => [copy, ...prev]);
      onNotify?.({ type: 'success', message: 'Experiment duplicated.' });
    } catch {
      onNotify?.({ type: 'error', message: 'Duplication requires backend sync.' });
    }
  };

  const handleViewVersions = async (exp) => {
    try {
      const res = await api.listExperimentVersions(exp.id);
      setVersionsView({ title: exp.title, versions: res.versions || [] });
    } catch {
      onNotify?.({ type: 'info', message: 'Version history unavailable in offline mode.' });
    }
  };

  const toggleDnaSelect = (exp) => {
    setDnaPair((prev) => {
      if (prev.some((p) => p.id === exp.id)) return prev.filter((p) => p.id !== exp.id);
      if (prev.length >= 2) return [prev[1], exp];
      return [...prev, exp];
    });
  };

  useEffect(() => {
    let active = true;
    fetchExperiments()
      .then((res) => {
        if (active) {
          setExperiments(res.items || []);
          setSource(res.source);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRenameSubmit = async (id) => {
    if (!editingTitle.trim()) return;
    const updated = await renameExperimentItem(id, editingTitle.trim());
    setExperiments((prev) => prev.map((e) => (e.id === id ? { ...e, title: updated.title } : e)));
    setEditingId(null);
    onNotify?.({ type: 'success', message: 'Experiment renamed.' });
  };

  const handleDelete = async (id) => {
    const next = await deleteExperimentItem(id);
    setExperiments(next);
    onNotify?.({ type: 'info', message: 'Experiment deleted.' });
  };

  const handleShare = async (exp) => {
    const url = buildShareUrl(exp.simulation_id, exp.input_parameters);
    try {
      await navigator.clipboard.writeText(url);
      onNotify?.({ type: 'success', message: 'Shareable link copied to clipboard.' });
    } catch {
      onNotify?.({ type: 'info', message: 'Open the experiment to copy its link.' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            My experiments
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            Revisit saved inputs, rename scenarios, share links, or reopen any run in the full workspace.
          </p>
        </div>

        <span className="inline-flex w-fit items-center rounded-full border border-[#E2E8F0] bg-white px-3 py-1 text-xs font-medium text-[#64748B] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
          Guest / Demo mode · {source === 'server' ? 'Synced with backend DB' : 'Local browser storage'}
        </span>
      </div>

      {loading ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-52 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : experiments.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#E2E8F0] bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300">
            <FlaskConical className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-lg font-semibold text-[#111827] dark:text-white">
            No saved experiments yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-[#64748B] dark:text-slate-400">
            Run any simulation and click “Save Experiment” to keep a snapshot of your inputs, results, and Reality Check assumptions.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to="/explore"
              className="rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5349F5]"
            >
              Explore Simulations
            </Link>
            <Link
              to="/ai-creator"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <Sparkles className="h-4 w-4 text-[#635BFF]" />
              Try AI Creator
            </Link>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {experiments.map((exp) => {
            const primary = exp.output_results?.primary_metric;
            const shareEncoded = encodeURIComponent(
              btoa(unescape(encodeURIComponent(JSON.stringify(exp.input_parameters || {}))))
            );

            return (
              <article
                key={exp.id}
                className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-subtle dark:border-slate-800 dark:bg-slate-900/80"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ScenarioDNA experiment={exp} size={50} />
                    <div className="space-y-1">
                      {exp.simulation_category && <CategoryBadge category={exp.simulation_category} />}
                      <button
                        type="button"
                        onClick={() => toggleDnaSelect(exp)}
                        className={`block rounded-md border px-2 py-0.5 text-[10px] font-medium transition-colors ${
                          dnaPair.some((p) => p.id === exp.id)
                            ? 'border-cyan-400 bg-cyan-400/15 text-cyan-700 dark:text-cyan-300'
                            : 'border-[#E2E8F0] text-[#64748B] hover:border-cyan-400/50 dark:border-slate-700 dark:text-slate-400'
                        }`}
                      >
                        {dnaPair.some((p) => p.id === exp.id) ? 'Selected for DNA' : 'Compare DNA'}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(exp.id);
                        setEditingTitle(exp.title);
                      }}
                      aria-label={`Rename ${exp.title}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#111827] dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(exp)}
                      aria-label={`Duplicate ${exp.title}`}
                      title="Duplicate"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-cyan-400 dark:hover:bg-slate-800"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleViewVersions(exp)}
                      aria-label={`Version history for ${exp.title}`}
                      title="Version history"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#635BFF] dark:hover:bg-slate-800"
                    >
                      <History className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShare(exp)}
                      aria-label={`Share ${exp.title}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#635BFF] dark:hover:bg-slate-800"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(exp.id)}
                      aria-label={`Delete ${exp.title}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {editingId === exp.id ? (
                  <div className="mt-3 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      autoFocus
                      className="flex-1 rounded-lg border border-[#635BFF] bg-white px-2.5 py-1 text-sm font-medium text-[#111827] focus:outline-none dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => handleRenameSubmit(exp.id)}
                      aria-label="Save new name"
                      className="rounded-lg bg-[#635BFF] p-1.5 text-white"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel rename"
                      className="rounded-lg border border-[#E2E8F0] p-1.5 text-slate-500 dark:border-slate-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <h2 className="mt-3 font-display text-base font-semibold text-[#111827] dark:text-white">
                    {exp.title}
                  </h2>
                )}

                <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  {formatDateTime(exp.updated_at || exp.created_at)}
                </p>

                {primary && (
                  <div className="mt-4 rounded-xl bg-[#F8FAFC] px-3.5 py-2.5 dark:bg-slate-800/60">
                    <p className="text-[11px] text-[#64748B] dark:text-slate-400">{primary.label}</p>
                    <p className="tabular-nums mt-0.5 font-display text-xl font-bold text-[#111827] dark:text-white">
                      {formatPrimaryValue(primary.value, primary.unit)}
                    </p>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Object.entries(exp.input_parameters || {})
                    .slice(0, 4)
                    .map(([k, v]) => (
                      <span
                        key={k}
                        className="tabular-nums rounded-md border border-[#E2E8F0] px-2 py-0.5 text-[11px] text-[#64748B] dark:border-slate-700 dark:text-slate-400"
                      >
                        {k.replace(/_/g, ' ')}: <strong className="text-[#111827] dark:text-slate-200">{String(v)}</strong>
                      </span>
                    ))}
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setReplayExp(exp)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#16A34A] hover:underline dark:text-emerald-400"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Replay
                    </button>
                    <Link
                      to={`/compare?sim=${encodeURIComponent(exp.simulation_id)}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#111827] dark:text-slate-400 dark:hover:text-white"
                    >
                      <GitCompare className="h-3.5 w-3.5" />
                      Compare
                    </Link>
                  </div>
                  <Link
                    to={`/simulations/${exp.simulation_id}?params=${shareEncoded}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] hover:underline dark:text-indigo-400"
                  >
                    Reopen
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {dnaPair.length === 2 && (
        <section className="mt-8 rounded-2xl border border-cyan-400/35 bg-white p-5 dark:bg-[#0C1220]">
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-slate-800">
            <h2 className="font-display text-base font-semibold text-[#111827] dark:text-white">
              Scenario DNA Fingerprint Comparison
            </h2>
            <button
              type="button"
              onClick={() => setDnaPair([])}
              className="text-xs font-medium text-[#64748B] hover:text-[#111827] dark:hover:text-white"
            >
              Clear
            </button>
          </div>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            {dnaPair.map((item) => (
              <div key={item.id} className="flex items-center gap-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-[#070B14]">
                <ScenarioDNA experiment={item} size={84} />
                <div className="min-w-0 space-y-1">
                  <p className="truncate font-display text-sm font-semibold text-[#111827] dark:text-white">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Model: <span className="font-mono">{item.simulation_id}</span> (v{item.model_version || '1.1.0'})
                  </p>
                  <p className="truncate text-[11px] text-[#64748B] dark:text-slate-400">
                    {Object.entries(item.input_parameters || {}).map(([k, v]) => `${k}=${v}`).join(', ')}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ExperimentReplayModal experiment={replayExp} onClose={() => setReplayExp(null)} />

      {versionsView && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-panel dark:border-slate-700 dark:bg-[#0C1220]">
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-white">
                Version history: {versionsView.title}
              </h2>
              <button
                type="button"
                onClick={() => setVersionsView(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto">
              {versionsView.versions.map((v) => (
                <div key={v.id} className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs dark:border-slate-800 dark:bg-[#070B14]">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-semibold text-[#635BFF] dark:text-cyan-300">
                      Snapshot #{v.version_number} · model v{v.model_version}
                    </span>
                    <span className="text-[#64748B]">{formatDateTime(v.created_at)}</span>
                  </div>
                  <p className="mt-1 text-[#475569] dark:text-slate-300">{v.note}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
