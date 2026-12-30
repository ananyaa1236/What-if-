import React from 'react';

export function ParameterControl({ param, value, baselineValue, onChange, compact = false }) {
  const isModified = baselineValue !== undefined && String(value) !== String(baselineValue);

  if (param.type === 'select') {
    return (
      <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={`param-${param.key}`}
            className="text-sm font-medium text-[#111827] dark:text-slate-100"
          >
            {param.label}
          </label>
          {isModified && (
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[11px] font-medium text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300">
              Modified
            </span>
          )}
        </div>
        <select
          id={`param-${param.key}`}
          value={value}
          onChange={(e) => onChange(param.key, e.target.value)}
          className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#111827] transition-colors focus:border-[#635BFF] focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          {(param.options || []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {!compact && param.description && (
          <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">{param.description}</p>
        )}
      </div>
    );
  }

  const numVal = Number(value);
  const min = param.min ?? 0;
  const max = param.max ?? 100;
  const step = param.step ?? 1;
  const pct = max > min ? Math.min(100, Math.max(0, ((numVal - min) / (max - min)) * 100)) : 0;

  const handleNumberChange = (e) => {
    const raw = e.target.value;
    if (raw === '' || raw === '-') {
      onChange(param.key, min);
      return;
    }
    const parsed = Number(raw);
    if (!Number.isNaN(parsed)) {
      onChange(param.key, parsed);
    }
  };

  const handleBlur = () => {
    const clamped = Math.min(max, Math.max(min, Number.isNaN(numVal) ? param.default : numVal));
    if (clamped !== numVal) {
      onChange(param.key, clamped);
    }
  };

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <label
            htmlFor={`param-${param.key}`}
            className="text-sm font-medium text-[#111827] dark:text-slate-100"
          >
            {param.label}
          </label>
          {isModified && (
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300">
              vs {baselineValue}
            </span>
          )}
        </div>

        <div className="flex items-center rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1 focus-within:border-[#635BFF] focus-within:ring-2 focus-within:ring-[#635BFF]/20 dark:border-slate-700 dark:bg-slate-900">
          {param.prefix && (
            <span className="mr-1 text-xs font-medium text-[#64748B] dark:text-slate-400">{param.prefix}</span>
          )}
          <input
            id={`param-${param.key}`}
            type="number"
            value={value}
            min={min}
            max={max}
            step={step}
            onChange={handleNumberChange}
            onBlur={handleBlur}
            className="tabular-nums w-20 bg-transparent text-right text-sm font-semibold text-[#111827] focus:outline-none dark:text-white"
          />
          {param.suffix && (
            <span className="ml-1 text-xs font-medium text-[#64748B] dark:text-slate-400">{param.suffix}</span>
          )}
        </div>
      </div>

      <input
        type="range"
        aria-label={`${param.label} slider`}
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, Number.isNaN(numVal) ? param.default : numVal))}
        onChange={(e) => onChange(param.key, Number(e.target.value))}
        className="sim-slider"
        style={{
          background: `linear-gradient(to right, #635BFF 0%, #635BFF ${pct}%, var(--slider-track, rgba(148,163,184,0.35)) ${pct}%, var(--slider-track, rgba(148,163,184,0.35)) 100%)`,
        }}
      />

      <div className="flex items-center justify-between text-[11px] text-[#64748B] dark:text-slate-500">
        <span className="tabular-nums">
          {param.prefix}
          {min}
          {param.suffix}
        </span>
        {!compact && param.description && (
          <span className="hidden truncate px-2 text-center text-[11px] sm:inline" title={param.description}>
            {param.unit}
          </span>
        )}
        <span className="tabular-nums">
          {param.prefix}
          {max}
          {param.suffix}
        </span>
      </div>

      {!compact && param.description && (
        <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">{param.description}</p>
      )}
    </div>
  );
}
