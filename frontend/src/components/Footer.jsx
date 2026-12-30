import React from 'react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-[#0F172A]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 text-[#111827] dark:text-white">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#635BFF] text-xs font-bold text-white">
                ?
              </span>
              <span className="font-display text-sm font-bold tracking-tight">
                WHAT IF<span className="text-[#635BFF]">?</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
              Change one thing. Explore what could happen. An interactive scenario laboratory built
              on deterministic models and explicit assumptions.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#111827] dark:text-slate-200">Platform</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <Link to="/explore" className="hover:text-[#635BFF]">
                  Explore Simulations
                </Link>
              </li>
              <li>
                <Link to="/compare" className="hover:text-[#635BFF]">
                  Scenario Comparison
                </Link>
              </li>
              <li>
                <Link to="/ai-creator" className="hover:text-[#635BFF]">
                  AI Scenario Creator
                </Link>
              </li>
              <li>
                <Link to="/experiments" className="hover:text-[#635BFF]">
                  My Experiments
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#111827] dark:text-slate-200">Principles</h3>
            <ul className="mt-3 space-y-2 text-sm text-[#64748B] dark:text-slate-400">
              <li>
                <Link to="/about" className="hover:text-[#635BFF]">
                  How the engine works
                </Link>
              </li>
              <li>
                <Link to="/about#ai-policy" className="hover:text-[#635BFF]">
                  Responsible AI use
                </Link>
              </li>
              <li>
                <Link to="/about#limitations" className="hover:text-[#635BFF]">
                  Illustrative disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#E2E8F0] pt-6 text-xs text-[#64748B] sm:flex-row sm:items-center dark:border-slate-800 dark:text-slate-500">
          <p>WHAT IF? Interactive Scenario Simulation Platform — Guest/Demo MVP</p>
          <p>Outputs are illustrative deterministic models, not financial, medical, or policy advice.</p>
        </div>
      </div>
    </footer>
  );
}
