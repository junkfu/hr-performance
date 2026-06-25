'use client';

import { useState, useTransition } from 'react';
import { Plus, CalendarRange, Trash2 } from 'lucide-react';
import type { Cycle } from '@/db/schema';
import { createCycle, updateCyclePhase, deleteCycle } from '@/app/actions/cycle';

const phaseLabel: Record<Cycle['phase'], string> = {
  setup: '設定中（員工填 KPI）',
  midyear: '期中評量進行中',
  yearend: '年終評量進行中',
  closed: '已結束',
};

const phaseColor: Record<Cycle['phase'], string> = {
  setup: 'bg-amber-100 text-amber-700',
  midyear: 'bg-sky-100 text-sky-700',
  yearend: 'bg-violet-100 text-violet-700',
  closed: 'bg-slate-100 text-slate-700',
};

export default function CyclesAdminClient({ cycles }: { cycles: Cycle[] }) {
  const [showNew, setShowNew] = useState(false);
  const [newCycle, setNewCycle] = useState({ name: '', year: new Date().getFullYear() + 1 });
  const [pending, startTransition] = useTransition();

  const onAdd = () => {
    if (!newCycle.name) return;
    startTransition(async () => {
      await createCycle(newCycle);
      setShowNew(false);
      setNewCycle({ name: '', year: new Date().getFullYear() + 1 });
    });
  };

  const onDelete = (cycle: Cycle) => {
    const msg =
      cycle.phase === 'setup'
        ? `確定要刪除「${cycle.name}」嗎？`
        : `⚠️ 確定要刪除「${cycle.name}」？\n\n此週期已進入「${phaseLabel[cycle.phase]}」階段，刪除會連同所有員工的 KPI 項目、評量記錄、面談記錄一併移除，無法復原。\n\n請輸入週期名稱「${cycle.name}」以確認：`;

    if (cycle.phase === 'setup') {
      if (!confirm(msg)) return;
    } else {
      const input = prompt(msg);
      if (input !== cycle.name) {
        if (input !== null) alert('名稱不符，已取消刪除。');
        return;
      }
    }

    startTransition(async () => {
      try {
        await deleteCycle(cycle.id);
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">評量週期管理</h1>
          <p className="mt-1 text-sm text-slate-500">開啟新週期、推進階段（設定 → 期中 → 年終 → 結束）</p>
        </div>
        <button onClick={() => setShowNew(!showNew)} className="btn-primary">
          <Plus size={16} /> 新增週期
        </button>
      </div>

      {showNew && (
        <div className="card space-y-3 p-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">週期名稱</label>
              <input
                className="input"
                placeholder="例：2027 上半年"
                value={newCycle.name}
                onChange={(e) => setNewCycle({ ...newCycle, name: e.target.value })}
              />
            </div>
            <div>
              <label className="label">年度</label>
              <input
                type="number"
                className="input"
                value={newCycle.year}
                onChange={(e) => setNewCycle({ ...newCycle, year: Number(e.target.value) })}
                onFocus={(e) => e.currentTarget.select()}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowNew(false)} className="btn-secondary">
              取消
            </button>
            <button onClick={onAdd} disabled={pending} className="btn-primary">
              {pending ? '建立中...' : '建立'}
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {cycles.map((c) => (
          <div key={c.id} className="card p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <CalendarRange size={18} className="text-slate-400" />
                  <h3 className="text-lg font-semibold text-slate-800">{c.name}</h3>
                  <span className={`badge ${phaseColor[c.phase]}`}>{phaseLabel[c.phase]}</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-3 text-sm text-slate-600">
                  <div>
                    <span className="text-slate-400">起迄</span>：{c.startDate} ~ {c.endDate}
                  </div>
                  <div>
                    <span className="text-slate-400">期中截止</span>：{c.midDeadline}
                  </div>
                  <div>
                    <span className="text-slate-400">年終截止</span>：{c.yearDeadline}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <select
                  className="input w-44"
                  value={c.phase}
                  onChange={(e) => {
                    startTransition(() => updateCyclePhase(c.id, e.target.value as Cycle['phase']));
                  }}
                >
                  <option value="setup">設定中</option>
                  <option value="midyear">期中進行中</option>
                  <option value="yearend">年終進行中</option>
                  <option value="closed">已結束</option>
                </select>
                <button
                  onClick={() => onDelete(c)}
                  disabled={pending}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
                  title="刪除週期"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
