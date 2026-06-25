import { auth } from '@/auth';
import {
  getCareTemplates,
  getCompetencyTemplates,
  getCurrentCycle,
  getEvaluationCareScores,
  getEvaluationCompetencies,
  getInterview,
  getKpiItemsFor,
  getMyEvaluation,
  normalizeKpiItem,
} from '@/lib/queries';
import { careDimensionScore, competencyDimensionScore, finalScore, totalScore } from '@/lib/score';
import AcknowledgeClient from './AcknowledgeClient';

export default async function AcknowledgePage() {
  const session = await auth();
  if (
    !session?.user ||
    (session.user.role !== 'employee' && session.user.role !== 'manager')
  ) {
    return <div className="card p-6 text-slate-500">此頁僅員工 / 主管角色可使用。</div>;
  }
  if (session.user.employeeStatus === 'exempted') {
    return <div className="card p-6 text-slate-500">你目前是「免考核」狀態，沒有面談記錄要確認。</div>;
  }

  const cycle = await getCurrentCycle();
  if (!cycle) return <div className="card p-6 text-slate-500">尚無評量週期。</div>;

  const evaluation = await getMyEvaluation(session.user.employeeId!, cycle.id);
  const phase = cycle.phase === 'yearend' ? 'yearend' : 'midyear';
  const [interview, priorInterview] = evaluation
    ? await Promise.all([
        getInterview(evaluation.id, phase),
        phase === 'yearend' ? getInterview(evaluation.id, 'midyear') : Promise.resolve(null),
      ])
    : [null, null];

  if (!evaluation || !interview) {
    return (
      <div className="card p-6 text-slate-500">
        尚無待確認的面談記錄。主管完成評語後，這裡會顯示面談內容。
      </div>
    );
  }

  const items = (await getKpiItemsFor(session.user.employeeId!, cycle.id)).map(normalizeKpiItem);
  const adjustment = evaluation.midyearScoreAdjustment ?? 0;
  const baseScore = totalScore(items, phase);

  // 年終才撈職能 / CARE
  const [competencyTemplates, careTemplates, competencies, careScores] =
    phase === 'yearend'
      ? await Promise.all([
          getCompetencyTemplates(),
          getCareTemplates(),
          getEvaluationCompetencies(evaluation.id),
          getEvaluationCareScores(evaluation.id),
        ])
      : [[], [], [], []];

  const score = finalScore(items, phase, adjustment, { competencies, careScores });
  const competencyScore = competencyDimensionScore(competencies);
  const careScore = careDimensionScore(careScores);
  const acknowledgedAt =
    phase === 'midyear' ? evaluation.midAcknowledgedAt : evaluation.yearAcknowledgedAt;

  return (
    <AcknowledgeClient
      cycleId={cycle.id}
      cycleName={cycle.name}
      phase={phase}
      status={evaluation.status}
      items={items}
      score={score}
      baseScore={baseScore}
      adjustment={adjustment}
      competencyScore={competencyScore}
      careScore={careScore}
      competencyTemplates={competencyTemplates}
      careTemplates={careTemplates}
      competencies={competencies}
      careScores={careScores}
      acknowledgedAt={acknowledgedAt}
      interview={{
        managerNotes: interview.managerNotes ?? '',
        strengthsNotes: interview.strengthsNotes ?? '',
        improvementNotes: interview.improvementNotes ?? '',
        developmentPlan: interview.developmentPlan ?? '',
        employeeResponse: interview.employeeResponse ?? '',
      }}
      priorInterview={
        priorInterview
          ? {
              managerNotes: priorInterview.managerNotes ?? '',
              strengthsNotes: priorInterview.strengthsNotes ?? '',
              improvementNotes: priorInterview.improvementNotes ?? '',
              developmentPlan: priorInterview.developmentPlan ?? '',
              acknowledgedAt: priorInterview.acknowledgedAt,
              employeeResponse: priorInterview.employeeResponse ?? '',
            }
          : null
      }
    />
  );
}
