import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_EXPLAIN_REQUESTS = 8;
const MAX_TRACKED_SESSIONS = 1000;
const SESSION_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

interface SessionUsage {
  used: number;
  updatedAt: number;
}

const sessionUsageMap = new Map<string, SessionUsage>();

function pruneSessions(now: number) {
  for (const [key, entry] of sessionUsageMap.entries()) {
    if (now - entry.updatedAt > SESSION_TTL_MS) {
      sessionUsageMap.delete(key);
    }
  }
  if (sessionUsageMap.size > MAX_TRACKED_SESSIONS) {
    const oldest = [...sessionUsageMap.entries()].sort((a, b) => a[1].updatedAt - b[1].updatedAt);
    const removeCount = sessionUsageMap.size - MAX_TRACKED_SESSIONS;
    for (let i = 0; i < removeCount; i++) {
      sessionUsageMap.delete(oldest[i][0]);
    }
  }
}

function resolveSessionKey(req: Request): string {
  const raw = req.header('X-Secudex-Session') ?? '';
  const sanitized = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (sanitized.length >= 8) return `sid:${sanitized}`;
  const fallbackIp = (req.ip || 'anonymous').slice(0, 64);
  return `ip:${fallbackIp}`;
}

function buildPrompt(sourceText: string, highlightedPhrase: string): { system: string; user: string } {
  return {
    system:
      'Ты краткий юридический редактор сервиса проверки договоров SECUDEX. Отвечай строго на русском языке, без Markdown, без списков, без звёздочек и решёток. Дай одно-два ёмких предложения (до 180 символов), объясняющих, зачем это важно для защиты компании при подписании договора.',
    user: `Фраза для пояснения: «${highlightedPhrase}».\nКонтекст: ${sourceText}`,
  };
}

function cleanPlainText(text: string): string {
  return text.replace(/[*_`#]+/g, '').replace(/\s+/g, ' ').trim();
}

async function generateWithOpenRouter(
  apiKey: string,
  model: string,
  system: string,
  user: string
): Promise<string> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      max_tokens: 180,
      temperature: 0.4,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter request failed with status ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data.choices?.[0]?.message?.content ?? '';
  if (!content.trim()) {
    throw new Error('OpenRouter returned empty explanation');
  }
  return cleanPlainText(content);
}

async function generateWithGemini(apiKey: string, system: string, user: string): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
  const interaction = await ai.interactions.create({
    model: 'gemini-helium',
    input: user,
    system_instruction: system,
    generation_config: { thinking_level: 'minimal' },
    store: false,
  });
  const output = interaction.output_text ?? '';
  if (!output.trim()) {
    throw new Error('Gemini returned empty explanation');
  }
  return cleanPlainText(output);
}

async function createApp() {
  const app = express();
  app.set('trust proxy', true);
  app.use(express.json({ limit: '64kb' }));

  app.post('/api/explain', async (req: Request, res: Response) => {
    const now = Date.now();
    pruneSessions(now);

    const sessionKey = resolveSessionKey(req);
    const current = sessionUsageMap.get(sessionKey) ?? { used: 0, updatedAt: now };

    if (current.used >= MAX_EXPLAIN_REQUESTS) {
      res.status(429).json({
        error: 'Достигнут лимит из 8 запросов для этой сессии.',
        used: current.used,
      });
      return;
    }

    const body = req.body as { sourceText?: unknown; highlightedPhrase?: unknown } | undefined;
    const sourceText =
      typeof body?.sourceText === 'string' ? body.sourceText.trim().slice(0, 400) : '';
    const highlightedPhrase =
      typeof body?.highlightedPhrase === 'string'
        ? body.highlightedPhrase.trim().slice(0, 160)
        : '';

    if (!sourceText || !highlightedPhrase) {
      res.status(400).json({
        error: 'Не передана фраза для пояснения.',
        used: current.used,
      });
      return;
    }

    const openRouterKey = process.env.OPENROUTER_API_KEY?.trim() || '';
    const openRouterModel = process.env.OPENROUTER_MODEL?.trim() || 'openai/gpt-4o-mini';
    const geminiKey = process.env.GEMINI_API_KEY?.trim() || '';
    const hasGeminiKey = Boolean(geminiKey && geminiKey !== 'MY_GEMINI_API_KEY');

    if (!openRouterKey && !hasGeminiKey) {
      res.status(503).json({
        error: 'Пояснение сейчас недоступно. Попробуйте позже.',
        used: current.used,
      });
      return;
    }

    const nextUsed = current.used + 1;
    sessionUsageMap.set(sessionKey, { used: nextUsed, updatedAt: now });

    const { system, user } = buildPrompt(sourceText, highlightedPhrase);

    try {
      const explanation = openRouterKey
        ? await generateWithOpenRouter(openRouterKey, openRouterModel, system, user)
        : await generateWithGemini(geminiKey, system, user);

      res.json({
        explanation,
        used: nextUsed,
      });
    } catch {
      res.status(502).json({
        error: 'Не удалось получить пояснение. Попробуйте позже.',
        used: nextUsed,
      });
    }
  });

  if (!IS_PRODUCTION) {
    // HMR is disabled in this environment; serve a lightweight WebSocket-free /@vite/client stub
    // so CSS injection and React Refresh imports execute cleanly with zero WebSocket console errors.
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (typeof document === 'undefined' || linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (typeof document === 'undefined') return;
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style && style.parentNode) {
    style.parentNode.removeChild(style);
    sheetsMap.delete(id);
  }
}
const noop = () => {};
export function createHotContext() {
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (!url || (url[0] !== '.' && url[0] !== '/')) return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + (parsed.hash || '');
}
export class ErrorOverlay {
  constructor() {}
}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SECUDEX server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start SECUDEX server:', err);
  process.exit(1);
});
