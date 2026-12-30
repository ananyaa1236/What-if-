import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { SimulationChart } from './SimulationChart';
import { formatDateTime, formatPrimaryValue } from '../lib/formatters';

/**
 * Replays a saved experiment strictly from its recorded inputs, outputs,
 * and model_version snapshot without silently recalculating under new assumptions.
 */
export function ExperimentReplayModal({ experiment, onClose }) {
  const timeline = experiment?.output_results?.timeline || [];
  const primary = experiment?.output_results?.primary_metric;
  const maxStep = Math.max(0, timeline.length - 1);

  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speedMs, setSpeedMs] = useState(450);

  useEffect(() => {
    setStep(0);
    setPlaying(timeline.length > 1);
  }, [experiment?.id]);

  useEffect(() => {
    if (!playing || timeline.length <= 1) return undefined;
    if (step >= maxStep) {
      setPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => setStep((s) => Math.min(maxStep, s + 1)), speedMs);
    return () => clearTimeout(timer);
  }, [playing, step, maxStep, speedMs, timeline.length]);

  if (!experiment) return null;

  const visibleTimeline = timeline.slice(0, step + 1);
  const currentPoint = timeline[step] || {};
  const valueKey =
    currentPoint.total !== undefined
      ? 'total'
      : Object.keys(currentPoint).find((k) => typeof currentPoint[k] === 'number' && k !== 'year' && k !== 'month' && k !== 'week');

  const series = [
    {
      key: valueKey || 'total',
      label: primary?.label || 'Recorded value',
      color: '#635BFF',
      kind: 'area',
    },
    ...(currentPoint.baseline_total !== undefined
      ? [{ key: 'baseline_total', label: 'Recorded baseline', color: '#94A3B8', kind: 'line', dashed: true }]
      : []),
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-panel dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-6 py-4 dark:border-slate-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300">
                Snapshot v{experiment.model_version || '1.1.0'}
              </span>
              <span className="text-xs text-[#64748B] dark:text-slate-400">
                Saved {formatDateTime(experiment.created_at)}
              </span>
            </div>
            <h2 className="mt-1 font-display text-lg font-semibold text-[#111827] dark:text-white">
              Replay: {experiment.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close replay"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#111827] dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-5 space-y-5">
          {timeline.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#64748B] dark:text-slate-400">
              This saved experiment does not contain a recorded timeline snapshot to replay.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl bg-[#F8FAFC] px-4 py-3 dark:bg-slate-800/70">
                <div>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">
                    Current step: <strong className="text-[#111827] dark:text-white">{currentPoint.label}</strong> ({step + 1} / {timeline.length})
                  </p>
                  <p className="tabular-nums mt-0.5 font-display text-2xl font-bold text-[#635BFF] dark:text-indigo-400">
                    {formatPrimaryValue(currentPoint[valueKey], primary?.unit)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (step >= maxStep) setStep(0);
                      setPlaying((p) => !p);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#635BFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5349F5]"
                  >
                    {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {playing ? 'Pause' : step >= maxStep ? 'Replay' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setStep(0);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                  <select
                    value={speedMs}
                    onChange={(e) => setSpeedMs(Number(e.target.value))}
                    aria-label="Replay speed"
                    className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-2 text-xs font-medium text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value={800}>0.5×</option>
                    <option value={450}>1×</option>
                    <option value={200}>2×</option>
                  </select>
                </div>
              </div>

              <SimulationChart
                timeline={visibleTimeline}
                series={series}
                unit={primary?.unit || ''}
                height={260}
              />

              {/* Timeline Scrubber */}
              <div>
                <input
                  type="range"
                  aria-label="Replay timeline scrubber"
                  min={0}
                  max={maxStep}
                  step={1}
                  value={step}
                  onChange={(e) => {
                    setPlaying(false);
                    setStep(Number(e.target.value));
                  }}
                  className="sim-slider"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                  <span>{timeline[0]?.label}</span>
                  <span>Recorded inputs reproduced verbatim (no silent recalculation)</span>
                  <span>{timeline[maxStep]?.label}</span>
                </div>
              </div>
            </>
          )}

          <div className="border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
            <p className="text-xs font-semibold text-[#111827] dark:text-white">Recorded input parameters</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {Object.entries(experiment.input_parameters || {}).map(([k, v]) => (
                <span
                  key={k}
                  className="tabular-nums rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-xs text-[#475569] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  {k.replace(/_/g, ' ')}: <strong className="text-[#111827] dark:text-white">{String(v)}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
