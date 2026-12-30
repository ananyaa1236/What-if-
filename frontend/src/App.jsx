import React, { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { Toast } from './components/Toast';
import { AboutPage } from './pages/AboutPage';
import { AICreatorPage } from './pages/AICreatorPage';
import { ComparePage } from './pages/ComparePage';
import { DecisionArenaPage } from './pages/DecisionArenaPage';
import { DiscoveryPage } from './pages/DiscoveryPage';
import { ExperimentsPage } from './pages/ExperimentsPage';
import { ExplorePage } from './pages/ExplorePage';
import { LandingPage } from './pages/LandingPage';
import { SimulationLabPage } from './pages/SimulationLabPage';
import { WorkspacePage } from './pages/WorkspacePage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const [toast, setToast] = useState(null);
  const handleNotify = useCallback((next) => setToast(next), []);
  const handleDismiss = useCallback(() => setToast(null), []);

  return (
    <MotionConfig reducedMotion="user">
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#111827] dark:bg-[#070B14] dark:text-[#F8FAFC]">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/explore" element={<ExplorePage />} />
          <Route path="/discover" element={<DiscoveryPage onNotify={handleNotify} />} />
          <Route path="/lab" element={<SimulationLabPage />} />
          <Route path="/arena" element={<DecisionArenaPage />} />
          <Route path="/simulations/:id" element={<WorkspacePage onNotify={handleNotify} />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/ai-creator" element={<AICreatorPage onNotify={handleNotify} />} />
          <Route path="/experiments" element={<ExperimentsPage onNotify={handleNotify} />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<LandingPage />} />
        </Routes>
      </main>
      <Footer />
      <Toast toast={toast} onDismiss={handleDismiss} />
    </div>
    </MotionConfig>
  );
}
