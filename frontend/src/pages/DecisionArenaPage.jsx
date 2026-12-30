import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, RotateCcw, Scale } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { api } from '../lib/api';
import { formatINR } from '../lib/formatters';

const CHALLENGES = [
  {
    id: 'zero-neglect',
    label: 'Zero-Neglect Mayor',
    goal: 'Keep every sector ≥ 10% funded and reach wellbeing ≥ 68.',
    check: (r) => r && r.neglected_goals.length === 0 && r.overall_score >= 68,
  },
  {
    id: 'clean-water',
    label: 'Water & Learning Priority',
    goal: 'Score ≥ 75 in Water Supply and ≥ 70 in Education simultaneously.',
    check: (r) => {
      if (!r) return false;
      const w = r.sectors.find((s) => s.key === 'water_supply')?.score || 0;
      const e = r.sectors.find((s) => s.key === 'education')?.score || 0;
      return w >= 75 && e >= 70;
    },
  },
  {
    id: 'green-pivot',
    label: 'Green Transition Push',
    goal: 'Allocate ≥ ₹5.5L combined across Public Transport & Waste Management.',
    check: (r) => {
      if (!r) return false;
      const pt = r.sectors.find((s) => s.key === 'public_transport')?.amount || 0;
      const wm = r.sectors.find((s) => s.key === 'waste_management')?.amount || 0;
      return pt + wm >= 550000;
    },
  },
];

export function DecisionArenaPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [config, setConfig] = useState(null);
  const [allocations, setAllocations] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api
      .getArenaConfig()
      .then((cfg) => {
        setConfig(cfg);
        const balanced = cfg.presets[0]?.allocations || {};
        setAllocations(balanced);
      })
      .catch((err) => setError(err.message || 'Unable to load Decision Arena config.'));
  }, []);

  const evaluate = useCallback(async (nextAlloc) => {
    setError(null);
    try {
      const res = await api.evaluateArena(nextAlloc);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Allocation evaluation failed.');
    }
  }, []);

  useEffect(() => {
    if (!config || !Object.keys(allocations).length) return undefined;
    const timer = setTimeout(() => evaluate(allocations), 100);
    return () => clearTimeout(timer);
  }, [config, allocations, evaluate]);

  const totalBudget = config?.total_budget || 1_000_000;
  const allocated = Object.values(allocations).reduce((acc, v) => acc + Number(v || 0), 0);
  const remaining = Math.max(0, totalBudget - allocated);
  const budgetPct = Math.min(100, (allocated / totalBudget) * 100);

  const handleSectorChange = (key, rawValue) => {
    const requested = Math.max(0, Number(rawValue));
    const othersSum = Object.entries(allocations).reduce(
      (acc, [k, v]) => (k === key ? acc : acc + Number(v || 0)),
      0
    );
    // Hard enforce fixed budget cap so user can never overspend
    const maxAllowed = Math.max(0, totalBudget - othersSum);
    setAllocations((prev) => ({ ...prev, [key]: Math.min(requested, maxAllowed) }));
  };

  if (!config) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-2xl bg-white dark:bg-slate-900" />
      </div>
    );
  }

  const radarData = (result?.sectors || []).map((s) => ({
    sector: s.label.split(' ')[0],
    score: s.score,
    fullName: s.label,
  }));

  const strategyCompareData = result
    ? [
        { name: 'Your Plan', score: result.overall_score, color: '#635BFF' },
        ...result.benchmarks.map((b, i) => ({
          name: b.label.split(' ')[0],
          score: b.overall_score,
          color: ['#0EA5E9', '#16A34A', '#F59E0B'][i % 3],
        })),
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-[#635BFF] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <Scale className="h-3.5 w-3.5" />
            Decision Arena
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            {config.title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#64748B] dark:text-slate-400">
            {config.prompt}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAllocations(config.presets[0].allocations)}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset to Balanced
        </button>
      </div>

      {/* Fixed Budget Bar */}
      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-subtle dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Budget allocated</p>
            <p className="tabular-nums font-display text-2xl font-bold text-[#111827] dark:text-white">
              {formatINR(allocated)}{' '}
              <span className="text-sm font-medium text-[#64748B] dark:text-slate-400">
                / {formatINR(totalBudget)}
              </span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Remaining</p>
            <p
              className={`tabular-nums font-display text-xl font-bold ${
                remaining === 0 ? 'text-[#16A34A]' : 'text-[#635BFF]'
              }`}
            >
              {formatINR(remaining)}
            </p>
          </div>
        </div>
        <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-[#635BFF] transition-all duration-150"
            style={{ width: `${budgetPct}%` }}
          />
        </div>

        {/* Presets */}
        <div className="mt-4 flex flex-wrap gap-2">
          {config.presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setAllocations(preset.allocations)}
              className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#635BFF]/40 hover:text-[#635BFF] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              Preset: {preset.label}
            </button>
          ))}
        </div>

        {/* Challenge Modes */}
        <div className="mt-4 grid gap-2.5 border-t border-[#E2E8F0] pt-4 sm:grid-cols-3 dark:border-slate-800">
          {CHALLENGES.map((ch) => {
            const passed = ch.check(result);
            return (
              <div
                key={ch.id}
                className={`rounded-xl border px-3 py-2.5 text-xs transition-colors ${
                  passed
                    ? 'border-emerald-400/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] dark:border-slate-800 dark:bg-[#070B14] dark:text-slate-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>{ch.label}</span>
                  <span className="rounded px-1.5 py-0.5 text-[10px]">
                    {passed ? 'PASS' : 'OPEN'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] opacity-90">{ch.goal}</p>
              </div>
            );
          })}
        </div>
      </section>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Main Split Arena */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Sector Sliders */}
        <div className="space-y-4 lg:col-span-6">
          {config.sectors.map((sector) => {
            const amount = Number(allocations[sector.key] || 0);
            const share = (amount / totalBudget) * 100;
            const live = result?.sectors?.find((s) => s.key === sector.key);
            return (
              <div
                key={sector.key}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: sector.color }}
                      />
                      <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                        {sector.label}
                      </h2>
                    </div>
                    <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                      {sector.description}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="tabular-nums font-display text-base font-bold text-[#111827] dark:text-white">
                      {formatINR(amount)}
                    </p>
                    <p className="tabular-nums text-[11px] text-[#64748B]">{share.toFixed(1)}% share</p>
                  </div>
                </div>

                <input
                  type="range"
                  aria-label={`${sector.label} budget`}
                  min={0}
                  max={600000}
                  step={25000}
                  value={amount}
                  onChange={(e) => handleSectorChange(sector.key, e.target.value)}
                  className="sim-slider mt-3"
                />

                {live && (
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="tabular-nums text-[#475569] dark:text-slate-300">
                      {live.metric_name}: <strong>{live.score} / 100</strong> (~{live.est_units.toLocaleString('en-IN')} {live.unit_gain_label})
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        live.status === 'Strong improvement'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : live.status === 'Underfunded risk'
                            ? 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                            : 'bg-slate-100 text-[#64748B] dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {live.status}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Analytics & Trade-offs */}
        <div className="space-y-5 lg:col-span-6">
          {result && (
            <>
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                      Overall Town Wellbeing Index
                    </p>
                    <p className="tabular-nums mt-1 font-display text-4xl font-bold text-[#635BFF] dark:text-indigo-400">
                      {result.overall_score}
                      <span className="text-base font-medium text-[#64748B]"> / 100</span>
                    </p>
                  </div>
                  <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-[#635BFF] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {result.classification}
                  </span>
                </div>

                <div className="mt-4 h-64 w-full">
                  <ResponsiveContainer>
                    <RadarChart data={radarData}>
                      <PolarGrid stroke={isDark ? '#334155' : '#E2E8F0'} />
                      <PolarAngleAxis
                        dataKey="sector"
                        tick={{ fill: isDark ? '#CBD5E1' : '#334155', fontSize: 12 }}
                      />
                      <Radar
                        name="Impact Score"
                        dataKey="score"
                        stroke="#635BFF"
                        fill="#635BFF"
                        fillOpacity={0.25}
                        strokeWidth={2}
                        isAnimationActive={false}
                      />
                      <Tooltip
                        formatter={(v) => `${v} / 100`}
                        contentStyle={{
                          backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                          borderColor: isDark ? '#334155' : '#E2E8F0',
                          borderRadius: 8,
                          fontSize: 12,
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Trade-off Analysis */}
              <div
                className={`rounded-2xl border p-4 text-xs leading-relaxed ${
                  result.neglected_goals.length > 0
                    ? 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200'
                    : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
                }`}
              >
                <p className="flex items-center gap-1.5 font-semibold">
                  {result.neglected_goals.length > 0 ? (
                    <AlertTriangle className="h-4 w-4" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Trade-off Check
                </p>
                <p className="mt-1">{result.tradeoff_note}</p>
              </div>

              {/* Benchmark Comparison Bar Chart */}
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h2 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
                  Compare against reference strategies
                </h2>
                <div className="mt-3 h-52 w-full">
                  <ResponsiveContainer>
                    <BarChart data={strategyCompareData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#E2E8F0'} vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[0, 100]} tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }} axisLine={false} tickLine={false} width={36} />
                      <Tooltip formatter={(v) => `${v} / 100`} />
                      <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={false}>
                        {strategyCompareData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="mt-3 text-[11px] text-[#64748B] dark:text-slate-500">
                  {result.disclaimer}
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
