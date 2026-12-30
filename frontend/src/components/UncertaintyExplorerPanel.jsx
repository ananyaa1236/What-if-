import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Dices, Loader2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { api } from '../lib/api';
import { formatCompactINR, formatCompactNumber, formatPrimaryValue } from '../lib/formatters';

export function UncertaintyExplorerPanel({ simulation, parameters }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const numericParams = (simulation?.parameters || []).filter((p) => p.type === 'number');
  const firstParam = numericParams[0];

  const [variableKey, setVariableKey] = useState(firstParam?.key || '');
  const [minVal, setMinVal] = useState('');
  const [maxVal, setMaxVal] = useState('');
  const [distribution, setDistribution] = useState('triangular');
  const [iterations, setIterations] = useState(2000);
  const [seed, setSeed] = useState(42);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const p = numericParams[0];
    if (!p) return;
    setVariableKey(p.key);
    const cur = Number(parameters[p.key] ?? p.default);
    setMinVal(Math.max(p.min, Math.round(cur * 0.75 * 10) / 10));
    setMaxVal(Math.min(p.max, Math.round(cur * 1.25 * 10) / 10));
    setResult(null);
  }, [simulation?.id]);

  const handleVariableChange = (nextKey) => {
    setVariableKey(nextKey);
    const p = numericParams.find((x) => x.key === nextKey);
    if (!p) return;
    const cur = Number(parameters[p.key] ?? p.default);
    setMinVal(Math.max(p.min, Math.round(cur * 0.75 * 10) / 10));
    setMaxVal(Math.min(p.max, Math.round(cur * 1.25 * 10) / 10));
  };

  const runSimulation = async (e) => {
    e?.preventDefault();
    if (!simulation || !variableKey) return;
    setRunning(true);
    setError(null);
    try {
      const res = await api.runMonteCarlo({
        simulation_id: simulation.id,
        parameters,
        variable_key: variableKey,
        min_value: Number(minVal),
        max_value: Number(maxVal),
        distribution,
        iterations: Number(iterations),
        seed: Number(seed) || 42,
      });
      setResult(res);
    } catch (err) {
      setError(err.message || 'Monte Carlo simulation failed.');
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    if (simulation && variableKey && minVal !== '' && maxVal !== '') {
      runSimulation();
    }
  }, [simulation?.id]);

  const unit = result?.primary_metric_unit || simulation?.primary_metric_unit || '';
  const tickFmt = (v) => (unit === '₹' ? formatCompactINR(v) : formatCompactNumber(v));

  return (
    <div className="space-y-5">
      <div>
        <p className="text-sm font-medium text-[#111827] dark:text-white">
          Monte Carlo Uncertainty Explorer
        </p>
        <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
          Replace a single guess with a probability range and run thousands of vectorized NumPy iterations to see the full distribution of outcomes.
        </p>
      </div>

      <form onSubmit={runSimulation} className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-5 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400">
            Uncertain variable
          </label>
          <select
            value={variableKey}
            onChange={(e) => handleVariableChange(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            {numericParams.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label} ({p.unit})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400">Min bound</label>
          <input
            type="number"
            step="any"
            value={minVal}
            onChange={(e) => setMinVal(e.target.value)}
            className="tabular-nums mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-semibold text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400">Max bound</label>
          <input
            type="number"
            step="any"
            value={maxVal}
            onChange={(e) => setMaxVal(e.target.value)}
            className="tabular-nums mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-semibold text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[#64748B] dark:text-slate-400">Distribution</label>
          <select
            value={distribution}
            onChange={(e) => setDistribution(e.target.value)}
            className="mt-1 w-full rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs font-medium text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <option value="triangular">Triangular</option>
            <option value="normal">Normal (clipped)</option>
            <option value="uniform">Uniform</option>
          </select>
        </div>

        <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3">
          <label className="text-xs font-medium text-[#64748B] dark:text-slate-400">Runs:</label>
          {[500, 2000, 5000, 10000].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setIterations(n)}
              className={`tabular-nums rounded-lg border px-2.5 py-1 text-xs font-medium ${
                iterations === n
                  ? 'border-[#635BFF] bg-indigo-50 text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
              }`}
            >
              {n.toLocaleString()}
            </button>
          ))}
        </div>

        <div className="lg:col-span-2 flex flex-wrap items-center justify-end gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <label htmlFor="mc-seed" className="text-[#64748B] dark:text-slate-400">Seed:</label>
            <input
              id="mc-seed"
              type="number"
              min={1}
              max={999999}
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 1)}
              className="tabular-nums w-20 rounded-lg border border-[#E2E8F0] bg-white px-2 py-1.5 text-xs font-semibold text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setSeed(Math.floor(Math.random() * 9999) + 1)}
              className="rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-[11px] font-medium text-[#64748B] hover:text-[#111827] dark:border-slate-700 dark:text-slate-300"
            >
              Randomize
            </button>
          </div>
          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5349F5] disabled:opacity-60"
          >
            {running ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Dices className="h-3.5 w-3.5" />}
            Run Monte Carlo
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-4 animate-soft-reveal">
          {/* Percentile Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Minimum', value: result.statistics.min, color: 'text-[#64748B] dark:text-slate-400' },
              { label: 'P10 (Low)', value: result.statistics.p10, color: 'text-amber-600 dark:text-amber-400' },
              { label: 'Median (P50)', value: result.statistics.median, color: 'text-[#635BFF] dark:text-indigo-400' },
              { label: 'P90 (High)', value: result.statistics.p90, color: 'text-[#16A34A] dark:text-emerald-400' },
              { label: 'Maximum', value: result.statistics.max, color: 'text-[#111827] dark:text-white' },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
              >
                <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">{stat.label}</p>
                <p className={`tabular-nums mt-1 font-display text-base font-bold ${stat.color}`}>
                  {formatPrimaryValue(stat.value, unit)}
                </p>
              </div>
            ))}
          </div>

          {/* Probability Histogram */}
          <div className="h-64 w-full rounded-xl border border-[#E2E8F0] bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60">
            <ResponsiveContainer>
              <BarChart data={result.histogram} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#E2E8F0'} vertical={false} />
                <XAxis
                  dataKey="midpoint"
                  tickFormatter={tickFmt}
                  tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={42}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
                        <p className="tabular-nums font-semibold text-[#111827] dark:text-white">
                          {formatPrimaryValue(d.bin_start, unit)} – {formatPrimaryValue(d.bin_end, unit)}
                        </p>
                        <p className="mt-0.5 text-[#635BFF]">
                          Probability: <span className="tabular-nums font-semibold">{d.probability_pct}%</span> ({d.count} runs)
                        </p>
                        <p className="text-[#64748B] dark:text-slate-400">
                          Cumulative: <span className="tabular-nums font-medium">{d.cumulative_pct}%</span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="probability_pct" fill="#635BFF" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] px-4 py-3 text-xs leading-relaxed text-[#475569] dark:bg-slate-800/60 dark:text-slate-300">
            <strong className="text-[#111827] dark:text-white">
              {result.distribution.charAt(0).toUpperCase() + result.distribution.slice(1)} distribution ({result.iterations.toLocaleString()} runs, seed {result.seed}):
            </strong>{' '}
            {result.distribution_explanation} Sampled <em>{result.variable.label}</em> from {result.variable.min_value} to {result.variable.max_value} {result.variable.unit}.
          </div>
        </div>
      )}
    </div>
  );
}
