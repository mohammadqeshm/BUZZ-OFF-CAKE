/**
 * Quick capability probe: can this browser / device create a WebGL context at all?
 * Used before booting the 3D engine so unsupported devices get a friendly message
 * instead of a blank white page.
 */
export function isWebGLAvailable(): boolean {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;
    if (!('WebGLRenderingContext' in window) && !('WebGL2RenderingContext' in window)) return false;
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);
    if (!gl) return false;
    // Release the probe context right away so we don't waste one of the browser's limited contexts.
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
