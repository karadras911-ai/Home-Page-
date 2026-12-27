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
      data-testid="typewriter-frame"
      className="typewriter-neon-shaft typewriter-silver-contour relative w-full max-w-[610px] overflow-hidden rounded-[6px] p-[7px] lg:max-w-[calc(100%-4px)]"
    >
      {/* Thin precision metallic silver contour line tracing the outer rim of the recessed opening */}
      <div
        aria-hidden="true"
        className="typewriter-silver-rim pointer-events-none absolute inset-0 z-20 rounded-[6px]"
      />

      {/* Mitered 4-wall directional inner bevel shading in dark-neon palette (angular architectural cut) */}
      <div aria-hidden="true" className="typewriter-neon-wall-top pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="typewriter-neon-wall-left pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="typewriter-neon-wall-bottom pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="typewriter-neon-wall-right pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="typewriter-neon-lip-bevel pointer-events-none absolute inset-0 rounded-[6px]" />

      {/* Recessed inner 3D perspective chamber holding the animated typewriter text anchored near top-left */}
      <div
        className="typewriter-neon-floor relative z-10 flex min-h-[96px] items-start justify-start overflow-hidden rounded-[3px] pb-3 pl-3 pr-4 pt-2.5 sm:min-h-[108px] sm:pb-3.5 sm:pl-3.5 sm:pr-5 sm:pt-3 lg:min-h-[clamp(96px,15.5vh,140px)]"
        data-testid="brand-typewriter"
        data-phase={phase}
      >
        {/* 3D perspective interior chamber lines receding to a deep backplane */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 140"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.26]"
        >
          <defs>
            <linearGradient id="q1PerspectiveDepth" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#020309" stopOpacity="0.85" />
              <stop offset="45%" stopColor="#1e293b" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#60a5fa" stopOpacity="0.26" />
            </linearGradient>
          </defs>
          {/* Deep recessed backplane frame */}
          <rect
            x="38"
            y="22"
            width="524"
            height="92"
            fill="none"
            stroke="rgba(148,163,184,0.22)"
            strokeWidth="0.9"
          />
          {/* Mid-depth stepped perimeter frame for true spatial parallax */}
          <rect
            x="18"
            y="10"
            width="564"
            height="118"
            fill="none"
            stroke="rgba(148,163,184,0.12)"
            strokeWidth="0.8"
          />
          {/* Converging 3D room corner ridges */}
          <line x1="0" y1="0" x2="38" y2="22" stroke="rgba(148,163,184,0.26)" strokeWidth="0.9" />
          <line x1="600" y1="0" x2="562" y2="22" stroke="rgba(148,163,184,0.26)" strokeWidth="0.9" />
          <line x1="0" y1="140" x2="38" y2="114" stroke="rgba(125,211,252,0.28)" strokeWidth="0.9" />
          <line x1="600" y1="140" x2="562" y2="114" stroke="rgba(125,211,252,0.28)" strokeWidth="0.9" />
          {/* Perspective floor grid receding toward the backplane */}
          <line x1="120" y1="140" x2="146" y2="114" stroke="url(#q1PerspectiveDepth)" strokeWidth="0.7" />
          <line x1="240" y1="140" x2="248" y2="114" stroke="url(#q1PerspectiveDepth)" strokeWidth="0.7" />
          <line x1="360" y1="140" x2="352" y2="114" stroke="url(#q1PerspectiveDepth)" strokeWidth="0.7" />
          <line x1="480" y1="140" x2="454" y2="114" stroke="url(#q1PerspectiveDepth)" strokeWidth="0.7" />
          <line x1="16" y1="128" x2="584" y2="128" stroke="rgba(125,211,252,0.16)" strokeWidth="0.7" />
        </svg>

        {/* Deep top-left canopy shadow + bottom-right glass bounce */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[3px] shadow-[inset_0_14px_24px_rgba(1,2,10,0.94),inset_0_2px_5px_rgba(0,0,0,0.96),inset_10px_0_20px_rgba(1,2,10,0.78),inset_-3px_-3px_12px_rgba(78,124,224,0.16)]"
        />

        {/* Delicate diagonal front optical glass specular sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(124deg,rgba(255,255,255,0.045)_0%,rgba(255,255,255,0.015)_22%,transparent_44%)]"
        />

        {isAiMode ? (
          <p className="relative z-10 text-[15px] font-medium leading-snug tracking-[0.005em] text-[#eef2ff] sm:text-[16.5px] lg:text-[clamp(14.5px,2.25vh,19px)]">
            <span data-testid="typewriter-text">
              {phase === 'loading_ai' ? '' : aiText.slice(0, charCount)}
            </span>
            <span
              aria-hidden="true"
              className="anim-caret ml-0.5 inline-block h-[0.95em] w-[1.5px] translate-y-[0.1em] bg-[#bae6fd]"
            />
          </p>
        ) : (
          <p className="relative z-10 text-[15.5px] font-medium leading-snug tracking-[0.005em] text-[#eef2ff] sm:text-[17px] lg:text-[clamp(15px,2.35vh,20px)]">
            <span data-testid="typewriter-text">{sliced.prefix}</span>
            {sliced.phrase && (
              <button
                type="button"
                onClick={handlePhraseClick}
                disabled={limitHit}
                aria-label={`Нажмите, чтобы перефразировать «${variant.phrase}»`}
                data-testid="pulsing-phrase"
                className={`inline cursor-pointer rounded-[2px] px-0.5 text-left font-semibold underline decoration-[#93c5fd]/70 decoration-[1.5px] underline-offset-[5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7dd3fc] ${
                  limitHit
                    ? 'cursor-not-allowed text-[#a39bc4] no-underline'
                    : 'anim-phrase-pulse text-[#dbeafe] hover:text-white'
                }`}
              >
                {sliced.phrase}
              </button>
            )}
            <span>{sliced.suffix}</span>
            <span
              aria-hidden="true"
              className="anim-caret ml-0.5 inline-block h-[0.92em] w-[1.5px] translate-y-[0.1em] bg-[#93c5fd]"
            />
          </p>
        )}
      </div>
    </div>
  );
}
