import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Atom,
  BarChart3,
  BookOpen,
  Cpu,
  Globe2,
  Leaf,
  Orbit,
  Share2,
  Wallet,
} from 'lucide-react';

const CATEGORIES = [
  'All',
  'Finance',
  'Education',
  'Environment',
  'Society',
  'Business',
  'Technology',
  'Science',
  'Space',
];

const CAT_ICONS = {
  Finance: Wallet,
  Education: BookOpen,
  Environment: Leaf,
  Society: Globe2,
  Business: BarChart3,
  Technology: Cpu,
  Science: Atom,
  Space: Orbit,
};

const FEED_ITEMS = [
  {
    id: 'save-200-10y',
    category: 'Finance',
    title: 'What if you saved ₹200 a day for 10 years?',
    description: 'See how compounding separates your cash deposits from estimated returns at 6.5% p.a.',
    executable: true,
    badge: 'Executable model',
    to: `/simulations/daily-savings?params=${encodeURIComponent(btoa(JSON.stringify({ daily_saving: 200, years: 10, annual_rate: 6.5, compounding: 'monthly' })))}`,
  },
  {
    id: 'sip-inflation',
    category: 'Finance',
    title: 'What if inflation averaged 6% on a ₹10k monthly SIP?',
    description: 'Compare nominal future wealth against today’s actual purchasing power over 20 years.',
    executable: true,
    badge: 'Executable model',
    to: `/simulations/monthly-investment?params=${encodeURIComponent(btoa(JSON.stringify({ monthly_amount: 10000, years: 20, expected_annual_return: 11, annual_inflation: 6 })))}`,
  },
  {
    id: 'study-90m',
    category: 'Education',
    title: 'What if every student studied 90 extra minutes daily?',
    description: 'Convert daily consistency and focus efficiency into annual deep-learning hours.',
    executable: true,
    badge: 'Executable model',
    to: `/simulations/study-time?params=${encodeURIComponent(btoa(JSON.stringify({ daily_minutes: 90, days_per_week: 6, duration_weeks: 52, focus_efficiency: 80, prior_hours: 0 })))}`,
  },
  {
    id: 'plastic-50-hh',
    category: 'Environment',
    title: 'What if 50 households cut single-use plastic by 70%?',
    description: 'Estimate kilograms of bottles, bags, packaging, and midpoint CO₂e avoided in 5 years.',
    executable: true,
    badge: 'Executable model',
    to: `/simulations/plastic-reduction?params=${encodeURIComponent(btoa(JSON.stringify({ bottles_per_week: 10, bags_per_week: 14, packaging_items_per_week: 12, reduction_pct: 70, household_count: 50, years: 5 })))}`,
  },
  {
    id: 'transit-30',
    category: 'Society',
    title: 'What if a city increased public transport usage by 30%?',
    description: 'Quantify daily cars removed, vehicle-km avoided, and annual CO₂ savings.',
    executable: true,
    badge: 'Executable model',
    to: `/simulations/public-transport?params=${encodeURIComponent(btoa(JSON.stringify({ city_commuters_k: 200, current_car_share_pct: 55, shift_to_transit_pct: 30, avg_roundtrip_km: 16, working_days_per_year: 240 })))}`,
  },
  {
    id: 'town-10l',
    category: 'Society',
    title: 'What if you had ₹10 lakh to upgrade a small town?',
    description: 'Balance water, education, transit, waste, and infrastructure inside a fixed budget cap.',
    executable: true,
    badge: 'Decision Arena',
    to: '/arena',
  },
  {
    id: 'petrol-15',
    category: 'Business',
    title: 'What if petrol prices spiked 15% overnight?',
    description: 'Trace the domino cascade from fuel price through freight and retail to household budgets.',
    executable: true,
    badge: 'Ripple DAG',
    to: '/lab?chain=petrol-price-ripple',
  },
  {
    id: 'price-hike-25',
    category: 'Business',
    title: 'What if a SaaS or retail product raised prices by 25%?',
    description: 'Test constant-elasticity demand drop against higher per-unit gross margins.',
    executable: true,
    badge: 'Executable model',
    to: `/simulations/product-pricing?params=${encodeURIComponent(btoa(JSON.stringify({ unit_price: 625, baseline_units_monthly: 1000, unit_variable_cost: 250, monthly_fixed_cost: 120000, price_elasticity: -1.2, months: 12 })))}`,
  },
  {
    id: 'tech-ai-study',
    category: 'Technology',
    title: 'What if distraction-blocking tools raised focus efficiency to 95%?',
    description: 'Compare 65% vs 95% focused study efficiency without adding a single extra hour.',
    executable: true,
    badge: 'Executable model',
    to: `/simulations/study-time?params=${encodeURIComponent(btoa(JSON.stringify({ daily_minutes: 60, days_per_week: 6, duration_weeks: 52, focus_efficiency: 95, prior_hours: 0 })))}`,
  },
  {
    id: 'science-gravity',
    category: 'Science',
    title: 'What if gravity suddenly doubled on Earth?',
    description: 'Explores structural limits and why WHAT IF? transparently flags unmodeled physics instead of inventing answers.',
    executable: false,
    badge: 'AI boundary demo',
    to: `/ai-creator?q=${encodeURIComponent('What if gravity suddenly doubled on Earth?')}`,
  },
  {
    id: 'space-mars-comm',
    category: 'Space',
    title: 'What if a city communicated with a Mars colony at 20-min delay?',
    description: 'Conceptual prompt illustrating an unsupported astrophysics/comms model in our current catalog.',
    executable: false,
    badge: 'Concept prompt',
    to: `/ai-creator?q=${encodeURIComponent('What if a city communicated with a Mars colony at 20-min delay?')}`,
  },
];

export function DiscoveryPage({ onNotify }) {
  const [category, setCategory] = useState('All');

  const items = useMemo(
    () => (category === 'All' ? FEED_ITEMS : FEED_ITEMS.filter((i) => i.category === category)),
    [category]
  );

  const handleShare = async (item) => {
    const url = `${window.location.origin}${item.to}`;
    try {
      await navigator.clipboard.writeText(url);
      onNotify?.({ type: 'success', message: 'Scenario link copied.' });
    } catch {
      onNotify?.({ type: 'info', message: 'Open the scenario to copy its URL.' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
          What If? Discovery Feed
        </h1>
        <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
          Curated hypothetical questions spanning finance, science, society, environment, business, technology, and space. Executable scenarios launch real backend models; unsupported concepts demonstrate honest AI boundary handling.
        </p>
      </div>

      {/* Category Filter Bar */}
      <div className="mt-6 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'border-[#635BFF] bg-[#635BFF] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-slate-300 dark:border-slate-700 dark:bg-[#0C1220] dark:text-slate-300'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Feed Grid */}
      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => {
          const Icon = CAT_ICONS[item.category] || Globe2;
          return (
            <article
              key={item.id}
              className="quantum-panel flex flex-col rounded-2xl p-5 transition-colors hover:border-[#635BFF]/40"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500/15 text-[#635BFF] dark:text-cyan-300">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-semibold text-[#64748B] dark:text-slate-300">
                    {item.category}
                  </span>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    item.executable
                      ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-amber-400/35 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {item.badge}
                </span>
              </div>

              <h2 className="mt-4 font-display text-base font-semibold leading-snug text-[#111827] dark:text-white">
                {item.title}
              </h2>
              <p className="mt-2 flex-1 text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
                {item.description}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-3.5 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleShare(item)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#111827] dark:hover:text-white"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share
                </button>
                <Link
                  to={item.to}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#635BFF] hover:underline dark:text-cyan-300"
                >
                  {item.executable ? 'Open simulation' : 'Inspect boundary'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
