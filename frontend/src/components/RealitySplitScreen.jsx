import React, { useRef, useState } from 'react';
import { MoveHorizontal, Pause, Play, RotateCcw } from 'lucide-react';
import { formatDelta, formatPrimaryValue } from '../lib/formatters';

/**
 * Interactive Reality Split Screen with a draggable vertical divider
 * comparing two synchronized scenario realities side by side.
 */
export function RealitySplitScreen({ comparison }) {
  const containerRef = useRef(null);
  const [splitPct, setSplitPct] = useState(50);
  const timeline = comparison?.timeline || [];
  const maxIdx = Math.max(0, timeline.length - 1);
  const [stepIdx, setStepIdx] = useState(maxIdx);
  const [playing, setPlaying] = useState(false);

  React.useEffect(() => {
    setStepIdx(Math.max(0, timeline.length - 1));
    setPlaying(false);
  }, [timeline.length]);

  React.useEffect(() => {
    if (!playing || timeline.length <= 1) return undefined;
    if (stepIdx >= maxIdx) {
      setPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => setStepIdx((s) => Math.min(maxIdx, s + 1)), 350);
    return () => clearTimeout(timer);
  }, [playing, stepIdx, maxIdx, timeline.length]);

  if (!comparison || comparison.scenarios.length < 2) return null;
  const left = comparison.scenarios[0];
  const right = comparison.scenarios[1];
  const unit = comparison.primary_metric_unit || '';
  const curRow = timeline[Math.min(stepIdx, maxIdx)] || {};
  const leftVal = curRow[left.id] ?? left.primary_metric;
  const rightVal = curRow[right.id] ?? right.primary_metric;
  const diffNow = rightVal - leftVal;

  const updateFromClientX = (clientX) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSplitPct(Math.min(88, Math.max(12, pct)));
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    updateFromClientX(e.clientX);
    const onMove = (ev) => updateFromClientX(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-[#111827] dark:text-white">
            Reality Split Screen
          </h2>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Drag the divider left or right to compare {left.label} and {right.label} simultaneously.
          </p>
        </div>
        <span className="tabular-nums rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-600 dark:text-cyan-300">
          Gap at {curRow.label || 'end'}: {formatDelta(diffNow, unit)}
        </span>
      </div>

      {/* Draggable Split Stage */}
      <div
        ref={containerRef}
        className="relative h-56 select-none overflow-hidden rounded-2xl border border-[#E2E8F0] dark:border-slate-700"
      >
        {/* Right Reality (underneath full width) */}
        <div className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-sky-50 to-emerald-50 p-6 text-right dark:from-[#0C1D2E] dark:to-[#092020]">
          <div className="ml-auto max-w-[260px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#0EA5E9] dark:bg-slate-900/70 dark:text-cyan-300">
              {right.label}
            </span>
            <p className="tabular-nums mt-3 font-display text-3xl font-bold text-[#111827] sm:text-4xl dark:text-white">
              {formatPrimaryValue(rightVal, unit)}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
              {curRow.label || 'Final period'} · {formatDelta(rightVal - leftVal, unit)} vs {left.label}
            </p>
          </div>
          <div className="ml-auto flex flex-wrap justify-end gap-1.5">
            {Object.entries(right.parameters).slice(0, 3).map(([k, v]) => (
              <span key={k} className="tabular-nums rounded bg-white/75 px-2 py-0.5 text-[10px] font-medium text-[#334155] dark:bg-slate-900/70 dark:text-slate-200">
                {k.replace(/_/g, ' ')}: {String(v)}
              </span>
            ))}
          </div>
        </div>

        {/* Left Reality (clipped by draggable divider) */}
        <div
          className="absolute inset-0 flex flex-col justify-between bg-gradient-to-br from-indigo-50 to-violet-100 p-6 dark:from-[#121633] dark:to-[#1C1233]"
          style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
        >
          <div className="max-w-[260px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#635BFF] dark:bg-slate-900/70 dark:text-indigo-300">
              {left.label}
            </span>
            <p className="tabular-nums mt-3 font-display text-3xl font-bold text-[#111827] sm:text-4xl dark:text-white">
              {formatPrimaryValue(leftVal, unit)}
            </p>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-300">
              {curRow.label || 'Final period'} · Reference reality
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(left.parameters).slice(0, 3).map(([k, v]) => (
              <span key={k} className="tabular-nums rounded bg-white/75 px-2 py-0.5 text-[10px] font-medium text-[#334155] dark:bg-slate-900/70 dark:text-slate-200">
                {k.replace(/_/g, ' ')}: {String(v)}
              </span>
            ))}
          </div>
        </div>

        {/* Draggable Handle */}
        <div
          role="slider"
          tabIndex={0}
          aria-label="Split screen comparison divider"
          aria-valuemin={12}
          aria-valuemax={88}
          aria-valuenow={Math.round(splitPct)}
          onPointerDown={handlePointerDown}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') setSplitPct((p) => Math.max(12, p - 4));
            if (e.key === 'ArrowRight') setSplitPct((p) => Math.min(88, p + 4));
          }}
          className="absolute inset-y-0 z-10 flex w-6 -translate-x-1/2 cursor-ew-resize items-center justify-center focus:outline-none"
          style={{ left: `${splitPct}%` }}
        >
          <div className="h-full w-0.5 bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.85)]" />
          <span className="absolute inline-flex h-8 w-8 items-center justify-center rounded-full border border-cyan-400 bg-[#0C1220] text-cyan-300 shadow-lg">
            <MoveHorizontal className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Synchronized Timeline Scrubber */}
      {timeline.length > 1 && (
        <div className="quantum-panel flex flex-wrap items-center gap-3 rounded-xl px-4 py-3">
          <button
            type="button"
            onClick={() => {
              if (stepIdx >= maxIdx) setStepIdx(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF] text-white dark:bg-cyan-500 dark:text-[#070B14]"
            aria-label={playing ? 'Pause synchronized timeline' : 'Play synchronized timeline'}
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setStepIdx(0);
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] dark:border-slate-700 dark:text-slate-300"
            aria-label="Reset synchronized timeline"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <input
            type="range"
            aria-label="Synchronized split screen timeline"
            min={0}
            max={maxIdx}
            step={1}
            value={stepIdx}
            onChange={(e) => {
              setPlaying(false);
              setStepIdx(Number(e.target.value));
            }}
            className="sim-slider flex-1"
          />
          <span className="tabular-nums text-xs font-semibold text-[#111827] dark:text-cyan-300">
            {curRow.label}
          </span>
        </div>
      )}
    </section>
  );
}
