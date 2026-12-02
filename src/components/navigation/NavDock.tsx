import { NavLink } from 'react-router-dom';
import { useGame } from '../../game/core/GameState';
import { Compass, PawPrint, BookOpen, FlaskConical, Home, Settings, Sparkles } from 'lucide-react';

/** Main navigation. Story unlocks progressively; Cozy exposes sanctuary tools directly. */
export function NavDock() {
  const mode = useGame((s) => s.save.mode ?? 'story');
  const labUnlocked = useGame((s) => !!s.save.story.flags.lab_unlocked);
  const hasHeartNest = useGame((s) => s.save.habitat.objects.some((o) => o.itemId === 'heart_nest'));
  const homeUnlocked = useGame((s) => s.save.habitat.established);
  const hasCreatures = useGame((s) => !!s.save.leaderId);
  const pendingEgg = useGame((s) => Object.values(s.save.eggs).some((e) => e.kind === 'offspring' && e.state !== 'hatched'));

  const items =
    mode === 'cozy'
      ? [
          { to: '/play', label: 'Sanctuary', icon: <Compass size={20} />, end: true, show: true },
          { to: '/play/creatures', label: 'Creatures', icon: <PawPrint size={20} />, show: hasCreatures },
          { to: '/play/habitat', label: 'Build', icon: <Home size={20} />, show: homeUnlocked },
          { to: '/play/discover', label: 'Discover', icon: <Sparkles size={20} />, show: true },
          { to: '/play/lab', label: 'Breeding', icon: <FlaskConical size={20} />, show: labUnlocked || hasHeartNest, badge: pendingEgg },
          { to: '/play/journal', label: 'Journal', icon: <BookOpen size={20} />, show: true },
          { to: '/play/settings', label: 'Settings', icon: <Settings size={20} />, show: true },
        ]
      : [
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
