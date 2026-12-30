import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowUpRight, Compass, GitBranch, Scale, Sparkles } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const UNIVERSE_NODES = [
  {
    id: 'core',
    kind: 'hub',
    label: 'WHAT IF? Core',
    subtitle: 'Deterministic Engine',
    to: '/explore',
    description: 'Central simulation kernel connecting personal, civic, environmental, and economic models.',
    x: 420,
    y: 200,
    accent: '#7C5CFF',
  },
  {
    id: 'daily-savings',
    kind: 'sim',
    label: 'Daily Savings',
    subtitle: 'Money & Lifestyle',
    to: '/simulations/daily-savings',
    description: 'Compound daily contributions and separate principal from estimated interest.',
    x: 110,
    y: 60,
    accent: '#22D3EE',
  },
  {
    id: 'monthly-investment',
    kind: 'sim',
    label: 'Monthly SIP',
    subtitle: 'Money & Lifestyle',
    to: '/simulations/monthly-investment',
    description: 'Nominal vs inflation-adjusted purchasing power over long horizons.',
    x: 80,
    y: 220,
    accent: '#38BDF8',
  },
  {
    id: 'study-time',
    kind: 'sim',
    label: 'Study Accumulation',
    subtitle: 'Education & Focus',
    to: '/simulations/study-time',
    description: 'Convert daily study blocks and focus efficiency into focused annual hours.',
    x: 160,
    y: 360,
    accent: '#818CF8',
  },
  {
    id: 'plastic-reduction',
    kind: 'sim',
    label: 'Plastic Reduction',
    subtitle: 'Environment',
    to: '/simulations/plastic-reduction',
    description: 'Estimate single-use plastic mass and midpoint CO₂e avoided.',
    x: 710,
    y: 55,
    accent: '#22C55E',
  },
  {
    id: 'public-transport',
    kind: 'sim',
    label: 'Public Transport',
    subtitle: 'Cities & Society',
    to: '/simulations/public-transport',
    description: 'Model private car-to-transit mode shifts and annual CO₂ avoided.',
    x: 760,
    y: 205,
    accent: '#F59E0B',
  },
  {
    id: 'product-pricing',
    kind: 'sim',
    label: 'Pricing & Demand',
    subtitle: 'Business & Tech',
    to: '/simulations/product-pricing',
    description: 'Evaluate constant-elasticity demand trade-offs and operating profit.',
    x: 690,
    y: 355,
    accent: '#A78BFA',
  },
  {
    id: 'butterfly',
    kind: 'lab',
    label: 'Petrol Ripple Map',
    subtitle: 'Butterfly Effect DAG',
    to: '/lab?chain=petrol-price-ripple',
    description: 'Trace how a +15% petrol shock cascades through delivery into household spend.',
    x: 420,
    y: 10,
    accent: '#22D3EE',
  },
  {
    id: 'arena',
    kind: 'arena',
    label: 'Decision Arena',
    subtitle: '₹10L Budget Challenge',
    to: '/arena',
    description: 'Balance 5 civic priorities inside a fixed budget cap with trade-off scoring.',
    x: 420,
    y: 395,
    accent: '#EC4899',
  },
];

const UNIVERSE_EDGES = [
  ['core', 'daily-savings', '#22D3EE'],
  ['core', 'monthly-investment', '#38BDF8'],
  ['core', 'study-time', '#818CF8'],
  ['core', 'plastic-reduction', '#22C55E'],
  ['core', 'public-transport', '#F59E0B'],
  ['core', 'product-pricing', '#A78BFA'],
  ['core', 'butterfly', '#22D3EE'],
  ['core', 'arena', '#EC4899'],
  ['daily-savings', 'monthly-investment', '#38BDF8'],
  ['butterfly', 'public-transport', '#F59E0B'],
  ['plastic-reduction', 'arena', '#22C55E'],
  ['public-transport', 'arena', '#F59E0B'],
];

function UniverseNode({ data }) {
  const Icon = data.kind === 'lab' ? GitBranch : data.kind === 'arena' ? Scale : data.kind === 'hub' ? Sparkles : Compass;
  return (
    <div
      className={`cursor-pointer rounded-xl border px-3.5 py-2.5 backdrop-blur transition-all ${
        data.kind === 'hub'
          ? 'w-[185px] bg-[#131B2E]/95 text-white shadow-[0_0_28px_-6px_rgba(124,92,255,0.55)]'
          : 'w-[172px] bg-white/95 text-[#111827] hover:scale-[1.03] dark:bg-[#0C1220]/90 dark:text-white'
      } ${data.isSelected ? 'ring-2 ring-cyan-400' : ''}`}
      style={{
        borderColor: data.isSelected ? '#22D3EE' : `${data.accent}66`,
      }}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !opacity-0" />
      <Handle type="target" position={Position.Top} className="!h-2 !w-2 !opacity-0" />
      <div className="flex items-center gap-2">
        <span
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
          style={{ backgroundColor: `${data.accent}24`, color: data.accent }}
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-xs font-bold">{data.label}</p>
          <p className={`truncate text-[10px] ${data.kind === 'hub' ? 'text-slate-300' : 'text-[#64748B] dark:text-slate-400'}`}>
            {data.subtitle}
          </p>
        </div>
      </div>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !opacity-0" />
      <Handle type="source" position={Position.Bottom} className="!h-2 !w-2 !opacity-0" />
    </div>
  );
}

const NODE_TYPES = { universe: UniverseNode };

export function QuantumUniverse({ height = 430 }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [selectedId, setSelectedId] = useState('daily-savings');

  const flowNodes = useMemo(
    () =>
      UNIVERSE_NODES.map((n) => ({
        id: n.id,
        type: 'universe',
        position: { x: n.x, y: n.y },
        data: { ...n, isSelected: n.id === selectedId },
      })),
    [selectedId]
  );

  const flowEdges = useMemo(
    () =>
      UNIVERSE_EDGES.map(([source, target, color], idx) => {
        const active = source === selectedId || target === selectedId;
        return {
          id: `ue-${idx}`,
          source,
          target,
          animated: active,
          markerEnd: { type: MarkerType.ArrowClosed, color: active ? '#22D3EE' : color },
          style: {
            stroke: active ? '#22D3EE' : color,
            strokeWidth: active ? 2.4 : 1.2,
            strokeOpacity: active ? 0.95 : isDark ? 0.35 : 0.4,
          },
        };
      }),
    [selectedId, isDark]
  );

  const selected = UNIVERSE_NODES.find((n) => n.id === selectedId) || UNIVERSE_NODES[0];

  return (
    <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white dark:border-slate-800/80 dark:bg-[#090F1D]">
      <div className="relative" style={{ height }}>
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          nodeTypes={NODE_TYPES}
          onNodeClick={(_evt, node) => setSelectedId(node.id)}
          fitView
          fitViewOptions={{ padding: 0.16 }}
          minZoom={0.45}
          maxZoom={1.5}
          proOptions={{ hideAttribution: true }}
        >
          <Background color={isDark ? '#1E293B' : '#CBD5E1'} gap={26} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* Docked Selected-Node Bar (never overlaps graph nodes or controls) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white/95 px-4 py-3 dark:border-slate-800 dark:bg-[#0C1220]">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: selected.accent }}
            />
            <p className="font-display text-sm font-semibold text-[#111827] dark:text-white">
              {selected.label}
            </p>
            <span className="hidden text-xs text-[#64748B] sm:inline dark:text-slate-400">
              — {selected.subtitle}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-[#64748B] dark:text-slate-400">
            {selected.description}
          </p>
        </div>
        <Link
          to={selected.to}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#635BFF] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#5349F5]"
        >
          Enter scenario
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
