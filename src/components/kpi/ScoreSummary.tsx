interface Props {
  label: string;
  score: number;
  hint?: string;
  /** 期中：主管調整顯示「base±adjustment」 */
  breakdown?: { base: number; adjustment: number };
  /** 年終：KPI / 職能 / CARE 三維拆解 */
  yearendBreakdown?: { kpi: number; competency: number; care: number };
}

export default function ScoreSummary({
  label,
  score,
  hint,
  breakdown,
  yearendBreakdown,
}: Props) {
  const hasAdj = breakdown !== undefined && breakdown.adjustment !== 0;
  const hasYearend = yearendBreakdown !== undefined;

  return (
    <div className="card p-5">
      <div>
        <div className="text-xs text-slate-500">{label}</div>
        <div className="mt-1 flex items-baseline gap-2">
          {hasAdj ? (
            <span className="text-3xl font-bold">
              <span className="text-slate-800">{breakdown!.base.toFixed(0)}</span>
              <span
                className={breakdown!.adjustment > 0 ? 'text-emerald-600' : 'text-rose-600'}
              >
                {breakdown!.adjustment > 0 ? '+' : ''}
                {breakdown!.adjustment}
              </span>
            </span>
          ) : (
            <span className="text-3xl font-bold text-slate-800">{score.toFixed(0)}</span>
          )}
          <span className="text-sm text-slate-400">/ 100</span>
        </div>
        {hasAdj && (
          <div className="mt-1 text-xs text-slate-500">
            最終 {score.toFixed(0)} 分（達成 {breakdown!.base.toFixed(0)} 分 + 主管調整{' '}
            {breakdown!.adjustment > 0 ? '+' : ''}
            {breakdown!.adjustment}）
          </div>
        )}
        {hint && !hasAdj && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
      </div>

      {hasYearend && (
        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-sm">
          <Cell label="KPI 達成" weight="70%" value={yearendBreakdown!.kpi} />
          <Cell label="工作職能" weight="15%" value={yearendBreakdown!.competency} />
          <Cell label="CARE" weight="15%" value={yearendBreakdown!.care} />
        </div>
      )}
    </div>
  );
}

function Cell({ label, weight, value }: { label: string; weight: string; value: number }) {
  return (
    <div className="rounded-lg bg-slate-50 p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-500">{label}</span>
        <span className="text-slate-400">{weight}</span>
      </div>
      <div className="mt-1 text-xl font-semibold text-slate-800">{value.toFixed(1)}</div>
    </div>
  );
}
