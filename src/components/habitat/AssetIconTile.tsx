import React from 'react';
import { HabitatObjectType } from '../../types/habitat';
import { MaterialIcon } from '../common/MaterialIcon';

const ASSET_ICON_MAP: Record<HabitatObjectType, { icon: string; bg: string; fg: string }> = {
  grass_patch: { icon: 'grass', bg: 'bg-mint/70', fg: 'text-on-mint' },
  small_hill: { icon: 'landscape', bg: 'bg-mint/60', fg: 'text-on-mint' },
  soil_patch: { icon: 'eco', bg: 'bg-peach/70', fg: 'text-on-peach' },
  sand_patch: { icon: 'beach_access', bg: 'bg-butter-yellow/70', fg: 'text-on-butter-yellow' },
  oak_tree: { icon: 'park', bg: 'bg-mint', fg: 'text-on-mint' },
  pine_tree: { icon: 'forest', bg: 'bg-mint/80', fg: 'text-on-mint' },
  bush: { icon: 'spa', bg: 'bg-mint/70', fg: 'text-on-mint' },
  flower_cluster: { icon: 'local_florist', bg: 'bg-soft-coral/50', fg: 'text-on-soft-coral' },
  mushroom_cluster: { icon: 'emoji_nature', bg: 'bg-peach/80', fg: 'text-on-peach' },
  rock_cluster: { icon: 'terrain', bg: 'bg-surface-container-high', fg: 'text-on-surface' },
  pond: { icon: 'water', bg: 'bg-sky-blue', fg: 'text-on-sky-blue' },
  fern: { icon: 'psychiatry', bg: 'bg-mint/75', fg: 'text-on-mint' },
  fence: { icon: 'fence', bg: 'bg-peach/70', fg: 'text-on-peach' },
  lantern: { icon: 'lightbulb', bg: 'bg-butter-yellow', fg: 'text-on-butter-yellow' },
  mini_house: { icon: 'cottage', bg: 'bg-peach', fg: 'text-on-peach' },
  bridge: { icon: 'bridge_water', bg: 'bg-peach/75', fg: 'text-on-peach' },
  stone_path: { icon: 'footprint', bg: 'bg-surface-container-high', fg: 'text-on-surface' },
  play_ball: { icon: 'sports_baseball', bg: 'bg-sky-blue', fg: 'text-on-sky-blue' },
  food_bowl: { icon: 'bakery_dining', bg: 'bg-peach', fg: 'text-on-peach' },
  water_station: { icon: 'water_drop', bg: 'bg-sky-blue', fg: 'text-on-sky-blue' },
  resting_cushion: { icon: 'bed', bg: 'bg-lavender', fg: 'text-on-lavender' },
  shelter_tent: { icon: 'camping', bg: 'bg-mint', fg: 'text-on-mint' },
  wind_chime: { icon: 'music_note', bg: 'bg-butter-yellow', fg: 'text-on-butter-yellow' },
};

interface AssetIconBadgeProps {
  type: HabitatObjectType;
  sizeClass?: string;
}

export const AssetIconBadge: React.FC<AssetIconBadgeProps> = ({
  type,
  sizeClass = 'w-12 h-12 rounded-xl text-[22px]',
}) => {
  const cfg = ASSET_ICON_MAP[type] || {
    icon: 'potted_plant',
    bg: 'bg-mint',
    fg: 'text-on-mint',
  };
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 border border-outline-variant/60 ${cfg.bg} ${cfg.fg} ${sizeClass}`}
    >
      <MaterialIcon name={cfg.icon} filled />
    </span>
  );
};
