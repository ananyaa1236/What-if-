import React, { useMemo } from 'react';

const DOMAIN_HUES = {
  'daily-savings': '#22D3EE',
  'monthly-investment': '#38BDF8',
  'study-time': '#818CF8',
  'plastic-reduction': '#22C55E',
  'public-transport': '#F59E0B',
  'product-pricing': '#A78BFA',
};

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * Generates a deterministic SVG visual fingerprint ("Scenario DNA") from an
 * experiment's model ID, version, and input parameter values.
 */
export function ScenarioDNA({ experiment, size = 56 }) {
  const dna = useMemo(() => {
    const simId = experiment?.simulation_id || 'default';
    const accent = DOMAIN_HUES[simId] || '#7C5CFF';
    const entries = Object.entries(experiment?.input_parameters || {}).sort(([a], [b]) =>
      a.localeCompare(b)
    );
    const seedStr = `${simId}:${experiment?.model_version || '1.1.0'}:${entries.map(([k, v]) => `${k}=${v}`).join('|')}`;
    const baseHash = hashSeed(seedStr);
    const shortCode = (baseHash % 0xffffff).toString(16).toUpperCase().padStart(6, '0');

    const spokes = Math.max(6, entries.length * 2);
    const cx = 36;
    const cy = 36;
    const points = [];
    for (let i = 0; i < spokes; i += 1) {
      const entry = entries[i % Math.max(1, entries.length)];
      const localHash = hashSeed(`${seedStr}:${i}:${entry?.[1] ?? 1}`);
      const norm = 0.35 + ((localHash % 100) / 100) * 0.62;
      const r = norm * 28;
      const a = (Math.PI * 2 * i) / spokes - Math.PI / 2;
      points.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
    }
    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ') + ' Z';
    return { accent, points, pathD, shortCode, spokes };
  }, [experiment]);

  return (
    <div className="inline-flex flex-col items-center gap-1" title={`Scenario DNA #${dna.shortCode}`}>
      <svg width={size} height={size} viewBox="0 0 72 72" className="shrink-0 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] dark:border-slate-800 dark:bg-[#070B14]">
        <circle cx="36" cy="36" r="28" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="0.7" />
        <circle cx="36" cy="36" r="16" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="0.7" />
        <path d={dna.pathD} fill={`${dna.accent}28`} stroke={dna.accent} strokeWidth="1.6" strokeLinejoin="round" />
        {dna.points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="1.8" fill={i % 2 === 0 ? dna.accent : '#7C5CFF'} />
        ))}
      </svg>
      <span className="font-mono text-[9px] text-[#64748B] dark:text-slate-400">#{dna.shortCode}</span>
    </div>
  );
}
