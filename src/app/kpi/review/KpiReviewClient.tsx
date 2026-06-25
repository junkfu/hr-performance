'use client';

import { useState, useTransition, useMemo, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Plus, Pencil, Clock } from 'lucide-react';
import KPIItemEditor from '@/components/kpi/KPIItemEditor';
import WeightBar from '@/components/kpi/WeightBar';
import StatusBadge from '@/components/StatusBadge';
import CompetencyPicker from '@/components/competency/CompetencyPicker';
import { totalWeight } from '@/lib/score';
import type { KPIItem, EvalStatus, CyclePhase, CompetencyTemplate } from '@/lib/types';
import { approveKpi, addKpiItem, updateKpiItem, deleteKpiItem } from '@/app/actions/kpi';
import { assignCompetencies } from '@/app/actions/competency';

interface Row {
  emp: { id: number; name: string; jobTitle: string };
  status: EvalStatus | null;
  items: KPIItem[];
  competencyIds: number[];
}

interface Props {
  cycleId: number;
  cyclePhase: CyclePhase;
  data: Row[];
  competencyTemplates: CompetencyTemplate[];
}

const phaseLabel: Record<CyclePhase, string> = {
  setup: '設定中',
  midyear: '期中評量',
  yearend: '年終評量',
  closed: '已結束',
};

export default function KpiReviewClient({ cycleId, cyclePhase, data, competencyTemplates }: Props) {
  const router = useRouter();
  const [actionPending, startActionTransition] = useTransition();
  const [, startBlurTransition] = useTransition();
  const deletingIds = useRef<Set<number>>(new Set());

  const pendingList = data.filter((r) => r.status === 'pending_review');
  const [selectedId, setSelectedId] = useState<number | null>(
    pendingList[0]?.emp.id ?? data[0]?.emp.id ?? null,
  );
  const selected = data.find((r) => r.emp.id === selectedId);

  // 主管編輯部屬 KPI 時的 local state（每次切換部屬重設）
  const [items, setItems] = useState<KPIItem[]>(selected?.items ?? []);
  const [competencyIds, setCompetencyIds] = useState<number[]>(selected?.competencyIds ?? []);
  const [compSaved, setCompSaved] = useState(false);
  const [compPending, startCompTransition] = useTransition();
  useEffect(() => {
    setItems(selected?.items ?? []);
    setCompetencyIds(selected?.competencyIds ?? []);
    setCompSaved(false);
  }, [selected?.emp.id, selected?.items, selected?.competencyIds]);

  const sum = useMemo(() => totalWeight(items), [items]);
  const inSetup = cyclePhase === 'setup';
  const canEdit = inSetup && selected?.status === 'pending_review';
  // 工作職能選填，且與核可解耦：只要週期在 setup 且評量已建立就能設定
  const competencyEditable = inSetup && !!selected?.status;

  const onChange = (next: KPIItem) => {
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

  const onAdd = () => {
    if (!selected) return;
    startActionTransition(async () => {
      try {
        const created = await addKpiItem(cycleId, selected.emp.id);
        setItems((prev) => [...prev, created]);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onDelete = (id: number) => {
    if (!confirm('確定要刪除此 KPI 項目？')) return;
    deletingIds.current.add(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
    startActionTransition(async () => {
      try {
        await deleteKpiItem(id);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      } finally {
        deletingIds.current.delete(id);
      }
    });
  };

  const onApprove = () => {
    if (!selected) return;
    startActionTransition(async () => {
      try {
        await approveKpi(selected.emp.id, cycleId);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  const onSaveCompetencies = () => {
    if (!selected) return;
    setCompSaved(false);
    startCompTransition(async () => {
      try {
        await assignCompetencies(selected.emp.id, cycleId, competencyIds);
        setCompSaved(true);
        router.refresh();
      } catch (e) {
        alert((e as Error).message);
      }
    });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-slate-800">核可部屬 KPI</h1>

      <div className="grid grid-cols-[280px_1fr] gap-5">
        <aside className="card max-h-[700px] overflow-y-auto p-2">
          <div className="px-2 py-1 text-xs font-semibold text-slate-400">
            待核可 ({pendingList.length})
          </div>
          {data.map((r) => (
            <button
              key={r.emp.id}
              onClick={() => setSelectedId(r.emp.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                selectedId === r.emp.id ? 'bg-brand-50' : ''
              }`}
            >
              <div>
                <div className="font-medium text-slate-800">{r.emp.name}</div>
                <div className="text-xs text-slate-500">{r.emp.jobTitle}</div>
              </div>
              {r.status && <StatusBadge status={r.status} />}
            </button>
          ))}
        </aside>

        <div className="space-y-4">
          {!selected && <div className="card p-6 text-slate-500">請選擇部屬</div>}
          {selected && (
            <>
              <div className="card p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-lg font-semibold text-slate-800">{selected.emp.name}</div>
                    <div className="text-sm text-slate-500">{selected.emp.jobTitle}</div>
                  </div>
                  {selected.status && <StatusBadge status={selected.status} />}
                </div>
              </div>

              {!inSetup && (
                <div className="card flex items-start gap-3 bg-amber-50 p-4 text-sm text-amber-800">
                  <Clock size={16} className="mt-0.5" />
                  <div>
                    週期已進入「{phaseLabel[cyclePhase]}」階段，無法再修改 / 核可部屬 KPI 結構。
                  </div>
                </div>
              )}

              {canEdit && (
                <div className="card flex items-start gap-3 bg-violet-50 p-4 text-sm text-violet-800">
                  <Pencil size={16} className="mt-0.5" />
                  <div>
                    你正在編輯部屬的 KPI，所有修改會即時儲存。確認沒問題後再按下「核可並鎖定」。
                  </div>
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
                      readOnly={!canEdit}
                    />
                  </div>
                ))}
                {items.length === 0 && (
                  <div className="card p-8 text-center text-sm text-slate-500">
                    此部屬尚未建立任何 KPI
                  </div>
                )}
              </div>

              {canEdit && (
                <div className="flex justify-start">
                  <button onClick={onAdd} disabled={actionPending} className="btn-secondary">
                    <Plus size={16} /> 替部屬新增 KPI
                  </button>
                </div>
              )}

              {competencyEditable && (
                <div className="space-y-3">
                  <CompetencyPicker
                    templates={competencyTemplates}
                    selectedIds={competencyIds}
                    onChange={(ids) => {
                      setCompetencyIds(ids);
                      setCompSaved(false);
                    }}
                  />
                  <div className="flex items-center justify-end gap-3">
                    {compSaved && <span className="text-sm text-emerald-600">工作職能已儲存 ✓</span>}
                    <button
                      onClick={onSaveCompetencies}
                      disabled={compPending}
                      className="btn-secondary"
                    >
                      儲存工作職能
                    </button>
                  </div>
                </div>
              )}

              {canEdit && (
                <div className="flex justify-end">
                  <button
                    onClick={onApprove}
                    disabled={actionPending || sum !== 100 || items.length === 0}
                    className="btn-primary"
                  >
                    <CheckCircle2 size={16} /> 核可並鎖定
                  </button>
                </div>
              )}

              {selected.status && selected.status !== 'pending_review' && selected.status !== 'draft' && (
                <div className="card flex items-center gap-3 bg-emerald-50 p-4 text-sm text-emerald-800">
                  ✓ 已核可鎖定（{selected.status === 'locked' ? '等待員工填期中實際值' : '已進入評量階段'}）
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
