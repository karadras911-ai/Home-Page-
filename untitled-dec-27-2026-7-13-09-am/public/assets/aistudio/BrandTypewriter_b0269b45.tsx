import { useEffect, useRef, useState } from 'react';
import {
  canRequestExplanation,
  getFullVariantText,
  MAX_EXPLAIN_REQUESTS,
  sliceVariantByLength,
  stepCharacterAccumulator,
  TYPEWRITER_HOLD_MS,
  TYPEWRITER_RATES_CPS,
  TYPEWRITER_VARIANTS,
} from '../lib/typewriter';

type Phase =
  | 'typing_variant'
  | 'holding_variant'
  | 'erasing_for_next'
  | 'erasing_for_ai'
  | 'loading_ai'
  | 'typing_ai'
  | 'holding_ai'
  | 'erasing_ai';

function getOrCreateSessionId(): string {
  const key = 'secudex_explain_sid';
  try {
    const existing = window.sessionStorage.getItem(key);
    if (existing && existing.length >= 8) return existing;
    const generated = `sdx_${Math.random().toString(36).slice(2, 12)}${Date.now().toString(36)}`;
    window.sessionStorage.setItem(key, generated);
    return generated;
  } catch {
    return `sdx_${Math.random().toString(36).slice(2, 14)}`;
  }
}

export default function BrandTypewriter() {
  const [variantIdx, setVariantIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);
  const [phase, setPhase] = useState<Phase>('typing_variant');
  const [aiText, setAiText] = useState('');
  const [callsUsed, setCallsUsed] = useState(0);
  const [limitHit, setLimitHit] = useState(false);

  const pendingPhraseRef = useRef<{ sourceText: string; phrase: string } | null>(null);
  const sessionIdRef = useRef<string>('');
  const requestSeqRef = useRef(0);
  const charCountRef = useRef(0);
  const accumRef = useRef(0);

  charCountRef.current = charCount;

  const variant = TYPEWRITER_VARIANTS[variantIdx];
  const fullVariantText = getFullVariantText(variant);
  const isAiMode =
    phase === 'loading_ai' ||
    phase === 'typing_ai' ||
    phase === 'holding_ai' ||
    phase === 'erasing_ai';

  useEffect(() => {
    sessionIdRef.current = getOrCreateSessionId();
  }, []);

  useEffect(() => {
    if (phase === 'loading_ai') return;

    let rafId = 0;
    let timeoutId = 0;
    accumRef.current = 0;

    if (phase === 'holding_variant') {
      const holdMs =
        variantIdx === 0
          ? TYPEWRITER_HOLD_MS.firstVariant
          : TYPEWRITER_HOLD_MS.secondaryVariant;
      timeoutId = window.setTimeout(() => setPhase('erasing_for_next'), holdMs);
      return () => {
        if (timeoutId) window.clearTimeout(timeoutId);
      };
    }

    if (phase === 'holding_ai') {
      timeoutId = window.setTimeout(
        () => setPhase('erasing_ai'),
        TYPEWRITER_HOLD_MS.aiResponse
      );
      return () => {
        if (timeoutId) window.clearTimeout(timeoutId);
      };
    }

    const isTyping = phase === 'typing_variant' || phase === 'typing_ai';
    const direction: 1 | -1 = isTyping ? 1 : -1;
    const targetCount =
      phase === 'typing_variant'
        ? fullVariantText.length
        : phase === 'typing_ai'
          ? aiText.length
          : 0;

    const rateCps =
      phase === 'typing_variant'
        ? TYPEWRITER_RATES_CPS.typingVariant
        : phase === 'typing_ai'
          ? TYPEWRITER_RATES_CPS.typingAi
          : phase === 'erasing_for_next'
            ? TYPEWRITER_RATES_CPS.erasingForNext
            : phase === 'erasing_for_ai'
              ? TYPEWRITER_RATES_CPS.erasingForAi
              : TYPEWRITER_RATES_CPS.erasingAi;

    let cancelled = false;
    let lastTime = performance.now();

    const finishPhase = () => {
      if (cancelled) return;
      if (phase === 'typing_variant') {
        timeoutId = window.setTimeout(
          () => setPhase('holding_variant'),
          TYPEWRITER_HOLD_MS.afterTypingVariant
        );
      } else if (phase === 'typing_ai') {
        timeoutId = window.setTimeout(
          () => setPhase('holding_ai'),
          TYPEWRITER_HOLD_MS.afterTypingAi
        );
      } else if (phase === 'erasing_for_next') {
        setVariantIdx((i) => (i + 1) % TYPEWRITER_VARIANTS.length);
        setPhase('typing_variant');
      } else if (phase === 'erasing_for_ai') {
        setPhase('loading_ai');
      } else if (phase === 'erasing_ai') {
        setAiText('');
        setVariantIdx((i) => (i + 1) % TYPEWRITER_VARIANTS.length);
        setPhase('typing_variant');
      }
    };

    if (
      (direction === 1 && charCountRef.current >= targetCount) ||
      (direction === -1 && charCountRef.current <= targetCount)
    ) {
      finishPhase();
      return () => {
        cancelled = true;
        if (timeoutId) window.clearTimeout(timeoutId);
      };
    }

    const tick = (now: number) => {
      if (cancelled) return;
      const dt = now - lastTime;
      lastTime = now;

      const step = stepCharacterAccumulator(
        accumRef.current,
        dt,
        rateCps,
        charCountRef.current,
        targetCount,
        direction
      );
      accumRef.current = step.nextAccumulator;

      if (step.nextCount !== charCountRef.current) {
        charCountRef.current = step.nextCount;
        setCharCount(step.nextCount);
      }

      if (step.reachedTarget) {
        finishPhase();
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (timeoutId) window.clearTimeout(timeoutId);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [phase, fullVariantText.length, aiText.length, variantIdx]);

  useEffect(() => {
    if (phase !== 'loading_ai' || !pendingPhraseRef.current) return;

    const currentReq = ++requestSeqRef.current;
    const payload = pendingPhraseRef.current;
    let cancelled = false;

    async function fetchExplanation() {
      try {
        const resp = await fetch('/api/explain', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Secudex-Session': sessionIdRef.current,
          },
          body: JSON.stringify({
            sourceText: payload.sourceText,
            highlightedPhrase: payload.phrase,
          }),
        });

        const data = (await resp.json()) as {
          explanation?: string;
          error?: string;
          used?: number;
        };

        if (cancelled || currentReq !== requestSeqRef.current) return;

        if (typeof data.used === 'number') {
          setCallsUsed(data.used);
          if (data.used >= MAX_EXPLAIN_REQUESTS) {
            setLimitHit(true);
          }
        }

        if (resp.status === 429) {
          setLimitHit(true);
          setAiText(data.error || 'Достигнут лимит из 8 запросов.');
        } else if (!resp.ok) {
          setAiText(data.error || 'Не удалось получить ответ.');
        } else {
          setAiText((data.explanation || '').replace(/[*_`#]+/g, '').trim());
        }
      } catch {
        if (cancelled || currentReq !== requestSeqRef.current) return;
        setAiText('Нет связи с сервером.');
      }

      setCharCount(0);
      setPhase('typing_ai');
    }

    void fetchExplanation();

    return () => {
      cancelled = true;
    };
  }, [phase]);

  function handlePhraseClick() {
    if (isAiMode || phase === 'erasing_for_ai') return;

    if (!canRequestExplanation(callsUsed)) {
      setLimitHit(true);
      setAiText('Лимит из 8 запросов для этой сессии исчерпан.');
      pendingPhraseRef.current = null;
      setCharCount(0);
      setPhase('typing_ai');
      return;
    }

    pendingPhraseRef.current = {
      sourceText: fullVariantText,
      phrase: variant.phrase,
    };
    setPhase('erasing_for_ai');
  }

  const sliced = sliceVariantByLength(variant, charCount);

  return (
    <div
      className="min-h-[112px] max-w-xl sm:min-h-[120px]"
      data-testid="brand-typewriter"
      data-phase={phase}
    >
      {isAiMode ? (
        <p className="text-lg font-semibold leading-relaxed text-[#f2f0ff] sm:text-[22px] lg:text-[25px]">
          <span data-testid="typewriter-text">
            {phase === 'loading_ai' ? '' : aiText.slice(0, charCount)}
          </span>
          <span
            aria-hidden="true"
            className="anim-caret ml-0.5 inline-block h-[0.95em] w-[2px] translate-y-[0.1em] bg-[#7dd3fc]"
          />
        </p>
      ) : (
        <p className="text-xl font-semibold leading-snug tracking-tight text-[#f2f0ff] sm:text-2xl lg:text-[27px]">
          <span data-testid="typewriter-text">{sliced.prefix}</span>
          {sliced.phrase && (
            <button
              type="button"
              onClick={handlePhraseClick}
              disabled={limitHit}
              aria-label={`Нажмите, чтобы перефразировать «${variant.phrase}»`}
              data-testid="pulsing-phrase"
              className={`inline cursor-pointer rounded px-0.5 text-left font-semibold underline decoration-[#7dd3fc]/80 decoration-2 underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7e63ff] ${
                limitHit
                  ? 'cursor-not-allowed text-[#a39bc4] no-underline'
                  : 'anim-phrase-pulse text-[#d4e2ff] hover:text-white'
              }`}
            >
              {sliced.phrase}
            </button>
          )}
          <span>{sliced.suffix}</span>
          <span
            aria-hidden="true"
            className="anim-caret ml-0.5 inline-block h-[0.92em] w-[2px] translate-y-[0.1em] bg-[#9c82ff]"
          />
        </p>
      )}
    </div>
  );
}
