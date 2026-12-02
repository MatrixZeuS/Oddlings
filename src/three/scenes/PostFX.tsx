import { EffectComposer, Bloom, N8AO, Vignette, SMAA, ToneMapping, DepthOfField, HueSaturation, BrightnessContrast } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { useCallback } from 'react';
import { useGame } from '../../game/core/GameState';

/**
 * High-quality post stack: soft ambient occlusion grounds creatures and props, bloom lets eggs,
 * crystals and glowing markings shine, a gentle vignette and a shallow focus during hatch cinematics.
 */
export function PostFX() {
  const cinematic = useGame((s) => s.ui.mode === 'hatching' && !s.ui.reveal);
  // N8AO converts to sRGB by default; later effects (tone mapping, output) expect linear colour.
  const aoRef = useCallback((pass: { configuration: { gammaCorrection: boolean } } | null) => {
    if (pass) pass.configuration.gammaCorrection = false;
  }, []);
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO ref={aoRef} aoRadius={0.9} distanceFalloff={0.6} intensity={2.2} halfRes quality="medium" color="#2a3528" />
      <Bloom mipmapBlur luminanceThreshold={1.15} luminanceSmoothing={0.15} intensity={0.55} radius={0.65} />
      {cinematic ? <DepthOfField focusDistance={0.012} focalLength={0.03} bokehScale={2.2} /> : <></>}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <HueSaturation saturation={0.12} />
      <BrightnessContrast brightness={-0.02} contrast={0.1} />
      <Vignette offset={0.28} darkness={0.38} />
      <SMAA />
    </EffectComposer>
  );
}
