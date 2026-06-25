'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import {
  kpiItems,
  evaluations,
  cycles,
  careTemplates,
  evaluationCareScores,
} from '@/db/schema';
import { isManagerOf, requireSession } from '@/lib/auth-helpers';
import type { KPIItem } from '@/lib/types';

function nowDateString() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * 驗證 session user 是否能改 targetEmployeeId 的 KPI（自己或直屬部屬）。
 */
async function assertCanEditFor(targetEmployeeId: number) {
  const session = await requireSession();
  if (targetEmployeeId === session.user.employeeId) return;
  const ok = await isManagerOf(targetEmployeeId, session.user.employeeId!);
  if (!ok) throw new Error('權限不足');
}

/**
 * 驗證指定 cycle 仍在 setup 階段（才能改 KPI 結構）。
 */
async function assertCycleInSetup(cycleId: number) {
  const [cycle] = await db
    .select({ phase: cycles.phase, deletedAt: cycles.deletedAt })
    .from(cycles)
    .where(eq(cycles.id, cycleId));
  if (!cycle || cycle.deletedAt) throw new Error('週期不存在或已刪除');
  if (cycle.phase !== 'setup') {
    throw new Error('週期已進入評量階段，KPI 結構不能再修改');
  }
}

/** KPI 結構欄位：只有在 setup 階段才能改 */
const STRUCTURE_KEYS = [
  'title',
  'description',
  'weight',
  'unit',
  'midTargetValue',
  'yearTargetValue',
] as const;

export async function addKpiItem(cycleId: number, targetEmployeeId?: number): Promise<KPIItem> {
  const session = await requireSession();
  const employeeId = targetEmployeeId ?? session.user.employeeId!;
  await assertCanEditFor(employeeId);
  await assertCycleInSetup(cycleId);

  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));

  if (!evaluation) {
    await db.insert(evaluations).values({ cycleId, employeeId, status: 'draft' });
  } else if (evaluation.status !== 'draft' && evaluation.status !== 'pending_review') {
    throw new Error('KPI 已鎖定，無法新增');
  }

  const [inserted] = await db
    .insert(kpiItems)
    .values({ cycleId, employeeId, title: '', weight: 0 })
    .$returningId();

  revalidatePath('/kpi/setup');
  revalidatePath('/kpi/review');

  return {
    id: inserted.id,
    cycleId,
    employeeId,
    title: '',
    description: '',
    weight: 0,
  };
}

export async function updateKpiItem(
  itemId: number,
  patch: Partial<typeof kpiItems.$inferInsert>,
) {
  const [item] = await db.select().from(kpiItems).where(eq(kpiItems.id, itemId));
  if (!item) throw new Error('KPI 項目不存在');
  await assertCanEditFor(item.employeeId);

  // 只有當 patch 含結構欄位時才強制 cycle 在 setup
  const touchesStructure = Object.keys(patch).some((k) =>
    (STRUCTURE_KEYS as readonly string[]).includes(k),
  );
  if (touchesStructure) await assertCycleInSetup(item.cycleId);

  await db.update(kpiItems).set(patch).where(eq(kpiItems.id, itemId));
  revalidatePath('/kpi/setup');
  revalidatePath('/kpi/review');
  revalidatePath('/evaluation/self');
  revalidatePath('/evaluation/manager');
}

export async function deleteKpiItem(itemId: number) {
  const [item] = await db.select().from(kpiItems).where(eq(kpiItems.id, itemId));
  if (!item) return;
  await assertCanEditFor(item.employeeId);
  await assertCycleInSetup(item.cycleId);

  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.employeeId, item.employeeId), eq(evaluations.cycleId, item.cycleId)));
  if (evaluation && !['draft', 'pending_review'].includes(evaluation.status)) {
    throw new Error('KPI 已鎖定，無法刪除');
  }

  await db.update(kpiItems).set({ deletedAt: new Date() }).where(eq(kpiItems.id, itemId));
  revalidatePath('/kpi/setup');
  revalidatePath('/kpi/review');
}

export async function submitKpiForReview(cycleId: number) {
  const session = await requireSession();
  const employeeId = session.user.employeeId!;
  await assertCycleInSetup(cycleId);

  const items = await db
    .select()
    .from(kpiItems)
    .where(
      and(
        eq(kpiItems.employeeId, employeeId),
        eq(kpiItems.cycleId, cycleId),
        isNull(kpiItems.deletedAt),
      ),
    );

  if (items.length === 0) throw new Error('請至少新增一個 KPI');
  const sum = items.reduce((s, i) => s + (i.weight ?? 0), 0);
  if (sum !== 100) throw new Error(`權重總和必須為 100%（目前 ${sum}%）`);
  if (items.some((i) => !i.title?.trim())) throw new Error('請填寫所有 KPI 名稱');
  if (items.some((i) => i.midTargetValue === null || i.yearTargetValue === null)) {
    throw new Error('每個 KPI 都必須同時填寫「期中目標」與「年終目標」');
  }

  await db
    .update(evaluations)
    .set({ status: 'pending_review', submittedAt: nowDateString() })
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));

  revalidatePath('/kpi/setup');
  revalidatePath('/kpi/review');
  revalidatePath('/dashboard');
}

export async function approveKpi(employeeId: number, cycleId: number) {
  const session = await requireSession();
  const ok = await isManagerOf(employeeId, session.user.employeeId!);
  if (!ok) throw new Error('權限不足');
  await assertCycleInSetup(cycleId);

  // 核可前驗證權重總和 = 100、欄位齊全
  const items = await db
    .select()
    .from(kpiItems)
    .where(
      and(
        eq(kpiItems.employeeId, employeeId),
        eq(kpiItems.cycleId, cycleId),
        isNull(kpiItems.deletedAt),
      ),
    );
  if (items.length === 0) throw new Error('部屬尚未填寫任何 KPI');
  const sum = items.reduce((s, i) => s + (i.weight ?? 0), 0);
  if (sum !== 100) throw new Error(`權重總和必須為 100%（目前 ${sum}%）`);
  if (items.some((i) => !i.title?.trim())) throw new Error('有 KPI 沒填名稱');
  if (items.some((i) => i.midTargetValue === null || i.yearTargetValue === null)) {
    throw new Error('有 KPI 缺期中或年終目標');
  }

  // 工作職能改為選填，由 assignCompetencies 於 setup 階段獨立設定，這裡不再處理

  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));
  if (!evaluation) throw new Error('Evaluation not found');

  // 重新 approve 時：先清掉舊的 CARE row，避免累積
  await db
    .delete(evaluationCareScores)
    .where(eq(evaluationCareScores.evaluationId, evaluation.id));

  // 建立 4 個 CARE row（每個都建一筆）
  const cares = await db
    .select({ id: careTemplates.id })
    .from(careTemplates)
    .where(isNull(careTemplates.deletedAt));
  if (cares.length > 0) {
    await db.insert(evaluationCareScores).values(
      cares.map((c) => ({
        evaluationId: evaluation.id,
        careTemplateId: c.id,
      })),
    );
  }

  await db
    .update(evaluations)
    .set({ status: 'locked', lockedAt: nowDateString() })
    .where(eq(evaluations.id, evaluation.id));

  revalidatePath('/kpi/review');
  revalidatePath('/dashboard');
}
