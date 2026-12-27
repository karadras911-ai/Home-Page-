import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, FileText } from 'lucide-react';
import { validateLoginDraft, type ActiveVerificationRecord, PIPELINE_STAGES } from '../lib/secudex';
import PbrBackdrop from './PbrBackdrop';
import SecudexLogo from './SecudexLogo';

interface LoginPanelProps {
  onBack: () => void;
  onGoToVerify: () => void;
  records: ActiveVerificationRecord[];
}

export default function LoginPanel({ onBack, onGoToVerify, records }: LoginPanelProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [signedInEmail, setSignedInEmail] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const validation = validateLoginDraft({ email, password });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSignedInEmail(email.trim());
  }

  return (
    <main className="relative min-h-screen w-full overflow-x-clip bg-[#140e28] text-white">
      <PbrBackdrop />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col px-6 py-8 sm:px-10 sm:py-10">
        <div className="flex items-center justify-between gap-4 border-b border-[#c4b5fd]/14 pb-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#c4b5fd]/22 bg-[#1c1438]/65 px-3.5 text-sm font-medium text-[#ede8ff] backdrop-blur-md transition-colors hover:border-[#8e74ff]/80 hover:bg-[#271b4d]/80 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>На главную</span>
          </button>

          <SecudexLogo iridescent className="w-32 sm:w-36" />
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          {signedInEmail ? (
            <div className="sec-glass-panel w-full max-w-2xl rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-[#f4f1ff]">
                    Кабинет
                  </h1>
                  <p className="mt-1 text-xs text-[#b8addb]">{signedInEmail}</p>
                </div>
                <button
                  type="button"
                  onClick={onGoToVerify}
                  className="inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg bg-[#6c47ff] px-4 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(108,71,255,0.4)] transition-colors hover:bg-[#5b37ee]"
                >
                  <span>Проверить новый договор</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-[#c4b5fd]/16 bg-[#130d29]/60 p-4">
                  <div className="text-xs font-medium text-[#b2a7d6]">Баланс</div>
                  <div className="mt-1 font-display text-xl font-bold tabular-nums text-[#f4f1ff]">
                    12 100 ₽
                  </div>
                </div>
                <div className="rounded-xl border border-[#8e74ff]/35 bg-[#6c47ff]/18 p-4">
                  <div className="flex items-center justify-between text-xs text-[#c6baf0]">
                    <span>Пакеты проверок</span>
                    <span>Доступно</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-bold text-[#f4f1ff]">
                      CORPORATE 10
                    </span>
                    <span className="font-mono text-sm font-bold tabular-nums text-[#9ce6ff]">
                      3 из 10
                    </span>
                  </div>
                </div>
              </div>

              {records.length > 0 && (
                <div className="mt-6">
                  <h2 className="text-sm font-bold text-[#f4f1ff]">Последние договоры</h2>
                  <ul className="mt-2.5 divide-y divide-[#c4b5fd]/12 rounded-xl border border-[#c4b5fd]/14 bg-[#120c26]/55 px-4">
                    {records.map((rec) => (
                      <li key={rec.id} className="flex items-center justify-between gap-3 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-[#9c82ff]" />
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
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setSignedInEmail(null)}
                  className="cursor-pointer text-xs font-medium text-[#b2a7d6] transition-colors hover:text-white"
                >
                  Выйти из аккаунта
                </button>
              </div>
            </div>
          ) : (
            <div className="sec-glass-panel w-full max-w-md rounded-2xl p-6 sm:p-8">
              <h1 className="font-display text-xl font-bold tracking-tight text-[#f4f1ff]">
                Вход в кабинет
              </h1>
              <p className="mt-1.5 text-sm text-[#b8addb]">
                Доступ к истории проверок, отчётам и пакетам договоров.
              </p>

              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-[#ede8ff]">
                    Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    placeholder="p.ivanov@mail.ru"
                    aria-invalid={Boolean(errors.email)}
                    className="sec-glass-input mt-1.5 w-full rounded-lg px-4 py-3 text-sm transition-colors"
                  />
                  {errors.email && (
                    <p role="alert" className="mt-1 text-xs text-rose-300">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-[#ede8ff]"
                  >
                    Пароль
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    placeholder="••••••"
                    aria-invalid={Boolean(errors.password)}
                    className="sec-glass-input mt-1.5 w-full rounded-lg px-4 py-3 text-sm transition-colors"
                  />
                  {errors.password && (
                    <p role="alert" className="mt-1 text-xs text-rose-300">
                      {errors.password}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  className="mt-2 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#6c47ff] text-sm font-semibold text-white shadow-[0_10px_28px_rgba(108,71,255,0.42)] transition-colors hover:bg-[#5b37ee] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6c47ff]"
                >
                  <span>Войти</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="mt-5 border-t border-[#c4b5fd]/14 pt-4 text-center">
                <button
                  type="button"
                  onClick={onGoToVerify}
                  className="cursor-pointer text-xs font-medium text-[#b8a6ff] transition-colors hover:text-white"
                >
                  Нет аккаунта? Перейти к проверке договора →
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
