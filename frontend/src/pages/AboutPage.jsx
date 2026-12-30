import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Cpu, Layers, ShieldCheck } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] sm:text-4xl dark:text-white">
        About WHAT IF?
      </h1>
      <p className="mt-3 text-base leading-relaxed text-[#64748B] dark:text-slate-400">
        WHAT IF? is an interactive scenario simulation platform designed to make everyday and
        systems-level trade-offs tangible. Instead of static calculators or black-box predictions,
        it lets you adjust variables, compare alternatives, and inspect every assumption behind a result.
      </p>

      {/* Architecture flow */}
      <section className="mt-10 rounded-2xl border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Layers className="h-5 w-5 text-[#635BFF]" />
          <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
            How the simulation engine works
          </h2>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-4">
          {[
            { label: '1. Inputs', desc: 'Sliders or natural-language questions parsed into structured JSON.' },
            { label: '2. Validation', desc: 'Pydantic schemas enforce units, types, and realistic parameter bounds.' },
            { label: '3. Calculation', desc: 'Modular Python + NumPy formulas compute timeline and sensitivity outputs.' },
            { label: '4. Reality Check', desc: 'Every run publishes assumptions, ignored variables, and limitations.' },
          ].map((node) => (
            <div
              key={node.label}
              className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <p className="font-display text-sm font-semibold text-[#111827] dark:text-white">{node.label}</p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">{node.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Responsible AI */}
      <section id="ai-policy" className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-5 w-5 text-[#635BFF]" />
          <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
            How AI is used (and not used)
          </h2>
        </div>
        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
          <li>
            <strong>Parameter extraction only:</strong> AI maps your question to a supported domain model and proposes default inputs for you to inspect and edit.
          </li>
          <li>
            <strong>Zero invented numbers:</strong> AI is never allowed to compute outcomes, invent interest returns, or guess environmental savings.
          </li>
          <li>
            <strong>Honest boundaries:</strong> When a question falls outside the verified backend models, the creator explains that limitation instead of faking an answer.
          </li>
          <li>
            <strong>Modular provider design:</strong> The backend ships with a deterministic Demo Parser Mode and supports connecting an external LLM provider strictly via server-side environment variables.
          </li>
        </ul>
      </section>

      {/* Limitations */}
      <section id="limitations" className="mt-6 rounded-2xl border border-amber-200/80 bg-amber-50/60 p-6 dark:border-amber-500/30 dark:bg-amber-500/10">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          <h2 className="font-display text-lg font-semibold text-[#111827] dark:text-white">
            Why results are not guaranteed predictions
          </h2>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[#475569] dark:text-slate-300">
          Every model simplifies reality. Interest rates change, markets fluctuate, learning plateaus,
          waste weights vary by packaging, and city transit shifts trigger complex behavioral feedback.
          Treat WHAT IF? outputs as structured thinking tools — labeled explicitly as{' '}
          <strong>illustrations</strong> or <strong>estimates</strong> — never as financial, policy, or
          academic guarantees.
        </p>
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2E8F0] pt-6 dark:border-slate-800">
        <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
          PostgreSQL-ready SQLAlchemy schema with zero-friction local SQLite MVP mode.
        </div>
        <Link
          to="/explore"
          className="rounded-xl bg-[#635BFF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5349F5]"
        >
          Explore Simulations
        </Link>
      </div>
    </div>
  );
}
