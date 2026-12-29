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
