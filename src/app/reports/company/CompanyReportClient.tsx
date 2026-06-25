'use client';

import { useRouter } from 'next/navigation';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
  Legend,
} from 'recharts';

interface Props {
  cycles: { id: number; name: string; year: number }[];
  currentCycleId: number;
  cycleName: string;
  phaseLabel: string;
  total: number;
  completed: number;
  completionRate: number;
  avgAll: number;
  deptScores: { name: string; avg: number; count: number }[];
  distribution: { bucket: string; count: number }[];
  top5: { emp: { name: string; jobTitle: string }; score: number }[];
  bottom5: { emp: { name: string; jobTitle: string }; score: number }[];
}

export default function CompanyReportClient(props: Props) {
  const router = useRouter();
  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">全公司報表</h1>
          <p className="mt-1 text-sm text-slate-500">
            {props.cycleName} · {props.phaseLabel}評量整體概覽
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <select
            className="input w-44"
            value={props.currentCycleId}
            onChange={(e) => router.push(`/reports/company?cycle=${e.target.value}`)}
          >
            {props.cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <a
            href={`/reports/company/export?cycle=${props.currentCycleId}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
          >
            <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path
                fillRule="evenodd"
                d="M10 3a.75.75 0 0 1 .75.75v7.19l2.72-2.72a.75.75 0 1 1 1.06 1.06l-4 4a.75.75 0 0 1-1.06 0l-4-4a.75.75 0 1 1 1.06-1.06l2.72 2.72V3.75A.75.75 0 0 1 10 3Z"
                clipRule="evenodd"
              />
              <path d="M3.5 14.5a.75.75 0 0 1 .75.75v.5a.75.75 0 0 0 .75.75h10a.75.75 0 0 0 .75-.75v-.5a.75.75 0 0 1 1.5 0v.5a2.25 2.25 0 0 1-2.25 2.25h-10A2.25 2.25 0 0 1 2.75 15.75v-.5a.75.75 0 0 1 .75-.75Z" />
            </svg>
            下載 Excel
          </a>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <BigStat label="總員工數" value={props.total} suffix="人" />
        <BigStat
          label="已完成評量"
          value={props.completed}
          suffix={`/ ${props.total}`}
          accent="emerald"
        />
        <BigStat label="完成率" value={Number(props.completionRate.toFixed(0))} suffix="%" accent="sky" />
        <BigStat label="全公司平均" value={Number(props.avgAll.toFixed(1))} suffix="分" accent="brand" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="mb-3 font-semibold text-slate-800">各部門平均分數</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={props.deptScores}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 12 }} />
              <YAxis tick={{ fill: '#64748b', fontSize: 12 }} domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="avg" fill="#10b981" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">分數區間分佈</h3>
            <span className="text-xs text-slate-400">等第另由 HR 公告</span>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie
                data={props.distribution}
                dataKey="count"
                nameKey="bucket"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ bucket, count }) => `${bucket}: ${count}`}
              >
                {props.distribution.map((entry, idx) => {
                  const colors = ['#059669', '#10b981', '#0ea5e9', '#f59e0b', '#f43f5e'];
                  return <Cell key={idx} fill={colors[idx]} />;
                })}
              </Pie>
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Leaderboard title="Top 5 表現" items={props.top5} highlight="emerald" />
        <Leaderboard title="待加強 (Bottom 5)" items={props.bottom5} highlight="amber" />
      </div>
    </div>
  );
}

function BigStat({
  label,
  value,
  suffix,
  accent = 'slate',
}: {
  label: string;
  value: number;
  suffix?: string;
  accent?: string;
}) {
  const colors: Record<string, string> = {
    slate: 'text-slate-800',
    emerald: 'text-emerald-700',
    sky: 'text-sky-700',
    brand: 'text-brand-700',
  };
  return (
    <div className="card p-5">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className={`text-3xl font-bold ${colors[accent]}`}>{value}</span>
        {suffix && <span className="text-sm text-slate-400">{suffix}</span>}
      </div>
    </div>
  );
}

function Leaderboard({
  title,
  items,
  highlight,
}: {
  title: string;
  items: { emp: { name: string; jobTitle: string }; score: number }[];
  highlight: 'emerald' | 'amber';
}) {
  return (
    <div className="card p-5">
      <h3 className="mb-3 font-semibold text-slate-800">{title}</h3>
      <div className="space-y-2">
        {items.map((row, idx) => {
          const rankColor =
            highlight === 'emerald' ? 'bg-emerald-500' : 'bg-amber-500';
          return (
            <div key={idx} className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${rankColor}`}
                >
                  {idx + 1}
                </div>
                <div>
                  <div className="font-medium text-slate-800">{row.emp.name}</div>
                  <div className="text-xs text-slate-500">{row.emp.jobTitle}</div>
                </div>
              </div>
              <div className="text-right font-semibold text-slate-800">{row.score.toFixed(0)}</div>
            </div>
          );
        })}
        {items.length === 0 && <div className="text-sm text-slate-400">尚無資料</div>}
      </div>
    </div>
  );
}
