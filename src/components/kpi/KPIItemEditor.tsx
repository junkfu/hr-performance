'use client';

import { Trash2 } from 'lucide-react';
import type { KPIItem } from '@/lib/types';

interface Props {
  item: KPIItem;
  onChange: (item: KPIItem) => void;
  onDelete: () => void;
  readOnly?: boolean;
}

export default function KPIItemEditor({ item, onChange, onDelete, readOnly }: Props) {
  const update = <K extends keyof KPIItem>(key: K, value: KPIItem[K]) => {
    onChange({ ...item, [key]: value });
  };

  return (
    <div className="card p-4">
      <div className="flex items-start gap-3">
        <div className="flex-1 space-y-3">
          <div>
            <label className="label">任務/目標</label>
            <input
              disabled={readOnly}
              className="input"
              value={item.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="例：胚胎培養成功率"
            />
          </div>

          <div>
            <label className="label">KPI績效達成指標</label>
            <textarea
              disabled={readOnly}
              className="input min-h-[60px]"
              value={item.description}
              onChange={(e) => update('description', e.target.value)}
              placeholder="說明本項 KPI 的具體內容與衡量方式"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">單位</label>
              <input
                disabled={readOnly}
                className="input"
                value={item.unit ?? ''}
                onChange={(e) => update('unit', e.target.value)}
                placeholder="例：%、件、分鐘"
              />
            </div>
            <div>
              <label className="label">權重 %</label>
              <input
                disabled={readOnly}
                type="number"
                min={0}
                max={100}
                className="input"
                value={item.weight || ''}
                onChange={(e) => update('weight', e.target.value === '' ? 0 : Number(e.target.value))}
                onFocus={(e) => e.currentTarget.select()}
                placeholder="0-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">期中目標</label>
              <input
                disabled={readOnly}
                type="number"
                className="input"
                value={item.midTargetValue ?? ''}
                onChange={(e) =>
                  update('midTargetValue', e.target.value === '' ? undefined : Number(e.target.value))
                }
                onFocus={(e) => e.currentTarget.select()}
                placeholder="6 月時應達成的數值"
              />
            </div>
            <div>
              <label className="label">年終目標</label>
              <input
                disabled={readOnly}
                type="number"
                className="input"
                value={item.yearTargetValue ?? ''}
                onChange={(e) =>
                  update('yearTargetValue', e.target.value === '' ? undefined : Number(e.target.value))
                }
                onFocus={(e) => e.currentTarget.select()}
                placeholder="12 月時應達成的數值"
              />
            </div>
          </div>
        </div>

        {!readOnly && (
          <button
            onClick={onDelete}
            className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500"
            title="刪除此 KPI"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
}
