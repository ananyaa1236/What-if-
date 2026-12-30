import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { api } from '../lib/api';
import { formatCompactINR, formatCompactNumber, formatPrimaryValue } from '../lib/formatters';

export function SensitivityHeatmap({ simulation, parameters }) {
  const numParams = (simulation?.parameters || []).filter(
    (p) => p.type === 'number' && p.sensitivity_eligible
  );
  const [xKey, setXKey] = useState(numParams[0]?.key || '');
  const [yKey, setYKey] = useState(numParams[1]?.key || '');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (numParams.length < 2) return;
    setXKey(numParams[0].key);
    setYKey(numParams[1].key);
  }, [simulation?.id]);

  useEffect(() => {
    if (!simulation?.id || !xKey || !yKey || xKey === yKey) return undefined;
    let active = true;
    setLoading(true);
    api
      .getSensitivityHeatmap(simulation.id, parameters, xKey, yKey, 7)
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [simulation?.id, xKey, yKey, JSON.stringify(parameters)]);

  if (numParams.length < 2) return null;

  const cellColor = (val, minV, maxV) => {
    const ratio = maxV > minV ? (val - minV) / (maxV - minV) : 0.5;
    // Restrained electric violet → cyan scientific heatmap ramp
    const alpha = 0.14 + ratio * 0.72;
    return ratio > 0.55
      ? `rgba(34, 211, 238, ${alpha.toFixed(2)})`
      : `rgba(124, 92, 255, ${alpha.toFixed(2)})`;
  };

  const unit = data?.primary_metric_unit || '';
  const compact = (v) => (unit === '₹' ? formatCompactINR(v) : formatCompactNumber(v));

  return (
    <div className="mt-6 space-y-3 border-t border-[#E2E8F0] pt-5 dark:border-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#111827] dark:text-white">
            2D Parameter Sweep Heatmap
          </h3>
          <p className="text-xs text-[#64748B] dark:text-slate-400">
            Real backend grid evaluating 49 combinations across two inputs simultaneously.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={xKey}
            onChange={(e) => setXKey(e.target.value)}
            aria-label="Heatmap X axis"
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0C1220] dark:text-white"
          >
            {numParams.map((p) => (
              <option key={p.key} value={p.key}>X: {p.label}</option>
            ))}
          </select>
          <select
            value={yKey}
            onChange={(e) => setYKey(e.target.value)}
            aria-label="Heatmap Y axis"
            className="rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#0C1220] dark:text-white"
          >
            {numParams.map((p) => (
              <option key={p.key} value={p.key}>Y: {p.label}</option>
            ))}
          </select>
        </div>
      </div>

      {loading && !data ? (
        <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
          Computing 7×7 grid...
        </div>
      ) : data ? (
        <div className="space-y-2 overflow-x-auto">
          <table className="w-full min-w-[460px] border-separate border-spacing-1 text-center text-[11px]">
            <thead>
              <tr>
                <th className="px-2 py-1 text-left font-medium text-[#64748B] dark:text-slate-400">
                  {data.y_axis.label} \ {data.x_axis.label}
                </th>
                {data.x_axis.values.map((xv) => (
                  <th key={xv} className="tabular-nums px-1.5 py-1 font-semibold text-[#475569] dark:text-slate-300">
                    {xv}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.matrix
                .slice()
                .reverse()
                .map((row, rIdx) => {
                  const yv = data.y_axis.values[data.y_axis.values.length - 1 - rIdx];
                  return (
                    <tr key={yv}>
                      <td className="tabular-nums px-2 py-1 text-left font-semibold text-[#475569] dark:text-slate-300">
                        {yv}
                      </td>
                      {row.map((val, cIdx) => {
                        const xv = data.x_axis.values[cIdx];
                        return (
                          <td
                            key={`${yv}-${xv}`}
                            title={`${data.x_axis.label}: ${xv}, ${data.y_axis.label}: ${yv} → ${formatPrimaryValue(val, unit)}`}
                            className="tabular-nums rounded-md px-1.5 py-2 font-medium text-[#111827] transition-transform hover:scale-105 dark:text-white"
                            style={{ backgroundColor: cellColor(val, data.min_value, data.max_value) }}
                          >
                            {compact(val)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
            </tbody>
          </table>
          <p className="text-[11px] text-[#64748B] dark:text-slate-500">
            {data.causation_note}
          </p>
        </div>
      ) : null}
    </div>
  );
}
