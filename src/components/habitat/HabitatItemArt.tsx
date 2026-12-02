import type { HabitatItemId } from '../../types/habitat';

/** Flat illustrations for habitat items (used in lists). */
export function HabitatItemArt({ id, small }: { id: HabitatItemId; small?: boolean }) {
  const s = small ? 34 : 54;
  const art: Record<HabitatItemId, React.ReactNode> = {
    moss_bed: (<><ellipse cx="32" cy="40" rx="24" ry="10" fill="#7FAE70" /><ellipse cx="32" cy="37" rx="19" ry="7" fill="#9CC27D" /><circle cx="26" cy="35" r="2" fill="#F3E39D" /></>),
    berry_bowl: (<><path d="M10 34 h44 q-4 16 -22 16 q-18 0 -22 -16z" fill="#C9A57F" /><circle cx="26" cy="32" r="5" fill="#E9707A" /><circle cx="36" cy="31" r="5" fill="#D85E6A" /></>),
    pebble_lantern: (<><ellipse cx="32" cy="48" rx="12" ry="6" fill="#B9B7AE" /><ellipse cx="32" cy="38" rx="9" ry="5" fill="#C9C2B4" /><circle cx="32" cy="24" r="8" fill="#FFE3A3" /><circle cx="32" cy="24" r="13" fill="#FFD27A" opacity=".3" /></>),
    flower_pot: (<><path d="M20 36 h24 l-3 16 h-18z" fill="#E9A98F" /><circle cx="26" cy="24" r="5" fill="#F4B6C6" /><circle cx="38" cy="22" r="5" fill="#C9B6F2" /><circle cx="32" cy="28" r="5" fill="#F3E39D" /></>),
    mushroom_stool: (<><rect x="27" y="32" width="10" height="18" rx="4" fill="#F6F1E8" /><path d="M12 34 q20 -26 40 0z" fill="#E9A9A2" /><circle cx="26" cy="26" r="3" fill="#fff" /></>),
    leaf_shelter: (<><path d="M10 48 q22 -44 44 0z" fill="#93C17F" /><path d="M20 48 q12 -22 24 0z" fill="#6E9F6A" /></>),
    pebble_ball: (<><circle cx="32" cy="36" r="14" fill="#BFD9EA" /><circle cx="27" cy="31" r="4" fill="#fff" opacity=".7" /></>),
    heart_nest: (<><ellipse cx="32" cy="42" rx="22" ry="9" fill="#B08B67" /><ellipse cx="32" cy="39" rx="16" ry="6" fill="#F2CDBA" /><path d="M32 34 c-6 -6 -10 0 0 6 c10 -6 6 -12 0 -6z" fill="#E9707A" /></>),
  };
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" className="hab-art" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#F6F1E8" />
      {art[id]}
    </svg>
  );
}
