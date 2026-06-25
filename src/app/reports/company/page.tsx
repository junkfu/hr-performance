import { auth } from '@/auth';
import { getAllCycles, getAllDepartments } from '@/lib/queries';
import { getCompanyReportData, type CompanyScoreRow } from '@/lib/reports';
import CompanyReportClient from './CompanyReportClient';

interface PageProps {
  searchParams: Promise<{ cycle?: string }>;
}

export default async function CompanyReportPage({ searchParams }: PageProps) {
  const session = await auth();
  if (session?.user.role !== 'ceo' && session?.user.role !== 'hr') {
    return <div className="card p-6 text-slate-500">此頁僅 CEO / HR 可使用。</div>;
  }

  const cycles = await getAllCycles();
  if (cycles.length === 0) return <div className="card p-6 text-slate-500">尚無評量週期。</div>;

  const { cycle: cycleParam } = await searchParams;
  const cycle = cycleParam
    ? cycles.find((c) => c.id === Number(cycleParam)) ?? cycles[0]
    : cycles[0];

  const phase = cycle.phase === 'yearend' ? 'yearend' : 'midyear';
  const { rows, totalEmployees, acknowledgedCount } = await getCompanyReportData(cycle);

  const departments = await getAllDepartments();
  const deptScores = departments.map((d) => {
    const list = rows.filter((s) => s.departmentId === d.id);
    const avg = list.length ? list.reduce((sum, s) => sum + s.score, 0) / list.length : 0;
    return { name: d.name, avg: Number(avg.toFixed(1)), count: list.length };
  });

  // 分數區間分佈（不顯示等第，等第由 HR 評量結束後人工核定）
  const buckets: { label: string; min: number; max: number }[] = [
    { label: '90+', min: 90, max: 101 },
    { label: '80-89', min: 80, max: 90 },
    { label: '70-79', min: 70, max: 80 },
    { label: '60-69', min: 60, max: 70 },
    { label: '<60', min: -1, max: 60 },
  ];
  const distribution = buckets.map((b) => ({
    bucket: b.label,
    count: rows.filter((s) => s.score >= b.min && s.score < b.max).length,
  }));

  const avgAll = rows.length > 0 ? rows.reduce((sum, s) => sum + s.score, 0) / rows.length : 0;

  const toLeaderboard = (list: CompanyScoreRow[]) =>
    list.map((s) => ({ emp: { name: s.name, jobTitle: s.jobTitle }, score: s.score }));

  return (
    <CompanyReportClient
      cycles={cycles.map((c) => ({ id: c.id, name: c.name, year: c.year }))}
      currentCycleId={cycle.id}
      cycleName={cycle.name}
      phaseLabel={phase === 'midyear' ? '期中' : '年終'}
      total={totalEmployees}
      completed={acknowledgedCount}
      completionRate={totalEmployees > 0 ? (acknowledgedCount / totalEmployees) * 100 : 0}
      avgAll={avgAll}
      deptScores={deptScores}
      distribution={distribution}
      top5={toLeaderboard(rows.slice(0, 5))}
      bottom5={toLeaderboard([...rows].reverse().slice(0, 5))}
    />
  );
}
