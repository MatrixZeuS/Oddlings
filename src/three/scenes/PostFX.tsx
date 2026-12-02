import { useCallback, useEffect, useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { EffectComposer, Bloom, N8AO, Vignette, SMAA, ToneMapping, DepthOfField, HueSaturation, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useGame } from '../../game/core/GameState';
import { InkEffect, LineIdPass, PaintEffect } from '../painterly/PaintFrame';
import type { QualityProfile } from '../painterly/quality';

/**
 * The painted frame. Order: scene → line ids → (AO) → brush filter (Kuwahara) → ink lines → bloom →
 * grade → tone map → vignette → SMAA. Each stage is switched by the quality profile; the brush filter
 * and ink can also be toggled independently ("paint finish").
 */
export function PostFX({ profile }: { profile: QualityProfile }) {
  const cinematic = useGame((s) => s.ui.mode === 'hatching' && !s.ui.reveal);
  const paintOn = useGame((s) => s.save.settings.paintFinish !== false);
  const { scene, camera, size, viewport } = useThree();
  const idPass = useMemo(() => new LineIdPass(scene, camera), [scene, camera]);
  const paint = useMemo(() => new PaintEffect(idPass, profile.kuwahara), [idPass, profile.kuwahara]);
  // lines scale gently with resolution so they read the same at 1080p and 4K
  const ink = useMemo(() => new InkEffect(idPass, Math.max(1, (size.height * viewport.dpr) / 900)), [idPass, size.height, viewport.dpr]);
  useEffect(() => () => {
    idPass.dispose();
    paint.dispose();
    ink.dispose();
  }, [idPass, paint, ink]);
  // N8AO converts to sRGB by default; later effects expect linear colour.
  const aoRef = useCallback((pass: { configuration: { gammaCorrection: boolean } } | null) => {
    if (pass) pass.configuration.gammaCorrection = false;
  }, []);
  const paintActive = paintOn && profile.kuwahara > 0;
  const inkActive = paintOn && profile.ink;
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      {paintActive || inkActive ? <primitive object={idPass} /> : <></>}
      {profile.ao ? <N8AO ref={aoRef} aoRadius={0.9} distanceFalloff={0.6} intensity={1.6} halfRes quality="medium" color="#3a3560" /> : <></>}
      {paintActive ? <primitive object={paint} /> : <></>}
      {inkActive ? <primitive object={ink} /> : <></>}
      {profile.bloom ? <Bloom mipmapBlur luminanceThreshold={1.1} luminanceSmoothing={0.15} intensity={0.5} radius={0.65} /> : <></>}
      {cinematic && profile.dof ? <DepthOfField focusDistance={0.012} focalLength={0.03} bokehScale={2} /> : <></>}
      <HueSaturation saturation={0.16} />
      <BrightnessContrast brightness={0.01} contrast={0.11} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.3} darkness={0.32} />
      <SMAA />
    </EffectComposer>
  );
}
