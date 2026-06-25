import { CalendarRange } from 'lucide-react';

interface Props {
  name: string;
  phase: 'setup' | 'midyear' | 'yearend' | 'closed';
}

const phaseLabel: Record<Props['phase'], string> = {
  setup: '設定中',
  midyear: '期中評量',
  yearend: '年終評量',
  closed: '已結束',
};

export default function CycleSelector({ name, phase }: Props) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm shadow-sm">
      <CalendarRange size={14} className="text-slate-400" />
      <span className="text-slate-700">{name}</span>
      <span className="text-xs text-slate-400">({phaseLabel[phase]})</span>
    </div>
  );
}
