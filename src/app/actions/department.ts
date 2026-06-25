'use server';

import { revalidatePath } from 'next/cache';
import { and, eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { departments, employees } from '@/db/schema';
import { requireRole } from '@/lib/auth-helpers';
import { descendantDepartmentIds } from '@/lib/queries';

async function fetchActiveDepts() {
  return db
    .select({
      id: departments.id,
      parentDepartmentId: departments.parentDepartmentId,
      managerEmployeeId: departments.managerEmployeeId,
    })
    .from(departments)
    .where(isNull(departments.deletedAt));
}

export async function createDepartment(input: {
  name: string;
  parentId: number | null;
  managerId: number | null;
}) {
  await requireRole('hr');
  const name = input.name.trim();
  if (!name) throw new Error('部門名稱不可空');

  await db.insert(departments).values({
    name,
    parentDepartmentId: input.parentId,
    managerEmployeeId: input.managerId,
  });

  revalidatePath('/admin/departments');
  revalidatePath('/admin/employees');
}

export async function updateDepartment(
  id: number,
  patch: { name?: string; parentId?: number | null; managerId?: number | null },
) {
  await requireRole('hr');

  const update: Record<string, unknown> = {};

  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) throw new Error('部門名稱不可空');
    update.name = name;
  }

  if (patch.parentId !== undefined) {
    if (patch.parentId === id) throw new Error('部門不能是自己的上層');
    if (patch.parentId !== null) {
      const all = await fetchActiveDepts();
      const myDescendants = descendantDepartmentIds(id, all);
      if (myDescendants.includes(patch.parentId)) {
        throw new Error('循環關係：上層部門不能是自己的子孫部門');
      }
    }
    update.parentDepartmentId = patch.parentId;
  }

  if (patch.managerId !== undefined) {
    update.managerEmployeeId = patch.managerId;
  }

  if (Object.keys(update).length === 0) return;

  await db.update(departments).set(update).where(eq(departments.id, id));

  revalidatePath('/admin/departments');
  revalidatePath('/admin/employees');
  revalidatePath('/dashboard');
  revalidatePath('/kpi/review');
  revalidatePath('/evaluation/manager');
  revalidatePath('/reports/department');
}

export async function deleteDepartment(id: number) {
  await requireRole('hr');

  const [child] = await db
    .select({ id: departments.id })
    .from(departments)
    .where(
      and(eq(departments.parentDepartmentId, id), isNull(departments.deletedAt)),
    )
    .limit(1);
  if (child) throw new Error('此部門仍有子部門，請先處理子部門');

  const [emp] = await db
    .select({ id: employees.id })
    .from(employees)
    .where(and(eq(employees.departmentId, id), isNull(employees.deletedAt)))
    .limit(1);
  if (emp) throw new Error('此部門仍有員工，請先把員工移到其他部門');

  await db.update(departments).set({ deletedAt: new Date() }).where(eq(departments.id, id));

  revalidatePath('/admin/departments');
  revalidatePath('/admin/employees');
}
