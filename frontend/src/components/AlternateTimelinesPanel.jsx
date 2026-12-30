import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Loader2, RefreshCw } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { api } from '../lib/api';
import { formatCompactINR, formatCompactNumber, formatPrimaryValue } from '../lib/formatters';

export function AlternateTimelinesPanel({ simulationId, parameters }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [data, setData] = useState(null);
  const [branchOverrides, setBranchOverrides] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchTimelines = (overrideMap = branchOverrides) => {
    setLoading(true);
    setError(null);
    api
      .getAlternateTimelines(simulationId, parameters, Object.keys(overrideMap).length ? overrideMap : null)
      .then(setData)
      .catch((err) => setError(err.message || 'Unable to compute alternate timelines.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    setBranchOverrides({});
  }, [simulationId]);

  useEffect(() => {
    const timer = setTimeout(() => fetchTimelines(branchOverrides), 150);
    return () => clearTimeout(timer);
  }, [simulationId, JSON.stringify(parameters), JSON.stringify(branchOverrides)]);

  const handleBranchEdit = (branchKey, paramKey, val) => {
    setBranchOverrides((prev) => ({
      ...prev,
      [branchKey]: { ...(prev[branchKey] || {}), [paramKey]: Number(val) },
    }));
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-sm text-[#64748B]">
        <Loader2 className="h-4 w-4 animate-spin text-[#635BFF]" />
        Generating alternate timelines...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
        {error}
      </div>
    );
  }

  if (!data) return null;
  const unit = data.primary_metric_unit || '';
  const tickFmt = (v) => (unit === '₹' ? formatCompactINR(v) : formatCompactNumber(v));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-[#111827] dark:text-white">
            Optimistic, Conservative, and Pessimistic futures
          </p>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">{data.disclaimer}</p>
        </div>
        <button
          type="button"
          onClick={fetchTimelines}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Three Independently Editable Branch Cards */}
      <div className="grid gap-3 sm:grid-cols-3">
        {data.branches.map((br) => {
          const editableEntries = Object.entries(br.parameters || {}).filter(
            ([, v]) => typeof v === 'number'
          ).slice(0, 2);
          return (
            <div
              key={br.key}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 dark:border-slate-800 dark:bg-slate-800/60"
              style={{ borderTopWidth: 3, borderTopColor: br.color }}
            >
              <p className="text-xs font-semibold text-[#111827] dark:text-white">{br.label}</p>
              <p className="tabular-nums mt-1 font-display text-xl font-bold" style={{ color: br.color }}>
                {formatPrimaryValue(br.primary_metric, unit)}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-[#64748B] dark:text-slate-400">
                {br.note}
              </p>
              <div className="mt-3 space-y-1.5 border-t border-[#E2E8F0] pt-2.5 dark:border-slate-700/70">
                {editableEntries.map(([pk, pv]) => (
                  <label key={pk} className="flex items-center justify-between gap-2 text-[10px] text-[#64748B] dark:text-slate-300">
                    <span className="truncate">{pk.replace(/_/g, ' ')}</span>
                    <input
                      type="number"
                      step="any"
                      value={branchOverrides[br.key]?.[pk] ?? pv}
                      onChange={(e) => handleBranchEdit(br.key, pk, e.target.value)}
                      className="tabular-nums w-16 rounded border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-right text-[11px] font-semibold text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Overlaid Timeline Chart */}
      <div className="h-72 w-full">
        <ResponsiveContainer>
          <LineChart data={data.series} margin={{ top: 8, right: 14, left: 0, bottom: 0 }}>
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
            {data.branches.map((br) => (
              <Line
                key={br.key}
                type="monotone"
                dataKey={br.key}
                name={br.label}
                stroke={br.color}
                strokeWidth={br.key === 'conservative' ? 2.5 : 2}
                strokeDasharray={br.key === 'pessimistic' ? '5 4' : undefined}
                dot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Milestone Checkpoints Table (1m, 6m, 1y, 5y for savings) */}
      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-slate-800">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#F8FAFC] text-[#64748B] dark:bg-slate-800 dark:text-slate-300">
            <tr>
              <th className="px-3.5 py-2.5 font-semibold">Checkpoint</th>
              <th className="px-3.5 py-2.5 text-right font-semibold text-[#16A34A]">Optimistic</th>
              <th className="px-3.5 py-2.5 text-right font-semibold text-[#635BFF]">Conservative</th>
              <th className="px-3.5 py-2.5 text-right font-semibold text-amber-600">Pessimistic</th>
              <th className="px-3.5 py-2.5 text-right font-semibold">Spread</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-slate-800">
            {data.checkpoints.map((cp) => (
              <tr key={cp.label} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                <td className="px-3.5 py-2.5 font-medium text-[#111827] dark:text-slate-200">{cp.label}</td>
                <td className="tabular-nums px-3.5 py-2.5 text-right text-[#111827] dark:text-slate-200">
                  {formatPrimaryValue(cp.optimistic, unit)}
                </td>
                <td className="tabular-nums px-3.5 py-2.5 text-right font-semibold text-[#635BFF] dark:text-indigo-300">
                  {formatPrimaryValue(cp.conservative, unit)}
                </td>
                <td className="tabular-nums px-3.5 py-2.5 text-right text-[#64748B] dark:text-slate-400">
                  {formatPrimaryValue(cp.pessimistic, unit)}
                </td>
                <td className="tabular-nums px-3.5 py-2.5 text-right font-medium text-[#111827] dark:text-slate-200">
                  {formatPrimaryValue(cp.spread, unit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="rounded-xl bg-[#F8FAFC] px-4 py-3 text-xs leading-relaxed text-[#475569] dark:bg-slate-800/50 dark:text-slate-300">
        <strong className="text-[#111827] dark:text-white">Why outcomes diverge:</strong> {data.explanation}
      </p>
    </div>
  );
}
