/**
 * Text rendered to a canvas, then used as a texture in the 3D world.
 *
 * Malayalam is a complex script: "ക്ലിനിക്ക്" requires conjunct formation and
 * vowel-sign reordering that SDF text libraries built around Latin do not get
 * right. Rendering through the browser's own text engine into a canvas gives
 * perfect shaping for free, and because the result is a texture it still passes
 * through the bloom pass and lights the scene like real neon.
 *
 * Text is drawn twice — once with a wide shadow blur, once sharp — so the alpha
 * channel carries a soft halo around a hot core. `neonGlow.glsl` reads that
 * gradient to produce tube falloff.
 */

import * as THREE from 'three';

export interface TextTextureOptions {
  text: string;
  /** Full CSS font shorthand, e.g. `700 128px "Noto Sans Malayalam"`. */
  font: string;
  fontSize?: number;
  letterSpacing?: string;
  /** Extra horizontal padding in pixels, keeps the blur from clipping. */
  padding?: number;
}

export interface TextTextureResult {
  texture: THREE.CanvasTexture;
  /** width / height of the generated canvas, for sizing the sign plane. */
  aspect: number;
  width: number;
  height: number;
}

const MAX_TEXTURE_WIDTH = 2048;

export function createTextTexture({
  text,
  font,
  fontSize = 128,
  letterSpacing = '0.04em',
  padding = 0,
}: TextTextureOptions): TextTextureResult {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');

  if (!ctx) {
    const texture = new THREE.CanvasTexture(canvas);
    return { texture, aspect: 1, width: 1, height: 1 };
  }

  const blur = fontSize * 0.3;
  const pad = padding + blur * 2;

  // Measure with the real font before sizing the canvas.
  ctx.font = font;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      letterSpacing;
  }
  const metrics = ctx.measureText(text);
  const ascent = metrics.actualBoundingBoxAscent || fontSize * 0.8;
  const descent = metrics.actualBoundingBoxDescent || fontSize * 0.25;

  const width = Math.min(MAX_TEXTURE_WIDTH, Math.ceil(metrics.width + pad * 2));
  const height = Math.ceil(ascent + descent + pad * 2);

  canvas.width = Math.max(2, width);
  canvas.height = Math.max(2, height);

  // Resizing the canvas resets the 2D context, so restore the drawing state.
  ctx.font = font;
  if ('letterSpacing' in ctx) {
    (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing =
      letterSpacing;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';

  const cx = canvas.width / 2;
  const cy = pad + ascent - (ascent + descent) / 2 + (ascent + descent) / 2;

  // Halo pass — builds the soft shoulder in the alpha channel.
  ctx.shadowColor = 'rgba(255,255,255,0.85)';
  ctx.shadowBlur = blur;
  ctx.globalAlpha = 0.55;
  ctx.fillText(text, cx, cy);
  ctx.fillText(text, cx, cy);

  // Core pass — the hot centre of the neon tube.
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.fillText(text, cx, cy);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;

  return {
    texture,
    aspect: canvas.width / canvas.height,
    width: canvas.width,
    height: canvas.height,
  };
}

/**
 * Resolves once the webfonts the signs depend on are actually available.
 * Drawing before this point silently falls back to a system font and produces
 * signs with the wrong metrics.
 */
export async function waitForFonts(): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('400 128px "Bebas Neue"'),
      document.fonts.load('700 128px "Noto Sans Malayalam"'),
      document.fonts.load('700 128px "Space Grotesk"'),
    ]);
    await document.fonts.ready;
  } catch {
    // A font failure must never block the world from rendering.
  }
}
