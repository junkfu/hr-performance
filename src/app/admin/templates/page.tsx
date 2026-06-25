import { getAllKpiTemplates } from '@/lib/queries';

const categoryColors: Record<string, string> = {
  實驗室: 'bg-violet-100 text-violet-700',
  客服: 'bg-sky-100 text-sky-700',
  行銷: 'bg-rose-100 text-rose-700',
  通用: 'bg-slate-100 text-slate-700',
};

export default async function TemplatesPage() {
  const templates = await getAllKpiTemplates();
  const grouped = templates.reduce(
    (acc, t) => {
      (acc[t.category] ??= []).push(t);
      return acc;
    },
    {} as Record<string, typeof templates>,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">KPI 範本庫</h1>
        <p className="mt-1 text-sm text-slate-500">
          員工設定 KPI 時可參考的題庫。提供建議權重與單位，主管核可時可彈性調整。
        </p>
      </div>

      <div className="space-y-5">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category}>
            <div className="mb-2 flex items-center gap-2">
              <h2 className="text-sm font-semibold text-slate-600">{category}</h2>
              <span className="text-xs text-slate-400">{items.length} 個範本</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {items.map((t) => (
                <div key={t.id} className="card p-4">
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <div className="font-medium text-slate-800">{t.title}</div>
                      <div className="mt-0.5 text-xs text-slate-500">{t.description}</div>
                    </div>
                    <span className={`badge ${categoryColors[t.category] ?? 'bg-slate-100 text-slate-700'}`}>
                      {t.category}
                    </span>
                  </div>
                  <div className="flex gap-2 text-xs text-slate-500">
                    <span>建議權重 {t.suggestedWeight}%</span>
                    {t.unit && <span>· 單位 {t.unit}</span>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
