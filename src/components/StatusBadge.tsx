import type { EvalStatus } from '@/lib/types';

const map: Record<EvalStatus, { label: string; cls: string }> = {
  draft: { label: '草稿', cls: 'bg-slate-100 text-slate-700' },
  pending_review: { label: '等待核可', cls: 'bg-amber-100 text-amber-700' },
  locked: { label: '已鎖定', cls: 'bg-sky-100 text-sky-700' },
  self_submitted: { label: '已自評', cls: 'bg-violet-100 text-violet-700' },
  manager_done: { label: '主管已評', cls: 'bg-indigo-100 text-indigo-700' },
  acknowledged: { label: '已完成', cls: 'bg-emerald-100 text-emerald-700' },
};

export default function StatusBadge({ status }: { status: EvalStatus }) {
  const { label, cls } = map[status];
  return <span className={`badge ${cls}`}>{label}</span>;
}
