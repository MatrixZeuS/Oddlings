import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MaterialIcon } from '../components/common/MaterialIcon';
import { AssetIconBadge } from '../components/habitat/AssetIconTile';
import { HabitatViewport } from '../components/habitat/HabitatViewport';
import { TaskHeader } from '../components/navigation/TaskHeader';
import { useGame } from '../context/GameContext';
import { HABITAT_ASSET_MAP, HABITAT_ASSETS } from '../data/habitatAssets';
import { HabitatObjectType } from '../types/habitat';

type ToolMode = 'place' | 'rotate' | 'move' | 'delete';
type TrayCategory =
  | 'all'
  | 'terrain'
  | 'nature'
  | 'flowers_mushrooms'
  | 'water_rocks'
  | 'decorations'
  | 'food_shelters';

const TRAY_CATEGORIES: Array<{ id: TrayCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'nature', label: 'Trees & Plants' },
  { id: 'flowers_mushrooms', label: 'Flowers & Mushrooms' },
  { id: 'water_rocks', label: 'Water & Rocks' },
  { id: 'decorations', label: 'Decorations' },
  { id: 'food_shelters', label: 'Food & Shelters' },
  { id: 'terrain', label: 'Terrain' },
];

export const HabitatBuilderPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    resetCamToken,
    placeHabitatObject,
    moveHabitatObject,
    rotateHabitatObject,
    duplicateHabitatObject,
    removeHabitatObject,
    undoHabitat,
    redoHabitat,
    canUndoHabitat,
    canRedoHabitat,
    manualSave,
  } = useGame();

  const [category, setCategory] = useState<TrayCategory>('decorations');
  const [toolMode, setToolMode] = useState<ToolMode>('place');
  const [selectedBrush, setSelectedBrush] = useState<HabitatObjectType | null>('lantern');
  const [brushRotation, setBrushRotation] = useState(0);
  const [gridSnap, setGridSnap] = useState(true);
  const [selectedObjId, setSelectedObjId] = useState<string | null>(null);

  const selectedObj = state.habitat.objects.find((o) => o.id === selectedObjId);

  const itemsInCategory = useMemo(() => {
    return HABITAT_ASSETS.filter((a) => {
      if (category === 'all') return true;
      if (category === 'terrain') return a.category === 'terrain';
      if (category === 'flowers_mushrooms') {
        return a.type === 'flower_cluster' || a.type === 'mushroom_cluster';
      }
      if (category === 'water_rocks') {
        return a.type === 'pond' || a.type === 'rock_cluster' || a.type === 'water_station';
      }
      if (category === 'nature') {
        return a.type === 'oak_tree' || a.type === 'pine_tree' || a.type === 'bush' || a.type === 'fern';
      }
      if (category === 'decorations') return a.category === 'decorations';
      if (category === 'food_shelters') {
        return a.category === 'creature_objects' || a.type === 'mini_house';
      }
      return true;
    });
  }, [category]);

  const handlePlaceRequest = (x: number, z: number) => {
    if (toolMode !== 'place' || !selectedBrush) return;
    const res = placeHabitatObject(selectedBrush, x, z, brushRotation);
    if (res.ok && res.object) {
      setSelectedObjId(res.object.id);
    }
  };

  const handleSelectObject = (id: string | null) => {
    if (!id) {
      setSelectedObjId(null);
      return;
    }
    if (toolMode === 'delete') {
      removeHabitatObject(id);
      setSelectedObjId(null);
      return;
    }
    if (toolMode === 'rotate') {
      rotateHabitatObject(id, Math.PI / 4);
      setSelectedObjId(id);
      return;
    }
    setSelectedObjId(id);
  };

  const handleTerrainClick = (x: number, z: number) => {
    if (toolMode === 'move' && selectedObjId) {
      moveHabitatObject(selectedObjId, x, z);
    } else {
      setSelectedObjId(null);
    }
  };

  const modeLabel = useMemo(() => {
    if (toolMode === 'place') {
      return `Place Mode • ${selectedBrush ? HABITAT_ASSET_MAP[selectedBrush].name : 'Choose Object'}`;
    }
    if (toolMode === 'rotate') {
      return selectedObj
        ? `Rotate Mode • ${HABITAT_ASSET_MAP[selectedObj.type].name}`
        : 'Rotate Mode • Tap an object';
    }
    if (toolMode === 'move') {
      return selectedObj
        ? `Move Mode • Tap meadow to relocate ${HABITAT_ASSET_MAP[selectedObj.type].name}`
        : 'Move Mode • Tap an object first';
    }
    return 'Delete Mode • Tap an object to remove';
  }, [toolMode, selectedBrush, selectedObj]);

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <TaskHeader
        title="Habitat Builder"
        icon="construction"
        iconBadgeClass="bg-peach text-on-peach"
        backTo="/game"
        rightSlot={
          <>
            <button
              type="button"
              onClick={undoHabitat}
              disabled={!canUndoHabitat}
              aria-label="Undo placement"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-container-low hover:bg-surface-container disabled:opacity-40 text-on-surface border border-outline-variant cursor-pointer"
            >
              <MaterialIcon name="undo" className="text-[18px]" />
            </button>
            <button
              type="button"
              onClick={redoHabitat}
              disabled={!canRedoHabitat}
              aria-label="Redo placement"
              className="inline-flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-surface-container-low hover:bg-surface-container disabled:opacity-40 text-on-surface border border-outline-variant cursor-pointer"
            >
              <MaterialIcon name="redo" className="text-[18px]" />
            </button>
            <button
              type="button"
              onClick={() => setGridSnap((v) => !v)}
              aria-pressed={gridSnap}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 font-label font-bold text-[12px] border transition-colors cursor-pointer ${
                gridSnap
                  ? 'bg-mint text-on-mint border-primary'
                  : 'bg-surface-container-low text-on-surface-variant border-outline-variant'
              }`}
            >
              <MaterialIcon name="grid_on" className="text-[16px]" />
              <span>{gridSnap ? 'Grid: On' : 'Grid: Off'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void manualSave();
                navigate('/game');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-primary text-on-primary px-4 sm:px-6 py-2 sm:py-2.5 font-label font-bold text-[13px] sm:text-[14px] shadow-sm hover:opacity-95 active:scale-95 transition-transform cursor-pointer"
            >
              <MaterialIcon name="save" className="text-[16px]" />
              <span className="hidden sm:inline">Save Habitat</span>
              <span className="sm:hidden">Save</span>
            </button>
          </>
        }
      />

      <main className="flex-1 px-4 sm:px-6 pb-4 sm:pb-6 flex flex-col gap-3 sm:gap-4 pt-1">
        {/* Framed 3D Builder Canvas */}
        <div className="relative flex-1 max-w-7xl w-full mx-auto rounded-2xl overflow-hidden border border-outline-variant bg-surface-container-low shadow-sm min-h-[400px] lg:min-h-[520px]">
          <HabitatViewport
            mode="build"
            creatures={state.creatures}
            objects={state.habitat.objects}
            gameSpeed={0}
            weather={state.habitat.weather}
            gameTimeMinutes={state.gameTimeMinutes}
            highQuality={state.settings.graphicsQuality === 'high'}
            selectedCreatureId={null}
            selectedObjectId={selectedObjId}
            focusCreatureId={null}
            resetCamToken={resetCamToken}
            builderGhostType={toolMode === 'place' ? selectedBrush : null}
            builderGhostRotation={brushRotation}
            builderGridSnap={gridSnap}
            onPlaceRequest={handlePlaceRequest}
            onSelectObject={handleSelectObject}
            onTerrainClick={handleTerrainClick}
          />

          {/* Toggleable Placement Grid Overlay */}
          <div
            className={`absolute inset-0 habitat-grid-pattern pointer-events-none transition-opacity duration-150 ${
              gridSnap ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Top Overlay Row inside Builder Stage */}
          <div className="relative z-20 p-3 sm:p-5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-surface-container-lowest border border-outline-variant px-4 py-2 shadow-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />
              <span className="font-label font-bold text-[12px] sm:text-[14px] text-on-surface">
                {modeLabel}
              </span>
            </div>

            {/* Editing Tool Strip: Place, Rotate, Move, Delete */}
            <div
              className="pointer-events-auto inline-flex items-center gap-0.5 sm:gap-1 rounded-full bg-surface-container-lowest border border-outline-variant p-1 sm:p-1.5 shadow-sm max-w-full"
              role="group"
              aria-label="Editing tools"
            >
              <button
                type="button"
                onClick={() => {
                  setToolMode('place');
                  if (!selectedBrush) setSelectedBrush('lantern');
                }}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1.5 font-label font-bold text-[11px] sm:text-[12px] cursor-pointer ${
                  toolMode === 'place'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <MaterialIcon name="add_location_alt" className="text-[15px] sm:text-[16px]" />
                <span>Place</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (toolMode === 'place') {
                    setBrushRotation((r) => r + Math.PI / 4);
                  }
                  setToolMode('rotate');
                }}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1.5 font-label font-bold text-[11px] sm:text-[12px] cursor-pointer ${
                  toolMode === 'rotate'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <MaterialIcon name="rotate_right" className="text-[15px] sm:text-[16px]" />
                <span>Rotate</span>
              </button>

              <button
                type="button"
                onClick={() => setToolMode('move')}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1.5 font-label font-bold text-[11px] sm:text-[12px] cursor-pointer ${
                  toolMode === 'move'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface hover:bg-surface-container-low'
                }`}
              >
                <MaterialIcon name="open_with" className="text-[15px] sm:text-[16px]" />
                <span>Move</span>
              </button>

              <button
                type="button"
                onClick={() => setToolMode('delete')}
                className={`inline-flex items-center gap-1 sm:gap-1.5 rounded-full px-2.5 sm:px-3.5 py-1.5 font-label font-bold text-[11px] sm:text-[12px] cursor-pointer ${
                  toolMode === 'delete'
                    ? 'bg-error text-on-error'
                    : 'text-error hover:bg-error-container'
                }`}
              >
                <MaterialIcon name="delete" className="text-[15px] sm:text-[16px]" />
                <span>Delete</span>
              </button>
            </div>
          </div>

          {/* Selected Placed Object Floating Inspector */}
          {selectedObj && (
            <div className="absolute bottom-4 right-4 z-20 w-60 rounded-2xl bg-surface-container-lowest border border-outline-variant p-3.5 shadow-lg space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline font-bold text-[14px] text-on-surface truncate">
                  {HABITAT_ASSET_MAP[selectedObj.type].name}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedObjId(null)}
                  className="text-[11px] font-label font-bold text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  Deselect
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => rotateHabitatObject(selectedObj.id, Math.PI / 4)}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl bg-surface-container-low hover:bg-sky-blue/50 text-[11px] font-label font-bold text-on-surface cursor-pointer"
                >
                  <MaterialIcon name="rotate_right" className="text-[16px]" />
                  <span>Rotate</span>
                </button>
                <button
                  type="button"
                  onClick={() => duplicateHabitatObject(selectedObj.id)}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl bg-surface-container-low hover:bg-mint/60 text-[11px] font-label font-bold text-on-surface cursor-pointer"
                >
                  <MaterialIcon name="content_copy" className="text-[16px]" />
                  <span>Clone</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    removeHabitatObject(selectedObj.id);
                    setSelectedObjId(null);
                  }}
                  className="flex flex-col items-center gap-1 py-2 rounded-xl bg-error-container text-on-error-container text-[11px] font-label font-bold cursor-pointer"
                >
                  <MaterialIcon name="delete" className="text-[16px]" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Object Tray */}
        <section
          aria-label="Habitat objects tray"
          className="max-w-7xl w-full mx-auto rounded-2xl bg-surface-container-lowest border border-outline-variant p-3 sm:p-4 shadow-sm flex flex-col gap-3"
        >
          {/* Categories Row */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TRAY_CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`rounded-full px-3.5 py-1.5 font-label font-bold text-[12px] shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-mint text-on-mint'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
            {toolMode === 'place' && (
              <button
                type="button"
                onClick={() => setBrushRotation((r) => r + Math.PI / 4)}
                className="ml-auto shrink-0 inline-flex items-center gap-1 rounded-full bg-surface-container-low hover:bg-surface-container border border-outline-variant px-3 py-1.5 font-label font-bold text-[12px] text-on-surface cursor-pointer"
              >
                <MaterialIcon name="rotate_right" className="text-[15px]" />
                <span>Turn Ghost</span>
              </button>
            )}
          </div>

          {/* Illustrated Object Tiles */}
          <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
            {itemsInCategory.map((item) => {
              const active = toolMode === 'place' && selectedBrush === item.type;
              return (
                <button
                  key={item.type}
                  type="button"
                  onClick={() => {
                    setToolMode('place');
                    setSelectedBrush(item.type);
                    setSelectedObjId(null);
                  }}
                  className={`shrink-0 rounded-xl p-2.5 sm:p-3 flex items-center gap-3 text-left transition-colors cursor-pointer min-w-[195px] sm:min-w-[220px] ${
                    active
                      ? 'bg-mint/30 border-2 border-primary'
                      : 'bg-surface-container-low border border-outline-variant hover:bg-surface-container'
                  }`}
                >
                  <AssetIconBadge type={item.type} sizeClass="w-12 h-12 rounded-lg text-[22px]" />
                  <div className="min-w-0">
                    <span className="block font-title font-bold text-[14px] text-on-surface truncate">
                      {item.name}
                    </span>
                    <span className="block font-body text-[12px] text-on-surface-variant capitalize truncate">
                      {item.role} • {item.category.replace('_', ' ')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
