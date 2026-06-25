import { auth } from '@/auth';
import { eq, isNull } from 'drizzle-orm';
import { db } from '@/db';
import { departments, employees } from '@/db/schema';
import { ancestorDepartmentIds } from './queries';

export async function requireSession() {
  const session = await auth();
  if (!session?.user?.employeeId || !session.user.role) {
    throw new Error('未登入或員工資料不存在');
  }
  return session;
}

export async function requireRole(...roles: ('employee' | 'manager' | 'hr' | 'ceo')[]) {
  const session = await requireSession();
  if (!roles.includes(session.user.role!)) {
    throw new Error('權限不足');
  }
  return session;
}

/**
 * 我是否能管理 targetEmployeeId？
 *   (a) 我是他的直屬主管（employees.managerId === me）
 *   (b) 我管理他所屬部門 — 或部門的任一上層（祖先）部門
 */
export async function isManagerOf(
  targetEmployeeId: number,
  meId: number,
): Promise<boolean> {
  const [emp] = await db.select().from(employees).where(eq(employees.id, targetEmployeeId));
  if (!emp) return false;
  if (emp.managerId === meId) return true;
  if (emp.departmentId == null) return false;

  const allDepts = await db
    .select({
      id: departments.id,
      parentDepartmentId: departments.parentDepartmentId,
      managerEmployeeId: departments.managerEmployeeId,
    })
    .from(departments)
    .where(isNull(departments.deletedAt));

  const ancestors = ancestorDepartmentIds(emp.departmentId, allDepts);
  return allDepts.some((d) => ancestors.includes(d.id) && d.managerEmployeeId === meId);
}
