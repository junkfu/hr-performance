import { isNull } from 'drizzle-orm';
import { auth } from '@/auth';
import { db } from '@/db';
import { departments, employees } from '@/db/schema';
import DepartmentsAdminClient from './DepartmentsAdminClient';

export default async function DepartmentsAdminPage() {
  const session = await auth();
  if (session?.user.role !== 'hr') {
    return <div className="card p-6 text-slate-500">此頁僅 HR 角色可使用。</div>;
  }

  const depts = await db
    .select()
    .from(departments)
    .where(isNull(departments.deletedAt));
  const emps = await db.select().from(employees).where(isNull(employees.deletedAt));

  const empCountByDept = new Map<number, number>();
  for (const e of emps) {
    if (e.departmentId !== null) {
      empCountByDept.set(e.departmentId, (empCountByDept.get(e.departmentId) ?? 0) + 1);
    }
  }

  return (
    <DepartmentsAdminClient
      depts={depts.map((d) => ({
        id: d.id,
        name: d.name,
        parentDepartmentId: d.parentDepartmentId,
        managerEmployeeId: d.managerEmployeeId,
        employeeCount: empCountByDept.get(d.id) ?? 0,
      }))}
      employees={emps
        .filter((e) => e.status === 'active')
        .map((e) => ({ id: e.id, name: e.name, role: e.role }))}
    />
  );
}
