import { EMPTY_MEASUREMENTS, type HistoryEntry, type UserMeasurements } from '../types/sizing';

const MEASUREMENTS_KEY = 'maqasi_measurements_v1';
const HISTORY_KEY = 'maqasi_history_v1';

export function loadMeasurements(): UserMeasurements {
  try {
    const raw = window.localStorage.getItem(MEASUREMENTS_KEY);
    if (!raw) return { ...EMPTY_MEASUREMENTS };
    const parsed = JSON.parse(raw) as Partial<UserMeasurements>;
    return {
      height: typeof parsed.height === 'number' ? parsed.height : null,
      weight: typeof parsed.weight === 'number' ? parsed.weight : null,
      chest: typeof parsed.chest === 'number' ? parsed.chest : null,
      waist: typeof parsed.waist === 'number' ? parsed.waist : null,
      hips: typeof parsed.hips === 'number' ? parsed.hips : null,
      shoulder: typeof parsed.shoulder === 'number' ? parsed.shoulder : null,
      sleeve: typeof parsed.sleeve === 'number' ? parsed.sleeve : null,
      inseam: typeof parsed.inseam === 'number' ? parsed.inseam : null,
      preferredFit:
        parsed.preferredFit === 'slim' || parsed.preferredFit === 'loose'
          ? parsed.preferredFit
          : 'regular',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : undefined,
    };
  } catch {
    return { ...EMPTY_MEASUREMENTS };
  }
}

export function saveMeasurements(measurements: UserMeasurements): UserMeasurements {
  const payload: UserMeasurements = {
    ...measurements,
    updatedAt: new Date().toISOString(),
  };
  try {
    window.localStorage.setItem(MEASUREMENTS_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return payload;
}

export function hasAnyBodyMeasurements(m: UserMeasurements): boolean {
  return (
    m.chest !== null ||
    m.waist !== null ||
    m.hips !== null ||
    m.shoulder !== null ||
    m.sleeve !== null ||
    m.inseam !== null
  );
}

export function countSavedMeasurements(m: UserMeasurements): number {
  const keys: Array<keyof UserMeasurements> = [
    'height',
    'weight',
    'chest',
    'waist',
    'hips',
    'shoulder',
    'sleeve',
    'inseam',
  ];
  return keys.filter((k) => m[k] !== null && m[k] !== undefined).length;
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as HistoryEntry[];
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(entries.slice(0, 60)));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function addHistoryEntry(entry: HistoryEntry): HistoryEntry[] {
  const existing = loadHistory();
  const updated = [entry, ...existing.filter((item) => item.id !== entry.id)];
  saveHistory(updated);
  return updated;
}

export function deleteHistoryEntry(id: string): HistoryEntry[] {
  const updated = loadHistory().filter((item) => item.id !== id);
  saveHistory(updated);
  return updated;
}

export function clearAllHistory(): HistoryEntry[] {
  saveHistory([]);
  return [];
}
