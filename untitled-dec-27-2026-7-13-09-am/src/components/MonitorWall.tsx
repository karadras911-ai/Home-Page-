import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { renderApertureReliefRgba } from '../lib/apertureRelief';
import {
  computeApertureRowLayout,
  computePedestalGeometry,
  type ApertureRowLayout,
  type PedestalGeometry,
} from '../lib/pedestalRelief';
import { computeFlatSafeRect } from '../lib/safeLayout';
import { MONITORS, type MonitorId } from '../lib/secudex';
import AiControlAperture from './AiControlAperture';
import LawyerReviewAperture from './LawyerReviewAperture';
import PdfReportAperture from './PdfReportAperture';

const VIDEO_SECUDEX = '/assets/aistudio/step_174_media_2_d3966931.mp4';
const VIDEO_SLOWDOWN_RATE = 0.7; // 30% slower playback

interface MonitorWallProps {
  onPedestalChange?: (pedestal: PedestalGeometry | null) => void;
}

const APERTURE_FADE_CLASSES: Record<MonitorId, string> = {
  ai_scan: 'anim-aperture-video',
  lawyer_review: '',
  ai_control: '',
  final_report: '',
};

const OUTER_IDS = new Set<MonitorId>(['ai_scan', 'final_report']);

function VideoAperture() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const enforcePlayback = () => {
      el.muted = true;
      el.defaultMuted = true;
      el.playsInline = true;
      el.playbackRate = VIDEO_SLOWDOWN_RATE;
    };

    const tryPlay = () => {
      enforcePlayback();
      const promise = el.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Ignore transient autoplay rejection before metadata settles
        });
      }
    };

    tryPlay();
    el.addEventListener('loadedmetadata', enforcePlayback);
    el.addEventListener('loadeddata', tryPlay);
    el.addEventListener('canplay', tryPlay);
    el.addEventListener('play', enforcePlayback);
    const onVisibility = () => {
      if (!document.hidden && el.paused) tryPlay();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      el.removeEventListener('loadedmetadata', enforcePlayback);
      el.removeEventListener('loadeddata', tryPlay);
      el.removeEventListener('canplay', tryPlay);
      el.removeEventListener('play', enforcePlayback);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0a0718]">
      <video
        ref={videoRef}
        data-testid="aperture-video-player"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-label="Видео этапа анализа договора SECUDEX"
        className="h-full w-full scale-[1.06] object-cover object-[50%_26%] opacity-95 brightness-[0.94] contrast-[1.16] saturate-[0.88]"
      >
        <source src={VIDEO_SECUDEX} type="video/mp4" />
      </video>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(145deg,rgba(8,6,20,0.20)_0%,transparent_52%,rgba(14,10,32,0.28)_100%)]"
      />
      {/* Subtle 1px laser scanline sweep across the scanned contract */}
      <div
        aria-hidden="true"
        className="anim-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-8 border-b border-[#93c5fd]/45 bg-gradient-to-b from-transparent to-[#818cf8]/[0.12]"
      />
    </div>
  );
}

function ApertureContent({ id }: { id: MonitorId }) {
  if (id === 'ai_scan') return <VideoAperture />;
  if (id === 'lawyer_review') return <LawyerReviewAperture />;
  if (id === 'ai_control') return <AiControlAperture />;
  return <PdfReportAperture />;
}

/**
 * Generates a single cached 440x440 physically-lit 3D SDF shaft bevel & directional
 * cast-shadow texture shared by all 4 Q2 apertures (zero corner seams, zero floating drop shadows).
 */
function useApertureReliefOverlayUrl(): string {
  const [url, setUrl] = useState('');

  const rgbaBuffer = useMemo(
    () =>
      renderApertureReliefRgba({
        size: 440,
        outerMarginPx: 5,
        bevelWidthPx: 14,
        innerRadiusPx: 18,
        shadowReachPx: 30,
        shadowStrength: 0.94,
        reflexStrength: 0.78,
      }),
    []
  );

  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = rgbaBuffer.width;
    canvas.height = rgbaBuffer.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.putImageData(
      new ImageData(new Uint8ClampedArray(rgbaBuffer.data), rgbaBuffer.width, rgbaBuffer.height),
      0,
      0
    );
    const dataUrl = canvas.toDataURL('image/png');
    setUrl(dataUrl);
  }, [rgbaBuffer]);

  return url;
}

/**
 * Four recessed 1:1 apertures arranged horizontally left-to-right (01 -> 04) matching
 * the BIG - small - small - BIG stepped scheme inside Q2's flat safe-area, paired
 * with a sculpted convex oval pedestal ridge & tapering blade-ribs beneath.
 */
export default function MonitorWall({ onPedestalChange }: MonitorWallProps) {
  const reliefOverlayUrl = useApertureReliefOverlayUrl();
  const gridRef = useRef<HTMLDivElement>(null);
  const [desktopLayout, setDesktopLayout] = useState<ApertureRowLayout | null>(null);

  const measureLayoutAndPedestal = useCallback(() => {
    if (window.innerWidth < 1024) {
      setDesktopLayout(null);
      onPedestalChange?.(null);
      return;
    }

    const q2Flat = computeFlatSafeRect(window.innerWidth, window.innerHeight, 'q2', {
      top: 10,
      right: 10,
    });
    const nextLayout = computeApertureRowLayout(q2Flat);
    setDesktopLayout((prev) => {
      if (
        prev &&
        prev.outerSize === nextLayout.outerSize &&
        prev.innerSize === nextLayout.innerSize &&
        prev.gap === nextLayout.gap &&
        prev.pedestalZoneH === nextLayout.pedestalZoneH
      ) {
        return prev;
      }
      return nextLayout;
    });

    const el = gridRef.current;
    if (!el || !onPedestalChange) return;

    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      onPedestalChange(null);
      return;
    }

    const geom = computePedestalGeometry({
      rowRect: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      },
      q2FlatZone: q2Flat,
      clearanceFromSquaresPx: nextLayout.clearancePx,
    });

    onPedestalChange(geom);
  }, [onPedestalChange]);

  useEffect(() => {
    measureLayoutAndPedestal();

    const ro = new ResizeObserver(() => {
      measureLayoutAndPedestal();
    });
    if (gridRef.current) ro.observe(gridRef.current);
    window.addEventListener('resize', measureLayoutAndPedestal, { passive: true });
    const rafId = window.requestAnimationFrame(measureLayoutAndPedestal);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', measureLayoutAndPedestal);
      onPedestalChange?.(null);
    };
  }, [measureLayoutAndPedestal, onPedestalChange]);

  // Re-measure pedestal right after desktopLayout updates DOM box dimensions
  useEffect(() => {
    if (!desktopLayout) return;
    const rafId = window.requestAnimationFrame(measureLayoutAndPedestal);
    return () => window.cancelAnimationFrame(rafId);
  }, [desktopLayout, measureLayoutAndPedestal]);

  return (
    <section
      aria-label="Четыре статичных видеоокна этапов проверки договора"
      data-testid="monitor-wall"
      className="relative flex h-full w-full items-center justify-center overflow-hidden px-5 pb-8 pt-6 sm:px-8 lg:pb-[50px] lg:pl-[50px] lg:pr-[10px] lg:pt-[10px]"
    >
      <div className="relative z-10 flex w-full max-w-[420px] flex-col items-center lg:max-w-none">
        <div
          ref={gridRef}
          data-testid="monitor-grid"
          className="grid w-full grid-cols-2 items-end gap-3.5 lg:flex lg:w-auto lg:flex-nowrap lg:items-end lg:justify-center"
          style={desktopLayout ? { gap: `${desktopLayout.gap}px` } : undefined}
        >
          {MONITORS.map((monitor) => {
            const fadeClass = APERTURE_FADE_CLASSES[monitor.id];
            const isOuter = OUTER_IDS.has(monitor.id);
            const cellSize = desktopLayout
              ? isOuter
                ? desktopLayout.outerSize
                : desktopLayout.innerSize
              : undefined;

            return (
              <figure
                key={monitor.id}
                data-testid={`monitor-cell-${monitor.id}`}
                data-size={isOuter ? 'large' : 'small'}
                aria-label={`Экран ${monitor.index}: ${monitor.title}`}
                className="relative w-full shrink-0 lg:w-auto"
                style={cellSize ? { width: `${cellSize}px` } : undefined}
              >
                {/* True 3D SDF carved aperture container (inset 4.32% matches outerMargin 5 + bevel 14 out of 440) */}
                <div
                  data-testid={`aperture-shaft-${monitor.id}`}
                  className="relative aspect-square w-full"
                >
                  {/* Recessed viewport seated deep at the floor of the carved shaft */}
                  <div className="@container absolute inset-[4.32%] overflow-hidden rounded-[4.5%] border border-white/[0.11] bg-[#06050d] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]">
                    <div className={`absolute inset-0 ${fadeClass}`}>
                      <ApertureContent id={monitor.id} />
                    </div>

                    {/* Delicate diagonal optical glass reflection & crisp top specular bevel */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(130deg,rgba(255,255,255,0.11)_0%,rgba(220,226,255,0.03)_20%,transparent_42%,transparent_76%,rgba(125,211,252,0.06)_100%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),inset_1px_0_0_rgba(255,255,255,0.07)]"
                    />
                  </div>

                  {/* Physically lit 3D SDF bevel jambs + directional angled cast shadow overlay */}
                  {reliefOverlayUrl ? (
                    <img
                      src={reliefOverlayUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 h-full w-full select-none"
                    />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[5%] z-20 rounded-[8%] shadow-[inset_0_12px_24px_rgba(2,1,8,0.88)]"
                    />
                  )}
                </div>
              </figure>
            );
          })}
        </div>

        {/* Dedicated flat-slab pedestal zone directly below the 4-square row (sculpted in PBR shader) */}
        <div
          aria-hidden="true"
          data-testid="pedestal-slot"
          className="hidden w-full shrink-0 lg:block"
          style={{ height: `${desktopLayout?.pedestalZoneH ?? 88}px` }}
        />
      </div>
    </section>
  );
}
