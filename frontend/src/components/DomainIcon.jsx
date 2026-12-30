import React from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  Leaf,
  PiggyBank,
  TrainFront,
  TrendingUp,
} from 'lucide-react';

const ICON_MAP = {
  'piggy-bank': PiggyBank,
  'trending-up': TrendingUp,
  'book-open': BookOpen,
  leaf: Leaf,
  'train-front': TrainFront,
  'bar-chart-3': BarChart3,
};

const CATEGORY_STYLES = {
  'Money & Lifestyle':
    'bg-indigo-50 text-[#635BFF] border-indigo-100 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/25',
  'Education & Productivity':
    'bg-sky-50 text-sky-600 border-sky-100 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/25',
  Environment:
    'bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/25',
  'Cities & Society':
    'bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/25',
  'Business & Technology':
    'bg-violet-50 text-violet-600 border-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/25',
};

export function DomainIcon({ icon, category, size = 'md' }) {
  const Icon = ICON_MAP[icon] || Compass;
  const colorClass =
    CATEGORY_STYLES[category] ||
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  const boxClass = size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-11 w-11 rounded-xl' : 'h-10 w-10 rounded-xl';
  const iconClass = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div className={`inline-flex shrink-0 items-center justify-center border ${boxClass} ${colorClass}`}>
      <Icon className={iconClass} strokeWidth={1.9} />
    </div>
  );
}

export function CategoryBadge({ category }) {
  const style =
    CATEGORY_STYLES[category] ||
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {category}
    </span>
  );
}

export function DifficultyBadge({ difficulty }) {
  const styles = {
    Beginner: 'bg-emerald-50 text-emerald-700 border-emerald-200/70 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20',
    Intermediate: 'bg-sky-50 text-sky-700 border-sky-200/70 dark:bg-sky-500/10 dark:text-sky-300 dark:border-sky-500/20',
    Advanced: 'bg-amber-50 text-amber-700 border-amber-200/70 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
        styles[difficulty] || styles.Beginner
      }`}
    >
      {difficulty}
    </span>
  );
}
