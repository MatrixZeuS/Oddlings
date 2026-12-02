import { useGame } from '../../game/core/GameState';
import { ItemIcon } from '../common/ItemIcon';
import { CheckCircle2, Egg, Map, Sparkles, Info, AlertCircle, Home, BookOpen, FlaskConical, Sprout, Moon, PawPrint } from 'lucide-react';
import type { ItemId } from '../../types/save';

const ITEMS = ['sweetberry', 'moonpetal', 'wildseed', 'crystal_shard', 'sunstone', 'cloud_bloom'];

function icon(name?: string) {
  if (name && ITEMS.includes(name)) return <ItemIcon item={name as ItemId} size={22} />;
  if (name === 'berry') return <ItemIcon item="sweetberry" size={22} />;
  switch (name) {
    case 'check':
      return <CheckCircle2 size={20} />;
    case 'egg':
      return <Egg size={20} />;
    case 'map':
      return <Map size={20} />;
    case 'home':
      return <Home size={20} />;
    case 'book':
      return <BookOpen size={20} />;
    case 'flask':
      return <FlaskConical size={20} />;
    case 'sprout':
      return <Sprout size={20} />;
    case 'moon':
      return <Moon size={20} />;
    case 'paw':
      return <PawPrint size={20} />;
    default:
      return <Sparkles size={20} />;
  }
}

export function Toasts() {
  const toasts = useGame((s) => s.ui.toasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.tone}`}>
          <span className="toast-icon">{t.tone === 'warn' ? <AlertCircle size={20} /> : t.tone === 'info' && !t.icon ? <Info size={20} /> : icon(t.icon)}</span>
          <div>
            <b>{t.title}</b>
            {t.text && <p>{t.text}</p>}
          </div>
        </div>
      ))}
    </div>
  );
}
