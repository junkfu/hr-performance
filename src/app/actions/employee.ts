'use server';

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { employees, employeeStatusEnum } from '@/db/schema';
import { requireRole } from '@/lib/auth-helpers';

export async function updateEmployeeStatus(
  employeeId: number,
  status: (typeof employeeStatusEnum)[number],
) {
  await requireRole('hr');
  if (!employeeStatusEnum.includes(status)) throw new Error('狀態值不正確');

  await db.update(employees).set({ status }).where(eq(employees.id, employeeId));

  revalidatePath('/admin/employees');
  revalidatePath('/dashboard');
  revalidatePath('/kpi/review');
  revalidatePath('/evaluation/manager');
  revalidatePath('/reports/department');
  revalidatePath('/reports/company');
}

export async function updateEmployeeNo(employeeId: number, employeeNo: string) {
  await requireRole('hr');
  const trimmed = employeeNo.trim();
  await db
    .update(employees)
    .set({ employeeNo: trimmed === '' ? null : trimmed })
    .where(eq(employees.id, employeeId));

  revalidatePath('/admin/employees');
}

export async function updateEmployeeDepartment(
  employeeId: number,
  departmentId: number | null,
) {
  await requireRole('hr');
  await db.update(employees).set({ departmentId }).where(eq(employees.id, employeeId));

  revalidatePath('/admin/employees');
  revalidatePath('/admin/departments');
  revalidatePath('/dashboard');
  revalidatePath('/kpi/review');
  revalidatePath('/evaluation/manager');
  revalidatePath('/reports/department');
  revalidatePath('/reports/company');
}

export async function updateEmployeeManager(employeeId: number, managerId: number | null) {
  await requireRole('hr');
  if (managerId !== null && managerId === employeeId) {
    throw new Error('員工不能是自己的主管');
  }
  if (managerId !== null) {
    const [target] = await db.select().from(employees).where(eq(employees.id, managerId));
    if (!target) throw new Error('指定的主管不存在');
    if (target.managerId === employeeId) {
      throw new Error('循環關係：對方的主管已是這位員工');
    }
  }
  await db.update(employees).set({ managerId }).where(eq(employees.id, employeeId));

  revalidatePath('/admin/employees');
  revalidatePath('/dashboard');
  revalidatePath('/kpi/review');
  revalidatePath('/evaluation/manager');
}
