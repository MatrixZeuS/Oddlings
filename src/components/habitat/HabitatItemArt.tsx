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
    stepping_stones: (<><ellipse cx="22" cy="38" rx="11" ry="6" fill="#B9B7AE" /><ellipse cx="42" cy="30" rx="10" ry="5.5" fill="#C9C2B4" /><ellipse cx="22" cy="36" rx="7" ry="3.2" fill="#8CC594" /></>),
    stone_ring_path: (<><circle cx="32" cy="34" r="18" fill="#C2BEB0" /><circle cx="32" cy="34" r="10" fill="#DFDBD0" /><circle cx="32" cy="34" r="4" fill="#9CC27D" /></>),
    mossy_boulder: (<><ellipse cx="32" cy="42" rx="20" ry="12" fill="#9FA69B" /><path d="M16 36 q16 -14 32 0 q-8 -5 -16 -3 q-8 -2 -16 3z" fill="#82B678" /></>),
    fern_cluster: (<><path d="M32 48 Q20 30 14 20 Q24 28 32 48Z" fill="#6E9F6A" /><path d="M32 48 Q44 30 50 20 Q40 28 32 48Z" fill="#7FAE70" /><path d="M32 48 Q32 24 32 14 Q36 28 32 48Z" fill="#93C17F" /></>),
    canopy_sapling: (<><rect x="29" y="34" width="6" height="16" rx="2" fill="#8C6F5A" /><circle cx="32" cy="24" r="14" fill="#7FAE70" /><circle cx="23" cy="27" r="9" fill="#93C17F" /><circle cx="40" cy="27" r="9" fill="#6E9F6A" /></>),
    toadstool_patch: (<><rect x="20" y="34" width="6" height="14" rx="2" fill="#F6F1E8" /><path d="M11 35 q12 -18 24 0z" fill="#9D88D9" /><rect x="38" y="38" width="5" height="10" rx="2" fill="#F6F1E8" /><path d="M31 39 q9 -14 19 0z" fill="#C9B6F2" /><circle cx="22" cy="28" r="2" fill="#FFF" /></>),
    garden_pond: (<><ellipse cx="32" cy="36" rx="23" ry="13" fill="#B9B7AE" /><ellipse cx="32" cy="36" rx="18" ry="9.5" fill="#95D1DC" /><ellipse cx="26" cy="36" rx="4.5" ry="2.5" fill="#7FAE70" /><circle cx="26" cy="34.5" r="2.2" fill="#F4B6C6" /></>),
    wooden_bridge: (<><path d="M10 38 Q32 20 54 38" stroke="#8C6F5A" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M13 33 Q32 16 51 33" stroke="#B99470" strokeWidth="2.5" fill="none" /></>),
    fallen_log_bench: (<><rect x="12" y="32" width="40" height="12" rx="6" fill="#8C6F5A" /><ellipse cx="14" cy="38" rx="4" ry="6" fill="#DDBE94" /><ellipse cx="32" cy="33" rx="10" ry="3" fill="#82B678" /></>),
    stump_seat: (<><rect x="21" y="28" width="22" height="20" rx="3" fill="#8C6F5A" /><ellipse cx="32" cy="28" rx="11" ry="4.5" fill="#DDBE94" /><circle cx="22" cy="42" r="3" fill="#82B678" /></>),
  };
  return (
    <svg width={s} height={s} viewBox="0 0 64 64" className="hab-art" aria-hidden>
      <rect width="64" height="64" rx="16" fill="#F6F1E8" />
      {art[id]}
    </svg>
  );
}
