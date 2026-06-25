import { auth } from '@/auth';
import {
  descendantDepartmentIds,
  getAllDepartments,
  getAllEmployees,
  getCurrentCycle,
  getCycleEvaluations,
  getCycleKpiItems,
  getCycleScoreContext,
  normalizeKpiItem,
} from '@/lib/queries';
import { finalScore } from '@/lib/score';
import DepartmentReportClient from './DepartmentReportClient';

interface PageProps {
  searchParams: Promise<{ dept?: string }>;
}

export default async function DepartmentReportPage({ searchParams }: PageProps) {
  const session = await auth();
  if (session?.user.role !== 'manager' && session?.user.role !== 'hr') {
    return <div className="card p-6 text-slate-500">此頁僅主管 / HR 可使用。</div>;
  }

  const { dept } = await searchParams;
  const cycle = await getCurrentCycle();
  if (!cycle) return <div className="card p-6 text-slate-500">尚無評量週期。</div>;

  const departments = await getAllDepartments();
  const employees = await getAllEmployees();
  const evaluations = await getCycleEvaluations(cycle.id);
  const allItems = await getCycleKpiItems(cycle.id);
  const phase = cycle.phase === 'yearend' ? 'yearend' : 'midyear';
  const scoreCtx = phase === 'yearend' ? await getCycleScoreContext(cycle.id) : null;

  const deptNodes = departments.map((d) => ({
    id: d.id,
    parentDepartmentId: d.parentDepartmentId,
    managerEmployeeId: d.managerEmployeeId,
  }));

  let deptId: number | undefined;
  if (dept) {
    deptId = Number(dept);
  } else if (session.user.role === 'manager') {
    // 主管：預設自己管的（最上層的）部門
    deptId = departments.find((d) => d.managerEmployeeId === session.user.employeeId)?.id;
  }
  if (!deptId) {
    // 預設選一個 root（沒 parent 的）
    deptId = departments.find((d) => d.parentDepartmentId === null)?.id ?? departments[0]?.id;
  }

  if (!deptId) {
    return <div className="card p-6 text-slate-500">尚未建立任何部門。</div>;
  }

  const scopeIds = new Set(descendantDepartmentIds(deptId, deptNodes));
  const list = employees.filter(
    (e) =>
      e.departmentId !== null &&
      scopeIds.has(e.departmentId) &&
      (e.role === 'employee' || e.role === 'manager') &&
      e.status === 'active',
  );

  const rows = list
    .map((emp) => {
      const items = allItems.filter((k) => k.employeeId === emp.id).map(normalizeKpiItem);
      const ev = evaluations.find((e) => e.employeeId === emp.id);
      const ctx = scoreCtx?.get(emp.id);
      const score =
        ev && ['manager_done', 'acknowledged'].includes(ev.status)
          ? finalScore(items, phase, ev.midyearScoreAdjustment ?? 0, {
              competencies: ctx?.competencies ?? [],
              careScores: ctx?.careScores ?? [],
            })
          : null;
      const empDept = departments.find((d) => d.id === emp.departmentId);
      return {
        emp: { id: emp.id, name: emp.name, jobTitle: emp.jobTitle, deptName: empDept?.name ?? '—' },
        status: ev?.status ?? null,
        score,
        items,
      };
    })
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  // 主管只能選自己管的部門及其後代；HR 可選全部
  const allowedScope =
    session.user.role === 'manager'
      ? new Set(
          departments
            .filter((d) => d.managerEmployeeId === session.user.employeeId)
            .flatMap((d) => descendantDepartmentIds(d.id, deptNodes)),
        )
      : null;

  return (
    <DepartmentReportClient
      cycleName={cycle.name}
      phase={phase}
      phaseLabel={phase === 'midyear' ? '期中' : '年終'}
      role={session.user.role}
      departments={departments.map((d) => ({
        id: d.id,
        name: d.name,
        parentDepartmentId: d.parentDepartmentId,
      }))}
      allowedDeptIds={allowedScope ? [...allowedScope] : null}
      currentDeptId={deptId}
      rows={rows}
    />
  );
}
