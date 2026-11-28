import { AlertCircle, CheckCircle2, Edit3, PlusCircle, RotateCcw } from 'lucide-react';
import {
  GARMENT_MAP,
  type FitAnalysisReport,
  type GarmentType,
  type SizeAnalysisResult,
} from '../types/sizing';
import { formatSignedDiff, getVerdictStyle } from '../utils/fitEngine';

interface FitResultsViewProps {
  garmentType: GarmentType;
  storeName: string;
  garmentNote?: string;
  checkedAt?: string;
  report: FitAnalysisReport;
  savedToHistory?: boolean;
  onEditTable?: () => void;
  onStartNew?: () => void;
  onBackToHistory?: () => void;
}

function FitBalanceBar({ position, barColor }: { position: number; barColor: string }) {
  // Map position [-2, +2] to percentage [8%, 92%]
  const clamped = Math.max(-2, Math.min(2, position));
  const percent = ((clamped + 2) / 4) * 84 + 8;

  return (
    <div className="w-full max-w-[180px]" aria-hidden="true">
      <div className="relative h-2 rounded-full bg-slate-100 overflow-visible">
        {/* Sweet spot zone in center */}
        <div className="absolute top-0 bottom-0 left-[38%] right-[38%] bg-emerald-100 rounded-full" />
        {/* Marker */}
        <div
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full border-2 border-white shadow-xs ${barColor}`}
          style={{ left: `${percent}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
        <span>ضيق</span>
        <span>مناسب</span>
        <span>واسع</span>
      </div>
    </div>
  );
}

function SizeBreakdownRow({
  item,
  isRecommended,
  isAlternative,
}: {
  item: SizeAnalysisResult;
  isRecommended: boolean;
  isAlternative: boolean;
}) {
  const style = getVerdictStyle(item.verdict);

  return (
    <div
      className={`p-4 sm:p-5 transition-colors ${
        isRecommended ? 'bg-emerald-50/40' : 'bg-white'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Size + Verdict */}
        <div className="flex items-center gap-3.5">
          <div
            className={`w-13 h-13 rounded-xl flex items-center justify-center font-mono font-bold text-lg shrink-0 border ${
              isRecommended
                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                : 'bg-[#F7F8FA] text-slate-900 border-slate-200'
            }`}
            dir="ltr"
          >
            {item.size}
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5">
              <span className={`text-sm font-bold ${style.textClass}`}>
                <span aria-hidden="true" className="ml-1">
                  {style.symbol}
                </span>
                {item.verdict}
              </span>
              {isRecommended && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-bold text-[#1D4ED8]">الاختيار الأنسب</span>
                </>
              )}
              {!isRecommended && isAlternative && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-xs font-semibold text-slate-600">البديل الثاني</span>
                </>
              )}
            </div>
            <p className="text-xs text-slate-500">
              {item.hasSufficientData
                ? `${item.comparisons.length} قياسات تمت مقارنتها بجسمك`
                : 'بيانات غير كافية للمقارنة'}
            </p>
          </div>
        </div>

        {/* Visual Fit Scale */}
        {item.hasSufficientData && (
          <FitBalanceBar position={item.position} barColor={style.barColor} />
        )}
      </div>

      {/* Key Numbers */}
      {(item.comparisons.length > 0 || item.lengthValue !== null) && (
        <div className="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-700">
          {item.comparisons.map((comp) => {
            const cStyle = getVerdictStyle(comp.verdict);
            return (
              <div key={comp.key} className="flex items-center gap-1.5">
                <span className="text-slate-500">{comp.label}:</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                  {comp.garmentValue} سم
                </span>
                <span className={`font-mono tabular-nums font-semibold ${cStyle.textClass}`} dir="ltr">
                  ({formatSignedDiff(comp.diff)})
                </span>
              </div>
            );
          })}
          {item.lengthValue !== null && (
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">الطول:</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                {item.lengthValue} سم
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function FitResultsView({
  garmentType,
  storeName,
  garmentNote,
  checkedAt,
  report,
  savedToHistory,
  onEditTable,
  onStartNew,
  onBackToHistory,
}: FitResultsViewProps) {
  const { recommended, alternative, allSizes, explanation, watchOut, alternativeReason, basisUsed, missingBodyFields } =
    report;
  const bestStyle = getVerdictStyle(recommended.verdict);
  const altStyle = alternative ? getVerdictStyle(alternative.verdict) : null;

  const formattedDate = checkedAt
    ? new Intl.DateTimeFormat('ar-LY', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(checkedAt))
    : null;

  return (
    <div className="space-y-6">
      {/* Top context bar if viewing from history */}
      {onBackToHistory && (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onBackToHistory}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900 min-h-[44px] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>العودة إلى السجل</span>
          </button>
        </div>
      )}

      {/* Primary Focal Anchor: Best Size Recommendation + Second-Best Alternative */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* ONE Best Recommended Size */}
        <section className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            {/* Unboxed Metadata Line */}
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-slate-800">{storeName || 'متجر عام'}</span>
              <span aria-hidden="true">·</span>
              <span>{GARMENT_MAP[garmentType].label}</span>
              {garmentNote && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{garmentNote}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{basisUsed === 'garment' ? 'مقاسات القطعة' : 'مقاسات الجسم'}</span>
              {formattedDate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formattedDate}</span>
                </>
              )}
            </div>

            {/* Big Recommended Size Display */}
            <div className="mt-5 flex items-center gap-5">
              <div
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center font-mono font-bold text-3xl sm:text-4xl tabular-nums shrink-0"
                dir="ltr"
              >
                {recommended.size}
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">المقاس الأنسب لك</p>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                  مقاس {recommended.size}
                </h2>
                <div className={`text-sm font-bold ${bestStyle.textClass}`}>
                  <span aria-hidden="true" className="ml-1">
                    {bestStyle.symbol}
                  </span>
                  {recommended.verdict}
                </div>
              </div>
            </div>

            {/* Libyan-Friendly Arabic Explanation */}
            <p className="mt-5 text-base text-slate-800 leading-relaxed font-medium">
              {explanation}
            </p>

            {/* Key numbers of recommended size */}
            {recommended.comparisons.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                {recommended.comparisons.map((c) => (
                  <div key={c.key} className="flex items-center gap-1.5">
                    <span className="text-slate-500">{c.label}:</span>
                    <span className="font-mono tabular-nums font-bold text-slate-900" dir="ltr">
                      {c.garmentValue} سم
                    </span>
                    <span className="font-mono tabular-nums text-xs text-slate-500" dir="ltr">
                      ({formatSignedDiff(c.diff)})
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Watch-Out Note */}
          {watchOut && (
            <div className="mt-5 p-4 rounded-xl bg-[#F7F8FA] border border-slate-200 flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
              <AlertCircle className="w-4 h-4 text-slate-600 mt-1 shrink-0" />
              <span>{watchOut}</span>
            </div>
          )}
        </section>

        {/* Second-Best Alternative */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between">
          {alternative && altStyle ? (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">البديل الثاني المقترح</p>
                <div className="mt-3 flex items-center gap-3.5">
                  <div
                    className="w-14 h-14 rounded-xl bg-[#F7F8FA] border border-slate-200 text-slate-900 flex items-center justify-center font-mono font-bold text-2xl shrink-0"
                    dir="ltr"
                  >
                    {alternative.size}
                  </div>
                  <div>
                    <div className="text-lg font-bold text-slate-900">مقاس {alternative.size}</div>
                    <div className={`text-sm font-bold ${altStyle.textClass}`}>
                      <span aria-hidden="true" className="ml-1">
                        {altStyle.symbol}
                      </span>
                      {alternative.verdict}
                    </div>
                  </div>
                </div>
              </div>

              {alternativeReason && (
                <p className="text-sm text-slate-600 leading-relaxed">{alternativeReason}</p>
              )}

              {alternative.comparisons.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  {alternative.comparisons.slice(0, 3).map((c) => (
                    <div key={c.key} className="flex items-center justify-between">
                      <span>{c.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900" dir="ltr">
                        {c.garmentValue} سم ({formatSignedDiff(c.diff)})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="text-sm text-slate-500 leading-relaxed">
              هذا هو المقاس الوحيد الموجود في الجدول. أضف مقاسات أخرى للمقارنة بين البدائل.
            </div>
          )}

          {savedToHistory && (
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>تم حفظ هذه النتيجة في السجل تلقائياً</span>
            </div>
          )}
        </aside>
      </div>

      {/* Missing core fields tip */}
      {missingBodyFields.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 leading-relaxed">
          لنتيجة أدق أكثر: الجدول فيه أرقام لـ ({missingBodyFields.join('، ')})، لكن لم تضفها بعد في صفحة "مقاساتي".
        </div>
      )}

      {/* Every Size in Chart Comparison */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h3 className="text-base font-bold text-slate-900">
            تحليل كل المقاسات في الجدول ({allSizes.length})
          </h3>
          <span className="text-xs text-slate-500">
            الأرقام بين القوسين توضح الفرق بين القطعة ومقاس جسمك
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {allSizes.map((item) => (
            <SizeBreakdownRow
              key={item.rowId}
              item={item}
              isRecommended={item.rowId === recommended.rowId}
              isAlternative={alternative?.rowId === item.rowId}
            />
          ))}
        </div>
      </section>

      {/* Bottom Actions */}
      {(onStartNew || onEditTable) && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {onStartNew && (
            <button
              type="button"
              onClick={onStartNew}
              className="flex-1 min-h-[52px] px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <PlusCircle className="w-5 h-5" />
              <span>فحص قطعة جديدة</span>
            </button>
          )}
          {onEditTable && (
            <button
              type="button"
              onClick={onEditTable}
              className="min-h-[52px] px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-4 h-4" />
              <span>تعديل الجدول وإعادة التحليل</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
