'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import {
  competencyTemplates,
  evaluationCompetencies,
  evaluationCareScores,
  evaluations,
  cycles,
} from '@/db/schema';
import { isManagerOf, requireSession } from '@/lib/auth-helpers';

function clampScore(score: number | null): number | null {
  if (score === null) return null;
  if (Number.isNaN(score)) return null;
  return Math.max(1, Math.min(5, Math.round(score)));
}

/**
 * 主管於 setup 階段指派工作職能（選填，0~2 個）。
 * - 只要週期仍在 setup 階段就能設定／改，與 KPI 核可鎖定解耦
 * - 重新指派時先 hard delete 舊 row 再寫入（保持 idempotent）
 * - CARE row 由 approveKpi 於核可時建立，這裡不碰
 */
export async function assignCompetencies(
  employeeId: number,
  cycleId: number,
  competencyTemplateIds: number[],
) {
  const session = await requireSession();
  const ok = await isManagerOf(employeeId, session.user.employeeId!);
  if (!ok) throw new Error('權限不足');

  const [cycle] = await db
    .select({ phase: cycles.phase, deletedAt: cycles.deletedAt })
    .from(cycles)
    .where(eq(cycles.id, cycleId));
  if (!cycle || cycle.deletedAt) throw new Error('週期不存在或已刪除');
  if (cycle.phase !== 'setup') throw new Error('週期已進入評量階段，無法再調整工作職能');

  if (competencyTemplateIds.length > 2) {
    throw new Error('最多只能指派 2 個工作職能');
  }
  if (new Set(competencyTemplateIds).size !== competencyTemplateIds.length) {
    throw new Error('工作職能不能重複');
  }
  if (competencyTemplateIds.length > 0) {
    const tmpls = await db
      .select({ id: competencyTemplates.id })
      .from(competencyTemplates)
      .where(isNull(competencyTemplates.deletedAt));
    const validIds = new Set(tmpls.map((t) => t.id));
    if (!competencyTemplateIds.every((id) => validIds.has(id))) {
      throw new Error('指定的工作職能不存在');
    }
  }

  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));
  if (!evaluation) throw new Error('Evaluation not found');

  // 先清舊（重新指派時避免累積）
  await db
    .delete(evaluationCompetencies)
    .where(eq(evaluationCompetencies.evaluationId, evaluation.id));

  if (competencyTemplateIds.length > 0) {
    await db.insert(evaluationCompetencies).values(
      competencyTemplateIds.map((tid) => ({
        evaluationId: evaluation.id,
        competencyTemplateId: tid,
      })),
    );
  }

  revalidatePath('/kpi/review');
  revalidatePath('/evaluation/self');
  revalidatePath('/evaluation/manager');
}

interface ScorePatch {
  score?: number | null;
  comment?: string | null;
}

async function loadCompetencyRow(rowId: number) {
  const [row] = await db
    .select({
      id: evaluationCompetencies.id,
      evaluationId: evaluationCompetencies.evaluationId,
      employeeId: evaluations.employeeId,
      cycleId: evaluations.cycleId,
    })
    .from(evaluationCompetencies)
    .innerJoin(evaluations, eq(evaluations.id, evaluationCompetencies.evaluationId))
    .where(eq(evaluationCompetencies.id, rowId));
  return row;
}

async function loadCareRow(rowId: number) {
  const [row] = await db
    .select({
      id: evaluationCareScores.id,
      evaluationId: evaluationCareScores.evaluationId,
      employeeId: evaluations.employeeId,
      cycleId: evaluations.cycleId,
    })
    .from(evaluationCareScores)
    .innerJoin(evaluations, eq(evaluations.id, evaluationCareScores.evaluationId))
    .where(eq(evaluationCareScores.id, rowId));
  return row;
}

export async function saveSelfCompetencyScore(rowId: number, patch: ScorePatch) {
  const session = await requireSession();
  const row = await loadCompetencyRow(rowId);
  if (!row) throw new Error('項目不存在');
  if (row.employeeId !== session.user.employeeId) throw new Error('權限不足');

  const update: Record<string, unknown> = {};
  if ('score' in patch) update.selfScore = clampScore(patch.score ?? null);
  if ('comment' in patch) update.selfComment = patch.comment ?? null;

  await db.update(evaluationCompetencies).set(update).where(eq(evaluationCompetencies.id, rowId));
  revalidatePath('/evaluation/self');
}

export async function saveManagerCompetencyScore(rowId: number, patch: ScorePatch) {
  const session = await requireSession();
  const row = await loadCompetencyRow(rowId);
  if (!row) throw new Error('項目不存在');
  const ok = await isManagerOf(row.employeeId, session.user.employeeId!);
  if (!ok) throw new Error('權限不足');

  const update: Record<string, unknown> = {};
  if ('score' in patch) update.managerScore = clampScore(patch.score ?? null);
  if ('comment' in patch) update.managerComment = patch.comment ?? null;

  await db.update(evaluationCompetencies).set(update).where(eq(evaluationCompetencies.id, rowId));
  revalidatePath('/evaluation/manager');
}

export async function saveSelfCareScore(rowId: number, patch: ScorePatch) {
  const session = await requireSession();
  const row = await loadCareRow(rowId);
  if (!row) throw new Error('項目不存在');
  if (row.employeeId !== session.user.employeeId) throw new Error('權限不足');

  const update: Record<string, unknown> = {};
  if ('score' in patch) update.selfScore = clampScore(patch.score ?? null);
  if ('comment' in patch) update.selfComment = patch.comment ?? null;

  await db.update(evaluationCareScores).set(update).where(eq(evaluationCareScores.id, rowId));
  revalidatePath('/evaluation/self');
}

export async function saveManagerCareScore(rowId: number, patch: ScorePatch) {
  const session = await requireSession();
  const row = await loadCareRow(rowId);
  if (!row) throw new Error('項目不存在');
  const ok = await isManagerOf(row.employeeId, session.user.employeeId!);
  if (!ok) throw new Error('權限不足');

  const update: Record<string, unknown> = {};
  if ('score' in patch) update.managerScore = clampScore(patch.score ?? null);
  if ('comment' in patch) update.managerComment = patch.comment ?? null;

  await db.update(evaluationCareScores).set(update).where(eq(evaluationCareScores.id, rowId));
  revalidatePath('/evaluation/manager');
}
