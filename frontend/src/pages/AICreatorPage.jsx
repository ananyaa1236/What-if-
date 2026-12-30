import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Code2,
  Cpu,
  Loader2,
  Play,
  Sparkles,
} from 'lucide-react';
import { CategoryBadge } from '../components/DomainIcon';
import { MetricCard } from '../components/MetricCard';
import { ParameterControl } from '../components/ParameterControl';
import { RealityCheckPanel } from '../components/RealityCheckPanel';
import { SimulationChart } from '../components/SimulationChart';
import { api } from '../lib/api';
import { saveExperiment } from '../lib/experimentStore';

const EXAMPLE_PROMPTS = [
  'What if a city reduced private vehicle usage by 20%?',
  'What if I saved ₹250 every day for 12 years at 7%?',
  'What if I studied 90 extra minutes a day for a year?',
  'What if 10 households reduced plastic usage by 60% over 5 years?',
  'What if a business raised its product price to ₹650?',
  'What if gravity suddenly doubled on Earth?',
];

export function AICreatorPage({ onNotify }) {
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || EXAMPLE_PROMPTS[0];
  const [prompt, setPrompt] = useState(initialQ);
  const [health, setHealth] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [editableParams, setEditableParams] = useState({});
  const [showJson, setShowJson] = useState(false);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .getHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
    const qParam = searchParams.get('q');
    if (qParam && qParam.trim().length >= 3) {
      setPrompt(qParam);
      handleParse(qParam);
    }
  }, [searchParams]);

  const handleParse = async (textOverride = null) => {
    const q = (textOverride ?? prompt).trim();
    if (q.length < 3) {
      setError('Enter a hypothetical question at least 3 characters long.');
      return;
    }
    setParsing(true);
    setError(null);
    setRunResult(null);
    try {
      const res = await api.parseScenario(q);
      setParsed(res);
      if (res.status === 'parsed') {
        setEditableParams({ ...res.suggested_parameters });
      }
    } catch (err) {
      setError(err.message || 'Unable to parse your scenario question.');
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmAndRun = async () => {
    if (!parsed?.simulation_id) return;
    setRunning(true);
    setError(null);
    try {
      const res = await api.runSimulation(parsed.simulation_id, editableParams, null, true);
      setRunResult(res);
      onNotify?.({
        type: 'success',
        message: 'Confirmed parameters executed by deterministic backend engine.',
      });
    } catch (err) {
      setError(err.message || 'Failed to run simulation with those inputs.');
    } finally {
      setRunning(false);
    }
  };

  const handleSave = async () => {
    if (!runResult || !parsed) return;
    try {
      await saveExperiment({
        simulation_id: parsed.simulation_id,
        simulation_title: parsed.simulation_title,
        simulation_category: parsed.domain,
        title: prompt.slice(0, 80),
        input_parameters: editableParams,
        output_results: runResult,
        assumptions: runResult.reality_check,
      });
      onNotify?.({ type: 'success', message: 'Experiment saved to My Experiments.' });
    } catch {
      onNotify?.({ type: 'error', message: 'Could not save experiment.' });
    }
  };

  const isLiveAI = health?.ai_mode === 'live_ai';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            AI Scenario Creator
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
            Ask a natural-language question. The parser converts it into structured, editable inputs —
            you confirm every assumption before the deterministic Python engine computes the outcome.
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
            isLiveAI
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300'
          }`}
        >
          <Cpu className="h-3.5 w-3.5" />
          {isLiveAI ? `Live AI (${health.ai_provider})` : 'Demo Parser Mode'}
        </span>
      </div>

      {/* Prompt Input Card */}
      <section className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-subtle sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <label htmlFor="ai-prompt" className="block text-sm font-semibold text-[#111827] dark:text-white">
          Describe your “what if” question
        </label>
        <div className="mt-2.5 flex flex-col gap-3 sm:flex-row">
          <textarea
            id="ai-prompt"
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., What if I saved ₹150 every day for 8 years at 6%?"
            className="flex-1 resize-none rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:border-[#635BFF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:bg-slate-900"
          />
          <button
            type="button"
            onClick={() => handleParse()}
            disabled={parsing}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#5349F5] disabled:opacity-60 sm:self-end"
          >
            {parsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {parsing ? 'Parsing...' : 'Generate Config'}
          </button>
        </div>

        <div className="mt-4">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Try an example prompt:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EXAMPLE_PROMPTS.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setPrompt(ex);
                  handleParse(ex);
                }}
                className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-left text-xs text-[#475569] transition-colors hover:border-[#635BFF]/40 hover:text-[#635BFF] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-indigo-500/40 dark:hover:text-indigo-300"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      </section>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Unsupported Model Response */}
      {parsed?.status === 'unsupported' && (
        <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-500/30 dark:bg-amber-500/10">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-white">
                {parsed.confidence_label}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
                {parsed.interpretation}
              </p>

              {parsed.supported_models?.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-[#111827] dark:text-slate-200">
                    Currently supported deterministic models:
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {parsed.supported_models.map((m) => (
                      <Link
                        key={m.id}
                        to={`/simulations/${m.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:border-[#635BFF]/50 hover:text-[#635BFF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        {m.title}
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Parsed Editable Configuration */}
      {parsed?.status === 'parsed' && (
        <section className="mt-6 space-y-6 animate-soft-reveal">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4 dark:border-slate-800">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <CategoryBadge category={parsed.domain} />
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    {parsed.confidence_label}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-[#111827] dark:text-white">
                  Review configuration: {parsed.simulation_title}
                </h2>
                <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
                  {parsed.interpretation}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowJson((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Code2 className="h-3.5 w-3.5" />
                {showJson ? 'Hide JSON' : 'Inspect JSON'}
              </button>
            </div>

            {showJson && (
              <pre className="mt-4 overflow-x-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 font-mono text-xs text-[#111827] dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200">
                {JSON.stringify(
                  {
                    simulation_id: parsed.simulation_id,
                    domain: parsed.domain,
                    mode: parsed.mode,
                    parameters: editableParams,
                  },
                  null,
                  2
                )}
              </pre>
            )}

            {/* Editable Parameter Grid */}
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              {parsed.required_variables.map((param) => (
                <ParameterControl
                  key={param.key}
                  param={param}
                  value={editableParams[param.key] ?? param.default}
                  onChange={(k, v) => setEditableParams((prev) => ({ ...prev, [k]: v }))}
                  compact
                />
              ))}
            </div>

            {/* Missing Variable Detection */}
            {parsed.missing_variables?.length > 0 && (
              <div className="mt-5 rounded-xl border border-sky-200/80 bg-sky-50/70 p-4 dark:border-sky-500/25 dark:bg-sky-500/10">
                <p className="text-xs font-semibold text-sky-900 dark:text-sky-300">
                  Missing details detected — confirm or adjust these inputs before running:
                </p>
                <ul className="mt-1.5 space-y-1 text-xs text-sky-900/90 dark:text-sky-200/90">
                  {parsed.missing_variables.map((mv) => (
                    <li key={mv.key}>• {mv.question}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Hidden Consequence Suggestions & Follow-ups */}
            {(parsed.hidden_consequences?.length > 0 || parsed.follow_up_experiments?.length > 0) && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {parsed.hidden_consequences?.length > 0 && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <p className="text-xs font-semibold text-[#111827] dark:text-white">
                      Hidden consequences to consider
                    </p>
                    <ul className="mt-1.5 space-y-1 text-xs text-[#64748B] dark:text-slate-400">
                      {parsed.hidden_consequences.map((hc, i) => (
                        <li key={i}>• {hc}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {parsed.follow_up_experiments?.length > 0 && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
                    <p className="text-xs font-semibold text-[#111827] dark:text-white">
                      Suggested follow-up experiments
                    </p>
                    <div className="mt-1.5 flex flex-col gap-1.5">
                      {parsed.follow_up_experiments.map((fu) => (
                        <Link
                          key={fu.label}
                          to={fu.to}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#635BFF] hover:underline dark:text-indigo-400"
                        >
                          {fu.label}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Illustrative Assumptions & Warnings */}
            {(parsed.illustrative_assumptions?.length > 0 || parsed.warnings?.length > 0) && (
              <div className="mt-6 rounded-xl border border-amber-200/80 bg-amber-50/60 p-4 dark:border-amber-500/25 dark:bg-amber-500/10">
                <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                  Illustrative assumptions proposed by parser (edit inputs above to override)
                </p>
                <ul className="mt-2 space-y-1 text-xs text-amber-900/85 dark:text-amber-200/90">
                  {(parsed.illustrative_assumptions || []).map((a, i) => (
                    <li key={i}>• {a}</li>
                  ))}
                  {(parsed.warnings || []).map((w, i) => (
                    <li key={`w-${i}`} className="font-medium">
                      • Note: {w}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Explicit Confirmation CTA */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                No results have been generated yet. Click confirm to run the deterministic calculation.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/simulations/${parsed.simulation_id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Open in Workspace
                </Link>
                <button
                  type="button"
                  onClick={handleConfirmAndRun}
                  disabled={running}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5349F5] disabled:opacity-60"
                >
                  {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                  Confirm & Run Simulation
                </button>
              </div>
            </div>
          </div>

          {/* Deterministic Output */}
          {runResult && (
            <div className="space-y-6 animate-soft-reveal">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                  Deterministic simulation output
                </h2>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
                >
                  <Bookmark className="h-3.5 w-3.5 text-[#635BFF]" />
                  Save Experiment
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {runResult.metrics.map((m) => (
                  <MetricCard key={m.key} metric={m} delta={runResult.metric_deltas?.[m.key]} />
                ))}
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
                <h3 className="mb-4 font-display text-base font-semibold text-[#111827] dark:text-white">
                  Scenario timeline
                </h3>
                <SimulationChart
                  timeline={runResult.timeline}
                  series={runResult.chart_series}
                  unit={runResult.primary_metric?.unit || ''}
                />
              </div>

              <RealityCheckPanel
                realityCheck={runResult.reality_check}
                formulaSummary={runResult.formula_summary}
              />
            </div>
          )}
        </section>
      )}
    </div>
  );
}
