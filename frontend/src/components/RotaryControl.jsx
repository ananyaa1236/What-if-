import React, { useRef } from 'react';

/**
 * Interactive rotary dial control paired with an accessible numeric input.
 * Supports vertical pointer drag and wheel-free precise keyboard adjustments.
 */
export function RotaryControl({ param, value, onChange }) {
  const dragStartRef = useRef(null);
  const min = param.min ?? 0;
  const max = param.max ?? 100;
  const step = param.step ?? 1;
  const numVal = Math.min(max, Math.max(min, Number(value ?? param.default)));
  const ratio = max > min ? (numVal - min) / (max - min) : 0;

  // Sweep from -135deg to +135deg (270° arc)
  const angle = -135 + ratio * 270;
  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const arcLen = circumference * 0.75;
  const dashOffset = arcLen * (1 - ratio);

  const handlePointerDown = (e) => {
    e.preventDefault();
    dragStartRef.current = { y: e.clientY, startVal: numVal };
    const onMove = (ev) => {
      if (!dragStartRef.current) return;
      const dy = dragStartRef.current.y - ev.clientY;
      const range = max - min;
      const nextRaw = dragStartRef.current.startVal + (dy / 140) * range;
      const snapped = Math.round(nextRaw / step) * step;
      const clamped = Math.min(max, Math.max(min, Number(snapped.toFixed(4))));
      onChange(param.key, clamped);
    };
    const onUp = () => {
      dragStartRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="flex flex-col items-center rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center dark:border-slate-800 dark:bg-[#070B14]/70">
      <div
        role="slider"
        tabIndex={0}
        aria-label={param.label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={numVal}
        onPointerDown={handlePointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onChange(param.key, Math.min(max, Number((numVal + step).toFixed(4))));
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onChange(param.key, Math.max(min, Number((numVal - step).toFixed(4))));
          }
        }}
        className="relative h-16 w-16 cursor-ns-resize select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 rounded-full"
        title="Drag up/down or use arrow keys"
      >
        <svg viewBox="0 0 68 68" className="h-full w-full -rotate-[225deg]">
          <circle
            cx="34"
            cy="34"
            r={radius}
            fill="none"
            stroke="rgba(148,163,184,0.28)"
            strokeWidth="5"
            strokeDasharray={`${arcLen} ${circumference}`}
            strokeLinecap="round"
          />
          <circle
            cx="34"
            cy="34"
            r={radius}
            fill="none"
            stroke="#22D3EE"
            strokeWidth="5"
            strokeDasharray={`${arcLen} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
          />
        </svg>
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ transform: `rotate(${angle}deg)` }}
        >
          <span className="h-4 w-1 -translate-y-2.5 rounded-full bg-[#635BFF] dark:bg-white" />
        </div>
      </div>

      <span className="tabular-nums mt-1 font-display text-sm font-bold text-[#111827] dark:text-white">
        {param.prefix}
        {numVal}
        {param.suffix}
      </span>
      <span className="mt-0.5 text-[11px] leading-tight text-[#64748B] dark:text-slate-400">
        {param.label}
      </span>
    </div>
  );
}
