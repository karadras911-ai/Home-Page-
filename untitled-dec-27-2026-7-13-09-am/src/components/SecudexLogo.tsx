import { useEffect, useRef, useState } from 'react';
import {
  extractAlphaMask,
  renderDebossedCavityLayer,
  renderRecessedInnerShadow,
} from '../lib/logoRelief';

interface SecudexLogoProps {
  className?: string;
  /** Enable 9-second iridescent multi-color metallic reflection across the letters and shield */
  iridescent?: boolean;
  /** Carve smooth 3D beveled recessed cavities matching every letter & shield segment into the platform beneath */
  debossed?: boolean;
}

const LOGO_ALPHA_SRC = '/assets/aistudio/secudex-logo-alpha_a001b233.png';

const NATURAL_W = 648;
const NATURAL_H = 137;
// High 3x supersampling so curves and diagonal strokes have silky anti-aliased edges
const RELIEF_SCALE = 3;
const RELIEF_PAD = 30;
const CANVAS_W = NATURAL_W * RELIEF_SCALE + RELIEF_PAD * 2; // 2004
const CANVAS_H = NATURAL_H * RELIEF_SCALE + RELIEF_PAD * 2; // 471

const INNER_INSET_STYLE = {
  left: `${(RELIEF_PAD / CANVAS_W) * 100}%`,
  right: `${(RELIEF_PAD / CANVAS_W) * 100}%`,
  top: `${(RELIEF_PAD / CANVAS_H) * 100}%`,
  bottom: `${(RELIEF_PAD / CANVAS_H) * 100}%`,
};

/**
 * Renders the alpha-transparent SECUDEX logo extracted directly from the attached
 * brand artwork. In `debossed` mode, generates 3x-supersampled, Gaussian-smoothed
 * 3D beveled recessed cavities around every letter and shield segment (matching Q2
 * lighting) plus a soft overhang cast shadow inside the letters.
 */
export default function SecudexLogo({
  className = 'w-64',
  iridescent = false,
  debossed = false,
}: SecudexLogoProps) {
  const cavityCanvasRef = useRef<HTMLCanvasElement>(null);
  const shadowCanvasRef = useRef<HTMLCanvasElement>(null);
  const [reliefReady, setReliefReady] = useState(false);

  useEffect(() => {
    if (!debossed) return;
    let cancelled = false;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      const cavityCanvas = cavityCanvasRef.current;
      const shadowCanvas = shadowCanvasRef.current;
      if (!cavityCanvas || !shadowCanvas) return;

      const offscreen = document.createElement('canvas');
      offscreen.width = CANVAS_W;
      offscreen.height = CANVAS_H;
      const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!offCtx) return;

      offCtx.imageSmoothingEnabled = true;
      offCtx.imageSmoothingQuality = 'high';
      offCtx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      offCtx.drawImage(
        img,
        RELIEF_PAD,
        RELIEF_PAD,
        NATURAL_W * RELIEF_SCALE,
        NATURAL_H * RELIEF_SCALE
      );
      const srcData = offCtx.getImageData(0, 0, CANVAS_W, CANVAS_H);
      const alphaMask = extractAlphaMask(srcData.data, CANVAS_W, CANVAS_H);

      // 1. Silky Gaussian-smoothed 3D carved beveled cavity jambs
      const cavityRgba = renderDebossedCavityLayer(alphaMask, CANVAS_W, CANVAS_H, {
        cavityBevelPx: 10,
        bevelStrength: 3.4,
      });
      cavityCanvas.width = CANVAS_W;
      cavityCanvas.height = CANVAS_H;
      const cCtx = cavityCanvas.getContext('2d');
      if (cCtx) {
        cCtx.imageSmoothingEnabled = true;
        cCtx.imageSmoothingQuality = 'high';
        cCtx.putImageData(
          new ImageData(new Uint8ClampedArray(cavityRgba), CANVAS_W, CANVAS_H),
          0,
          0
        );
      }

      // 2. Soft offset overhang cast shadow falling from top-left platform lip onto recessed letters
      const shadowRgba = renderRecessedInnerShadow(alphaMask, CANVAS_W, CANVAS_H, {
        shadowBlurPx: 3,
        shadowOffsetX: 4,
        shadowOffsetY: 4.5,
        shadowOpacity: 0.44,
      });
      shadowCanvas.width = CANVAS_W;
      shadowCanvas.height = CANVAS_H;
      const sCtx = shadowCanvas.getContext('2d');
      if (sCtx) {
        sCtx.imageSmoothingEnabled = true;
        sCtx.imageSmoothingQuality = 'high';
        sCtx.putImageData(
          new ImageData(new Uint8ClampedArray(shadowRgba), CANVAS_W, CANVAS_H),
          0,
          0
        );
      }

      setReliefReady(true);
    };
    img.src = LOGO_ALPHA_SRC;

    return () => {
      cancelled = true;
    };
  }, [debossed]);

  if (!debossed) {
    return (
      <div
        className={`relative aspect-[648/137] select-none ${className}`}
        aria-label="SECUDEX"
      >
        <img
          src={LOGO_ALPHA_SRC}
          alt="SECUDEX"
          className="pointer-events-none block h-full w-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.5)]"
        />
        {iridescent && (
          <div
            aria-hidden="true"
            className="logo-iridescent-layer pointer-events-none absolute inset-0"
          />
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="secudex-logo-debossed"
      data-relief-ready={reliefReady ? 'true' : 'false'}
      className={`relative aspect-[2004/471] select-none ${className}`}
      aria-label="SECUDEX"
    >
      {/* Layer 1: Smooth 3x-supersampled 3D carved beveled cavity jambs */}
      <canvas
        ref={cavityCanvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200 ${
          reliefReady ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Layer 2: Crisp original logo seated cleanly inside the carved grooves */}
      <div className="pointer-events-none absolute" style={INNER_INSET_STYLE}>
        <img
          src={LOGO_ALPHA_SRC}
          alt="SECUDEX"
          className="block h-full w-full object-contain"
        />

        {/* Layer 3: 9-second iridescent shimmer clipped strictly to the recessed letter shapes */}
        {iridescent && (
          <div
            aria-hidden="true"
            className="logo-iridescent-layer pointer-events-none absolute inset-0 opacity-64"
          />
        )}
      </div>

      {/* Layer 4: Smooth Gaussian overhang cast shadow onto recessed letters */}
      <canvas
        ref={shadowCanvasRef}
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-200 ${
          reliefReady ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </div>
  );
}
