import clsx from 'clsx';

export default function WeightBar({ total }: { total: number }) {
  const ok = total === 100;
  const over = total > 100;
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
        <div
          className={clsx(
            'h-full transition-all',
            ok ? 'bg-brand-500' : over ? 'bg-rose-500' : 'bg-amber-400',
          )}
          style={{ width: `${Math.min(total, 100)}%` }}
        />
      </div>
      <span
        className={clsx(
          'text-sm font-medium',
          ok ? 'text-brand-700' : over ? 'text-rose-600' : 'text-amber-600',
        )}
      >
        {total}% {ok ? '✓' : over ? `超過 ${total - 100}%` : `還差 ${100 - total}%`}
      </span>
    </div>
  );
}
