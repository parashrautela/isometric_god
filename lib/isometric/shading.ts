import { ShadedColors, ShadingOptions } from './types';

/**
 * Parses a hex color string (#RGB, #RRGGBB) to RGB components [0..255].
 */
export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let cleanHex = hex.replace('#', '').trim();

  if (cleanHex.length === 3) {
    cleanHex = cleanHex
      .split('')
      .map((c) => c + c)
      .join('');
  }

  if (cleanHex.length !== 6) {
    // Fallback for invalid hex
    return { r: 100, g: 100, b: 100 };
  }

  const num = parseInt(cleanHex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * Converts RGB components [0..255] to HSL:
 * h: [0..360], s: [0..100], l: [0..100]
 */
export function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rNorm = r / 255;
  const gNorm = g / 255;
  const bNorm = b / 255;

  const max = Math.max(rNorm, gNorm, bNorm);
  const min = Math.min(rNorm, gNorm, bNorm);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);

    switch (max) {
      case rNorm:
        h = ((gNorm - bNorm) / delta + (gNorm < bNorm ? 6 : 0)) * 60;
        break;
      case gNorm:
        h = ((bNorm - rNorm) / delta + 2) * 60;
        break;
      case bNorm:
        h = ((rNorm - gNorm) / delta + 4) * 60;
        break;
    }
  }

  return {
    h: h,
    s: s * 100,
    l: l * 100,
  };
}

/**
 * Converts HSL (h: [0..360], s: [0..100], l: [0..100]) to hex string (#RRGGBB).
 */
export function hslToHex(h: number, s: number, l: number): string {
  const hNorm = ((h % 360) + 360) % 360;
  const sNorm = Math.max(0, Math.min(100, s)) / 100;
  const lNorm = Math.max(0, Math.min(100, l)) / 100;

  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((hNorm / 60) % 2) - 1));
  const m = lNorm - c / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hNorm >= 0 && hNorm < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (hNorm >= 60 && hNorm < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (hNorm >= 120 && hNorm < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (hNorm >= 180 && hNorm < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (hNorm >= 240 && hNorm < 300) {
    r = x;
    g = 0;
    b = c;
  } else {
    r = c;
    g = 0;
    b = x;
  }

  const toHex2 = (val: number) => {
    const clamped = Math.max(0, Math.min(255, Math.round((val + m) * 255)));
    const hex = clamped.toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };

  return `#${toHex2(r)}${toHex2(g)}${toHex2(b)}`;
}

/**
 * Derives shaded colors (top: lightest/base, left: medium, right: darkest)
 * using HSL lightness adjustment.
 *
 * Default adjustment:
 * - Top face: Base lightness (100% or original hex)
 * - Left face: -15% lightness (multiplier 0.85)
 * - Right face: -30% lightness (multiplier 0.70)
 */
export function getShadedColors(
  baseHex: string,
  options: ShadingOptions = {}
): ShadedColors {
  const {
    topLightnessMultiplier = 1.0,
    leftLightnessMultiplier = 0.85,
    rightLightnessMultiplier = 0.70,
  } = options;

  const rgb = hexToRgb(baseHex);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);

  // If the base color is extremely dark (l < 15), we offset lightness upward slightly
  // to ensure distinct contrast between the three faces.
  let baseLightness = hsl.l;
  if (baseLightness < 15) {
    baseLightness = 20;
  }

  const topLightness = Math.min(100, Math.max(0, baseLightness * topLightnessMultiplier));
  const leftLightness = Math.min(100, Math.max(0, baseLightness * leftLightnessMultiplier));
  const rightLightness = Math.min(100, Math.max(0, baseLightness * rightLightnessMultiplier));

  return {
    top: topLightnessMultiplier === 1.0 && hsl.l >= 15 ? baseHex : hslToHex(hsl.h, hsl.s, topLightness),
    left: hslToHex(hsl.h, hsl.s, leftLightness),
    right: hslToHex(hsl.h, hsl.s, rightLightness),
  };
}
