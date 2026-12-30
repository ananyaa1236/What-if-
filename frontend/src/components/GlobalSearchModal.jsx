import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, GitBranch, Scale, Search, Sparkles, X } from 'lucide-react';
import { api } from '../lib/api';

const STATIC_ACTIONS = [
  { label: 'Simulation Lab (Butterfly Effect)', hint: 'Causal DAGs & domino maps', to: '/lab', icon: GitBranch },
  { label: 'Decision Arena (₹10L Town Budget)', hint: 'Fixed-budget trade-off simulator', to: '/arena', icon: Scale },
  { label: 'AI Scenario Creator', hint: 'Ask a natural-language question', to: '/ai-creator', icon: Sparkles },
  { label: 'Compare Scenarios', hint: 'Side-by-side comparison', to: '/compare', icon: Compass },
];

export function GlobalSearchModal({ open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [sims, setSims] = useState([]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    api
      .listSimulations()
      .then((res) => setSims(res.items || []))
      .catch(() => {});
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const simItems = sims
      .filter(
        (s) =>
          !q ||
          s.title.toLowerCase().includes(q) ||
          s.short_title.toLowerCase().includes(q) ||
          s.category.toLowerCase().includes(q)
      )
      .map((s) => ({
        label: s.title,
        hint: s.category,
        to: `/simulations/${s.id}`,
        icon: Compass,
      }));
    const actionItems = STATIC_ACTIONS.filter(
      (a) => !q || a.label.toLowerCase().includes(q) || a.hint.toLowerCase().includes(q)
    );
    return [...actionItems, ...simItems].slice(0, 8);
  }, [query, sims]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-20 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-panel dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#E2E8F0] px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 text-[#64748B]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search simulations, Lab graphs, or Decision Arena..."
            className="flex-1 bg-transparent text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none dark:text-white"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-[#64748B]">No matches found.</p>
          ) : (
            results.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.to + item.label}
                  type="button"
                  onClick={() => {
                    navigate(item.to);
                    onClose();
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0 text-[#635BFF]" />
                    <span>
                      <span className="block text-sm font-medium text-[#111827] dark:text-white">
                        {item.label}
                      </span>
                      <span className="block text-xs text-[#64748B] dark:text-slate-400">
                        {item.hint}
                      </span>
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
