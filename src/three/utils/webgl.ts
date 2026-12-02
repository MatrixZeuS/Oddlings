import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

/** Detect software WebGL renderers (SwiftShader, llvmpipe, WARP) once via GPU renderer string. */
export function isSoftwareGl(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = false;
    return false;
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = false;
    return false;
  }
}

/**
 * Software-WebGL frame pacer: waits for the current draw call fence to signal,
 * then waits `cooldownMs` so CPU rendering never starves browser input or layout.
 */
export function scheduleAfterDraw(gl: THREE.WebGLRenderer, cb: () => void, cooldownMs = 80): () => void {
  let cancelled = false;
  let timer = 0;
  const ctx = gl.getContext() as WebGL2RenderingContext | null;

  if (!ctx || typeof ctx.fenceSync !== 'function') {
    timer = window.setTimeout(() => {
      if (!cancelled) cb();
    }, cooldownMs);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }

  const sync = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0);
  ctx.flush();

  const poll = () => {
    if (cancelled) {
      if (sync) ctx.deleteSync(sync);
      return;
    }
    const status = sync ? ctx.getSyncParameter(sync, ctx.SYNC_STATUS) : ctx.SIGNALED;
    if (status === ctx.UNSIGNALED) {
      timer = window.setTimeout(poll, 5);
    } else {
      if (sync) ctx.deleteSync(sync);
      timer = window.setTimeout(() => {
        if (!cancelled) cb();
      }, cooldownMs);
    }
  };

  timer = window.setTimeout(poll, 5);
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
    if (sync) {
      try {
        ctx.deleteSync(sync);
      } catch {
        /* ignore */
      }
    }
  };
}
