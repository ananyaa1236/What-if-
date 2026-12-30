import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { formatPrimaryValue } from '../lib/formatters';

export function TimeTravelSlider({ timeline = [], valueKey = 'total', unit = '', label = 'Outcome' }) {
  const maxIdx = Math.max(0, timeline.length - 1);
  const [idx, setIdx] = useState(maxIdx);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setIdx(Math.max(0, timeline.length - 1));
    setPlaying(false);
  }, [timeline.length]);

  useEffect(() => {
    if (!playing || timeline.length <= 1) return undefined;
    if (idx >= maxIdx) {
      setPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => setIdx((prev) => Math.min(maxIdx, prev + 1)), 380);
    return () => clearTimeout(timer);
  }, [playing, idx, maxIdx, timeline.length]);

  if (timeline.length < 2) return null;

  const point = timeline[Math.min(idx, maxIdx)] || timeline[0];
  const val = point[valueKey] ?? point.total ?? 0;
  const baselineVal = point.baseline_total;
  const pct = maxIdx > 0 ? (idx / maxIdx) * 100 : 100;

  return (
    <div className="quantum-panel rounded-xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (idx >= maxIdx) setIdx(0);
                setPlaying((p) => !p);
              }}
              aria-label={playing ? 'Pause time travel' : 'Play time travel'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF] text-white transition-colors hover:bg-[#5349F5] dark:bg-cyan-500 dark:text-[#070B14] dark:hover:bg-cyan-400"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setPlaying(false);
                setIdx(0);
              }}
              aria-label="Reset time travel"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
              Time travel · <strong className="text-[#111827] dark:text-white">{point.label}</strong>
            </p>
            <p className="tabular-nums font-display text-lg font-bold text-[#111827] dark:text-white">
              {formatPrimaryValue(val, unit)}
              {baselineVal !== undefined && (
                <span className="ml-2 text-xs font-normal text-[#64748B] dark:text-slate-400">
                  vs {formatPrimaryValue(baselineVal, unit)} baseline
                </span>
              )}
            </p>
          </div>
        </div>
        <span className="font-mono text-[11px] text-[#64748B] dark:text-slate-400">
          {label} ({idx + 1}/{timeline.length})
        </span>
      </div>

      <div className="mt-3">
        <input
          type="range"
          aria-label="Time travel scrubber"
          min={0}
          max={maxIdx}
          step={1}
          value={idx}
          onChange={(e) => {
            setPlaying(false);
            setIdx(Number(e.target.value));
          }}
          className="sim-slider"
          style={{
            background: `linear-gradient(to right, #22D3EE ${pct}%, rgba(148,163,184,0.28) ${pct}%)`,
          }}
        />
        <div className="mt-1 flex justify-between text-[10px] text-[#64748B] dark:text-slate-500">
          <span>{timeline[0]?.label}</span>
          <span>Scrub to inspect any point in time</span>
          <span>{timeline[maxIdx]?.label}</span>
        </div>
      </div>
    </div>
  );
}
