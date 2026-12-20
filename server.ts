import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '25mb' }));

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

function extractErrorMessage(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: number; message?: string };
    const msg = anyErr.message || String(err);
    if (msg.includes('RESOURCE_EXHAUSTED') || anyErr.status === 429) {
      return {
        status: 429,
        message: 'Gemini API quota reached. Please check billing or quota limits in Settings > Secrets.',
      };
    }
    if (msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID') || anyErr.status === 403) {
      return {
        status: 403,
        message: 'Invalid or unauthorized Gemini API key. Please verify GEMINI_API_KEY in Settings > Secrets.',
      };
    }
    return { status: anyErr.status && anyErr.status >= 400 && anyErr.status < 600 ? anyErr.status : 500, message: msg };
  }
  return { status: 500, message: String(err) };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    model: 'gemini-helium',
  });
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

  const { question, clustersSummary, experimentsSummary, evidenceCount } = req.body ?? {};
  if (typeof question !== 'string' || !question.trim()) {
    res.status(400).json({ error: 'Please provide an analysis question.' });
    return;
  }
  if (question.length > 2000) {
    res.status(400).json({ error: 'Question must be under 2,000 characters.' });
    return;
  }

  try {
    const context = JSON.stringify(
      {
        clusters: Array.isArray(clustersSummary) ? clustersSummary.slice(0, 20) : [],
        experiments: Array.isArray(experimentsSummary) ? experimentsSummary.slice(0, 12) : [],
        manualEvidenceRecords: typeof evidenceCount === 'number' ? evidenceCount : 0,
        note: 'All seed clusters and experiment metrics are SYNTHETIC DEMO DATA, not live Swiggy orders or verified student research.',
      },
      null,
      2
    );

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'You are a rigorous food-tech product strategist analyzing Campus Menu Lab (a DIT University pilot concept). Always distinguish between synthetic demo signals, stated preferences, and verified transactions. Never claim real Swiggy data exists. Provide structured, concise, concrete recommendations with clear caveats.',
      input: `Current workspace snapshot (synthetic demo data):\n${context}\n\nUser question:\n${question.trim()}`,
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
      caveat: 'Generated using synthetic workspace data. Validate recommendations with real student and restaurant research before committing inventory.',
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
