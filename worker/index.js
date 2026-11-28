/**
 * SizeFit AI proxy as a Cloudflare Worker.
 *
 * Same behaviour as server.ts (Express), adapted to the Workers runtime:
 * - GET  /api/health             -> { ok: true }
 * - POST /api/extract-size-chart -> Gemini reads a size-chart screenshot
 *   (or pasted text) and returns structured size rows as JSON.
 *
 * Requires the secret GEMINI_API_KEY (set with `wrangler secret put
 * GEMINI_API_KEY` or in the Cloudflare dashboard: Workers & Pages >
 * sizefit-api > Settings > Variables). Without it the endpoint answers
 * 503 with an Arabic message and the app falls back to manual entry.
 *
 * Model note: server.ts uses the AI Studio model name `gemini-4-hydrogen`
 * through the @google/genai SDK. This Worker calls the public Gemini REST
 * API, where the available model is `gemini-2.5-flash`.
 */

const MODEL_NAME = 'gemini-2.5-flash';

const GARMENT_NAMES_EN = {
  tshirt: 'T-Shirt (تيشيرت)',
  shirt: 'Button-down Shirt (قميص)',
  hoodie: 'Hoodie / Sweatshirt (هودي)',
  jacket: 'Jacket / Coat (جاكيت)',
  pants: 'Pants / Trousers (بنطلون)',
  dress: 'Dress (فستان)',
};

const sizeChartSchema = {
  type: 'OBJECT',
  properties: {
    detectedUnit: {
      type: 'STRING',
      description: 'The original measurement unit found in the chart: "cm", "inch", or "unknown".',
    },
    measurementBasis: {
      type: 'STRING',
      description:
        'Whether the chart represents "garment" (Product Measurements) or "body" (Body Measurements). Default to "garment" if unclear for flat-lay/Shein-style product charts.',
    },
    wasHalfMeasure: {
      type: 'BOOLEAN',
      description:
        'True if the source chart listed flat-lay half-widths (e.g. chest width 52cm) and you doubled them into full circumference (104cm).',
    },
    notes: {
      type: 'STRING',
      description:
        'Short helpful note in Arabic explaining any automatic conversion (e.g., converting inches to cm, averaging ranges like 96-100 to 98, or doubling flat chest width). Empty string if none.',
    },
    rows: {
      type: 'ARRAY',
      description: 'Extracted size rows ordered from smallest to largest.',
      items: {
        type: 'OBJECT',
        properties: {
          size: {
            type: 'STRING',
            description: 'Size label such as XS, S, M, L, XL, 2XL, 3XL, 30, 32, 38, 40, etc.',
          },
          chest: {
            type: 'NUMBER',
            nullable: true,
            description: 'Full chest/bust circumference in cm (convert inches * 2.54; double flat width if clearly half-width). Null if not present.',
          },
          waist: {
            type: 'NUMBER',
            nullable: true,
            description: 'Full waist circumference in cm. If a range (e.g. 76-82), use the midpoint (79). Null if not present.',
          },
          hips: {
            type: 'NUMBER',
            nullable: true,
            description: 'Full hip circumference in cm. Null if not present.',
          },
          shoulder: {
            type: 'NUMBER',
            nullable: true,
            description: 'Shoulder width from seam to seam in cm. Null if not present.',
          },
          sleeve: {
            type: 'NUMBER',
            nullable: true,
            description: 'Sleeve length in cm. Null if not present.',
          },
          length: {
            type: 'NUMBER',
            nullable: true,
            description: 'Total garment length (or outseam length for pants) in cm. Null if not present.',
          },
          inseam: {
            type: 'NUMBER',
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

function buildExtractionPrompt(garmentType, isTextMode) {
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

function sanitizeNumber(val) {
  if (typeof val !== 'number' || !Number.isFinite(val) || val <= 0 || val > 300) {
    return null;
  }
  return Math.round(val * 10) / 10;
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

async function handleExtract(request, env) {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return jsonResponse(
      {
        error:
          'خدمة قراءة الصور بالذكاء الاصطناعي غير مفعلة حالياً لعدم توفر المفتاح في إعدادات البيئة. يمكنك استخدام الإدخال اليدوي.',
      },
      503,
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'طريقة الإدخال غير صالحة.' }, 400);
  }

  const { mode, imageBase64, mimeType, rawText, garmentType } = body;
  const safeGarment = typeof garmentType === 'string' ? garmentType : 'shirt';

  if (mode === 'image') {
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return jsonResponse({ error: 'يرجى رفع صورة واضحة لجدول المقاسات أولاً.' }, 400);
    }
  } else if (mode === 'text') {
    if (!rawText || typeof rawText !== 'string' || rawText.trim().length < 5) {
      return jsonResponse({ error: 'يرجى لصق نص جدول المقاسات أولاً.' }, 400);
    }
  } else {
    return jsonResponse({ error: 'طريقة الإدخال غير صالحة.' }, 400);
  }

  const prompt = buildExtractionPrompt(safeGarment, mode === 'text');
  const contents =
    mode === 'image'
      ? {
          parts: [
            {
              inlineData: {
                mimeType:
                  typeof mimeType === 'string' && mimeType.startsWith('image/')
                    ? mimeType
                    : 'image/png',
                data: imageBase64,
              },
            },
            { text: prompt },
          ],
        }
      : [{ parts: [{ text: `${prompt}\n\nHere is the pasted size chart text:\n"""\n${rawText.slice(0, 12000)}\n"""` }] }];

  let geminiRes;
  try {
    geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents: [contents],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: sizeChartSchema,
          },
        }),
      },
    );
  } catch (err) {
    console.error('Gemini fetch error:', err);
    return jsonResponse(
      { error: 'حدث خطأ أثناء قراءة الجدول. تأكد من وضوح الصورة وأعد المحاولة أو أدخل المقاسات يدوياً.' },
      500,
    );
  }

  if (geminiRes.status === 429) {
    return jsonResponse(
      { error: 'تم تجاوز حد الطلبات مؤقتاً. انتظر قليلاً ثم أعد المحاولة، أو استخدم الإدخال اليدوي.' },
      429,
    );
  }
  if (geminiRes.status === 403 || geminiRes.status === 400) {
    return jsonResponse(
      { error: 'تعذر الاتصال بخدمة الذكاء الاصطناعي. يرجى التحقق من إعدادات المفتاح في Settings > Secrets.' },
      403,
    );
  }
  if (!geminiRes.ok) {
    console.error('Gemini error status:', geminiRes.status, await geminiRes.text());
    return jsonResponse(
      { error: 'حدث خطأ أثناء قراءة الجدول. تأكد من وضوح الصورة وأعد المحاولة أو أدخل المقاسات يدوياً.' },
      500,
    );
  }

  const geminiJson = await geminiRes.json();
  const rawJson = (geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? '').trim();
  if (!rawJson) {
    return jsonResponse(
      { error: 'لم نتمكن من قراءة جدول المقاسات. جرّب صورة أوضح أو أدخل الأرقام يدوياً.' },
      422,
    );
  }

  let parsed;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return jsonResponse(
      { error: 'لم نتمكن من قراءة جدول المقاسات. جرّب صورة أوضح أو أدخل الأرقام يدوياً.' },
      422,
    );
  }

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
    return jsonResponse(
      {
        error:
          'لم يتم العثور على صفوف مقاسات واضحة في الصورة. تأكد من ظهور جدول المقاسات بالكامل أو أدخل المقاسات يدوياً.',
      },
      422,
    );
  }

  return jsonResponse({
    detectedUnit:
      parsed.detectedUnit === 'inch' ? 'inch' : parsed.detectedUnit === 'cm' ? 'cm' : 'unknown',
    measurementBasis: parsed.measurementBasis === 'body' ? 'body' : 'garment',
    wasHalfMeasure: Boolean(parsed.wasHalfMeasure),
    notes: typeof parsed.notes === 'string' ? parsed.notes.trim() : '',
    rows: cleanedRows,
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse({ ok: true });
    }

    if (url.pathname === '/api/extract-size-chart' && request.method === 'POST') {
      return handleExtract(request, env);
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
};
