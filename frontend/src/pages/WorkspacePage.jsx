import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Bookmark,
  ChevronRight,
  Dices,
  GitBranch,
  GitCompare,
  Loader2,
  Play,
  RotateCcw,
  Share2,
  Sparkles,
  Table2,
  Target,
  TrendingUp,
} from 'lucide-react';
import { AlternateTimelinesPanel } from '../components/AlternateTimelinesPanel';
import { ChallengeMeCard } from '../components/ChallengeMeCard';
import { CategoryBadge, DifficultyBadge, DomainIcon } from '../components/DomainIcon';
import { ImpactSpotlight } from '../components/ImpactSpotlight';
import { LiveEquation } from '../components/LiveEquation';
import { MetricCard } from '../components/MetricCard';
import { ParameterControl } from '../components/ParameterControl';
import { RealityCheckPanel } from '../components/RealityCheckPanel';
import { ReverseSimulationPanel } from '../components/ReverseSimulationPanel';
import { RotaryControl } from '../components/RotaryControl';
import { SensitivityChart } from '../components/SensitivityChart';
import { SensitivityHeatmap } from '../components/SensitivityHeatmap';
import { SimulationChart } from '../components/SimulationChart';
import { TimeTravelSlider } from '../components/TimeTravelSlider';
import { UncertaintyExplorerPanel } from '../components/UncertaintyExplorerPanel';
import { api } from '../lib/api';
import { saveExperiment } from '../lib/experimentStore';
import {
  buildShareUrl,
  formatDelta,
  formatMetricValue,
  formatPrimaryValue,
  parseShareParams,
} from '../lib/formatters';

export function WorkspacePage({ onNotify }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();

  const [simulation, setSimulation] = useState(null);
  const [params, setParams] = useState({});
  const [result, setResult] = useState(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'timeline');
  const [simplified, setSimplified] = useState(null);
  const [simplifying, setSimplifying] = useState(false);
  const [controlMode, setControlMode] = useState('sliders');
  const [saving, setSaving] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [experimentTitle, setExperimentTitle] = useState('');

  const runCalc = useCallback(
    async (simId, nextParams, baselineParams = null) => {
      setRunning(true);
      setError(null);
      try {
        const res = await api.runSimulation(simId, nextParams, baselineParams, true);
        setResult(res);
      } catch (err) {
        setError(err.message || 'Calculation failed. Please verify your inputs.');
      } finally {
        setRunning(false);
      }
    },
    []
  );

  // Load simulation metadata & optional shared URL params
  useEffect(() => {
    let active = true;
    setLoadingMeta(true);
    setError(null);
    setResult(null);

    api
      .getSimulation(id)
      .then((meta) => {
        if (!active) return;
        const shared = parseShareParams(searchParams.get('params'));
        const initial = shared ? { ...meta.baseline_parameters, ...shared } : { ...meta.baseline_parameters };
        setSimulation(meta);
        setParams(initial);
        setExperimentTitle(`${meta.short_title} Experiment`);
        runCalc(meta.id, initial, meta.baseline_parameters);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Simulation not found.');
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });

    return () => {
      active = false;
    };
  }, [id, runCalc, searchParams]);

  // Smooth debounced auto-run whenever inputs change
  useEffect(() => {
    if (!simulation || !Object.keys(params).length) return undefined;
    const timer = setTimeout(() => {
      runCalc(simulation.id, params, simulation.baseline_parameters);
    }, 180);
    return () => clearTimeout(timer);
  }, [params, simulation, runCalc]);

  const handleParamChange = (key, value) => {
    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleSimplify = async () => {
    if (!simulation) return;
    setSimplifying(true);
    try {
      const data = await api.simplifyScenario(simulation.id, params);
      setSimplified(data);
    } catch {
      onNotify?.({ type: 'error', message: 'Unable to simplify scenario right now.' });
    } finally {
      setSimplifying(false);
    }
  };

  const handleReset = () => {
    if (!simulation) return;
    const resetParams = { ...simulation.baseline_parameters };
    setParams(resetParams);
    runCalc(simulation.id, resetParams, simulation.baseline_parameters);
    onNotify?.({ type: 'info', message: 'Inputs reset to baseline defaults.' });
  };

  const handleRunManual = () => {
    if (!simulation) return;
    runCalc(simulation.id, params, simulation.baseline_parameters);
    onNotify?.({ type: 'success', message: 'Simulation recalculated.' });
  };

  const handleShare = async () => {
    if (!simulation) return;
    const url = buildShareUrl(simulation.id, params);
    try {
      await navigator.clipboard.writeText(url);
      onNotify?.({ type: 'success', message: 'Shareable scenario link copied to clipboard.' });
    } catch {
      onNotify?.({ type: 'info', message: 'Copy this link manually from your browser address bar.' });
    }
  };

  const handleSaveExperiment = async (e) => {
    e.preventDefault();
    if (!simulation || !experimentTitle.trim()) return;
    setSaving(true);
    try {
      const { source } = await saveExperiment({
        simulation_id: simulation.id,
        simulation_title: simulation.title,
        simulation_category: simulation.category,
        title: experimentTitle.trim(),
        input_parameters: params,
        output_results: result,
        assumptions: result?.reality_check || simulation.reality_check,
      });
      setSaveModalOpen(false);
      onNotify?.({
        type: 'success',
        message:
          source === 'server'
            ? 'Experiment saved to database.'
            : 'Experiment saved locally (offline guest mode).',
      });
    } catch {
      onNotify?.({ type: 'error', message: 'Failed to save experiment.' });
    } finally {
      setSaving(false);
    }
  };

  if (loadingMeta) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          <div className="h-[480px] animate-pulse rounded-2xl bg-white lg:col-span-4 dark:bg-slate-900" />
          <div className="h-[480px] animate-pulse rounded-2xl bg-white lg:col-span-8 dark:bg-slate-900" />
        </div>
      </div>
    );
  }

  if (!simulation && error) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-[#111827] dark:text-white">
          Simulation not found
        </h1>
        <p className="mt-2 text-sm text-[#64748B] dark:text-slate-400">{error}</p>
        <Link
          to="/explore"
          className="mt-6 inline-flex rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Explore
        </Link>
      </div>
    );
  }

  const changedInputs = result?.changed_inputs || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-slate-400" aria-label="Breadcrumb">
        <Link to="/explore" className="hover:text-[#635BFF]">
          Explore
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span>{simulation.category}</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-[#111827] dark:text-slate-200">{simulation.short_title}</span>
      </nav>

      {/* Header */}
      <div className="mt-4 flex flex-col justify-between gap-4 border-b border-[#E2E8F0] pb-6 lg:flex-row lg:items-start dark:border-slate-800">
        <div className="flex items-start gap-4">
          <DomainIcon icon={simulation.icon} category={simulation.category} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={simulation.category} />
              <DifficultyBadge difficulty={simulation.difficulty} />
              <span className="rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64748B] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                {simulation.classification}
              </span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#111827] sm:text-3xl dark:text-white">
              {simulation.title}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
              {simulation.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={`/compare?sim=${encodeURIComponent(simulation.id)}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <GitCompare className="h-3.5 w-3.5" />
            Compare
          </Link>
          <button
            type="button"
            onClick={handleShare}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
          <button
            type="button"
            onClick={() => setSaveModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#635BFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5349F5]"
          >
            <Bookmark className="h-3.5 w-3.5" />
            Save Experiment
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left Control Panel */}
        <aside className="lg:col-span-4">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-subtle lg:sticky lg:top-24 dark:border-slate-800 dark:bg-slate-900/80">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3.5 dark:border-slate-800">
              <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                Input variables
              </h2>
              <div className="flex items-center gap-1.5">
                <div className="flex rounded-lg border border-[#E2E8F0] p-0.5 text-[10px] font-semibold dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setControlMode('sliders')}
                    className={`rounded-md px-2 py-0.5 ${controlMode === 'sliders' ? 'bg-[#635BFF] text-white' : 'text-[#64748B] dark:text-slate-400'}`}
                  >
                    Sliders
                  </button>
                  <button
                    type="button"
                    onClick={() => setControlMode('dials')}
                    className={`rounded-md px-2 py-0.5 ${controlMode === 'dials' ? 'bg-[#635BFF] text-white' : 'text-[#64748B] dark:text-slate-400'}`}
                  >
                    Dials
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#111827] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <RotateCcw className="h-3 w-3" />
                  Reset
                </button>
              </div>
            </div>

            {controlMode === 'dials' ? (
              <div className="mt-5 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {simulation.parameters
                    .filter((p) => p.type === 'number')
                    .map((param) => (
                      <RotaryControl
                        key={param.key}
                        param={param}
                        value={params[param.key] ?? param.default}
                        onChange={handleParamChange}
                      />
                    ))}
                </div>
                {simulation.parameters
                  .filter((p) => p.type === 'select')
                  .map((param) => (
                    <ParameterControl
                      key={param.key}
                      param={param}
                      value={params[param.key] ?? param.default}
                      baselineValue={simulation.baseline_parameters[param.key]}
                      onChange={handleParamChange}
                    />
                  ))}
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {simulation.parameters.map((param) => (
                  <ParameterControl
                    key={param.key}
                    param={param}
                    value={params[param.key] ?? param.default}
                    baselineValue={simulation.baseline_parameters[param.key]}
                    onChange={handleParamChange}
                  />
                ))}
              </div>
            )}

            <div className="mt-6 space-y-2 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
              <button
                type="button"
                onClick={handleRunManual}
                disabled={running}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5349F5] disabled:opacity-65"
              >
                {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {running ? 'Calculating...' : 'Run Simulation'}
              </button>
              <p className="text-center text-[11px] text-[#64748B] dark:text-slate-500">
                Updates live via deterministic Python calculations.
              </p>
            </div>
          </div>
        </aside>

        {/* Right Analysis Canvas */}
        <div className="space-y-6 lg:col-span-8">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}

          {/* Impact Spotlight & Live Equation */}
          {result && (
            <>
              <ImpactSpotlight result={result} />
              <LiveEquation simulationId={simulation.id} parameters={params} result={result} />
              <TimeTravelSlider
                timeline={result.timeline}
                valueKey={simulation.timeline_value_key || 'total'}
                unit={result.primary_metric?.unit || ''}
                label={result.primary_metric?.label || 'Outcome'}
              />
              <ChallengeMeCard result={result} />
            </>
          )}

          {/* Metric Cards */}
          {result && (
            <div className="grid gap-4 sm:grid-cols-2 animate-soft-reveal">
              {result.metrics.map((metric) => (
                <MetricCard
                  key={metric.key}
                  metric={metric}
                  delta={result.metric_deltas?.[metric.key]}
                />
              ))}
            </div>
          )}

          {/* What Changed? Panel */}
          {result && (
            <div
              className={`rounded-xl border px-4 py-3.5 text-sm ${
                changedInputs.length > 0
                  ? 'border-indigo-200/80 bg-indigo-50/70 dark:border-indigo-500/30 dark:bg-indigo-500/10'
                  : 'border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-slate-900/60'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#111827] dark:text-white">What changed?</p>
                {result.primary_metric && (
                  <span className="tabular-nums text-xs font-semibold text-[#635BFF] dark:text-indigo-300">
                    {result.primary_metric.label}:{' '}
                    {changedInputs.length > 0
                      ? `${formatDelta(result.primary_metric.diff, result.primary_metric.unit)}${
                          result.primary_metric.pct_change !== null
                            ? ` (${result.primary_metric.pct_change > 0 ? '+' : ''}${result.primary_metric.pct_change}%)`
                            : ''
                        }`
                      : 'Matches baseline'}
                  </span>
                )}
              </div>
              {changedInputs.length > 0 ? (
                <p className="mt-1.5 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
                  Compared with baseline defaults, you modified{' '}
                  {changedInputs
                    .map((c) => `${c.label.toLowerCase()} (${c.from} → ${c.to} ${c.unit})`)
                    .join(', ')}
                  . Outcome shifted from{' '}
                  <span className="tabular-nums font-medium">
                    {formatPrimaryValue(result.primary_metric.baseline_value, result.primary_metric.unit)}
                  </span>{' '}
                  to{' '}
                  <span className="tabular-nums font-semibold">
                    {formatPrimaryValue(result.primary_metric.value, result.primary_metric.unit)}
                  </span>
                  .
                </p>
              ) : (
                <p className="mt-1 text-xs text-[#64748B] dark:text-slate-400">
                  Move any slider or change an input value to see exactly how your modified scenario diverges from the baseline.
                </p>
              )}
            </div>
          )}

          {/* Charts & Tabs */}
          {result && (
            <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4 dark:border-slate-800">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'timeline', label: 'Timeline', icon: TrendingUp },
                    { id: 'timelines', label: 'Alternate Timelines', icon: GitBranch },
                    { id: 'reverse', label: 'Reverse Solver', icon: Target },
                    { id: 'uncertainty', label: 'Uncertainty', icon: Dices },
                    { id: 'sensitivity', label: 'Sensitivity', icon: Activity },
                    { id: 'table', label: 'Data Table', icon: Table2 },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-indigo-50 text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300'
                            : 'text-[#64748B] hover:bg-slate-100 hover:text-[#111827] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={handleSimplify}
                  disabled={simplifying}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-medium text-[#111827] hover:border-[#635BFF]/40 hover:text-[#635BFF] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  {simplifying ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3 text-[#635BFF]" />}
                  Simplify
                </button>
              </div>

              {simplified && (
                <div className="mb-5 rounded-xl border border-indigo-200/70 bg-indigo-50/70 p-4 text-xs leading-relaxed dark:border-indigo-500/30 dark:bg-indigo-500/10">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-[#111827] dark:text-white">Plain-language explanation</p>
                    <button
                      type="button"
                      onClick={() => setSimplified(null)}
                      className="text-[11px] font-medium text-[#64748B] hover:text-[#111827]"
                    >
                      Dismiss
                    </button>
                  </div>
                  <p className="mt-1 text-[#334155] dark:text-slate-200">{simplified.plain_summary}</p>
                  {simplified.hidden_consequences?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {simplified.hidden_consequences.map((hc) => (
                        <span
                          key={hc}
                          className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] text-[#475569] dark:bg-slate-900 dark:text-slate-300"
                        >
                          Also consider: {hc}
                        </span>
                      ))}
                    </div>
                  )}
                  {simplified.follow_up_experiments?.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {simplified.follow_up_experiments.map((fu) => (
                        <Link
                          key={fu.label}
                          to={fu.to}
                          className="font-semibold text-[#635BFF] hover:underline dark:text-indigo-300"
                        >
                          {fu.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'timeline' && (
                <SimulationChart
                  timeline={result.timeline}
                  series={result.chart_series}
                  unit={result.primary_metric?.unit || ''}
                />
              )}

              {activeTab === 'timelines' && (
                <AlternateTimelinesPanel simulationId={simulation.id} parameters={params} />
              )}

              {activeTab === 'reverse' && (
                <ReverseSimulationPanel
                  simulationId={simulation.id}
                  parameters={params}
                  onApplyParameters={(next) => {
                    setParams(next);
                    setActiveTab('timeline');
                    onNotify?.({ type: 'success', message: 'Goal-seeking inputs applied to sliders.' });
                  }}
                />
              )}

              {activeTab === 'uncertainty' && (
                <UncertaintyExplorerPanel simulation={simulation} parameters={params} />
              )}

              {activeTab === 'sensitivity' && (
                <>
                  <SensitivityChart
                    sensitivity={result.sensitivity}
                    unit={result.primary_metric?.unit || ''}
                    primaryMetricLabel={result.primary_metric?.label || 'Outcome'}
                    summary={result.sensitivity_summary}
                  />
                  <SensitivityHeatmap simulation={simulation} parameters={params} />
                </>
              )}

              {activeTab === 'table' && (
                <div className="max-h-96 overflow-auto rounded-xl border border-[#E2E8F0] dark:border-slate-800">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#F8FAFC] text-[#64748B] dark:bg-slate-800 dark:text-slate-300">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">Period</th>
                        {result.chart_series.map((s) => (
                          <th key={s.key} className="px-3.5 py-2.5 text-right font-semibold">
                            {s.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
                      {result.timeline.map((row) => (
                        <tr key={row.label} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="px-3.5 py-2 font-medium text-[#111827] dark:text-slate-200">
                            {row.label}
                          </td>
                          {result.chart_series.map((s) => (
                            <td
                              key={s.key}
                              className="tabular-nums px-3.5 py-2 text-right text-[#475569] dark:text-slate-300"
                            >
                              {row[s.key] !== undefined
                                ? formatMetricValue(
                                    row[s.key],
                                    result.primary_metric?.unit === '₹' ? 'currency_inr' : 'number',
                                    result.primary_metric?.unit === '₹' ? '' : result.primary_metric?.unit
                                  )
                                : '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Breakdown summary pills */}
              {result.breakdown?.length > 0 && activeTab === 'timeline' && (
                <div className="mt-5 grid gap-3 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3 dark:border-slate-800">
                  {result.breakdown.map((b) => (
                    <div
                      key={b.name}
                      className="flex items-center justify-between rounded-lg bg-[#F8FAFC] px-3 py-2 dark:bg-slate-800/60"
                    >
                      <span className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-300">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                        {b.name}
                      </span>
                      <span className="tabular-nums text-xs font-semibold text-[#111827] dark:text-white">
                        {formatPrimaryValue(b.value, result.primary_metric?.unit)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Reality Check */}
          {result && (
            <RealityCheckPanel
              realityCheck={result.reality_check}
              formulaSummary={result.formula_summary}
            />
          )}
        </div>
      </div>

      {/* Save Experiment Modal */}
      {saveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-panel dark:border-slate-700 dark:bg-slate-900">
            <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
              Save experiment
            </h2>
            <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
              Store your current inputs, calculated output, and Reality Check assumptions to revisit later.
            </p>
            <form onSubmit={handleSaveExperiment} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="exp-title"
                  className="block text-xs font-medium text-[#111827] dark:text-slate-200"
                >
                  Experiment name
                </label>
                <input
                  id="exp-title"
                  type="text"
                  required
                  value={experimentTitle}
                  onChange={(e) => setExperimentTitle(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:border-[#635BFF] focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  placeholder="e.g., Saving ₹200/day for 15 years"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSaveModalOpen(false)}
                  className="rounded-lg border border-[#E2E8F0] px-4 py-2 text-sm font-medium text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#635BFF] px-4 py-2 text-sm font-semibold text-white hover:bg-[#5349F5] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Save Experiment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
