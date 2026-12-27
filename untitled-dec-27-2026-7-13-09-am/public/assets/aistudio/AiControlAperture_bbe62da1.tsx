/**
 * Wordless abstract animation of split-screen AI cross-check verification (Window 03 in Q2).
 * Zero text nodes: twin sleek document columns with discrepancy bars, pulsing sync bridges,
 * matched cyan/emerald check glyphs, and a luminous horizontal optical scan beam.
 */
export default function AiControlAperture() {
  const rows = [
    { leftW: 'w-[84%]', leftTone: 'bg-[#fb7185]/65', rightTone: 'bg-[#34d399]/80', delay: '0s' },
    { leftW: 'w-[68%]', leftTone: 'bg-[#fbbf24]/65', rightTone: 'bg-[#34d399]/80', delay: '0.55s' },
    { leftW: 'w-[90%]', leftTone: 'bg-[#c4b5fd]/40', rightTone: 'bg-[#38bdf8]/80', delay: '1.1s' },
    { leftW: 'w-[74%]', leftTone: 'bg-[#fb7185]/55', rightTone: 'bg-[#34d399]/80', delay: '1.65s' },
  ];

  return (
    <div
      data-testid="ai-control-aperture"
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[linear-gradient(155deg,#130f29_0%,#0c091e_100%)] p-3.5"
      aria-hidden="true"
    >
      {/* Top abstract dual status bar */}
      <div className="flex items-center justify-between border-b border-[#c4b5fd]/14 pb-2">
        <div className="flex items-center gap-1.5">
          <span className="h-[5px] w-7 rounded-full bg-[#94a3b8]/55" />
          <span className="h-1.5 w-1.5 rounded-full bg-[#fbbf24]/80" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-[5px] w-7 rounded-full bg-[#7dd3fc]/75" />
          <span className="h-2 w-2 rounded-full bg-[#34d399] shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
        </div>
      </div>

      {/* Twin columns with animated sync bridge & check glyphs */}
      <div className="relative my-2 grid flex-1 grid-cols-[1fr_14px_1fr] items-stretch gap-0.5">
        {/* Left column (draft baseline) */}
        <div className="flex flex-col justify-between rounded-[8px] border border-white/10 bg-[#14102c]/85 p-2">
          {rows.map((row, idx) => (
            <div key={`l-${idx}`} className="flex items-center gap-1.5">
              <span className={`h-[5px] ${row.leftW} rounded-full ${row.leftTone}`} />
            </div>
          ))}
        </div>

        {/* Center optical link nodes */}
        <div className="flex flex-col items-center justify-between py-2.5">
          {rows.map((row, idx) => (
            <span
              key={`b-${idx}`}
              style={{ animationDelay: row.delay }}
              className="anim-node-pulse h-[2px] w-full rounded-full bg-[#7dd3fc]/70"
            />
          ))}
        </div>

        {/* Right column (verified aligned bars) */}
        <div className="flex flex-col justify-between rounded-[8px] border border-[#7c61f5]/42 bg-[#1f1747]/88 p-2">
          {rows.map((row, idx) => (
            <div key={`r-${idx}`} className="flex items-center justify-between gap-1">
              <span className={`h-[5px] flex-1 rounded-full ${row.rightTone}`} />
              <svg
                style={{ animationDelay: row.delay }}
                className="anim-node-pulse h-3 w-3 shrink-0 text-[#34d399]"
                viewBox="0 0 16 16"
                fill="none"
              >
                <path
                  d="M3.5 8.5L6.5 11.5L12.5 5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom parity gauge */}
      <div className="flex items-center gap-2">
        <div className="h-[3.5px] flex-1 overflow-hidden rounded-full bg-white/10">
          <div className="anim-progress-fill h-full w-full rounded-full bg-[linear-gradient(90deg,#38bdf8_0%,#6c47ff_50%,#34d399_100%)]" />
        </div>
        <span className="h-2 w-2 rounded-full bg-[#34d399] shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
      </div>

      {/* Luminous optical scan sweep across both columns */}
      <div className="anim-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-9 border-b border-[#7dd3fc]/85 bg-gradient-to-b from-transparent to-[#7dd3fc]/28" />
    </div>
  );
}
