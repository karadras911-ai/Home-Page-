/**
 * Dark obsidian-glass legal redline & clause review aperture (Card 02 in Q2).
 * Uses @container breakpoints tied to the actual square size so cards never collide across viewports.
 */
export default function LawyerReviewAperture() {
  return (
    <div
      data-testid="lawyer-review-aperture"
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[linear-gradient(158deg,#0c0b14_0%,#06050c_100%)] p-2 @[152px]:p-3"
      aria-hidden="true"
    >
      {/* Top quiet header */}
      <div
        data-testid="lawyer-header"
        className="flex shrink-0 items-center justify-between gap-1 border-b border-white/[0.08] pb-1"
      >
        <div className="flex min-w-0 items-center gap-1 @[152px]:gap-1.5">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#818cf8]" />
          <span className="truncate font-mono text-[7.5px] font-semibold uppercase tracking-[0.04em] text-[#cbd5e1] @[152px]:text-[9.5px]">
            Юрист
          </span>
        </div>
        <span className="shrink-0 whitespace-nowrap font-mono text-[6.8px] tabular-nums text-[#a78bfa] @[152px]:text-[9px]">
          <span className="hidden @[132px]:inline">п. 4.2 ГК</span>
          <span className="@[132px]:hidden">ст. 333</span>
        </span>
      </div>

      {/* Authentic legal clause redlines — clipped & spaced so middle content never touches header/footer */}
      <div
        data-testid="lawyer-body"
        className="my-1 flex min-h-0 flex-1 flex-col justify-center gap-1 overflow-hidden @[152px]:gap-1.5"
      >
        {/* Amendment 1: penalty reduction */}
        <div className="shrink-0 rounded-[5px] border border-white/[0.08] bg-white/[0.025] px-1.5 py-1 @[152px]:px-2 @[152px]:py-1.5">
          <div className="flex items-center justify-between gap-1 font-mono text-[6.5px] leading-[1.2] text-[#94a3b8] @[152px]:text-[8.5px]">
            <span className="truncate">НЕУСТОЙКА</span>
            <span className="hidden shrink-0 items-center gap-1 whitespace-nowrap text-[#34d399] @[132px]:flex">
              <span className="h-1 w-1 rounded-full bg-emerald-400" />
              <span>ст. 333</span>
            </span>
          </div>
          <div className="mt-0.5 truncate text-[7px] leading-[1.2] text-[#fca5a5]/75 line-through @[152px]:text-[9px]">
            0,5% / день
          </div>
          <div className="truncate text-[7.5px] font-semibold leading-[1.25] text-[#d1fae5] @[152px]:text-[9.5px]">
            0,1% · макс. 5%
          </div>
        </div>

        {/* Amendment 2: jurisdiction lock (renders cleanly from 142px inner square upwards) */}
        <div className="hidden shrink-0 rounded-[5px] border border-white/[0.08] bg-white/[0.025] px-1.5 py-1 @[142px]:block @[152px]:px-2 @[152px]:py-1.5">
          <div className="flex items-center justify-between gap-1 font-mono text-[6.8px] leading-[1.2] tracking-tight text-[#94a3b8] @[152px]:text-[8.5px] @[152px]:tracking-normal">
            <span className="truncate">ПОДСУДНОСТЬ</span>
            <span className="flex shrink-0 items-center gap-0.5 whitespace-nowrap text-[#fbbf24] @[152px]:gap-1">
              <span className="h-1 w-1 rounded-full bg-amber-400" />
              <span>ст. 37 АПК</span>
            </span>
          </div>
          <div className="mt-0.5 truncate text-[8px] font-medium leading-[1.2] text-[#e2e8f0] @[152px]:text-[9.5px]">
            АС по месту отв.
          </div>
        </div>
      </div>

      {/* Bottom verification signature & completion track */}
      <div data-testid="lawyer-footer" className="shrink-0">
        <div className="mb-1 flex items-center justify-between gap-1 font-mono text-[6.8px] leading-[1.1] text-[#64748b] @[152px]:text-[9px]">
          <span className="hidden truncate @[126px]:inline">Петров Ф.И.</span>
          <span className="truncate @[126px]:hidden">Юрист</span>
          <span className="flex shrink-0 items-center gap-1 whitespace-nowrap text-[#94a3b8]">
            <span className="h-1 w-1 rounded-full bg-emerald-400" />
            <span>ЭЦП OK</span>
          </span>
        </div>
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div className="anim-progress-fill h-full w-full rounded-full bg-[linear-gradient(90deg,#6366f1_0%,#34d399_100%)]" />
        </div>
      </div>
    </div>
  );
}
