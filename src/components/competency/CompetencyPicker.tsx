'use client';

import { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { CompetencyTemplate } from '@/lib/types';

interface Props {
  templates: CompetencyTemplate[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  readOnly?: boolean;
}

const MAX_SELECT = 2;

interface Group {
  category: string;
  definition: string;
  items: CompetencyTemplate[];
}

export default function CompetencyPicker({ templates, selectedIds, onChange, readOnly }: Props) {
  const [open, setOpen] = useState(false);

  const groups = useMemo<Group[]>(() => {
    const byCat = new Map<string, Group>();
    for (const t of templates) {
      let g = byCat.get(t.category);
      if (!g) {
        g = { category: t.category, definition: t.categoryDefinition, items: [] };
        byCat.set(t.category, g);
      }
      g.items.push(t);
    }
    return [...byCat.values()];
  }, [templates]);

  const toggle = (id: number) => {
    if (readOnly) return;
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else if (selectedIds.length < MAX_SELECT) {
      onChange([...selectedIds, id]);
    }
  };

  const count = selectedIds.length;
  const hint =
    count === MAX_SELECT
      ? '已選 2 / 2 ✓'
      : count === 0
        ? `工作職能為選填，可從以下 ${templates.length} 個行為指標中挑 1~2 個希望部屬加強的方向`
        : `已選 ${count} / ${MAX_SELECT}（可再選 ${MAX_SELECT - count} 個）`;

  return (
    <div className="card p-5">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between text-left"
      >
        <div>
          <h3 className="text-base font-semibold text-slate-800">指派工作職能（選填）</h3>
          <p className="mt-1 text-xs text-slate-500">{hint}</p>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`badge ${
              count > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
            }`}
          >
            {count} / {MAX_SELECT}
          </span>
          <ChevronDown
            size={18}
            className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          />
        </div>
      </button>

      <div className={`space-y-4 ${open ? 'mt-4' : 'hidden'}`}>
        {groups.map((g) => (
          <div key={g.category} className="rounded-xl border border-slate-200 bg-slate-50/40 p-4">
            <div className="mb-2">
              <div className="text-sm font-semibold text-slate-800">{g.category}</div>
              <p className="mt-0.5 text-xs text-slate-500">{g.definition}</p>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {g.items.map((t) => {
                const selected = selectedIds.includes(t.id);
                const disabled = !selected && count >= MAX_SELECT;
                return (
                  <label
                    key={t.id}
                    className={`flex cursor-pointer items-start gap-2 rounded-lg border bg-white p-2.5 text-sm transition-colors ${
                      selected
                        ? 'border-brand-500 bg-brand-50'
                        : disabled || readOnly
                          ? 'cursor-not-allowed border-slate-200 opacity-50'
                          : 'border-slate-200 hover:border-brand-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggle(t.id)}
                      disabled={readOnly || disabled}
                      className="mt-0.5"
                    />
                    <span className="flex-1 text-slate-700">{t.name}</span>
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
