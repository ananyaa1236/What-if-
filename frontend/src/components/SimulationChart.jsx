import React from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../context/ThemeContext';
import { formatCompactINR, formatCompactNumber, formatINR } from '../lib/formatters';

function CustomTooltip({ active, payload, label, unit }) {
  if (!active || !payload || !payload.length) return null;
  const formatVal = (val) => {
    if (typeof val !== 'number') return val;
    if (unit === '₹') return formatINR(val);
    return `${val.toLocaleString('en-IN', { maximumFractionDigits: 1 })}${unit && unit !== '₹' ? ` ${unit}` : ''}`;
  };

  return (
    <div className="rounded-lg border border-[#E2E8F0] bg-white/95 px-3 py-2.5 shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      <p className="mb-1.5 text-xs font-semibold text-[#111827] dark:text-white">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4 text-xs">
            <span className="flex items-center gap-1.5 text-[#64748B] dark:text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="tabular-nums font-semibold text-[#111827] dark:text-white">
              {formatVal(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SimulationChart({ timeline = [], series = [], unit = '', height = 320, showLegend = true }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#334155' : '#E2E8F0';
  const tickColor = isDark ? '#94A3B8' : '#64748B';

  const tickFormatter = (val) => (unit === '₹' ? formatCompactINR(val) : formatCompactNumber(val));

  return (
    <div className="w-full">
      <div style={{ width: '100%', height }}>
        <ResponsiveContainer>
          <ComposedChart data={timeline} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
            <defs>
              {series
                .filter((s) => s.kind === 'area')
                .map((s) => (
                  <linearGradient key={s.key} id={`grad-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={s.color} stopOpacity={isDark ? 0.32 : 0.2} />
                    <stop offset="95%" stopColor={s.color} stopOpacity={0.01} />
                  </linearGradient>
                ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="label"
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
              minTickGap={16}
            />
            <YAxis
              tickFormatter={tickFormatter}
              tick={{ fill: tickColor, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              width={64}
            />
            <Tooltip content={<CustomTooltip unit={unit} />} />
            {series.map((s) =>
              s.kind === 'area' ? (
                <Area
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stackId={s.stackId || undefined}
                  stroke={s.color}
                  strokeWidth={2}
                  fill={`url(#grad-${s.key})`}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              ) : (
                <Line
                  key={s.key}
                  type="monotone"
                  dataKey={s.key}
                  name={s.label}
                  stroke={s.color}
                  strokeWidth={2}
                  strokeDasharray={s.dashed ? '5 4' : undefined}
                  dot={false}
                  activeDot={{ r: 4, strokeWidth: 0 }}
                  isAnimationActive={false}
                />
              )
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {showLegend && series.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
          {series.map((s) => (
            <div key={s.key} className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: s.dashed ? 'transparent' : s.color,
                  border: s.dashed ? `2px dashed ${s.color}` : 'none',
                }}
              />
              <span>{s.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
