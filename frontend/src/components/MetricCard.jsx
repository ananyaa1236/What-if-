import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import { formatDelta, formatMetricValue } from '../lib/formatters';

export function MetricCard({ metric, delta }) {
  const isSuccess = metric.highlight === 'success';
  const isDanger = metric.highlight === 'danger';
  const hasMeaningfulDiff = delta && typeof delta.diff === 'number' && Math.abs(delta.diff) >= 0.01;
  const isPositiveDiff = hasMeaningfulDiff && delta.diff > 0;

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-subtle transition-colors dark:border-slate-800 dark:bg-slate-900/80">
      <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">{metric.label}</p>
      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
        <span
          className={`tabular-nums font-display text-2xl font-bold tracking-tight ${
            isSuccess
              ? 'text-[#16A34A] dark:text-emerald-400'
              : isDanger
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-[#111827] dark:text-white'
          }`}
        >
          {formatMetricValue(metric.value, metric.format, metric.unit)}
        </span>

        {hasMeaningfulDiff ? (
          <span
            className={`tabular-nums inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              isPositiveDiff
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
            }`}
          >
            {isPositiveDiff ? (
              <ArrowUpRight className="h-3 w-3" />
            ) : (
              <ArrowDownRight className="h-3 w-3" />
            )}
            {formatDelta(delta.diff, metric.unit)}
            {delta.pct_change !== null && delta.pct_change !== undefined && (
              <span className="ml-0.5 opacity-80">
                ({delta.pct_change > 0 ? '+' : ''}
                {delta.pct_change}%)
              </span>
            )}
          </span>
        ) : delta ? (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
            <Minus className="h-3 w-3" />
            Baseline
          </span>
        ) : null}
      </div>
      {metric.description && (
        <p className="mt-1.5 text-xs leading-snug text-[#64748B] dark:text-slate-400">
          {metric.description}
        </p>
      )}
    </div>
  );
}
