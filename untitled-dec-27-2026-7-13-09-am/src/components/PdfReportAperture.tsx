/**
 * Dark smoked-obsidian glass Audit Report Summary card (Card 04 in Q2).
 * Uses @container breakpoints and concise copy so titles and badges never clip or ellipse across viewports.
 */
export default function PdfReportAperture() {
  return (
    <div
      data-testid="pdf-report-aperture"
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[linear-gradient(158deg,#0c0a16_0%,#06050c_100%)] p-2 text-[#eef2ff] @[162px]:p-3"
      aria-hidden="true"
    >
      {/* Header matching dark-glass audit card */}
      <div className="flex shrink-0 items-center justify-between gap-1 border-b border-white/[0.08] pb-1">
        <div className="min-w-0">
          <div className="truncate font-mono text-[8px] font-bold uppercase tracking-[0.05em] text-[#e2e8f0] @[162px]:text-[9.5px]">
            ОТЧЁТ ИИ
          </div>
          <div className="hidden truncate text-[7.5px] leading-[1.2] text-[#94a3b8] @[136px]:block @[162px]:text-[8px]">
            Договор · PDF
          </div>
        </div>
        <span className="shrink-0 whitespace-nowrap font-mono text-[7.5px] font-semibold text-[#a78bfa] @[162px]:text-[9px]">
          № 168
        </span>
      </div>

      {/* Risk Alert Block (76% КРИТИЧ.) */}
      <div className="flex shrink-0 items-stretch overflow-hidden rounded-[5px] border border-rose-500/30 bg-[#150c17]">
        <div className="flex min-w-0 flex-1 flex-col justify-center px-1.5 py-1 @[162px]:px-2 @[162px]:py-1.5">
          <div className="truncate font-mono text-[6.5px] uppercase tracking-wider text-[#94a3b8] @[162px]:text-[7.5px]">
            Риск-индекс
          </div>
          <div className="truncate text-[8px] font-bold leading-[1.2] text-[#f8fafc] @[162px]:text-[9.5px]">
            Высокий
          </div>
        </div>
        <div className="flex w-[40%] shrink-0 flex-col items-center justify-center bg-[#9f1239] px-1 py-1 text-center">
          <span className="font-mono text-[11px] font-extrabold leading-none tabular-nums text-white @[162px]:text-[13.5px]">
            76%
          </span>
          <span className="mt-0.5 text-[5.8px] font-bold tracking-wide text-rose-100 @[162px]:text-[6.5px]">
            КРИТИЧ.
          </span>
        </div>
      </div>

      {/* Clean dark-mode 3 KPI counters */}
      <div className="grid shrink-0 grid-cols-3 gap-1">
        <div className="rounded-[4px] border border-white/[0.08] bg-white/[0.025] px-1 py-1 text-center">
          <div className="font-mono text-[9.5px] font-bold leading-none tabular-nums text-[#fb7185] @[162px]:text-[11px]">
            12
          </div>
          <div className="mt-0.5 text-[6px] text-[#94a3b8] @[162px]:text-[7.5px]">крит.</div>
        </div>
        <div className="rounded-[4px] border border-white/[0.08] bg-white/[0.025] px-1 py-1 text-center">
          <div className="font-mono text-[9.5px] font-bold leading-none tabular-nums text-[#c4b5fd] @[162px]:text-[11px]">
            16
          </div>
          <div className="mt-0.5 text-[6px] text-[#94a3b8] @[162px]:text-[7.5px]">правок</div>
        </div>
        <div className="rounded-[4px] border border-white/[0.08] bg-white/[0.025] px-1 py-1 text-center">
          <div className="font-mono text-[9.5px] font-bold leading-none tabular-nums text-[#e2e8f0] @[162px]:text-[11px]">
            8
          </div>
          <div className="mt-0.5 text-[6px] text-[#94a3b8] @[162px]:text-[7.5px]">контр.</div>
        </div>
      </div>

      {/* Dark-mode Balance Bar + Key Clause Footer */}
      <div className="shrink-0">
        <div className="mb-1 flex items-center justify-between gap-1 font-mono text-[7px] leading-[1.1] text-[#94a3b8] @[162px]:text-[8.5px]">
          <span className="truncate">Баланс</span>
          <span className="shrink-0 whitespace-nowrap tabular-nums text-[#cbd5e1]">
            <span className="text-[#34d399]">28%</span> / <span className="text-[#fb7185]">72%</span>
          </span>
        </div>
        <div className="flex h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08] @[162px]:h-[4px]">
          <div className="h-full w-[28%] bg-emerald-500/85" />
          <div className="h-full w-[72%] bg-rose-600/90" />
        </div>
      </div>

      {/* Subtle glass light glint without fading content out */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(128deg,rgba(255,255,255,0.05)_0%,transparent_36%,rgba(129,140,248,0.04)_100%)]"
      />
    </div>
  );
}
