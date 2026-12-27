/**
 * Pure math, physical studio constants, procedural texture buffer generators,
 * camera framing, parallax damping helpers, and 8-second scan beam kinematics
 * for the procedural Three.js Ultra-PBR scanner assembly.
 */

export interface StudioParallaxTarget {
  yawRad: number;
  pitchRad: number;
}

export interface StudioBoundsSpec {
  recessW: number;
  recessH: number;
  recessRadius: number;
  recessBevelSize: number;
  recessBevelThickness: number;
  pedestalW: number;
  pedestalH: number;
  pedestalRadius: number;
  pedestalDepth: number;
  pedestalBevelSize: number;
  pedestalBevelThickness: number;
  scannerOuterW: number;
  scannerOuterH: number;
  scannerOuterRadius: number;
  scannerInnerW: number;
  scannerInnerH: number;
  scannerInnerRadius: number;
  scannerDepth: number;
  scannerBevelSize: number;
  scannerBevelThickness: number;
  glassW: number;
  glassH: number;
  hudW: number;
  hudH: number;
  bevelSegments: number;
}

/**
 * Unified 3D world-space measurements (1 unit ≈ 100 CSS px at standard framing).
 * All stacked layers share strict frontal symmetry around X=0, Y=0.
 */
export const SCANNER_3D_SPEC: StudioBoundsSpec = {
  // Carved recessed pocket in the monolithic obsidian slab (#140f29)
  // Top lip: 5.84 x 3.36 -> bottom of 45° bevel wall: 5.44 x 2.96
  recessW: 5.84,
  recessH: 3.36,
  recessRadius: 0.24,
  recessBevelSize: 0.20,
  recessBevelThickness: 0.22,

  // Coated glossy white paper pedestal seated inside the recess (footprint 5.14 x 2.68 -> ~0.15 gap per side)
  pedestalW: 4.92,
  pedestalH: 2.46,
  pedestalRadius: 0.18,
  pedestalDepth: 0.16,
  pedestalBevelSize: 0.11,
  pedestalBevelThickness: 0.10,

  // Protruding anodized violet-obsidian scanner chassis emerging forward (+Z) from the white paper
  // Footprint 4.43 x 2.13; inner well opening 3.90 x 1.58 -> inner floor 3.71 x 1.39
  scannerOuterW: 4.24,
  scannerOuterH: 1.94,
  scannerOuterRadius: 0.14,
  scannerInnerW: 3.90,
  scannerInnerH: 1.58,
  scannerInnerRadius: 0.08,
  scannerDepth: 0.26,
  scannerBevelSize: 0.095,
  scannerBevelThickness: 0.095,

  // Physical transmissive optical glass & underlying vector CanvasTexture HUD
  glassW: 3.52,
  glassH: 1.32,
  hudW: 3.46,
  hudH: 1.28,

  bevelSegments: 8,
} as const;

export const STUDIO_CAMERA_FOV_DEG = 26;
export const MAX_PARALLAX_DEG = 1.5;
export const SCAN_CYCLE_SECONDS = 8.0;

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Computes optimal frontal camera Z distance for `PerspectiveCamera(fovDeg, aspect)`
 * so the carved recess + pedestal + protruding scanner sit comfortably within
 * Q4's flat safe zone on both desktop (1440x900) and mobile (390x844) viewports.
 */
export function computeStudioCameraZ(
  aspect: number,
  fovDeg = STUDIO_CAMERA_FOV_DEG,
  spec: Pick<StudioBoundsSpec, 'recessW' | 'recessH' | 'recessBevelSize'> = SCANNER_3D_SPEC
): number {
  const safeAspect = Math.max(0.6, aspect);
  const halfFovRad = ((fovDeg * 0.5) * Math.PI) / 180;
  const tanHalf = Math.tan(halfFovRad);

  const totalW = spec.recessW + spec.recessBevelSize * 2;
  const totalH = spec.recessH + spec.recessBevelSize * 2;

  const distByH = totalH / 0.72 / (2 * tanHalf);
  const distByW = totalW / 0.80 / (2 * tanHalf * safeAspect);

  return Math.max(distByH, distByW);
}

/**
 * Maps normalized pointer offset [-1..1] to bounded ±1.5° camera micro-parallax angles in radians.
 */
export function computeParallaxAngles(
  normX: number,
  normY: number,
  maxDeg = MAX_PARALLAX_DEG
): StudioParallaxTarget {
  const cx = clamp(normX, -1, 1);
  const cy = clamp(normY, -1, 1);
  const maxRad = (maxDeg * Math.PI) / 180;
  return {
    yawRad: cx * maxRad || 0,
    pitchRad: -cy * maxRad || 0,
  };
}

/**
 * Evaluates normalized horizontal beam position [0..1] and opacity [0..1] over the 8-second scan loop:
 * 0.0..0.44 -> sweep left to right, 0.44..0.50 -> dwell & reverse, 0.50..0.92 -> sweep right to left.
 */
export function evalScanBeamState(elapsedSec: number): { progress: number; opacity: number } {
  const t = ((elapsedSec % SCAN_CYCLE_SECONDS) + SCAN_CYCLE_SECONDS) % SCAN_CYCLE_SECONDS;
  const u = t / SCAN_CYCLE_SECONDS;

  if (u < 0.06) {
    const k = u / 0.06;
    return { progress: 0, opacity: k * 0.95 };
  }
  if (u < 0.42) {
    const k = (u - 0.06) / 0.36;
    // Smooth ease-in-out
    const s = k * k * (3 - 2 * k);
    return { progress: s, opacity: 0.96 };
  }
  if (u < 0.50) {
    const k = (u - 0.42) / 0.08;
    return { progress: 1, opacity: 0.96 - Math.sin(k * Math.PI) * 0.68 };
  }
  if (u < 0.86) {
    const k = (u - 0.50) / 0.36;
    const s = k * k * (3 - 2 * k);
    return { progress: 1 - s, opacity: 0.95 };
  }
  const k = (u - 0.86) / 0.14;
  return { progress: 0, opacity: Math.max(0, (1 - k * 1.4) * 0.92) };
}

function hash2D(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates a tileable grayscale RGBA buffer for the anodized obsidian slab's
 * micro-grained roughnessMap (subtle brushed grain + 1px micro-pitting).
 */
export function createAnodizedRoughnessBuffer(size = 256): Uint8ClampedArray {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    const rowStreak = (hash2D(y * 0.37, 19.3) - 0.5) * 22;
    for (let x = 0; x < size; x++) {
      const fine = (hash2D(x, y) - 0.5) * 32;
      const coarse = (hash2D(Math.floor(x * 0.25), Math.floor(y * 0.25)) - 0.5) * 14;
      const v = clamp(Math.round(186 + fine + rowStreak + coarse), 120, 245);
      const o = (y * size + x) * 4;
      data[o] = v;
      data[o + 1] = v;
      data[o + 2] = v;
      data[o + 3] = 255;
    }
  }
  return data;
}

/**
 * Generates a subtle tileable grayscale RGBA buffer simulating fine coated-paper
 * cellulose fiber micro-texture for `bumpMap` (`bumpScale: 0.002`).
 */
export function createPaperFiberBumpBuffer(size = 256): Uint8ClampedArray {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const micro = (hash2D(x * 1.13, y * 1.13) - 0.5) * 24;
      const fiberA = Math.sin((x * 0.28 + y * 0.14) * 0.9) * 8;
      const fiberB = Math.cos((x * 0.11 - y * 0.31) * 1.1) * 8;
      const v = clamp(Math.round(128 + micro + fiberA + fiberB), 84, 172);
      const o = (y * size + x) * 4;
      data[o] = v;
      data[o + 1] = v;
      data[o + 2] = v;
      data[o + 3] = 255;
    }
  }
  return data;
}
