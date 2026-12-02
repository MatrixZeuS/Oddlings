import { useGame } from '../../game/core/GameState';
import { performInteract } from '../../game/world/InteractionSystem';
import { Hand } from 'lucide-react';

export function InteractionPrompt({ touch }: { touch: boolean }) {
  const prompt = useGame((s) => s.ui.prompt);
  const blocked = useGame((s) => !!s.ui.dialog || !!s.ui.careTarget || s.ui.mode !== 'explore');
  if (!prompt || blocked) return null;
  return (
    <button className="prompt" onClick={() => performInteract()} aria-label={`${prompt.verb}: ${prompt.label}`}>
      {touch ? <span className="prompt-key touch"><Hand size={18} /></span> : <span className="prompt-key">E</span>}
      <span className="prompt-text">
        <b>{prompt.verb}</b>
        <small>{prompt.label}</small>
      </span>
    </button>
  );
}
