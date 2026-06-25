import Link from 'next/link';
import {
  Target,
  ClipboardCheck,
  CheckSquare,
  Activity,
  Users,
  Building2,
  BarChart3,
  ArrowRight,
} from 'lucide-react';
import { auth } from '@/auth';
import { getAllEmployees, getCurrentCycle, getCycleEvaluations, getCycleKpiItems, getSubordinates } from '@/lib/queries';
import StatusBadge from '@/components/StatusBadge';
import { finalScore } from '@/lib/score';
import { normalizeKpiItem } from '@/lib/queries';

const roleName: Record<string, string> = {
  ceo: '高階主管',
  hr: 'HR',
  manager: '部門主管',
  employee: '員工',
};

export default async function DashboardPage() {
  const session = await auth();
  const me = session!.user;
  const cycle = await getCurrentCycle();
  if (!cycle) {
    return <div className="card p-6 text-slate-500">尚未建立任何評量週期。</div>;
  }

  const allEvals = await getCycleEvaluations(cycle.id);
  const allItems = await getCycleKpiItems(cycle.id);
  const employees = await getAllEmployees();

  const myEval = allEvals.find((e) => e.employeeId === me.employeeId);
  const allSubs =
    me.role === 'manager' || me.role === 'ceo'
      ? await getSubordinates(me.employeeId!)
      : [];
  const mySubs = allSubs.filter((s) => s.status === 'active');
  const subEvals = allEvals.filter((e) => mySubs.some((s) => s.id === e.employeeId));
  const activeEmployees = employees.filter((e) => e.status === 'active');

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">嗨，{me.name}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {me.jobTitle} · {roleName[me.role!] ?? me.role}
        </p>
      </div>

      {me.employeeStatus === 'exempted' && me.role !== 'ceo' && (
        <div className="card flex items-start gap-3 bg-sky-50 p-5 text-sm text-sky-800">
          <span>ℹ️</span>
          <div>
            你目前是「免考核」狀態，本期不需填寫 KPI 或自評。
            {me.role === 'manager' && '（仍可走主管流程、評部屬）'}
          </div>
        </div>
      )}

      {me.role !== 'ceo' && me.employeeStatus !== 'exempted' && myEval && (
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">我的評量狀態</h2>
            <StatusBadge status={myEval.status} />
          </div>
          <EmployeeNextStep status={myEval.status} />
        </div>
      )}

      {(me.role === 'manager' || me.role === 'ceo') && (
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-800">部屬評量進度</h2>
            <span className="text-sm text-slate-500">{mySubs.length} 位部屬</span>
          </div>
          <div className="grid gap-3">
            {subEvals.map((ev) => {
              const emp = employees.find((e) => e.id === ev.employeeId)!;
              const items = allItems
                .filter((k) => k.employeeId === emp.id)
                .map(normalizeKpiItem);
              const score =
                ev.status === 'manager_done' || ev.status === 'acknowledged'
                  ? finalScore(items, 'midyear', ev.midyearScoreAdjustment ?? 0)
                  : null;
              return (
                <div key={ev.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <div className="font-medium text-slate-800">{emp.name}</div>
                    <div className="text-xs text-slate-500">{emp.jobTitle}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    {score !== null && (
                      <span className="text-sm font-medium text-slate-700">{score.toFixed(0)} 分</span>
                    )}
                    <StatusBadge status={ev.status} />
                  </div>
                </div>
              );
            })}
            {subEvals.length === 0 && <div className="text-sm text-slate-500">目前無部屬</div>}
          </div>
        </div>
      )}

      {(me.role === 'hr' || me.role === 'ceo') && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <StatCard
            label="在職員工數"
            value={
              activeEmployees.filter((e) => e.role === 'employee' || e.role === 'manager').length
            }
          />
          <StatCard label="已完成評量" value={allEvals.filter((e) => e.status === 'acknowledged').length} />
          <StatCard
            label="進行中"
            value={allEvals.filter((e) => ['locked', 'self_submitted', 'manager_done'].includes(e.status)).length}
          />
          <StatCard label="待主管核可" value={allEvals.filter((e) => e.status === 'pending_review').length} />
        </div>
      )}

      <div className="card p-6">
        <h2 className="mb-4 text-lg font-semibold text-slate-800">快速進入</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {quickLinksFor(me.role!).map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="group flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:border-brand-300 hover:bg-brand-50/50"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-brand-50 p-2 text-brand-600">
                  <l.icon size={18} />
                </div>
                <div>
                  <div className="font-medium text-slate-800">{l.label}</div>
                  <div className="text-xs text-slate-500">{l.desc}</div>
                </div>
              </div>
              <ArrowRight size={16} className="text-slate-300 group-hover:text-brand-600" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-slate-800">{value}</div>
    </div>
  );
}

function EmployeeNextStep({ status }: { status: string }) {
  const steps: Record<string, { msg: string; href: string; label: string }> = {
    draft: { msg: '請完成今年度的 KPI 設定，並送主管核可。', href: '/kpi/setup', label: '前往設定 KPI' },
    pending_review: { msg: 'KPI 已送出，等待主管核可中。', href: '/kpi/setup', label: '查看我的 KPI' },
    locked: { msg: 'KPI 已核可，請於期中時填寫實際達成值與自評。', href: '/evaluation/self', label: '填寫期中評量' },
    self_submitted: { msg: '已完成自評，等待主管評分與面談。', href: '/evaluation/self', label: '查看我填的內容' },
    manager_done: { msg: '主管已完成評分與面談記錄，請確認簽名。', href: '/evaluation/acknowledge', label: '查看面談記錄' },
    acknowledged: { msg: '本期評量已完成。', href: '/reports/personal', label: '查看歷史紀錄' },
  };
  const s = steps[status];
  if (!s) return null;
  return (
    <div className="rounded-lg bg-brand-50/60 p-4">
      <p className="text-sm text-slate-700">{s.msg}</p>
      <Link href={s.href} className="btn-primary mt-3">
        {s.label} <ArrowRight size={14} />
      </Link>
    </div>
  );
}

function quickLinksFor(role: string) {
  switch (role) {
    case 'employee':
      return [
        { href: '/kpi/setup', label: '設定我的 KPI', desc: '年初目標訂定', icon: Target },
        { href: '/evaluation/self', label: '填寫自評', desc: '期中／期末實際值', icon: ClipboardCheck },
        { href: '/evaluation/acknowledge', label: '面談確認', desc: '查看主管回饋', icon: CheckSquare },
      ];
    case 'manager':
      return [
        { href: '/kpi/review', label: '核可部屬 KPI', desc: '審核年度目標', icon: CheckSquare },
        { href: '/evaluation/manager', label: '評分與面談', desc: '完成期中評量', icon: Activity },
        { href: '/reports/department', label: '部門報表', desc: '查看整體分數', icon: BarChart3 },
      ];
    case 'hr':
      return [
        { href: '/admin/cycles', label: '評量週期', desc: '開啟新週期', icon: Target },
        { href: '/admin/templates', label: 'KPI 範本庫', desc: '維護題庫', icon: ClipboardCheck },
        { href: '/admin/employees', label: '員工與組織', desc: '部門 / 主管關係', icon: Users },
        { href: '/reports/company', label: '全公司報表', desc: '完成率與分佈', icon: Building2 },
      ];
    case 'ceo':
      return [
        { href: '/reports/company', label: '全公司報表', desc: '整體表現概覽', icon: Building2 },
        { href: '/reports/department', label: '部門對比', desc: '各部門分數', icon: BarChart3 },
      ];
    default:
      return [];
  }
}
