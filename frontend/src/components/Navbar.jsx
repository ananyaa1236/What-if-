import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, Moon, Search, Shuffle, Sparkles, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { pickRandomWhatIf } from '../lib/randomPrompts';
import { GlobalSearchModal } from './GlobalSearchModal';

const NAV_LINKS = [
  { to: '/discover', label: 'Discover' },
  { to: '/explore', label: 'Explore' },
  { to: '/lab', label: 'Lab' },
  { to: '/compare', label: 'Compare' },
  { to: '/arena', label: 'Arena' },
  { to: '/experiments', label: 'Experiments' },
];

export function Navbar() {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const handleRandom = () => {
    const pick = pickRandomWhatIf(location.pathname + location.search);
    navigate(pick.to);
    setMobileOpen(false);
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#070B14]/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[#111827] transition-opacity hover:opacity-85 dark:text-white"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635BFF] text-sm font-bold text-white shadow-sm">
            ?
          </span>
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap">
            WHAT IF<span className="text-[#635BFF]">?</span>
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-0.5 md:flex lg:gap-1" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors lg:px-3 ${
                  isActive
                    ? 'bg-indigo-50 text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300'
                    : 'text-[#64748B] hover:bg-slate-100 hover:text-[#111827] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Global search"
            title="Search (Ctrl+K)"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#64748B] transition-colors hover:bg-slate-50 hover:text-[#111827] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Search</span>
            <kbd className="hidden rounded border border-[#E2E8F0] px-1 py-0.5 font-mono text-[10px] text-[#94A3B8] lg:inline dark:border-slate-600">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={handleRandom}
            title="Discover a random scenario"
            aria-label="Random What If"
            className="hidden h-9 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-medium text-[#111827] transition-colors hover:border-cyan-400/50 hover:text-cyan-600 md:inline-flex dark:border-slate-700/80 dark:bg-[#0C1220] dark:text-cyan-300 dark:hover:bg-slate-800"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">Random</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] transition-colors hover:bg-slate-50 hover:text-[#111827] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            to="/ai-creator"
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#635BFF] px-3 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#5349F5] lg:inline-flex lg:px-3.5"
          >
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            Create Scenario
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] md:hidden dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2E8F0] bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-[#0F172A]">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-50 text-[#635BFF] dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-[#64748B] hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/ai-creator"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#635BFF] px-3.5 py-2.5 text-sm font-medium text-white"
            >
              <Sparkles className="h-4 w-4" />
              Create Your Own Scenario
            </Link>
          </nav>
        </div>
      )}
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
