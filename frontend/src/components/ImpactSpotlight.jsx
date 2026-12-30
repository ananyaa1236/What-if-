import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, ArrowUpRight, Zap } from 'lucide-react';
import { formatDelta, formatPrimaryValue } from '../lib/formatters';

export function ImpactSpotlight({ result }) {
  if (!result?.primary_metric) return null;
  const pm = result.primary_metric;
  const hasChange = typeof pm.diff === 'number' && Math.abs(pm.diff) >= 0.01;
  const isPositive = hasChange && pm.diff > 0;
  const topDriver = result.sensitivity?.[0];

  return (
    <motion.div
      key={`${pm.value}-${topDriver?.key}`}
      initial={{ opacity: 0.8, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className={`rounded-2xl border p-4 sm:p-5 ${
        hasChange
          ? 'border-[#635BFF]/35 bg-gradient-to-r from-indigo-50/90 to-cyan-50/60 dark:border-cyan-400/30 dark:from-[#121933]/90 dark:to-[#0C1F2E]/90'
          : 'quantum-panel'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#635BFF] dark:text-cyan-300">
            <Zap className="h-3.5 w-3.5" />
            Impact Spotlight
          </div>
          <p className="tabular-nums font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            {formatPrimaryValue(pm.value, pm.unit)}
          </p>
          <p className="text-xs text-[#64748B] dark:text-slate-300">
            {hasChange
              ? `Shifted from ${formatPrimaryValue(pm.baseline_value, pm.unit)} baseline after modifying ${(result.changed_inputs || []).length} input${(result.changed_inputs || []).length === 1 ? '' : 's'}.`
              : `Currently aligned with the baseline configuration for ${pm.label.toLowerCase()}.`}
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          {hasChange ? (
            <span
              className={`tabular-nums inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                isPositive
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {isPositive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
              {formatDelta(pm.diff, pm.unit)}
              {pm.pct_change !== null && pm.pct_change !== undefined && (
                <span>({pm.pct_change > 0 ? '+' : ''}{pm.pct_change}%)</span>
              )}
            </span>
          ) : (
            <span className="rounded-full border border-[#E2E8F0] px-3 py-1 text-[11px] font-medium text-[#64748B] dark:border-slate-700 dark:text-slate-400">
              Baseline state
            </span>
          )}

          {topDriver && (
            <p className="max-w-xs text-left text-[11px] text-[#64748B] sm:text-right dark:text-slate-400">
              Highest leverage: <strong className="text-[#111827] dark:text-slate-200">{topDriver.label}</strong>{' '}
              {topDriver.impact_pct !== null && topDriver.impact_pct !== undefined
                ? `(${topDriver.impact_pct}% swing at ±20%)`
                : ''}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
