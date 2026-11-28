import {
  CHART_COLUMN_LABELS,
  GARMENT_MAP,
  type ChartColumnKey,
  type DimensionComparison,
  type FitAnalysisReport,
  type FitPreference,
  type FitVerdict,
  type GarmentType,
  type MeasurementBasis,
  type SizeAnalysisResult,
  type SizeChartRow,
  type UserMeasurements,
} from '../types/sizing';

interface EaseRule {
  minComfortable: number; // garment - body lower edge of "مناسب تماماً"
  idealCenter: number; // sweet spot for regular fit
  maxPerfect: number; // upper edge of "مناسب تماماً"
  maxComfortable: number; // upper edge of "مريح"
  maxLoose: number; // upper edge of "واسع" (above is "واسع جداً")
  minTight: number; // below minComfortable down to minTight is "ضيق", below is "ضيق جداً"
  weight: number; // relative importance for this garment
  fitShiftFactor: number; // how strongly slim/loose preference shifts ideal ease
}

type ComparableKey = Exclude<ChartColumnKey, 'length'>;

const GARMENT_EASE_RULES: Record<GarmentType, Partial<Record<ComparableKey, EaseRule>>> = {
  tshirt: {
    chest: { minTight: -1, minComfortable: 3, idealCenter: 7, maxPerfect: 9, maxComfortable: 13, maxLoose: 18, weight: 0.52, fitShiftFactor: 1.0 },
    shoulder: { minTight: -2.5, minComfortable: -0.5, idealCenter: 1.5, maxPerfect: 3, maxComfortable: 5, maxLoose: 7.5, weight: 0.25, fitShiftFactor: 0.5 },
    waist: { minTight: 0, minComfortable: 4, idealCenter: 9, maxPerfect: 12, maxComfortable: 16, maxLoose: 22, weight: 0.13, fitShiftFactor: 0.8 },
    sleeve: { minTight: -4, minComfortable: -2, idealCenter: 0, maxPerfect: 2, maxComfortable: 4, maxLoose: 6, weight: 0.1, fitShiftFactor: 0.2 },
  },
  shirt: {
    chest: { minTight: 0, minComfortable: 2.5, idealCenter: 6, maxPerfect: 8, maxComfortable: 11.5, maxLoose: 16, weight: 0.45, fitShiftFactor: 1.0 },
    shoulder: { minTight: -2, minComfortable: -0.5, idealCenter: 1, maxPerfect: 2.5, maxComfortable: 4, maxLoose: 6, weight: 0.25, fitShiftFactor: 0.4 },
    waist: { minTight: 0, minComfortable: 3, idealCenter: 7, maxPerfect: 10, maxComfortable: 14, maxLoose: 19, weight: 0.15, fitShiftFactor: 0.8 },
    sleeve: { minTight: -3.5, minComfortable: -1.5, idealCenter: 0.5, maxPerfect: 2, maxComfortable: 3.5, maxLoose: 5.5, weight: 0.15, fitShiftFactor: 0.2 },
  },
  hoodie: {
    chest: { minTight: 3, minComfortable: 7, idealCenter: 12, maxPerfect: 16, maxComfortable: 21, maxLoose: 27, weight: 0.5, fitShiftFactor: 1.2 },
    shoulder: { minTight: -1.5, minComfortable: 0.5, idealCenter: 3, maxPerfect: 5.5, maxComfortable: 8, maxLoose: 11, weight: 0.25, fitShiftFactor: 0.6 },
    waist: { minTight: 2, minComfortable: 6, idealCenter: 12, maxPerfect: 16, maxComfortable: 21, maxLoose: 27, weight: 0.12, fitShiftFactor: 0.9 },
    sleeve: { minTight: -3.5, minComfortable: -1.5, idealCenter: 1, maxPerfect: 3, maxComfortable: 5, maxLoose: 7.5, weight: 0.13, fitShiftFactor: 0.3 },
  },
  jacket: {
    chest: { minTight: 3, minComfortable: 7, idealCenter: 11, maxPerfect: 14, maxComfortable: 18, maxLoose: 24, weight: 0.46, fitShiftFactor: 1.0 },
    shoulder: { minTight: -1.5, minComfortable: 0.5, idealCenter: 2, maxPerfect: 3.5, maxComfortable: 5.5, maxLoose: 8, weight: 0.28, fitShiftFactor: 0.5 },
    waist: { minTight: 2, minComfortable: 6, idealCenter: 10, maxPerfect: 14, maxComfortable: 18, maxLoose: 24, weight: 0.11, fitShiftFactor: 0.8 },
    sleeve: { minTight: -3, minComfortable: -1, idealCenter: 1, maxPerfect: 2.5, maxComfortable: 4.5, maxLoose: 6.5, weight: 0.15, fitShiftFactor: 0.2 },
  },
  pants: {
    waist: { minTight: -3, minComfortable: -0.5, idealCenter: 1.5, maxPerfect: 3.5, maxComfortable: 5.5, maxLoose: 8.5, weight: 0.52, fitShiftFactor: 0.6 },
    hips: { minTight: -1, minComfortable: 2.5, idealCenter: 6, maxPerfect: 9, maxComfortable: 13, maxLoose: 18, weight: 0.33, fitShiftFactor: 0.9 },
    inseam: { minTight: -5, minComfortable: -2, idealCenter: 0.5, maxPerfect: 3, maxComfortable: 5.5, maxLoose: 8.5, weight: 0.15, fitShiftFactor: 0.1 },
  },
  dress: {
    chest: { minTight: -1, minComfortable: 2, idealCenter: 5, maxPerfect: 7.5, maxComfortable: 11, maxLoose: 15, weight: 0.35, fitShiftFactor: 0.8 },
    waist: { minTight: -1, minComfortable: 2, idealCenter: 5.5, maxPerfect: 8.5, maxComfortable: 12, maxLoose: 17, weight: 0.33, fitShiftFactor: 0.9 },
    hips: { minTight: -1, minComfortable: 3, idealCenter: 6.5, maxPerfect: 10, maxComfortable: 14, maxLoose: 20, weight: 0.24, fitShiftFactor: 0.9 },
    shoulder: { minTight: -2, minComfortable: -0.5, idealCenter: 1, maxPerfect: 2, maxComfortable: 3.5, maxLoose: 5.5, weight: 0.08, fitShiftFactor: 0.3 },
  },
};

const BODY_CHART_EASE_RULE: Record<ComparableKey, EaseRule> = {
  chest: { minTight: -5, minComfortable: -2, idealCenter: 0, maxPerfect: 2.5, maxComfortable: 5, maxLoose: 9, weight: 0.42, fitShiftFactor: 0.6 },
  waist: { minTight: -4.5, minComfortable: -1.5, idealCenter: 0, maxPerfect: 2.5, maxComfortable: 5, maxLoose: 8.5, weight: 0.35, fitShiftFactor: 0.5 },
  hips: { minTight: -5, minComfortable: -2, idealCenter: 0, maxPerfect: 3, maxComfortable: 6, maxLoose: 10, weight: 0.25, fitShiftFactor: 0.5 },
  shoulder: { minTight: -2.5, minComfortable: -1, idealCenter: 0, maxPerfect: 1.5, maxComfortable: 3, maxLoose: 5, weight: 0.2, fitShiftFactor: 0.3 },
  sleeve: { minTight: -3.5, minComfortable: -1.5, idealCenter: 0, maxPerfect: 2, maxComfortable: 3.5, maxLoose: 5.5, weight: 0.14, fitShiftFactor: 0.2 },
  inseam: { minTight: -4.5, minComfortable: -2, idealCenter: 0, maxPerfect: 2.5, maxComfortable: 5, maxLoose: 8, weight: 0.16, fitShiftFactor: 0.1 },
};

function getPreferenceShift(fit: FitPreference): number {
  if (fit === 'slim') return -2.2;
  if (fit === 'loose') return 3.2;
  return 0;
}

function classifyDifference(diff: number, rule: EaseRule, fitPref: FitPreference): {
  verdict: FitVerdict;
  position: number;
  penalty: number;
} {
  const shift = getPreferenceShift(fitPref) * rule.fitShiftFactor;
  const minTight = rule.minTight + shift * 0.45;
  const minComfortable = rule.minComfortable + shift * 0.75;
  const idealCenter = rule.idealCenter + shift;
  const maxPerfect = rule.maxPerfect + shift;
  const maxComfortable = rule.maxComfortable + shift;
  const maxLoose = rule.maxLoose + shift;

  let verdict: FitVerdict;
  let position: number;

  if (diff < minTight) {
    verdict = 'ضيق جداً';
    position = -2;
  } else if (diff < minComfortable) {
    verdict = 'ضيق';
    position = -1;
  } else if (diff <= maxPerfect) {
    verdict = 'مناسب تماماً';
    position = 0;
  } else if (diff <= maxComfortable) {
    verdict = 'مريح';
    position = 0.65;
  } else if (diff <= maxLoose) {
    verdict = 'واسع';
    position = 1.35;
  } else {
    verdict = 'واسع جداً';
    position = 2;
  }

  // Penalty heavily discourages unwearably tight sizes compared to slightly roomy ones
  const deltaFromIdeal = diff - idealCenter;
  let penalty = Math.abs(deltaFromIdeal);

  if (verdict === 'ضيق جداً') {
    penalty = penalty * 2.5 + 14;
  } else if (verdict === 'ضيق') {
    penalty = penalty * 1.65 + 5;
  } else if (verdict === 'مناسب تماماً') {
    penalty = penalty * 0.55;
  } else if (verdict === 'مريح') {
    penalty = penalty * 0.85 + 1.2;
  } else if (verdict === 'واسع') {
    penalty = penalty * 1.1 + 4;
  } else {
    penalty = penalty * 1.45 + 10;
  }

  return { verdict, position, penalty };
}

function mapPositionToVerdict(position: number, hasVeryTightCore: boolean, hasTightCore: boolean): FitVerdict {
  if (hasVeryTightCore || position <= -1.35) return 'ضيق جداً';
  if (hasTightCore && position < -0.25) return 'ضيق';
  if (position < -0.55) return 'ضيق';
  if (position <= 0.35) return 'مناسب تماماً';
  if (position <= 0.95) return 'مريح';
  if (position <= 1.55) return 'واسع';
  return 'واسع جداً';
}

export function formatSignedDiff(diff: number): string {
  const rounded = Math.round(diff * 10) / 10;
  if (rounded === 0) return '0 سم';
  return rounded > 0 ? `+${rounded} سم` : `${rounded} سم`;
}

function buildLibyanExplanation(
  best: SizeAnalysisResult,
  alternative: SizeAnalysisResult | null,
  garmentType: GarmentType,
  preferredFit: FitPreference,
  basis: MeasurementBasis
): { explanation: string; watchOut: string | null; alternativeReason: string | null } {
  const garmentLabel = GARMENT_MAP[garmentType].label;
  const fitLabelAr =
    preferredFit === 'slim'
      ? 'اللبس المفصّل'
      : preferredFit === 'loose'
        ? 'اللبس الواسع والمريح'
        : 'اللبس العادي المريح';

  if (!best.hasSufficientData || best.comparisons.length === 0) {
    return {
      explanation: `رشّحنا لك مقاس ${best.size} كأقرب خيار متوفر، لكن تنقصنا بعض مقاسات جسمك الأساسية عشان نعطيك دقة أعلى في هذا الـ${garmentLabel}.`,
      watchOut: 'أضف مقاسات الصدر والخصر والكتف في صفحة "مقاساتي" لتحصل على تحليل مضبوط بالملي.',
      alternativeReason: alternative
        ? `مقاس ${alternative.size} هو البديل القريب لو تحب تجربة خيار ثاني.`
        : null,
    };
  }

  const primary = best.comparisons[0];
  const secondary = best.comparisons[1];

  let opening = '';
  if (best.verdict === 'مناسب تماماً') {
    opening = `مقاس ${best.size} هو الأنسب ليك تماماً وجاي مضبوط على ذوقك في ${fitLabelAr}.`;
  } else if (best.verdict === 'مريح') {
    opening = `مقاس ${best.size} خيار مريح وممتاز ليك، بيعطيك راحة حلوة في الحركة من غير ما يكون مبهدل.`;
  } else if (best.verdict === 'واسع') {
    opening = `مقاس ${best.size} هو أفضل خيار متوفر في الجدول، وبيجيك واسع شوية لكن أريح من المقاس الأصغر اللي ممكن يضايقك.`;
  } else if (best.verdict === 'ضيق') {
    opening = `مقاس ${best.size} هو الأقرب لمقاساتك لكن خليك عارف إنه بيجي شاد شوية، خاصة لو القماش ما فيهش مطة.`;
  } else if (best.verdict === 'ضيق جداً') {
    opening = `انتبه: حتى مقاس ${best.size} بيطلع ضيق عليك شوية في هذا الجدول؛ مقاسات القطعة هذه صغيرة مقارنة بجسمك.`;
  } else {
    opening = `مقاس ${best.size} هو الأقرب ليك من الجدول لكنه واسع بزيادة شوية، فممكن تحتاج تضييق بسيط أو تختار قصة أصغر.`;
  }

  const primaryDetail =
    basis === 'garment'
      ? `في ${primary.label} القطعة مقاسها ${primary.garmentValue} سم (${formatSignedDiff(primary.diff)} عن جسمك)، وهذا يعطي ${
          primary.verdict === 'مناسب تماماً'
            ? 'قعدة مضبوطة جداً'
            : primary.verdict === 'مريح'
              ? 'وسع مريح ومناسب'
              : primary.verdict === 'واسع' || primary.verdict === 'واسع جداً'
                ? 'وسع إضافي واضح'
                : 'شدّة بسيطة لازم تنتبه لها'
        }.`
      : `مقاس ${primary.label} في الجدول (${primary.garmentValue} سم) قريب جداً من مقاس جسمك (${primary.bodyValue} سم).`;

  const secondaryDetail = secondary
    ? ` وبالنسبة لـ${secondary.label} (${secondary.garmentValue} سم، الفرق ${formatSignedDiff(secondary.diff)}) وضعه ${secondary.verdict}.`
    : '';

  // Find something specific to watch out for
  const watchItems = best.comparisons.filter(
    (c) => c.verdict === 'ضيق جداً' || c.verdict === 'ضيق' || c.verdict === 'واسع جداً' || c.verdict === 'واسع'
  );

  let watchOut: string | null = null;
  if (watchItems.length > 0) {
    const firstIssue = watchItems[0];
    if (firstIssue.verdict === 'ضيق جداً' || firstIssue.verdict === 'ضيق') {
      watchOut = `خلي بالك من ${firstIssue.label}: الفرق ${formatSignedDiff(firstIssue.diff)} فقط (${firstIssue.verdict})، لو تحب وسع أكثر في المنطقة هذه أو القماش قطن بدون مطة، فكّر في المقاس الأكبر.`;
    } else {
      watchOut = `ملاحظة بسيطة على ${firstIssue.label}: بيجي ${firstIssue.verdict} شوية (${formatSignedDiff(firstIssue.diff)})، بس مش حيعمل مشكلة كبيرة في اللبس.`;
    }
  } else if (best.lengthValue !== null) {
    watchOut = `الطول الكلي للقطعة ${best.lengthValue} سم — تأكد إنه مناسب لطولك اللي تفضله في الـ${GARMENT_MAP[garmentType].shortLabel}.`;
  }

  let alternativeReason: string | null = null;
  if (alternative) {
    const altPrimary = alternative.comparisons[0];
    if (alternative.position > best.position) {
      alternativeReason = `لو تحب اللبس يكون أوسع شوية أو تلبس تحته حاجة، مقاس ${alternative.size} (${alternative.verdict})${
        altPrimary ? ` يعطيك ${formatSignedDiff(altPrimary.diff)} في ${altPrimary.label}` : ''
      }.`;
    } else if (alternative.position < best.position) {
      alternativeReason = `لو تفضّل القطعة تكون ماسكة ومفصّلة أكثر على الجسم، مقاس ${alternative.size} (${alternative.verdict})${
        altPrimary ? ` بفرق ${formatSignedDiff(altPrimary.diff)} في ${altPrimary.label}` : ''
      }.`;
    } else {
      alternativeReason = `مقاس ${alternative.size} خيار قريب جداً ونتيجته (${alternative.verdict}).`;
    }
  }

  return {
    explanation: `${opening} ${primaryDetail}${secondaryDetail}`,
    watchOut,
    alternativeReason,
  };
}

export function analyzeSizeChart(
  rows: SizeChartRow[],
  measurements: UserMeasurements,
  garmentType: GarmentType,
  basis: MeasurementBasis
): FitAnalysisReport {
  const rulesForGarment = GARMENT_EASE_RULES[garmentType];
  const comparableKeys: ComparableKey[] = ['chest', 'waist', 'hips', 'shoulder', 'sleeve', 'inseam'];

  // Identify missing core body measurements that exist in the chart
  const missingBodyFields: string[] = [];
  const coreKeys = GARMENT_MAP[garmentType].coreBodyFields;
  for (const key of coreKeys) {
    if (key === 'height' || key === 'weight') continue;
    const chartHasColumn = rows.some((r) => r[key] !== null);
    if (chartHasColumn && measurements[key] === null) {
      missingBodyFields.push(CHART_COLUMN_LABELS[key]);
    }
  }

  const allSizes: SizeAnalysisResult[] = rows.map((row) => {
    const comparisons: DimensionComparison[] = [];
    let totalWeight = 0;
    let weightedPenalty = 0;
    let weightedPosition = 0;
    let hasVeryTightCore = false;
    let hasTightCore = false;

    for (const key of comparableKeys) {
      const garmentValue = row[key];
      const bodyValue = measurements[key];
      if (garmentValue === null || bodyValue === null) continue;

      const rule =
        basis === 'body'
          ? {
              ...BODY_CHART_EASE_RULE[key],
              weight: rulesForGarment[key]?.weight ?? BODY_CHART_EASE_RULE[key].weight * 0.5,
            }
          : rulesForGarment[key] ?? {
              ...BODY_CHART_EASE_RULE[key],
              weight: 0.08,
            };

      const diff = Math.round((garmentValue - bodyValue) * 10) / 10;
      const { verdict, position, penalty } = classifyDifference(diff, rule, measurements.preferredFit);

      comparisons.push({
        key,
        label: CHART_COLUMN_LABELS[key],
        garmentValue,
        bodyValue,
        diff,
        verdict,
        position,
        weight: rule.weight,
      });

      totalWeight += rule.weight;
      weightedPenalty += penalty * rule.weight;
      weightedPosition += position * rule.weight;

      const isCore = rule.weight >= 0.25;
      if (isCore && verdict === 'ضيق جداً') hasVeryTightCore = true;
      if (isCore && verdict === 'ضيق') hasTightCore = true;
    }

    // Sort comparisons by importance weight descending so key numbers always appear first
    comparisons.sort((a, b) => b.weight - a.weight);

    if (comparisons.length === 0 || totalWeight === 0) {
      return {
        rowId: row.id,
        size: row.size,
        verdict: 'مريح',
        score: 999,
        position: 0,
        comparisons: [],
        lengthValue: row.length,
        hasSufficientData: false,
      };
    }

    const avgPenalty = weightedPenalty / totalWeight;
    const avgPosition = weightedPosition / totalWeight;
    const overallVerdict = mapPositionToVerdict(avgPosition, hasVeryTightCore, hasTightCore);

    return {
      rowId: row.id,
      size: row.size,
      verdict: overallVerdict,
      score: Math.round(avgPenalty * 100) / 100,
      position: Math.round(avgPosition * 100) / 100,
      comparisons,
      lengthValue: row.length,
      hasSufficientData: true,
    };
  });

  const ranked = [...allSizes].sort((a, b) => {
    if (a.hasSufficientData !== b.hasSufficientData) {
      return a.hasSufficientData ? -1 : 1;
    }
    return a.score - b.score;
  });

  const recommended = ranked[0];
  const alternative = ranked.length > 1 ? ranked[1] : null;

  const { explanation, watchOut, alternativeReason } = buildLibyanExplanation(
    recommended,
    alternative,
    garmentType,
    measurements.preferredFit,
    basis
  );

  return {
    recommended,
    alternative,
    allSizes,
    explanation,
    watchOut,
    alternativeReason,
    basisUsed: basis,
    missingBodyFields,
  };
}

export function getVerdictStyle(verdict: FitVerdict): {
  textClass: string;
  bgClass: string;
  borderClass: string;
  barColor: string;
  symbol: string;
} {
  switch (verdict) {
    case 'مناسب تماماً':
      return {
        textClass: 'text-emerald-800',
        bgClass: 'bg-emerald-50',
        borderClass: 'border-emerald-200',
        barColor: 'bg-emerald-600',
        symbol: '✓',
      };
    case 'مريح':
      return {
        textClass: 'text-sky-800',
        bgClass: 'bg-sky-50',
        borderClass: 'border-sky-200',
        barColor: 'bg-sky-600',
        symbol: '○',
      };
    case 'ضيق':
      return {
        textClass: 'text-amber-800',
        bgClass: 'bg-amber-50',
        borderClass: 'border-amber-200',
        barColor: 'bg-amber-500',
        symbol: '!',
      };
    case 'ضيق جداً':
      return {
        textClass: 'text-rose-800',
        bgClass: 'bg-rose-50',
        borderClass: 'border-rose-200',
        barColor: 'bg-rose-600',
        symbol: '×',
      };
    case 'واسع':
      return {
        textClass: 'text-indigo-800',
        bgClass: 'bg-indigo-50',
        borderClass: 'border-indigo-200',
        barColor: 'bg-indigo-500',
        symbol: '↔',
      };
    case 'واسع جداً':
      return {
        textClass: 'text-slate-700',
        bgClass: 'bg-slate-100',
        borderClass: 'border-slate-300',
        barColor: 'bg-slate-500',
        symbol: '⇄',
      };
  }
}

export function createManualTemplateRows(garmentType: GarmentType): SizeChartRow[] {
  const sizes = garmentType === 'pants' ? ['30', '32', '34', '36'] : ['S', 'M', 'L', 'XL'];
  return sizes.map((size, idx) => ({
    id: `manual_${Date.now()}_${idx}`,
    size,
    chest: null,
    waist: null,
    hips: null,
    shoulder: null,
    sleeve: null,
    length: null,
    inseam: null,
  }));
}
