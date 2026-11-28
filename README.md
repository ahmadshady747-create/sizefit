# مقاسي — SizeFit

تطبيق ويب ذكي بالعربية (RTL) لحفظ مقاسات جسمك، وقراءة جداول المقاسات من لقطة
شاشة (شي إن، Zara، H&M، Trendyol…) بالذكاء الاصطناعي، ومعرفة هل القطعة
مناسبة أو ضيقة أو واسعة، وأي مقاس هو الأنسب لك.

- **مقاساتي:** حفظ قياسات الجسم مرة واحدة (الصدر، الخصر، الورك، الكتف، طول
  الكم، طول السروال…) مع دليل قياس مصوّر، وتفضيل المقاس (ضيق / عادي / واسع).
- **فحص قطعة:** رفع سكرين شوت لجدول المقاسات، أو لصق نص الجدول، أو إدخال
  يدوي. الذكاء الاصطناعي يستخرج الجدول ويعرضه للمراجعة قبل التحليل.
- **تحليل المقاس:** محرك مقارنة محلي (`src/utils/fitEngine.ts`) يقارن كل
  مقاس بقياسات جسمك حسب نوع القطعة ويعطي حكماً لكل مقاس (ضيق جداً / ضيق /
  مناسب تماماً / مريح / واسع / واسع جداً) مع ترشيح أفضل مقاس وبديل ثانٍ.
- **السجل:** حفظ كل قطعة تم فحصها وإعادة فحصها أو حذفها. البيانات على جهازك
  فقط (localStorage)، بدون حساب وبدون خادم بيانات.

بُني في الأصل في Google AI Studio:
https://aistudio.google.com/apps/1de5fef0-6731-4e43-8a5a-6b10ac283a40

## التشغيل محلياً

```bash
npm install --legacy-peer-deps   # يلزم بسبب تعارض peer deps بين vite 8 و tailwind
cp .env.example .env.local       # ثم ضع مفتاح Gemini الحقيقي
npm run dev                      # خادم Express + Vite على المنفذ 3000
```

المفتاح المطلوب في `.env.local`:

```
GEMINI_API_KEY=...
```

بدون المفتاح، قراءة الصور بالذكاء الاصطناعي ترجع `503` برسالة عربية، ويبقى
الإدخال اليدوي ولصق النص والمحرك المحلي شغالاً بالكامل. لا تضع المفتاح أبداً
في الكود أو في أي commit — ملف `.env*` مستثنى في `.gitignore`.

## البنية

- `src/` — واجهة React 19 + Vite + Tailwind 4 (عربي RTL).
- `server.ts` — خادم Express للتطوير/التشغيل الذاتي: يخدم الواجهة المبنية
  ويوفّر `POST /api/extract-size-chart` عبر `@google/genai` (الموديل
  `gemini-4-hydrogen` في AI Studio).
- `worker/` — نفس الوكيل بصيغة Cloudflare Worker (`worker/index.js`)،
  يستدعي Gemini REST API بالموديل `gemini-2.5-flash`، ويحتاج السر
  `GEMINI_API_KEY` في إعدادات الـ Worker.
- الواجهة تستدعي `/api/extract-size-chart` نسبياً افتراضياً، ويمكن توجيهها
  للـ Worker بمتغير البناء `VITE_API_URL` (مثلاً
  `VITE_API_URL=https://sizefit-api.<subdomain>.workers.dev npm run build`).

## النشر على Cloudflare

1. الواجهة: Cloudflare Pages (مشروع `sizefit`) من مجلد `dist/` بعد
   `npm run build` مع `VITE_API_URL` مضبوطاً على رابط الـ Worker.
2. الذكاء الاصطناعي: Worker باسم `sizefit-api` من `worker/index.js`، ثم
   ضبط السر `GEMINI_API_KEY` من لوحة Cloudflare (Workers & Pages >
   sizefit-api > Settings > Variables) أو بـ
   `wrangler secret put GEMINI_API_KEY`.
3. بدون السر، الموقع يعمل كاملاً ما عدا قراءة السكرين شوت بالذكاء
   الاصطناعي (تظهر رسالة عربية توضح ذلك، والإدخال اليدوي بديل).

## ملاحظات

- `bun.lock` موجود من AI Studio؛ التثبيت بـ npm يحتاج
  `--legacy-peer-deps` (انظر أعلاه).
- هذا المستودع خاص (private).
