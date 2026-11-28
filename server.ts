import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const GARMENT_NAMES_EN: Record<string, string> = {
  tshirt: 'T-Shirt (تيشيرت)',
  shirt: 'Button-down Shirt (قميص)',
  hoodie: 'Hoodie / Sweatshirt (هودي)',
  jacket: 'Jacket / Coat (جاكيت)',
  pants: 'Pants / Trousers (بنطلون)',
  dress: 'Dress (فستان)',
};

const sizeChartSchema = {
  type: Type.OBJECT,
  properties: {
    detectedUnit: {
      type: Type.STRING,
      description: 'The original measurement unit found in the chart: "cm", "inch", or "unknown".',
    },
    measurementBasis: {
      type: Type.STRING,
      description:
        'Whether the chart represents "garment" (Product Measurements / مقاسات القطعة) or "body" (Body Measurements / مقاسات الجسم). Default to "garment" if unclear for flat-lay/Shein-style product charts.',
    },
    wasHalfMeasure: {
      type: Type.BOOLEAN,
      description:
        'True if the source chart listed flat-lay half-widths (e.g. chest width 52cm) and you doubled them into full circumference (104cm).',
    },
    notes: {
      type: Type.STRING,
      description:
        'Short helpful note in Arabic explaining any automatic conversion (e.g., converting inches to cm, averaging ranges like 96-100 to 98, or doubling flat chest width). Empty string if none.',
    },
    rows: {
      type: Type.ARRAY,
      description: 'Extracted size rows ordered from smallest to largest.',
      items: {
        type: Type.OBJECT,
        properties: {
          size: {
            type: Type.STRING,
            description: 'Size label such as XS, S, M, L, XL, 2XL, 3XL, 30, 32, 38, 40, etc.',
          },
          chest: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Full chest/bust circumference in cm (convert inches * 2.54; double flat width if clearly half-width). Null if not present.',
          },
          waist: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Full waist circumference in cm. If a range (e.g. 76-82), use the midpoint (79). Null if not present.',
          },
          hips: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Full hip circumference in cm. Null if not present.',
          },
          shoulder: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Shoulder width from seam to seam in cm. Null if not present.',
          },
          sleeve: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Sleeve length in cm. Null if not present.',
          },
          length: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Total garment length (or outseam length for pants) in cm. Null if not present.',
          },
          inseam: {
            type: Type.NUMBER,
            nullable: true,
            description: 'Pants inseam length in cm. Null if not present.',
          },
        },
        required: ['size'],
      },
    },
  },
  required: ['detectedUnit', 'measurementBasis', 'wasHalfMeasure', 'notes', 'rows'],
};

function buildExtractionPrompt(garmentType: string, isTextMode: boolean): string {
  const garmentDesc = GARMENT_NAMES_EN[garmentType] || garmentType;
  return [
    `You are an expert apparel size-chart parser extracting structured measurements for a ${garmentDesc}.`,
    isTextMode
      ? 'Read the pasted size chart text carefully (it may be in Arabic, English, Turkish, or mixed).'
      : 'Read the uploaded size chart screenshot carefully (it may be in Arabic, English, Turkish, or mixed, e.g., Shein, Zara, H&M, Trendyol, LC Waikiki).',
    'Rules:',
    '1. Extract EVERY size row (e.g., XS, S, M, L, XL, XXL, 2XL, 3XL, or numeric sizes like 28, 30, 32, 36, 38, 40).',
    '2. Convert ALL values strictly to centimeters (cm), rounded to 1 decimal place:',
    '   - If the chart is in inches (in / "), multiply every value by 2.54 and set detectedUnit to "inch".',
    '   - If the chart shows both CM and INCH, use the CM values and set detectedUnit to "cm".',
    '3. If a measurement is given as a range (e.g., "96-100" or "72 - 78"), calculate and output the midpoint (e.g., 98 or 75) and mention it briefly in Arabic in "notes".',
    '4. Chest / Bust / Waist / Hips MUST be full circumference in cm:',
    '   - If a chart clearly lists flat-lay HALF width (for example, adult M chest listed as 48-58 cm or waist 36-44 cm for an adult garment), double it to full circumference and set wasHalfMeasure = true and mention it in Arabic in "notes".',
    '   - Shoulder width, sleeve length, total length, and inseam are NOT doubled.',
    '5. Determine measurementBasis:',
    '   - Set "garment" if the chart says Product Measurements / مقاسات المنتج / قياسات القطعة / garment dimensions.',
    '   - Set "body" if the chart says Body Measurements / مقاسات الجسم / Fits chest / Body size.',
    '   - Default to "garment" when ambiguous for e-commerce product charts like Shein.',
    '6. Set any unavailable column to null. Do NOT invent measurements that are not in the chart.',
    '7. Keep "notes" concise and written in natural Arabic (empty string if nothing special to report).',
  ].join('\n');
}

function sanitizeNumber(val: unknown): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0 || val > 300) {
    return null;
  }
  return Math.round(val * 10) / 10;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/extract-size-chart', async (req: Request, res: Response) => {
    try {
      const { mode, imageBase64, mimeType, rawText, garmentType } = req.body as {
        mode?: 'image' | 'text';
        imageBase64?: string;
        mimeType?: string;
        rawText?: string;
        garmentType?: string;
      };

      const safeGarment = typeof garmentType === 'string' ? garmentType : 'shirt';

      if (mode === 'image') {
        if (!imageBase64 || typeof imageBase64 !== 'string') {
          res.status(400).json({ error: 'يرجى رفع صورة واضحة لجدول المقاسات أولاً.' });
          return;
        }
      } else if (mode === 'text') {
        if (!rawText || typeof rawText !== 'string' || rawText.trim().length < 5) {
          res.status(400).json({ error: 'يرجى لصق نص جدول المقاسات أولاً.' });
          return;
        }
      } else {
        res.status(400).json({ error: 'طريقة الإدخال غير صالحة.' });
        return;
      }

      const ai = getGeminiClient();
      const prompt = buildExtractionPrompt(safeGarment, mode === 'text');

      const contents =
        mode === 'image'
          ? {
              parts: [
                {
                  inlineData: {
                    mimeType: typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/png',
                    data: imageBase64!,
                  },
                },
                { text: prompt },
              ],
            }
          : `${prompt}\n\nHere is the pasted size chart text:\n"""\n${rawText!.slice(0, 12000)}\n"""`;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          responseMimeType: 'application/json',
          responseSchema: sizeChartSchema,
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        res.status(422).json({ error: 'لم نتمكن من قراءة جدول المقاسات. جرّب صورة أوضح أو أدخل الأرقام يدوياً.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        detectedUnit?: string;
        measurementBasis?: string;
        wasHalfMeasure?: boolean;
        notes?: string;
        rows?: Array<Record<string, unknown>>;
      };

      const cleanedRows = Array.isArray(parsed.rows)
        ? parsed.rows
            .filter((r) => typeof r?.size === 'string' && r.size.trim().length > 0)
            .map((r, idx) => ({
              id: `row_${Date.now()}_${idx}`,
              size: String(r.size).trim(),
              chest: sanitizeNumber(r.chest),
              waist: sanitizeNumber(r.waist),
              hips: sanitizeNumber(r.hips),
              shoulder: sanitizeNumber(r.shoulder),
              sleeve: sanitizeNumber(r.sleeve),
              length: sanitizeNumber(r.length),
              inseam: sanitizeNumber(r.inseam),
            }))
        : [];

      if (cleanedRows.length === 0) {
        res.status(422).json({
          error: 'لم يتم العثور على صفوف مقاسات واضحة في الصورة. تأكد من ظهور جدول المقاسات بالكامل أو أدخل المقاسات يدوياً.',
        });
        return;
      }

      res.json({
        detectedUnit: parsed.detectedUnit === 'inch' ? 'inch' : parsed.detectedUnit === 'cm' ? 'cm' : 'unknown',
        measurementBasis: parsed.measurementBasis === 'body' ? 'body' : 'garment',
        wasHalfMeasure: Boolean(parsed.wasHalfMeasure),
        notes: typeof parsed.notes === 'string' ? parsed.notes.trim() : '',
        rows: cleanedRows,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Size chart extraction error:', msg);

      if (msg === 'MISSING_API_KEY') {
        res.status(503).json({
          error: 'خدمة قراءة الصور بالذكاء الاصطناعي غير مفعلة حالياً لعدم توفر المفتاح في إعدادات البيئة. يمكنك استخدام الإدخال اليدوي.',
        });
        return;
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'تم تجاوز حد الطلبات مؤقتاً. انتظر قليلاً ثم أعد المحاولة، أو استخدم الإدخال اليدوي.',
        });
        return;
      }
      if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
        res.status(403).json({
          error: 'تعذر الاتصال بخدمة الذكاء الاصطناعي. يرجى التحقق من إعدادات المفتاح في Settings > Secrets.',
        });
        return;
      }

      res.status(500).json({
        error: 'حدث خطأ أثناء قراءة الجدول. تأكد من وضوح الصورة وأعد المحاولة أو أدخل المقاسات يدوياً.',
      });
    }
  });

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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maqasi server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
