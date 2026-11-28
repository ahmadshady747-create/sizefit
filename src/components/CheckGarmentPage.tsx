import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  ClipboardPaste,
  Table2,
  Upload,
  Loader2,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import {
  GARMENT_CONFIGS,
  POPULAR_STORES,
  type FitAnalysisReport,
  type GarmentType,
  type HistoryEntry,
  type MeasurementBasis,
  type SizeChartRow,
  type UserMeasurements,
} from '../types/sizing';
import { analyzeSizeChart, createManualTemplateRows } from '../utils/fitEngine';
import { hasAnyBodyMeasurements } from '../utils/storage';
import { GarmentIcon } from './GarmentIcons';
import { SizeChartEditor } from './SizeChartEditor';
import { FitResultsView } from './FitResultsView';

type InputMethod = 'screenshot' | 'paste' | 'manual';
type WizardStep = 'input' | 'review' | 'result';

interface CheckGarmentPageProps {
  measurements: UserMeasurements;
  initialRecheckEntry: HistoryEntry | null;
  onClearInitialRecheck: () => void;
  onSaveHistory: (entry: HistoryEntry) => void;
  onGoToMeasurements: () => void;
}

async function compressImageToBase64(
  file: File
): Promise<{ base64: string; mimeType: string; previewUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة.'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      const img = new Image();
      img.onerror = () => {
        // Fallback to raw data URL if Image decode fails
        const [meta, rawBase64] = dataUrl.split(',');
        const mimeMatch = meta?.match(/data:(image\/[a-zA-Z0-9.+-]+);base64/);
        resolve({
          base64: rawBase64 || '',
          mimeType: mimeMatch ? mimeMatch[1] : file.type || 'image/jpeg',
          previewUrl: dataUrl,
        });
      };
      img.onload = () => {
        const maxSide = 1600;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          const ratio = Math.min(maxSide / width, maxSide / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const [, rawBase64] = dataUrl.split(',');
          resolve({
            base64: rawBase64 || '',
            mimeType: file.type || 'image/jpeg',
            previewUrl: dataUrl,
          });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.88);
        const [, compressedBase64] = compressedUrl.split(',');
        resolve({
          base64: compressedBase64,
          mimeType: 'image/jpeg',
          previewUrl: compressedUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function CheckGarmentPage({
  measurements,
  initialRecheckEntry,
  onClearInitialRecheck,
  onSaveHistory,
  onGoToMeasurements,
}: CheckGarmentPageProps) {
  const [step, setStep] = useState<WizardStep>('input');
  const [garmentType, setGarmentType] = useState<GarmentType>('shirt');
  const [storeName, setStoreName] = useState<string>('Shein');
  const [garmentNote, setGarmentNote] = useState<string>('');
  const [inputMethod, setInputMethod] = useState<InputMethod>('screenshot');

  // Screenshot state
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/jpeg');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Paste text state
  const [pastedText, setPastedText] = useState('');

  // Extracted / Editable chart state
  const [rows, setRows] = useState<SizeChartRow[]>([]);
  const [measurementBasis, setMeasurementBasis] = useState<MeasurementBasis>('garment');
  const [aiNotes, setAiNotes] = useState('');
  const [detectedUnit, setDetectedUnit] = useState<'cm' | 'inch' | 'unknown'>('cm');

  // Loading & Error
  const [isExtracting, setIsExtracting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Analysis result
  const [report, setReport] = useState<FitAnalysisReport | null>(null);
  const [checkedAt, setCheckedAt] = useState<string | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasSavedBody = hasAnyBodyMeasurements(measurements);

  // Support opening a history item directly for editing / re-analysis
  useEffect(() => {
    if (initialRecheckEntry) {
      setGarmentType(initialRecheckEntry.garmentType);
      setStoreName(initialRecheckEntry.storeName);
      setGarmentNote(initialRecheckEntry.garmentNote || '');
      setMeasurementBasis(initialRecheckEntry.measurementBasis);
      setRows(initialRecheckEntry.rows.map((r) => ({ ...r })));
      setPreviewUrl(null);
      setAiNotes('');
      setDetectedUnit('cm');
      setErrorMsg(null);
      setStep('review');
      onClearInitialRecheck();
    }
  }, [initialRecheckEntry, onClearInitialRecheck]);

  // Allow pasting a screenshot image directly anywhere on Step 1
  useEffect(() => {
    if (step !== 'input' || inputMethod !== 'screenshot') return;
    const handlePaste = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            await handleFileSelected(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [step, inputMethod]);

  const handleFileSelected = async (file: File) => {
    setErrorMsg(null);
    if (!file.type.startsWith('image/')) {
      setErrorMsg('يرجى اختيار ملف صورة (PNG أو JPG أو WebP).');
      return;
    }
    try {
      const compressed = await compressImageToBase64(file);
      setImageBase64(compressed.base64);
      setImageMime(compressed.mimeType);
      setPreviewUrl(compressed.previewUrl);
    } catch {
      setErrorMsg('تعذر تحميل الصورة. جرّب اختيار صورة أخرى.');
    }
  };

  const handleExtractFromAI = async (mode: 'image' | 'text') => {
    setErrorMsg(null);
    if (mode === 'image' && !imageBase64) {
      setErrorMsg('ارفع لقطة شاشة لجدول المقاسات أولاً.');
      return;
    }
    if (mode === 'text' && pastedText.trim().length < 5) {
      setErrorMsg('الصق نص جدول المقاسات أولاً.');
      return;
    }

    setIsExtracting(true);
    try {
      // On Cloudflare Pages the AI proxy lives in a separate Worker, so the
      // API base is configurable at build time (VITE_API_URL). Locally and
      // in AI Studio the Express server serves /api/* from the same origin,
      // so the default is a relative URL.
      const apiBase = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';
      const response = await fetch(`${apiBase}/api/extract-size-chart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          mode === 'image'
            ? { mode: 'image', imageBase64, mimeType: imageMime, garmentType }
            : { mode: 'text', rawText: pastedText, garmentType }
        ),
      });

      const data = (await response.json()) as {
        error?: string;
        detectedUnit?: 'cm' | 'inch' | 'unknown';
        measurementBasis?: MeasurementBasis;
        notes?: string;
        rows?: SizeChartRow[];
      };

      if (!response.ok || !data.rows || data.rows.length === 0) {
        setErrorMsg(
          data.error ||
            'لم نتمكن من استخراج الجدول. جرّب صورة أوضح أو أدخل المقاسات يدوياً.'
        );
        return;
      }

      setRows(data.rows);
      setMeasurementBasis(data.measurementBasis === 'body' ? 'body' : 'garment');
      setDetectedUnit(data.detectedUnit || 'cm');
      setAiNotes(data.notes || '');
      setStep('review');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setErrorMsg('تعذر الاتصال بالخادم. تحقق من الاتصال وأعد المحاولة أو استخدم الإدخال اليدوي.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleOpenManual = () => {
    setErrorMsg(null);
    setPreviewUrl(null);
    setAiNotes('');
    setDetectedUnit('cm');
    setMeasurementBasis('garment');
    setRows(createManualTemplateRows(garmentType));
    setStep('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRunAnalysis = () => {
    const cleanRows = rows.filter((r) => r.size.trim().length > 0);
    if (cleanRows.length === 0) return;

    const analysisReport = analyzeSizeChart(
      cleanRows,
      measurements,
      garmentType,
      measurementBasis
    );
    const nowIso = new Date().toISOString();
    setReport(analysisReport);
    setCheckedAt(nowIso);

    const entry: HistoryEntry = {
      id: `chk_${Date.now()}`,
      createdAt: nowIso,
      garmentType,
      storeName: storeName.trim() || 'متجر غير محدد',
      garmentNote: garmentNote.trim() || undefined,
      measurementBasis,
      rows: cleanRows,
      userMeasurementsSnapshot: { ...measurements },
      report: analysisReport,
    };
    onSaveHistory(entry);
    setStep('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFlow = () => {
    setStep('input');
    setImageBase64(null);
    setPreviewUrl(null);
    setPastedText('');
    setGarmentNote('');
    setRows([]);
    setAiNotes('');
    setErrorMsg(null);
    setReport(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const stepIndex = step === 'input' ? 1 : step === 'review' ? 2 : 3;

  return (
    <div className="space-y-6">
      {/* Page Header & Clean Editorial Step Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            فحص مقاس قطعة
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            صوّر جدول المقاسات من المتجر ودع التطبيق يخبرك بالمقاس الأنسب لجسمك.
          </p>
        </div>

        {/* Clean Unboxed Stepper */}
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500 whitespace-nowrap">
          <span className={stepIndex === 1 ? 'text-[#1D4ED8] font-bold' : 'text-slate-700'}>
            1. الجدول
          </span>
          <span aria-hidden="true">/</span>
          <span className={stepIndex === 2 ? 'text-[#1D4ED8] font-bold' : stepIndex > 2 ? 'text-slate-700' : ''}>
            2. التأكيد
          </span>
          <span aria-hidden="true">/</span>
          <span className={stepIndex === 3 ? 'text-[#1D4ED8] font-bold' : ''}>
            3. النتيجة
          </span>
        </div>
      </div>

      {/* Gentle Banner if User Hasn't Saved Body Measurements Yet */}
      {!hasSavedBody && step === 'input' && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              لم تحفظ مقاسات جسمك بعد. أدخلها مرة واحدة في <strong>مقاساتي</strong> لنتمكن من إعطائك المقاس الأنسب.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToMeasurements}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>إدخال مقاساتي</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* STEP 1: Garment Details + Chart Source */}
      {step === 'input' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / First Column: Garment Type & Store Info */}
          <div className="lg:col-span-5 space-y-5">
            {/* Garment Type Picker */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5">
              <h2 className="text-base font-bold text-slate-900">1. نوع القطعة</h2>
              <div className="mt-3.5 grid grid-cols-3 gap-2.5">
                {GARMENT_CONFIGS.map((g) => {
                  const active = garmentType === g.id;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGarmentType(g.id)}
                      className={`min-h-[76px] p-3 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.06] text-[#1D4ED8]'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <GarmentIcon type={g.id} className="w-6 h-6" />
                      <span className="text-xs font-bold whitespace-nowrap">{g.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Store & Note */}
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div>
                <label
                  htmlFor="store-name-input"
                  className="block text-base font-bold text-slate-900"
                >
                  2. المتجر أو الماركة
                </label>
                <input
                  id="store-name-input"
                  type="text"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="مثال: Shein، Zara، LC Waikiki..."
                  className="mt-2.5 w-full h-12 px-4 rounded-xl border border-slate-200 bg-[#F7F8FA] focus:bg-white focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none text-sm font-semibold text-slate-900 placeholder:text-slate-400"
                />
                {/* Interactive quick-select brand buttons */}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {POPULAR_STORES.map((brand) => {
                    const selected = storeName.toLowerCase() === brand.toLowerCase();
                    return (
                      <button
                        key={brand}
                        type="button"
                        onClick={() => setStoreName(brand)}
                        className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          selected
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {brand}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100">
                <label
                  htmlFor="garment-note-input"
                  className="block text-sm font-semibold text-slate-700"
                >
                  اسم أو ملاحظة للقطعة <span className="font-normal text-slate-400">(اختياري)</span>
                </label>
                <input
                  id="garment-note-input"
                  type="text"
                  value={garmentNote}
                  onChange={(e) => setGarmentNote(e.target.value)}
                  placeholder="مثال: قميص كتان أبيض أو هودي أسود"
                  className="mt-2 w-full h-11 px-4 rounded-xl border border-slate-200 bg-[#F7F8FA] focus:bg-white focus:border-[#1D4ED8] focus:outline-none text-sm text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </section>
          </div>

          {/* Right / Main Column: Size Chart Upload / Paste / Manual */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">3. جدول مقاسات القطعة</h2>

              {/* 3-Way Segmented Method Control */}
              <div
                className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl"
                role="tablist"
                aria-label="طريقة إدخال جدول المقاسات"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMethod === 'screenshot'}
                  onClick={() => {
                    setInputMethod('screenshot');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[44px] px-2 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    inputMethod === 'screenshot'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>لقطة شاشة</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMethod === 'paste'}
                  onClick={() => {
                    setInputMethod('paste');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[44px] px-2 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    inputMethod === 'paste'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ClipboardPaste className="w-4 h-4 shrink-0" />
                  <span>لصق نص</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={inputMethod === 'manual'}
                  onClick={() => {
                    setInputMethod('manual');
                    setErrorMsg(null);
                  }}
                  className={`min-h-[44px] px-2 py-2 rounded-lg text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                    inputMethod === 'manual'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Table2 className="w-4 h-4 shrink-0" />
                  <span>إدخال يدوي</span>
                </button>
              </div>
            </div>

            {/* Method 1: Screenshot Upload (Primary) */}
            {inputMethod === 'screenshot' && (
              <div className="space-y-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelected(file);
                    e.target.value = '';
                  }}
                />

                {!previewUrl ? (
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      const file = e.dataTransfer.files?.[0];
                      if (file) handleFileSelected(file);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={`min-h-[240px] rounded-2xl border-2 border-dashed p-6 flex flex-col items-center justify-center text-center transition-colors cursor-pointer ${
                      isDragging
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.05]'
                        : 'border-slate-300 bg-[#F7F8FA] hover:border-[#1D4ED8] hover:bg-slate-50'
                    }`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-[#1D4ED8] mb-3.5">
                      <Upload className="w-6 h-6" />
                    </div>
                    <p className="text-base font-bold text-slate-900">
                      ارفع لقطة شاشة لجدول المقاسات
                    </p>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                      اضغط لاختيار صورة من هاتفك أو اسحب الصورة هنا. نقرأ الجداول بالعربي أو الإنجليزي (بالسنتيمتر أو الإنش).
                    </p>
                    <span className="mt-4 inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-slate-900 text-white text-sm font-semibold whitespace-nowrap">
                      اختيار صورة من الجهاز
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-slate-200 bg-[#F7F8FA] p-3">
                      <img
                        src={previewUrl}
                        alt="معاينة لقطة شاشة جدول المقاسات"
                        className="max-h-72 w-auto mx-auto rounded-xl object-contain"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        الصورة جاهزة للقراءة واستخراج المقاسات
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isExtracting}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-slate-900 min-h-[40px] px-3 rounded-lg border border-slate-200 bg-white cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>تغيير الصورة</span>
                      </button>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 space-y-2"
                  >
                    <p className="font-medium leading-relaxed">{errorMsg}</p>
                    <button
                      type="button"
                      onClick={handleOpenManual}
                      className="text-xs font-bold text-rose-900 underline underline-offset-4 cursor-pointer"
                    >
                      أو أدخل الجدول يدوياً الآن
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleExtractFromAI('image')}
                  disabled={!imageBase64 || isExtracting}
                  className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-base font-bold inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      <span>جاري قراءة جدول المقاسات بالذكاء الاصطناعي...</span>
                    </>
                  ) : (
                    <span>قراءة الجدول من الصورة</span>
                  )}
                </button>
              </div>
            )}

            {/* Method 2: Paste Chart Text */}
            {inputMethod === 'paste' && (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="paste-chart-area"
                    className="block text-sm font-semibold text-slate-800 mb-2"
                  >
                    انسخ جدول المقاسات من موقع المتجر والصقه هنا
                  </label>
                  <textarea
                    id="paste-chart-area"
                    rows={7}
                    value={pastedText}
                    onChange={(e) => {
                      setPastedText(e.target.value);
                      setErrorMsg(null);
                    }}
                    placeholder={`مثال:\nSize | Chest | Shoulder | Length\nS | 98 | 43 | 69\nM | 104 | 45 | 71\nL | 110 | 47 | 73\nXL | 116 | 49 | 75`}
                    dir="auto"
                    className="w-full p-4 rounded-xl border border-slate-200 bg-[#F7F8FA] focus:bg-white focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none text-sm font-mono text-slate-900 placeholder:text-slate-400 leading-relaxed"
                  />
                </div>

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 font-medium"
                  >
                    {errorMsg}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => handleExtractFromAI('text')}
                  disabled={pastedText.trim().length < 5 || isExtracting}
                  className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-base font-bold inline-flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  {isExtracting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin shrink-0" />
                      <span>جاري تنظيم الجدول...</span>
                    </>
                  ) : (
                    <span>قراءة النص وتنظيم الجدول</span>
                  )}
                </button>
              </div>
            )}

            {/* Method 3: Manual Entry */}
            {inputMethod === 'manual' && (
              <div className="space-y-4 py-4">
                <div className="p-5 rounded-xl bg-[#F7F8FA] border border-slate-200 space-y-2">
                  <h3 className="text-sm font-bold text-slate-900">إدخال المقاسات يدوياً</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    سنفتح لك جدولاً جاهزاً بالمقاسات الشائعة والأعمدة المناسبة لـ
                    <strong> {GARMENT_CONFIGS.find((g) => g.id === garmentType)?.label}</strong>،
                    لتكتب الأرقام بالسنتيمتر مباشرة وتحللها فوراً بدون الحاجة لصورة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenManual}
                  className="w-full min-h-[54px] px-6 py-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>فتح جدول الإدخال اليدوي</span>
                  <ArrowLeft className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STEP 2: Review & Confirm Extracted Table */}
      {step === 'review' && (
        <SizeChartEditor
          garmentType={garmentType}
          rows={rows}
          measurementBasis={measurementBasis}
          aiNotes={aiNotes}
          detectedUnit={detectedUnit}
          screenshotPreviewUrl={previewUrl}
          hasMeasurements={hasSavedBody}
          onChangeRows={setRows}
          onChangeBasis={setMeasurementBasis}
          onBack={() => setStep('input')}
          onAnalyze={handleRunAnalysis}
          onGoToMeasurements={onGoToMeasurements}
        />
      )}

      {/* STEP 3: Smart Fit Analysis Results */}
      {step === 'result' && report && (
        <FitResultsView
          garmentType={garmentType}
          storeName={storeName.trim() || 'متجر غير محدد'}
          garmentNote={garmentNote.trim() || undefined}
          checkedAt={checkedAt}
          report={report}
          savedToHistory
          onEditTable={() => setStep('review')}
          onStartNew={handleResetFlow}
        />
      )}
    </div>
  );
}
