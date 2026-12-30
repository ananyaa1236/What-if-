import React, { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Calculator, CheckCircle2, Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatPrimaryValue } from '../lib/formatters';

const REVERSE_DEFAULTS = {
  'daily-savings': { target: 100000, horizon: 2, targetLabel: 'Target balance (₹)', horizonLabel: 'Time period (years)' },
  'monthly-investment': { target: 2500000, horizon: 15, targetLabel: 'Target corpus (₹)', horizonLabel: 'Horizon (years)' },
  'study-time': { target: 300, horizon: 52, targetLabel: 'Target focused hours', horizonLabel: 'Duration (weeks)' },
  'plastic-reduction': { target: 100, horizon: 5, targetLabel: 'Target plastic avoided (kg)', horizonLabel: 'Time horizon (years)' },
  'public-transport': { target: 5000, horizon: 16, targetLabel: 'Target CO₂ avoided (tonnes/yr)', horizonLabel: 'Round-trip commute (km)' },
  'product-pricing': { target: 2000000, horizon: 12, targetLabel: 'Target operating profit (₹)', horizonLabel: 'Forecast horizon (months)' },
};

export function ReverseSimulationPanel({ simulationId, parameters, onApplyParameters }) {
  const cfg = REVERSE_DEFAULTS[simulationId] || REVERSE_DEFAULTS['daily-savings'];
  const [target, setTarget] = useState(cfg.target);
  const [horizon, setHorizon] = useState(cfg.horizon);
  const [solveFor, setSolveFor] = useState('primary_input');
  const [solving, setSolving] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const nextCfg = REVERSE_DEFAULTS[simulationId] || REVERSE_DEFAULTS['daily-savings'];
    setTarget(nextCfg.target);
    setHorizon(nextCfg.horizon);
    setSolveFor('primary_input');
    setResult(null);
    setError(null);
  }, [simulationId]);

  const handleSolve = async (e) => {
    e?.preventDefault();
    setSolving(true);
    setError(null);
    try {
      const res =
        simulationId === 'daily-savings' && solveFor === 'annual_rate'
          ? await api.solveReverseV2(simulationId, Number(target), Number(horizon), parameters, 'annual_rate')
          : await api.solveReverse(simulationId, Number(target), Number(horizon), parameters);
      setResult(res);
    } catch (err) {
      setError(err.message || 'Unable to solve for that target.');
    } finally {
      setSolving(false);
    }
  };

  useEffect(() => {
    handleSolve();
  }, [simulationId]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[#111827] dark:text-white">
            Work backward from a desired outcome
          </p>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
            Enter your goal and timeframe. The backend solves algebraically or numerically via SciPy `brentq`.
          </p>
        </div>
        {simulationId === 'daily-savings' && (
          <select
            value={solveFor}
            onChange={(e) => setSolveFor(e.target.value)}
            aria-label="Solve for variable"
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#111827] dark:border-slate-700 dark:bg-[#0C1220] dark:text-white"
          >
            <option value="primary_input">Solve for: Daily savings (₹/day)</option>
            <option value="annual_rate">Solve for: Annual interest rate (% via SciPy)</option>
          </select>
        )}
      </div>

      <form onSubmit={handleSolve} className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="block text-xs font-medium text-[#111827] dark:text-slate-200">
            {cfg.targetLabel}
          </label>
          <input
            type="number"
            min={1}
            step="any"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            required
            className="tabular-nums mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#111827] dark:text-slate-200">
            {cfg.horizonLabel}
          </label>
          <input
            type="number"
            min={0.1}
            step="any"
            value={horizon}
            onChange={(e) => setHorizon(e.target.value)}
            required
            className="tabular-nums mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-semibold text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </div>

        <div className="flex items-end">
          <button
            type="submit"
            disabled={solving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5349F5] disabled:opacity-60"
          >
            {solving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Calculator className="h-4 w-4" />}
            Solve Required Input
          </button>
        </div>
      </form>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {result && result.required_rate_pct !== undefined ? (
        <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/50">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
            Required annual interest rate (keeping ₹{parameters.daily_saving || 100}/day)
          </p>
          <p className="tabular-nums font-display text-3xl font-bold text-[#635BFF] dark:text-cyan-300">
            {result.required_rate_pct !== null ? `${result.required_rate_pct.toFixed(2)}% p.a.` : 'Out of range (>50%)'}
          </p>
          <p className="text-xs text-[#475569] dark:text-slate-300">
            Method: {result.method}. Principal contributed: ₹{Number(result.principal_contributed || 0).toLocaleString('en-IN')}.
            {result.note ? ` ${result.note}` : ''}
          </p>
        </div>
      ) : result && (
        <div className="space-y-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">
                {result.controllable_variable.label}
              </p>
              <p className="tabular-nums mt-1 font-display text-3xl font-bold text-[#635BFF] dark:text-indigo-400">
                {result.controllable_variable.unit === '₹/day' || result.controllable_variable.unit === '₹/month' || result.controllable_variable.unit === '₹/unit'
                  ? `₹${Number(result.required_value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                  : `${Number(result.required_value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`}{' '}
                <span className="text-sm font-medium text-[#64748B] dark:text-slate-400">
                  {result.controllable_variable.unit.replace('₹', '')}
                </span>
              </p>
              {result.required_monthly && (
                <p className="tabular-nums mt-0.5 text-xs text-[#64748B] dark:text-slate-400">
                  Equivalent to ≈ ₹{Number(result.required_monthly).toLocaleString('en-IN', { maximumFractionDigits: 0 })} / month
                </p>
              )}
            </div>

            <div className="flex flex-col items-start gap-2 sm:items-end">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                  result.achievable
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300'
                }`}
              >
                {result.achievable ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <AlertTriangle className="h-3.5 w-3.5" />
                )}
                {result.achievable ? 'Achievable in model' : 'Outside model bounds'}
              </span>

              {result.apply_parameters && onApplyParameters && (
                <button
                  type="button"
                  onClick={() => onApplyParameters(result.apply_parameters)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] hover:border-[#635BFF]/50 hover:text-[#635BFF] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  Apply to sliders
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[#475569] dark:text-slate-300">
            {result.status_note}
          </p>

          <div className="rounded-lg border border-[#E2E8F0] bg-white p-3.5 dark:border-slate-700 dark:bg-slate-900">
            <p className="text-[11px] font-semibold text-[#64748B] dark:text-slate-400">
              Method: {result.method}
            </p>
            <ul className="mt-2 space-y-1 font-mono text-[11px] text-[#111827] dark:text-slate-200">
              {result.formula_steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          </div>

          <p className="text-[11px] text-[#64748B] dark:text-slate-500">
            Goal evaluated: {formatPrimaryValue(result.target_value, result.target_unit)} over {result.horizon_value} {result.horizon_unit}.
          </p>
        </div>
      )}
    </div>
  );
}
