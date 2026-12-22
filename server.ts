import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { registerSwiggyMcpRoutes } from './server/swiggyMcp.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

// CRITICAL: Nginx terminates TLS and forwards X-Forwarded-Proto: https.
// Required so Secure + SameSite=None OAuth cookies persist inside the preview iframe.
app.set('trust proxy', 1);
app.use(express.json({ limit: '25mb' }));

function getGeminiApiKey(): string | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return apiKey;
}

function getElevenLabsApiKey(): string | null {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey || apiKey === 'MY_ELEVENLABS_API_KEY') {
    return null;
  }
  return apiKey;
}

// Default Gemini client for text/document reasoning
const geminiApiKey = getGeminiApiKey();
const geminiAi = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

// Dedicated v1beta client for Gemini TTS (required by gemini-3.8-flash-tts / flash-lite-tts)
const audioAi = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function getGeminiClient(): GoogleGenAI | null {
  return geminiAi;
}

interface StudioVoicePreset {
  id: 'charon' | 'zephyr' | 'kore';
  label: string;
  description: string;
  geminiVoice: 'Charon' | 'Zephyr' | 'Kore';
  elevenLabsDefaultVoiceId: string;
  stylePrompt: string;
}

const STUDIO_VOICES: Record<StudioVoicePreset['id'], StudioVoicePreset> = {
  charon: {
    id: 'charon',
    label: 'Warm Documentary',
    description: 'Calm, grounded storyteller',
    geminiVoice: 'Charon',
    elevenLabsDefaultVoiceId: 'nPczCjzI2devNBz1zQrb',
    stylePrompt:
      'Warm, natural, unhurried documentary narrator speaking directly to one listener like a thoughtful founder presenting a film. Calm human pacing, gentle conversational pauses, subtle warmth, never robotic or overly excited.',
  },
  zephyr: {
    id: 'zephyr',
    label: 'Natural Editorial',
    description: 'Clear, engaging narrator',
    geminiVoice: 'Zephyr',
    elevenLabsDefaultVoiceId: 'EXAVITQu4vr4xnSDxMaL',
    stylePrompt:
      'Clear, articulate, warm human host explaining a food-technology design project. Conversational and composed, natural breath and cadence, authentic and grounded like an NPR or design-film voiceover.',
  },
  kore: {
    id: 'kore',
    label: 'Studio Narrator',
    description: 'Poised, intimate voiceover',
    geminiVoice: 'Kore',
    elevenLabsDefaultVoiceId: 'JBFqnCBsd6RMkjVDRZzb',
    stylePrompt:
      'Poised, calm, intimate studio voiceover narrator for a luxury product presentation. Measured cadence, crisp articulation without sounding stiff, genuine human nuance.',
  },
};

interface CachedNarration {
  buffer: Buffer;
  mimeType: string;
  provider: 'elevenlabs' | 'gemini-tts';
  model: string;
  voice: string;
}

const MAX_CACHE_ENTRIES = 64;
const narrationCache = new Map<string, CachedNarration>();
const inFlightNarrations = new Map<string, Promise<CachedNarration>>();
const NARRATION_CACHE_DIR = path.resolve(__dirname, '.narration-cache');
const modelCooldownUntil = new Map<string, number>();

function safeCacheFileBase(cacheKey: string): string {
  return crypto.createHash('sha256').update(cacheKey).digest('hex').slice(0, 32);
}

async function readDiskCache(cacheKey: string): Promise<CachedNarration | null> {
  try {
    const base = safeCacheFileBase(cacheKey);
    const metaPath = path.join(NARRATION_CACHE_DIR, `${base}.json`);
    const metaRaw = await fs.readFile(metaPath, 'utf8');
    const meta = JSON.parse(metaRaw) as {
      ext: string;
      mimeType: string;
      provider: 'elevenlabs' | 'gemini-tts';
      model: string;
      voice: string;
    };
    const audioPath = path.join(NARRATION_CACHE_DIR, `${base}.${meta.ext}`);
    const buffer = await fs.readFile(audioPath);
    if (!buffer.length) return null;
    return {
      buffer,
      mimeType: meta.mimeType,
      provider: meta.provider,
      model: meta.model,
      voice: meta.voice,
    };
  } catch {
    return null;
  }
}

async function writeDiskCache(cacheKey: string, entry: CachedNarration): Promise<void> {
  try {
    await fs.mkdir(NARRATION_CACHE_DIR, { recursive: true });
    const base = safeCacheFileBase(cacheKey);
    const ext = entry.mimeType === 'audio/mpeg' ? 'mp3' : 'wav';
    await fs.writeFile(path.join(NARRATION_CACHE_DIR, `${base}.${ext}`), entry.buffer);
    await fs.writeFile(
      path.join(NARRATION_CACHE_DIR, `${base}.json`),
      JSON.stringify({
        ext,
        mimeType: entry.mimeType,
        provider: entry.provider,
        model: entry.model,
        voice: entry.voice,
      }),
      'utf8'
    );
  } catch {
    // Non-fatal if filesystem is read-only
  }
}

function parseRetryMs(message: string): number {
  // Handle messages like "Please retry in 20h42m57s" or "retry in 45s"
  const match = message.match(/retry in\s+(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?/i);
  if (match && (match[1] || match[2] || match[3])) {
    const hours = Number(match[1] || 0);
    const mins = Number(match[2] || 0);
    const secs = Number(match[3] || 0);
    const totalMs = (hours * 3600 + mins * 60 + secs) * 1000;
    if (totalMs > 0) return Math.min(totalMs, 24 * 60 * 60 * 1000);
  }
  return 15 * 60 * 1000;
}

function isModelCoolingDown(model: string): boolean {
  const until = modelCooldownUntil.get(model);
  if (!until) return false;
  if (Date.now() >= until) {
    modelCooldownUntil.delete(model);
    return false;
  }
  return true;
}

function recordModelRateLimit(model: string, errMessage: string): void {
  const retryMs = parseRetryMs(errMessage);
  modelCooldownUntil.set(model, Date.now() + retryMs);
}

function setCachedNarration(key: string, value: CachedNarration) {
  if (narrationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = narrationCache.keys().next().value;
    if (oldestKey) narrationCache.delete(oldestKey);
  }
  narrationCache.set(key, value);
}

const ALLOWED_UPLOAD_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.ms-excel',
  'application/vnd.ms-powerpoint',
  'text/plain',
  'text/csv',
  'application/json',
]);

function extractErrorMessage(err: unknown): { status: number; message: string; code?: string } {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: number; message?: string; code?: string };
    const msg = anyErr.message || String(err);
    if (
      anyErr.code === 'QUOTA_EXHAUSTED' ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('Rate limit exceeded') ||
      anyErr.status === 429
    ) {
      return {
        status: 429,
        code: 'QUOTA_EXHAUSTED',
        message: 'Studio voice daily quota reached. Switched to browser voice playback.',
      };
    }
    if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') || anyErr.status === 403) {
      return {
        status: 403,
        message: 'Invalid or unauthorized API key. Please verify your secrets in Settings > Secrets.',
      };
    }
    return { status: anyErr.status && anyErr.status >= 400 && anyErr.status < 600 ? anyErr.status : 500, message: msg };
  }
  return { status: 500, message: String(err) };
}

app.get('/api/health', (_req, res) => {
  const hasGemini = Boolean(getGeminiApiKey());
  const hasElevenLabs = Boolean(getElevenLabsApiKey());
  res.json({
    ok: true,
    geminiConfigured: hasGemini,
    model: 'gemini-helium',
    elevenLabsConfigured: hasElevenLabs,
    studioTtsConfigured: hasElevenLabs || hasGemini,
    ttsProvider: hasElevenLabs ? 'elevenlabs' : hasGemini ? 'gemini-tts' : 'none',
    ttsModel: hasElevenLabs ? 'eleven_multilingual_v2' : 'gemini-3.8-flash-tts',
    swiggyMcpEndpoints: [
      'https://mcp.swiggy.com/food',
      'https://mcp.swiggy.com/im',
      'https://mcp.swiggy.com/dineout',
    ],
  });
});

// Mount Swiggy Builders Club MCP OAuth 2.1 + PKCE and read-only proxy routes
registerSwiggyMcpRoutes(app);

async function synthesizeGeminiNarration(
  text: string,
  preset: StudioVoicePreset
): Promise<CachedNarration> {
  const modelsToTry = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts'];
  const availableModels = modelsToTry.filter((m) => !isModelCoolingDown(m));

  if (!availableModels.length) {
    const quotaErr = new Error('Studio voice daily quota reached.') as Error & {
      status?: number;
      code?: string;
    };
    quotaErr.status = 429;
    quotaErr.code = 'QUOTA_EXHAUSTED';
    throw quotaErr;
  }

  let lastError: unknown;

  for (const ttsModel of availableModels) {
    try {
      const interaction = await audioAi!.interactions.create({
        model: ttsModel,
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: preset.stylePrompt,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'en-US',
              voice: preset.geminiVoice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (audio?.data) {
        return {
          buffer: Buffer.from(audio.data, 'base64'),
          mimeType: 'audio/wav',
          provider: 'gemini-tts',
          model: ttsModel,
          voice: preset.id,
        };
      }
    } catch (err) {
      lastError = err;
      const errMsg = err instanceof Error ? err.message : String(err);
      const anyErr = err as { status?: number };
      if (
        anyErr?.status === 429 ||
        errMsg.includes('RESOURCE_EXHAUSTED') ||
        errMsg.includes('Rate limit exceeded')
      ) {
        recordModelRateLimit(ttsModel, errMsg);
        console.warn(`TTS model ${ttsModel} hit rate limit; cooling down.`);
      } else {
        console.warn(`TTS model ${ttsModel} failed, trying fallback if available:`, errMsg);
      }
    }
  }

  throw lastError || new Error('Studio voice model returned no audio output.');
}

// Studio-quality human voice narration via ElevenLabs (if ELEVENLABS_API_KEY is set) or Gemini 3.8 Flash TTS
app.post('/api/narrate', async (req, res) => {
  const { text, voice } = req.body ?? {};
  if (typeof text !== 'string' || !text.trim()) {
    res.status(400).json({ error: 'Narration text is required.' });
    return;
  }

  const cleanedText = text.trim();
  if (cleanedText.length > 2500) {
    res.status(400).json({ error: 'Narration text must be under 2,500 characters.' });
    return;
  }

  const voiceKey: StudioVoicePreset['id'] =
    voice === 'zephyr' || voice === 'kore' || voice === 'charon' ? voice : 'charon';
  const preset = STUDIO_VOICES[voiceKey];

  const elevenApiKey = getElevenLabsApiKey();
  const provider: 'elevenlabs' | 'gemini-tts' | 'none' = elevenApiKey
    ? 'elevenlabs'
    : audioAi
    ? 'gemini-tts'
    : 'none';

  if (provider === 'none') {
    res.status(503).json({
      error: 'No studio voice key is configured on the server. Add ELEVENLABS_API_KEY or GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const textHash = crypto.createHash('sha256').update(cleanedText).digest('hex').slice(0, 24);
  const envElevenVoice = process.env.ELEVENLABS_VOICE_ID?.trim();
  const cacheKey = `${provider}:${voiceKey}:${provider === 'elevenlabs' ? envElevenVoice || preset.elevenLabsDefaultVoiceId : preset.geminiVoice}:${textHash}`;

  const sendAudio = (entry: CachedNarration, cacheStatus: 'hit' | 'disk' | 'miss' | 'shared') => {
    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.setHeader('X-TTS-Provider', entry.provider);
    res.setHeader('X-TTS-Model', entry.model);
    res.setHeader('X-TTS-Voice', entry.voice);
    res.setHeader('X-TTS-Cache', cacheStatus);
    res.send(entry.buffer);
  };

  const cached = narrationCache.get(cacheKey);
  if (cached) {
    sendAudio(cached, 'hit');
    return;
  }

  const diskCached = await readDiskCache(cacheKey);
  if (diskCached) {
    setCachedNarration(cacheKey, diskCached);
    sendAudio(diskCached, 'disk');
    return;
  }

  const pending = inFlightNarrations.get(cacheKey);
  if (pending) {
    try {
      const entry = await pending;
      sendAudio(entry, 'shared');
    } catch (err) {
      const parsed = extractErrorMessage(err);
      res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
    }
    return;
  }

  const job = (async (): Promise<CachedNarration> => {
    if (provider === 'elevenlabs' && elevenApiKey) {
      const targetVoiceId = envElevenVoice || preset.elevenLabsDefaultVoiceId;
      const response = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(targetVoiceId)}`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': elevenApiKey,
            'Content-Type': 'application/json',
            Accept: 'audio/mpeg',
          },
          body: JSON.stringify({
            text: cleanedText,
            model_id: 'eleven_multilingual_v2',
            voice_settings: {
              stability: 0.44,
              similarity_boost: 0.78,
              style: 0.28,
              use_speaker_boost: true,
            },
          }),
        }
      );

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        const msg =
          response.status === 401
            ? 'ElevenLabs API key was rejected. Check ELEVENLABS_API_KEY in Settings > Secrets.'
            : `ElevenLabs synthesis failed (${response.status}): ${errBody.slice(0, 240)}`;
        const err = new Error(msg) as Error & { status?: number };
        err.status = response.status === 401 ? 401 : 502;
        throw err;
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      if (!buffer.length) {
        throw new Error('ElevenLabs returned empty audio.');
      }

      return {
        buffer,
        mimeType: 'audio/mpeg',
        provider: 'elevenlabs',
        model: 'eleven_multilingual_v2',
        voice: preset.id,
      };
    }

    return synthesizeGeminiNarration(cleanedText, preset);
  })();

  inFlightNarrations.set(cacheKey, job);

  try {
    const entry = await job;
    setCachedNarration(cacheKey, entry);
    void writeDiskCache(cacheKey, entry);
    sendAudio(entry, 'miss');
  } catch (err) {
    const parsed = extractErrorMessage(err);
    if (parsed.status !== 429) {
      console.error('Studio narration error:', parsed.message);
    }
    res.status(parsed.status).json({ error: parsed.message, code: parsed.code });
  } finally {
    inFlightNarrations.delete(cacheKey);
  }
});

// High-reasoning demand cluster analysis powered by gemini-helium (free-tier compatible)
app.post('/api/analyze-demand', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { question, clustersSummary, experimentsSummary, evidenceCount, liveSwiggyContext } = req.body ?? {};
  if (typeof question !== 'string' || !question.trim()) {
    res.status(400).json({ error: 'Please provide an analysis question.' });
    return;
  }
  if (question.length > 2000) {
    res.status(400).json({ error: 'Question must be under 2,000 characters.' });
    return;
  }

  const sanitizedSwiggySnapshot =
    typeof liveSwiggyContext === 'string' && liveSwiggyContext.trim()
      ? liveSwiggyContext.trim().slice(0, 6000)
      : null;

  try {
    const context = JSON.stringify(
      {
        clusters: Array.isArray(clustersSummary) ? clustersSummary.slice(0, 20) : [],
        experiments: Array.isArray(experimentsSummary) ? experimentsSummary.slice(0, 12) : [],
        manualEvidenceRecords: typeof evidenceCount === 'number' ? evidenceCount : 0,
        liveSwiggyMcpSnapshot: sanitizedSwiggySnapshot,
        note: sanitizedSwiggySnapshot
          ? 'Seed clusters and experiment metrics are SYNTHETIC DEMO DATA. The liveSwiggyMcpSnapshot field contains a real read-only output fetched from Swiggy MCP in this session; keep the two strictly separated.'
          : 'All seed clusters and experiment metrics are SYNTHETIC DEMO DATA, not live Swiggy orders or verified student research.',
      },
      null,
      2
    );

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a rigorous food-tech product strategist analyzing Campus Menu Lab (a DIT University pilot concept). Always distinguish between synthetic demo signals, stated preferences, verified transactions, and any optional live Swiggy MCP snapshot. Never invent live Swiggy listings or order numbers. Provide structured, concise, concrete recommendations with clear caveats.',
      input: `Current workspace snapshot:\n${context}\n\nUser question:\n${question.trim()}`,
      generation_config: {
        thinking_level: 'high',
      },
      store: false,
    });

    const text = interaction.output_text || 'No analysis text was returned.';
    res.json({
      analysis: text,
      model: 'gemini-helium',
      thinkingLevel: 'high',
      usedLiveSwiggyMcp: Boolean(sanitizedSwiggySnapshot),
      caveat: sanitizedSwiggySnapshot
        ? 'Combines synthetic workspace demand clusters with a user-fetched Live Swiggy MCP snapshot. Verify restaurant capacity and actual student willingness before launching.'
        : 'Generated using synthetic workspace data. Validate recommendations with real student and restaurant research before committing inventory.',
    });
  } catch (err) {
    const parsed = extractErrorMessage(err);
    console.error('Demand analysis error:', parsed.message);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

// Document & file analysis powered by gemini-helium via Interactions API
app.post('/api/analyze-document', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { fileName, mimeType, base64Data, question } = req.body ?? {};
  if (typeof fileName !== 'string' || typeof mimeType !== 'string' || typeof base64Data !== 'string') {
    res.status(400).json({ error: 'Missing file payload (fileName, mimeType, base64Data).' });
    return;
  }
  if (!ALLOWED_UPLOAD_MIME_TYPES.has(mimeType)) {
    res.status(400).json({
      error: `Unsupported file type (${mimeType}). Upload PDF (.pdf), Word (.docx), Excel (.xlsx), PowerPoint (.pptx), CSV (.csv), JSON (.json), or text (.txt).`,
    });
    return;
  }
  if (base64Data.length > 20 * 1024 * 1024) {
    res.status(400).json({ error: 'File is too large for inline analysis (limit ~15 MB).' });
    return;
  }

  const userPrompt =
    typeof question === 'string' && question.trim()
      ? question.trim().slice(0, 1500)
      : 'Summarize the key points, extract any structured data (dishes, prices, zones, survey counts, quotes, or experiment notes), and highlight limitations or open questions relevant to a campus food menu pilot.';

  try {
    const isTextLike = mimeType === 'text/plain' || mimeType === 'text/csv' || mimeType === 'application/json';
    const contentBlocks = isTextLike
      ? [
          {
            type: 'text' as const,
            text: `File: ${fileName}\n\n${Buffer.from(base64Data, 'base64').toString('utf8').slice(0, 120000)}\n\nTask: ${userPrompt}`,
          },
        ]
      : [
          {
            type: 'document' as const,
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text' as const,
            text: `File: ${fileName}\n\nTask: ${userPrompt}`,
          },
        ];

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You analyze uploaded campus food research documents, menus, spreadsheets, and slide decks for Campus Menu Lab. Return a clean, accurate JSON object grounded strictly in the attached file. Never invent statistics, quotes, or facts absent from the document.',
      input: contentBlocks,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Concise 2-4 sentence executive summary grounded in the file.' },
            keyPoints: {
              type: 'array',
              items: { type: 'string' },
              description: '3 to 6 concrete findings directly supported by the file.',
            },
            extractedItems: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  value: { type: 'string' },
                },
                required: ['label', 'value'],
              },
              description: 'Structured facts such as dishes, price points, sample sizes, dates, or zones.',
            },
            answer: { type: 'string', description: 'Direct answer to the user question grounded in the file.' },
            limitations: { type: 'string', description: 'Notable gaps, missing evidence, or caveats in the file.' },
          },
          required: ['summary', 'keyPoints', 'extractedItems', 'answer', 'limitations'],
        },
      },
      store: false,
    });

    const raw = interaction.output_text?.trim() || '{}';
    const parsed = JSON.parse(raw);
    res.json({
      fileName,
      mimeType,
      model: 'gemini-helium',
      result: parsed,
    });
  } catch (err) {
    const parsed = extractErrorMessage(err);
    console.error('Document analysis error:', parsed.message);
    res.status(parsed.status).json({ error: parsed.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Campus Menu Lab server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
