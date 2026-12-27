import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ArrowRight, LogIn, Upload } from 'lucide-react';
import {
  mountThreeScannerScene,
  type ThreeScannerSceneHandle,
} from '../lib/threeScannerScene';

interface ScannerPlatformProps {
  onStartCheck: (initialFileName?: string) => void;
  onOpenLogin: () => void;
}

export default function ScannerPlatform({ onStartCheck, onOpenLogin }: ScannerPlatformProps) {
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<ThreeScannerSceneHandle | null>(null);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;

    const handle = mountThreeScannerScene(host, () => setWebglReady(false));
    if (!handle) {
      setWebglReady(false);
      return;
    }

    sceneRef.current = handle;
    handle.resize(host.clientWidth, host.clientHeight);

    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) {
        handle.resize(rect.width, rect.height);
      } else {
        handle.resize(host.clientWidth, host.clientHeight);
      }
    });
    ro.observe(host);

    return () => {
      ro.disconnect();
      handle.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setHover(hovered);
  }, [hovered]);

  useEffect(() => {
    sceneRef.current?.setDragging(dragging);
  }, [dragging]);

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

  function handlePointerMove(e: ReactPointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    sceneRef.current?.setPointerNormalized(nx, ny);
  }

  function handlePointerLeave() {
    setHovered(false);
    sceneRef.current?.setPointerNormalized(0, 0);
  }

  return (
    <section
      aria-label="Платформа сканирования и проверки договора"
      data-testid="action-quadrant"
      className="relative flex h-full min-h-[380px] flex-col justify-between overflow-hidden px-4 pb-5 pt-4 text-white sm:px-8 lg:min-h-0 lg:pb-5 lg:pl-[52px] lg:pr-7 lg:pt-[52px]"
    >
      <div className="relative z-10 flex h-full min-h-0 flex-col justify-between gap-2.5">
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.rtf"
          onChange={handleChange}
          className="hidden"
        />

        {/* Procedural Three.js Ultra-PBR 3D Recess, Glossy White Paper Pedestal & Protruding Scanner */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          onMouseEnter={() => setHovered(true)}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          data-testid="scanner-drop-bay"
          aria-label="Вставить договор в платформу сканирования (PDF, DOC, DOCX)"
          className="group relative mx-auto flex min-h-[210px] w-full flex-1 cursor-pointer items-center justify-center overflow-visible rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a5b4fc]"
        >
          {/* Dedicated empty Three.js WebGL mount element (no sibling DOM controls overlaid inside) */}
          <div
            ref={mountRef}
            data-testid="scanner-frontal-stage"
            className={webglReady ? 'h-full w-full' : 'hidden'}
          />

          {/* Graceful CSS fallback only if WebGL is unavailable or context is lost */}
          {!webglReady && (
            <div className="flex w-full max-w-[460px] flex-col items-center justify-center gap-3 rounded-2xl border border-white/15 bg-[#090d22] p-6 shadow-2xl">
              <div className="flex items-center gap-2.5 rounded-lg border border-white/20 bg-[#0d1433] px-5 py-2.5 text-[17px] font-bold text-white">
                <Upload className="h-4 w-4 shrink-0 text-[#cbd5e1]" />
                <span>{dragging ? 'Отпустите файл' : 'Вставить договор'}</span>
              </div>
              <span className="font-mono text-xs font-semibold tracking-[0.2em] text-[#cbd5e1]">
                PDF · DOC · DOCX
              </span>
            </div>
          )}
        </button>

        {/* Precision-milled hardware CTA controls centered cleanly below the recess */}
        <div className="relative z-20 flex shrink-0 flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onStartCheck()}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#c4b5fd]/32 bg-[linear-gradient(180deg,#5b3de0_0%,#4228ad_100%)] px-5 text-sm font-semibold tracking-[-0.01em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_10px_24px_rgba(3,2,12,0.65)] transition-all duration-150 hover:border-[#ddd6fe]/48 hover:bg-[linear-gradient(180deg,#6748ef_0%,#4b30bf_100%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a5b4fc]"
          >
            <span>Перейти к проверке</span>
            <ArrowRight className="h-4 w-4 text-[#e0e7ff]" />
          </button>

          <button
            type="button"
            onClick={onOpenLogin}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-white/[0.14] bg-[linear-gradient(180deg,#1b1733_0%,#0e0b1e_100%)] px-5 text-sm font-semibold tracking-[-0.01em] text-[#e8e6f5] shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_8px_18px_rgba(2,2,10,0.52)] transition-all duration-150 hover:border-white/[0.26] hover:bg-[linear-gradient(180deg,#231d42_0%,#130f29_100%)] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a5b4fc]"
          >
            <LogIn className="h-4 w-4 text-[#cbd5e1]" />
            <span>Войти</span>
          </button>
        </div>
      </div>
    </section>
  );
}
