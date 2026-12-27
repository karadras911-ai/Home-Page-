import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { ArrowRight, LogIn, Upload } from 'lucide-react';
import scannerVioletImg from '../assets/images/pbr_scanner_integrated_violet_1798034250007.jpg';

interface ScannerPlatformProps {
  onStartCheck: (initialFileName?: string) => void;
  onOpenLogin: () => void;
}

export default function ScannerPlatform({ onStartCheck, onOpenLogin }: ScannerPlatformProps) {
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleFilePicked(file?: File) {
    if (!file) return;
    onStartCheck(file.name);
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    handleFilePicked(e.target.files?.[0]);
  }

  function handleDragOver(e: DragEvent<HTMLButtonElement>) {
    e.preventDefault();
    setDragging(true);
  }

  function handleDragLeave() {
    setDragging(false);
  }

  function handleDrop(e: DragEvent<HTMLButtonElement>) {
    e.preventDefault();
    setDragging(false);
    handleFilePicked(e.dataTransfer.files?.[0]);
  }

  return (
    <section
      aria-label="Платформа сканирования и проверки договора"
      data-testid="action-quadrant"
      className="relative flex h-full min-h-[420px] flex-col justify-between overflow-hidden px-6 pb-5 pt-4 text-white sm:px-9 lg:min-h-0 lg:pb-6 lg:pl-16 lg:pr-9 lg:pt-14"
    >
      <div className="relative z-10 flex h-full min-h-0 flex-col justify-between gap-2">
        {/* Top row: Heading + formats */}
        <div className="flex shrink-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-display text-lg font-bold tracking-tight text-[#f4f1ff] sm:text-xl">
            Платформа проверки
          </h2>
          <span className="shrink-0 whitespace-nowrap font-mono text-[10.5px] text-[#c2b7ea] sm:text-[11px]">
            PDF · DOC · DOCX
          </span>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.rtf"
          onChange={handleChange}
          className="hidden"
        />

        {/* Hero scanner stage: compact glass button above + large vivid unobstructed 3D platform below */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          data-testid="scanner-drop-bay"
          aria-label="Вставить договор в платформу сканирования"
          className={`group relative mx-auto flex min-h-0 w-full flex-1 cursor-pointer flex-col items-center justify-center gap-2 overflow-visible transition-transform duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7d5fff] ${
            dragging ? 'scale-[1.015]' : 'hover:scale-[1.008]'
          }`}
        >
          {/* Compact translucent sapphire glass interface floating cleanly ABOVE the scanner bed */}
          <div
            data-testid="insert-contract-panel"
            className={`pointer-events-none relative z-30 flex h-[38px] shrink-0 items-center gap-2 rounded-xl border px-[18px] py-[8px] backdrop-blur-[10px] transition-all duration-200 ${
              dragging
                ? 'border-[#9ecbff]/75 bg-[linear-gradient(145deg,rgba(46,88,162,0.62)_0%,rgba(24,52,110,0.68)_100%)] text-white shadow-[inset_0_1px_0_rgba(220,242,255,0.42),0_10px_24px_rgba(6,10,28,0.48),0_0_22px_rgba(56,189,248,0.34)]'
                : 'border-[rgba(130,170,255,0.35)] bg-[linear-gradient(145deg,rgba(36,68,128,0.48)_0%,rgba(20,38,84,0.52)_100%)] text-[#eef6ff] shadow-[inset_0_1px_0_rgba(210,235,255,0.28),0_8px_22px_rgba(5,8,24,0.38)] group-hover:border-[#93c5fd]/60 group-hover:bg-[linear-gradient(145deg,rgba(44,82,150,0.56)_0%,rgba(24,46,98,0.6)_100%)]'
            }`}
          >
            <Upload className="h-3.5 w-3.5 shrink-0 text-[#7dd3fc]" />
            <span className="whitespace-nowrap text-[12.5px] font-semibold leading-none tracking-tight">
              {dragging ? 'Отпустите файл' : 'Вставить договор'}
            </span>
          </div>

          {/* Enlarged luminous 3D scanner dock seamlessly feathered into the WebGL PBR indigo-violet slab */}
          <div className="relative flex min-h-0 w-full max-w-[740px] flex-1 items-center justify-center">
            {/* Soft grounded contact ambient shadow strictly under the chassis rim (no black hole vignette!) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-[16%] bottom-[10%] h-[28%] rounded-[50%] bg-[radial-gradient(ellipse_56%_46%_at_50%_58%,rgba(10,6,28,0.54)_0%,rgba(14,8,36,0.20)_58%,transparent_84%)]"
            />

            <div className="relative aspect-[16/9] h-full max-h-[min(365px,42vh)] w-auto max-w-full scale-[1.16] sm:scale-[1.22] [@media(min-height:820px)]:lg:scale-[1.28]">
              {/* Precision perspective silhouette mask: keeps the ENTIRE beveled chassis + glowing emitters vivid, dissolves only the outer floor */}
              <svg
                viewBox="0 0 1600 900"
                className="relative z-10 h-full w-full overflow-visible"
                role="img"
                aria-label="Фиолетовая платформа сканирования договора с оптическими излучателями по бокам"
              >
                <defs>
                  <filter id="scannerSkirtFeather" x="-15%" y="-15%" width="130%" height="130%">
                    <feGaussianBlur stdDeviation="24" />
                  </filter>
                  <mask id="scannerCleanMask">
                    <rect width="1600" height="900" fill="black" />
                    {/* Outer feathered skirt blend */}
                    <polygon
                      points="132,510 595,180 1448,324 1196,762"
                      fill="rgba(255,255,255,0.88)"
                      filter="url(#scannerSkirtFeather)"
                    />
                    {/* Crisp opaque core over the metallic beveled body & glowing emitter bars */}
                    <polygon
                      points="194,436 616,202 1384,338 1152,718"
                      fill="white"
                      filter="url(#scannerSkirtFeather)"
                    />
                  </mask>
                </defs>
                <image
                  href={scannerVioletImg}
                  width="1600"
                  height="900"
                  preserveAspectRatio="xMidYMid slice"
                  mask="url(#scannerCleanMask)"
                  style={{
                    filter: 'brightness(0.95) contrast(1.12) saturate(1.08) hue-rotate(-3deg)',
                  }}
                />
              </svg>

              {/* Twin opposing optical laser beams clipped to the 3D recessed glass scanning bed, firing EVERY 5 SECONDS */}
              <div
                aria-hidden="true"
                style={{ clipPath: 'polygon(25.5% 44%, 41% 29%, 75.5% 42.5%, 64% 62.5%)' }}
                className="pointer-events-none absolute inset-0 z-20"
              >
                <div className="anim-scan-from-left absolute inset-y-[24%] left-[25%] w-11 -skew-x-[12deg] border-l-2 border-[#7dd3fc] bg-gradient-to-r from-[#38bdf8]/88 via-[#38bdf8]/28 to-transparent shadow-[0_0_16px_rgba(56,189,248,0.65)]" />
                <div className="anim-scan-from-right absolute inset-y-[24%] right-[23%] w-11 -skew-x-[12deg] border-r-2 border-[#e9d5ff] bg-gradient-to-l from-[#c084fc]/88 via-[#a855f7]/28 to-transparent shadow-[0_0_16px_rgba(192,132,252,0.65)]" />
              </div>
            </div>
          </div>
        </button>

        {/* Bottom CTA row */}
        <div className="relative z-20 flex shrink-0 flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onStartCheck()}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#6c47ff] px-5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(108,71,255,0.45)] transition-colors duration-150 hover:bg-[#5b37ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff]"
          >
            <span>Перейти к проверке</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#c4b5fd]/26 bg-[#241a46]/55 px-5 text-sm font-semibold text-[#f3efff] backdrop-blur-md transition-colors duration-150 hover:border-[#9e84ff]/85 hover:bg-[#2f2259]/75 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff]"
          >
            <LogIn className="h-4 w-4" />
            <span>Войти</span>
          </button>
        </div>
      </div>
    </section>
  );
}
