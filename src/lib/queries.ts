import 'server-only';
import { and, asc, desc, eq, inArray, isNull, or } from 'drizzle-orm';
import { db } from '@/db';
import {
  careTemplates,
  competencyTemplates,
  cycles,
  departments,
  employees,
  evaluationCareScores,
  evaluationCompetencies,
  evaluations,
  interviewRecords,
  kpiItems,
  kpiTemplates,
} from '@/db/schema';
import type {
  CareTemplate,
  CompetencyTemplate,
  EvaluationCareScore,
  EvaluationCompetency,
} from '@/lib/types';

export async function getCurrentCycle() {
  const [c] = await db
    .select()
    .from(cycles)
    .where(isNull(cycles.deletedAt))
    .orderBy(desc(cycles.year))
    .limit(1);
  return c;
}

export async function getAllCycles() {
  return db.select().from(cycles).where(isNull(cycles.deletedAt)).orderBy(desc(cycles.year));
}

export async function getCycleById(id: number) {
  const [c] = await db
    .select()
    .from(cycles)
    .where(and(eq(cycles.id, id), isNull(cycles.deletedAt)));
  return c;
}

export async function getCyclesForEmployee(employeeId: number) {
  const distinctRows = await db
    .selectDistinct({ id: kpiItems.cycleId })
    .from(kpiItems)
    .where(and(eq(kpiItems.employeeId, employeeId), isNull(kpiItems.deletedAt)));
  if (distinctRows.length === 0) return [];
  const ids = distinctRows.map((r) => r.id);
  return db
    .select()
    .from(cycles)
    .where(and(inArray(cycles.id, ids), isNull(cycles.deletedAt)))
    .orderBy(desc(cycles.year));
}

export async function getAllDepartments() {
  return db.select().from(departments).where(isNull(departments.deletedAt));
}

export async function getAllEmployees() {
  return db.select().from(employees).where(isNull(employees.deletedAt));
}

export async function getEmployeeById(id: number) {
  const [e] = await db
    .select()
    .from(employees)
    .where(and(eq(employees.id, id), isNull(employees.deletedAt)));
  return e;
}

type DeptNode = { id: number; parentDepartmentId: number | null; managerEmployeeId: number | null };

/** 找一個部門的所有後代部門 id（含自己），純記憶體運算 */
export function descendantDepartmentIds(rootId: number, all: DeptNode[]): number[] {
  const result = new Set<number>([rootId]);
  let frontier = [rootId];
  while (frontier.length > 0) {
    const next: number[] = [];
    for (const parentId of frontier) {
      for (const d of all) {
        if (d.parentDepartmentId === parentId && !result.has(d.id)) {
          result.add(d.id);
          next.push(d.id);
        }
      }
    }
    frontier = next;
  }
  return [...result];
}

/** 找一個部門的所有祖先部門 id（含自己） */
export function ancestorDepartmentIds(deptId: number, all: DeptNode[]): number[] {
  const map = new Map(all.map((d) => [d.id, d.parentDepartmentId]));
  const result: number[] = [deptId];
  let cur = map.get(deptId);
  while (cur !== undefined && cur !== null && !result.includes(cur)) {
    result.push(cur);
    cur = map.get(cur) ?? null;
  }
  return result;
}

/**
 * 「我能管理的員工」：
 *   (1) 直屬部屬（employees.managerId === me）
 *   (2) 我管理的部門 + 其所有後代部門內的員工
 * 兩者 union。自己不算在內。
 */
export async function getSubordinates(managerId: number) {
  const allDepts = await db
    .select({
      id: departments.id,
      parentDepartmentId: departments.parentDepartmentId,
      managerEmployeeId: departments.managerEmployeeId,
    })
    .from(departments)
    .where(isNull(departments.deletedAt));

  const myRootDepts = allDepts.filter((d) => d.managerEmployeeId === managerId);
  const managedDeptIds = new Set<number>();
  for (const root of myRootDepts) {
    for (const id of descendantDepartmentIds(root.id, allDepts)) managedDeptIds.add(id);
  }

  const whereClause =
    managedDeptIds.size > 0
      ? and(
          isNull(employees.deletedAt),
          or(
            eq(employees.managerId, managerId),
            inArray(employees.departmentId, [...managedDeptIds]),
          ),
        )
      : and(isNull(employees.deletedAt), eq(employees.managerId, managerId));

  const rows = await db.select().from(employees).where(whereClause);
  return rows.filter((r) => r.id !== managerId);
}

export async function getMyEvaluation(employeeId: number, cycleId: number) {
  const [e] = await db
    .select()
    .from(evaluations)
    .where(
      and(
        eq(evaluations.employeeId, employeeId),
        eq(evaluations.cycleId, cycleId),
        isNull(evaluations.deletedAt),
      ),
    );
  return e;
}

export async function getKpiItemsFor(employeeId: number, cycleId: number) {
  return db
    .select()
    .from(kpiItems)
    .where(
      and(
        eq(kpiItems.employeeId, employeeId),
        eq(kpiItems.cycleId, cycleId),
        isNull(kpiItems.deletedAt),
      ),
    );
}

export async function getAllKpiTemplates() {
  return db.select().from(kpiTemplates).where(isNull(kpiTemplates.deletedAt));
}

export async function getCycleEvaluations(cycleId: number) {
  return db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.cycleId, cycleId), isNull(evaluations.deletedAt)));
}

export async function getCycleKpiItems(cycleId: number) {
  return db
    .select()
    .from(kpiItems)
    .where(and(eq(kpiItems.cycleId, cycleId), isNull(kpiItems.deletedAt)));
}

export async function getInterview(evaluationId: number, phase: 'midyear' | 'yearend') {
  const [r] = await db
    .select()
    .from(interviewRecords)
    .where(
      and(
        eq(interviewRecords.evaluationId, evaluationId),
        eq(interviewRecords.phase, phase),
        isNull(interviewRecords.deletedAt),
      ),
    );
  return r;
}

/**
 * 把 DB 的 KPIItem (decimal as string) 轉成 client-friendly (number).
 */
export function normalizeKpiItem(item: typeof kpiItems.$inferSelect) {
  return {
    ...item,
    midTargetValue: item.midTargetValue !== null ? Number(item.midTargetValue) : undefined,
    yearTargetValue: item.yearTargetValue !== null ? Number(item.yearTargetValue) : undefined,
    midActual: item.midActual !== null ? Number(item.midActual) : undefined,
    yearActual: item.yearActual !== null ? Number(item.yearActual) : undefined,
    description: item.description ?? '',
    unit: item.unit ?? undefined,
    midSelfComment: item.midSelfComment ?? undefined,
    yearSelfComment: item.yearSelfComment ?? undefined,
  };
}

// ---------- 工作職能 / CARE ----------

export async function getCompetencyTemplates(): Promise<CompetencyTemplate[]> {
  const rows = await db
    .select()
    .from(competencyTemplates)
    .where(isNull(competencyTemplates.deletedAt))
    .orderBy(asc(competencyTemplates.displayOrder), asc(competencyTemplates.id));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    category: r.category,
    categoryDefinition: r.categoryDefinition,
    displayOrder: r.displayOrder,
  }));
}

export async function getCareTemplates(): Promise<CareTemplate[]> {
  const rows = await db
    .select()
    .from(careTemplates)
    .where(isNull(careTemplates.deletedAt))
    .orderBy(asc(careTemplates.displayOrder), asc(careTemplates.id));
  return rows.map((r) => ({
    id: r.id,
    code: r.code,
    name: r.name,
    definition: r.definition,
    displayOrder: r.displayOrder,
  }));
}

export async function getEvaluationCompetencies(
  evaluationId: number,
): Promise<EvaluationCompetency[]> {
  const rows = await db
    .select()
    .from(evaluationCompetencies)
    .where(
      and(
        eq(evaluationCompetencies.evaluationId, evaluationId),
        isNull(evaluationCompetencies.deletedAt),
      ),
    );
  return rows.map((r) => ({
    id: r.id,
    evaluationId: r.evaluationId,
    competencyTemplateId: r.competencyTemplateId,
    selfScore: r.selfScore ?? undefined,
    managerScore: r.managerScore ?? undefined,
    selfComment: r.selfComment ?? undefined,
    managerComment: r.managerComment ?? undefined,
  }));
}

/**
 * 一次撈 cycle 內所有員工的 competency / care 評分，按 employeeId 聚合。
 * 用於 reports/dashboard 等批次頁，避免 N+1 query。
 */
export async function getCycleScoreContext(cycleId: number) {
  const [comps, cares] = await Promise.all([
    db
      .select({
        employeeId: evaluations.employeeId,
        selfScore: evaluationCompetencies.selfScore,
        managerScore: evaluationCompetencies.managerScore,
      })
      .from(evaluationCompetencies)
      .innerJoin(evaluations, eq(evaluations.id, evaluationCompetencies.evaluationId))
      .where(
        and(
          eq(evaluations.cycleId, cycleId),
          isNull(evaluationCompetencies.deletedAt),
          isNull(evaluations.deletedAt),
        ),
      ),
    db
      .select({
        employeeId: evaluations.employeeId,
        selfScore: evaluationCareScores.selfScore,
        managerScore: evaluationCareScores.managerScore,
      })
      .from(evaluationCareScores)
      .innerJoin(evaluations, eq(evaluations.id, evaluationCareScores.evaluationId))
      .where(
        and(
          eq(evaluations.cycleId, cycleId),
          isNull(evaluationCareScores.deletedAt),
          isNull(evaluations.deletedAt),
        ),
      ),
  ]);

  const map = new Map<
    number,
    {
      competencies: { selfScore: number | null; managerScore: number | null }[];
      careScores: { selfScore: number | null; managerScore: number | null }[];
    }
  >();
  const ensure = (empId: number) => {
    let entry = map.get(empId);
    if (!entry) {
      entry = { competencies: [], careScores: [] };
      map.set(empId, entry);
    }
    return entry;
  };
  for (const c of comps) {
    ensure(c.employeeId).competencies.push({
      selfScore: c.selfScore,
      managerScore: c.managerScore,
    });
  }
  for (const c of cares) {
    ensure(c.employeeId).careScores.push({
      selfScore: c.selfScore,
      managerScore: c.managerScore,
    });
  }
  return map;
}

/**
 * 取 cycle 中所有 evaluation_competencies 加上對應 employeeId 對映。
 * 用於 kpi/review 顯示每位部屬已指派的職能。
 */
export async function getCycleEvaluationCompetencies(cycleId: number) {
  return db
    .select({
      employeeId: evaluations.employeeId,
      competencyTemplateId: evaluationCompetencies.competencyTemplateId,
    })
    .from(evaluationCompetencies)
    .innerJoin(evaluations, eq(evaluations.id, evaluationCompetencies.evaluationId))
    .where(
      and(
        eq(evaluations.cycleId, cycleId),
        isNull(evaluationCompetencies.deletedAt),
        isNull(evaluations.deletedAt),
      ),
    );
}

export async function getEvaluationCareScores(
  evaluationId: number,
): Promise<EvaluationCareScore[]> {
  const rows = await db
    .select()
    .from(evaluationCareScores)
    .where(
      and(
        eq(evaluationCareScores.evaluationId, evaluationId),
        isNull(evaluationCareScores.deletedAt),
      ),
    );
  return rows.map((r) => ({
    id: r.id,
    evaluationId: r.evaluationId,
    careTemplateId: r.careTemplateId,
    selfScore: r.selfScore ?? undefined,
    managerScore: r.managerScore ?? undefined,
    selfComment: r.selfComment ?? undefined,
    managerComment: r.managerComment ?? undefined,
  }));
}
