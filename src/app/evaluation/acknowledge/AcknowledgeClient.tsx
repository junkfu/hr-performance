'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, FileSignature } from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import ScoreSummary from '@/components/kpi/ScoreSummary';
import KPIScoreRow from '@/components/kpi/KPIScoreRow';
import CompetencyScoreCard from '@/components/competency/CompetencyScoreCard';
import CareScoreCard from '@/components/care/CareScoreCard';
import type {
  KPIItem,
  Phase,
  EvalStatus,
  CompetencyTemplate,
  CareTemplate,
  EvaluationCompetency,
  EvaluationCareScore,
} from '@/lib/types';
import { acknowledgeInterview } from '@/app/actions/evaluation';

interface InterviewContent {
  managerNotes: string;
  strengthsNotes: string;
  improvementNotes: string;
  developmentPlan: string;
}

interface Props {
  cycleId: number;
  cycleName: string;
  phase: Phase;
  status: EvalStatus;
  items: KPIItem[];
  score: number;
  baseScore: number;
  adjustment: number;
  competencyScore: number;
  careScore: number;
  competencyTemplates: CompetencyTemplate[];
  careTemplates: CareTemplate[];
  competencies: EvaluationCompetency[];
  careScores: EvaluationCareScore[];
  acknowledgedAt: string | null;
  interview: InterviewContent & { employeeResponse: string };
  priorInterview:
    | (InterviewContent & { acknowledgedAt: string | null; employeeResponse: string })
    | null;
}

export default function AcknowledgeClient({
  cycleId,
  cycleName,
  phase,
  status,
  items,
  score,
  baseScore,
  adjustment,
  competencyScore,
  careScore,
  competencyTemplates,
  careTemplates,
  competencies,
  careScores,
  acknowledgedAt,
  interview,
  priorInterview,
}: Props) {
  const tmplById = useMemo(
    () => new Map(competencyTemplates.map((t) => [t.id, t])),
    [competencyTemplates],
  );
  const careTmplById = useMemo(
    () => new Map(careTemplates.map((t) => [t.id, t])),
    [careTemplates],
  );
  const router = useRouter();
  const [response, setResponse] = useState(interview.employeeResponse);
  const [pending, startTransition] = useTransition();

  const canAck = status === 'manager_done';
  const acked = status === 'acknowledged';
  const phaseLabel = phase === 'midyear' ? '期中' : '年終';

  const onAck = () => {
    startTransition(async () => {
      try {
        await acknowledgeInterview(cycleId, phase, response);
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
          <h1 className="text-2xl font-bold text-slate-800">{phaseLabel}面談確認</h1>
          <p className="mt-1 text-sm text-slate-500">{cycleName}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <ScoreSummary
        label={phase === 'midyear' ? '期中分數' : '績效分數'}
        score={score}
        breakdown={phase === 'midyear' ? { base: baseScore, adjustment } : undefined}
        yearendBreakdown={
          phase === 'yearend'
            ? { kpi: baseScore, competency: competencyScore, care: careScore }
            : undefined
        }
        hint={
          phase === 'midyear'
            ? '達成率 × 權重（上限 100%）'
            : 'KPI 70% + 工作職能 15% + CARE 15%'
        }
      />

      {priorInterview && (
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-800">期中面談記錄（歷史參考）</h3>
            {priorInterview.acknowledgedAt && (
              <span className="text-xs text-slate-400">已於 {priorInterview.acknowledgedAt} 確認</span>
            )}
          </div>
          <div className="space-y-2 text-sm">
            <PriorRow title="整體評語" content={priorInterview.managerNotes} />
            <PriorRow title="優勢與亮點" content={priorInterview.strengthsNotes} />
            <PriorRow title="待改善之處" content={priorInterview.improvementNotes} />
            <PriorRow title="發展計畫" content={priorInterview.developmentPlan} />
            {priorInterview.employeeResponse && (
              <PriorRow title="我當時的回應" content={priorInterview.employeeResponse} />
            )}
          </div>
        </div>
      )}

      <div className="card p-5">
        <h3 className="mb-4 text-base font-semibold text-slate-800">{phaseLabel}面談記錄</h3>
        <div className="space-y-4">
          <Section title="整體評語" content={interview.managerNotes} />
          <Section title="優勢與亮點" content={interview.strengthsNotes} accent="emerald" />
          <Section title="待改善之處" content={interview.improvementNotes} accent="amber" />
          <Section title="發展計畫" content={interview.developmentPlan} accent="sky" />
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 text-base font-semibold text-slate-800">分項表現</h3>
        <div className="space-y-3">
          {items.map((item) => (
            <KPIScoreRow key={item.id} item={item} phase={phase} />
          ))}
        </div>
      </div>

      {phase === 'yearend' && competencies.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-800">工作職能評分</h3>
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
                readOnly
                onScoreChange={() => {}}
                onCommentBlur={() => {}}
              />
            );
          })}
        </section>
      )}

      {phase === 'yearend' && careScores.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-800">CARE 核心價值評分</h3>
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
                readOnly
                onScoreChange={() => {}}
                onCommentBlur={() => {}}
              />
            );
          })}
        </section>
      )}

      <div className="card p-5">
        <label className="label">我的回應（選填）</label>
        <textarea
          disabled={!canAck}
          className="input min-h-[80px]"
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          placeholder="可表達對面談內容的回應、補充說明、或具體承諾的行動"
        />

        {canAck && (
          <button onClick={onAck} disabled={pending} className="btn-primary mt-4">
            <FileSignature size={16} /> 已閱讀並確認面談內容
          </button>
        )}

        {acked && (
          <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 size={16} />
            已於 {acknowledgedAt} 確認
            {response && <span className="ml-2 text-slate-600">·「{response}」</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function PriorRow({ title, content }: { title: string; content: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="mb-1 text-xs font-medium text-slate-500">{title}</div>
      <p className="whitespace-pre-line text-slate-700">{content || '（無）'}</p>
    </div>
  );
}

function Section({ title, content, accent }: { title: string; content: string; accent?: string }) {
  const colors: Record<string, string> = {
    emerald: 'border-emerald-300 bg-emerald-50/40',
    amber: 'border-amber-300 bg-amber-50/40',
    sky: 'border-sky-300 bg-sky-50/40',
  };
  return (
    <div
      className={`rounded-lg border-l-4 p-3 ${
        accent ? colors[accent] : 'border-slate-300 bg-slate-50/50'
      }`}
    >
      <div className="mb-1 text-sm font-medium text-slate-700">{title}</div>
      <p className="whitespace-pre-line text-sm text-slate-600">{content || '（無）'}</p>
    </div>
  );
}
