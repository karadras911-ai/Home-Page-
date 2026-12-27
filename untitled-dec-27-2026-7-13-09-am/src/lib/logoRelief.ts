/**
 * Pure smoothed heightfield & normal-map math for rendering silky, anti-aliased
 * 3D debossed SECUDEX logo cavities directly from the PNG alpha channel.
 * Lighting basis matches PbrBackdrop.tsx and MonitorWall.tsx (key light from TOP-LEFT).
 */

export interface ReliefRenderOptions {
  /** Width of the outer carved cavity slope in canvas pixels */
  cavityBevelPx?: number;
  /** Depth scale for surface normal steepness */
  bevelStrength?: number;
  /** Blur radius for offset inner overhang shadow on recessed letters */
  shadowBlurPx?: number;
  /** Horizontal overhang shadow offset in canvas pixels */
  shadowOffsetX?: number;
  /** Vertical overhang shadow offset in canvas pixels */
  shadowOffsetY?: number;
  /** Max alpha multiplier [0..1] for recessed inner overhang shadow */
  shadowOpacity?: number;
}

const INF = 1e6;

/**
 * Extracts normalized alpha mask [0..1] from RGBA pixel data.
 */
export function extractAlphaMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): Float32Array {
  const count = width * height;
  const mask = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    mask[i] = rgba[i * 4 + 3] / 255;
  }
  return mask;
}

/**
 * Smoothstep interpolation clamped to [0..1].
 */
export function smoothstep01(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Fast O(W*H) multi-pass separable box blur (converges closely to a true Gaussian
 * after 3 passes). Eliminates all diagonal stair-stepping on Chamfer distance fields
 * and produces silky-smooth CNC-milled bevel normals.
 */
export function boxBlurSeparable(
  src: Float32Array,
  width: number,
  height: number,
  radius: number,
  passes = 3
): Float32Array {
  const r = Math.max(0, Math.floor(radius));
  if (r === 0 || passes <= 0) return new Float32Array(src);

  let current = new Float32Array(src);
  const temp = new Float32Array(src.length);
  const next = new Float32Array(src.length);
  const win = r * 2 + 1;

  for (let p = 0; p < passes; p++) {
    // Horizontal running-sum pass
    for (let y = 0; y < height; y++) {
      const row = y * width;
      let sum = 0;
      for (let i = -r; i <= r; i++) {
        const cx = Math.max(0, Math.min(width - 1, i));
        sum += current[row + cx];
      }
      for (let x = 0; x < width; x++) {
        temp[row + x] = sum / win;
        const removeX = Math.max(0, x - r);
        const addX = Math.min(width - 1, x + r + 1);
        sum += current[row + addX] - current[row + removeX];
      }
    }

    // Vertical running-sum pass
    for (let x = 0; x < width; x++) {
      let sum = 0;
      for (let i = -r; i <= r; i++) {
        const cy = Math.max(0, Math.min(height - 1, i));
        sum += temp[cy * width + x];
      }
      for (let y = 0; y < height; y++) {
        next[y * width + x] = sum / win;
        const removeY = Math.max(0, y - r);
        const addY = Math.min(height - 1, y + r + 1);
        sum += temp[addY * width + x] - temp[removeY * width + x];
      }
    }

    current.set(next);
  }

  return current;
}

/**
 * Fast two-pass Chamfer distance transform returning smooth Euclidean-like
 * distance in pixels to the nearest pixel matching the threshold.
 */
export function computeChamferDistance(
  mask: Float32Array,
  width: number,
  height: number,
  insideTarget: boolean,
  threshold = 0.42
): Float32Array {
  const count = width * height;
  const dist = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const isHit = insideTarget ? mask[i] >= threshold : mask[i] < threshold;
    dist[i] = isHit ? 0 : INF;
  }

  const d1 = 1;
  const d2 = 1.41421356;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      let best = dist[idx];
      if (best === 0) continue;

      if (x > 0) best = Math.min(best, dist[idx - 1] + d1);
      if (y > 0) {
        best = Math.min(best, dist[idx - width] + d1);
        if (x > 0) best = Math.min(best, dist[idx - width - 1] + d2);
        if (x < width - 1) best = Math.min(best, dist[idx - width + 1] + d2);
      }
      dist[idx] = best;
    }
  }

  for (let y = height - 1; y >= 0; y--) {
    const row = y * width;
    for (let x = width - 1; x >= 0; x--) {
      const idx = row + x;
      let best = dist[idx];
      if (best === 0) continue;

      if (x < width - 1) best = Math.min(best, dist[idx + 1] + d1);
      if (y < height - 1) {
        best = Math.min(best, dist[idx + width] + d1);
        if (x < width - 1) best = Math.min(best, dist[idx + width + 1] + d2);
        if (x > 0) best = Math.min(best, dist[idx + width - 1] + d2);
      }
      dist[idx] = best;
    }
  }

  return dist;
}

/**
 * Computes continuous carved heightfield H(x, y):
 * - 0.0 on the flat raised convex platform face
 * - slopes smoothly down into -1.0 along the slanted bevel jambs surrounding EVERY letter & shield segment
 * - stays recessed at -1.0 across the cavity floor where the logo glyph sits
 */
export function buildCavityHeightfield(
  outsideDist: Float32Array,
  cavityBevelPx: number
): Float32Array {
  const count = outsideDist.length;
  const h = new Float32Array(count);
  const w = Math.max(1, cavityBevelPx);

  for (let i = 0; i < count; i++) {
    const d = outsideDist[i];
    if (d <= 0) {
      h[i] = -1;
    } else if (d >= w) {
      h[i] = 0;
    } else {
      h[i] = smoothstep01(d / w) - 1;
    }
  }
  return h;
}

/**
 * Renders the silky, anti-aliased recessed 3D beveled cavity layer (jamb walls,
 * bottom-right violet-lilac directional reflex, top-left deep shadow & soft lip crest)
 * as transparent RGBA pixels with zero staircase artifacts.
 */
export function renderDebossedCavityLayer(
  alphaMask: Float32Array,
  width: number,
  height: number,
  options: ReliefRenderOptions = {}
): Uint8ClampedArray {
  const cavityBevelPx = options.cavityBevelPx ?? 14;
  const bevelStrength = options.bevelStrength ?? 4.2;

  // Smooth the alpha mask first so curves have zero pixel staircase before distance calculation
  const smoothMask = boxBlurSeparable(alphaMask, width, height, 1, 2);
  const outsideDist = computeChamferDistance(smoothMask, width, height, true, 0.42);
  const rawHeight = buildCavityHeightfield(outsideDist, cavityBevelPx);

  // Gaussian-like multi-pass smoothing on the heightfield eliminates 100% of Chamfer diagonal jaggies
  const smoothRadius = Math.max(1, Math.min(3, Math.round(cavityBevelPx * 0.16)));
  const heightField = boxBlurSeparable(rawHeight, width, height, smoothRadius, 3);

  // Light direction matching PbrBackdrop.tsx & MonitorWall.tsx (TOP-LEFT in canvas Y-down coords)
  const lx = -0.6;
  const ly = -0.58;
  const lz = 0.55;
  const lLen = Math.hypot(lx, ly, lz);
  const lnx = lx / lLen;
  const lny = ly / lLen;
  const lnz = lz / lLen;

  const out = new Uint8ClampedArray(width * height * 4);

  for (let y = 2; y < height - 2; y++) {
    const row = y * width;
    for (let x = 2; x < width - 2; x++) {
      const idx = row + x;
      const hVal = heightField[idx];
      if (hVal > -0.004) continue;

      // Central 2-pixel Sobel-like gradient for ultra-smooth surface normals
      const dHdx = (heightField[idx + 1] - heightField[idx - 1]) * 0.5 * bevelStrength;
      const dHdy = (heightField[idx + width] - heightField[idx - width]) * 0.5 * bevelStrength;

      let nx = -dHdx;
      let ny = -dHdy;
      let nz = 1;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;

      // Continuous smooth lighting response (zero hard seam/threshold between shadow & lit wall!)
      const nDotL = nx * lnx + ny * lny + nz * lnz;
      const dirDelta = nDotL - lnz;
      const litFactor = smoothstep01((dirDelta + 0.06) / 0.56);
      const shadowFactor = smoothstep01((-dirDelta + 0.06) / 0.56);

      // Soft outer bevel rim opacity ramp (anti-aliased fade into the raised platform face)
      const depthMask = smoothstep01(-hVal / 0.14);

      // Soft continuous rim catch-light right along the sunlit bottom-right lip crest (no hard 1px ring!)
      const rimBand =
        smoothstep01((hVal + 0.36) / 0.18) * (1 - smoothstep01((hVal + 0.14) / 0.12));
      const rimGlow = rimBand * litFactor;

      // Base deep indigo cavity shadow tone
      let r = 8;
      let g = 5;
      let b = 22;

      // Blend bottom-right violet-lilac directional reflex cleanly
      r += litFactor * 74 + rimGlow * 78;
      g += litFactor * 54 + rimGlow * 66;
      b += litFactor * 138 + rimGlow * 76;

      // Deepen top-left shadow slope
      const darken = 1 - shadowFactor * 0.55;
      r *= darken;
      g *= darken;
      b *= darken;

      const alphaNorm = depthMask * Math.min(1, 0.78 + shadowFactor * 0.2 + litFactor * 0.18);

      const o = idx * 4;
      out[o] = Math.min(255, Math.max(0, Math.round(r)));
      out[o + 1] = Math.min(255, Math.max(0, Math.round(g)));
      out[o + 2] = Math.min(255, Math.max(0, Math.round(b)));
      out[o + 3] = Math.min(255, Math.max(0, Math.round(alphaNorm * 244)));
    }
  }

  return out;
}

/**
 * Renders a silky Gaussian offset inner-overhang shadow cast from the top-left
 * platform lip directly onto the recessed logo letters (zero jagged gradient edge artifacts).
 */
export function renderRecessedInnerShadow(
  alphaMask: Float32Array,
  width: number,
  height: number,
  options: ReliefRenderOptions = {}
): Uint8ClampedArray {
  const blurRadius = options.shadowBlurPx ?? 4;
  const offsetX = Math.round(options.shadowOffsetX ?? 5);
  const offsetY = Math.round(options.shadowOffsetY ?? 6);
  const shadowOpacity = options.shadowOpacity ?? 0.62;

  // Smooth exterior mask shifted toward bottom-right -> simulates overhang cast shadow
  const smoothAlpha = boxBlurSeparable(alphaMask, width, height, 1, 1);
  const blurredAlpha = boxBlurSeparable(smoothAlpha, width, height, blurRadius, 3);

  const out = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y++) {
    const srcY = y - offsetY;
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const idx = row + x;
      const a = smoothAlpha[idx];
      if (a < 0.02) continue;

      const srcX = x - offsetX;
      const shiftedAlpha =
        srcX >= 0 && srcX < width && srcY >= 0 && srcY < height
          ? blurredAlpha[srcY * width + srcX]
          : 0;

      // Pixels near the top-left inside edge have shiftedAlpha < 1 -> receive smooth overhang shadow
      const shadowStrength = Math.max(0, 1 - shiftedAlpha);
      if (shadowStrength <= 0.01) continue;

      const o = idx * 4;
      out[o] = 4;
      out[o + 1] = 2;
      out[o + 2] = 14;
      out[o + 3] = Math.min(255, Math.round(shadowStrength * shadowOpacity * a * 255));
    }
  }

  return out;
}
