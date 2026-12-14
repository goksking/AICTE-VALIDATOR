import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  evaluateAICTERules,
  extractEntitiesFromRawText,
  createEmptyEntities,
  ExtractedEntities,
  ProgrammeType,
} from './src/engine/aicte-validator.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize Gemini client if API key is present
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;
if (apiKey) {
  ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    engine: 'AICTE Application Validation Engine - SIH26261',
    hasGemini: !!apiKey,
  });
});

/**
 * /api/validate endpoint
 * Accepts:
 * {
 *   rawText?: string;
 *   ex?: ExtractedEntities;
 *   prog?: ProgrammeType;
 *   useLLM?: boolean;
 * }
 * Returns exact schema:
 * {
 *   "score": number,
 *   "checks": [...],
 *   "ex": {...}
 * }
 */
app.post('/api/validate', async (req, res) => {
  try {
    const { rawText, ex, prog, useLLM } = req.body || {};

    let extracted: ExtractedEntities;

    if (ex && typeof ex === 'object' && Object.keys(ex).length > 0) {
      extracted = ex;
    } else if (rawText && typeof rawText === 'string' && rawText.trim()) {
      if (useLLM && ai) {
        try {
          extracted = await extractWithGemini(ai, rawText);
        } catch (llmErr) {
          console.warn('Gemini extraction failed, falling back to local extractor:', llmErr);
          extracted = extractEntitiesFromRawText(rawText);
        }
      } else {
        extracted = extractEntitiesFromRawText(rawText);
      }
    } else {
      extracted = createEmptyEntities();
    }

    const validationResult = evaluateAICTERules(extracted, prog);
    return res.json(validationResult);
  } catch (error: any) {
    console.error('Validation error:', error);
    // Even on error, maintain schema format
    const emptyResult = evaluateAICTERules(createEmptyEntities());
    return res.status(500).json({
      error: error.message || 'Internal processing error',
      ...emptyResult,
    });
  }
});

/**
 * /api/extract endpoint
 * Performs zero-shot entity extraction only
 */
app.post('/api/extract', async (req, res) => {
  try {
    const { rawText, useLLM } = req.body || {};
    if (!rawText || typeof rawText !== 'string') {
      return res.json(createEmptyEntities());
    }

    if (useLLM && ai) {
      try {
        const extracted = await extractWithGemini(ai, rawText);
        return res.json(extracted);
      } catch (err) {
        console.warn('Gemini extraction failed, using fallback:', err);
      }
    }

    const extracted = extractEntitiesFromRawText(rawText);
    return res.json(extracted);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

async function extractWithGemini(gemini: GoogleGenAI, rawText: string): Promise<ExtractedEntities> {
  const prompt = `You are an expert AICTE document scrutiny AI. Extract the entities from the provided raw text for the 9 institutional documents:
1. soc_reg (Society Registration)
2. land_doc (Land Document / Title Deed)
3. bldg_plan (Building Plan Approval)
4. fire_cert (Fire Safety Certificate)
5. affil_let (University Affiliation Letter)
6. fac_list (Faculty Cadre List)
7. infra_stmt (Infrastructure & IT assets statement)
8. audit_fin (Audited Financial Statements)
9. app_aff (Application Affidavit)

For each document, extract:
- inst: Institution name (string or null)
- trust: Sponsoring Trust/Society name (string or null)
- prog: Programme name (Engineering, MBA, or Polytechnic)
- intake: Total student intake capacity (number, 0 if missing)
- fac: Total regular faculty count (number, 0 if missing)
- sqm: Total built-up area in square meters (number, 0 if missing)
- pc: Total number of desktop PCs/computers (number, 0 if missing)
- validTo: Fire/safety certificate valid till date (string or null)
- surp: Net surplus from audited financials (number, 0 if missing)
- income: Gross income from audited financials (number, 0 if missing)
- expenditure: Total expenditure from audited financials (number, 0 if missing)

Document Raw Text:
"""
${rawText.slice(0, 30000)}
"""

Return ONLY a valid JSON object matching this structure:
{
  "soc_reg": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0},
  "land_doc": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0},
  "bldg_plan": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0},
  "fire_cert": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0},
  "affil_let": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0},
  "fac_list": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0},
  "infra_stmt": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0},
  "audit_fin": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0, "income": 0, "expenditure": 0},
  "app_aff": {"inst": null, "trust": null, "prog": "Engineering", "intake": 0, "fac": 0, "sqm": 0, "pc": 0, "validTo": null, "surp": 0}
}`;

  const response = await gemini.models.generateContent({
    model: 'gemini-3.8-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      temperature: 0.1,
    },
  });

  const text = response.text || '{}';
  const parsed = JSON.parse(text);
  const fallback = extractEntitiesFromRawText(rawText);

  // Merge with fallback to ensure no nullish fields missing
  const result: any = {};
  const docKeys = [
    'soc_reg',
    'land_doc',
    'bldg_plan',
    'fire_cert',
    'affil_let',
    'fac_list',
    'infra_stmt',
    'audit_fin',
    'app_aff',
  ];

  for (const k of docKeys) {
    const rawDoc = parsed[k] || {};
    const fallbackDoc = (fallback as any)[k] || {};
    result[k] = {
      inst: rawDoc.inst || fallbackDoc.inst || null,
      trust: rawDoc.trust || fallbackDoc.trust || null,
      prog: rawDoc.prog || fallbackDoc.prog || null,
      intake: typeof rawDoc.intake === 'number' && rawDoc.intake > 0 ? rawDoc.intake : (fallbackDoc.intake || 0),
      fac: typeof rawDoc.fac === 'number' && rawDoc.fac > 0 ? rawDoc.fac : (fallbackDoc.fac || 0),
      sqm: typeof rawDoc.sqm === 'number' && rawDoc.sqm > 0 ? rawDoc.sqm : (fallbackDoc.sqm || 0),
      pc: typeof rawDoc.pc === 'number' && rawDoc.pc > 0 ? rawDoc.pc : (fallbackDoc.pc || 0),
      validTo: rawDoc.validTo || fallbackDoc.validTo || null,
      surp: typeof rawDoc.surp === 'number' ? rawDoc.surp : (fallbackDoc.surp || 0),
      income: typeof rawDoc.income === 'number' ? rawDoc.income : fallbackDoc.income,
      expenditure: typeof rawDoc.expenditure === 'number' ? rawDoc.expenditure : fallbackDoc.expenditure,
    };
  }

  return result as ExtractedEntities;
}

// Setup Vite middleware in dev or static files in production
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`AICTE Validation Engine server running at http://0.0.0.0:${port}`);
  });
}

startServer();
