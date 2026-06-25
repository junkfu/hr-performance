'use client';

import { useState, useMemo, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Save } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import ScoreSummary from '@/components/kpi/ScoreSummary';
import InterviewRecordForm from '@/components/interview/InterviewRecordForm';
import CompetencyScoreCard from '@/components/competency/CompetencyScoreCard';
import CareScoreCard from '@/components/care/CareScoreCard';
import {
  achievementRate,
  competencyDimensionScore,
  careDimensionScore,
  totalScore,
  finalScore,
  clampAdjustment,
  SCORE_ADJUSTMENT_LIMIT,
} from '@/lib/score';
import type {
  KPIItem,
  Phase,
  EvalStatus,
  InterviewRecord,
  CompetencyTemplate,
  CareTemplate,
  EvaluationCompetency,
  EvaluationCareScore,
} from '@/lib/types';
import { saveManagerDraft, submitManagerEvaluation } from '@/app/actions/evaluation';
import { saveManagerCareScore, saveManagerCompetencyScore } from '@/app/actions/competency';

interface InterviewView {
  managerNotes: string;
  strengthsNotes: string;
  improvementNotes: string;
  developmentPlan: string;
}

interface Detail {
  emp: { id: number; name: string; jobTitle: string };
  status: EvalStatus;
  items: KPIItem[];
  selfOverallComment: string;
  midyearScoreAdjustment: number;
  midAcknowledgedAt: string | null;
  yearAcknowledgedAt: string | null;
  interview: InterviewView | null;
  priorInterview: InterviewView | null;
  competencies: EvaluationCompetency[];
  careScores: EvaluationCareScore[];
}

interface Props {
  cycleId: number;
  phase: Phase;
  subRows: { emp: { id: number; name: string; jobTitle: string }; status: EvalStatus | null }[];
  selectedEmpId: number | null;
  detail: Detail | null;
  competencyTemplates: CompetencyTemplate[];
  careTemplates: CareTemplate[];
}

export default function ManagerEvalClient({
  cycleId,
  phase,
  subRows,
  selectedEmpId,
  detail,
  competencyTemplates,
  careTemplates,
}: Props) {
  const router = useRouter();
  const items = detail?.items ?? [];
  const [draft, setDraft] = useState<Partial<InterviewRecord>>(detail?.interview ?? {});
  const [adjustment, setAdjustment] = useState<number>(detail?.midyearScoreAdjustment ?? 0);
  const [competencies, setCompetencies] = useState<EvaluationCompetency[]>(
    detail?.competencies ?? [],
  );
  const [careScores, setCareScores] = useState<EvaluationCareScore[]>(detail?.careScores ?? []);
  const [actionPending, startActionTransition] = useTransition();
  const [, startBlurTransition] = useTransition();

  // 切換部屬或切換 phase 時，重設 draft / adjustment / 評分，避免殘留前一筆內容覆寫到另一個 phase 的記錄
  useEffect(() => {
    setDraft(detail?.interview ?? {});
    setAdjustment(detail?.midyearScoreAdjustment ?? 0);
    setCompetencies(detail?.competencies ?? []);
    setCareScores(detail?.careScores ?? []);
  }, [
    detail?.emp.id,
    phase,
    detail?.interview,
    detail?.midyearScoreAdjustment,
    detail?.competencies,
    detail?.careScores,
  ]);

  const phaseLabel = phase === 'midyear' ? '期中' : '年終';
  const canEdit = detail?.status === 'self_submitted';
  const baseScore = useMemo(() => totalScore(items, phase), [items, phase]);
  const compDim = useMemo(() => competencyDimensionScore(competencies), [competencies]);
  const careDim = useMemo(() => careDimensionScore(careScores), [careScores]);
  const score = useMemo(
    () => finalScore(items, phase, adjustment, { competencies, careScores }),
    [items, phase, adjustment, competencies, careScores],
  );

  const tmplById = useMemo(
    () => new Map(competencyTemplates.map((t) => [t.id, t])),
    [competencyTemplates],
  );
  const careTmplById = useMemo(
    () => new Map(careTemplates.map((t) => [t.id, t])),
    [careTemplates],
  );

  const select = (id: number) => {
    router.push(`/evaluation/manager?emp=${id}`);
  };

  const buildPayload = () => ({
    interview: {
      managerNotes: draft.managerNotes ?? '',
      strengthsNotes: draft.strengthsNotes ?? '',
      improvementNotes: draft.improvementNotes ?? '',
      developmentPlan: draft.developmentPlan ?? '',
    },
    midyearScoreAdjustment: adjustment,
  });

  const onSaveDraft = () => {
    if (!detail) return;
    startActionTransition(async () => {
      try {
        await saveManagerDraft(detail.emp.id, cycleId, phase, buildPayload());
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onSubmit = () => {
    if (!detail) return;
    startActionTransition(async () => {
      try {
        await submitManagerEvaluation(detail.emp.id, cycleId, phase, buildPayload());
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">{phaseLabel}評分與面談</h1>

      <div className="grid grid-cols-[280px_1fr] gap-5">
        <aside className="card max-h-[800px] overflow-y-auto p-2">
          <div className="px-2 py-1 text-xs font-semibold text-slate-400">部屬名單</div>
          {subRows.map((r) => (
            <button
              key={r.emp.id}
              onClick={() => select(r.emp.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                selectedEmpId === r.emp.id ? 'bg-brand-50' : ''
              }`}
            >
              <div>
                <div className="font-medium text-slate-800">{r.emp.name}</div>
                <div className="text-xs text-slate-500">{r.emp.jobTitle}</div>
              </div>
              {r.status && <StatusBadge status={r.status} />}
            </button>
          ))}
        </aside>

        <div className="space-y-4">
          {!detail && <div className="card p-6 text-slate-500">請選擇部屬</div>}
          {detail && (
            <>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                <div>
                  <div className="text-lg font-semibold text-slate-800">{detail.emp.name}</div>
                  <div className="text-sm text-slate-500">{detail.emp.jobTitle}</div>
                </div>
                <StatusBadge status={detail.status} />
              </div>

              <ScoreSummary
                label={phase === 'midyear' ? '期中分數' : '績效分數'}
                score={score}
                breakdown={phase === 'midyear' ? { base: baseScore, adjustment } : undefined}
                yearendBreakdown={
                  phase === 'yearend'
                    ? { kpi: baseScore, competency: compDim, care: careDim }
                    : undefined
                }
                hint={
                  phase === 'midyear'
                    ? `主管調整上限 ±${SCORE_ADJUSTMENT_LIMIT} 分`
                    : 'KPI 70% + 工作職能 15% + CARE 15%'
                }
              />

              {detail.selfOverallComment && (
                <div className="card p-4">
                  <div className="mb-1 text-sm font-medium text-slate-700">員工整體自評</div>
                  <p className="text-sm text-slate-600">{detail.selfOverallComment}</p>
                </div>
              )}

              <div className="space-y-3">
                {items.map((item) => {
                  const actualKey = phase === 'midyear' ? 'midActual' : 'yearActual';
                  const selfCommentKey = phase === 'midyear' ? 'midSelfComment' : 'yearSelfComment';
                  const actual = item[actualKey];
                  const rate = achievementRate(item, phase);

                  return (
                    <div key={item.id} className="card p-4">
                      <div className="mb-3 flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-slate-800">{item.title}</span>
                            <span className="badge bg-brand-50 text-brand-700">權重 {item.weight}%</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{item.description}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
                        <div>
                          <div className="text-xs text-slate-500">
                            {phase === 'midyear' ? '期中目標' : '年終目標'}
                          </div>
                          <div className="font-medium">
                            {(phase === 'midyear' ? item.midTargetValue : item.yearTargetValue) ?? '—'}{' '}
                            {item.unit}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">員工填實際</div>
                          <div className="font-medium">
                            {actual !== undefined ? `${actual} ${item.unit ?? ''}` : '—'}
                          </div>
                        </div>
                        <div>
                          <div className="text-xs text-slate-500">達成率</div>
                          <div className="font-medium text-brand-700">
                            {rate !== null ? `${(rate * 100).toFixed(0)}%` : '—'}
                          </div>
                        </div>
                      </div>

                      {item[selfCommentKey] && (
                        <div className="mt-3 rounded-lg border-l-4 border-sky-300 bg-sky-50/50 p-3 text-sm">
                          <div className="mb-1 text-xs font-medium text-sky-700">員工自評</div>
                          <p className="text-slate-700">{item[selfCommentKey]}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {phase === 'yearend' && competencies.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold text-slate-800">工作職能評分</h2>
                  <p className="text-xs text-slate-500">
                    對員工的 2 個指派職能各打 1-5 分（綜合分 = 員工 30% + 主管 70%）
                  </p>
                  {competencies.map((c) => {
                    const tmpl = tmplById.get(c.competencyTemplateId);
                    if (!tmpl || !detail) return null;
                    return (
                      <CompetencyScoreCard
                        key={c.id}
                        template={tmpl}
                        selfScore={c.selfScore}
                        managerScore={c.managerScore}
                        selfComment={c.selfComment}
                        managerComment={c.managerComment}
                        perspective="manager"
                        readOnly={!canEdit}
                        onScoreChange={(score) => {
                          setCompetencies((prev) =>
                            prev.map((p) => (p.id === c.id ? { ...p, managerScore: score } : p)),
                          );
                          startBlurTransition(async () => {
                            await saveManagerCompetencyScore(c.id, { score });
                          });
                        }}
                        onCommentBlur={(comment) => {
                          setCompetencies((prev) =>
                            prev.map((p) => (p.id === c.id ? { ...p, managerComment: comment } : p)),
                          );
                          startBlurTransition(async () => {
                            await saveManagerCompetencyScore(c.id, { comment });
                          });
                        }}
                      />
                    );
                  })}
                </section>
              )}

              {phase === 'yearend' && careScores.length > 0 && (
                <section className="space-y-3">
                  <h2 className="text-lg font-semibold text-slate-800">CARE 核心價值評分</h2>
                  <p className="text-xs text-slate-500">
                    對員工 4 項 CARE 核心價值表現各打 1-5 分
                  </p>
                  {careScores.map((c) => {
                    const tmpl = careTmplById.get(c.careTemplateId);
                    if (!tmpl || !detail) return null;
                    return (
                      <CareScoreCard
                        key={c.id}
                        template={tmpl}
                        selfScore={c.selfScore}
                        managerScore={c.managerScore}
                        selfComment={c.selfComment}
                        managerComment={c.managerComment}
                        perspective="manager"
                        readOnly={!canEdit}
                        onScoreChange={(score) => {
                          setCareScores((prev) =>
                            prev.map((p) => (p.id === c.id ? { ...p, managerScore: score } : p)),
                          );
                          startBlurTransition(async () => {
                            await saveManagerCareScore(c.id, { score });
                          });
                        }}
                        onCommentBlur={(comment) => {
                          setCareScores((prev) =>
                            prev.map((p) => (p.id === c.id ? { ...p, managerComment: comment } : p)),
                          );
                          startBlurTransition(async () => {
                            await saveManagerCareScore(c.id, { comment });
                          });
                        }}
                      />
                    );
                  })}
                </section>
              )}

              {detail.priorInterview && (
                <div className="card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="text-base font-semibold text-slate-800">期中面談記錄（歷史參考）</h3>
                    <span className="badge bg-slate-100 text-slate-600">唯讀</span>
                  </div>
                  <div className="space-y-2 text-sm">
                    <PriorSection title="整體評語" content={detail.priorInterview.managerNotes} />
                    <PriorSection title="優勢與亮點" content={detail.priorInterview.strengthsNotes} />
                    <PriorSection title="待改善之處" content={detail.priorInterview.improvementNotes} />
                    <PriorSection title="發展計畫" content={detail.priorInterview.developmentPlan} />
                  </div>
                </div>
              )}

              <div className="card p-5">
                <h3 className="mb-3 text-base font-semibold text-slate-800">{phaseLabel}面談記錄</h3>
                <InterviewRecordForm record={draft} onChange={setDraft} readOnly={!canEdit} />
              </div>

              {phase === 'midyear' && (
                <div className="card flex items-center justify-between p-4">
                  <div>
                    <div className="text-sm font-medium text-slate-700">分數調整（期中）</div>
                    <p className="mt-1 text-xs text-slate-500">
                      可在 ±{SCORE_ADJUSTMENT_LIMIT} 分內調整最終分數
                    </p>
                  </div>
                  <input
                    type="number"
                    disabled={!canEdit}
                    min={-SCORE_ADJUSTMENT_LIMIT}
                    max={SCORE_ADJUSTMENT_LIMIT}
                    step={1}
                    className="input w-24 text-right"
                    value={String(adjustment)}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) =>
                      setAdjustment(
                        e.target.value === '' || e.target.value === '-'
                          ? 0
                          : clampAdjustment(Number(e.target.value)),
                      )
                    }
                  />
                </div>
              )}

              {canEdit && (
                <div className="flex justify-end gap-2">
                  <button
                    onClick={onSaveDraft}
                    disabled={actionPending}
                    className="btn-secondary"
                  >
                    <Save size={16} /> 暫存
                  </button>
                  <button onClick={onSubmit} disabled={actionPending} className="btn-primary">
                    <Send size={16} /> 完成評語並送員工確認
                  </button>
                </div>
              )}

              {(detail.status === 'manager_done' || detail.status === 'acknowledged') && (
                <div className="card flex items-center gap-3 bg-emerald-50 p-4 text-sm text-emerald-800">
                  ✓ 已完成評語與面談記錄
                  {detail.status === 'manager_done' && ' · 等待員工確認簽名'}
                  {detail.status === 'acknowledged' &&
                    ` · 員工已於 ${detail.midAcknowledgedAt ?? detail.yearAcknowledgedAt} 確認`}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function PriorSection({ title, content }: { title: string; content: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="mb-1 text-xs font-medium text-slate-500">{title}</div>
      <p className="whitespace-pre-line text-slate-700">{content || '（無）'}</p>
    </div>
  );
}
