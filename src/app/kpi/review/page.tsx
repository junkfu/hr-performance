import { auth } from '@/auth';
import {
  getCompetencyTemplates,
  getCurrentCycle,
  getCycleEvaluationCompetencies,
  getCycleEvaluations,
  getCycleKpiItems,
  getSubordinates,
  normalizeKpiItem,
} from '@/lib/queries';
import KpiReviewClient from './KpiReviewClient';

export default async function KpiReviewPage() {
  const session = await auth();
  if (session?.user.role !== 'manager' && session?.user.role !== 'ceo') {
    return <div className="card p-6 text-slate-500">此頁僅主管 / CEO 可使用。</div>;
  }

  const cycle = await getCurrentCycle();
  if (!cycle) return <div className="card p-6 text-slate-500">尚無評量週期。</div>;

  const [subsRaw, allEvals, allItems, competencyTemplates, allComps] = await Promise.all([
    getSubordinates(session.user.employeeId!),
    getCycleEvaluations(cycle.id),
    getCycleKpiItems(cycle.id),
    getCompetencyTemplates(),
    getCycleEvaluationCompetencies(cycle.id),
  ]);
  const subs = subsRaw.filter((s) => s.status === 'active');

  const compByEmp = new Map<number, number[]>();
  for (const c of allComps) {
    const arr = compByEmp.get(c.employeeId) ?? [];
    arr.push(c.competencyTemplateId);
    compByEmp.set(c.employeeId, arr);
  }

  const data = subs.map((emp) => {
    const ev = allEvals.find((e) => e.employeeId === emp.id);
    const items = allItems.filter((k) => k.employeeId === emp.id).map(normalizeKpiItem);
    return {
      emp: { id: emp.id, name: emp.name, jobTitle: emp.jobTitle },
      status: ev?.status ?? null,
      items,
      competencyIds: compByEmp.get(emp.id) ?? [],
    };
  });

  return (
    <KpiReviewClient
      cycleId={cycle.id}
      cyclePhase={cycle.phase}
      data={data}
      competencyTemplates={competencyTemplates}
    />
  );
}
