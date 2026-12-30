import React from 'react';
import { motion } from 'framer-motion';
import { formatPrimaryValue } from '../lib/formatters';

function buildDynamicParts(simId, p, result) {
  const pm = result?.primary_metric;
  const out = pm ? formatPrimaryValue(pm.value, pm.unit) : '—';

  if (simId === 'daily-savings') {
    const m = p.compounding === 'daily' ? 365 : p.compounding === 'annually' ? 1 : 12;
    const perDep = Math.round(((p.daily_saving || 100) * 365) / m);
    const r = Number(p.annual_rate || 0).toFixed(2);
    return {
      symbolic: 'FV = P_period · [((1 + r/m)^(m·t) − 1) / (r/m)]',
      substituted:
        Number(r) === 0
          ? `FV = ₹${p.daily_saving} × 365 × ${p.years} yrs`
          : `FV = ₹${perDep.toLocaleString('en-IN')} × [((1 + ${r}%/${m})^(${m}×${p.years}) − 1) / (${r}%/${m})]`,
      resultText: out,
    };
  }
  if (simId === 'monthly-investment') {
    return {
      symbolic: 'FV = M · [((1 + r/12)^(12t) − 1) / (r/12)] · (1 + r/12)',
      substituted: `FV = ₹${Number(p.monthly_amount || 0).toLocaleString('en-IN')} × [(1 + ${p.expected_annual_return}%/12)^${(p.years || 1) * 12} − 1] ÷ (${p.expected_annual_return}%/12)`,
      resultText: out,
    };
  }
  if (simId === 'study-time') {
    return {
      symbolic: 'Hrs = (min / 60) · days · weeks · efficiency',
      substituted: `Hrs = (${p.daily_minutes} / 60) × ${p.days_per_week} × ${p.duration_weeks} × ${(p.focus_efficiency / 100).toFixed(2)}`,
      resultText: out,
    };
  }
  if (simId === 'plastic-reduction') {
    return {
      symbolic: 'Saved = (0.025B + 0.006G + 0.015P) · 52 · yrs · HH · cut%',
      substituted: `Saved = (0.025×${p.bottles_per_week} + 0.006×${p.bags_per_week} + 0.015×${p.packaging_items_per_week}) × 52 × ${p.years} × ${p.household_count} × ${p.reduction_pct}%`,
      resultText: out,
    };
  }
  if (simId === 'public-transport') {
    return {
      symbolic: 'CO₂ = shifted · km · days · (0.17 − 0.055) / 1000',
      substituted: `CO₂ = (${p.city_commuters_k}k × ${p.current_car_share_pct}% × ${p.shift_to_transit_pct}%) × ${p.avg_roundtrip_km} × ${p.working_days_per_year} × 0.115 / 1000`,
      resultText: out,
    };
  }
  return {
    symbolic: 'Profit = [(P − c) · Q₀ · (P / 500)^ε − F] · months',
    substituted: `Profit = [(₹${p.unit_price} − ₹${p.unit_variable_cost}) × ${p.baseline_units_monthly} × (${p.unit_price}/500)^${p.price_elasticity} − ₹${Number(p.monthly_fixed_cost || 0).toLocaleString('en-IN')}] × ${p.months}`,
    resultText: out,
  };
}

export function LiveEquation({ simulationId, parameters, result }) {
  if (!result) return null;
  const parts = buildDynamicParts(simulationId, parameters, result);

  return (
    <motion.div
      layout
      className="quantum-panel rounded-xl p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B] dark:text-cyan-300">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
          Live equation
        </span>
        <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
          {parts.symbolic}
        </span>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 font-mono text-xs dark:border-slate-800 dark:bg-[#070B14]">
        <span className="break-all text-[#334155] dark:text-slate-200">{parts.substituted}</span>
        <motion.span
          key={parts.resultText}
          initial={{ scale: 0.96, opacity: 0.7 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.18 }}
          className="tabular-nums shrink-0 rounded-md bg-[#635BFF]/15 px-2.5 py-1 text-sm font-bold text-[#635BFF] dark:bg-cyan-400/15 dark:text-cyan-300"
        >
          = {parts.resultText}
        </motion.span>
      </div>
    </motion.div>
  );
}
