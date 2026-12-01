import React, { useEffect, useRef } from 'react';
import { formatGameTime } from '../../game/simulation/simulationEngine';
import { Creature } from '../../types/creature';
import { HabitatObject, HabitatObjectType, WeatherType } from '../../types/habitat';
import {
  HabitatSceneController,
  HabitatSceneMode,
} from '../../three/scene/HabitatSceneController';

interface HabitatViewportProps {
  mode: HabitatSceneMode;
  creatures: Creature[];
  objects: HabitatObject[];
  gameSpeed: number;
  weather: WeatherType;
  gameTimeMinutes: number;
  highQuality: boolean;
  selectedCreatureId: string | null;
  selectedObjectId?: string | null;
  focusCreatureId: string | null;
  resetCamToken: number;
  builderGhostType?: HabitatObjectType | null;
  builderGhostRotation?: number;
  builderGridSnap?: boolean;
  onSelectCreature?: (id: string | null) => void;
  onSyncPositions?: (
    updates: Record<
      string,
      {
        x: number;
        z: number;
        rotationY: number;
        state: Creature['behaviorState'];
        activity?: string;
        socialized?: boolean;
      }
    >,
  ) => void;
  onPlaceRequest?: (x: number, z: number) => void;
  onSelectObject?: (id: string | null) => void;
  onTerrainClick?: (x: number, z: number) => void;
}

export const HabitatViewport: React.FC<HabitatViewportProps> = ({
  mode,
  creatures,
  objects,
  gameSpeed,
  weather,
  gameTimeMinutes,
  highQuality,
  selectedCreatureId,
  selectedObjectId = null,
  focusCreatureId,
  resetCamToken,
  builderGhostType = null,
  builderGhostRotation = 0,
  builderGridSnap = false,
  onSelectCreature,
  onSyncPositions,
  onPlaceRequest,
  onSelectObject,
  onTerrainClick,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<HabitatSceneController | null>(null);

  const callbacksRef = useRef({
    onSelectCreature,
    onSyncPositions,
    onPlaceRequest,
    onSelectObject,
    onTerrainClick,
  });
  callbacksRef.current = {
    onSelectCreature,
    onSyncPositions,
    onPlaceRequest,
    onSelectObject,
    onTerrainClick,
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const controller = new HabitatSceneController(container, highQuality, {
      onSelectCreature: (id) => callbacksRef.current.onSelectCreature?.(id),
      onSyncPositions: (u) => callbacksRef.current.onSyncPositions?.(u),
      onPlaceRequest: (x, z) => callbacksRef.current.onPlaceRequest?.(x, z),
      onSelectObject: (id) => callbacksRef.current.onSelectObject?.(id),
      onTerrainClick: (x, z) => callbacksRef.current.onTerrainClick?.(x, z),
    });
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [highQuality]);

  useEffect(() => {
    controllerRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    controllerRef.current?.syncCreatures(creatures);
  }, [creatures]);

  useEffect(() => {
    controllerRef.current?.syncHabitatObjects(objects);
  }, [objects]);

  useEffect(() => {
    const { phase } = formatGameTime(gameTimeMinutes);
    controllerRef.current?.setSimulationParams(gameSpeed, weather, phase);
  }, [gameSpeed, weather, gameTimeMinutes]);

  useEffect(() => {
    controllerRef.current?.setSelection(selectedCreatureId, selectedObjectId);
  }, [selectedCreatureId, selectedObjectId]);

  useEffect(() => {
    if (focusCreatureId) {
      controllerRef.current?.focusOnCreature(focusCreatureId);
    }
  }, [focusCreatureId]);

  useEffect(() => {
    if (resetCamToken > 0) {
      controllerRef.current?.resetCamera();
    }
  }, [resetCamToken]);

  useEffect(() => {
    controllerRef.current?.setBuilderPreview(
      builderGhostType,
      builderGhostRotation,
      builderGridSnap,
    );
  }, [builderGhostType, builderGhostRotation, builderGridSnap]);

  return (
    <div
      ref={mountRef}
      data-testid="habitat-canvas-container"
      className="absolute inset-0 w-full h-full overflow-hidden"
    />
  );
};
