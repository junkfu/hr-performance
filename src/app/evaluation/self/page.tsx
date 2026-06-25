import { auth } from '@/auth';
import {
  getCareTemplates,
  getCompetencyTemplates,
  getCurrentCycle,
  getEvaluationCareScores,
  getEvaluationCompetencies,
  getKpiItemsFor,
  getMyEvaluation,
  normalizeKpiItem,
} from '@/lib/queries';
import SelfEvaluationClient from './SelfEvaluationClient';

export default async function SelfEvaluationPage() {
  const session = await auth();
  if (
    !session?.user ||
    (session.user.role !== 'employee' && session.user.role !== 'manager')
  ) {
    return <div className="card p-6 text-slate-500">此頁僅員工 / 主管角色可使用。</div>;
  }
  if (session.user.employeeStatus === 'exempted') {
    return <div className="card p-6 text-slate-500">你目前是「免考核」狀態，本期不需自評。</div>;
  }

  const cycle = await getCurrentCycle();
  if (!cycle) return <div className="card p-6 text-slate-500">尚無評量週期。</div>;

  const items = (await getKpiItemsFor(session.user.employeeId!, cycle.id)).map(normalizeKpiItem);
  const evaluation = await getMyEvaluation(session.user.employeeId!, cycle.id);

  if (!evaluation || ['draft', 'pending_review'].includes(evaluation.status)) {
    return (
      <div className="card p-6 text-slate-500">
        KPI 尚未核可，請先到「設定 KPI」完成並等待主管核可。
      </div>
    );
  }

  const phase = cycle.phase === 'yearend' ? 'yearend' : 'midyear';

  // 期中只需要 competency template + 指派內容（唯讀顯示），年終才需要 CARE 與分數
  const [competencyTemplates, competencies, careTemplates, careScores] =
    phase === 'yearend'
      ? await Promise.all([
          getCompetencyTemplates(),
          getEvaluationCompetencies(evaluation.id),
          getCareTemplates(),
          getEvaluationCareScores(evaluation.id),
        ])
      : await Promise.all([
          getCompetencyTemplates(),
          getEvaluationCompetencies(evaluation.id),
          Promise.resolve([]),
          Promise.resolve([]),
        ]);

  return (
    <SelfEvaluationClient
      cycleId={cycle.id}
      cycleName={cycle.name}
      phase={phase}
      status={evaluation.status}
      items={items}
      overallComment={evaluation.selfOverallComment ?? ''}
      midyearScoreAdjustment={evaluation.midyearScoreAdjustment ?? 0}
      competencyTemplates={competencyTemplates}
      careTemplates={careTemplates}
      competencies={competencies}
      careScores={careScores}
    />
  );
}
