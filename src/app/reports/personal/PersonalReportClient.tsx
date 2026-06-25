'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import ScoreSummary from '@/components/kpi/ScoreSummary';
import KPIScoreRow from '@/components/kpi/KPIScoreRow';
import StatusBadge from '@/components/StatusBadge';
import { achievementRate } from '@/lib/score';
import type { KPIItem, Phase, EvalStatus } from '@/lib/types';

interface InterviewView {
  managerNotes: string;
  strengthsNotes: string;
  improvementNotes: string;
  developmentPlan: string;
  acknowledgedAt: string | null;
  employeeResponse: string;
}

interface Props {
  cycles: { id: number; name: string; year: number }[];
  currentCycleId: number;
  cycleName: string;
  initialPhase: Phase;
  status?: EvalStatus;
  items: KPIItem[];
  midScore: number;
  midBaseScore: number;
  midAdjustment: number;
  yearScore: number;
  midHasData: boolean;
  yearHasData: boolean;
  midInterview: InterviewView | null;
  yearInterview: InterviewView | null;
  selfOverallComment: string;
}

export default function PersonalReportClient({
  cycles,
  currentCycleId,
  cycleName,
  initialPhase,
  status,
  items,
  midScore,
  midBaseScore,
  midAdjustment,
  yearScore,
  midHasData,
  yearHasData,
  midInterview,
  yearInterview,
  selfOverallComment,
}: Props) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>(initialPhase);
  const interview = phase === 'midyear' ? midInterview : yearInterview;
  const hasData = phase === 'midyear' ? midHasData : yearHasData;

  const radarData = items.map((item) => {
    const rate = achievementRate(item, phase);
    return {
      kpi: item.title.length > 8 ? item.title.slice(0, 8) + '…' : item.title,
      達成率: rate !== null ? Math.round(rate * 100) : 0,
    };
  });

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">我的績效</h1>
          <p className="mt-1 text-sm text-slate-500">檢視歷年評量結果</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            className="input w-44"
            value={currentCycleId}
            onChange={(e) => router.push(`/reports/personal?cycle=${e.target.value}`)}
          >
            {cycles.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {status && <StatusBadge status={status} />}
        </div>
      </div>

      <div className="text-sm text-slate-500">目前檢視：{cycleName}</div>

      <div className="grid grid-cols-2 gap-4">
        <PhaseCard
          label="期中分數"
          score={midScore}
          breakdown={{ base: midBaseScore, adjustment: midAdjustment }}
          hasData={midHasData}
          selected={phase === 'midyear'}
          onSelect={() => setPhase('midyear')}
          emptyHint="尚未填寫期中實際值"
        />
        <PhaseCard
          label="年終分數"
          score={yearScore}
          hasData={yearHasData}
          selected={phase === 'yearend'}
          onSelect={() => setPhase('yearend')}
          emptyHint="年終 phase 才會開始填"
        />
      </div>

      {!hasData && (
        <div className="card bg-slate-50 p-4 text-sm text-slate-500">
          {phase === 'midyear' ? '期中' : '年終'}尚無資料，下面顯示的是 KPI 結構與目標。
        </div>
      )}

      {radarData.length >= 3 && hasData && (
        <div className="card p-5">
          <h3 className="mb-3 font-semibold text-slate-800">
            {phase === 'midyear' ? '期中' : '年終'} KPI 達成率雷達圖
          </h3>
          <ResponsiveContainer width="100%" height={320}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="#e2e8f0" />
              <PolarAngleAxis dataKey="kpi" tick={{ fill: '#64748b', fontSize: 12 }} />
              <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
              <Radar name="達成率" dataKey="達成率" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      )}

      {interview && (
        <div className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-slate-800">
              {phase === 'midyear' ? '期中' : '年終'}面談記錄
            </h3>
            {interview.acknowledgedAt && (
              <span className="text-xs text-slate-400">已於 {interview.acknowledgedAt} 確認</span>
            )}
          </div>
          <div className="space-y-3">
            <Section title="整體評語" content={interview.managerNotes} />
            <Section title="優勢與亮點" content={interview.strengthsNotes} accent="emerald" />
            <Section title="待改善之處" content={interview.improvementNotes} accent="amber" />
            <Section title="發展計畫" content={interview.developmentPlan} accent="sky" />
          </div>
          {interview.employeeResponse && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <div className="mb-1 text-sm font-medium text-slate-700">我的回應</div>
              <p className="whitespace-pre-line text-sm text-slate-600">{interview.employeeResponse}</p>
            </div>
          )}
        </div>
      )}

      {selfOverallComment && phase === initialPhase && (
        <div className="card p-5">
          <div className="mb-1 text-sm font-medium text-slate-700">我的整體自評</div>
          <p className="whitespace-pre-line text-sm text-slate-600">{selfOverallComment}</p>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-semibold text-slate-800">
          分項詳情（{phase === 'midyear' ? '期中' : '年終'}）
        </h3>
        {items.map((item) => (
          <KPIScoreRow key={item.id} item={item} phase={phase} />
        ))}
      </div>
    </div>
  );
}

function PhaseCard({
  label,
  score,
  breakdown,
  hasData,
  selected,
  onSelect,
  emptyHint,
}: {
  label: string;
  score: number;
  breakdown?: { base: number; adjustment: number };
  hasData: boolean;
  selected: boolean;
  onSelect: () => void;
  emptyHint: string;
}) {
  if (!hasData) {
    return (
      <button
        onClick={onSelect}
        className={`card flex flex-col justify-center p-5 text-left transition opacity-60 ${
          selected ? 'ring-2 ring-brand-400' : ''
        }`}
      >
        <div className="text-xs text-slate-500">{label}</div>
        <div className="mt-1 text-2xl font-semibold text-slate-400">—</div>
        <div className="mt-1 text-xs text-slate-400">{emptyHint}</div>
      </button>
    );
  }

  return (
    <button
      onClick={onSelect}
      className={`block rounded-xl text-left transition ${
        selected ? 'ring-2 ring-brand-400' : ''
      }`}
    >
      <ScoreSummary
        label={label}
        score={score}
        breakdown={breakdown}
        hint={selected ? '檢視中' : '點此檢視'}
      />
    </button>
  );
}

function Section({ title, content, accent }: { title: string; content: string; accent?: string }) {
  const colors: Record<string, string> = {
    emerald: 'border-emerald-300 bg-emerald-50/40',
    amber: 'border-amber-300 bg-amber-50/40',
    sky: 'border-sky-300 bg-sky-50/40',
  };
  return (
    <div
      className={`rounded-lg border-l-4 p-3 ${
        accent ? colors[accent] : 'border-slate-300 bg-slate-50/50'
      }`}
    >
      <div className="mb-1 text-sm font-medium text-slate-700">{title}</div>
      <p className="whitespace-pre-line text-sm text-slate-600">{content || '（無）'}</p>
    </div>
  );
}
