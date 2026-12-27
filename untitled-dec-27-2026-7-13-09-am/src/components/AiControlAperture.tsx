/**
 * Dark obsidian-glass AI cross-check aperture (Card 03 in Q2).
 * Uses @container breakpoints tied to the actual square size so telemetry rows never overlap header/footer.
 */
export default function AiControlAperture() {
  const checks = [
    { label: 'ФНС ЕГРЮЛ', value: '12ms', dot: 'bg-emerald-400', valTone: 'text-[#6ee7b7]', hideCompact: false },
    { label: 'ЭЦП', value: 'Валидна', dot: 'bg-emerald-400', valTone: 'text-[#e2e8f0]', hideCompact: false },
    { label: 'Штрафы', value: '4 прав.', dot: 'bg-amber-400', valTone: 'text-[#fde68a]', hideCompact: false },
    { label: 'Арбитраж', value: '0 исков', dot: 'bg-violet-400', valTone: 'text-[#c4b5fd]', hideCompact: true },
  ];

  return (
    <div
      data-testid="ai-control-aperture"
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[linear-gradient(158deg,#0a0913_0%,#05040b_100%)] p-2 @[152px]:p-3"
      aria-hidden="true"
    >
      {/* Top verification telemetry header */}
      <div
        data-testid="control-header"
        className="flex shrink-0 items-center justify-between gap-1 border-b border-white/[0.08] pb-1"
      >
        <div className="flex min-w-0 items-center gap-1 @[152px]:gap-1.5">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#34d399]" />
          <span className="truncate font-mono text-[7.5px] font-semibold uppercase tracking-[0.04em] text-[#cbd5e1] @[152px]:text-[9.5px]">
            Контроль
          </span>
        </div>
        <span className="hidden shrink-0 whitespace-nowrap font-mono text-[7px] tabular-nums text-[#7dd3fc]/85 @[138px]:inline @[152px]:text-[9px]">
          9f4c·e81a
        </span>
      </div>

      {/* Verification matrix rows */}
      <div
        data-testid="control-body"
        className="my-1 flex min-h-0 flex-1 flex-col justify-center gap-1 overflow-hidden"
      >
        {checks.map((row) => (
          <div
            key={row.label}
            className={`shrink-0 items-center justify-between gap-1 rounded-[4px] border border-white/[0.06] bg-white/[0.02] px-1.5 py-[2px] @[152px]:px-2 @[152px]:py-[3px] ${
              row.hideCompact ? 'hidden @[142px]:flex' : 'flex'
            }`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-1 @[152px]:gap-1.5">
              <span className={`h-1 w-1 shrink-0 rounded-full ${row.dot}`} />
              <span className="truncate text-[7px] font-medium leading-[1.2] text-[#cbd5e1] @[152px]:text-[9px]">
                {row.label}
              </span>
            </div>
            <span
              className={`shrink-0 whitespace-nowrap font-mono text-[6.8px] font-semibold leading-[1.2] tabular-nums @[152px]:text-[9px] ${row.valTone}`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom parity hairline */}
      <div data-testid="control-footer" className="shrink-0">
        <div className="mb-1 flex items-center justify-between gap-1 font-mono text-[6.8px] leading-[1.1] text-[#64748b] @[152px]:text-[8.5px]">
          <span className="truncate">
            SHA-256<span className="hidden @[132px]:inline"> · OK</span>
          </span>
          <span className="shrink-0 tabular-nums text-[#94a3b8]">100%</span>
        </div>
        <div className="h-[2px] w-full overflow-hidden rounded-full bg-white/[0.08]">
          <div className="anim-progress-fill h-full w-full rounded-full bg-[linear-gradient(90deg,#60a5fa_0%,#818cf8_55%,#34d399_100%)]" />
        </div>
      </div>

      {/* Razor-clean 1px optical scan sweep */}
      <div className="anim-scan-sweep pointer-events-none absolute inset-x-0 top-0 h-7 border-b border-[#93c5fd]/55 bg-gradient-to-b from-transparent to-[#60a5fa]/[0.10]" />
    </div>
  );
}
