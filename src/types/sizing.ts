export type FitPreference = 'slim' | 'regular' | 'loose';

export type GarmentType = 'tshirt' | 'shirt' | 'hoodie' | 'jacket' | 'pants' | 'dress';

export type MeasurementBasis = 'garment' | 'body';

export type MeasurementKey =
  | 'height'
  | 'weight'
  | 'chest'
  | 'waist'
  | 'hips'
  | 'shoulder'
  | 'sleeve'
  | 'inseam';

export type ChartColumnKey =
  | 'chest'
  | 'waist'
  | 'hips'
  | 'shoulder'
  | 'sleeve'
  | 'length'
  | 'inseam';

export type FitVerdict =
  | 'ضيق جداً'
  | 'ضيق'
  | 'مناسب تماماً'
  | 'مريح'
  | 'واسع'
  | 'واسع جداً';

export interface UserMeasurements {
  height: number | null;
  weight: number | null;
  chest: number | null;
  waist: number | null;
  hips: number | null;
  shoulder: number | null;
  sleeve: number | null;
  inseam: number | null;
  preferredFit: FitPreference;
  updatedAt?: string;
}

export interface SizeChartRow {
  id: string;
  size: string;
  chest: number | null;
  waist: number | null;
  hips: number | null;
  shoulder: number | null;
  sleeve: number | null;
  length: number | null;
  inseam: number | null;
}

export interface DimensionComparison {
  key: ChartColumnKey;
  label: string;
  garmentValue: number;
  bodyValue: number;
  diff: number;
  verdict: FitVerdict;
  position: number; // -2 (very tight) to +2 (very loose)
  weight: number;
}

export interface SizeAnalysisResult {
  rowId: string;
  size: string;
  verdict: FitVerdict;
  score: number; // lower is closer to ideal fit
  position: number; // -2 to +2 overall tightness/looseness
  comparisons: DimensionComparison[];
  lengthValue: number | null;
  hasSufficientData: boolean;
}

export interface FitAnalysisReport {
  recommended: SizeAnalysisResult;
  alternative: SizeAnalysisResult | null;
  allSizes: SizeAnalysisResult[];
  explanation: string;
  watchOut: string | null;
  alternativeReason: string | null;
  basisUsed: MeasurementBasis;
  missingBodyFields: string[];
}

export interface HistoryEntry {
  id: string;
  createdAt: string;
  garmentType: GarmentType;
  storeName: string;
  garmentNote?: string;
  measurementBasis: MeasurementBasis;
  rows: SizeChartRow[];
  userMeasurementsSnapshot: UserMeasurements;
  report: FitAnalysisReport;
}

export interface GarmentConfig {
  id: GarmentType;
  label: string;
  shortLabel: string;
  defaultColumns: ChartColumnKey[];
  coreBodyFields: MeasurementKey[];
}

export const GARMENT_CONFIGS: GarmentConfig[] = [
  {
    id: 'tshirt',
    label: 'تيشيرت',
    shortLabel: 'تيشيرت',
    defaultColumns: ['chest', 'shoulder', 'sleeve', 'length'],
    coreBodyFields: ['chest', 'shoulder'],
  },
  {
    id: 'shirt',
    label: 'قميص',
    shortLabel: 'قميص',
    defaultColumns: ['chest', 'shoulder', 'waist', 'sleeve', 'length'],
    coreBodyFields: ['chest', 'shoulder', 'sleeve'],
  },
  {
    id: 'hoodie',
    label: 'هودي / سويتشيرت',
    shortLabel: 'هودي',
    defaultColumns: ['chest', 'shoulder', 'sleeve', 'length'],
    coreBodyFields: ['chest', 'shoulder', 'sleeve'],
  },
  {
    id: 'jacket',
    label: 'جاكيت / معطف',
    shortLabel: 'جاكيت',
    defaultColumns: ['chest', 'shoulder', 'sleeve', 'length'],
    coreBodyFields: ['chest', 'shoulder', 'sleeve'],
  },
  {
    id: 'pants',
    label: 'بنطلون',
    shortLabel: 'بنطلون',
    defaultColumns: ['waist', 'hips', 'inseam', 'length'],
    coreBodyFields: ['waist', 'hips', 'inseam'],
  },
  {
    id: 'dress',
    label: 'فستان',
    shortLabel: 'فستان',
    defaultColumns: ['chest', 'waist', 'hips', 'shoulder', 'length'],
    coreBodyFields: ['chest', 'waist', 'hips'],
  },
];

export const GARMENT_MAP: Record<GarmentType, GarmentConfig> = GARMENT_CONFIGS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<GarmentType, GarmentConfig>
);

export const CHART_COLUMN_LABELS: Record<ChartColumnKey, string> = {
  chest: 'الصدر',
  waist: 'الخصر',
  hips: 'الأرداف',
  shoulder: 'الكتف',
  sleeve: 'الكم',
  length: 'الطول',
  inseam: 'الساق الداخلي',
};

export const POPULAR_STORES = [
  'Shein',
  'Zara',
  'LC Waikiki',
  'Defacto',
  'H&M',
  'Trendyol',
  'Pull&Bear',
  'Nike',
];

export interface MeasurementFieldMeta {
  key: MeasurementKey;
  label: string;
  unit: string;
  placeholder: string;
  min: number;
  max: number;
  guideTitle: string;
  guideSteps: string;
  guideTip: string;
}

export const MEASUREMENT_FIELDS: MeasurementFieldMeta[] = [
  {
    key: 'height',
    label: 'الطول',
    unit: 'سم',
    placeholder: '175',
    min: 110,
    max: 230,
    guideTitle: 'كيف تقيس طولك؟',
    guideSteps: 'قف حافي القدمين وظهرك ملاصق للحائط باستقامة، وضع مسطرة فوق رأسك ثم قس المسافة من العلامة حتى الأرض.',
    guideTip: 'يفضّل القياس في الصباح للحصول على أدق رقم.',
  },
  {
    key: 'weight',
    label: 'الوزن',
    unit: 'كجم',
    placeholder: '76',
    min: 30,
    max: 220,
    guideTitle: 'قياس الوزن',
    guideSteps: 'استخدم ميزاناً على أرض مستوية وبملابس خفيفة.',
    guideTip: 'الوزن يساعد كمرجع عام بجانب قياسات الشريط.',
  },
  {
    key: 'chest',
    label: 'محيط الصدر',
    unit: 'سم',
    placeholder: '98',
    min: 60,
    max: 180,
    guideTitle: 'كيف تقيس محيط الصدر؟',
    guideSteps: 'لف شريط القياس بشكل أفقي حول أعرض جزء في الصدر وتحت الإبطين مباشرة، مع ترك ذراعيك مسترخيتين.',
    guideTip: 'تنفس بشكل طبيعي ولا تشد الشريط بقوة على الجسم.',
  },
  {
    key: 'waist',
    label: 'محيط الخصر',
    unit: 'سم',
    placeholder: '84',
    min: 50,
    max: 170,
    guideTitle: 'كيف تقيس محيط الخصر؟',
    guideSteps: 'لف الشريط حول أضيق منطقة في منتصف البطن (فوق السرة بحوالي 2 سم للقمصان، أو عند مكان حزام البنطلون).',
    guideTip: 'لا تشفط بطنك أثناء القياس حتى لا يطلع المقاس أضيق من الواقع.',
  },
  {
    key: 'hips',
    label: 'محيط الأرداف',
    unit: 'سم',
    placeholder: '100',
    min: 65,
    max: 180,
    guideTitle: 'كيف تقيس محيط الأرداف؟',
    guideSteps: 'قف وقدماك متقاربتان ولف شريط القياس أفقياً حول أعرض منطقة في الأرداف والحوض.',
    guideTip: 'مهم جداً عند شراء البناطيل والفساتين.',
  },
  {
    key: 'shoulder',
    label: 'عرض الكتفين',
    unit: 'سم',
    placeholder: '45',
    min: 30,
    max: 70,
    guideTitle: 'كيف تقيس عرض الكتفين؟',
    guideSteps: 'قس من أعلى الظهر بخط مستقيم من طرف عظمة الكتف اليمنى إلى طرف عظمة الكتف اليسرى.',
    guideTip: 'يمكنك أيضاً قياس قميص مريح عندك من خياطة الكتف إلى الكتف.',
  },
  {
    key: 'sleeve',
    label: 'طول الكم',
    unit: 'سم',
    placeholder: '63',
    min: 40,
    max: 90,
    guideTitle: 'كيف تقيس طول الكم؟',
    guideSteps: 'ابدأ الشريط من طرف عظمة الكتف العلوية نزولاً بمحاذاة الذراع (مع انحناءة خفيفة في الكوع) حتى عظمة الرسغ.',
    guideTip: 'ضروري لتجنب الأكمام القصيرة في القمصان والجاكيتات.',
  },
  {
    key: 'inseam',
    label: 'طول الساق الداخلي',
    unit: 'سم',
    placeholder: '79',
    min: 50,
    max: 110,
    guideTitle: 'كيف تقيس طول الساق الداخلي؟',
    guideSteps: 'قس من أعلى الفخذ الداخلي نزولاً بخط مستقيم على طول الساق من الداخل حتى الكاحل.',
    guideTip: 'أسهل طريقة: قس ساق بنطلون يناسبك من الخياطة الداخلية الوسطى حتى أسفل الرجل.',
  },
];

export const FIT_PREFERENCE_OPTIONS: Array<{
  id: FitPreference;
  label: string;
  description: string;
}> = [
  { id: 'slim', label: 'مفصّل (ضيق)', description: 'قريب من الجسم ومرتب' },
  { id: 'regular', label: 'عادي (مريح)', description: 'توازن مريح للحركة اليومية' },
  { id: 'loose', label: 'واسع (فضفاض)', description: 'وسع إضافي وراحة أكبر' },
];

export const EMPTY_MEASUREMENTS: UserMeasurements = {
  height: null,
  weight: null,
  chest: null,
  waist: null,
  hips: null,
  shoulder: null,
  sleeve: null,
  inseam: null,
  preferredFit: 'regular',
};
