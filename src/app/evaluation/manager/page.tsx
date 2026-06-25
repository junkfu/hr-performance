import { auth } from '@/auth';
import {
  getCareTemplates,
  getCompetencyTemplates,
  getCurrentCycle,
  getCycleEvaluations,
  getCycleKpiItems,
  getEvaluationCareScores,
  getEvaluationCompetencies,
  getInterview,
  getSubordinates,
  normalizeKpiItem,
} from '@/lib/queries';
import ManagerEvalClient from './ManagerEvalClient';

interface PageProps {
  searchParams: Promise<{ emp?: string }>;
}

export default async function ManagerEvaluationPage({ searchParams }: PageProps) {
  const session = await auth();
  if (session?.user.role !== 'manager' && session?.user.role !== 'ceo') {
    return <div className="card p-6 text-slate-500">此頁僅主管 / CEO 可使用。</div>;
  }

  const { emp } = await searchParams;
  const cycle = await getCurrentCycle();
  if (!cycle) return <div className="card p-6 text-slate-500">尚無評量週期。</div>;

  const subs = (await getSubordinates(session.user.employeeId!)).filter(
    (s) => s.status === 'active',
  );
  const allEvals = await getCycleEvaluations(cycle.id);
  const allItems = await getCycleKpiItems(cycle.id);

  const subRows = subs.map((s) => {
    const ev = allEvals.find((e) => e.employeeId === s.id);
    return { emp: { id: s.id, name: s.name, jobTitle: s.jobTitle }, status: ev?.status ?? null };
  });

  const phase = cycle.phase === 'yearend' ? 'yearend' : 'midyear';

  // 預設選擇第一個 self_submitted 部屬，否則第一個
  const reviewable = subRows.find((r) =>
    ['self_submitted', 'manager_done', 'acknowledged'].includes(r.status ?? ''),
  );
  const selectedEmpId = emp ? Number(emp) : reviewable?.emp.id ?? subRows[0]?.emp.id ?? null;

  // 年終才撈職能 / CARE 範本
  const [competencyTemplates, careTemplates] =
    phase === 'yearend'
      ? await Promise.all([getCompetencyTemplates(), getCareTemplates()])
      : [[], []];

  let detail = null;
  if (selectedEmpId) {
    const evaluation = allEvals.find((e) => e.employeeId === selectedEmpId);
    const items = allItems.filter((k) => k.employeeId === selectedEmpId).map(normalizeKpiItem);
    const empInfo = subs.find((s) => s.id === selectedEmpId);
    if (evaluation && empInfo) {
      const [interview, priorInterview, competencies, careScores] = await Promise.all([
        getInterview(evaluation.id, phase),
        phase === 'yearend' ? getInterview(evaluation.id, 'midyear') : Promise.resolve(null),
        phase === 'yearend' ? getEvaluationCompetencies(evaluation.id) : Promise.resolve([]),
        phase === 'yearend' ? getEvaluationCareScores(evaluation.id) : Promise.resolve([]),
      ]);
      const toInterviewProp = (r: typeof interview | null) =>
        r
          ? {
              managerNotes: r.managerNotes ?? '',
              strengthsNotes: r.strengthsNotes ?? '',
              improvementNotes: r.improvementNotes ?? '',
              developmentPlan: r.developmentPlan ?? '',
            }
          : null;
      detail = {
        emp: { id: empInfo.id, name: empInfo.name, jobTitle: empInfo.jobTitle },
        status: evaluation.status,
        items,
        selfOverallComment: evaluation.selfOverallComment ?? '',
        midyearScoreAdjustment: evaluation.midyearScoreAdjustment ?? 0,
        midAcknowledgedAt: evaluation.midAcknowledgedAt,
        yearAcknowledgedAt: evaluation.yearAcknowledgedAt,
        interview: toInterviewProp(interview),
        priorInterview: toInterviewProp(priorInterview),
        competencies,
        careScores,
      };
    }
  }

  return (
    <ManagerEvalClient
      cycleId={cycle.id}
      phase={phase}
      subRows={subRows}
      selectedEmpId={selectedEmpId}
      detail={detail}
      competencyTemplates={competencyTemplates}
      careTemplates={careTemplates}
    />
  );
}
