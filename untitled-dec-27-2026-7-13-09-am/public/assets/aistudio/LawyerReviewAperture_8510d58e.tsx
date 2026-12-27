/**
 * Wordless abstract animation of legal drafting & redline review (Window 02 in Q2).
 * Zero text nodes: crisp editorial document bars, animated red strikethrough lines
 * resolving into emerald approved segments, sapphire margin pin, and smooth review sweep.
 */
export default function LawyerReviewAperture() {
  return (
    <div
      data-testid="lawyer-review-aperture"
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[linear-gradient(155deg,#181230_0%,#110c24_100%)] p-3.5"
      aria-hidden="true"
    >
      {/* Top abstract editorial header */}
      <div className="flex items-center justify-between border-b border-[#c4b5fd]/14 pb-2">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[4px] bg-[#6c47ff]/85 shadow-[0_0_10px_rgba(108,71,255,0.6)]" />
          <span className="h-[5px] w-14 rounded-full bg-[#e9e4ff]/78" />
        </div>
        <span className="flex h-4 w-4 items-center justify-center rounded-full border border-[#60a5fa]/45 bg-[#2563eb]/25">
          <span className="h-1.5 w-1.5 rounded-full bg-[#7dd3fc]" />
        </span>
      </div>

      {/* Animated clause editing sequence */}
      <div className="anim-reel-pan-slow relative my-2 flex flex-1 flex-col justify-center gap-2.5">
        {/* Clause block 1: redline transforming to approved emerald */}
        <div className="relative overflow-hidden rounded-[8px] border border-[#c4b5fd]/12 bg-[#201840]/65 p-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="h-[4px] w-12 rounded-full bg-[#c4b5fd]/45" />
            <span className="h-2 w-2 rounded-full bg-[#fb7185] shadow-[0_0_8px_rgba(251,113,133,0.7)]" />
          </div>
          <div className="relative h-[5px] w-[92%] overflow-hidden rounded-full bg-[#fb7185]/30">
            <span className="anim-strike-draw absolute inset-y-[1.5px] left-0 right-0 rounded-full bg-[#fda4af]" />
          </div>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span className="anim-approve-bar h-[5px] flex-1 rounded-full bg-[linear-gradient(90deg,#10b981,#34d399)]" />
            <svg className="h-3 w-3 shrink-0 text-[#34d399]" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.5 8.5L6.5 11.5L12.5 5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Clause block 2: sapphire highlighted review bar */}
        <div className="relative overflow-hidden rounded-[8px] border border-[#60a5fa]/22 bg-[#1c1f44]/75 p-2.5">
          <span className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-[#38bdf8] shadow-[0_0_10px_rgba(56,189,248,0.8)]" />
          <div className="space-y-1.5 pl-1.5">
            <div className="h-[4.5px] w-[86%] rounded-full bg-[#e2e8f0]/68" />
            <div className="anim-highlight-width h-[4.5px] w-[68%] rounded-full bg-[#38bdf8]/65" />
          </div>
        </div>

        {/* Clause block 3: neutral balanced clause */}
        <div className="rounded-[8px] border border-[#c4b5fd]/10 bg-[#1a1335]/58 p-2">
          <div className="flex items-center justify-between gap-2">
            <div className="h-[4px] flex-1 rounded-full bg-[#c4b5fd]/34" />
            <svg className="h-2.5 w-2.5 shrink-0 text-[#7dd3fc]/85" viewBox="0 0 16 16" fill="none">
              <path
                d="M3.5 8.5L6.5 11.5L12.5 5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom completion progress bar */}
      <div className="h-[3.5px] w-full overflow-hidden rounded-full bg-white/10">
        <div className="anim-progress-fill h-full w-full rounded-full bg-[linear-gradient(90deg,#38bdf8_0%,#7c5cff_55%,#34d399_100%)]" />
      </div>

      {/* Drifting sapphire focus lens */}
      <div className="anim-cursor-drift pointer-events-none absolute left-0 top-0 h-5 w-11 rounded-md border border-[#7dd3fc]/65 bg-[#38bdf8]/16 shadow-[0_0_16px_rgba(56,189,248,0.45)]" />
    </div>
  );
}
