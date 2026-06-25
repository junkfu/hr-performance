'use client';

import { useState, useTransition } from 'react';
import {
  updateEmployeeStatus,
  updateEmployeeNo,
  updateEmployeeManager,
  updateEmployeeDepartment,
} from '@/app/actions/employee';
import type { EmployeeStatus, Role } from '@/lib/types';

const roleLabel: Record<Role, string> = {
  employee: '員工',
  manager: '主管',
  hr: 'HR',
  ceo: 'CEO',
};

const statusLabel: Record<EmployeeStatus, string> = {
  active: '在職',
  on_leave: '留職停薪',
  terminated: '離職',
  exempted: '免考核',
};

const statusColor: Record<EmployeeStatus, string> = {
  active: 'bg-emerald-100 text-emerald-700',
  on_leave: 'bg-amber-100 text-amber-700',
  terminated: 'bg-slate-200 text-slate-600',
  exempted: 'bg-sky-100 text-sky-700',
};

interface EmployeeRow {
  id: number;
  employeeNo: string | null;
  name: string;
  email: string;
  jobTitle: string;
  departmentId: number | null;
  managerId: number | null;
  role: Role;
  status: EmployeeStatus;
}

interface DepartmentRow {
  id: number;
  name: string;
  parentDepartmentId: number | null;
  managerEmployeeId: number | null;
}

function departmentPath(deptId: number | null, depts: DepartmentRow[]): string {
  if (deptId === null) return '—';
  const map = new Map(depts.map((d) => [d.id, d]));
  const path: string[] = [];
  let cur: number | null = deptId;
  while (cur !== null) {
    const d = map.get(cur);
    if (!d) break;
    path.unshift(d.name);
    cur = d.parentDepartmentId;
  }
  return path.length > 0 ? path.join(' › ') : '—';
}

interface DeptOption {
  id: number;
  name: string;
  depth: number;
}

function flattenDepartments(depts: DepartmentRow[]): DeptOption[] {
  const byParent = new Map<number | null, DepartmentRow[]>();
  for (const d of depts) {
    const list = byParent.get(d.parentDepartmentId) ?? [];
    list.push(d);
    byParent.set(d.parentDepartmentId, list);
  }
  const out: DeptOption[] = [];
  const walk = (parentId: number | null, depth: number) => {
    const list = byParent.get(parentId) ?? [];
    list.sort((a, b) => a.name.localeCompare(b.name));
    for (const d of list) {
      out.push({ id: d.id, name: d.name, depth });
      walk(d.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

interface Props {
  employees: EmployeeRow[];
  departments: DepartmentRow[];
}

export default function EmployeesAdminClient({ employees, departments }: Props) {
  const [pending, startTransition] = useTransition();
  const [noDraft, setNoDraft] = useState<Record<number, string>>({});

  const activeCount = employees.filter((e) => e.status === 'active').length;
  const onLeaveCount = employees.filter((e) => e.status === 'on_leave').length;
  const terminatedCount = employees.filter((e) => e.status === 'terminated').length;
  const exemptedCount = employees.filter((e) => e.status === 'exempted').length;

  const onChangeStatus = (id: number, status: EmployeeStatus) => {
    startTransition(async () => {
      try {
        await updateEmployeeStatus(id, status);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onBlurEmployeeNo = (id: number, original: string | null, value: string) => {
    if (value === (original ?? '')) return;
    startTransition(async () => {
      try {
        await updateEmployeeNo(id, value);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onChangeManager = (id: number, managerId: number | null) => {
    startTransition(async () => {
      try {
        await updateEmployeeManager(id, managerId);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onChangeDepartment = (id: number, departmentId: number | null) => {
    startTransition(async () => {
      try {
        await updateEmployeeDepartment(id, departmentId);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const deptOptions = flattenDepartments(departments);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">員工與組織</h1>
        <p className="mt-1 text-sm text-slate-500">維護員工狀態、部門、主管關係</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {departments.map((d) => {
          const dept = employees.filter((e) => e.departmentId === d.id && e.status === 'active');
          const manager = employees.find((e) => e.id === d.managerEmployeeId);
          return (
            <div key={d.id} className="card p-5">
              <div className="text-sm text-slate-500">{dept.length} 位在職</div>
              <div className="mt-1 text-lg font-semibold text-slate-800">{d.name}</div>
              {manager && (
                <div className="mt-2 text-sm text-slate-600">
                  主管：<span className="font-medium">{manager.name}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex gap-2 text-xs">
        <span className={`badge ${statusColor.active}`}>在職 {activeCount}</span>
        <span className={`badge ${statusColor.exempted}`}>免考核 {exemptedCount}</span>
        <span className={`badge ${statusColor.on_leave}`}>留職停薪 {onLeaveCount}</span>
        <span className={`badge ${statusColor.terminated}`}>離職 {terminatedCount}</span>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">工號</th>
              <th className="px-4 py-3">姓名</th>
              <th className="px-4 py-3">部門</th>
              <th className="px-4 py-3">直屬主管</th>
              <th className="px-4 py-3">角色</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">狀態</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {employees.map((emp) => {
              const manager = employees.find((e) => e.id === emp.managerId);
              const isInactive = emp.status !== 'active';
              const currentNo = noDraft[emp.id] ?? emp.employeeNo ?? '';
              return (
                <tr
                  key={emp.id}
                  className={`hover:bg-slate-50 ${isInactive ? 'opacity-60' : ''}`}
                >
                  <td className="px-4 py-3">
                    <input
                      className="w-24 rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-xs uppercase tracking-wide text-slate-700 focus:border-brand-400 focus:outline-none"
                      value={currentNo}
                      placeholder="B—"
                      maxLength={20}
                      onChange={(e) =>
                        setNoDraft((prev) => ({ ...prev, [emp.id]: e.target.value }))
                      }
                      onBlur={(e) => onBlurEmployeeNo(emp.id, emp.employeeNo, e.target.value)}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800">{emp.name}</td>
                  <td className="px-4 py-3">
                    <select
                      disabled={pending}
                      value={emp.departmentId ?? ''}
                      onChange={(e) =>
                        onChangeDepartment(
                          emp.id,
                          e.target.value === '' ? null : Number(e.target.value),
                        )
                      }
                      className="w-44 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-brand-400 focus:outline-none"
                      title={departmentPath(emp.departmentId, departments)}
                    >
                      <option value="">— 無 —</option>
                      {deptOptions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {'　'.repeat(d.depth)}
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      disabled={pending}
                      value={emp.managerId ?? ''}
                      onChange={(e) =>
                        onChangeManager(emp.id, e.target.value === '' ? null : Number(e.target.value))
                      }
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 focus:border-brand-400 focus:outline-none"
                    >
                      <option value="">— 無 —</option>
                      {employees
                        .filter((c) => c.id !== emp.id && c.status === 'active')
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}（{roleLabel[c.role]}）
                          </option>
                        ))}
                    </select>
                    {manager && manager.status !== 'active' && (
                      <span className="ml-2 text-[10px] text-rose-500">
                        ⚠ 主管已{statusLabel[manager.status]}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge bg-slate-100 text-slate-700">{roleLabel[emp.role]}</span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">{emp.email}</td>
                  <td className="px-4 py-3">
                    <select
                      disabled={pending}
                      value={emp.status}
                      onChange={(e) => onChangeStatus(emp.id, e.target.value as EmployeeStatus)}
                      className={`badge cursor-pointer border-0 ${statusColor[emp.status]}`}
                    >
                      <option value="active">在職</option>
                      <option value="exempted">免考核</option>
                      <option value="on_leave">留職停薪</option>
                      <option value="terminated">離職</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="card bg-amber-50/50 p-4 text-xs text-amber-800">
        💡 狀態說明：
        <ul className="ml-4 mt-1 list-disc space-y-0.5">
          <li>「在職」：正常走考核流程。</li>
          <li>「免考核」：可登入、可走主管流程（如有部屬），但本人不需填 KPI、不出現在部屬考核名單。適用於試用期、約聘等。</li>
          <li>「留職停薪」、「離職」：無法登入，不出現在部屬列表與現行週期報表。歷史資料保留。</li>
        </ul>
      </div>
    </div>
  );
}
