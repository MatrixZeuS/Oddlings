import { useGame } from '../../game/core/GameState';
import { cancelPlacing, rotatePlacement, confirmPlacement } from '../../game/habitat/HabitatBuilder';
import { HABITAT_ITEMS } from '../../data/habitatItems';
import { Button } from '../common/ui';
import { RotateCw, X, Check } from 'lucide-react';
import { runtime } from '../../game/core/Runtime';

export function PlacementBar() {
  const placing = useGame((s) => s.ui.placing);
  if (!placing) return null;
  const def = HABITAT_ITEMS[placing.itemId];
  return (
    <div className="placement-bar card" role="toolbar">
      <div>
        <b>{placing.moveUid ? 'Moving' : 'Placing'} {def.name}</b>
        <p>Tap or click inside the clearing. Drag to turn the view.</p>
      </div>
      <div className="placement-actions">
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
