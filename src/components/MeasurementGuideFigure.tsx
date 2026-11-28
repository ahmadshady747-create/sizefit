import { MEASUREMENT_FIELDS, type MeasurementKey } from '../types/sizing';

interface MeasurementGuideFigureProps {
  activeKey: MeasurementKey;
  onSelectKey: (key: MeasurementKey) => void;
}

export function MeasurementGuideFigure({
  activeKey,
  onSelectKey,
}: MeasurementGuideFigureProps) {
  const activeMeta =
    MEASUREMENT_FIELDS.find((f) => f.key === activeKey) ?? MEASUREMENT_FIELDS[2];

  const isHighlighted = (key: MeasurementKey) => activeKey === key;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-slate-900">دليل القياس الصحيح</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            اضغط على أي خانة أو جزء بالرسم لتوضيح مكان الشريط
          </p>
        </div>
        <span className="text-xs font-semibold text-[#1D4ED8] whitespace-nowrap shrink-0">
          {activeMeta.label}
        </span>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row lg:flex-col items-center gap-5">
        {/* Clean Anatomical Vector Silhouette */}
        <div className="w-44 shrink-0 bg-[#F7F8FA] rounded-xl p-3 flex items-center justify-center">
          <svg
            viewBox="0 0 180 280"
            className="w-full h-auto max-h-60 select-none"
            role="img"
            aria-label={`موضع قياس ${activeMeta.label}`}
          >
            {/* Base human silhouette */}
            <circle cx="90" cy="30" r="16" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.5" />
            <path
              d="M82 46V54L56 62C49 64 45 70 43 78L31 136C30 141 34 145 38 144L49 140L57 96L61 138L56 168L63 254C63 259 68 262 73 262C78 262 81 258 82 252L88 184H92L98 252C99 258 102 262 107 262C112 262 117 259 117 254L124 168L119 138L123 96L131 140L142 144C146 145 150 141 149 136L137 78C135 70 131 64 124 62L98 54V46"
              fill="#E2E8F0"
              stroke="#94A3B8"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />

            {/* Height line */}
            <g
              onClick={() => onSelectKey('height')}
              className="cursor-pointer"
              opacity={isHighlighted('height') ? 1 : 0.3}
            >
              <line
                x1="18"
                y1="14"
                x2="18"
                y2="262"
                stroke={isHighlighted('height') ? '#1D4ED8' : '#64748B'}
                strokeWidth={isHighlighted('height') ? '2.5' : '1.5'}
                strokeDasharray="4 3"
              />
              <line x1="12" y1="14" x2="24" y2="14" stroke={isHighlighted('height') ? '#1D4ED8' : '#64748B'} strokeWidth="2" />
              <line x1="12" y1="262" x2="24" y2="262" stroke={isHighlighted('height') ? '#1D4ED8' : '#64748B'} strokeWidth="2" />
            </g>

            {/* Shoulder line */}
            <g
              onClick={() => onSelectKey('shoulder')}
              className="cursor-pointer"
              opacity={isHighlighted('shoulder') ? 1 : 0.35}
            >
              <line
                x1="48"
                y1="62"
                x2="132"
                y2="62"
                stroke={isHighlighted('shoulder') ? '#1D4ED8' : '#64748B'}
                strokeWidth={isHighlighted('shoulder') ? '3' : '1.6'}
                strokeLinecap="round"
              />
              <circle cx="48" cy="62" r={isHighlighted('shoulder') ? '4' : '2.5'} fill={isHighlighted('shoulder') ? '#1D4ED8' : '#64748B'} />
              <circle cx="132" cy="62" r={isHighlighted('shoulder') ? '4' : '2.5'} fill={isHighlighted('shoulder') ? '#1D4ED8' : '#64748B'} />
            </g>

            {/* Chest band */}
            <g
              onClick={() => onSelectKey('chest')}
              className="cursor-pointer"
              opacity={isHighlighted('chest') ? 1 : 0.35}
            >
              <path
                d="M57 90 Q90 98 123 90"
                fill="none"
                stroke={isHighlighted('chest') ? '#1D4ED8' : '#64748B'}
                strokeWidth={isHighlighted('chest') ? '3.5' : '1.8'}
                strokeLinecap="round"
              />
              {isHighlighted('chest') && (
                <path
                  d="M57 90 Q90 83 123 90"
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  opacity="0.55"
                />
              )}
            </g>

            {/* Waist band */}
            <g
              onClick={() => onSelectKey('waist')}
              className="cursor-pointer"
              opacity={isHighlighted('waist') ? 1 : 0.35}
            >
              <path
                d="M61 124 Q90 131 119 124"
                fill="none"
                stroke={isHighlighted('waist') ? '#1D4ED8' : '#64748B'}
                strokeWidth={isHighlighted('waist') ? '3.5' : '1.8'}
                strokeLinecap="round"
              />
              {isHighlighted('waist') && (
                <path
                  d="M61 124 Q90 118 119 124"
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  opacity="0.55"
                />
              )}
            </g>

            {/* Hips band */}
            <g
              onClick={() => onSelectKey('hips')}
              className="cursor-pointer"
              opacity={isHighlighted('hips') ? 1 : 0.35}
            >
              <path
                d="M56 156 Q90 164 124 156"
                fill="none"
                stroke={isHighlighted('hips') ? '#1D4ED8' : '#64748B'}
                strokeWidth={isHighlighted('hips') ? '3.5' : '1.8'}
                strokeLinecap="round"
              />
              {isHighlighted('hips') && (
                <path
                  d="M56 156 Q90 149 124 156"
                  fill="none"
                  stroke="#1D4ED8"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  opacity="0.55"
                />
              )}
            </g>

            {/* Sleeve line */}
            <g
              onClick={() => onSelectKey('sleeve')}
              className="cursor-pointer"
              opacity={isHighlighted('sleeve') ? 1 : 0.35}
            >
              <path
                d="M134 65 L149 138"
                fill="none"
                stroke={isHighlighted('sleeve') ? '#1D4ED8' : '#64748B'}
                strokeWidth={isHighlighted('sleeve') ? '3.2' : '1.6'}
                strokeLinecap="round"
              />
              <circle cx="134" cy="65" r={isHighlighted('sleeve') ? '3.5' : '2'} fill={isHighlighted('sleeve') ? '#1D4ED8' : '#64748B'} />
              <circle cx="149" cy="138" r={isHighlighted('sleeve') ? '3.5' : '2'} fill={isHighlighted('sleeve') ? '#1D4ED8' : '#64748B'} />
            </g>

            {/* Inseam line */}
            <g
              onClick={() => onSelectKey('inseam')}
              className="cursor-pointer"
              opacity={isHighlighted('inseam') ? 1 : 0.35}
            >
              <line
                x1="90"
                y1="176"
                x2="96"
                y2="256"
                stroke={isHighlighted('inseam') ? '#1D4ED8' : '#64748B'}
                strokeWidth={isHighlighted('inseam') ? '3.2' : '1.6'}
                strokeLinecap="round"
              />
              <circle cx="90" cy="176" r={isHighlighted('inseam') ? '3.5' : '2'} fill={isHighlighted('inseam') ? '#1D4ED8' : '#64748B'} />
              <circle cx="96" cy="256" r={isHighlighted('inseam') ? '3.5' : '2'} fill={isHighlighted('inseam') ? '#1D4ED8' : '#64748B'} />
            </g>

            {/* Weight scale base hint */}
            {isHighlighted('weight') && (
              <g>
                <rect x="48" y="264" width="84" height="10" rx="3" fill="#1D4ED8" opacity="0.18" stroke="#1D4ED8" strokeWidth="1.5" />
              </g>
            )}
          </svg>
        </div>

        {/* Instruction Copy */}
        <div className="flex-1 w-full space-y-2.5 text-right">
          <div className="text-sm font-bold text-slate-900">{activeMeta.guideTitle}</div>
          <p className="text-sm text-slate-600 leading-relaxed">{activeMeta.guideSteps}</p>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100 leading-relaxed">
            نصيحة: {activeMeta.guideTip}
          </p>
        </div>
      </div>

      {/* Quick topic switcher buttons */}
      <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-1.5">
        {MEASUREMENT_FIELDS.map((field) => {
          const active = field.key === activeKey;
          return (
            <button
              key={field.key}
              type="button"
              onClick={() => onSelectKey(field.key)}
              className={`px-3 py-1.5 min-h-[36px] text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {field.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
