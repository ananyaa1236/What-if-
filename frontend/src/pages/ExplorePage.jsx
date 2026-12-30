import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Sparkles } from 'lucide-react';
import { SimulationCard } from '../components/SimulationCard';
import { api } from '../lib/api';

const DOMAIN_FILTERS = [
  'All',
  'Money & Lifestyle',
  'Education & Productivity',
  'Environment',
  'Cities & Society',
  'Business & Technology',
];

export function ExplorePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || 'All';

  const [category, setCategory] = useState(
    DOMAIN_FILTERS.includes(initialCategory) ? initialCategory : 'All'
  );
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('All');
  const [sort, setSort] = useState('featured');
  const [simulations, setSimulations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const paramCat = searchParams.get('category');
    if (paramCat && DOMAIN_FILTERS.includes(paramCat) && paramCat !== category) {
      setCategory(paramCat);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      api
        .listSimulations({ category, search, difficulty, sort })
        .then((res) => {
          if (active) setSimulations(res.items || []);
        })
        .catch((err) => {
          if (active) setError(err.message || 'Unable to load simulations from the backend.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [category, search, difficulty, sort]);

  const handleCategoryClick = (cat) => {
    setCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', cat);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            Explore simulations
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            Every simulation runs a deterministic mathematical model with transparent assumptions and baseline comparisons.
          </p>
        </div>
        <Link
          to="/ai-creator"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#111827] shadow-subtle hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:hover:bg-slate-800"
        >
          <Sparkles className="h-4 w-4 text-[#635BFF]" />
          Build from a question
        </Link>
      </div>

      {/* Controls */}
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search simulations by topic, question, or domain..."
              aria-label="Search simulations"
              className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2.5 pl-10 pr-4 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:border-[#635BFF] focus:outline-none focus:ring-2 focus:ring-[#635BFF]/20 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div className="flex gap-2">
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              aria-label="Filter by difficulty"
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#111827] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="All">All levels</option>
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>

            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort simulations"
              className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2.5 text-sm text-[#111827] focus:border-[#635BFF] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="featured">Sort: Featured</option>
              <option value="name">Sort: Title (A–Z)</option>
              <option value="difficulty">Sort: Difficulty</option>
              <option value="category">Sort: Domain</option>
            </select>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2">
          {DOMAIN_FILTERS.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategoryClick(cat)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? 'border-[#635BFF] bg-[#635BFF] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300 hover:text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {error ? (
        <div className="mt-8 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200">
          <p className="font-semibold">Could not reach the simulation backend.</p>
          <p className="mt-1 opacity-90">{error}. Make sure the FastAPI server is running on port 8000.</p>
        </div>
      ) : loading ? (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-60 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : simulations.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#E2E8F0] bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <p className="font-display text-base font-semibold text-[#111827] dark:text-white">
            No matching simulations found
          </p>
          <p className="mt-1 text-sm text-[#64748B] dark:text-slate-400">
            Try clearing your search or switching to another domain filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setDifficulty('All');
              handleCategoryClick('All');
            }}
            className="mt-4 rounded-lg bg-[#635BFF] px-4 py-2 text-sm font-medium text-white hover:bg-[#5349F5]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          <p className="mt-6 text-xs text-[#64748B] dark:text-slate-400">
            Showing <span className="tabular-nums font-semibold text-[#111827] dark:text-white">{simulations.length}</span>{' '}
            {simulations.length === 1 ? 'simulation' : 'simulations'}
          </p>
          <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {simulations.map((sim) => (
              <SimulationCard key={sim.id} simulation={sim} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
