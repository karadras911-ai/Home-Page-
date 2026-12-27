import { useEffect, useRef } from 'react';
import { MONITORS, type MonitorId } from '../lib/secudex';
import AiControlAperture from './AiControlAperture';
import LawyerReviewAperture from './LawyerReviewAperture';
import PdfReportAperture from './PdfReportAperture';

const VIDEO_SECUDEX = '/assets/aistudio/video__2__d3966931.mp4';
const VIDEO_SLOWDOWN_RATE = 0.7; // 30% slower playback

/**
 * Large frameless 1:1 apertures recessed inside true 3D beveled architectural shafts
 * carved into the violet-indigo PBR slab.
 * Keeps the large asymmetric desktop compositions intact across all heights:
 * - Standard heights (<820px, e.g. 1440×720): 4-column staggered wave across Q2 width
 * - Tall screens (>=820px, e.g. 1440×900): monumental 2-row staggered collage
 */
const APERTURE_CLASSES: Record<MonitorId, { layout: string; fadeClass: string }> = {
  ai_scan: {
    layout:
      'justify-self-start w-[min(43vw,182px)] lg:absolute lg:left-[5.5%] lg:top-[5.5%] lg:w-[min(22.4%,168px)] [@media(min-height:820px)]:lg:left-[5.8%] [@media(min-height:820px)]:lg:top-[3.8%] [@media(min-height:820px)]:lg:w-[clamp(186px,22.2vh,206px)]',
    fadeClass: 'anim-aperture-video',
  },
  lawyer_review: {
    layout:
      'justify-self-end translate-y-3 w-[min(39vw,160px)] lg:translate-y-0 lg:absolute lg:left-[29.4%] lg:bottom-[12%] lg:w-[min(20.8%,156px)] [@media(min-height:820px)]:lg:left-[47.5%] [@media(min-height:820px)]:lg:right-auto [@media(min-height:820px)]:lg:bottom-auto [@media(min-height:820px)]:lg:top-[3.8%] [@media(min-height:820px)]:lg:w-[clamp(166px,19.4vh,182px)]',
    fadeClass: '',
  },
  ai_control: {
    layout:
      'justify-self-start -translate-y-1 w-[min(39vw,158px)] lg:translate-y-0 lg:absolute lg:left-[51.8%] lg:top-[6.5%] lg:w-[min(20.6%,154px)] [@media(min-height:820px)]:lg:left-[20.2%] [@media(min-height:820px)]:lg:top-auto [@media(min-height:820px)]:lg:bottom-[9.5%] [@media(min-height:820px)]:lg:w-[clamp(166px,19.4vh,182px)]',
    fadeClass: '',
  },
  final_report: {
    layout:
      'justify-self-end translate-y-1 w-[min(43vw,182px)] lg:translate-y-0 lg:absolute lg:right-[3.4%] lg:bottom-[11.5%] lg:w-[min(22.6%,168px)] [@media(min-height:820px)]:lg:right-[4.6%] [@media(min-height:820px)]:lg:bottom-[9%] [@media(min-height:820px)]:lg:w-[clamp(188px,22.4vh,206px)]',
    fadeClass: '',
  },
};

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
    <div className="absolute inset-0 overflow-hidden bg-[#120d26]">
      <video
        ref={videoRef}
        data-testid="aperture-video-player"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        aria-label="Видео этапа анализа договора SECUDEX"
        className="h-full w-full scale-[1.06] object-cover object-[50%_26%] opacity-100 brightness-[1.12] contrast-[1.06]"
      >
        <source src={VIDEO_SECUDEX} type="video/mp4" />
      </video>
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
 * Asymmetric collage of four recessed 1:1 apertures carved deep into the PBR slab.
 * Each aperture sits at the bottom of a true physical 3D beveled shaft (11px slanted jambs):
 * - Top & left inner walls lie in deep shadow (#070412 -> #0d0822)
 * - Bottom & right inner walls catch clear violet-lilac directional reflex (#3f2d80 -> #241852)
 * - Inner content is separated from the shaft walls by a crisp 1.5px dark groove
 *   and covered by subtle optical glass sheen with soft top-canopy contact shadow.
 */
export default function MonitorWall() {
  return (
    <section
      aria-label="Четыре статичных видеоокна этапов проверки договора"
      data-testid="monitor-wall"
      className="relative flex h-full w-full items-center justify-center overflow-hidden px-5 pb-8 pt-6 sm:px-8 lg:p-0"
    >
      <div
        data-testid="monitor-grid"
        className="relative z-10 grid w-full max-w-[420px] grid-cols-2 items-center gap-x-4 gap-y-5 lg:block lg:h-full lg:max-w-none"
      >
        {MONITORS.map((monitor) => {
          const cfg = APERTURE_CLASSES[monitor.id];
          return (
            <figure
              key={monitor.id}
              data-testid={`monitor-cell-${monitor.id}`}
              aria-label={`Экран ${monitor.index}: ${monitor.title}`}
              className={`relative ${cfg.layout}`}
            >
              {/* Outer 3D carved shaft housing with 11px mitered directional jambs (откосы) */}
              <div
                data-testid={`aperture-shaft-${monitor.id}`}
                className="aperture-shaft relative aspect-square w-full overflow-hidden rounded-[22px] p-[11px]"
              >
                {/* Mitered 4-wall directional inner bevel shading (true 45° corners visible even around dark windows 2 & 3) */}
                <div aria-hidden="true" className="aperture-wall-top pointer-events-none absolute inset-0" />
                <div aria-hidden="true" className="aperture-wall-left pointer-events-none absolute inset-0" />
                <div aria-hidden="true" className="aperture-wall-bottom pointer-events-none absolute inset-0" />
                <div aria-hidden="true" className="aperture-wall-right pointer-events-none absolute inset-0" />

                {/* Subtle crisp catch-light along bottom-right inner bevel lip & deep shadow crest on top-left */}
                <div aria-hidden="true" className="aperture-lip-bevel pointer-events-none absolute inset-0 rounded-[22px]" />

                {/* Recessed viewport lying at the floor of the 3D shaft, separated by 1.5px dark groove */}
                <div className="relative z-10 h-full w-full overflow-hidden rounded-[12px] bg-[#0b071a] ring-[1.5px] ring-[#020108]/95">
                  <div className={`absolute inset-0 ${cfg.fadeClass}`}>
                    <ApertureContent id={monitor.id} />
                  </div>

                  {/* Contact shadow cast from the upper/left shaft overhang across the recessed window */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[12px] shadow-[inset_0_10px_20px_rgba(2,1,8,0.82),inset_0_2px_4px_rgba(0,0,0,0.88),inset_8px_0_16px_rgba(2,1,8,0.58),inset_-2px_-2px_8px_rgba(124,96,230,0.14)]"
                  />

                  {/* Thin optical glass cover with delicate diagonal specular reflection */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-[12px] bg-[linear-gradient(132deg,rgba(220,210,255,0.09)_0%,rgba(220,210,255,0.02)_18%,transparent_36%,transparent_72%,rgba(130,196,255,0.06)_100%)]"
                  />
                </div>
              </div>
            </figure>
          );
        })}
      </div>
    </section>
  );
}
