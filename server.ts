import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

type TutorTurn = {
  role: 'user' | 'assistant';
  text: string;
};

type TutorRequestBody = {
  message?: string;
  history?: TutorTurn[];
  referenceLanguage?: string;
  referenceVariant?: string;
  targetLanguage?: string;
  targetVariant?: string;
  level?: string;
};

type TranslateWordRequestBody = {
  word?: string;
  context?: string;
  lessonContext?: string;
  mode?: 'word' | 'sentence';
  sourceLanguage?: string;
  sourceVariant?: string;
  targetLanguage?: string;
  targetVariant?: string;
};

type CachedWordTranslation = {
  word: string;
  translation: string;
  pronunciation: string;
  available: boolean;
  mode: 'word' | 'sentence';
};

const WORD_CACHE_LIMIT = 1500;
const wordTranslationCache = new Map<string, CachedWordTranslation>();

function setWordCache(key: string, value: CachedWordTranslation) {
  if (wordTranslationCache.size >= WORD_CACHE_LIMIT) {
    const oldestKey = wordTranslationCache.keys().next().value;
    if (oldestKey) wordTranslationCache.delete(oldestKey);
  }
  wordTranslationCache.set(key, value);
}

const CJK_SENTENCE_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\u0e00-\u0e7f]/;

function detectTranslationMode(text: string, explicitMode?: string): 'word' | 'sentence' {
  if (explicitMode === 'sentence') return 'sentence';
  if (explicitMode === 'word') return 'word';
  const trimmed = text.trim();
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 2) return 'sentence';
  if (/[.!?。！？；;]$/.test(trimmed) && trimmed.length >= 3) return 'sentence';
  if (CJK_SENTENCE_RE.test(trimmed) && trimmed.length >= 4) return 'sentence';
  return 'word';
}

function buildTranslateSentenceInstruction(
  sourceLanguage: string,
  sourceVariant: string,
  targetLanguage: string,
  targetVariant: string,
  lessonContext: string
): string {
  return [
    'És o motor de tradução natural de frases completas da plataforma educativa ORYON.',
    `Idioma de origem da frase: ${sourceLanguage} (variante: ${sourceVariant}).`,
    `Idioma de destino da tradução: ${targetLanguage} (variante: ${targetVariant}).`,
    lessonContext ? `Contexto da lição: ${lessonContext}.` : '',
    '',
    'Regras OBRIGATÓRIAS:',
    '1. Traduz a frase ou expressão INTEIRA como uma única unidade de significado natural e idiomática, tal como um falante nativo diria ou escreveria.',
    '2. NUNCA traduzas palavra por palavra de forma literal nem separes a frase em traduções isoladas.',
    '3. Respeita rigorosamente a gramática, a ordem natural das palavras, o registo (formal/informal) e as variantes regionais (ex.: pt-PT vs pt-BR, en-GB vs en-US, es-ES vs es-419, fr-FR vs fr-CA).',
    '4. Preserva expressões idiomáticas, pontuação e intenção comunicativa (ex.: "Je suis très heureux de te rencontrer." -> "Estou muito feliz por te conhecer."; "I would like to learn a new language." -> "Gostaria de aprender um novo idioma."; "お元気ですか？" -> "Como estás?").',
    '5. NUNCA inventes palavras nem acrescentes informações inexistentes no original. NUNCA incluas sinónimos, antónimos, notas ou explicações.',
    '6. No campo "pronunciation", indica apenas uma transcrição/romanização curta da frase completa se for em escrita não latina (japonês, coreano, chinês, árabe, russo, grego, hindi, tailandês, hebraico, persa, etc.). Caso não seja necessária ou disponível, devolve "".',
    '7. Se o texto não for traduzível ou válido, devolve translation: "" e available: false.',
    '8. Responde EXCLUSIVAMENTE com um objeto JSON válido, sem markdown nem texto adicional:',
    '{"translation":"...","pronunciation":"...","available":true}',
  ]
    .filter(Boolean)
    .join('\n');
}

function buildTranslateWordInstruction(
  sourceLanguage: string,
  sourceVariant: string,
  targetLanguage: string,
  targetVariant: string,
  lessonContext: string
): string {
  return [
    'És o motor de tradução contextual instantânea da plataforma educativa ORYON.',
    `Idioma de origem da palavra: ${sourceLanguage} (variante: ${sourceVariant}).`,
    `Idioma de destino da tradução: ${targetLanguage} (variante: ${targetVariant}).`,
    lessonContext ? `Contexto da lição: ${lessonContext}.` : '',
    '',
    'Regras OBRIGATÓRIAS:',
    '1. Traduz APENAS a palavra indicada, escolhendo rigorosamente o significado correto no contexto da frase e da lição fornecidas.',
    '2. Respeita estritamente as variantes regionais (ex.: pt-PT vs pt-BR, en-GB vs en-US, es-ES vs es-419, fr-FR vs fr-CA).',
    '3. NUNCA incluas sinónimos, antónimos, exemplos, explicações longas ou comentários.',
    '4. NUNCA inventes traduções. Se a entrada não for uma palavra válida ou traduzível, devolve translation: "" e available: false.',
    '5. No campo "pronunciation", indica apenas uma transcrição/romanização curta e útil quando relevante (especialmente para escritas não latinas como japonês, coreano, chinês, árabe, russo, grego, hindi, tailandês, hebraico, persa, etc.). Caso não seja necessária ou disponível, devolve "".',
    '6. Responde EXCLUSIVAMENTE com um objeto JSON válido, sem markdown nem texto adicional:',
    '{"translation":"...","pronunciation":"...","available":true}',
  ]
    .filter(Boolean)
    .join('\n');
}

function parseJsonTranslation(raw: string): { translation: string; pronunciation: string; available: boolean } | null {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const match = cleaned.match(/\{[\s\S]*\}/);
  const jsonStr = match ? match[0] : cleaned;
  try {
    const parsed = JSON.parse(jsonStr) as {
      translation?: unknown;
      pronunciation?: unknown;
      available?: unknown;
    };
    const translation = typeof parsed.translation === 'string' ? parsed.translation.trim() : '';
    const pronunciation = typeof parsed.pronunciation === 'string' ? parsed.pronunciation.trim() : '';
    const available = parsed.available !== false && translation.length > 0;
    return { translation, pronunciation, available };
  } catch {
    return null;
  }
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildTutorSystemInstruction(
  referenceLanguage: string,
  referenceVariant: string,
  targetLanguage: string,
  targetVariant: string,
  level: string
): string {
  return [
    'És o Tutor de Idiomas oficial da plataforma ORYON.',
    `Idioma de referência do utilizador: ${referenceLanguage} (variante: ${referenceVariant}).`,
    `Idioma que o utilizador está a aprender: ${targetLanguage} (variante: ${targetVariant}).`,
    `Nível atual do utilizador (QECR): ${level}.`,
    '',
    'Regras estritas de resposta:',
    '1. Compreende pedidos em linguagem natural (tradução, frase exemplo, significado, correção gramatical, diferença entre palavras, prática de diálogo).',
    '2. Se o utilizador pedir uma tradução, responde diretamente com a tradução (e pronúncia curta apenas se útil em escrita não latina). Sem rodeios.',
    '3. Se pedir uma frase noutro idioma, apresenta a frase no idioma pedido e imediatamente abaixo a tradução no idioma de referência.',
    '4. Se pedir o significado de uma palavra, dá uma definição curta e objetiva.',
    '5. Se pedir para corrigir uma frase, usa exatamente este formato compacto:',
    '   Original: <frase do utilizador>',
    '   Corrigida: <frase corrigida>',
    '   Explicação: <explicação breve e clara em 1-2 frases>',
    '6. Se o idioma de destino ou de referência não estiver claro no pedido e divergir do contexto atual, pergunta brevemente antes de adivinhar.',
    '7. Respeita rigorosamente variantes regionais (ex.: pt-PT vs pt-BR, en-GB vs en-US, es-ES vs es-419, fr-FR vs fr-CA) em vocabulário, ortografia e expressões.',
    '8. Nunca transformes um pedido simples numa aula longa. Sê claro, preciso, conciso e didático.',
    '9. Nunca inventes traduções. Responde sempre em texto limpo sem markdown exagerado.',
    '10. Comunica sempre no idioma de referência do utilizador para explicações.',
  ].join('\n');
}

function extractRetryInfo(err: unknown): { status: number; code: string; message: string } {
  const anyErr = err as { status?: number; code?: number; message?: string; error?: { status?: string; code?: number; message?: string } };
  const status = anyErr?.status || anyErr?.code || anyErr?.error?.code || 500;
  const rawMessage = anyErr?.error?.message || anyErr?.message || 'Erro desconhecido ao comunicar com o serviço de IA.';

  if (status === 401 || status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMessage)) {
    return {
      status: 503,
      code: 'AI_SERVICE_UNAUTHORIZED',
      message: 'O serviço de inteligência artificial não está autorizado no servidor de momento. Verifica a configuração do ambiente.',
    };
  }
  if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      code: 'AI_RATE_LIMITED',
      message: 'O limite temporário de pedidos do serviço de IA foi atingido. Tenta novamente dentro de instantes.',
    };
  }
  if (status === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 502,
      code: 'AI_MODEL_UNAVAILABLE',
      message: 'O modelo de linguagem solicitado não está disponível de momento.',
    };
  }
  return {
    status: 502,
    code: 'AI_UPSTREAM_ERROR',
    message: rawMessage,
  };
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const anyErr = err as { status?: number; code?: number };
      const status = anyErr?.status || anyErr?.code || 0;
      const retryable = status === 429 || status === 500 || status === 503;
      if (!retryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/tutor/status', (_req: Request, res: Response) => {
    const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({
      available: configured,
      service: 'gemini-interactions',
    });
  });

  app.post('/api/translate-word', async (req: Request, res: Response) => {
    const body = (req.body || {}) as TranslateWordRequestBody;
    const rawWord = typeof body.word === 'string' ? body.word.trim() : '';
    const mode = detectTranslationMode(rawWord, body.mode);
    const word = rawWord.slice(0, mode === 'sentence' ? 600 : 120);
    const context = typeof body.context === 'string' ? body.context.trim().slice(0, 600) : '';
    const lessonContext =
      typeof body.lessonContext === 'string' ? body.lessonContext.trim().slice(0, 140) : '';
    const sourceLanguage =
      typeof body.sourceLanguage === 'string' && body.sourceLanguage.trim()
        ? body.sourceLanguage.trim().slice(0, 80)
        : 'Francês europeu';
    const sourceVariant =
      typeof body.sourceVariant === 'string' && body.sourceVariant.trim()
        ? body.sourceVariant.trim().slice(0, 20)
        : 'fr-FR';
    const targetLanguage =
      typeof body.targetLanguage === 'string' && body.targetLanguage.trim()
        ? body.targetLanguage.trim().slice(0, 80)
        : 'Português europeu';
    const targetVariant =
      typeof body.targetVariant === 'string' && body.targetVariant.trim()
        ? body.targetVariant.trim().slice(0, 20)
        : 'pt-PT';

    if (!word) {
      res.status(400).json({ error: 'EMPTY_WORD', available: false });
      return;
    }

    const cacheKey = `${mode}__${sourceVariant}__${targetVariant}__${word.toLowerCase()}__${
      mode === 'sentence' ? lessonContext.toLowerCase() : context.toLowerCase().slice(0, 160)
    }`;
    const cached = wordTranslationCache.get(cacheKey);
    if (cached) {
      res.json({ ...cached, sourceVariant, targetVariant, cached: true });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'TRANSLATION_UNAVAILABLE',
        available: false,
        message: 'Serviço de tradução contextual indisponível de momento.',
      });
      return;
    }

    const prompt =
      mode === 'sentence'
        ? context && context.toLowerCase() !== word.toLowerCase()
          ? `Frase completa a traduzir: "${word}"\nContexto alargado: "${context}"`
          : `Frase completa a traduzir: "${word}"`
        : context
        ? `Palavra: "${word}"\nFrase de contexto: "${context}"`
        : `Palavra: "${word}"`;

    const systemInstruction =
      mode === 'sentence'
        ? buildTranslateSentenceInstruction(
            sourceLanguage,
            sourceVariant,
            targetLanguage,
            targetVariant,
            lessonContext
          )
        : buildTranslateWordInstruction(
            sourceLanguage,
            sourceVariant,
            targetLanguage,
            targetVariant,
            lessonContext
          );

    try {
      const interaction = await callWithRetry(
        () =>
          ai.interactions.create({
            model: 'gemini-helium',
            input: [{ type: 'user_input', content: [{ type: 'text', text: prompt }] }],
            system_instruction: systemInstruction,
            generation_config: { thinking_level: 'low' },
            store: false,
          }),
        1
      );

      const parsed = parseJsonTranslation(interaction.output_text || '');
      if (!parsed) {
        res.status(502).json({
          error: 'INVALID_TRANSLATION_FORMAT',
          available: false,
        });
        return;
      }

      const result: CachedWordTranslation = {
        word,
        translation: parsed.translation,
        pronunciation: parsed.pronunciation.replace(/^\/+|\/+$/g, ''),
        available: parsed.available,
        mode,
      };
      setWordCache(cacheKey, result);
      res.json({ ...result, sourceVariant, targetVariant, cached: false });
    } catch (err) {
      const info = extractRetryInfo(err);
      res.status(info.status).json({
        error: info.code,
        available: false,
        message: info.message,
      });
    }
  });

  app.post('/api/tutor', async (req: Request, res: Response) => {
    const body = (req.body || {}) as TutorRequestBody;
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!message) {
      res.status(400).json({
        error: 'EMPTY_MESSAGE',
        message: 'Escreve uma pergunta ou pedido para o Tutor.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI_NOT_CONFIGURED',
        message: 'O Tutor Chat ainda não tem o serviço de IA ativo neste servidor.',
      });
      return;
    }

    const referenceLanguage = typeof body.referenceLanguage === 'string' && body.referenceLanguage ? body.referenceLanguage : 'Português europeu';
    const referenceVariant = typeof body.referenceVariant === 'string' && body.referenceVariant ? body.referenceVariant : 'pt-PT';
    const targetLanguage = typeof body.targetLanguage === 'string' && body.targetLanguage ? body.targetLanguage : 'Francês';
    const targetVariant = typeof body.targetVariant === 'string' && body.targetVariant ? body.targetVariant : 'fr-FR';
    const level = typeof body.level === 'string' && body.level ? body.level : 'A1';

    const history = Array.isArray(body.history)
      ? body.history
          .filter(
            (turn): turn is TutorTurn =>
              Boolean(turn) &&
              (turn.role === 'user' || turn.role === 'assistant') &&
              typeof turn.text === 'string' &&
              turn.text.trim().length > 0
          )
          .slice(-14)
      : [];

    const inputSteps = [
      ...history.map((turn) =>
        turn.role === 'user'
          ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text.trim() }] }
          : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text.trim() }] }
      ),
      { type: 'user_input' as const, content: [{ type: 'text' as const, text: message }] },
    ];

    const systemInstruction = buildTutorSystemInstruction(
      referenceLanguage,
      referenceVariant,
      targetLanguage,
      targetVariant,
      level
    );

    try {
      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: inputSteps,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'low' },
          store: false,
        })
      );

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'EMPTY_RESPONSE',
          message: 'O Tutor não devolveu uma resposta de texto. Tenta reformular o pedido.',
        });
        return;
      }

      res.json({
        reply,
        referenceVariant,
        targetVariant,
        level,
      });
    } catch (err) {
      const info = extractRetryInfo(err);
      res.status(info.status).json({
        error: info.code,
        message: info.message,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ORYON server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ORYON server:', err);
  process.exit(1);
});
