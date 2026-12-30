import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Cpu,
  Leaf,
  PiggyBank,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  TrainFront,
} from 'lucide-react';
import { HeroPreview } from '../components/HeroPreview';
import { ParticleField } from '../components/ParticleField';
import { QuantumUniverse } from '../components/QuantumUniverse';
import { SimulationCard } from '../components/SimulationCard';
import { api } from '../lib/api';
import { pickRandomWhatIf } from '../lib/randomPrompts';

const DOMAINS = [
  {
    name: 'Money & Lifestyle',
    description: 'Daily savings habits, compounding horizons, and inflation-adjusted investing.',
    icon: PiggyBank,
    color: 'text-[#635BFF] bg-indigo-50 dark:bg-indigo-500/15 dark:text-indigo-300',
  },
  {
    name: 'Education & Productivity',
    description: 'Daily study accumulation, focus efficiency, and long-term practice output.',
    icon: BookOpen,
    color: 'text-sky-600 bg-sky-50 dark:bg-sky-500/15 dark:text-sky-300',
  },
  {
    name: 'Environment',
    description: 'Household plastic reduction, waste mass balance, and avoided emissions.',
    icon: Leaf,
    color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  {
    name: 'Cities & Society',
    description: 'Public transit mode shifts, private car reductions, and urban CO₂ estimates.',
    icon: TrainFront,
    color: 'text-amber-600 bg-amber-50 dark:bg-amber-500/15 dark:text-amber-300',
  },
  {
    name: 'Business & Technology',
    description: 'Pricing trade-offs, demand elasticity, margins, and break-even analysis.',
    icon: BarChart3,
    color: 'text-violet-600 bg-violet-50 dark:bg-violet-500/15 dark:text-violet-300',
  },
];

const STEPS = [
  {
    step: '1',
    title: 'Choose or ask a scenario',
    description: 'Start from a curated template or describe your question in plain language to build a structured configuration.',
    icon: Sparkles,
  },
  {
    step: '2',
    title: 'Adjust variables and run',
    description: 'Fine-tune sliders, inputs, and assumptions. Every calculation runs deterministically on the backend engine.',
    icon: SlidersHorizontal,
  },
  {
    step: '3',
    title: 'Compare and reality-check',
    description: 'Contrast outcomes against your baseline, inspect sensitivity drivers, and review what the model leaves out.',
    icon: ShieldCheck,
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [heroPrompt, setHeroPrompt] = useState('');

  const handleHeroSubmit = (e) => {
    e.preventDefault();
    const q = heroPrompt.trim() || 'What if a city reduced private vehicle usage by 20%?';
    navigate(`/ai-creator?q=${encodeURIComponent(q)}`);
  };

  const handleRandom = () => {
    navigate(pickRandomWhatIf('/').to);
  };

  useEffect(() => {
    let active = true;
    api
      .listSimulations({ sort: 'featured' })
      .then((data) => {
        if (active) {
          setFeatured((data.items || []).slice(0, 3));
        }
      })
      .catch(() => {
        if (active) setFeatured([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Quantum Lab Hero */}
      <section className="lab-grid-bg relative overflow-hidden border-b border-[#E2E8F0] dark:border-slate-800/80">
        <ParticleField density={44} />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-6"
            >
              <p className="inline-flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white/90 px-3 py-1 text-xs font-medium text-[#64748B] backdrop-blur dark:border-cyan-400/25 dark:bg-[#0C1220]/85 dark:text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
                Quantum Lab · Deterministic Simulation Engine
              </p>
              <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-[#111827] sm:text-5xl dark:text-white">
                What if everything could be different?
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#64748B] sm:text-lg dark:text-slate-300">
                Change one variable and explore interconnected outcomes, alternate timelines, and mathematical trade-offs — never AI-invented numbers.
              </p>

              {/* Interactive Natural-Language Scenario Input */}
              <form
                onSubmit={handleHeroSubmit}
                className="quantum-panel mt-6 flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center"
              >
                <input
                  type="text"
                  value={heroPrompt}
                  onChange={(e) => setHeroPrompt(e.target.value)}
                  placeholder="Try: What if petrol prices increased by 15%?"
                  aria-label="Ask a what if scenario"
                  className="flex-1 bg-transparent px-3 py-2 text-sm text-[#111827] placeholder:text-[#94A3B8] focus:outline-none dark:text-white"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5349F5]"
                >
                  Simulate
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  to="/explore"
                  className="inline-flex items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0C1220] dark:text-white dark:hover:bg-slate-800"
                >
                  Explore Simulations
                </Link>
                <button
                  type="button"
                  onClick={handleRandom}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-4 py-2.5 text-sm font-semibold text-cyan-700 hover:bg-cyan-400/20 dark:text-cyan-300"
                >
                  <Shuffle className="h-4 w-4" />
                  Random What If
                </button>
                <Link
                  to="/arena"
                  className="px-2 py-2 text-sm font-semibold text-[#635BFF] hover:underline dark:text-indigo-400"
                >
                  Decision Arena
                </Link>
              </div>

              <div className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-[#E2E8F0] pt-6 dark:border-slate-800">
                <div>
                  <p className="tabular-nums font-display text-xl font-bold text-[#111827] dark:text-white">6</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">Executable models</p>
                </div>
                <div>
                  <p className="tabular-nums font-display text-xl font-bold text-[#111827] dark:text-cyan-300">3</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">Ripple-effect DAGs</p>
                </div>
                <div>
                  <p className="font-display text-xl font-bold text-[#16A34A] dark:text-emerald-400">100%</p>
                  <p className="text-xs text-[#64748B] dark:text-slate-400">Deterministic math</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="lg:col-span-6"
            >
              <HeroPreview />
            </motion.div>
          </div>
        </div>
      </section>

      {/* Interactive WHAT IF Universe */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#111827] sm:text-3xl dark:text-white">
              The WHAT IF Universe
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
              Zoom, pan, and click any connected node to inspect how personal, civic, environmental, and business simulations relate.
            </p>
          </div>
          <Link
            to="/lab"
            className="text-sm font-semibold text-[#635BFF] hover:underline dark:text-cyan-300"
          >
            Open Ripple Effect Lab
          </Link>
        </div>
        <QuantumUniverse height={430} />
      </section>

      {/* Featured Simulations */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#111827] sm:text-3xl dark:text-white">
              Featured simulations
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
              Start with our three core MVP models, each complete with sensitivity analysis and a Reality Check.
            </p>
          </div>
          <Link
            to="/explore"
            className="text-sm font-semibold text-[#635BFF] hover:underline dark:text-indigo-400"
          >
            View all simulations
          </Link>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {loading
            ? [1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                />
              ))
            : featured.map((sim) => <SimulationCard key={sim.id} simulation={sim} />)}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y border-[#E2E8F0] bg-white dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-[#111827] sm:text-3xl dark:text-white">
              How WHAT IF? works
            </h2>
            <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
              Designed like an interactive laboratory so every assumption stays visible and editable.
            </p>
          </div>

          <div className="mt-10 grid gap-8 md:grid-cols-3">
            {STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="flex flex-col">
                  <div className="flex items-center gap-3">
                    <span className="tabular-nums flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF] font-display text-sm font-bold text-white">
                      {item.step}
                    </span>
                    <Icon className="h-4 w-4 text-[#64748B] dark:text-slate-400" />
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#111827] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported domains */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold text-[#111827] sm:text-3xl dark:text-white">
            Supported simulation domains
          </h2>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-slate-400">
            Jump straight into any domain to explore runnable models and adjust their assumptions.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {DOMAINS.map((domain) => {
            const Icon = domain.icon;
            return (
              <Link
                key={domain.name}
                to={`/explore?category=${encodeURIComponent(domain.name)}`}
                className="group rounded-xl border border-[#E2E8F0] bg-white p-5 transition-colors hover:border-[#635BFF]/40 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-500/40"
              >
                <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${domain.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-3.5 font-display text-base font-semibold text-[#111827] group-hover:text-[#635BFF] dark:text-white dark:group-hover:text-indigo-400">
                  {domain.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-slate-400">
                  {domain.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Responsible AI architecture callout */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300">
                <Cpu className="h-3.5 w-3.5" />
                Responsible AI scenario parsing
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-[#111827] sm:text-3xl dark:text-white">
                AI translates your question. Math computes the answer.
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#64748B] sm:text-base dark:text-slate-400">
                Unlike chatbots that guess numbers, our AI Scenario Creator only converts natural-language
                prompts into editable, structured simulation inputs. You review every assumption before the
                deterministic Python engine calculates a single result.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/ai-creator"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#635BFF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5349F5]"
                >
                  Try AI Scenario Creator
                </Link>
                <Link
                  to="/about#ai-policy"
                  className="inline-flex items-center rounded-xl border border-[#E2E8F0] px-4 py-2.5 text-sm font-medium text-[#111827] hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Read methodology
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-slate-800 dark:bg-slate-950/70">
                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Example user prompt</p>
                <p className="mt-1 text-sm font-medium text-[#111827] dark:text-white">
                  “What if a city reduced private vehicle usage by 20%?”
                </p>

                <div className="my-4 h-px bg-[#E2E8F0] dark:bg-slate-800" />

                <p className="text-xs font-medium text-[#64748B] dark:text-slate-400">Structured configuration (editable before run)</p>
                <pre className="mt-2 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-white p-3 font-mono text-xs leading-relaxed text-[#111827] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">{`{
  "simulation_id": "public-transport",
  "suggested_parameters": {
    "city_commuters_k": 100,
    "current_car_share_pct": 55,
    "shift_to_transit_pct": 20,
    "avg_roundtrip_km": 16
  }
}`}</pre>
                <p className="mt-2.5 text-[11px] text-[#64748B] dark:text-slate-500">
                  Executed only after confirmation via deterministic FastAPI simulation engine.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
