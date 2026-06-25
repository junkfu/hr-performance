'use client';

import { useState, useMemo, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Send, ClipboardCheck } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import ScoreSummary from '@/components/kpi/ScoreSummary';
import CompetencyScoreCard from '@/components/competency/CompetencyScoreCard';
import CompetencyPicker from '@/components/competency/CompetencyPicker';
import CareScoreCard from '@/components/care/CareScoreCard';
import {
  achievementRate,
  competencyDimensionScore,
  careDimensionScore,
  finalScore,
  totalScore,
} from '@/lib/score';
import type {
  KPIItem,
  Phase,
  EvalStatus,
  CompetencyTemplate,
  CareTemplate,
  EvaluationCompetency,
  EvaluationCareScore,
} from '@/lib/types';
import { updateKpiItem } from '@/app/actions/kpi';
import { setEvaluationOverallComment, submitSelfEvaluation } from '@/app/actions/evaluation';
import { saveSelfCareScore, saveSelfCompetencyScore } from '@/app/actions/competency';

interface Props {
  cycleId: number;
  cycleName: string;
  phase: Phase;
  status: EvalStatus;
  items: KPIItem[];
  overallComment: string;
  midyearScoreAdjustment: number;
  competencyTemplates: CompetencyTemplate[];
  careTemplates: CareTemplate[];
  competencies: EvaluationCompetency[];
  careScores: EvaluationCareScore[];
}

export default function SelfEvaluationClient({
  cycleId,
  cycleName,
  phase,
  status,
  items: initialItems,
  overallComment: initialComment,
  midyearScoreAdjustment,
  competencyTemplates,
  careTemplates,
  competencies: initialCompetencies,
  careScores: initialCareScores,
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [comment, setComment] = useState(initialComment);
  const [competencies, setCompetencies] = useState(initialCompetencies);
  const [careScores, setCareScores] = useState(initialCareScores);
  const [actionPending, startActionTransition] = useTransition();
  const [, startBlurTransition] = useTransition();

  const canEdit = status === 'locked';
  const phaseLabel = phase === 'midyear' ? '期中' : '年終';
  const kpiBase = useMemo(() => totalScore(items, phase), [items, phase]);
  const compScore = useMemo(() => competencyDimensionScore(competencies), [competencies]);
  const careScore = useMemo(() => careDimensionScore(careScores), [careScores]);
  const score = useMemo(
    () =>
      finalScore(items, phase, midyearScoreAdjustment, {
        competencies,
        careScores,
      }),
    [items, phase, midyearScoreAdjustment, competencies, careScores],
  );

  const tmplById = useMemo(
    () => new Map(competencyTemplates.map((t) => [t.id, t])),
    [competencyTemplates],
  );
  const careTmplById = useMemo(
    () => new Map(careTemplates.map((t) => [t.id, t])),
    [careTemplates],
  );

  const update = (id: number, patch: Partial<KPIItem>) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  };

  const saveField = (item: KPIItem, fieldPatch: Record<string, unknown>) => {
    startBlurTransition(async () => {
      await updateKpiItem(item.id, fieldPatch);
    });
  };

  const saveOverallComment = (value: string) => {
    startBlurTransition(async () => {
      await setEvaluationOverallComment(cycleId, 'selfOverallComment', value);
    });
  };

  const onSubmit = () => {
    startActionTransition(async () => {
      try {
        await submitSelfEvaluation(cycleId, phase);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{phaseLabel}自評</h1>
          <p className="mt-1 text-sm text-slate-500">{cycleName} · 填寫實際達成值與自我說明</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <ScoreSummary
        label="績效分數"
        score={score}
        hint={
          phase === 'yearend'
            ? 'KPI 70% + 工作職能 15% + CARE 15%'
            : '達成率 × 權重（上限 100%）'
        }
        yearendBreakdown={
          phase === 'yearend'
            ? { kpi: kpiBase, competency: compScore, care: careScore }
            : undefined
        }
      />

      <div className="space-y-3">
        {items.map((item) => {
          const actualKey = phase === 'midyear' ? 'midActual' : 'yearActual';
          const selfCommentKey = phase === 'midyear' ? 'midSelfComment' : 'yearSelfComment';
          const target = phase === 'midyear' ? item.midTargetValue : item.yearTargetValue;
          const actual = item[actualKey];
          const selfComment = item[selfCommentKey];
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
                {rate !== null && (
                  <div className="text-right">
                    <div className="text-xs text-slate-500">達成率</div>
                    <div className="text-xl font-semibold text-brand-700">
                      {(rate * 100).toFixed(0)}%
                    </div>
                  </div>
                )}
              </div>

              <div className="mb-3 grid grid-cols-2 gap-3">
                <div>
                  <label className="label">{phase === 'midyear' ? '期中目標' : '年終目標'}</label>
                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                    {target ?? '—'} {item.unit}
                  </div>
                </div>
                <div>
                  <label className="label">實際達成 {item.unit && `(${item.unit})`}</label>
                  <input
                    disabled={!canEdit}
                    type="number"
                    className="input"
                    value={actual ?? ''}
                    onChange={(e) =>
                      update(item.id, {
                        [actualKey]: e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                    onBlur={(e) =>
                      saveField(item, {
                        [actualKey]: e.target.value === '' ? null : String(Number(e.target.value)),
                      })
                    }
                    onFocus={(e) => e.currentTarget.select()}
                    placeholder="填寫實際值"
                  />
                </div>
              </div>

              <div>
                <label className="label">我的說明（選填）</label>
                <textarea
                  disabled={!canEdit}
                  className="input min-h-[80px]"
                  value={selfComment ?? ''}
                  onChange={(e) => update(item.id, { [selfCommentKey]: e.target.value })}
                  onBlur={(e) => saveField(item, { [selfCommentKey]: e.target.value })}
                  placeholder="說明達成情況、遇到的挑戰、改善計畫等"
                />
              </div>
            </div>
          );
        })}
      </div>

      {phase === 'midyear' && competencies.length > 0 && (
        <CompetencyPicker
          templates={competencyTemplates}
          selectedIds={competencies.map((c) => c.competencyTemplateId)}
          onChange={() => {}}
          readOnly
        />
      )}

      {phase === 'yearend' && competencies.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-800">工作職能自評</h2>
          <p className="text-xs text-slate-500">
            主管指派的 2 個職能，請對自己這一年的表現打 1-5 分
          </p>
          {competencies.map((c) => {
            const tmpl = tmplById.get(c.competencyTemplateId);
            if (!tmpl) return null;
            return (
              <CompetencyScoreCard
                key={c.id}
                template={tmpl}
                selfScore={c.selfScore}
                managerScore={c.managerScore}
                selfComment={c.selfComment}
                managerComment={c.managerComment}
                perspective="self"
                readOnly={!canEdit}
                onScoreChange={(score) => {
                  setCompetencies((prev) =>
                    prev.map((p) => (p.id === c.id ? { ...p, selfScore: score } : p)),
                  );
                  startBlurTransition(async () => {
                    await saveSelfCompetencyScore(c.id, { score });
                  });
                }}
                onCommentBlur={(comment) => {
                  setCompetencies((prev) =>
                    prev.map((p) => (p.id === c.id ? { ...p, selfComment: comment } : p)),
                  );
                  startBlurTransition(async () => {
                    await saveSelfCompetencyScore(c.id, { comment });
                  });
                }}
              />
            );
          })}
        </section>
      )}

      {phase === 'yearend' && careScores.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-800">CARE 核心價值自評</h2>
          <p className="text-xs text-slate-500">對企業 4 大核心價值（CARE）的自我評量</p>
          {careScores.map((c) => {
            const tmpl = careTmplById.get(c.careTemplateId);
            if (!tmpl) return null;
            return (
              <CareScoreCard
                key={c.id}
                template={tmpl}
                selfScore={c.selfScore}
                managerScore={c.managerScore}
                selfComment={c.selfComment}
                managerComment={c.managerComment}
                perspective="self"
                readOnly={!canEdit}
                onScoreChange={(score) => {
                  setCareScores((prev) =>
                    prev.map((p) => (p.id === c.id ? { ...p, selfScore: score } : p)),
                  );
                  startBlurTransition(async () => {
                    await saveSelfCareScore(c.id, { score });
                  });
                }}
                onCommentBlur={(comment) => {
                  setCareScores((prev) =>
                    prev.map((p) => (p.id === c.id ? { ...p, selfComment: comment } : p)),
                  );
                  startBlurTransition(async () => {
                    await saveSelfCareScore(c.id, { comment });
                  });
                }}
              />
            );
          })}
        </section>
      )}

      <div className="card p-4">
        <label className="label">整體自我評論</label>
        <textarea
          disabled={!canEdit}
          className="input min-h-[100px]"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onBlur={(e) => saveOverallComment(e.target.value)}
          placeholder="對本期整體表現的綜合評論"
        />
      </div>

      {canEdit && (
        <div className="flex justify-end">
          <button onClick={onSubmit} disabled={actionPending} className="btn-primary">
            <Send size={16} /> 送出自評
          </button>
        </div>
      )}

      {status === 'self_submitted' && (
        <div className="card flex items-center gap-3 bg-sky-50 p-4 text-sm text-sky-800">
          <ClipboardCheck size={16} />
          已送出自評，等待主管評語與面談中。
        </div>
      )}
    </div>
  );
}
