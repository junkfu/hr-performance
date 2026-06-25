'use client';

import { useMemo, useState, useTransition } from 'react';
import { ChevronRight, Plus, Trash2, Pencil, Save, X } from 'lucide-react';
import {
  createDepartment,
  updateDepartment,
  deleteDepartment,
} from '@/app/actions/department';
import type { Role } from '@/lib/types';

interface DeptRow {
  id: number;
  name: string;
  parentDepartmentId: number | null;
  managerEmployeeId: number | null;
  employeeCount: number;
}

interface EmpRow {
  id: number;
  name: string;
  role: Role;
}

interface Props {
  depts: DeptRow[];
  employees: EmpRow[];
}

interface TreeNode extends DeptRow {
  children: TreeNode[];
  depth: number;
}

function buildTree(depts: DeptRow[]): TreeNode[] {
  const map = new Map<number, TreeNode>();
  for (const d of depts) map.set(d.id, { ...d, children: [], depth: 0 });
  const roots: TreeNode[] = [];
  for (const d of depts) {
    const node = map.get(d.id)!;
    if (d.parentDepartmentId === null) {
      roots.push(node);
    } else {
      const parent = map.get(d.parentDepartmentId);
      if (parent) {
        parent.children.push(node);
        node.depth = parent.depth + 1;
      } else {
        roots.push(node);
      }
    }
  }
  const sortRec = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
    nodes.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
}

function flatten(roots: TreeNode[], depth = 0): TreeNode[] {
  const out: TreeNode[] = [];
  for (const n of roots) {
    n.depth = depth;
    out.push(n);
    out.push(...flatten(n.children, depth + 1));
  }
  return out;
}

function pathOf(deptId: number, depts: DeptRow[]): string {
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

function directParentName(deptId: number, depts: DeptRow[]): string {
  const map = new Map(depts.map((d) => [d.id, d]));
  const me = map.get(deptId);
  if (!me || me.parentDepartmentId === null) return '—（最上層）';
  return map.get(me.parentDepartmentId)?.name ?? '—';
}

function descendantsOf(id: number, depts: DeptRow[]): Set<number> {
  const result = new Set<number>([id]);
  let frontier = [id];
  while (frontier.length > 0) {
    const next: number[] = [];
    for (const p of frontier) {
      for (const d of depts) {
        if (d.parentDepartmentId === p && !result.has(d.id)) {
          result.add(d.id);
          next.push(d.id);
        }
      }
    }
    frontier = next;
  }
  return result;
}

export default function DepartmentsAdminClient({ depts, employees }: Props) {
  const [pending, startTransition] = useTransition();
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState<{
    name: string;
    parentId: number | null;
    managerId: number | null;
  }>({ name: '', parentId: null, managerId: null });
  const [editId, setEditId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<{
    name: string;
    parentId: number | null;
    managerId: number | null;
  }>({ name: '', parentId: null, managerId: null });

  const flat = useMemo(() => flatten(buildTree(depts)), [depts]);
  const empById = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);

  const onCreate = () => {
    if (!newForm.name.trim()) return;
    startTransition(async () => {
      try {
        await createDepartment(newForm);
        setNewForm({ name: '', parentId: null, managerId: null });
        setShowNew(false);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const startEdit = (d: DeptRow) => {
    setEditId(d.id);
    setEditForm({
      name: d.name,
      parentId: d.parentDepartmentId,
      managerId: d.managerEmployeeId,
    });
  };

  const onUpdate = () => {
    if (editId === null) return;
    startTransition(async () => {
      try {
        await updateDepartment(editId, editForm);
        setEditId(null);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onDelete = (d: DeptRow) => {
    if (!confirm(`確定要刪除「${d.name}」？（不能有子部門或員工）`)) return;
    startTransition(async () => {
      try {
        await deleteDepartment(d.id);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">部門組織</h1>
          <p className="mt-1 text-sm text-slate-500">
            管理組織樹狀結構 — 中心 / 部 / 組（中心主管能看到底下所有員工）
          </p>
        </div>
        <button onClick={() => setShowNew(!showNew)} className="btn-primary">
          <Plus size={16} /> 新增部門
        </button>
      </div>

      {showNew && (
        <div className="card space-y-3 p-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">部門名稱</label>
              <input
                className="input"
                placeholder="例：客成中心 / 業務一部 / 港澳區"
                value={newForm.name}
                onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                autoFocus
              />
            </div>
            <div>
              <label className="label">上層部門</label>
              <select
                className="input"
                value={newForm.parentId ?? ''}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    parentId: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              >
                <option value="">— 無（最上層）—</option>
                {flat.map((d) => (
                  <option key={d.id} value={d.id}>
                    {'　'.repeat(d.depth)}
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">部門主管</label>
              <select
                className="input"
                value={newForm.managerId ?? ''}
                onChange={(e) =>
                  setNewForm({
                    ...newForm,
                    managerId: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
              >
                <option value="">— 暫不指派 —</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowNew(false)} className="btn-secondary">
              取消
            </button>
            <button onClick={onCreate} disabled={pending} className="btn-primary">
              {pending ? '建立中...' : '建立'}
            </button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        {flat.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            尚未建立任何部門，點右上「新增部門」開始
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">部門</th>
                <th className="px-4 py-3">上層</th>
                <th className="px-4 py-3">完整路徑</th>
                <th className="px-4 py-3">主管</th>
                <th className="px-4 py-3 text-right">員工數</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {flat.map((d) => {
                const isEditing = editId === d.id;
                const blockedParents = descendantsOf(d.id, depts); // 不能選自己或自己的後代當父層
                const manager = d.managerEmployeeId ? empById.get(d.managerEmployeeId) : null;
                return (
                  <tr key={d.id} className="hover:bg-slate-50">
                    {isEditing ? (
                      <>
                        <td className="px-4 py-3">
                          <input
                            className="input text-sm"
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <select
                            className="input text-sm"
                            value={editForm.parentId ?? ''}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                parentId: e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                          >
                            <option value="">— 無（最上層）—</option>
                            {flat
                              .filter((x) => !blockedParents.has(x.id))
                              .map((x) => (
                                <option key={x.id} value={x.id}>
                                  {'　'.repeat(x.depth)}
                                  {x.name}
                                </option>
                              ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-400">（儲存後更新）</td>
                        <td className="px-4 py-3">
                          <select
                            className="input text-sm"
                            value={editForm.managerId ?? ''}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                managerId: e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                          >
                            <option value="">— 暫不指派 —</option>
                            {employees.map((emp) => (
                              <option key={emp.id} value={emp.id}>
                                {emp.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-500">{d.employeeCount}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={onUpdate}
                              disabled={pending}
                              className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50"
                              title="儲存"
                            >
                              <Save size={16} />
                            </button>
                            <button
                              onClick={() => setEditId(null)}
                              className="rounded p-1.5 text-slate-400 hover:bg-slate-100"
                              title="取消"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1 text-slate-800">
                            {d.depth > 0 && (
                              <span
                                className="flex items-center text-slate-300"
                                style={{ paddingLeft: `${(d.depth - 1) * 20}px` }}
                              >
                                {Array.from({ length: 1 }).map((_, i) => (
                                  <ChevronRight key={i} size={14} />
                                ))}
                              </span>
                            )}
                            <span className={d.depth === 0 ? 'font-semibold' : ''}>{d.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-600">
                          {directParentName(d.id, depts)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {pathOf(d.id, depts)}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{manager?.name ?? '—'}</td>
                        <td className="px-4 py-3 text-right text-slate-500">{d.employeeCount}</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => startEdit(d)}
                              className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                              title="編輯"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={() => onDelete(d)}
                              disabled={pending}
                              className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
                              title="刪除"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      <div className="card bg-amber-50/50 p-4 text-xs text-amber-800">
        💡 樹狀說明：
        <ul className="ml-4 mt-1 list-disc space-y-0.5">
          <li>上層部門主管能看到所有下層員工（含跨多層）。</li>
          <li>員工請掛在最底層（例如「港澳區」），中間層（中心、部）不必掛員工。</li>
          <li>刪除部門前必須先把下面的子部門 / 員工搬走。</li>
        </ul>
      </div>
    </div>
  );
}
