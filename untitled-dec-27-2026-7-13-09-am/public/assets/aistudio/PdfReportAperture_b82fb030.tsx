/**
 * Zoomed close-up animated presentation of the attached SECUDEX PDF report
 * («ИТОГОВЫЙ ОТЧЁТ», 76% critical risk, interest balance 28%/72%, section cards,
 * critical clauses, and lawyer verdict stamp).
 * Large legible typography with smooth 8-second cycle: crisp emerge -> close camera pan
 * with clause highlights, underlines & spotlight sweep -> smooth dissolve.
 */
export default function PdfReportAperture() {
  return (
    <div
      data-testid="pdf-report-aperture"
      className="relative h-full w-full overflow-hidden bg-[#130d26]"
      aria-hidden="true"
    >
      {/* Master 8-second cycle with minimal dark gap so report stays crisp & visible */}
      <div className="pdf-cycle-8s relative h-full w-full overflow-hidden bg-[#f4f2fc] text-[#171321]">
        {/* Zoomed close-up vertical pan revealing bold, clearly legible report blocks */}
        <div className="pdf-scroll-8s flex flex-col gap-2.5 px-3 py-2.5">
          {/* Header echoing attached PDF report */}
          <div className="flex items-center justify-between border-b border-[#dfd8f3] pb-1.5">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold leading-none tracking-tight text-[#171321]">
                ИТОГОВЫЙ ОТЧЁТ
              </div>
              <div className="mt-0.5 truncate text-[6.8px] font-medium text-[#5e567d]">
                Купля-продажа картины
              </div>
            </div>
            <div className="shrink-0 rounded-[4px] bg-[#6c47ff] px-1.5 py-0.5 text-[6.5px] font-bold text-white">
              PDF
            </div>
          </div>

          {/* Risk Scale Banner (76% CRITICAL) */}
          <div className="relative flex items-stretch overflow-hidden rounded-[7px] bg-[#161224] text-white shadow-sm">
            <div className="flex flex-1 flex-col justify-center px-2.5 py-2">
              <div className="text-[6px] font-semibold uppercase tracking-wide text-[#a9a0c8]">
                Уровень риска
              </div>
              <div className="relative mt-1 inline-block text-[8.5px] font-bold leading-tight text-white">
                <span className="pdf-highlight-clause-a rounded-[3px] px-0.5">
                  Критич. правки
                </span>
                <span className="pdf-underline-a mt-0.5 block h-[1.5px] w-full bg-[#38bdf8]" />
              </div>
            </div>
            <div className="flex w-[38%] flex-col items-center justify-center bg-[#d91d1d] px-1.5 py-2 text-center">
              <span className="font-mono text-[17px] font-extrabold leading-none tabular-nums text-white">
                76%
              </span>
              <span className="mt-0.5 text-[5.5px] font-bold tracking-wide text-white/95">
                КРИТИЧ.
              </span>
            </div>
          </div>

          {/* 3 KPI Strip */}
          <div className="grid grid-cols-3 gap-1.5">
            <div className="rounded-[6px] border border-[#e3ddf4] bg-white px-2 py-1.5 text-center">
              <div className="font-mono text-[12px] font-extrabold leading-none text-[#c81e1e] tabular-nums">
                12
              </div>
              <div className="mt-0.5 text-[5.5px] font-medium text-[#5e567d]">крит.</div>
            </div>
            <div className="rounded-[6px] border border-[#e3ddf4] bg-white px-2 py-1.5 text-center">
              <div className="font-mono text-[12px] font-extrabold leading-none text-[#6c47ff] tabular-nums">
                16
              </div>
              <div className="mt-0.5 text-[5.5px] font-medium text-[#5e567d]">правок</div>
            </div>
            <div className="rounded-[6px] border border-[#e3ddf4] bg-white px-2 py-1.5 text-center">
              <div className="font-mono text-[12px] font-extrabold leading-none text-[#171321] tabular-nums">
                8
              </div>
              <div className="mt-0.5 text-[5.5px] font-medium text-[#5e567d]">контр.</div>
            </div>
          </div>

          {/* Lawyer Verdict & Verified Stamp */}
          <div className="relative flex items-center justify-between gap-2 rounded-[7px] border border-[#bfd5ff] bg-[#edf4ff] p-2">
            <div className="min-w-0">
              <div className="text-[7.5px] font-extrabold text-[#142038]">Петров Ф.И.</div>
              <div className="mt-0.5 text-[6px] font-medium leading-tight text-[#33486e]">
                Правки возврата и приёмки
              </div>
            </div>
            <div className="pdf-stamp-pop shrink-0 rounded-[4px] border-[1.5px] border-[#2563eb]/75 bg-white px-1.5 py-1 text-center shadow-sm">
              <div className="text-[5.5px] font-extrabold leading-none text-[#2563eb]">
                ПРОВЕРЕНО
              </div>
              <div className="mt-0.5 text-[5px] font-bold text-[#1d4ed8]">SECUDEX</div>
            </div>
          </div>

          {/* Balance of Interests Bar (28% / 72%) */}
          <div className="rounded-[7px] border border-[#e3ddf4] bg-white p-2">
            <div className="text-[7.8px] font-extrabold text-[#171321]">Баланс интересов</div>
            <div className="mt-1.5 flex h-[6px] w-full overflow-hidden rounded-full">
              <div className="h-full w-[28%] bg-[#16a34a]" />
              <div className="h-full w-[72%] bg-[#dc2626]" />
            </div>
            <div className="mt-1 flex items-center justify-between font-mono text-[6.5px] font-bold">
              <span className="text-[#15803d]">28%</span>
              <span className="text-[#b91c1c]">72%</span>
            </div>
          </div>

          {/* Section Cards Grid (bold close-up percentages) */}
          <div className="grid grid-cols-2 gap-1.5">
            <div className="rounded-[6px] border border-[#e3ddf4] bg-white p-2">
              <div className="text-[5.8px] font-semibold text-[#5e567d]">Титул</div>
              <div className="mt-0.5 flex items-center justify-between">
                <span className="font-mono text-[11px] font-extrabold text-[#dc2626]">79%</span>
                <span className="pdf-underline-b h-[2px] w-8 rounded-full bg-[#dc2626]" />
              </div>
            </div>
            <div className="rounded-[6px] border border-[#e3ddf4] bg-white p-2">
              <div className="text-[5.8px] font-semibold text-[#5e567d]">Гарантии</div>
              <div className="mt-0.5 flex items-center justify-between">
                <span className="pdf-highlight-clause-b rounded-[3px] px-0.5 font-mono text-[11px] font-extrabold text-[#dc2626]">
                  93%
                </span>
                <span className="pdf-underline-c h-[2px] w-8 rounded-full bg-[#6c47ff]" />
              </div>
            </div>
            <div className="rounded-[6px] border border-[#e3ddf4] bg-white p-2">
              <div className="text-[5.8px] font-semibold text-[#5e567d]">Расторжение</div>
              <div className="mt-0.5 font-mono text-[11px] font-extrabold text-[#dc2626]">94%</div>
            </div>
            <div className="rounded-[6px] border border-[#e3ddf4] bg-white p-2">
              <div className="text-[5.8px] font-semibold text-[#5e567d]">Предмет</div>
              <div className="mt-0.5 font-mono text-[11px] font-extrabold text-[#d97706]">38%</div>
            </div>
          </div>

          {/* Critical Clauses with Animated Highlights & Underlines */}
          <div className="space-y-1.5 rounded-[7px] border border-[#e3ddf4] bg-white p-2">
            <div className="pdf-highlight-clause-b rounded-[4px] px-1.5 py-1">
              <div className="flex items-center justify-between text-[7px] font-bold text-[#171321]">
                <span>Предоплата</span>
                <span className="font-mono text-[#6c47ff]">п. 9.4</span>
              </div>
              <span className="pdf-underline-b mt-0.5 block h-[1.5px] w-full bg-[#6c47ff]" />
            </div>
            <div className="pdf-highlight-clause-c rounded-[4px] px-1.5 py-1">
              <div className="flex items-center justify-between text-[7px] font-bold text-[#171321]">
                <span>Вся цена авансом</span>
                <span className="font-mono text-[#dc2626]">п. 8.1</span>
              </div>
              <span className="pdf-underline-c mt-0.5 block h-[1.5px] w-full bg-[#38bdf8]" />
            </div>
          </div>
        </div>

        {/* Soft traveling optical spotlight illumination sweeping across the PDF sheet */}
        <div className="pdf-spotlight-8s pointer-events-none absolute inset-0" />
      </div>
    </div>
  );
}
