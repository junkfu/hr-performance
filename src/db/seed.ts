import 'dotenv/config';
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import { eq } from 'drizzle-orm';
import * as schema from './schema';
import * as mock from '../lib/mock-data';

async function main() {
  const pool = mysql.createPool({ uri: process.env.DATABASE_URL });
  const db = drizzle(pool, { schema, mode: 'default' });

  console.log('🧹 清空既有資料...');
  await db.delete(schema.interviewRecords);
  await db.delete(schema.evaluations);
  await db.delete(schema.kpiItems);
  await db.delete(schema.kpiTemplates);
  await db.delete(schema.cycles);
  await db.delete(schema.employees);
  await db.delete(schema.departments);

  console.log('🌱 灌入 mock 資料...');

  // === 1. departments（先不設 managerEmployeeId）===
  const deptIdMap = new Map<string, number>();
  for (const d of mock.departments) {
    const [r] = await db.insert(schema.departments).values({ name: d.name }).$returningId();
    deptIdMap.set(d.id, r.id);
  }

  // === 2. employees（按層級順序：CEO/HR → managers → employees）===
  const empIdMap = new Map<string, number>();
  const order = ['ceo', 'hr', 'manager', 'employee'] as const;
  for (const role of order) {
    for (const e of mock.employees.filter((x) => x.role === role)) {
      const [r] = await db
        .insert(schema.employees)
        .values({
          employeeNo: e.employeeNo,
          name: e.name,
          email: e.email,
          jobTitle: e.jobTitle,
          departmentId: deptIdMap.get(e.departmentId) ?? null,
          managerId: e.managerId ? empIdMap.get(e.managerId) ?? null : null,
          role: e.role,
        })
        .$returningId();
      empIdMap.set(e.id, r.id);
    }
  }

  // === 3. departments 更新 managerEmployeeId ===
  for (const d of mock.departments) {
    await db
      .update(schema.departments)
      .set({ managerEmployeeId: empIdMap.get(d.managerId) ?? null })
      .where(eq(schema.departments.id, deptIdMap.get(d.id)!));
  }

  // === 4. cycles ===
  const cycleIdMap = new Map<string, number>();
  for (const c of mock.cycles) {
    const [r] = await db
      .insert(schema.cycles)
      .values({
        name: c.name,
        year: c.year,
        phase: c.phase,
        startDate: c.startDate,
        endDate: c.endDate,
        midDeadline: c.midDeadline,
        yearDeadline: c.yearDeadline,
      })
      .$returningId();
    cycleIdMap.set(c.id, r.id);
  }

  // === 5. kpi templates ===
  for (const t of mock.kpiTemplates) {
    await db.insert(schema.kpiTemplates).values({
      title: t.title,
      description: t.description,
      suggestedWeight: t.suggestedWeight,
      unit: t.unit ?? null,
      category: t.category,
    });
  }

  // === 6. kpi items ===
  const kpiIdMap = new Map<string, number>();
  for (const k of mock.kpiItems) {
    const [r] = await db
      .insert(schema.kpiItems)
      .values({
        cycleId: cycleIdMap.get(k.cycleId)!,
        employeeId: empIdMap.get(k.employeeId)!,
        title: k.title,
        description: k.description,
        weight: k.weight,
        unit: k.unit,
        midTargetValue: String(k.midTargetValue),
        midActual: k.midActual !== undefined ? String(k.midActual) : null,
        midSelfComment: k.midSelfComment ?? null,
        yearTargetValue: String(k.yearTargetValue),
        yearActual: k.yearActual !== undefined ? String(k.yearActual) : null,
        yearSelfComment: k.yearSelfComment ?? null,
      })
      .$returningId();
    kpiIdMap.set(k.id, r.id);
  }

  // === 7. evaluations ===
  const evalIdMap = new Map<string, number>();
  for (const e of mock.evaluations) {
    const [r] = await db
      .insert(schema.evaluations)
      .values({
        cycleId: cycleIdMap.get(e.cycleId)!,
        employeeId: empIdMap.get(e.employeeId)!,
        status: e.status,
        selfOverallComment: e.selfOverallComment ?? null,
        submittedAt: e.submittedAt ?? null,
        lockedAt: e.lockedAt ?? null,
        midSelfSubmittedAt: e.midSelfSubmittedAt ?? null,
        midManagerSubmittedAt: e.midManagerSubmittedAt ?? null,
        midAcknowledgedAt: e.midAcknowledgedAt ?? null,
        yearSelfSubmittedAt: e.yearSelfSubmittedAt ?? null,
        yearManagerSubmittedAt: e.yearManagerSubmittedAt ?? null,
        yearAcknowledgedAt: e.yearAcknowledgedAt ?? null,
      })
      .$returningId();
    evalIdMap.set(e.id, r.id);
  }

  // === 8. interview records ===
  for (const r of mock.interviewRecords) {
    await db.insert(schema.interviewRecords).values({
      evaluationId: evalIdMap.get(r.evaluationId)!,
      phase: r.phase,
      managerNotes: r.managerNotes,
      strengthsNotes: r.strengthsNotes,
      improvementNotes: r.improvementNotes,
      developmentPlan: r.developmentPlan,
      createdAt: new Date(r.createdAt),
      acknowledgedAt: r.acknowledgedAt ?? null,
      employeeResponse: r.employeeResponse ?? null,
    });
  }

  // === 9. 自動加入 fu.chang@icryobank.com 為 HR ===
  await db
    .insert(schema.employees)
    .values({
      name: 'Fu Chang',
      email: 'fu.chang@icryobank.com',
      jobTitle: 'IT Manager',
      role: 'hr',
    })
    .onDuplicateKeyUpdate({ set: { role: 'hr' } });

  console.log('✅ Seed 完成');
  console.log(`  - departments: ${mock.departments.length}`);
  console.log(`  - employees: ${mock.employees.length} + fu.chang`);
  console.log(`  - cycles: ${mock.cycles.length}`);
  console.log(`  - kpi templates: ${mock.kpiTemplates.length}`);
  console.log(`  - kpi items: ${mock.kpiItems.length}`);
  console.log(`  - evaluations: ${mock.evaluations.length}`);
  console.log(`  - interview records: ${mock.interviewRecords.length}`);

  await pool.end();
}

main().catch((err) => {
  console.error('❌ Seed 失敗:', err);
  process.exit(1);
});
