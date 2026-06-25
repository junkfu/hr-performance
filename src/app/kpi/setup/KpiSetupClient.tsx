'use client';

import { useState, useTransition, useMemo, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Send, Lock, Clock } from 'lucide-react';
import KPIItemEditor from '@/components/kpi/KPIItemEditor';
import WeightBar from '@/components/kpi/WeightBar';
import StatusBadge from '@/components/StatusBadge';
import CompetencyPicker from '@/components/competency/CompetencyPicker';
import { totalWeight } from '@/lib/score';
import type { KPIItem, EvalStatus, CyclePhase, CompetencyTemplate } from '@/lib/types';
import { addKpiItem, updateKpiItem, deleteKpiItem, submitKpiForReview } from '@/app/actions/kpi';

interface Props {
  cycleId: number;
  cycleName: string;
  cyclePhase: CyclePhase;
  items: KPIItem[];
  status: EvalStatus;
  competencyTemplates: CompetencyTemplate[];
  competencyIds: number[];
}

const phaseLabel: Record<CyclePhase, string> = {
  setup: '設定中',
  midyear: '期中評量',
  yearend: '年終評量',
  closed: '已結束',
};

export default function KpiSetupClient({
  cycleId,
  cycleName,
  cyclePhase,
  items: initialItems,
  status,
  competencyTemplates,
  competencyIds,
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState<KPIItem[]>(initialItems);
  const [actionPending, startActionTransition] = useTransition();
  const [, startBlurTransition] = useTransition();
  const deletingIds = useRef(new Set<number>());

  const sum = useMemo(() => totalWeight(items), [items]);
  const inSetup = cyclePhase === 'setup';
  const readOnly = !inSetup || (status !== 'draft' && status !== 'pending_review');
  const showCompetencies = competencyIds.length > 0;

  const onAdd = () => {
    startActionTransition(async () => {
      const newItem = await addKpiItem(cycleId);
      setItems((prev) => [...prev, newItem]);
    });
  };

  const onChange = (next: KPIItem) => {
    // 立即更新 local state，blur 時送 server
    setItems((prev) => prev.map((i) => (i.id === next.id ? next : i)));
  };

  const onBlurSave = (item: KPIItem) => {
    if (deletingIds.current.has(item.id)) return;
    startBlurTransition(async () => {
      await updateKpiItem(item.id, {
        title: item.title,
        description: item.description,
        weight: item.weight,
        unit: item.unit ?? null,
        midTargetValue:
          item.midTargetValue !== undefined ? String(item.midTargetValue) : null,
        yearTargetValue:
          item.yearTargetValue !== undefined ? String(item.yearTargetValue) : null,
      });
    });
  };

  const onDelete = (id: number) => {
    if (!confirm('確定要刪除這個 KPI 項目嗎？')) return;
    deletingIds.current.add(id);
    startActionTransition(async () => {
      await deleteKpiItem(id);
      setItems((prev) => prev.filter((i) => i.id !== id));
      deletingIds.current.delete(id);
      router.refresh();
    });
  };

  const onSubmit = () => {
    if (sum !== 100) {
      alert('權重總和必須為 100%');
      return;
    }
    if (items.some((i) => !i.title?.trim())) {
      alert('請填寫所有 KPI 名稱');
      return;
    }
    startActionTransition(async () => {
      try {
        // 避免 race：blur transition 可能還沒寫進 DB 就點送審
        // 先把當前 local state 全部強制儲存，再呼叫 submit
        await Promise.all(
          items.map((item) =>
            updateKpiItem(item.id, {
              title: item.title,
              description: item.description,
              weight: item.weight,
              unit: item.unit ?? null,
              midTargetValue:
                item.midTargetValue !== undefined ? String(item.midTargetValue) : null,
              yearTargetValue:
                item.yearTargetValue !== undefined ? String(item.yearTargetValue) : null,
            }),
          ),
        );
        await submitKpiForReview(cycleId);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">設定我的 KPI</h1>
          <p className="mt-1 text-sm text-slate-500">{cycleName} · 請於 1 月底前完成並送主管核可</p>
        </div>
        <StatusBadge status={status} />
      </div>

      {!inSetup && (
        <div className="card flex items-center gap-3 bg-amber-50 p-4 text-sm text-amber-800">
          <Clock size={16} />
          <div>
            週期已進入「{phaseLabel[cyclePhase]}」階段，KPI 結構不能再修改。
            <Link href="/evaluation/self" className="ml-2 underline">
              前往填寫實際達成 →
            </Link>
          </div>
        </div>
      )}

      {inSetup && readOnly && (
        <div className="card flex items-center gap-3 bg-amber-50 p-4 text-sm text-amber-800">
          <Lock size={16} />
          <div>
            KPI 已鎖定（主管已核可），如需調整請聯絡主管。
          </div>
        </div>
      )}

      {status === 'pending_review' && (
        <div className="card flex items-center gap-3 bg-amber-50 p-4 text-sm text-amber-800">
          <Send size={16} />
          已送出，等待主管核可中
        </div>
      )}

      <div className="card p-4">
        <div className="mb-2 text-sm font-medium text-slate-700">權重總和</div>
        <WeightBar total={sum} />
      </div>

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} onBlur={() => onBlurSave(item)}>
            <KPIItemEditor
              item={item}
              onChange={onChange}
              onDelete={() => onDelete(item.id)}
              readOnly={readOnly}
            />
          </div>
        ))}
        {items.length === 0 && (
          <div className="card p-8 text-center text-sm text-slate-500">
            還沒有 KPI 項目，點下方按鈕新增第一個
          </div>
        )}
      </div>

      {showCompetencies && (
        <CompetencyPicker
          templates={competencyTemplates}
          selectedIds={competencyIds}
          onChange={() => {}}
          readOnly
        />
      )}

      {!readOnly && (
        <div className="flex items-center justify-between">
          <button onClick={onAdd} disabled={actionPending} className="btn-secondary">
            <Plus size={16} /> 新增 KPI 項目
          </button>
          {status === 'draft' && (
            <button
              onClick={onSubmit}
              className="btn-primary"
              disabled={actionPending || sum !== 100 || items.length === 0}
            >
              <Send size={16} /> 送主管核可
            </button>
          )}
        </div>
      )}
    </div>
  );
}
