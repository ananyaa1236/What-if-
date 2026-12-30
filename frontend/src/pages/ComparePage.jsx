import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import { ParameterControl } from '../components/ParameterControl';
import { RealitySplitScreen } from '../components/RealitySplitScreen';
import { useTheme } from '../context/ThemeContext';
import { api } from '../lib/api';
import {
  formatCompactINR,
  formatCompactNumber,
  formatDelta,
  formatPrimaryValue,
} from '../lib/formatters';

const SCENARIO_COLORS = ['#635BFF', '#0EA5E9', '#16A34A'];

function buildInitialScenarios(sim) {
  const base = sim.baseline_parameters;
  if (sim.id === 'daily-savings') {
    return [
      { label: 'Scenario A', color: SCENARIO_COLORS[0], parameters: { ...base, daily_saving: 50 } },
      { label: 'Scenario B', color: SCENARIO_COLORS[1], parameters: { ...base, daily_saving: 100 } },
      { label: 'Scenario C', color: SCENARIO_COLORS[2], parameters: { ...base, daily_saving: 200 } },
    ];
  }
  if (sim.id === 'study-time') {
    return [
      { label: 'Scenario A', color: SCENARIO_COLORS[0], parameters: { ...base, daily_minutes: 30 } },
      { label: 'Scenario B', color: SCENARIO_COLORS[1], parameters: { ...base, daily_minutes: 60 } },
      { label: 'Scenario C', color: SCENARIO_COLORS[2], parameters: { ...base, daily_minutes: 120 } },
    ];
  }
  if (sim.id === 'plastic-reduction') {
    return [
      { label: 'Scenario A', color: SCENARIO_COLORS[0], parameters: { ...base, reduction_pct: 25 } },
      { label: 'Scenario B', color: SCENARIO_COLORS[1], parameters: { ...base, reduction_pct: 50 } },
      { label: 'Scenario C', color: SCENARIO_COLORS[2], parameters: { ...base, reduction_pct: 80 } },
    ];
  }
  if (sim.id === 'public-transport') {
    return [
      { label: 'Scenario A', color: SCENARIO_COLORS[0], parameters: { ...base, shift_to_transit_pct: 10 } },
      { label: 'Scenario B', color: SCENARIO_COLORS[1], parameters: { ...base, shift_to_transit_pct: 20 } },
      { label: 'Scenario C', color: SCENARIO_COLORS[2], parameters: { ...base, shift_to_transit_pct: 35 } },
    ];
  }
  if (sim.id === 'product-pricing') {
    return [
      { label: 'Scenario A', color: SCENARIO_COLORS[0], parameters: { ...base, unit_price: 425 } },
      { label: 'Scenario B', color: SCENARIO_COLORS[1], parameters: { ...base, unit_price: 500 } },
      { label: 'Scenario C', color: SCENARIO_COLORS[2], parameters: { ...base, unit_price: 625 } },
    ];
  }
  // Generic fallback for any other simulation
  const firstNum = sim.parameters.find((p) => p.type === 'number');
  if (!firstNum) {
    return [
      { label: 'Scenario A', color: SCENARIO_COLORS[0], parameters: { ...base } },
      { label: 'Scenario B', color: SCENARIO_COLORS[1], parameters: { ...base } },
    ];
  }
  const low = Math.max(firstNum.min, Math.round(firstNum.default * 0.5));
  const high = Math.min(firstNum.max, Math.round(firstNum.default * 1.8));
  return [
    { label: 'Scenario A', color: SCENARIO_COLORS[0], parameters: { ...base, [firstNum.key]: low } },
    { label: 'Scenario B', color: SCENARIO_COLORS[1], parameters: { ...base } },
    { label: 'Scenario C', color: SCENARIO_COLORS[2], parameters: { ...base, [firstNum.key]: high } },
  ];
}

export function ComparePage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedSim = searchParams.get('sim') || 'daily-savings';

  const [simulations, setSimulations] = useState([]);
  const [selectedSimId, setSelectedSimId] = useState(requestedSim);
  const [activeSim, setActiveSim] = useState(null);
  const [scenarios, setScenarios] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .listSimulations()
      .then((res) => {
        const items = res.items || [];
        setSimulations(items);
        const match = items.find((s) => s.id === selectedSimId) || items[0];
        if (match) {
          setActiveSim(match);
          setSelectedSimId(match.id);
          setScenarios(buildInitialScenarios(match));
        }
      })
      .catch((err) => setError(err.message || 'Unable to load simulations.'))
      .finally(() => setLoading(false));
  }, []);

  const runComparison = useCallback(async (simId, scenarioList) => {
    if (!simId || scenarioList.length < 2) return;
    setComparing(true);
    setError(null);
    try {
      const data = await api.compareScenarios(simId, scenarioList);
      setComparison(data);
    } catch (err) {
      setError(err.message || 'Failed to compare scenarios.');
    } finally {
      setComparing(false);
    }
  }, []);

  useEffect(() => {
    if (!activeSim || scenarios.length < 2) return undefined;
    const timer = setTimeout(() => {
      runComparison(activeSim.id, scenarios);
    }, 200);
    return () => clearTimeout(timer);
  }, [activeSim, scenarios, runComparison]);

  const handleSimulationChange = (simId) => {
    const match = simulations.find((s) => s.id === simId);
    if (!match) return;
    setSelectedSimId(simId);
    setActiveSim(match);
    setScenarios(buildInitialScenarios(match));
    searchParams.set('sim', simId);
    setSearchParams(searchParams, { replace: true });
  };

  const handleParamChange = (idx, key, value) => {
    setScenarios((prev) =>
      prev.map((sc, i) =>
        i === idx ? { ...sc, parameters: { ...sc.parameters, [key]: value } } : sc
      )
    );
  };

  const handleLabelChange = (idx, label) => {
    setScenarios((prev) => prev.map((sc, i) => (i === idx ? { ...sc, label } : sc)));
  };

  const handleAddScenario = () => {
    if (!activeSim || scenarios.length >= 3) return;
    const nextIdx = scenarios.length;
    setScenarios((prev) => [
      ...prev,
      {
        label: `Scenario ${String.fromCharCode(65 + nextIdx)}`,
        color: SCENARIO_COLORS[nextIdx % SCENARIO_COLORS.length],
        parameters: { ...activeSim.baseline_parameters },
      },
    ]);
  };

  const handleRemoveScenario = (idx) => {
    if (scenarios.length <= 2) return;
    setScenarios((prev) => prev.filter((_, i) => i !== idx));
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-10 w-72 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
        <div className="mt-8 h-96 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    );
  }

  const unit = comparison?.primary_metric_unit || '';
  const tickFmt = (v) => (unit === '₹' ? formatCompactINR(v) : formatCompactNumber(v));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            Compare scenarios
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            Test up to three configurations side by side with consistent colors and clear outcome deltas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedSimId}
            onChange={(e) => handleSimulationChange(e.target.value)}
            aria-label="Choose simulation to compare"
            className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {simulations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.short_title} ({s.category})
              </option>
            ))}
          </select>

          {scenarios.length < 3 && (
            <button
              type="button"
              onClick={handleAddScenario}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#635BFF] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#5349F5]"
            >
              <Plus className="h-4 w-4" />
              Add Scenario C
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Scenario Input Cards */}
      {activeSim && (
        <div className={`mt-8 grid gap-5 ${scenarios.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'}`}>
          {scenarios.map((sc, idx) => {
            const out = comparison?.scenarios?.[idx];
            return (
              <div
                key={idx}
                className="flex flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-subtle dark:border-slate-800 dark:bg-slate-900/80"
                style={{ borderTopWidth: 4, borderTopColor: sc.color }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: sc.color }}
                    />
                    <input
                      type="text"
                      value={sc.label}
                      onChange={(e) => handleLabelChange(idx, e.target.value)}
                      aria-label={`Scenario ${idx + 1} label`}
                      className="w-full rounded-md border border-transparent bg-transparent px-1 py-0.5 font-display text-base font-semibold text-[#111827] focus:border-[#E2E8F0] focus:bg-[#F8FAFC] focus:outline-none dark:text-white dark:focus:border-slate-700 dark:focus:bg-slate-800"
                    />
                  </div>
                  {scenarios.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveScenario(idx)}
                      aria-label={`Remove ${sc.label}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                {/* Output Summary */}
                {out && (
                  <div className="mt-3 rounded-xl bg-[#F8FAFC] px-3.5 py-3 dark:bg-slate-800/70">
                    <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                      {comparison.primary_metric_label}
                    </p>
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                      <span
                        className="tabular-nums font-display text-2xl font-bold"
                        style={{ color: sc.color }}
                      >
                        {formatPrimaryValue(out.primary_metric, unit)}
                      </span>
                      {idx === 0 ? (
                        <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-[#64748B] dark:bg-slate-900 dark:text-slate-300">
                          Reference
                        </span>
                      ) : (
                        <span className="tabular-nums rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#111827] dark:bg-slate-900 dark:text-slate-200">
                          {formatDelta(out.diff_vs_first, unit)}
                          {out.pct_vs_first !== null && out.pct_vs_first !== undefined && (
                            <span className="ml-1 text-[#64748B]">
                              ({out.pct_vs_first > 0 ? '+' : ''}
                              {out.pct_vs_first}%)
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Compact Controls */}
                <div className="mt-5 space-y-4">
                  {activeSim.parameters.map((param) => (
                    <ParameterControl
                      key={param.key}
                      param={param}
                      value={sc.parameters[param.key] ?? param.default}
                      onChange={(key, val) => handleParamChange(idx, key, val)}
                      compact
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reality Split Screen */}
      {comparison && (
        <div className="mt-8">
          <RealitySplitScreen comparison={comparison} />
        </div>
      )}

      {/* Charts Section */}
      {comparison && (
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 lg:col-span-8 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-white">
                Outcome timeline comparison
              </h2>
              {comparing && <Loader2 className="h-4 w-4 animate-spin text-[#635BFF]" />}
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer>
                <LineChart data={comparison.timeline} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#E2E8F0'} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                    axisLine={{ stroke: isDark ? '#334155' : '#E2E8F0' }}
                    tickLine={false}
                    minTickGap={16}
                  />
                  <YAxis
                    tickFormatter={tickFmt}
                    tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
                          <p className="mb-1.5 font-semibold text-[#111827] dark:text-white">{label}</p>
                          {payload.map((entry) => (
                            <div key={entry.dataKey} className="flex items-center justify-between gap-4 py-0.5">
                              <span className="flex items-center gap-1.5 text-[#64748B] dark:text-slate-300">
                                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                {entry.name}
                              </span>
                              <span className="tabular-nums font-semibold text-[#111827] dark:text-white">
                                {formatPrimaryValue(entry.value, unit)}
                              </span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  {comparison.scenarios.map((sc) => (
                    <Line
                      key={sc.id}
                      type="monotone"
                      dataKey={sc.id}
                      name={sc.label}
                      stroke={sc.color}
                      strokeWidth={2.5}
                      dot={false}
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 lg:col-span-4 dark:border-slate-800 dark:bg-slate-900/70">
            <h2 className="mb-4 font-display text-base font-semibold text-[#111827] dark:text-white">
              Final outcome comparison
            </h2>
            <div className="h-80 w-full">
              <ResponsiveContainer>
                <BarChart data={comparison.scenarios} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#E2E8F0'} vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={tickFmt}
                    tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={58}
                  />
                  <Tooltip
                    formatter={(value) => formatPrimaryValue(value, unit)}
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      borderColor: isDark ? '#334155' : '#E2E8F0',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="primary_metric" radius={[8, 8, 0, 0]} maxBarSize={56} isAnimationActive={false}>
                    {comparison.scenarios.map((sc) => (
                      <Cell key={sc.id} fill={sc.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>
      )}

      {/* Difference Explanations */}
      {comparison?.explanations?.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-white">
            What caused the difference?
          </h2>
          <div className="mt-3 space-y-2.5">
            {comparison.explanations.map((text, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm leading-relaxed text-[#475569] dark:bg-slate-800/60 dark:text-slate-300"
              >
                <span
                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: comparison.scenarios[idx + 1]?.color || '#635BFF' }}
                />
                <span>{text}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
