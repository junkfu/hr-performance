import { auth } from '@/auth';
import {
  getCompetencyTemplates,
  getCurrentCycle,
  getEvaluationCompetencies,
  getKpiItemsFor,
  getMyEvaluation,
  normalizeKpiItem,
} from '@/lib/queries';
import KpiSetupClient from './KpiSetupClient';

export default async function KpiSetupPage() {
  const session = await auth();
  if (
    !session?.user ||
    (session.user.role !== 'employee' && session.user.role !== 'manager')
  ) {
    return <div className="card p-6 text-slate-500">此頁僅員工 / 主管角色可使用。</div>;
  }
  if (session.user.employeeStatus === 'exempted') {
    return <div className="card p-6 text-slate-500">你目前是「免考核」狀態，本期不需填寫 KPI。</div>;
  }

  const cycle = await getCurrentCycle();
  if (!cycle) return <div className="card p-6 text-slate-500">尚無評量週期。</div>;

  const items = (await getKpiItemsFor(session.user.employeeId!, cycle.id)).map(normalizeKpiItem);
  const evaluation = await getMyEvaluation(session.user.employeeId!, cycle.id);
  const status = evaluation?.status ?? 'draft';

  // KPI 核可後才會有 competency 指派；未核可前不撈
  const showCompetencies = !!evaluation && status !== 'draft' && status !== 'pending_review';
  const [competencyTemplates, competencyIds] = showCompetencies
    ? await Promise.all([
        getCompetencyTemplates(),
        getEvaluationCompetencies(evaluation.id).then((rows) =>
          rows.map((r) => r.competencyTemplateId),
        ),
      ])
    : [[], []];

  return (
    <KpiSetupClient
      cycleId={cycle.id}
      cycleName={cycle.name}
      cyclePhase={cycle.phase}
      items={items}
      status={status}
      competencyTemplates={competencyTemplates}
      competencyIds={competencyIds}
    />
  );
}
