import type { KPIItem, Phase } from '@/lib/types';
import { achievementRate, kpiScore } from '@/lib/score';

export default function KPIScoreRow({ item, phase }: { item: KPIItem; phase: Phase }) {
  const target = phase === 'midyear' ? item.midTargetValue : item.yearTargetValue;
  const actual = phase === 'midyear' ? item.midActual : item.yearActual;
  const selfComment = phase === 'midyear' ? item.midSelfComment : item.yearSelfComment;

  const rate = achievementRate(item, phase);
  const score = kpiScore(item, phase);

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-medium text-slate-800">{item.title}</span>
            <span className="badge bg-brand-50 text-brand-700">權重 {item.weight}%</span>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-xs text-slate-500">{item.description}</p>
        </div>
        {score !== null && (
          <div className="text-right">
            <div className="text-xs text-slate-500">得分</div>
            <div className="text-xl font-semibold text-brand-700">{score.toFixed(1)}</div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
        <div>
          <div className="text-xs text-slate-500">{phase === 'midyear' ? '期中目標' : '年終目標'}</div>
          <div className="font-medium">
            {target ?? '—'} {item.unit}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">實際</div>
          <div className="font-medium">
            {actual !== undefined ? `${actual} ${item.unit ?? ''}` : '—'}
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-500">達成率</div>
          <div className="font-medium text-brand-700">
            {rate !== null ? `${(rate * 100).toFixed(0)}%` : '—'}
          </div>
        </div>
      </div>

      {selfComment && (
        <div className="mt-3 rounded-lg border-l-4 border-sky-300 bg-sky-50/50 p-3 text-sm">
          <div className="mb-1 text-xs font-medium text-sky-700">員工自評</div>
          <p className="text-slate-700">{selfComment}</p>
        </div>
      )}
    </div>
  );
}
