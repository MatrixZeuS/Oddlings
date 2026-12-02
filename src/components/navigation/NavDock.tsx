import { NavLink } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Compass, PawPrint, BookOpen, FlaskConical, Home, Settings } from 'lucide-react';

/** Main navigation. Features appear only once the story has unlocked them. */
export function NavDock() {
  const labUnlocked = useGame((s) => !!s.save.story.flags.lab_unlocked);
  const homeUnlocked = useGame((s) => s.save.habitat.established);
  const hasCreatures = useGame((s) => !!s.save.leaderId);
  const pendingEgg = useGame((s) => Object.values(s.save.eggs).some((e) => e.kind === 'offspring' && e.state !== 'hatched'));
  const items = [
    { to: '/play', label: 'Explore', icon: <Compass size={20} />, end: true, show: true },
    { to: '/play/creatures', label: 'Creatures', icon: <PawPrint size={20} />, show: hasCreatures },
    { to: '/play/journal', label: 'Journal', icon: <BookOpen size={20} />, show: true },
    { to: '/play/lab', label: 'Lab', icon: <FlaskConical size={20} />, show: labUnlocked, badge: pendingEgg },
    { to: '/play/habitat', label: 'Habitat', icon: <Home size={20} />, show: homeUnlocked },
    { to: '/play/settings', label: 'Settings', icon: <Settings size={20} />, show: true },
  ];
  return (
    <nav className="dock" aria-label="Main">
      {items
        .filter((i) => i.show)
        .map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}>
            {i.icon}
            <span>{i.label}</span>
            {i.badge && <i className="dock-badge" />}
          </NavLink>
        ))}
    </nav>
  );
}
