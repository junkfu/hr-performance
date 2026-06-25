import type { KPIItem, Phase } from './types';

export function achievementRate(item: KPIItem, phase: Phase): number | null {
  const target = phase === 'midyear' ? item.midTargetValue : item.yearTargetValue;
  const actual = phase === 'midyear' ? item.midActual : item.yearActual;
  if (target === undefined) return null;
  // target = 0 代表該階段不評本項，視為滿分達成
  if (target === 0) return 1;
  if (actual === undefined) return null;
  return Math.min(actual / target, 1);
}

export function kpiScore(item: KPIItem, phase: Phase): number | null {
  const rate = achievementRate(item, phase);
  if (rate === null) return null;
  return rate * item.weight;
}

export function totalScore(items: KPIItem[], phase: Phase): number {
  return items.reduce((sum, item) => sum + (kpiScore(item, phase) ?? 0), 0);
}

export function totalWeight(items: KPIItem[]): number {
  return items.reduce((sum, item) => sum + item.weight, 0);
}

export const SCORE_ADJUSTMENT_LIMIT = 20;

export function clampAdjustment(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(-SCORE_ADJUSTMENT_LIMIT, Math.min(SCORE_ADJUSTMENT_LIMIT, Math.round(value)));
}

// ---------- 年終：工作職能 / CARE ----------

/** 年終分數權重：KPI / Competency / CARE */
export const YEAREND_WEIGHTS = { kpi: 0.7, competency: 0.15, care: 0.15 } as const;

interface DualScore {
  selfScore?: number | null;
  managerScore?: number | null;
}

/** 單項綜合分 (0-5)：員工 30% + 主管 70%。雙方都需填才有值，否則 null */
export function competencyItemScore(row: DualScore): number | null {
  const self = row.selfScore;
  const mgr = row.managerScore;
  if (self == null || mgr == null) return null;
  return self * 0.3 + mgr * 0.7;
}

/**
 * 維度分數 (0-100)：平均所有「雙方都填」的 itemScore 後 × 20。
 * 若無任何完整評分，回 0。
 */
function dimensionScore(rows: DualScore[]): number {
  const scores = rows.map(competencyItemScore).filter((s): s is number => s !== null);
  if (scores.length === 0) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return avg * 20;
}

export const competencyDimensionScore = dimensionScore;
export const careDimensionScore = dimensionScore;

interface YearendInput {
  kpiScore: number;
  competencyScore: number;
  careScore: number;
}

/** 年終總分 = KPI×0.7 + Competency×0.15 + CARE×0.15，clamp 0-100 */
export function yearendFinal({ kpiScore, competencyScore, careScore }: YearendInput): number {
  const total =
    kpiScore * YEAREND_WEIGHTS.kpi +
    competencyScore * YEAREND_WEIGHTS.competency +
    careScore * YEAREND_WEIGHTS.care;
  return Math.max(0, Math.min(100, total));
}

interface FinalScoreOpts {
  competencies?: DualScore[];
  careScores?: DualScore[];
}

export function finalScore(
  items: KPIItem[],
  phase: Phase,
  adjustment: number,
  opts?: FinalScoreOpts,
): number {
  const base = totalScore(items, phase);
  if (phase === 'midyear') {
    // 總分四捨五入取整數
    return Math.round(Math.max(0, Math.min(100, base + adjustment)));
  }
  // yearend
  return Math.round(
    yearendFinal({
      kpiScore: base,
      competencyScore: competencyDimensionScore(opts?.competencies ?? []),
      careScore: careDimensionScore(opts?.careScores ?? []),
    }),
  );
}

// 等第門檻（依公司核定表）：A+ ≥90｜A 80-89｜B 70-79｜C 60-69｜D <60
// 先把總分四捨五入取整再對照，避免 89.5 之類落在邊界
export function gradeFromScore(score: number): {
  grade: string;
  color: string;
  label: string;
} {
  const s = Math.round(score);
  if (s >= 90) return { grade: 'A+', color: 'bg-emerald-600', label: '卓越' };
  if (s >= 80) return { grade: 'A', color: 'bg-brand-500', label: '優異' };
  if (s >= 70) return { grade: 'B', color: 'bg-sky-500', label: '達標' };
  if (s >= 60) return { grade: 'C', color: 'bg-amber-500', label: '待加強' };
  return { grade: 'D', color: 'bg-rose-500', label: '需改善' };
}
