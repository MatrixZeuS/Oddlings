import React, { useEffect, useImperativeHandle, useRef } from 'react';
import { CreatureTraits, GrowthStage } from '../../types/creature';
import { CreaturePreviewController } from '../../three/scene/CreaturePreviewController';

export interface CreaturePreviewHandle {
  resetCamera: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
  setYaw: (yawRadians: number) => void;
  setZoom: (factor: number) => void;
  triggerJoy: () => void;
}

interface CreaturePreviewCanvasProps {
  creatureId?: string;
  traits: CreatureTraits;
  growthStage?: GrowthStage;
  backgroundHex?: string;
  className?: string;
}

export const CreaturePreviewCanvas = React.forwardRef<
  CreaturePreviewHandle,
  CreaturePreviewCanvasProps
>(({ creatureId = 'preview', traits, growthStage = 'adult', backgroundHex = '#EFF4EE', className = '' }, ref) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<CreaturePreviewController | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const ctrl = new CreaturePreviewController(el, backgroundHex);
    controllerRef.current = ctrl;
    return () => {
      ctrl.dispose();
      controllerRef.current = null;
    };
  }, [backgroundHex]);

  useEffect(() => {
    controllerRef.current?.setCreature({
      id: creatureId,
      traits,
      growthStage,
    });
  }, [creatureId, traits, growthStage]);

  useImperativeHandle(ref, () => ({
    resetCamera: () => controllerRef.current?.resetCamera(),
    zoomIn: () => controllerRef.current?.zoomStep(-0.35),
    zoomOut: () => controllerRef.current?.zoomStep(0.35),
    setYaw: (yawRadians: number) => controllerRef.current?.setTurntableYaw(yawRadians),
    setZoom: (factor: number) => controllerRef.current?.setZoomLevel(factor),
    triggerJoy: () => controllerRef.current?.triggerJoy(),
  }));

  return (
    <div
      ref={mountRef}
      data-testid="creature-preview-canvas"
      className={`w-full h-full overflow-hidden ${className}`}
    />
  );
});

CreaturePreviewCanvas.displayName = 'CreaturePreviewCanvas';
