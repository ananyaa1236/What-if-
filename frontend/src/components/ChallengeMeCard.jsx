import React, { useState } from 'react';
import { Brain, CheckCircle2, Eye } from 'lucide-react';
import { formatPrimaryValue } from '../lib/formatters';

/**
 * Challenge Me mode: lets users predict the calculated outcome BEFORE checking
 * how far intuition diverges from the deterministic simulation result.
 */
export function ChallengeMeCard({ result }) {
  const pm = result?.primary_metric;
  const [open, setOpen] = useState(false);
  const [guess, setGuess] = useState('');
  const [revealed, setRevealed] = useState(false);

  if (!pm || typeof pm.value !== 'number') return null;

  const numGuess = Number(guess);
  const hasValidGuess = guess.trim() !== '' && !Number.isNaN(numGuess);
  const diff = hasValidGuess ? numGuess - pm.value : 0;
  const errorPct =
    hasValidGuess && pm.value !== 0 ? Math.abs((diff / pm.value) * 100) : null;

  return (
    <div className="quantum-panel rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-[#7C5CFF] dark:text-cyan-300" />
          <p className="text-xs font-semibold text-[#111827] dark:text-white">
            Challenge Me: test your intuition
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setOpen((o) => !o);
            setRevealed(false);
          }}
          className="text-xs font-semibold text-[#635BFF] hover:underline dark:text-cyan-300"
        >
          {open ? 'Hide' : 'Make a prediction'}
        </button>
      </div>

      {open && (
        <div className="mt-3 space-y-3 border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Without peeking at the exact formula output, what do you guess{' '}
            <strong className="text-[#111827] dark:text-white">{pm.label.toLowerCase()}</strong> equals ({pm.unit})?
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="number"
              value={guess}
              onChange={(e) => {
                setGuess(e.target.value);
                setRevealed(false);
              }}
              placeholder={`Enter guess in ${pm.unit || 'units'}`}
              className="tabular-nums flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#111827] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-white"
            />
            <button
              type="button"
              disabled={!hasValidGuess}
              onClick={() => setRevealed(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#635BFF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5349F5] disabled:opacity-50"
            >
              <Eye className="h-3.5 w-3.5" />
              Reveal & score
            </button>
          </div>

          {revealed && hasValidGuess && (
            <div className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3 text-xs">
              <p className="flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                {errorPct !== null && errorPct <= 10
                  ? `Sharp estimate! Within ${errorPct.toFixed(1)}% of the deterministic result.`
                  : errorPct !== null
                    ? `Off by ${errorPct.toFixed(1)}% (${diff > 0 ? 'overestimated' : 'underestimated'}).`
                    : 'Prediction checked.'}
              </p>
              <p className="tabular-nums mt-1 text-[#334155] dark:text-slate-200">
                Your guess: <strong>{formatPrimaryValue(numGuess, pm.unit)}</strong> · Calculated:{' '}
                <strong>{formatPrimaryValue(pm.value, pm.unit)}</strong>
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
