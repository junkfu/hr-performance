import { auth } from '@/auth';
import {
  getCyclesForEmployee,
  getEvaluationCareScores,
  getEvaluationCompetencies,
  getInterview,
  getKpiItemsFor,
  getMyEvaluation,
  normalizeKpiItem,
} from '@/lib/queries';
import { finalScore, totalScore } from '@/lib/score';
import PersonalReportClient from './PersonalReportClient';

interface PageProps {
  searchParams: Promise<{ cycle?: string }>;
}

export default async function PersonalReportPage({ searchParams }: PageProps) {
  const session = await auth();
  if (
    !session?.user ||
    (session.user.role !== 'employee' && session.user.role !== 'manager')
  ) {
    return <div className="card p-6 text-slate-500">此頁僅員工 / 主管角色可使用。</div>;
  }

  const employeeId = session.user.employeeId!;
  const cycles = await getCyclesForEmployee(employeeId);
  if (cycles.length === 0) {
    return <div className="card p-6 text-slate-500">尚未有任何評量紀錄。</div>;
  }

  const { cycle: cycleParam } = await searchParams;
  const cycle = cycleParam
    ? cycles.find((c) => c.id === Number(cycleParam)) ?? cycles[0]
    : cycles[0];

  const items = (await getKpiItemsFor(employeeId, cycle.id)).map(normalizeKpiItem);
  const evaluation = await getMyEvaluation(employeeId, cycle.id);

  const initialPhase = cycle.phase === 'yearend' || cycle.phase === 'closed' ? 'yearend' : 'midyear';
  const midAdjustment = evaluation?.midyearScoreAdjustment ?? 0;
  const midBaseScore = totalScore(items, 'midyear');
  const midScore = finalScore(items, 'midyear', midAdjustment);

  // 年終總分含職能 / CARE
  const [competencies, careScores] = evaluation
    ? await Promise.all([
        getEvaluationCompetencies(evaluation.id),
        getEvaluationCareScores(evaluation.id),
      ])
    : [[], []];
  const yearScore = finalScore(items, 'yearend', 0, { competencies, careScores });
  const midHasData = items.some((i) => i.midActual !== undefined);
  const yearHasData = items.some((i) => i.yearActual !== undefined);

  const [midInterview, yearInterview] = evaluation
    ? await Promise.all([
        getInterview(evaluation.id, 'midyear'),
        getInterview(evaluation.id, 'yearend'),
      ])
    : [null, null];

  const toInterviewProp = (r: typeof midInterview) =>
    r
      ? {
          managerNotes: r.managerNotes ?? '',
          strengthsNotes: r.strengthsNotes ?? '',
          improvementNotes: r.improvementNotes ?? '',
          developmentPlan: r.developmentPlan ?? '',
          acknowledgedAt: r.acknowledgedAt ?? null,
          employeeResponse: r.employeeResponse ?? '',
        }
      : null;

  return (
    <PersonalReportClient
      cycles={cycles.map((c) => ({ id: c.id, name: c.name, year: c.year }))}
      currentCycleId={cycle.id}
      cycleName={cycle.name}
      initialPhase={initialPhase}
      status={evaluation?.status}
      items={items}
      midScore={midScore}
      midBaseScore={midBaseScore}
      midAdjustment={midAdjustment}
      yearScore={yearScore}
      midHasData={midHasData}
      yearHasData={yearHasData}
      midInterview={toInterviewProp(midInterview)}
      yearInterview={toInterviewProp(yearInterview)}
      selfOverallComment={evaluation?.selfOverallComment ?? ''}
    />
  );
}
