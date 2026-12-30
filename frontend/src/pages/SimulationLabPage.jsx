import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import {
  ArrowRight,
  GitBranch,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Target,
  Dices,
  Scale,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { api } from '../lib/api';

function ButterflyNode({ data }) {
  const roleColors = {
    root: 'border-[#635BFF] ring-2 ring-[#635BFF]/20 bg-indigo-50/70 dark:bg-indigo-500/15',
    direct: 'border-sky-300 dark:border-sky-500/50 bg-white dark:bg-slate-900',
    indirect: 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900',
    outcome: 'border-emerald-400 dark:border-emerald-500/60 bg-emerald-50/60 dark:bg-emerald-500/15',
  };

  const badgeColors = {
    'Input variable': 'bg-indigo-100 text-[#4338CA] dark:bg-indigo-500/20 dark:text-indigo-300',
    'Mathematical identity': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300',
    'Empirical midpoint': 'bg-sky-100 text-sky-700 dark:bg-sky-500/20 dark:text-sky-300',
    'Illustrative assumption': 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  };

  const highlightRing = data.isRippleWave
    ? 'ring-2 ring-cyan-400 border-cyan-400 animate-ripple-pulse'
    : data.isSelected
      ? 'ring-2 ring-[#635BFF] border-[#635BFF]'
      : data.isDownstream
        ? 'ring-2 ring-amber-400/70 border-amber-400'
        : '';

  return (
    <div
      className={`w-[215px] cursor-pointer rounded-xl border px-3.5 py-3 shadow-card transition-all ${
        roleColors[data.role] || roleColors.indirect
      } ${highlightRing}`}
    >
      <Handle type="target" position={Position.Left} className="!h-2.5 !w-2.5 !bg-[#635BFF]" />
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-semibold leading-tight text-[#64748B] dark:text-slate-400">
          {data.label}
        </span>
        <span className="text-[10px] font-mono text-[#94A3B8]">L{data.level}</span>
      </div>
      <p className="tabular-nums mt-1 font-display text-base font-bold text-[#111827] dark:text-white">
        {data.display_value}
      </p>
      <span
        className={`mt-2 inline-block rounded px-1.5 py-0.5 text-[10px] font-medium ${
          badgeColors[data.evidence] || badgeColors['Illustrative assumption']
        }`}
      >
        {data.evidence}
      </span>
      <Handle type="source" position={Position.Right} className="!h-2.5 !w-2.5 !bg-[#635BFF]" />
    </div>
  );
}

const NODE_TYPES = { butterfly: ButterflyNode };

function computeDownstream(selectedId, edges) {
  if (!selectedId) return { nodes: new Set(), edges: new Set() };
  const downstreamNodes = new Set();
  const downstreamEdges = new Set();
  const stack = [selectedId];
  const visited = new Set([selectedId]);

  while (stack.length) {
    const cur = stack.pop();
    for (const edge of edges) {
      if (edge.source === cur) {
        downstreamEdges.add(edge.id);
        if (!visited.has(edge.target)) {
          visited.add(edge.target);
          downstreamNodes.add(edge.target);
          stack.push(edge.target);
        }
      }
    }
  }
  return { nodes: downstreamNodes, edges: downstreamEdges };
}

function layoutGraphNodes(apiNodes, selectedId, downstreamSet, rippleLevel) {
  // Group nodes cleanly by topological level (left -> right DAG columns)
  const byLevel = {};
  for (const n of apiNodes) {
    byLevel[n.level] = byLevel[n.level] || [];
    byLevel[n.level].push(n);
  }

  const colSpacing = 270;
  const rowSpacing = 148;
  const positioned = [];

  for (const [lvlStr, group] of Object.entries(byLevel)) {
    const lvl = Number(lvlStr);
    const totalHeight = (group.length - 1) * rowSpacing;
    group.forEach((node, idx) => {
      positioned.push({
        id: node.id,
        type: 'butterfly',
        position: {
          x: lvl * colSpacing + 20,
          y: 190 - totalHeight / 2 + idx * rowSpacing,
        },
        data: {
          ...node,
          isSelected: node.id === selectedId,
          isDownstream: downstreamSet.has(node.id),
          isRippleWave: rippleLevel !== null && node.level <= rippleLevel,
        },
      });
    });
  }
  return positioned;
}

export function SimulationLabPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();
  const initialChain = searchParams.get('chain') || 'petrol-price-ripple';

  const [chains, setChains] = useState([]);
  const [chainId, setChainId] = useState(initialChain);
  const [overrides, setOverrides] = useState({});
  const [graphData, setGraphData] = useState(null);
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [rippleLevel, setRippleLevel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const triggerRippleWave = useCallback(() => {
    const maxLvl = Math.max(0, ...(graphData?.nodes || []).map((n) => n.level));
    setRippleLevel(0);
    for (let lvl = 1; lvl <= maxLvl; lvl += 1) {
      setTimeout(() => setRippleLevel(lvl), lvl * 380);
    }
    setTimeout(() => setRippleLevel(null), (maxLvl + 2) * 380);
  }, [graphData?.nodes]);

  useEffect(() => {
    api
      .listButterflyChains()
      .then((res) => setChains(res.items || []))
      .catch(() => {});
  }, []);

  const evaluate = useCallback(async (id, nextOverrides) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.evaluateButterflyChain(id, nextOverrides);
      setGraphData(data);
      setSelectedNodeId((prev) =>
        prev && data.nodes.some((n) => n.id === prev) ? prev : data.nodes[0]?.id || null
      );
    } catch (err) {
      setError(err.message || 'Unable to load causal dependency graph.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      evaluate(chainId, overrides);
    }, 120);
    return () => clearTimeout(timer);
  }, [chainId, overrides, evaluate]);

  const handleChainSwitch = (nextId) => {
    setChainId(nextId);
    setOverrides({});
    setSelectedNodeId(null);
    searchParams.set('chain', nextId);
    setSearchParams(searchParams, { replace: true });
  };

  const downstream = useMemo(
    () => computeDownstream(selectedNodeId, graphData?.edges || []),
    [selectedNodeId, graphData?.edges]
  );

  const flowNodes = useMemo(
    () => (graphData ? layoutGraphNodes(graphData.nodes, selectedNodeId, downstream.nodes, rippleLevel) : []),
    [graphData, selectedNodeId, downstream.nodes, rippleLevel]
  );

  const flowEdges = useMemo(
    () =>
      (graphData?.edges || []).map((e) => {
        const isHighlighted = downstream.edges.has(e.id);
        return {
          id: e.id,
          source: e.source,
          target: e.target,
          label: e.label,
          animated: isHighlighted || e.kind === 'direct',
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: isHighlighted ? '#F59E0B' : '#635BFF',
          },
          style: {
            stroke: isHighlighted ? '#F59E0B' : e.kind === 'direct' ? '#635BFF' : '#94A3B8',
            strokeWidth: isHighlighted ? 2.8 : 1.9,
          },
          labelStyle: {
            fill: isDark ? '#E2E8F0' : '#334155',
            fontSize: 11,
            fontWeight: 600,
          },
          labelBgStyle: {
            fill: isDark ? '#0F172A' : '#FFFFFF',
            fillOpacity: 0.9,
          },
        };
      }),
    [graphData?.edges, downstream.edges, isDark]
  );

  const selectedNode = useMemo(
    () => graphData?.nodes?.find((n) => n.id === selectedNodeId) || null,
    [graphData, selectedNodeId]
  );

  const editableRootNode = useMemo(
    () => graphData?.nodes?.find((n) => n.role === 'root') || null,
    [graphData]
  );

  const handleOverrideChange = (key, value) => {
    setOverrides((prev) => ({ ...prev, [key]: Number(value) }));
    triggerRippleWave();
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-[#635BFF] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
            <GitBranch className="h-3.5 w-3.5" />
            Butterfly Effect & Domino Map
          </span>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            Simulation Lab
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#64748B] dark:text-slate-400">
            Change one initial variable and trace how direct and indirect effects propagate across a cycle-free dependency graph. Click any node to inspect its formula and highlight downstream impacts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerRippleWave}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#635BFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5349F5] dark:bg-cyan-500 dark:text-[#070B14] dark:hover:bg-cyan-400"
          >
            Pulse Ripple Wave
          </button>
          <button
            type="button"
            onClick={() => setOverrides({})}
            className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset chain
          </button>
        </div>
      </div>

      {/* Chain Selector Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {chains.map((ch) => {
          const active = ch.id === chainId;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => handleChainSwitch(ch.id)}
              className={`rounded-xl border px-3.5 py-2 text-left text-xs transition-colors ${
                active
                  ? 'border-[#635BFF] bg-[#635BFF] text-white shadow-sm'
                  : 'border-[#E2E8F0] bg-white text-[#111827] hover:border-[#635BFF]/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <span className="block font-semibold">{ch.title}</span>
              <span className={`block text-[11px] ${active ? 'text-indigo-100' : 'text-[#64748B] dark:text-slate-400'}`}>
                {ch.node_count} nodes · {ch.edge_count} links
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          {error}
        </div>
      )}

      {/* Summary Banner + Ordered Dependency Sequence */}
      {graphData && (
        <div className="mt-5 space-y-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-4 py-3 text-sm leading-relaxed text-[#334155] dark:border-cyan-400/25 dark:bg-[#0C1928]/85 dark:text-slate-200">
          <p>
            <strong className="text-[#111827] dark:text-white">{graphData.question}</strong>{' '}
            {graphData.summary}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="font-semibold text-[#64748B] dark:text-cyan-300">Propagation sequence:</span>
            {graphData.nodes
              .slice()
              .sort((a, b) => a.level - b.level)
              .map((n, i, arr) => (
                <React.Fragment key={n.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(n.id)}
                    className={`rounded-md px-2 py-0.5 font-medium transition-colors ${
                      rippleLevel !== null && n.level <= rippleLevel
                        ? 'bg-cyan-400 text-[#070B14]'
                        : n.id === selectedNodeId
                          ? 'bg-[#635BFF] text-white'
                          : 'bg-white/80 text-[#334155] hover:bg-white dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    L{n.level}: {n.label}
                  </button>
                  {i < arr.length - 1 && <span className="text-[#94A3B8]">→</span>}
                </React.Fragment>
              ))}
          </div>
        </div>
      )}

      {/* Interactive Graph + Inspector */}
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="relative h-[500px] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white lg:col-span-8 dark:border-slate-800 dark:bg-slate-950">
          {loading && !graphData ? (
            <div className="flex h-full items-center justify-center gap-2 text-sm text-[#64748B]">
              <Loader2 className="h-5 w-5 animate-spin text-[#635BFF]" />
              Building causal graph...
            </div>
          ) : (
            <ReactFlow
              nodes={flowNodes}
              edges={flowEdges}
              nodeTypes={NODE_TYPES}
              onNodeClick={(_evt, node) => setSelectedNodeId(node.id)}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.45}
              maxZoom={1.5}
              proOptions={{ hideAttribution: true }}
            >
              <Background color={isDark ? '#334155' : '#CBD5E1'} gap={20} size={1} />
              <Controls showInteractive={false} />
            </ReactFlow>
          )}
        </div>

        {/* Node & Rule Inspector */}
        <aside className="space-y-4 lg:col-span-4">
          {editableRootNode && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111827] dark:text-white">
                  Root shock: {editableRootNode.label}
                </span>
                <span className="tabular-nums font-bold text-[#635BFF] dark:text-indigo-400">
                  {editableRootNode.display_value}
                </span>
              </div>
              <input
                type="range"
                aria-label={editableRootNode.label}
                min={editableRootNode.min}
                max={editableRootNode.max}
                step={editableRootNode.step}
                value={overrides[editableRootNode.editable_key] ?? editableRootNode.value}
                onChange={(e) => handleOverrideChange(editableRootNode.editable_key, e.target.value)}
                className="sim-slider mt-3"
              />
              <div className="mt-1 flex justify-between text-[11px] text-[#64748B] dark:text-slate-400">
                <span>{editableRootNode.min}</span>
                <span>{editableRootNode.unit}</span>
                <span>{editableRootNode.max}</span>
              </div>
            </div>
          )}

          {selectedNode && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-medium text-[#64748B] dark:text-slate-400">
                    Level {selectedNode.level} · {selectedNode.role} node
                  </span>
                  <h2 className="mt-0.5 font-display text-lg font-semibold text-[#111827] dark:text-white">
                    {selectedNode.label}
                  </h2>
                </div>
                <span className="tabular-nums font-display text-lg font-bold text-[#635BFF] dark:text-indigo-400">
                  {selectedNode.display_value}
                </span>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                {selectedNode.description}
              </p>

              {selectedNode.sub_metric && (
                <p className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
                  {selectedNode.sub_metric}
                </p>
              )}

              <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-slate-800 dark:bg-slate-950">
                <p className="text-[10px] font-semibold text-[#64748B] dark:text-slate-400">
                  Mathematical rule ({selectedNode.evidence})
                </p>
                <p className="mt-1 font-mono text-xs text-[#111827] dark:text-slate-200">
                  {selectedNode.formula}
                </p>
              </div>

              {selectedNode.editable_key && selectedNode.id !== editableRootNode?.id && (
                <div className="mt-4 border-t border-[#E2E8F0] pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <label className="font-medium text-[#111827] dark:text-slate-200">
                      Adjust assumption
                    </label>
                    <span className="tabular-nums font-semibold text-[#635BFF]">
                      {overrides[selectedNode.editable_key] ??
                        graphData?.inputs?.[selectedNode.editable_key]}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={selectedNode.min}
                    max={selectedNode.max}
                    step={selectedNode.step}
                    value={
                      overrides[selectedNode.editable_key] ??
                      graphData?.inputs?.[selectedNode.editable_key] ??
                      selectedNode.min
                    }
                    onChange={(e) => handleOverrideChange(selectedNode.editable_key, e.target.value)}
                    className="sim-slider mt-2"
                  />
                </div>
              )}

              <div className="mt-4 flex items-center gap-1.5 text-[11px] text-[#64748B] dark:text-slate-400">
                <Info className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  {downstream.nodes.size} downstream {downstream.nodes.size === 1 ? 'node' : 'nodes'} highlighted in amber.
                </span>
              </div>
            </div>
          )}

          {graphData?.assumptions?.length > 0 && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-white">
                <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A]" />
                DAG Validation & Assumptions
              </h3>
              <ul className="mt-2 space-y-1.5 text-[11px] leading-relaxed text-[#64748B] dark:text-slate-400">
                {graphData.assumptions.map((a, i) => (
                  <li key={i}>• {a}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      {/* Quick launchers to other Lab capabilities */}
      <section className="mt-10 grid gap-4 md:grid-cols-3">
        {[
          {
            title: 'Reverse Simulation',
            desc: 'Set a goal (like saving ₹1L in 2 years) and solve backward for the required input.',
            icon: Target,
            to: '/simulations/daily-savings?tab=reverse',
          },
          {
            title: 'Uncertainty Explorer',
            desc: 'Run up to 10,000 Monte Carlo iterations with Normal, Uniform, or Triangular ranges.',
            icon: Dices,
            to: '/simulations/daily-savings?tab=uncertainty',
          },
          {
            title: 'Decision Arena',
            desc: 'Distribute a fixed ₹10 lakh town budget and uncover policy trade-offs.',
            icon: Scale,
            to: '/arena',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.to}
              className="group rounded-2xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#635BFF]/40 dark:border-slate-800 dark:bg-slate-900"
            >
              <Icon className="h-5 w-5 text-[#635BFF]" />
              <h3 className="mt-3 font-display text-base font-semibold text-[#111827] dark:text-white">
                {card.title}
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                {card.desc}
              </p>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] group-hover:translate-x-0.5 transition-transform">
                Open tool <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
