import { useGame } from '../../game/core/GameState';
import {
  adjustPlacementScale,
  cancelPlacing,
  confirmPlacement,
  rotatePlacement,
  toggleGridSnap,
} from '../../game/habitat/HabitatBuilder';
import { HABITAT_ITEMS } from '../../data/habitatItems';
import { Button } from '../common/ui';
import { RotateCw, X, Check, Grid, Minus, Plus } from 'lucide-react';
import { runtime } from '../../game/core/Runtime';

export function PlacementBar() {
  const placing = useGame((s) => s.ui.placing);
  const gridSnap = useGame((s) => s.ui.gridSnap);
  if (!placing) return null;
  const def = HABITAT_ITEMS[placing.itemId];
  const scale = placing.scale ?? 1;
  return (
    <div className="placement-bar card" role="toolbar">
      <div>
        <b>{placing.moveUid ? 'Moving' : 'Placing'} {def.name}</b>
        <p>Tap or click inside the clearing. Drag to turn the view.</p>
      </div>
      <div className="placement-actions">
        <Button variant={gridSnap ? 'primary' : 'soft'} size="sm" icon={<Grid size={15} />} onClick={toggleGridSnap}>
          Snap
        </Button>
        {def.scalable !== false && (
          <div className="placement-scale-group">
            <Button variant="soft" size="sm" icon={<Minus size={14} />} disabled={scale <= 0.7} onClick={() => adjustPlacementScale(-0.1)} />
            <span>{Math.round(scale * 100)}%</span>
            <Button variant="soft" size="sm" icon={<Plus size={14} />} disabled={scale >= 1.5} onClick={() => adjustPlacementScale(0.1)} />
          </div>
        )}
        <Button variant="soft" size="sm" icon={<RotateCw size={16} />} onClick={rotatePlacement}>
          Rotate (R)
        </Button>
        <Button variant="primary" size="sm" icon={<Check size={16} />} onClick={() => runtime.placementPoint && confirmPlacement(runtime.placementPoint[0], runtime.placementPoint[1])}>
          Place here
        </Button>
        <Button variant="ghost" size="sm" icon={<X size={16} />} onClick={cancelPlacing}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
