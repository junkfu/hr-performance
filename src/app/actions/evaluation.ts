'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import {
  evaluations,
  kpiItems,
  interviewRecords,
  evaluationCompetencies,
  evaluationCareScores,
} from '@/db/schema';
import { isManagerOf, requireSession } from '@/lib/auth-helpers';
import { clampAdjustment } from '@/lib/score';
import type { InferInsertModel } from 'drizzle-orm';
import type { Phase } from '@/lib/types';

function nowDateString() {
  return new Date().toISOString().slice(0, 10);
}

interface ManagerEvalPayload {
  interview: {
    managerNotes: string;
    strengthsNotes: string;
    improvementNotes: string;
    developmentPlan: string;
  };
  midyearScoreAdjustment: number;
}

async function assertManagerOf(employeeId: number) {
  const session = await requireSession();
  const ok = await isManagerOf(employeeId, session.user.employeeId!);
  if (!ok) throw new Error('權限不足');
}

async function writeManagerEvaluation(
  employeeId: number,
  cycleId: number,
  phase: Phase,
  payload: ManagerEvalPayload,
  opts: { submit: boolean },
) {
  await assertManagerOf(employeeId);

  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));
  if (!evaluation) throw new Error('Evaluation not found');

  if (opts.submit) {
    if (!payload.interview.managerNotes || !payload.interview.developmentPlan) {
      throw new Error('請至少填寫「整體評語」與「發展計畫」');
    }
    if (phase === 'yearend') {
      const comps = await db
        .select()
        .from(evaluationCompetencies)
        .where(
          and(
            eq(evaluationCompetencies.evaluationId, evaluation.id),
            isNull(evaluationCompetencies.deletedAt),
          ),
        );
      if (comps.length === 0) throw new Error('尚未指派工作職能');
      if (comps.some((c) => c.managerScore === null)) {
        throw new Error('請完成所有工作職能的主管評分');
      }

      const cares = await db
        .select()
        .from(evaluationCareScores)
        .where(
          and(
            eq(evaluationCareScores.evaluationId, evaluation.id),
            isNull(evaluationCareScores.deletedAt),
          ),
        );
      if (cares.some((c) => c.managerScore === null)) {
        throw new Error('請完成所有 CARE 核心價值的主管評分');
      }
    }
  }

  const adjustment =
    phase === 'midyear'
      ? clampAdjustment(payload.midyearScoreAdjustment)
      : evaluation.midyearScoreAdjustment;

  const [existing] = await db
    .select()
    .from(interviewRecords)
    .where(and(eq(interviewRecords.evaluationId, evaluation.id), eq(interviewRecords.phase, phase)));

  if (existing) {
    await db
      .update(interviewRecords)
      .set({
        managerNotes: payload.interview.managerNotes,
        strengthsNotes: payload.interview.strengthsNotes,
        improvementNotes: payload.interview.improvementNotes,
        developmentPlan: payload.interview.developmentPlan,
      })
      .where(eq(interviewRecords.id, existing.id));
  } else {
    await db.insert(interviewRecords).values({
      evaluationId: evaluation.id,
      phase,
      managerNotes: payload.interview.managerNotes,
      strengthsNotes: payload.interview.strengthsNotes,
      improvementNotes: payload.interview.improvementNotes,
      developmentPlan: payload.interview.developmentPlan,
    } as InferInsertModel<typeof interviewRecords>);
  }

  const evalPatch: Record<string, unknown> = {
    midyearScoreAdjustment: adjustment,
  };
  if (opts.submit) {
    evalPatch.status = 'manager_done';
    evalPatch[phase === 'midyear' ? 'midManagerSubmittedAt' : 'yearManagerSubmittedAt'] =
      nowDateString();
  }
  await db.update(evaluations).set(evalPatch).where(eq(evaluations.id, evaluation.id));

  revalidatePath('/evaluation/manager');
  revalidatePath('/dashboard');
}

export async function setEvaluationOverallComment(
  cycleId: number,
  field: 'selfOverallComment',
  value: string,
) {
  const session = await requireSession();
  const employeeId = session.user.employeeId!;

  await db
    .update(evaluations)
    .set({ [field]: value })
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));

  revalidatePath('/evaluation/self');
}

export async function submitSelfEvaluation(cycleId: number, phase: 'midyear' | 'yearend') {
  const session = await requireSession();
  const employeeId = session.user.employeeId!;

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

  const missingActual = items.some((i) =>
    phase === 'midyear' ? i.midActual === null : i.yearActual === null,
  );
  if (missingActual) throw new Error('請填寫所有 KPI 的實際達成值');

  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));
  if (!evaluation) throw new Error('Evaluation not found');

  // 年終：驗證職能 / CARE 自評全填
  if (phase === 'yearend') {
    const comps = await db
      .select()
      .from(evaluationCompetencies)
      .where(
        and(
          eq(evaluationCompetencies.evaluationId, evaluation.id),
          isNull(evaluationCompetencies.deletedAt),
        ),
      );
    if (comps.length === 0) throw new Error('尚未指派工作職能，請先請主管完成核可');
    if (comps.some((c) => c.selfScore === null)) {
      throw new Error('請完成所有工作職能的自評分數');
    }

    const cares = await db
      .select()
      .from(evaluationCareScores)
      .where(
        and(
          eq(evaluationCareScores.evaluationId, evaluation.id),
          isNull(evaluationCareScores.deletedAt),
        ),
      );
    if (cares.some((c) => c.selfScore === null)) {
      throw new Error('請完成所有 CARE 核心價值的自評分數');
    }
  }

  const patch: Record<string, unknown> = { status: 'self_submitted' };
  patch[phase === 'midyear' ? 'midSelfSubmittedAt' : 'yearSelfSubmittedAt'] = nowDateString();

  await db.update(evaluations).set(patch).where(eq(evaluations.id, evaluation.id));

  revalidatePath('/evaluation/self');
  revalidatePath('/dashboard');
}

export async function saveManagerDraft(
  employeeId: number,
  cycleId: number,
  phase: Phase,
  payload: ManagerEvalPayload,
) {
  return writeManagerEvaluation(employeeId, cycleId, phase, payload, { submit: false });
}

export async function submitManagerEvaluation(
  employeeId: number,
  cycleId: number,
  phase: Phase,
  payload: ManagerEvalPayload,
) {
  return writeManagerEvaluation(employeeId, cycleId, phase, payload, { submit: true });
}

export async function acknowledgeInterview(
  cycleId: number,
  phase: 'midyear' | 'yearend',
  response: string,
) {
  const session = await requireSession();
  const employeeId = session.user.employeeId!;

  const [evaluation] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.employeeId, employeeId), eq(evaluations.cycleId, cycleId)));
  if (!evaluation) throw new Error('Evaluation not found');

  await db
    .update(interviewRecords)
    .set({ acknowledgedAt: nowDateString(), employeeResponse: response })
    .where(and(eq(interviewRecords.evaluationId, evaluation.id), eq(interviewRecords.phase, phase)));

  const patch: Record<string, unknown> = { status: 'acknowledged' };
  patch[phase === 'midyear' ? 'midAcknowledgedAt' : 'yearAcknowledgedAt'] = nowDateString();

  await db
    .update(evaluations)
    .set(patch)
    .where(eq(evaluations.id, evaluation.id));

  revalidatePath('/evaluation/acknowledge');
  revalidatePath('/dashboard');
}
