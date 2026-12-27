import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI } from '@google/genai';
import { enrichArticles, extractVocabularyBank } from './src/lib/digestEngine.ts';
import { generateDigestPdf, type PdfExportPayload } from './src/lib/pdfGenerator.ts';
import type { RawArticle } from './src/types/digest.ts';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const ARTICLES_PATH = path.join(DATA_DIR, 'articles.json');
const STATE_PATH = path.join(DATA_DIR, 'state.json');

const FEEDS = ['opinion', 'home', 'latest-news', 'business'] as const;

const app = express();
app.use(express.json({ limit: '2mb' }));

const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function readRawArticles(): Record<string, RawArticle> {
  if (!fs.existsSync(ARTICLES_PATH)) return {};
  const raw = fs.readFileSync(ARTICLES_PATH, 'utf-8');
  return JSON.parse(raw) as Record<string, RawArticle>;
}

function writeRawArticles(data: Record<string, RawArticle>): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(ARTICLES_PATH, JSON.stringify(data), 'utf-8');
}

function readState(): { done?: string } {
  if (!fs.existsSync(STATE_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(STATE_PATH, 'utf-8')) as { done?: string };
  } catch {
    return {};
  }
}

function decodeXmlEntities(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)));
}

function stripTagsToParas(html: string): string[] {
  const cleaned = html
    .replace(/<(script|style|figure|iframe)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|h2|h3|li|div|br)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');
  return cleaned
    .split(/\n+/)
    .map((line) => decodeXmlEntities(line).replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 25);
}

function extractTag(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = xml.match(regex);
  return m ? decodeXmlEntities(m[1]).trim() : '';
}

function parseRssItems(xml: string): Array<{
  title: string;
  link: string;
  author: string;
  date: string;
  paras: string[];
}> {
  const items: Array<{
    title: string;
    link: string;
    author: string;
    date: string;
    paras: string[];
  }> = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];

  for (const block of itemMatches) {
    const title = extractTag(block, 'title').replace(/\s+/g, ' ').trim();
    const link = extractTag(block, 'link').trim();
    const rawAuthor = extractTag(block, 'author') || extractTag(block, 'dc:creator');
    const author = rawAuthor.replace(/.*\((.*)\)/, '$1').trim() || 'Dawn Staff';
    const pubDate = extractTag(block, 'pubDate');
    const parsedDate = pubDate ? new Date(pubDate) : new Date();
    const date = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString().slice(0, 10)
      : parsedDate.toISOString().slice(0, 10);

    const contentEncoded = extractTag(block, 'content:encoded');
    const description = extractTag(block, 'description');
    const paras = stripTagsToParas(contentEncoded || description);
    const wordCount = paras.join(' ').split(/\s+/).filter(Boolean).length;

    if (!title || !link || !link.startsWith('http') || wordCount < 120) continue;
    items.push({ title, link, author, date, paras });
  }
  return items;
}

function requireAi(res: Response): GoogleGenAI | null {
  if (!ai) {
    res.status(503).json({
      error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
    });
    return null;
  }
  return ai;
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  const raw = readRawArticles();
  const state = readState();
  const pdfFiles = fs.existsSync(DATA_DIR)
    ? fs.readdirSync(DATA_DIR).filter((f) => f.endsWith('.pdf')).sort().reverse()
    : [];

  res.json({
    ok: true,
    articleCount: Object.keys(raw).length,
    lastDigestDate: state.done ?? null,
    pdfCount: pdfFiles.length,
    aiConfigured: Boolean(ai),
    timestamp: new Date().toISOString(),
  });
});

// Enriched article corpus + vocabulary bank
app.get('/api/articles', (_req: Request, res: Response) => {
  try {
    const raw = readRawArticles();
    const articles = enrichArticles(raw);
    const vocabulary = extractVocabularyBank(articles, 60);
    const state = readState();
    const pdfs = fs.existsSync(DATA_DIR)
      ? fs
          .readdirSync(DATA_DIR)
          .filter((f) => f.endsWith('.pdf'))
          .sort()
          .reverse()
          .map((name) => {
            const stat = fs.statSync(path.join(DATA_DIR, name));
            return { name, sizeBytes: stat.size, modified: stat.mtime.toISOString() };
          })
      : [];

    res.json({ articles, vocabulary, state, pdfs });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load articles' });
  }
});

// Safe PDF archive download/view endpoint
app.get('/api/pdfs/:filename', (req: Request, res: Response) => {
  const requested = path.basename(String(req.params.filename || ''));
  if (!requested.endsWith('.pdf') || !/^CSS_Digest_[\w-]+\.pdf$/.test(requested)) {
    res.status(400).json({ error: 'Invalid PDF filename.' });
    return;
  }
  const fullPath = path.join(DATA_DIR, requested);
  if (!fullPath.startsWith(DATA_DIR) || !fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Archive PDF not found.' });
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${requested}"`);
  fs.createReadStream(fullPath).pipe(res);
});

// Real binary A4 Landscape PDF Digest download endpoint (works reliably inside iframes)
app.post('/api/export-pdf', async (req: Request, res: Response) => {
  const body = req.body as Partial<PdfExportPayload>;
  if (!Array.isArray(body.articles) || body.articles.length === 0) {
    res.status(400).json({ error: 'At least one article is required to build the PDF.' });
    return;
  }

  const safeArticles = body.articles.slice(0, 30);
  const safeVocab = Array.isArray(body.vocabulary) ? body.vocabulary.slice(0, 40) : [];
  const editionLabel =
    typeof body.editionLabel === 'string' && body.editionLabel.trim()
      ? body.editionLabel.trim().slice(0, 80)
      : `Week ending ${new Date().toISOString().slice(0, 10)}`;

  try {
    const pdfBuffer = await generateDigestPdf({
      editionLabel,
      includeToc: body.includeToc !== false,
      includeNotesBox: body.includeNotesBox !== false,
      includeVocab: body.includeVocab !== false,
      articles: safeArticles,
      vocabulary: safeVocab,
      paperCounts: body.paperCounts && typeof body.paperCounts === 'object' ? body.paperCounts : {},
    });

    const filename = `CSS_Digest_${new Date().toISOString().slice(0, 10)}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(pdfBuffer.length));
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate PDF document.',
    });
  }
});

// Live Dawn RSS fetch endpoint (upgrades digest.py fetch())
app.post('/api/fetch-feeds', async (_req: Request, res: Response) => {
  const raw = readRawArticles();
  let addedCount = 0;
  let updatedCount = 0;
  const feedLogs: { feed: string; status: 'ok' | 'error'; checked: number; message?: string }[] = [];

  for (const name of FEEDS) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(`https://www.dawn.com/feeds/${name}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (personal CSS study reader)' },
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok) {
        feedLogs.push({
          feed: name,
          status: 'error',
          checked: 0,
          message: `HTTP ${response.status}`,
        });
        continue;
      }

      const xml = await response.text();
      const items = parseRssItems(xml);

      for (const item of items) {
        const old = raw[item.link];
        if (!old) {
          addedCount += 1;
        } else {
          updatedCount += 1;
        }
        raw[item.link] = {
          ...(old?.used ? { used: old.used } : {}),
          ...(old?.notes ? { notes: old.notes } : {}),
          title: item.title,
          author: item.author,
          date: item.date,
          paras: item.paras,
          opinion: name === 'opinion' || Boolean(old?.opinion),
        };
      }

      feedLogs.push({ feed: name, status: 'ok', checked: items.length });
    } catch (err) {
      feedLogs.push({
        feed: name,
        status: 'error',
        checked: 0,
        message: err instanceof Error ? err.message : 'Feed unreachable',
      });
    }
  }

  const anySuccess = feedLogs.some((f) => f.status === 'ok');
  if (anySuccess) {
    writeRawArticles(raw);
  }

  const articles = enrichArticles(raw);
  const vocabulary = extractVocabularyBank(articles, 60);

  res.status(anySuccess ? 200 : 502).json({
    ok: anySuccess,
    addedCount,
    updatedCount,
    feedLogs,
    totalArticles: articles.length,
    articles: anySuccess ? articles : undefined,
    vocabulary: anySuccess ? vocabulary : undefined,
  });
});

// Gemini Exam Notes Generator (replaces legacy claude-haiku-5-5 call in digest.py)
app.post('/api/ai/notes', async (req: Request, res: Response) => {
  const client = requireAi(res);
  if (!client) return;

  const { title, author, topic, paras } = req.body as {
    title?: string;
    author?: string;
    topic?: string;
    paras?: string[];
  };
  if (!title || !Array.isArray(paras) || paras.length === 0) {
    res.status(400).json({ error: 'Article title and paragraphs are required.' });
    return;
  }

  try {
    const excerpt = paras.join('\n\n').slice(0, 12000);
    const interaction = await client.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are a senior CSS (Central Superior Services, Pakistan) exam mentor preparing crisp revision notes from Dawn articles. Be precise, analytical, neutral, and strictly grounded in the supplied article.',
      input: `Create exam preparation notes for the CSS paper "${topic || 'General Affairs'}".\nTitle: ${title}\nAuthor: ${author || 'Dawn Staff'}\n\nArticle:\n${excerpt}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Crisp summary in 45 words or fewer.' },
            arguments: {
              type: 'array',
              items: { type: 'string' },
              description: 'Exactly 3 analytical takeaways or arguments suitable for CSS essays.',
            },
            question: {
              type: 'string',
              description: 'One realistic CSS past-paper-style analytical exam question.',
            },
            words: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  meaning: { type: 'string' },
                },
                required: ['word', 'meaning'],
              },
              description: '4 high-utility vocabulary words from the article with concise contextual meanings.',
            },
          },
          required: ['summary', 'arguments', 'question', 'words'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
      summary: string;
      arguments: string[];
      question: string;
      words: { word: string; meaning: string }[];
    };

    res.json({
      notes: {
        summary: parsed.summary,
        arguments: parsed.arguments.slice(0, 4),
        question: parsed.question,
        words: parsed.words.slice(0, 4).map((w) => [w.word, w.meaning] as [string, string]),
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to generate exam notes via Gemini.',
    });
  }
});

// Gemini Article Comprehension Quiz Generator (5 MCQs grounded in article)
app.post('/api/ai/quiz', async (req: Request, res: Response) => {
  const client = requireAi(res);
  if (!client) return;

  const { url, title, topic, paras } = req.body as {
    url?: string;
    title?: string;
    topic?: string;
    paras?: string[];
  };
  if (!title || !Array.isArray(paras) || paras.length === 0) {
    res.status(400).json({ error: 'Article title and body text are required.' });
    return;
  }

  try {
    const excerpt = paras.join('\n\n').slice(0, 12000);
    const interaction = await client.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You create rigorous multiple-choice comprehension and CSS exam questions directly from Dawn newspaper articles. Never fabricate facts outside the article.',
      input: `Generate 5 MCQs testing factual comprehension, central argument, policy implication, and vocabulary from this ${topic || 'Current Affairs'} article.\nTitle: ${title}\n\nArticle:\n${excerpt}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Exactly 4 distinct plausible options.',
                  },
                  correctIndex: {
                    type: 'integer',
                    description: '0-based index (0 to 3) of the single correct option.',
                  },
                  explanation: { type: 'string' },
                  skill: {
                    type: 'string',
                    enum: ['Fact', 'Argument', 'Vocabulary', 'Policy'],
                  },
                },
                required: ['question', 'options', 'correctIndex', 'explanation', 'skill'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"questions":[]}') as {
      questions: {
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
        skill: 'Fact' | 'Argument' | 'Vocabulary' | 'Policy';
      }[];
    };

    res.json({
      quiz: {
        articleUrl: url || title,
        articleTitle: title,
        generatedAt: new Date().toISOString(),
        questions: parsed.questions.slice(0, 5).map((q, idx) => ({
          id: `q-${idx + 1}`,
          question: q.question,
          options: q.options.slice(0, 4),
          correctIndex: Math.min(Math.max(q.correctIndex, 0), 3),
          explanation: q.explanation,
          skill: q.skill,
        })),
      },
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to generate quiz via Gemini.',
    });
  }
});

// Gemini Essay Outline Generator
app.post('/api/ai/outline', async (req: Request, res: Response) => {
  const client = requireAi(res);
  if (!client) return;

  const { url, title, topic, paras } = req.body as {
    url?: string;
    title?: string;
    topic?: string;
    paras?: string[];
  };
  if (!title || !Array.isArray(paras) || paras.length === 0) {
    res.status(400).json({ error: 'Article content is required.' });
    return;
  }

  try {
    const excerpt = paras.join('\n\n').slice(0, 12000);
    const interaction = await client.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You design structured, high-scoring CSS English Essay outlines inspired by Dawn op-eds. Keep arguments crisp, balanced, and grounded.',
      input: `Build a CSS Essay outline derived from this ${topic || 'Current Affairs'} article.\nTitle: ${title}\n\nArticle:\n${excerpt}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            essayTitle: { type: 'string' },
            thesis: { type: 'string' },
            sections: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  heading: { type: 'string' },
                  points: { type: 'array', items: { type: 'string' } },
                  evidence: { type: 'string' },
                },
                required: ['heading', 'points', 'evidence'],
              },
              description: '4 ordered body pillars covering diagnosis, drivers, impact, and reforms.',
            },
            counterArgument: { type: 'string' },
            conclusionHook: { type: 'string' },
          },
          required: ['essayTitle', 'thesis', 'sections', 'counterArgument', 'conclusionHook'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as {
      essayTitle: string;
      thesis: string;
      sections: { heading: string; points: string[]; evidence: string }[];
      counterArgument: string;
      conclusionHook: string;
    };

    res.json({
      outline: {
        articleUrl: url || title,
        ...parsed,
        generatedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to generate essay outline via Gemini.',
    });
  }
});

// Contextual vocabulary definitions batch via Gemini
app.post('/api/ai/define', async (req: Request, res: Response) => {
  const client = requireAi(res);
  if (!client) return;

  const { entries } = req.body as {
    entries?: { word: string; contextSentence: string }[];
  };
  if (!Array.isArray(entries) || entries.length === 0) {
    res.status(400).json({ error: 'Vocabulary entries are required.' });
    return;
  }

  try {
    const sample = entries.slice(0, 12);
    const promptLines = sample
      .map((e, i) => `${i + 1}. "${e.word}" — Context: ${e.contextSentence}`)
      .join('\n');

    const interaction = await client.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'Provide concise dictionary-grade definitions (max 18 words each) tailored to formal journalistic CSS exam usage.',
      input: `Define each word strictly as used in its Dawn sentence:\n${promptLines}`,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            definitions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  word: { type: 'string' },
                  definition: { type: 'string' },
                },
                required: ['word', 'definition'],
              },
            },
          },
          required: ['definitions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"definitions":[]}') as {
      definitions: { word: string; definition: string }[];
    };
    res.json({ definitions: parsed.definitions });
  } catch (err) {
    res.status(502).json({
      error: err instanceof Error ? err.message : 'Failed to fetch contextual definitions.',
    });
  }
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: process.env.DISABLE_HMR === 'true' ? null : {},
      },
      appType: 'spa',
    });

    // Short-circuit Vite 8's client WebSocket transport in middlewareMode so
    // @vite/client never opens a failing ws:// connection behind the dev proxy.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          /async connect\s*\(handlers\)\s*\{/,
          'async connect(handlers) { return;',
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CSS Digest server listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
