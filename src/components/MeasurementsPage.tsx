import { useState } from 'react';
import { Check, HelpCircle, RotateCcw, ArrowLeft, X } from 'lucide-react';
import {
  FIT_PREFERENCE_OPTIONS,
  MEASUREMENT_FIELDS,
  type FitPreference,
  type MeasurementKey,
  type UserMeasurements,
} from '../types/sizing';
import { countSavedMeasurements } from '../utils/storage';
import { MeasurementGuideFigure } from './MeasurementGuideFigure';

interface MeasurementsPageProps {
  measurements: UserMeasurements;
  onSave: (updated: UserMeasurements) => void;
  onGoToCheck: () => void;
}

export function MeasurementsPage({
  measurements,
  onSave,
  onGoToCheck,
}: MeasurementsPageProps) {
  const [draft, setDraft] = useState<UserMeasurements>(measurements);
  const [activeGuideKey, setActiveGuideKey] = useState<MeasurementKey>('chest');
  const [mobileGuideOpen, setMobileGuideOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const filledCount = countSavedMeasurements(draft);

  const handleNumberChange = (key: MeasurementKey, raw: string) => {
    setSavedNotice(false);
    setValidationError(null);
    const cleaned = raw.replace(',', '.').trim();
    if (cleaned === '') {
      setDraft((prev) => ({ ...prev, [key]: null }));
      return;
    }
    const parsed = Number(cleaned);
    if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 300) {
      setDraft((prev) => ({ ...prev, [key]: parsed }));
    }
  };

  const handleFitChange = (fit: FitPreference) => {
    setSavedNotice(false);
    setDraft((prev) => ({ ...prev, preferredFit: fit }));
  };

  const handleFillSample = () => {
    setSavedNotice(false);
    setValidationError(null);
    setDraft({
      height: 176,
      weight: 78,
      chest: 100,
      waist: 86,
      hips: 99,
      shoulder: 45,
      sleeve: 63,
      inseam: 79,
      preferredFit: 'regular',
    });
  };

  const handleReset = () => {
    setSavedNotice(false);
    setValidationError(null);
    setDraft({
      height: null,
      weight: null,
      chest: null,
      waist: null,
      hips: null,
      shoulder: null,
      sleeve: null,
      inseam: null,
      preferredFit: 'regular',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const hasCore =
      draft.chest !== null ||
      draft.waist !== null ||
      draft.hips !== null ||
      draft.shoulder !== null;
    if (!hasCore) {
      setValidationError('أدخل مقاس الصدر أو الخصر على الأقل حتى نقدر نحلل مقاسك بدقة.');
      return;
    }
    onSave(draft);
    setSavedNotice(true);
  };

  const openMobileGuideFor = (key: MeasurementKey) => {
    setActiveGuideKey(key);
    setMobileGuideOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            مقاسات جسمك
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1.5 leading-relaxed">
            أدخل مقاساتك مرة واحدة فقط وتُحفظ مباشرة على جهازك بدون حساب.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500">
          <span className="tabular-nums font-medium text-slate-700">
            تم إدخال {filledCount} من 8 مقاسات
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={handleFillSample}
            className="text-[#1D4ED8] hover:text-[#1E40AF] font-semibold underline-offset-4 hover:underline min-h-[44px] flex items-center cursor-pointer whitespace-nowrap shrink-0"
          >
            تعبئة مثال تجريبي
          </button>
        </div>
      </div>

      {/* Main Responsive 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Column */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          {/* Measurements Inputs Surface */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">القياسات الأساسية</h2>
              <button
                type="button"
                onClick={() => setMobileGuideOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] min-h-[40px] px-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-4 h-4" />
                <span>دليل القياس</span>
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {MEASUREMENT_FIELDS.map((field) => {
                const value = draft[field.key];
                const isFocused = activeGuideKey === field.key;
                return (
                  <div key={field.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`measure-${field.key}`}
                        className="text-sm font-semibold text-slate-800"
                      >
                        {field.label}
                      </label>
                      <button
                        type="button"
                        onClick={() => openMobileGuideFor(field.key)}
                        className="text-xs text-slate-500 hover:text-[#1D4ED8] inline-flex items-center gap-1 py-1 px-1.5 rounded-md cursor-pointer transition-colors"
                        title={`كيف تقيس ${field.label}`}
                      >
                        <HelpCircle className="w-3.5 h-3.5" />
                        <span>كيف أقيس؟</span>
                      </button>
                    </div>
                    <div
                      className={`relative flex items-center rounded-xl border transition-colors bg-[#F7F8FA] focus-within:bg-white ${
                        isFocused
                          ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <input
                        id={`measure-${field.key}`}
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        min={10}
                        max={260}
                        placeholder={field.placeholder}
                        value={value === null ? '' : value}
                        onFocus={() => setActiveGuideKey(field.key)}
                        onChange={(e) => handleNumberChange(field.key, e.target.value)}
                        dir="ltr"
                        className="w-full h-12 px-4 text-right font-mono tabular-nums text-base font-semibold text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                      />
                      <span className="pl-3.5 pr-2 text-xs font-medium text-slate-500 select-none shrink-0">
                        {field.unit}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Preferred Fit Surface */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900">أسلوب اللبس المفضل</h2>
            <p className="text-xs text-slate-500 mt-1">
              نستخدم هذا الاختيار لضبط مقدار الوسع المناسب في المقاس المرشّح.
            </p>

            <div
              className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
              role="radiogroup"
              aria-label="أسلوب اللبس المفضل"
            >
              {FIT_PREFERENCE_OPTIONS.map((opt) => {
                const selected = draft.preferredFit === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleFitChange(opt.id)}
                    className={`min-h-[64px] p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
                      selected
                        ? 'border-[#1D4ED8] bg-[#1D4ED8]/[0.05] text-slate-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold whitespace-nowrap">{opt.label}</span>
                      <span
                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                          selected ? 'border-[#1D4ED8] bg-[#1D4ED8]' : 'border-slate-300'
                        }`}
                      >
                        {selected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{opt.description}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {validationError && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 font-medium"
            >
              {validationError}
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
                <Check className="w-5 h-5 text-emerald-700 shrink-0" />
                <span>تم حفظ مقاساتك بنجاح على هذا الجهاز.</span>
              </div>
              <button
                type="button"
                onClick={onGoToCheck}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>افحص قطعة الآن</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Primary Action Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="submit"
              className="flex-1 min-h-[52px] px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] text-white text-base font-bold transition-all cursor-pointer whitespace-nowrap"
            >
              حفظ مقاساتي
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[52px] px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>مسح الكل</span>
            </button>
          </div>
        </form>

        {/* Desktop Sticky Visual Guide */}
        <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-20">
          <MeasurementGuideFigure
            activeKey={activeGuideKey}
            onSelectKey={setActiveGuideKey}
          />
        </aside>
      </div>

      {/* Mobile Bottom Sheet for Visual Guide */}
      {mobileGuideOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex items-end bg-slate-950/50 backdrop-blur-xs"
          onClick={() => setMobileGuideOpen(false)}
        >
          <div
            className="w-full max-h-[85vh] overflow-y-auto bg-[#F7F8FA] rounded-t-3xl p-4 pb-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-slate-300 rounded-full mx-auto" />
            <div className="flex items-center justify-between px-1">
              <span className="text-sm font-bold text-slate-900">طريقة القياس بالشريط</span>
              <button
                type="button"
                onClick={() => setMobileGuideOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-600 hover:bg-slate-200 cursor-pointer"
                aria-label="إغلاق الدليل"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <MeasurementGuideFigure
              activeKey={activeGuideKey}
              onSelectKey={setActiveGuideKey}
            />
          </div>
        </div>
      )}
    </div>
  );
}
