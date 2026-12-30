import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  EyeOff,
  Info,
  ShieldCheck,
} from 'lucide-react';

const EVIDENCE_TIERS = [
  'Mathematical calculation',
  'Illustrative scenario',
  'Statistical simulation',
  'Validated forecast',
];

export function RealityCheckPanel({ realityCheck, formulaSummary, evidenceTierOverride = null }) {
  if (!realityCheck) return null;

  const activeTier =
    evidenceTierOverride ||
    realityCheck.evidence_tier ||
    (realityCheck.classification === 'Forecast' ? 'Validated forecast' : 'Illustrative scenario');

  const tierStyles = {
    'Mathematical calculation':
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
    'Illustrative scenario':
      'bg-indigo-50 text-[#635BFF] border-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
    'Statistical simulation':
      'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
    'Validated forecast':
      'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
  };

  return (
    <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] pb-4 dark:border-slate-800">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#111827] dark:bg-slate-800 dark:text-slate-200">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-semibold text-[#111827] dark:text-white">
                Reality Check 2.0
              </h2>
              {realityCheck.model_version && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-[#64748B] dark:bg-slate-800 dark:text-slate-400">
                  v{realityCheck.model_version}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-sm text-[#64748B] dark:text-slate-400">
              {realityCheck.classification_note}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${
            tierStyles[activeTier] || tierStyles['Illustrative scenario']
          }`}
        >
          {activeTier}
        </span>
      </div>

      {/* Evidence ladder indicator (honest classification, zero fake accuracy %) */}
      <div className="mt-4 flex flex-wrap gap-1.5">
        {EVIDENCE_TIERS.map((tier) => {
          const isCurrent = tier === activeTier;
          return (
            <span
              key={tier}
              className={`rounded-md border px-2 py-1 text-[11px] ${
                isCurrent
                  ? 'border-[#635BFF] bg-indigo-50 font-semibold text-[#635BFF] dark:border-indigo-400 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-[#E2E8F0] text-[#94A3B8] dark:border-slate-800 dark:text-slate-600'
              }`}
            >
              {tier}
            </span>
          );
        })}
      </div>

      {realityCheck.reliability_note && (
        <p className="mt-3 text-xs leading-relaxed text-[#475569] dark:text-slate-300">
          <strong className="text-[#111827] dark:text-white">Reliability scope:</strong>{' '}
          {realityCheck.reliability_note}
        </p>
      )}

      {formulaSummary && (
        <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
          <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">Formula applied</p>
          <p className="mt-0.5 font-mono text-xs text-[#111827] dark:text-slate-200">{formulaSummary}</p>
        </div>
      )}

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-slate-200">
            <Info className="h-3.5 w-3.5 text-[#635BFF]" />
            Assumptions used
          </h3>
          <ul className="mt-2.5 space-y-2">
            {(realityCheck.assumptions || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#635BFF]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-slate-200">
            <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
            Known limitations
          </h3>
          <ul className="mt-2.5 space-y-2">
            {(realityCheck.limitations || []).map((item, i) => (
              <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-slate-200">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
            Variables considered
          </h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {(realityCheck.variables_considered || []).map((item, i) => (
              <li
                key={i}
                className="rounded-md border border-emerald-200/70 bg-emerald-50/70 px-2 py-1 text-xs text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-slate-200">
            <EyeOff className="h-3.5 w-3.5 text-slate-400" />
            Variables ignored
          </h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {(realityCheck.variables_ignored || []).map((item, i) => (
              <li
                key={i}
                className="rounded-md border border-[#E2E8F0] bg-slate-50 px-2 py-1 text-xs text-[#64748B] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {realityCheck.data_to_improve?.length > 0 && (
        <div className="mt-5 border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-slate-200">
            <Database className="h-3.5 w-3.5 text-sky-500" />
            Additional data that would improve this simulation
          </h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {realityCheck.data_to_improve.map((item, i) => (
              <li
                key={i}
                className="rounded-md border border-sky-200/70 bg-sky-50/70 px-2.5 py-1 text-xs text-sky-800 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
