import { HashRouter, MemoryRouter, Navigate, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';
import { HomeScreen } from './routes/HomeScreen';
import { TitleScreen } from './routes/TitleScreen';
import { ModesScreen } from './routes/ModesScreen';
import { CozySetupScreen } from './routes/CozySetupScreen';
import { GameScreen } from './routes/GameScreen';
import { CreaturesPanel } from '../components/collection/CreaturesPanel';
import { CreatureDetail } from '../components/collection/CreatureDetail';
import { FamilyTree } from '../components/collection/FamilyTree';
import { JournalPanel } from '../components/story/JournalPanel';
import { BreedingLab } from '../components/lab/BreedingLab';
import { HabitatPanel } from '../components/habitat/HabitatPanel';
import { DiscoverPanel } from '../components/cozy/DiscoverPanel';
import { SettingsPanel } from '../components/settings/SettingsPanel';

/** Hash routes locally; in-memory routes when embedded in a frame (e.g. a hosted preview). */
function Router({ children }: { children: ReactNode }) {
  let framed = false;
  try {
    framed = window.self !== window.top;
  } catch {
    framed = true;
  }
  return framed ? <MemoryRouter>{children}</MemoryRouter> : <HashRouter>{children}</HashRouter>;
}

export function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/title" element={<TitleScreen />} />
        <Route path="/modes" element={<ModesScreen />} />
        <Route path="/cozy-setup" element={<CozySetupScreen />} />
        <Route path="/play" element={<GameScreen />}>
          <Route path="creatures" element={<CreaturesPanel />} />
          <Route path="creatures/:id" element={<CreatureDetail />} />
          <Route path="family" element={<FamilyTree />} />
          <Route path="journal" element={<JournalPanel />} />
          <Route path="discover" element={<DiscoverPanel />} />
          <Route path="lab" element={<BreedingLab />} />
          <Route path="habitat" element={<HabitatPanel />} />
          <Route path="settings" element={<SettingsPanel />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}
