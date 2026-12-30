import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { formatCompactINR, formatCompactNumber, formatDelta, formatPrimaryValue } from '../lib/formatters';

export function SensitivityChart({
  sensitivity = [],
  unit = '',
  primaryMetricLabel = 'Outcome',
  summary = '',
}) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  if (!sensitivity.length) {
    return (
      <p className="py-8 text-center text-sm text-[#64748B] dark:text-slate-400">
        No numeric sensitivity parameters are available for this model configuration.
      </p>
    );
  }

  // Signed tornado data: negative swing vs positive swing relative to current output
  const data = sensitivity.map((item) => ({
    ...item,
    shortLabel: item.label,
    lowBar: Math.min(item.low_delta, item.high_delta),
    highBar: Math.max(item.low_delta, item.high_delta),
  }));

  const tickFmt = (v) => (unit === '₹' ? formatCompactINR(v) : formatCompactNumber(v));

  return (
    <div className="space-y-4">
      {summary && (
        <div className="rounded-xl border border-indigo-200/70 bg-indigo-50/70 px-4 py-3 text-xs leading-relaxed text-[#334155] dark:border-indigo-500/30 dark:bg-indigo-500/10 dark:text-slate-200">
          <strong className="text-[#111827] dark:text-white">Top sensitivity driver:</strong> {summary}
        </div>
      )}

      <p className="text-xs text-[#64748B] dark:text-slate-400">
        Tornado chart: each variable is varied by approximately <span className="font-medium text-[#111827] dark:text-slate-200">±20%</span> one at a time while others remain fixed. Zero represents your current {primaryMetricLabel.toLowerCase()}.
      </p>

      <div style={{ width: '100%', height: Math.max(220, sensitivity.length * 54) }}>
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" stackOffset="sign" margin={{ top: 6, right: 24, left: 10, bottom: 6 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#334155' : '#E2E8F0'} horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={tickFmt}
              tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="shortLabel"
              width={150}
              tick={{ fill: isDark ? '#E2E8F0' : '#111827', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <ReferenceLine x={0} stroke={isDark ? '#64748B' : '#94A3B8'} strokeWidth={1.5} />
            <Tooltip
              cursor={{ fill: isDark ? 'rgba(99,91,255,0.08)' : 'rgba(99,91,255,0.05)' }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2.5 text-xs shadow-lg dark:border-slate-700 dark:bg-slate-900">
                    <p className="font-semibold text-[#111827] dark:text-white">{d.label}</p>
                    <p className="mt-1 text-[#64748B] dark:text-slate-400">
                      Tested: <span className="tabular-nums font-medium text-[#111827] dark:text-slate-200">{d.low_input} → {d.high_input} {d.unit}</span>
                    </p>
                    <p className="mt-0.5 text-amber-600 dark:text-amber-400">
                      Lower bound Δ: <span className="tabular-nums font-semibold">{formatDelta(d.lowBar, unit)}</span>
                    </p>
                    <p className="mt-0.5 text-[#16A34A] dark:text-emerald-400">
                      Upper bound Δ: <span className="tabular-nums font-semibold">{formatDelta(d.highBar, unit)}</span>
                    </p>
                    <p className="mt-0.5 border-t border-[#E2E8F0] pt-1 text-[#635BFF] dark:border-slate-700">
                      Total swing: <span className="tabular-nums font-semibold">{formatPrimaryValue(d.impact_swing, unit)}</span>
                      {d.impact_pct !== null && d.impact_pct !== undefined ? ` (${d.impact_pct}%)` : ''}
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="lowBar" name="Lower variation" stackId="tornado" fill="#F59E0B" radius={[4, 0, 0, 4]} maxBarSize={26} isAnimationActive={false} />
            <Bar dataKey="highBar" name="Upper variation" stackId="tornado" fill="#635BFF" radius={[0, 4, 4, 0]} maxBarSize={26} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Ranked table */}
      <div className="grid gap-2 sm:grid-cols-2">
        {sensitivity.slice(0, 4).map((item, idx) => (
          <div
            key={item.key}
            className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-800/50"
          >
            <span className="flex items-center gap-2 font-medium text-[#111827] dark:text-slate-200">
              <span className="tabular-nums inline-flex h-5 w-5 items-center justify-center rounded bg-white text-[10px] font-bold text-[#635BFF] dark:bg-slate-900">
                {idx + 1}
              </span>
              {item.label}
            </span>
            <span className="tabular-nums font-semibold text-[#64748B] dark:text-slate-300">
              {item.impact_pct !== null && item.impact_pct !== undefined ? `±${(item.impact_pct / 2).toFixed(1)}%` : formatPrimaryValue(item.impact_swing, unit)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
