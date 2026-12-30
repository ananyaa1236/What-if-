import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { CategoryBadge, DifficultyBadge, DomainIcon } from './DomainIcon';

export function SimulationCard({ simulation }) {
  return (
    <article className="group flex h-full flex-col rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-subtle transition-all hover:border-[#635BFF]/40 hover:shadow-card dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-indigo-500/50">
      <div className="flex items-start justify-between gap-3">
        <DomainIcon icon={simulation.icon} category={simulation.category} />
        <div className="flex items-center gap-1.5">
          {simulation.is_mvp && (
            <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-[#635BFF] dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
              Core model
            </span>
          )}
          <DifficultyBadge difficulty={simulation.difficulty} />
        </div>
      </div>

      <div className="mt-4 flex-1">
        <CategoryBadge category={simulation.category} />
        <h3 className="mt-2.5 font-display text-lg font-semibold leading-snug text-[#111827] dark:text-white">
          {simulation.title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
          {simulation.description}
        </p>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-4 dark:border-slate-800">
        <span className="text-xs font-medium text-[#64748B] dark:text-slate-400">
          {simulation.classification} model
        </span>
        <Link
          to={`/simulations/${simulation.id}`}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#635BFF] transition-transform group-hover:translate-x-0.5 dark:text-indigo-400"
        >
          Explore
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
