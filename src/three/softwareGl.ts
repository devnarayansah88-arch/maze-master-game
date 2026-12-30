/**
 * Detects software WebGL rasterizers (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Used strictly to scale rendering cost (pixel ratio, shadows, antialiasing, frame pacing)
 * without ever altering scene content, geometry, or layout.
 */
let cached: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cached !== null) return cached;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cached = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cached = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cached;
  } catch {
    cached = true;
    return true;
  }
}

let cachedLowPower: boolean | null = null;

/**
 * Heuristic detector for budget/low-memory mobile devices so the renderer can gently
 * cap pixel ratio (1.5x) and shadow map resolution (512x512) without degrading desktop
 * or flagship visuals or altering gameplay/layout.
 */
export function detectLowPowerDevice(): boolean {
  if (cachedLowPower !== null) return cachedLowPower;
  if (typeof navigator === 'undefined') return false;
  try {
    const ua = navigator.userAgent || '';
    const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
    const cores = navigator.hardwareConcurrency ?? 8;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    cachedLowPower = isMobile && (cores <= 4 || mem <= 4);
    return cachedLowPower;
  } catch {
    cachedLowPower = false;
    return false;
  }
}

