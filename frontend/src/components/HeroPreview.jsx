import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactINR, formatINR } from '../lib/formatters';
import { useTheme } from '../context/ThemeContext';

/**
 * Interactive Hero instrument preview using the exact same ordinary-annuity
 * monthly-compounding formula as backend/app/simulations/savings.py.
 */
function calculatePreview(dailySaving, years, annualRate) {
  const r = annualRate / 100;
  const m = 12;
  const periodicDeposit = (dailySaving * 365) / m;
  const periodicRate = r / m;
  const data = [];

  for (let y = 0; y <= years; y += 1) {
    const contributed = dailySaving * 365 * y;
    let total = contributed;
    if (periodicRate > 0 && y > 0) {
      total = periodicDeposit * ((Math.pow(1 + periodicRate, m * y) - 1) / periodicRate);
    }
    data.push({
      year: y,
      label: `Yr ${y}`,
      contributed: Math.round(contributed),
      interest: Math.round(Math.max(0, total - contributed)),
      total: Math.round(total),
    });
  }
  const last = data[data.length - 1];
  return {
    data,
    finalAmount: last.total,
    contributed: last.contributed,
    interest: last.interest,
  };
}

export function HeroPreview() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [dailySaving, setDailySaving] = useState(100);
  const [years, setYears] = useState(10);
  const [rate, setRate] = useState(6.5);

  const result = useMemo(
    () => calculatePreview(dailySaving, years, rate),
    [dailySaving, years, rate]
  );

  const pctDaily = ((dailySaving - 10) / (1000 - 10)) * 100;
  const pctYears = ((years - 1) / (30 - 1)) * 100;

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-panel sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4 dark:border-slate-800">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-medium text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 rounded-full bg-[#635BFF]" />
            Live preview
          </span>
          <h3 className="mt-2 font-display text-base font-semibold text-[#111827] dark:text-white">
            What if I saved ₹{dailySaving} every day?
          </h3>
        </div>
        <Link
          to="/simulations/daily-savings"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-medium text-[#111827] transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Open lab
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Live Output Strip */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Projected total</p>
          <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[#111827] sm:text-xl dark:text-white">
            {formatCompactINR(result.finalAmount)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Contributed</p>
          <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[#635BFF] sm:text-xl">
            {formatCompactINR(result.contributed)}
          </p>
        </div>
        <div>
          <p className="text-[11px] text-[#64748B] dark:text-slate-400">Est. interest</p>
          <p className="tabular-nums mt-0.5 font-display text-lg font-bold text-[#16A34A] sm:text-xl dark:text-emerald-400">
            {formatCompactINR(result.interest)}
          </p>
        </div>
      </div>

      {/* Mini Live Chart */}
      <div className="mt-4 h-44 w-full">
        <ResponsiveContainer>
          <AreaChart data={result.data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="heroContrib" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#635BFF" stopOpacity={0.22} />
                <stop offset="95%" stopColor="#635BFF" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="heroInterest" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#16A34A" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#16A34A" stopOpacity={0.04} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="label"
              tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              minTickGap={24}
            />
            <YAxis
              tickFormatter={formatCompactINR}
              tick={{ fill: isDark ? '#94A3B8' : '#64748B', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={52}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload?.length) return null;
                return (
                  <div className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-2 text-xs shadow-md dark:border-slate-700 dark:bg-slate-900">
                    <p className="font-semibold text-[#111827] dark:text-white">{label}</p>
                    <p className="tabular-nums text-[#635BFF]">Principal: {formatINR(payload[0]?.value)}</p>
                    <p className="tabular-nums text-[#16A34A]">Interest: {formatINR(payload[1]?.value)}</p>
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="contributed"
              stackId="1"
              stroke="#635BFF"
              strokeWidth={1.8}
              fill="url(#heroContrib)"
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="interest"
              stackId="1"
              stroke="#16A34A"
              strokeWidth={1.8}
              fill="url(#heroInterest)"
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Interactive Controls */}
      <div className="mt-4 space-y-3 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="font-medium text-[#64748B] dark:text-slate-400">Daily savings</span>
            <span className="tabular-nums font-semibold text-[#111827] dark:text-white">₹{dailySaving} / day</span>
          </div>
          <input
            type="range"
            aria-label="Preview daily savings"
            min={10}
            max={1000}
            step={10}
            value={dailySaving}
            onChange={(e) => setDailySaving(Number(e.target.value))}
            className="sim-slider"
            style={{
              background: `linear-gradient(to right, #635BFF ${pctDaily}%, rgba(148,163,184,0.35) ${pctDaily}%)`,
            }}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-[#64748B] dark:text-slate-400">Duration</span>
              <span className="tabular-nums font-semibold text-[#111827] dark:text-white">{years} yrs</span>
            </div>
            <input
              type="range"
              aria-label="Preview duration years"
              min={1}
              max={30}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
              className="sim-slider"
              style={{
                background: `linear-gradient(to right, #635BFF ${pctYears}%, rgba(148,163,184,0.35) ${pctYears}%)`,
              }}
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-[#64748B] dark:text-slate-400">Rate (p.a.)</span>
              <span className="tabular-nums font-semibold text-[#111827] dark:text-white">{rate.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              aria-label="Preview annual interest rate"
              min={0}
              max={15}
              step={0.5}
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="sim-slider"
              style={{
                background: `linear-gradient(to right, #635BFF ${(rate / 15) * 100}%, rgba(148,163,184,0.35) ${(rate / 15) * 100}%)`,
              }}
            />
          </div>
        </div>

        <p className="text-[11px] text-[#64748B] dark:text-slate-500">
          Illustrative monthly compounding (ordinary annuity). Excludes taxes and inflation.
        </p>
      </div>
    </div>
  );
}
