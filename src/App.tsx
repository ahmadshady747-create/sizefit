import { useState } from 'react';
import { History, Ruler, ScanSearch } from 'lucide-react';
import type { HistoryEntry, UserMeasurements } from './types/sizing';
import {
  addHistoryEntry,
  clearAllHistory,
  deleteHistoryEntry,
  hasAnyBodyMeasurements,
  loadHistory,
  loadMeasurements,
  saveMeasurements,
} from './utils/storage';
import { BrandTapeMark } from './components/GarmentIcons';
import { MeasurementsPage } from './components/MeasurementsPage';
import { CheckGarmentPage } from './components/CheckGarmentPage';
import { HistoryPage } from './components/HistoryPage';

type ActiveTab = 'check' | 'measurements' | 'history';

export default function App() {
  const [measurements, setMeasurements] = useState<UserMeasurements>(() => loadMeasurements());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [activeTab, setActiveTab] = useState<ActiveTab>(() =>
    hasAnyBodyMeasurements(loadMeasurements()) ? 'check' : 'measurements'
  );
  const [recheckEntry, setRecheckEntry] = useState<HistoryEntry | null>(null);
  const [checkSessionKey, setCheckSessionKey] = useState(0);

  const handleSaveMeasurements = (updated: UserMeasurements) => {
    const saved = saveMeasurements(updated);
    setMeasurements(saved);
  };

  const handleAddHistory = (entry: HistoryEntry) => {
    const updated = addHistoryEntry(entry);
    setHistory(updated);
  };

  const handleDeleteHistory = (id: string) => {
    setHistory(deleteHistoryEntry(id));
  };

  const handleClearHistory = () => {
    setHistory(clearAllHistory());
  };

  const handleRecheckFromHistory = (entry: HistoryEntry) => {
    setRecheckEntry(entry);
    setActiveTab('check');
  };

  const handleStartNewCheck = () => {
    setRecheckEntry(null);
    setCheckSessionKey((k) => k + 1);
    setActiveTab('check');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111827]">
      {/* Top Bar: Non-sticky on mobile (keeps mobile sticky height <= 8%), clean 3-zone bar on desktop */}
      <header className="bg-white border-b border-slate-200 md:sticky md:top-0 md:z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('check')}
            className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BrandTapeMark className="w-6 h-6 text-[#1D4ED8]" />
            <span>مقاسي</span>
          </button>

          {/* Zone 2: Desktop Single-Line Text Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-semibold"
            aria-label="التنقل الرئيسي"
          >
            <button
              type="button"
              onClick={() => setActiveTab('check')}
              className={`py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'check'
                  ? 'text-[#1D4ED8] border-[#1D4ED8]'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              فحص قطعة
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('measurements')}
              className={`py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'measurements'
                  ? 'text-[#1D4ED8] border-[#1D4ED8]'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              مقاساتي
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                activeTab === 'history'
                  ? 'text-[#1D4ED8] border-[#1D4ED8]'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
              }`}
            >
              السجل ({history.length})
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleStartNewCheck}
              className="px-4 py-2 min-h-[40px] rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              فحص جديد
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'measurements' && (
          <MeasurementsPage
            measurements={measurements}
            onSave={handleSaveMeasurements}
            onGoToCheck={() => {
              setActiveTab('check');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'check' && (
          <CheckGarmentPage
            key={checkSessionKey}
            measurements={measurements}
            initialRecheckEntry={recheckEntry}
            onClearInitialRecheck={() => setRecheckEntry(null)}
            onSaveHistory={handleAddHistory}
            onGoToMeasurements={() => {
              setActiveTab('measurements');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'history' && (
          <HistoryPage
            entries={history}
            onDeleteEntry={handleDeleteHistory}
            onClearAll={handleClearHistory}
            onRecheckEntry={handleRecheckFromHistory}
            onGoToCheck={handleStartNewCheck}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>مقاسي — SizeFit</span>
          <span>جميع مقاساتك وسجلك محفوظة محلياً على جهازك فقط</span>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Thumb-Zone Navigation Bar (64px height, single fixed surface) */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-3 h-16">
          <button
            type="button"
            onClick={() => {
              setActiveTab('check');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors cursor-pointer ${
              activeTab === 'check' ? 'text-[#1D4ED8]' : 'text-slate-500'
            }`}
          >
            <ScanSearch className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">فحص قطعة</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('measurements');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors cursor-pointer ${
              activeTab === 'measurements' ? 'text-[#1D4ED8]' : 'text-slate-500'
            }`}
          >
            <Ruler className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">مقاساتي</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('history');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center gap-1 min-h-[48px] transition-colors cursor-pointer ${
              activeTab === 'history' ? 'text-[#1D4ED8]' : 'text-slate-500'
            }`}
          >
            <History className="w-5 h-5" />
            <span className="text-[11px] font-bold whitespace-nowrap">
              السجل {history.length > 0 ? `(${history.length})` : ''}
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
}
