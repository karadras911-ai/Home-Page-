export type MonitorId = 'ai_scan' | 'lawyer_review' | 'ai_control' | 'final_report';

export type ViewMode = 'home' | 'verify' | 'login';

export type TariffId = 'STANDART' | 'CORPORATE_10';

export interface MonitorItem {
  id: MonitorId;
  index: string;
  title: string;
}

export const MONITORS: readonly MonitorItem[] = [
  { id: 'ai_scan', index: '01', title: 'ИИ-анализ' },
  { id: 'lawyer_review', index: '02', title: 'Проверка юристом' },
  { id: 'ai_control', index: '03', title: 'Контроль ИИ' },
  { id: 'final_report', index: '04', title: 'Итоговый отчёт' },
] as const;

export const PIPELINE_STAGES = [
  'ИИ-анализ',
  'Проверка юристом',
  'Контроль ИИ',
  'Итоговый отчёт',
] as const;

export interface TariffOption {
  id: TariffId;
  label: string;
  turnaround: string;
  guaranteeLabel: string;
  description: string;
}

export const TARIFF_OPTIONS: readonly TariffOption[] = [
  {
    id: 'STANDART',
    label: 'STANDART',
    turnaround: '24 часа',
    guaranteeLabel: '250 000 ₽',
    description: 'Разовая проверка одного договора юристом с контролем ИИ.',
  },
  {
    id: 'CORPORATE_10',
    label: 'CORPORATE 10',
    turnaround: 'до 4 часов',
    guaranteeLabel: '2 000 000 ₽',
    description: 'Пакет из 10 проверок с приоритетным разбором и расширенной гарантией.',
  },
] as const;

export function getTariffById(id: TariffId): TariffOption {
  return TARIFF_OPTIONS.find((item) => item.id === id) ?? TARIFF_OPTIONS[0];
}

export interface ActiveVerificationRecord {
  id: string;
  contractTitle: string;
  email: string;
  fileName: string;
  tariff: TariffId;
  guaranteeLabel: string;
  stageIndex: number;
  createdAtLabel: string;
}

export interface VerificationDraft {
  contractTitle: string;
  email: string;
  fileName: string;
  tariff: TariffId;
}

export interface LoginDraft {
  email: string;
  password: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function advanceStage(currentStageIndex: number): number {
  const maxIndex = PIPELINE_STAGES.length - 1;
  if (!Number.isFinite(currentStageIndex)) return 0;
  return Math.min(maxIndex, Math.max(0, Math.floor(currentStageIndex) + 1));
}

export function validateVerificationDraft(draft: VerificationDraft): ValidationResult {
  const errors: Record<string, string> = {};
  const title = draft.contractTitle.trim();
  const email = draft.email.trim();

  if (title.length < 3) {
    errors.contractTitle = 'Укажите название договора (минимум 3 символа).';
  }

  if (!email) {
    errors.email = 'Введите email для получения отчёта.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Укажите корректный email.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function createVerificationRecord(
  draft: VerificationDraft,
  nextNumber: number,
  createdAtLabel: string
): ActiveVerificationRecord {
  const selectedTariff = getTariffById(draft.tariff);
  return {
    id: `№ ${nextNumber}`,
    contractTitle: draft.contractTitle.trim(),
    email: draft.email.trim(),
    fileName: draft.fileName.trim() || 'contract.pdf',
    tariff: selectedTariff.id,
    guaranteeLabel: selectedTariff.guaranteeLabel,
    stageIndex: 0,
    createdAtLabel,
  };
}

export function validateLoginDraft(draft: LoginDraft): ValidationResult {
  const errors: Record<string, string> = {};
  const email = draft.email.trim();
  const password = draft.password;

  if (!email) {
    errors.email = 'Введите email.';
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Укажите корректный email.';
  }

  if (!password || password.length < 6) {
    errors.password = 'Пароль должен содержать минимум 6 символов.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
