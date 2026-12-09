import { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { TabBar } from './ui/TabBar';
import { TodayScreen } from './features/today/TodayScreen';
import { SettingsScreen } from './features/settings/SettingsScreen';
import { Placeholder } from './features/Placeholder';
import { IconBake, IconBook, IconHelp, IconJar, IconScale } from './ui/icons';

function AnimatedRoutes() {
  const location = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);
  return (
    <Routes location={location} key={location.pathname}>
      <Route path="/" element={<TodayScreen />} />
      <Route
        path="/surdeig"
        element={<Placeholder title="Surdeig" icon={<IconJar size={30} />} text="Matingslogg, heving og estimert topp." />}
      />
      <Route
        path="/bake"
        element={<Placeholder title="Bake" icon={<IconBake size={30} />} text="Planlegg bakedagen baklengs fra når brødet skal være ferdig." />}
      />
      <Route
        path="/dagbok"
        element={<Placeholder title="Dagbok" icon={<IconBook size={30} />} text="Bilder, stjerner og notater fra hver bake." />}
      />
      <Route
        path="/oppskrifter"
        element={<Placeholder title="Oppskrifter" icon={<IconScale size={30} />} text="Bakerprosent-kalkulator og grunnoppskrifter." />}
      />
      <Route
        path="/hjelp"
        element={<Placeholder title="Hjelp" icon={<IconHelp size={30} />} text="Bulkheving, poke test, feilsøking og ordliste." />}
      />
      <Route path="/innstillinger" element={<SettingsScreen />} />
      <Route path="*" element={<TodayScreen />} />
    </Routes>
  );
}

export default function App() {
  useEffect(() => {
    // Fjern splash-skjermen når appen er klar.
    const splash = document.getElementById('splash');
    if (!splash) return;
    splash.classList.add('splash-out');
    const t = setTimeout(() => splash.remove(), 500);
    return () => clearTimeout(t);
  }, []);

  return (
    <BrowserRouter>
      <main className="min-h-dvh">
        <AnimatedRoutes />
      </main>
      <TabBar />
    </BrowserRouter>
  );
}
