import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastBanner } from './components/common/ToastBanner';
import { GameProvider } from './context/GameContext';
import { BreedingPage } from './pages/BreedingPage';
import { CollectionPage } from './pages/CollectionPage';
import { CreatureDetailPage } from './pages/CreatureDetailPage';
import { CreatorPage } from './pages/CreatorPage';
import { DiscoverPage } from './pages/DiscoverPage';
import { HabitatBuilderPage } from './pages/HabitatBuilderPage';
import { HabitatPage } from './pages/HabitatPage';
import { JournalPage } from './pages/JournalPage';
import { SettingsPage } from './pages/SettingsPage';
import { WelcomePage } from './pages/WelcomePage';

export default function App() {
  return (
    <GameProvider>
      <BrowserRouter>
        <ToastBanner />
        <Routes>
          <Route path="/" element={<WelcomePage />} />
          <Route path="/game" element={<HabitatPage />} />
          <Route path="/create" element={<CreatorPage />} />
          <Route path="/collection" element={<CollectionPage />} />
          <Route path="/creature/:id" element={<CreatureDetailPage />} />
          <Route path="/habitat" element={<HabitatBuilderPage />} />
          <Route path="/discover" element={<DiscoverPage />} />
          <Route path="/breeding" element={<BreedingPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </GameProvider>
  );
}
