export const MAX_EXPLAIN_REQUESTS = 8;

export interface TypewriterVariant {
  prefix: string;
  phrase: string;
  suffix: string;
}

export const TYPEWRITER_VARIANTS: readonly TypewriterVariant[] = [
  {
    prefix: 'Проверяем договоры в 4 этапа: ИИ, юрист, контроль ИИ и ',
    phrase: 'финансовая гарантия',
    suffix: ' до\u00A02\u00A0млн\u00A0₽.',
  },
  {
    prefix: 'Находим скрытые риски, штрафы и ',
    phrase: 'односторонние условия',
    suffix: ' ещё до подписания.',
  },
  {
    prefix: 'Вы получаете готовый PDF-отчёт и ',
    phrase: 'безопасные формулировки',
    suffix: ' для переговоров.',
  },
] as const;

export const TYPEWRITER_HOLD_MS = {
  firstVariant: 5200,
  secondaryVariant: 4600,
  aiResponse: 7200,
  afterTypingVariant: 220,
  afterTypingAi: 350,
} as const;

export const TYPEWRITER_RATES_CPS = {
  typingVariant: 46,
  typingAi: 52,
  erasingForNext: 78,
  erasingForAi: 96,
  erasingAi: 82,
} as const;

export function getFullVariantText(variant: TypewriterVariant): string {
  return `${variant.prefix}${variant.phrase}${variant.suffix}`;
}

export function sliceVariantByLength(
  variant: TypewriterVariant,
  charCount: number
): { prefix: string; phrase: string; suffix: string } {
  const safeCount = Math.max(0, Math.floor(charCount));
  const prefixLen = variant.prefix.length;
  const phraseEnd = prefixLen + variant.phrase.length;

  const prefix = variant.prefix.slice(0, Math.min(safeCount, prefixLen));
  const phrase =
    safeCount > prefixLen
      ? variant.phrase.slice(0, Math.min(safeCount - prefixLen, variant.phrase.length))
      : '';
  const suffix =
    safeCount > phraseEnd
      ? variant.suffix.slice(0, Math.min(safeCount - phraseEnd, variant.suffix.length))
      : '';

  return { prefix, phrase, suffix };
}

export function stepCharacterAccumulator(
  accumulator: number,
  dtMs: number,
  rateCps: number,
  currentCount: number,
  targetCount: number,
  direction: 1 | -1
): { nextAccumulator: number; nextCount: number; reachedTarget: boolean } {
  const clampedDt = Math.min(Math.max(0, dtMs), 100);
  const delta = (clampedDt / 1000) * Math.max(0, rateCps);
  const total = accumulator + delta;
  const wholeSteps = Math.floor(total);

  if (wholeSteps <= 0) {
    return {
      nextAccumulator: total,
      nextCount: currentCount,
      reachedTarget: direction === 1 ? currentCount >= targetCount : currentCount <= targetCount,
    };
  }

  const nextAccumulator = total - wholeSteps;
  const rawNext = currentCount + direction * wholeSteps;
  const nextCount =
    direction === 1 ? Math.min(targetCount, rawNext) : Math.max(targetCount, rawNext);
  const reachedTarget = direction === 1 ? nextCount >= targetCount : nextCount <= targetCount;

  return {
    nextAccumulator: reachedTarget ? 0 : nextAccumulator,
    nextCount,
    reachedTarget,
  };
}

export function canRequestExplanation(callsUsed: number): boolean {
  return Number.isFinite(callsUsed) && callsUsed < MAX_EXPLAIN_REQUESTS;
}
