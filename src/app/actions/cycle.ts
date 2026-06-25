'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { cycles, evaluations, interviewRecords, kpiItems } from '@/db/schema';
import { requireRole } from '@/lib/auth-helpers';

export async function createCycle(input: { name: string; year: number }) {
  await requireRole('hr');
  await db.insert(cycles).values({
    name: input.name,
    year: input.year,
    phase: 'setup',
    startDate: `${input.year}-01-01`,
    endDate: `${input.year}-12-31`,
    midDeadline: `${input.year}-06-30`,
    yearDeadline: `${input.year}-12-31`,
  });
  revalidatePath('/admin/cycles');
}

export async function updateCyclePhase(
  id: number,
  phase: 'setup' | 'midyear' | 'yearend' | 'closed',
) {
  await requireRole('hr');

  // 切到 yearend 時，把該 cycle 已走完期中流程的 evaluation 重置回 locked，
  // 員工才能進入年終的「填實際值 → 自評 → 主管評 → 確認」流程。
  // 期中的時間戳記（mid*）保留不動作為歷史。
  if (phase === 'yearend') {
    await db
      .update(evaluations)
      .set({ status: 'locked' })
      .where(
        and(
          eq(evaluations.cycleId, id),
          inArray(evaluations.status, ['self_submitted', 'manager_done', 'acknowledged']),
        ),
      );
  }

  await db.update(cycles).set({ phase }).where(eq(cycles.id, id));
  revalidatePath('/admin/cycles');
  revalidatePath('/dashboard');
  revalidatePath('/evaluation/self');
  revalidatePath('/evaluation/manager');
  revalidatePath('/evaluation/acknowledge');
}

export async function deleteCycle(id: number) {
  await requireRole('hr');
  // Soft delete：cycle 及其底下的 kpi_items / evaluations / interview_records 一起標記
  const now = new Date();

  const evalIds = (
    await db.select({ id: evaluations.id }).from(evaluations).where(eq(evaluations.cycleId, id))
  ).map((r) => r.id);

  if (evalIds.length > 0) {
    await db
      .update(interviewRecords)
      .set({ deletedAt: now })
      .where(inArray(interviewRecords.evaluationId, evalIds));
  }
  await db.update(evaluations).set({ deletedAt: now }).where(eq(evaluations.cycleId, id));
  await db.update(kpiItems).set({ deletedAt: now }).where(eq(kpiItems.cycleId, id));
  await db.update(cycles).set({ deletedAt: now }).where(eq(cycles.id, id));

  revalidatePath('/admin/cycles');
  revalidatePath('/dashboard');
}
