import { useEffect, useMemo, useState } from 'react';
import { IconFileUpload, IconScale, IconScan, IconShieldDollar } from '@tabler/icons-react';
import { renderApertureReliefRgba } from '../lib/apertureRelief';

interface CarvedTechIconsProps {
  onAction: () => void;
}

const TECH_ITEMS = [
  {
    id: 'upload',
    label: 'Загрузка договора',
    Icon: IconFileUpload,
    iconTone:
      'text-[#eef6ff] drop-shadow-[0_3px_4px_rgba(1,2,10,0.96)] group-hover:text-white group-hover:drop-shadow-[0_0_8px_rgba(125,211,252,0.75)]',
    causticTint:
      'bg-[radial-gradient(ellipse_78%_74%_at_52%_58%,rgba(125,211,252,0.20)_0%,rgba(59,130,246,0.09)_50%,transparent_78%)]',
    rimAccent: 'rgba(186, 230, 253, 0.28)',
  },
  {
    id: 'scan',
    label: 'Сканирование ИИ',
    Icon: IconScan,
    iconTone:
      'text-[#f1f5ff] drop-shadow-[0_3px_4px_rgba(1,2,10,0.96)] group-hover:text-white group-hover:drop-shadow-[0_0_8px_rgba(165,180,252,0.75)]',
    causticTint:
      'bg-[radial-gradient(ellipse_78%_74%_at_52%_58%,rgba(129,140,248,0.22)_0%,rgba(99,102,241,0.09)_50%,transparent_78%)]',
    rimAccent: 'rgba(199, 210, 254, 0.28)',
  },
  {
    id: 'lawyer',
    label: 'Проверка юристом',
    Icon: IconScale,
    iconTone:
      'text-[#f5f3ff] drop-shadow-[0_3px_4px_rgba(1,2,10,0.96)] group-hover:text-white group-hover:drop-shadow-[0_0_8px_rgba(216,180,254,0.75)]',
    causticTint:
      'bg-[radial-gradient(ellipse_78%_74%_at_52%_58%,rgba(192,132,252,0.20)_0%,rgba(139,92,246,0.09)_50%,transparent_78%)]',
    rimAccent: 'rgba(221, 214, 254, 0.28)',
  },
  {
    id: 'guarantee',
    label: 'Финансовая гарантия до 2 млн ₽',
    Icon: IconShieldDollar,
    iconTone:
      'text-[#ecfeff] drop-shadow-[0_3px_4px_rgba(1,2,10,0.96)] group-hover:text-white group-hover:drop-shadow-[0_0_8px_rgba(103,232,249,0.75)]',
    causticTint:
      'bg-[radial-gradient(ellipse_78%_74%_at_52%_58%,rgba(103,232,249,0.20)_0%,rgba(56,189,248,0.09)_50%,transparent_78%)]',
    rimAccent: 'rgba(165, 243, 252, 0.28)',
  },
] as const;

function useSocketReliefOverlayUrl(): string {
  const [url, setUrl] = useState('');

  const rgbaBuffer = useMemo(
    () =>
      renderApertureReliefRgba({
        size: 160,
        outerMarginPx: 4,
        bevelWidthPx: 9,
        innerRadiusPx: 14,
        shadowReachPx: 17,
        shadowStrength: 0.94,
        reflexStrength: 0.80,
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
    setUrl(canvas.toDataURL('image/png'));
  }, [rgbaBuffer]);

  return url;
}

/**
 * Four technical icons (contract upload, AI scan, lawyer review, monetary financial guarantee)
 * deeply seated inside milled obsidian chambers behind multi-layered ultra-PBR sapphire crystal glass.
 */
export default function CarvedTechIcons({ onAction }: CarvedTechIconsProps) {
  const socketOverlayUrl = useSocketReliefOverlayUrl();

  return (
    <div
      data-testid="carved-tech-icons"
      className="flex shrink-0 items-center gap-2 sm:gap-2.5 lg:gap-2.5 xl:gap-3"
      role="group"
      aria-label="Этапы и гарантии SECUDEX"
    >
      {TECH_ITEMS.map(({ id, label, Icon, iconTone, causticTint, rimAccent }) => (
        <button
          key={id}
          type="button"
          onClick={onAction}
          title={label}
          aria-label={label}
          data-testid={`carved-tech-icon-${id}`}
          className="group relative h-12 w-12 shrink-0 cursor-pointer rounded-[13px] transition-transform duration-150 hover:scale-[1.04] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] sm:h-14 sm:w-14 lg:h-[clamp(50px,8vh,66px)] lg:w-[clamp(50px,8vh,66px)]"
        >
          {/* Deeply recessed chamber at the floor of the milled opening (inset 8.125% = (4+9)/160) */}
          <span className="tech-socket-floor absolute inset-[8.125%] flex items-center justify-center overflow-hidden rounded-[12%]">
            {/* Subsurface micro-textured anodized backplane */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:10px_10px]"
            />

            {/* Deep inner optical caustic glow pooled beneath the crystal */}
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 transition-opacity duration-200 opacity-85 group-hover:opacity-100 ${causticTint}`}
            />

            {/* Recessed backplane wall ambient occlusion carving depth down to the floor */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 shadow-[inset_0_8px_13px_rgba(1,1,6,0.96),inset_4px_0_9px_rgba(1,1,6,0.78),inset_0_-3px_7px_rgba(99,102,241,0.16)]"
            />

            {/* Etched metallic glyph physically seated deep inside the chamber */}
            <Icon
              stroke={1.8}
              className={`relative z-10 h-[50%] w-[50%] translate-y-[0.5px] transition-all duration-150 ${iconTone}`}
            />
          </span>

          {/* Seamless 3D SDF beveled metallic walls & directional cast shadow */}
          {socketOverlayUrl && (
            <img
              src={socketOverlayUrl}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 h-full w-full select-none"
            />
          )}

          {/* Thin, crystal-clear (non-matte) flush-mounted sapphire glass sitting OVER the milled opening & bevel walls */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[2.5%] z-30 overflow-hidden rounded-[15.5%]"
            style={{
              border: '1px solid rgba(255, 255, 255, 0.24)',
              boxShadow: `0 1px 2px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.58), inset 1px 0 0 rgba(255, 255, 255, 0.28), inset 0 -1px 0 ${rimAccent}`,
              background:
                'linear-gradient(125deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 8%, transparent 15%, transparent 84%, rgba(186,230,253,0.10) 95%, transparent 100%)',
            }}
          >
            {/* Surgical thin diagonal optical glass glint across an otherwise 100% clear pane */}
            <span className="absolute -top-[20%] left-[18%] h-[145%] w-[16%] rotate-[28deg] bg-gradient-to-r from-transparent via-white/[0.11] to-transparent" />
            {/* Razor-thin top chamfer glass edge glint */}
            <span className="absolute inset-x-[12%] top-0 h-[1px] bg-gradient-to-r from-white/55 via-white/20 to-transparent" />
          </span>
        </button>
      ))}
    </div>
  );
}
