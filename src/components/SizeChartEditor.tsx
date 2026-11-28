import { useState } from 'react';
import { Plus, Trash2, Eye, EyeOff, Info, ArrowRight } from 'lucide-react';
import {
  CHART_COLUMN_LABELS,
  GARMENT_MAP,
  type ChartColumnKey,
  type GarmentType,
  type MeasurementBasis,
  type SizeChartRow,
} from '../types/sizing';

interface SizeChartEditorProps {
  garmentType: GarmentType;
  rows: SizeChartRow[];
  measurementBasis: MeasurementBasis;
  aiNotes: string;
  detectedUnit: 'cm' | 'inch' | 'unknown';
  screenshotPreviewUrl: string | null;
  hasMeasurements: boolean;
  onChangeRows: (rows: SizeChartRow[]) => void;
  onChangeBasis: (basis: MeasurementBasis) => void;
  onBack: () => void;
  onAnalyze: () => void;
  onGoToMeasurements: () => void;
}

const ALL_COLUMNS: ChartColumnKey[] = [
  'chest',
  'waist',
  'hips',
  'shoulder',
  'sleeve',
  'length',
  'inseam',
];

export function SizeChartEditor({
  garmentType,
  rows,
  measurementBasis,
  aiNotes,
  detectedUnit,
  screenshotPreviewUrl,
  hasMeasurements,
  onChangeRows,
  onChangeBasis,
  onBack,
  onAnalyze,
  onGoToMeasurements,
}: SizeChartEditorProps) {
  const [showImage, setShowImage] = useState(Boolean(screenshotPreviewUrl));
  const [showAllCols, setShowAllCols] = useState(false);

  const defaultCols = GARMENT_MAP[garmentType].defaultColumns;
  const visibleColumns: ChartColumnKey[] = showAllCols
    ? ALL_COLUMNS
    : ALL_COLUMNS.filter(
        (col) => defaultCols.includes(col) || rows.some((r) => r[col] !== null)
      );

  const updateSizeLabel = (rowId: string, value: string) => {
    onChangeRows(rows.map((r) => (r.id === rowId ? { ...r, size: value } : r)));
  };

  const updateCellNumber = (rowId: string, col: ChartColumnKey, raw: string) => {
    const cleaned = raw.replace(',', '.').trim();
    const num = cleaned === '' ? null : Number(cleaned);
    if (cleaned !== '' && (Number.isNaN(num) || num! < 0 || num! > 300)) return;
    onChangeRows(rows.map((r) => (r.id === rowId ? { ...r, [col]: num } : r)));
  };

  const handleAddRow = () => {
    const nextRow: SizeChartRow = {
      id: `row_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      size: '',
      chest: null,
      waist: null,
      hips: null,
      shoulder: null,
      sleeve: null,
      length: null,
      inseam: null,
    };
    onChangeRows([...rows, nextRow]);
  };

  const handleDeleteRow = (rowId: string) => {
    if (rows.length <= 1) return;
    onChangeRows(rows.filter((r) => r.id !== rowId));
  };

  const hasValidRow = rows.some(
    (r) =>
      r.size.trim().length > 0 &&
      ALL_COLUMNS.some((col) => r[col] !== null && r[col]! > 0)
  );

  return (
    <div className="space-y-5">
      {/* Top confirmation header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              تأكيد جدول المقاسات (بالسنتيمتر)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              راجع الأرقام وعدّل أي خانة بالضغط عليها قبل التحليل.
            </p>
          </div>
          {screenshotPreviewUrl && (
            <button
              type="button"
              onClick={() => setShowImage((v) => !v)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-xl border border-slate-200 bg-[#F7F8FA] hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {showImage ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              <span>{showImage ? 'إخفاء لقطة الشاشة' : 'عرض لقطة الشاشة للمراجعة'}</span>
            </button>
          )}
        </div>

        {/* AI conversion notes */}
        {(aiNotes || detectedUnit === 'inch') && (
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-start gap-2.5 text-sm text-sky-900">
            <Info className="w-4 h-4 text-sky-700 mt-0.5 shrink-0" />
            <div className="space-y-0.5 leading-relaxed">
              {detectedUnit === 'inch' && (
                <p className="font-semibold">
                  تم اكتشاف وحدة الإنش وتحويل جميع الأرقام تلقائياً إلى السنتيمتر (سم).
                </p>
              )}
              {aiNotes && <p>{aiNotes}</p>}
            </div>
          </div>
        )}

        {/* Screenshot reference preview */}
        {screenshotPreviewUrl && showImage && (
          <div className="rounded-xl border border-slate-200 bg-[#F7F8FA] p-2.5">
            <img
              src={screenshotPreviewUrl}
              alt="لقطة شاشة جدول المقاسات المرفوعة"
              className="max-h-72 w-auto mx-auto rounded-lg object-contain"
            />
          </div>
        )}

        {/* Measurement basis selector */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-slate-900">نوع الأرقام في هذا الجدول</div>
            <p className="text-xs text-slate-500 mt-0.5">
              {measurementBasis === 'garment'
                ? 'مقاسات القطعة نفسها (مثل Shein Product Measurements) — نحسب معها وسع الراحة.'
                : 'مقاسات الجسم المناسب للقطعة (Body Measurements) — نقارنها مباشرة بجسمك.'}
            </p>
          </div>
          <div className="inline-flex p-1 bg-slate-100 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => onChangeBasis('garment')}
              className={`px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                measurementBasis === 'garment'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مقاسات القطعة
            </button>
            <button
              type="button"
              onClick={() => onChangeBasis('body')}
              className={`px-3.5 py-2 min-h-[40px] text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                measurementBasis === 'body'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              مقاسات الجسم
            </button>
          </div>
        </div>
      </div>

      {/* Editable Table Surface */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3">
          <span className="text-sm font-bold text-slate-900">
            جدول المقاسات ({rows.length} صفوف)
          </span>
          <button
            type="button"
            onClick={() => setShowAllCols((v) => !v)}
            className="text-xs font-semibold text-[#1D4ED8] hover:underline min-h-[36px] px-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            {showAllCols ? 'إظهار الأعمدة الأساسية فقط' : 'إظهار كل الأعمدة'}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-right">
            <thead>
              <tr className="bg-[#F7F8FA] border-b border-slate-200 text-xs font-bold text-slate-600">
                <th className="py-3 px-3 sticky right-0 bg-[#F7F8FA] z-10 min-w-[84px]">
                  المقاس
                </th>
                {visibleColumns.map((col) => (
                  <th key={col} className="py-3 px-2.5 min-w-[92px] whitespace-nowrap">
                    {CHART_COLUMN_LABELS[col]} <span className="font-normal text-slate-400">(سم)</span>
                  </th>
                ))}
                <th className="py-3 px-2 w-12 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="p-2 sticky right-0 bg-white z-10 border-l border-slate-100">
                    <input
                      type="text"
                      value={row.size}
                      onChange={(e) => updateSizeLabel(row.id, e.target.value)}
                      placeholder="M"
                      dir="ltr"
                      aria-label="اسم المقاس"
                      className="w-full h-11 px-2.5 rounded-lg border border-slate-200 bg-[#F7F8FA] focus:bg-white focus:border-[#1D4ED8] focus:outline-none text-center font-mono font-bold text-sm text-slate-900"
                    />
                  </td>
                  {visibleColumns.map((col) => (
                    <td key={col} className="p-2">
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        value={row[col] === null ? '' : row[col]!}
                        onChange={(e) => updateCellNumber(row.id, col, e.target.value)}
                        placeholder="—"
                        dir="ltr"
                        aria-label={`${CHART_COLUMN_LABELS[col]} لمقاس ${row.size}`}
                        className="w-full h-11 px-2.5 rounded-lg border border-slate-200 bg-white focus:border-[#1D4ED8] focus:outline-none text-center font-mono tabular-nums text-sm font-medium text-slate-900 placeholder:text-slate-300"
                      />
                    </td>
                  ))}
                  <td className="p-2 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(row.id)}
                      disabled={rows.length <= 1}
                      aria-label={`حذف مقاس ${row.size}`}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-slate-100 bg-[#F7F8FA]/60">
          <button
            type="button"
            onClick={handleAddRow}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-xl text-sm font-semibold text-[#1D4ED8] hover:bg-[#1D4ED8]/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة مقاس جديد</span>
          </button>
        </div>
      </div>

      {/* Warning if user hasn't entered body measurements yet */}
      {!hasMeasurements && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-amber-900 font-medium leading-relaxed">
            لم تقم بإدخال مقاسات جسمك بعد. أدخل مقاساتك أولاً لنتمكن من مقارنة الجدول بجسمك بدقة.
          </p>
          <button
            type="button"
            onClick={onGoToMeasurements}
            className="px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            إدخال مقاساتي الآن
          </button>
        </div>
      )}

      {/* Action Footer */}
      <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[52px] px-5 py-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowRight className="w-4 h-4" />
          <span>رجوع</span>
        </button>
        <button
          type="button"
          onClick={onAnalyze}
          disabled={!hasValidRow || !hasMeasurements}
          className="flex-1 min-h-[52px] px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.99] disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-base font-bold transition-all cursor-pointer whitespace-nowrap"
        >
          تأكيد وتحليل المقاس الأنسب لي
        </button>
      </div>
    </div>
  );
}
