import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, Check, FileText, ShieldCheck, Upload } from 'lucide-react';
import {
  advanceStage,
  createVerificationRecord,
  getTariffById,
  PIPELINE_STAGES,
  TARIFF_OPTIONS,
  validateVerificationDraft,
  type ActiveVerificationRecord,
  type TariffId,
} from '../lib/secudex';
import PbrBackdrop from './PbrBackdrop';
import SecudexLogo from './SecudexLogo';

interface VerifyFlowPanelProps {
  onBack: () => void;
  records: ActiveVerificationRecord[];
  onRecordCreated: (record: ActiveVerificationRecord) => void;
  onRecordAdvanced: (id: string) => void;
  initialFileName?: string;
}

export default function VerifyFlowPanel({
  onBack,
  records,
  onRecordCreated,
  onRecordAdvanced,
  initialFileName = '',
}: VerifyFlowPanelProps) {
  const [contractTitle, setContractTitle] = useState(() =>
    initialFileName ? initialFileName.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ') : ''
  );
  const [email, setEmail] = useState('');
  const [fileName, setFileName] = useState(initialFileName);
  const [tariff, setTariff] = useState<TariffId>('STANDART');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState<string | null>(records[0]?.id ?? null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeRecord = activeId ? records.find((r) => r.id === activeId) : undefined;
  const selectedTariff = getTariffById(tariff);

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    if (!contractTitle.trim()) {
      const baseName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
      setContractTitle(baseName);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validation = validateVerificationDraft({
      contractTitle,
      email,
      fileName,
      tariff,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const nextNum = 169 + records.length;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const newRecord = createVerificationRecord(
      { contractTitle, email, fileName, tariff },
      nextNum,
      `сегодня, ${hh}:${mm}`
    );

    onRecordCreated(newRecord);
    setActiveId(newRecord.id);
    setContractTitle('');
    setEmail('');
    setFileName('');
  }

  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#140e28] text-[#f4f1ff]">
      <PbrBackdrop />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-5xl flex-col px-6 py-8 sm:px-10 sm:py-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#c4b5fd]/14 pb-6">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#c4b5fd]/22 bg-[#1c1438]/65 px-3.5 text-sm font-medium text-[#ede8ff] backdrop-blur-md transition-colors hover:border-[#8e74ff]/80 hover:bg-[#271b4d]/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>На главную</span>
            </button>
            <div className="hidden sm:block">
              <SecudexLogo iridescent className="w-32" />
            </div>
          </div>
          <div className="text-xs text-[#b8addb]">
            <span>Гарантия по тарифу {selectedTariff.label}</span>
            <span className="mx-1.5" aria-hidden="true">
              ·
            </span>
            <span className="font-mono font-medium tabular-nums text-[#f4f1ff]">
              {selectedTariff.guaranteeLabel}
            </span>
          </div>
        </div>

        <div className="mt-8 grid flex-1 grid-cols-1 gap-7 lg:grid-cols-12">
          {/* Left column: Frosted violet verification form */}
          <div className="sec-glass-panel rounded-2xl p-6 sm:p-8 lg:col-span-7">
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#f4f1ff] sm:text-3xl [text-wrap:balance]">
              Проверка договора
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#b8addb]">
              Загрузите документ или укажите название. После отправки договор пройдёт четыре этапа:
              ИИ-анализ, проверку юристом, контроль ИИ и формирование отчёта.
            </p>

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
              <div>
                <label
                  htmlFor="contract-title"
                  className="block text-sm font-semibold text-[#ede8ff]"
                >
                  Название договора
                </label>
                <input
                  id="contract-title"
                  type="text"
                  value={contractTitle}
                  onChange={(e) => {
                    setContractTitle(e.target.value);
                    if (errors.contractTitle) {
                      setErrors((prev) => ({ ...prev, contractTitle: '' }));
                    }
                  }}
                  placeholder="Например: Договор поставки № 169"
                  aria-invalid={Boolean(errors.contractTitle)}
                  className="sec-glass-input mt-1.5 w-full rounded-lg px-4 py-3 text-sm transition-colors"
                />
                {errors.contractTitle && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-300">
                    {errors.contractTitle}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="contract-email"
                  className="block text-sm font-semibold text-[#ede8ff]"
                >
                  Email для отчёта
                </label>
                <input
                  id="contract-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) {
                      setErrors((prev) => ({ ...prev, email: '' }));
                    }
                  }}
                  placeholder="name@company.ru"
                  aria-invalid={Boolean(errors.email)}
                  className="sec-glass-input mt-1.5 w-full rounded-lg px-4 py-3 text-sm transition-colors"
                />
                {errors.email && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-300">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#ede8ff]">Файл документа</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.rtf"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1.5 flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-[#9c84ff]/45 bg-[#191134]/65 px-4 py-3.5 text-left transition-colors hover:border-[#7dd3fc]/80 hover:bg-[#221747]/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Upload className="h-4 w-4 shrink-0 text-[#7dd3fc]" />
                    <span className="truncate text-sm text-[#e4dcff]">
                      {fileName || 'Выберите PDF, DOC или DOCX'}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-[#b8a6ff]">Выбрать</span>
                </button>
              </div>

              <div>
                <span className="block text-sm font-semibold text-[#ede8ff]">Тариф</span>
                <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {TARIFF_OPTIONS.map((option) => {
                    const active = option.id === tariff;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setTariff(option.id)}
                        aria-pressed={active}
                        className={`flex cursor-pointer flex-col rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff] ${
                          active
                            ? 'border-[#8f74ff]/90 bg-[#6c47ff]/22 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]'
                            : 'border-[#c4b5fd]/16 bg-[#130d29]/55 hover:border-[#9b82ff]/55 hover:bg-[#1c133b]/70'
                        }`}
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                          <span className="whitespace-nowrap font-display text-[11px] font-bold tracking-wide text-[#f4f1ff]">
                            {option.label}
                          </span>
                          <span className="whitespace-nowrap text-[11px] font-medium text-[#b8addb]">
                            {option.turnaround}
                          </span>
                        </div>
                        <div className="mt-1.5 font-mono text-sm font-semibold tabular-nums text-[#9ce6ff]">
                          Гарантия {option.guaranteeLabel}
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[#b2a7d6]">
                          {option.description}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex h-12 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#6c47ff] px-6 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(108,71,255,0.45)] transition-colors hover:bg-[#5b37ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff]"
              >
                <span>Отправить на проверку</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Right column: Active pipeline & recent contracts */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            {activeRecord ? (
              <div className="sec-glass-panel rounded-2xl p-6">
                <div className="flex items-center justify-between gap-2 text-xs text-[#b8addb]">
                  <span>Сейчас в проверке</span>
                  <span className="font-mono tabular-nums text-[#d9d0ff]">{activeRecord.id}</span>
                </div>
                <h2 className="mt-2 text-lg font-bold text-white">{activeRecord.contractTitle}</h2>
                <div className="mt-1 text-xs text-[#b2a7d6]">
                  <span>{activeRecord.createdAtLabel}</span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span>
                    {activeRecord.tariff === 'CORPORATE_10' ? 'CORPORATE 10' : 'STANDART'}
                  </span>
                  <span className="mx-1.5" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-[#9ce6ff]">
                    {activeRecord.guaranteeLabel}
                  </span>
                </div>

                <ol className="mt-6 space-y-3 border-t border-[#c4b5fd]/14 pt-5">
                  {PIPELINE_STAGES.map((stage, index) => {
                    const isDone = index < activeRecord.stageIndex;
                    const isCurrent = index === activeRecord.stageIndex;
                    return (
                      <li key={stage} className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                              isDone
                                ? 'bg-emerald-500/22 text-emerald-300'
                                : isCurrent
                                  ? 'bg-[#6c47ff] text-white shadow-[0_0_14px_rgba(108,71,255,0.6)]'
                                  : 'bg-[#2a1f4d] text-[#9c91c4]'
                            }`}
                          >
                            {isDone ? <Check className="h-3 w-3" /> : index + 1}
                          </span>
                          <span
                            className={
                              isCurrent
                                ? 'font-semibold text-white'
                                : isDone
                                  ? 'text-[#ded6fa]'
                                  : 'text-[#9c91c4]'
                            }
                          >
                            {stage}
                          </span>
                        </div>
                        <span className="text-xs text-[#b2a7d6]">
                          {isDone ? 'Готово' : isCurrent ? 'В работе' : 'Ожидает'}
                        </span>
                      </li>
                    );
                  })}
                </ol>

                {activeRecord.stageIndex < PIPELINE_STAGES.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => onRecordAdvanced(activeRecord.id)}
                    className="mt-6 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#c4b5fd]/26 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-md transition-colors hover:border-[#9e84ff] hover:bg-white/16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span className="truncate">
                      Перейти к этапу «{PIPELINE_STAGES[advanceStage(activeRecord.stageIndex)]}»
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                ) : (
                  <div className="mt-6 flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/12 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>Отчёт сформирован и направлен на {activeRecord.email}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="sec-glass-panel rounded-2xl p-6">
                <p className="text-sm text-[#b8addb]">
                  После отправки формы здесь отобразится ход проверки договора по этапам.
                </p>
              </div>
            )}

            {records.length > 0 && (
              <div className="sec-glass-panel rounded-2xl p-5">
                <h3 className="text-sm font-bold text-[#f4f1ff]">Последние договоры</h3>
                <ul className="mt-3 divide-y divide-[#c4b5fd]/12">
                  {records.map((rec) => {
                    const selected = rec.id === activeId;
                    return (
                      <li key={rec.id} className="py-2 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => setActiveId(rec.id)}
                          className={`flex w-full cursor-pointer items-start justify-between gap-3 rounded-lg p-2 text-left transition-colors ${
                            selected ? 'bg-[#6c47ff]/20' : 'hover:bg-white/6'
                          }`}
                        >
                          <div className="flex min-w-0 items-start gap-2.5">
                            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[#9c82ff]" />
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-[#f4f1ff]">
                                {rec.contractTitle}
                              </div>
                              <div className="text-xs text-[#b2a7d6]">
                                {PIPELINE_STAGES[rec.stageIndex]} · {rec.guaranteeLabel}
                              </div>
                            </div>
                          </div>
                          <span className="shrink-0 font-mono text-xs tabular-nums text-[#9c91c4]">
                            {rec.id}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
