/**
 * Architectural CNC-milled concave cross trough dividing the four quadrants.
 * Built with 8 non-overlapping 45-degree mitered trapezoid wedges (2 per quadrant)
 * meeting flush at the center seam so there is ZERO overlap, ZERO doubled opacity,
 * and ZERO bright `#` hash artifact at the intersection.
 */
export default function ConcaveCrossDivider() {
  return (
    <div
      aria-hidden="true"
      data-testid="concave-cross-divider"
      className="pointer-events-none fixed inset-0 z-20 hidden lg:block"
    >
      {/* Top-Left Quadrant inner trough (bottom + right edges mitered at 45°) */}
      <div className="absolute left-0 top-0 h-1/2 w-1/2">
        <div
          className="concave-ramp-to-bottom absolute bottom-0 left-0 right-0 h-[34px]"
          style={{ clipPath: 'polygon(0 0, calc(100% - 34px) 0, 100% 100%, 0 100%)' }}
        />
        <div
          className="concave-ramp-to-right absolute bottom-0 right-0 top-0 w-[34px]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 calc(100% - 34px))' }}
        />
      </div>

      {/* Top-Right Quadrant inner trough (bottom + left edges mitered at 45°) */}
      <div className="absolute right-0 top-0 h-1/2 w-1/2">
        <div
          className="concave-ramp-to-bottom absolute bottom-0 left-0 right-0 h-[34px]"
          style={{ clipPath: 'polygon(34px 0, 100% 0, 100% 100%, 0 100%)' }}
        />
        <div
          className="concave-ramp-to-left absolute bottom-0 left-0 top-0 w-[34px]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 34px), 0 100%)' }}
        />
      </div>

      {/* Bottom-Left Quadrant inner trough (top + right edges mitered at 45° + subtle top-light edge sheen) */}
      <div className="absolute bottom-0 left-0 h-1/2 w-1/2">
        <div
          className="concave-ramp-to-top absolute left-0 right-0 top-0 h-[34px]"
          style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 34px) 100%, 0 100%)' }}
        />
        <div
          className="concave-ramp-to-right absolute bottom-0 right-0 top-0 w-[34px]"
          style={{ clipPath: 'polygon(0 34px, 100% 0, 100% 100%, 0 100%)' }}
        />
        {/* Whisper-quiet single-side Fresnel reflection on the lower-left upward-facing bevel */}
        <div
          className="concave-micro-lip-top absolute left-0 right-[34px] top-[2px] h-[1px]"
        />
      </div>

      {/* Bottom-Right Quadrant inner trough (top + left edges mitered at 45° + subtle top-light edge sheen) */}
      <div className="absolute bottom-0 right-0 h-1/2 w-1/2">
        <div
          className="concave-ramp-to-top absolute left-0 right-0 top-0 h-[34px]"
          style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 34px 100%)' }}
        />
        <div
          className="concave-ramp-to-left absolute bottom-0 left-0 top-0 w-[34px]"
          style={{ clipPath: 'polygon(0 0, 100% 34px, 100% 100%, 0 100%)' }}
        />
        <div
          className="concave-micro-lip-top absolute left-[34px] right-0 top-[2px] h-[1px]"
        />
      </div>

      {/* Razor-clean deep obsidian center channels (strictly dark #04020a) */}
      <div className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#04020a]" />
      <div className="absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#04020a]" />
    </div>
  );
}
