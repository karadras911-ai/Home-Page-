interface SecudexLogoProps {
  className?: string;
  /** Enable 8-second iridescent multi-color metallic reflection across the letters and shield */
  iridescent?: boolean;
}

const LOGO_ALPHA_SRC = '/assets/secudex-logo-alpha.png';

/**
 * Renders the alpha-transparent SECUDEX logo extracted directly from the attached
 * brand artwork. In iridescent mode, colored reflections shimmer across the letters
 * themselves every 8 seconds without scanning the background.
 */
export default function SecudexLogo({
  className = 'w-64',
  iridescent = false,
}: SecudexLogoProps) {
  return (
    <div
      className={`relative aspect-[648/137] select-none ${className}`}
      aria-label="SECUDEX"
    >
      {/* Base crisp transparent logo */}
      <img
        src={LOGO_ALPHA_SRC}
        alt="SECUDEX"
        className="pointer-events-none block h-full w-full object-contain drop-shadow-[0_10px_24px_rgba(0,0,0,0.5)]"
      />

      {/* Iridescent multi-color light reflection clipped strictly to logo letter alpha mask every 8s */}
      {iridescent && (
        <div
          aria-hidden="true"
          className="logo-iridescent-layer pointer-events-none absolute inset-0"
        />
      )}
    </div>
  );
}
