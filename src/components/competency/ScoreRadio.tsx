'use client';

interface Props {
  value?: number;
  onChange: (score: number) => void;
  disabled?: boolean;
  name: string;
}

/** 1-5 分 radio，水平排列 */
export default function ScoreRadio({ value, onChange, disabled, name }: Props) {
  return (
    <div className="flex items-center gap-2">
      {[1, 2, 3, 4, 5].map((n) => {
        const active = value === n;
        return (
          <label
            key={n}
            className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border text-sm font-medium transition-colors ${
              active
                ? 'border-brand-500 bg-brand-500 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300'
            } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
          >
            <input
              type="radio"
              name={name}
              value={n}
              checked={active}
              onChange={() => onChange(n)}
              disabled={disabled}
              className="sr-only"
            />
            {n}
          </label>
        );
      })}
    </div>
  );
}
