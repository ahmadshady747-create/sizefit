import { useState } from 'react';
import { ChevronLeft, Trash2, PlusCircle, History as HistoryIcon } from 'lucide-react';
import {
  GARMENT_CONFIGS,
  GARMENT_MAP,
  type GarmentType,
  type HistoryEntry,
} from '../types/sizing';
import { getVerdictStyle } from '../utils/fitEngine';
import { GarmentIcon } from './GarmentIcons';
import { FitResultsView } from './FitResultsView';

interface HistoryPageProps {
  entries: HistoryEntry[];
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onRecheckEntry: (entry: HistoryEntry) => void;
  onGoToCheck: () => void;
}

export function HistoryPage({
  entries,
  onDeleteEntry,
  onClearAll,
  onRecheckEntry,
  onGoToCheck,
}: HistoryPageProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | GarmentType>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const selectedEntry = entries.find((e) => e.id === selectedId) || null;

  if (selectedEntry) {
    return (
      <FitResultsView
        garmentType={selectedEntry.garmentType}
        storeName={selectedEntry.storeName}
        garmentNote={selectedEntry.garmentNote}
        checkedAt={selectedEntry.createdAt}
        report={selectedEntry.report}
        onBackToHistory={() => setSelectedId(null)}
        onEditTable={() => onRecheckEntry(selectedEntry)}
        onStartNew={onGoToCheck}
      />
    );
  }

  const filteredEntries =
    filterType === 'all'
      ? entries
      : entries.filter((e) => e.garmentType === filterType);

  const presentTypes = Array.from(new Set(entries.map((e) => e.garmentType)));

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('ar-LY', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            سجل الفحوصات
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">
            كل القطع التي قمت بفحصها محفوظة هنا على جهازك للرجوع إليها في أي وقت.
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex items-center gap-2">
            {!confirmClearAll ? (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="text-xs font-semibold text-slate-500 hover:text-rose-700 min-h-[44px] px-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                مسح السجل بالكامل
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="px-3 py-2 min-h-[40px] rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  تأكيد المسح
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-3 py-2 min-h-[40px] rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  إلغاء
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Empty State */}
      {entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#F7F8FA] border border-slate-200 text-slate-400 flex items-center justify-center mx-auto">
            <HistoryIcon className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-lg font-bold text-slate-900">لا توجد فحوصات محفوظة بعد</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              عندما تفحص أي قطعة من Shein أو غيره، سيُحفظ المقاس الأنسب لك هنا تلقائياً.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToCheck}
            className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-4 h-4" />
            <span>فحص أول قطعة الآن</span>
          </button>
        </div>
      ) : (
        <>
          {/* Interactive Filter Controls (only shown when > 1 garment type exists) */}
          {presentTypes.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setFilterType('all')}
                className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  filterType === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                الكل ({entries.length})
              </button>
              {GARMENT_CONFIGS.filter((g) => presentTypes.includes(g.id)).map((g) => {
                const count = entries.filter((e) => e.garmentType === g.id).length;
                const active = filterType === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setFilterType(g.id)}
                    className={`px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {g.shortLabel} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Interactive History List */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
            {filteredEntries.map((entry) => {
              const best = entry.report.recommended;
              const style = getVerdictStyle(best.verdict);
              const isConfirming = confirmDeleteId === entry.id;

              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 px-4 sm:px-5 py-4 hover:bg-slate-50/70 transition-colors"
                >
                  {/* Main clickable tap area */}
                  <button
                    type="button"
                    onClick={() => setSelectedId(entry.id)}
                    className="flex-1 min-w-0 flex items-center gap-3.5 text-right cursor-pointer min-h-[52px]"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#F7F8FA] border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                      <GarmentIcon type={entry.garmentType} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm sm:text-base font-bold text-slate-900 truncate">
                          {entry.storeName}
                        </span>
                        {entry.garmentNote && (
                          <span className="text-xs sm:text-sm text-slate-500 truncate">
                            — {entry.garmentNote}
                          </span>
                        )}
                      </div>
                      {/* Clean unboxed metadata with middle dot */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span>{GARMENT_MAP[entry.garmentType].shortLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`font-semibold ${style.textClass}`}>
                          {best.verdict}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDate(entry.createdAt)}</span>
                      </div>
                    </div>

                    {/* Recommended Size Box */}
                    <div className="flex items-center gap-2 shrink-0 pl-1">
                      <div className="text-left">
                        <div className="text-[11px] text-slate-400">الأنسب</div>
                        <div
                          className="font-mono font-bold text-lg text-[#1D4ED8] tabular-nums leading-tight"
                          dir="ltr"
                        >
                          {best.size}
                        </div>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                    </div>
                  </button>

                  {/* Delete control with inline 2-step confirmation */}
                  <div className="shrink-0 flex items-center">
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteEntry(entry.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-2 min-h-[40px] rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          حذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2.5 py-2 min-h-[40px] rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label={`حذف فحص ${entry.storeName}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
