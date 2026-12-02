import * as THREE from 'three';

/**
 * Global cel lighting: every lit material in the game (standard, physical, lambert) gets the same
 * three flat tones — lit, shade and a deep fold — with a short, clean step between them, and crisp
 * shadow edges. Shade colour comes from the hemisphere/ambient light, which the sky keys tint cool,
 * so shadows are *mixed* colours rather than darkened lit colours (as in Painted Valley).
 * Patched once into THREE.ShaderChunk before any material compiles.
 */
let applied = false;

const CEL_FN = `
float celBand( float x ) {
  float lit = smoothstep( 0.27, 0.33, x );
  float mid = smoothstep( 0.015, 0.06, x );
  return mix( 0.0, mix( 0.42, 1.0, lit ), mid );
}
`;

export function applyCelShading(): void {
  if (applied) return;
  applied = true;
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  // shared helper available to all lighting models
  C.lights_pars_begin = CEL_FN + C.lights_pars_begin;
  C.lights_physical_pars_fragment = C.lights_physical_pars_fragment.replace(
    'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
    'float dotNL = celBand( saturate( dot( geometryNormal, directLight.direction ) ) );',
  );
  C.lights_lambert_pars_fragment = C.lights_lambert_pars_fragment.replace(
    'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
    'float dotNL = celBand( saturate( dot( geometryNormal, directLight.direction ) ) );',
  );
  // crisp painted shadow edges for the sun
  C.lights_fragment_begin = C.lights_fragment_begin.replace(
    /directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap\[ i \], ([^;]*?)\) : 1\.0;/,
    'directLight.color *= ( directLight.visible && receiveShadow ) ? smoothstep( 0.3, 0.7, getShadow( directionalShadowMap[ i ], $1) ) : 1.0;',
  );
}

export function celShadingActive(): boolean {
  const C = THREE.ShaderChunk as unknown as Record<string, string>;
  return C.lights_physical_pars_fragment.includes('celBand(');
}
