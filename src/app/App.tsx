import { Suspense, lazy, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { CircleHelp } from 'lucide-react';
import { TabBar } from './TabBar';
import { ThemeSync } from './ThemeSync';
import { UpdatePrompt } from './UpdatePrompt';
import { ErrorBoundary } from './ErrorBoundary';
import { FirstRun } from '@/features/onboarding/FirstRun';
import { TimerAlarm } from './TimerAlarm';
import { TodayScreen } from '@/features/today/TodayScreen';
import { RecipesScreen } from '@/features/recipes/RecipesScreen';
import { RecipeDetail } from '@/features/recipes/RecipeDetail';
import { BakeScreen } from '@/features/bake/BakeScreen';
import { StarterScreen } from '@/features/starter/StarterScreen';
import { JournalScreen } from '@/features/journal/JournalScreen';
import { Placeholder } from '@/features/Placeholder';

const RecipeEdit = lazy(() => import('@/features/recipes/RecipeEdit').then((m) => ({ default: m.RecipeEdit })));
const DdtScreen = lazy(() => import('@/features/bake/DdtScreen').then((m) => ({ default: m.DdtScreen })));
const PlanScreen = lazy(() => import('@/features/bake/PlanScreen').then((m) => ({ default: m.PlanScreen })));
const BakeDetail = lazy(() => import('@/features/bake/BakeDetail').then((m) => ({ default: m.BakeDetail })));
const BakeMode = lazy(() => import('@/features/bake/BakeMode').then((m) => ({ default: m.BakeMode })));
const BakeGuideScreen = lazy(() => import('@/features/bake/BakeGuideScreen').then((m) => ({ default: m.BakeGuideScreen })));
const JournalDetail = lazy(() => import('@/features/journal/JournalDetail').then((m) => ({ default: m.JournalDetail })));
const CompareScreen = lazy(() => import('@/features/journal/CompareScreen').then((m) => ({ default: m.CompareScreen })));
const ProfileScreen = lazy(() => import('@/features/profile/ProfileScreen').then((m) => ({ default: m.ProfileScreen })));

export default function App() {
  const location = useLocation();

  useEffect(() => {
    navigator.storage?.persist?.(); // be nettleseren om å ikke slette data ved lite plass
    // Fjern splash-skjermen når appen er klar.
    const splash = document.getElementById('splash');
    if (!splash) return;
    splash.classList.add('splash-out');
    const t = setTimeout(() => splash.remove(), 450);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="app-glow min-h-dvh overflow-x-clip">
      <ThemeSync />
      <UpdatePrompt />
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <ErrorBoundary key={location.pathname}>
            <Suspense fallback={<div className="min-h-dvh" />}>
              <Routes location={location}>
                <Route path="/" element={<TodayScreen />} />
                <Route path="/surdeig" element={<StarterScreen />} />
                <Route path="/bake" element={<BakeScreen />} />
                <Route path="/bake/ny" element={<PlanScreen />} />
                <Route path="/bake/stekeguide" element={<BakeGuideScreen />} />
                <Route path="/bake/modus/:id" element={<BakeMode />} />
                <Route path="/bake/:id" element={<BakeDetail />} />
                <Route path="/ddt" element={<DdtScreen />} />
                <Route path="/dagbok" element={<JournalScreen />} />
                <Route path="/dagbok/sammenlign/:a/:b" element={<CompareScreen />} />
                <Route path="/dagbok/:id" element={<JournalDetail />} />
                <Route path="/oppskrifter" element={<RecipesScreen />} />
                <Route path="/oppskrifter/:id" element={<RecipeDetail />} />
                <Route path="/oppskrifter/:id/rediger" element={<RecipeEdit />} />
                <Route path="/profil" element={<ProfileScreen />} />
                <Route path="/hjelp" element={<Placeholder title="Hjelp" icon={CircleHelp} back="/profil" text="Bulkheving, poke test, feilsøking og ordliste." />} />
                <Route path="*" element={<TodayScreen />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </motion.main>
      </AnimatePresence>
      <TabBar />
      <FirstRun />
      <TimerAlarm />
    </div>
  );
}
