'use client';

import { Fragment, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { useRouter } from 'next/navigation';
import StatusBadge from '@/components/StatusBadge';
import KPIScoreRow from '@/components/kpi/KPIScoreRow';
import type { EvalStatus, KPIItem, Phase } from '@/lib/types';

interface Row {
  emp: { id: number; name: string; jobTitle: string; deptName: string };
  status: EvalStatus | null;
  score: number | null;
  items: KPIItem[];
}

interface DeptInfo {
  id: number;
  name: string;
  parentDepartmentId: number | null;
}

interface Props {
  cycleName: string;
  phase: Phase;
  phaseLabel: string;
  role: 'manager' | 'hr';
  departments: DeptInfo[];
  /** 主管只能切自己管的部門及其後代；null = 不限制（HR）*/
  allowedDeptIds: number[] | null;
  currentDeptId: number;
  rows: Row[];
}

interface DeptOption extends DeptInfo {
  depth: number;
}

function buildFlatTree(depts: DeptInfo[]): DeptOption[] {
  const byParent = new Map<number | null, DeptInfo[]>();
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
      out.push({ ...d, depth });
      walk(d.id, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

function pathOf(deptId: number, depts: DeptInfo[]): string {
  const map = new Map(depts.map((d) => [d.id, d]));
  const path: string[] = [];
  let cur: number | null = deptId;
  while (cur !== null) {
    const d = map.get(cur);
    if (!d) break;
    path.unshift(d.name);
    cur = d.parentDepartmentId;
  }
  return path.join(' › ');
}

export default function DepartmentReportClient(props: Props) {
  const router = useRouter();
  const [openId, setOpenId] = useState<number | null>(null);
  const flat = useMemo(() => buildFlatTree(props.departments), [props.departments]);
  const allowSet = useMemo(
    () => (props.allowedDeptIds ? new Set(props.allowedDeptIds) : null),
    [props.allowedDeptIds],
  );

  const chartData = props.rows
    .filter((r) => r.score !== null)
    .map((r) => ({ name: r.emp.name, score: Number(r.score!.toFixed(1)) }));

  const avg = chartData.length > 0
    ? chartData.reduce((s, r) => s + r.score, 0) / chartData.length
    : 0;

  const currentPath = pathOf(props.currentDeptId, props.departments);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">部門報表</h1>
          <p className="mt-1 text-sm text-slate-500">
            {props.cycleName} · {props.phaseLabel}評量
          </p>
          <p className="mt-0.5 text-xs text-slate-400">範圍：{currentPath}（含所有下層）</p>
        </div>
        <select
          className="input w-64"
          value={props.currentDeptId}
          onChange={(e) => router.push(`/reports/department?dept=${e.target.value}`)}
        >
          {flat
            .filter((d) => allowSet === null || allowSet.has(d.id))
            .map((d) => (
              <option key={d.id} value={d.id}>
                {'　'.repeat(d.depth)}
                {d.name}
              </option>
            ))}
        </select>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4">
          <div className="text-xs text-slate-500">範圍內員工數</div>
          <div className="mt-1 text-2xl font-bold text-slate-800">{props.rows.length}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">已完成評分</div>
          <div className="mt-1 text-2xl font-bold text-slate-800">{chartData.length}</div>
        </div>
        <div className="card p-4">
          <div className="text-xs text-slate-500">平均分數</div>
          <div className="mt-1 text-2xl font-bold text-brand-700">{avg.toFixed(1)}</div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 font-semibold text-slate-800">員工分數分佈</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="score" fill="#10b981" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="w-8 px-4 py-3"></th>
              <th className="px-4 py-3">員工</th>
              <th className="px-4 py-3">職稱</th>
              <th className="px-4 py-3">所屬</th>
              <th className="px-4 py-3">狀態</th>
              <th className="px-4 py-3 text-right">主管評分</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {props.rows.map(({ emp, status, score, items }) => {
              const open = openId === emp.id;
              return (
                <Fragment key={emp.id}>
                  <tr
                    className="cursor-pointer hover:bg-slate-50"
                    onClick={() => setOpenId(open ? null : emp.id)}
                  >
                    <td className="px-4 py-3 text-slate-400">
                      <svg
                        className={`h-4 w-4 transition-transform ${open ? 'rotate-90' : ''}`}
                        viewBox="0 0 20 20"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path
                          fillRule="evenodd"
                          d="M7.21 14.77a.75.75 0 0 1 .02-1.06L11.168 10 7.23 6.29a.75.75 0 1 1 1.04-1.08l4.5 4.25a.75.75 0 0 1 0 1.08l-4.5 4.25a.75.75 0 0 1-1.06-.02Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{emp.name}</td>
                    <td className="px-4 py-3 text-slate-600">{emp.jobTitle}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{emp.deptName}</td>
                    <td className="px-4 py-3">
                      {status ? <StatusBadge status={status} /> : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-800">
                      {score !== null ? score.toFixed(0) : '—'}
                    </td>
                  </tr>
                  {open && (
                    <tr className="bg-slate-50/50">
                      <td colSpan={6} className="px-4 py-4">
                        <div className="mb-2 text-xs font-medium text-slate-500">
                          {emp.name}的 KPI 項目（{props.phaseLabel}）
                        </div>
                        {items.length > 0 ? (
                          <div className="space-y-3">
                            {items.map((item) => (
                              <KPIScoreRow key={item.id} item={item} phase={props.phase} />
                            ))}
                          </div>
                        ) : (
                          <div className="text-sm text-slate-400">此員工尚無 KPI 項目</div>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
            {props.rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-slate-400">
                  此範圍尚無員工
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
