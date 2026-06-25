import { auth } from '@/auth';
import { getAllDepartments, getAllEmployees } from '@/lib/queries';
import EmployeesAdminClient from './EmployeesAdminClient';

export default async function EmployeesPage() {
  const session = await auth();
  if (session?.user.role !== 'hr') {
    return <div className="card p-6 text-slate-500">此頁僅 HR 角色可使用。</div>;
  }

  const employees = await getAllEmployees();
  const departments = await getAllDepartments();

  return (
    <EmployeesAdminClient
      employees={employees.map((e) => ({
        id: e.id,
        employeeNo: e.employeeNo,
        name: e.name,
        email: e.email,
        jobTitle: e.jobTitle,
        departmentId: e.departmentId,
        managerId: e.managerId,
        role: e.role,
        status: e.status,
      }))}
      departments={departments.map((d) => ({
        id: d.id,
        name: d.name,
        parentDepartmentId: d.parentDepartmentId,
        managerEmployeeId: d.managerEmployeeId,
      }))}
    />
  );
}
