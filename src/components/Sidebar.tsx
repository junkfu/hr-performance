'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Target,
  CheckSquare,
  ClipboardCheck,
  Users,
  CalendarRange,
  FileText,
  BarChart3,
  Building2,
  User,
  Activity,
  Network,
} from 'lucide-react';

type Role = 'employee' | 'manager' | 'hr' | 'ceo';
type EmployeeStatus = 'active' | 'on_leave' | 'terminated' | 'exempted';

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number }>;
  roles: Role[];
  /** 標記為員工流程：免考核員工會看不到 */
  selfFlow?: boolean;
};

const navItems: NavItem[] = [
  { href: '/dashboard', label: '首頁', icon: LayoutDashboard, roles: ['employee', 'manager', 'hr', 'ceo'] },
  // 員工流程（HR 與 CEO 不走員工流程；HR 用獨立帳號做 admin；免考核員工也跳過）
  { href: '/kpi/setup', label: '設定 KPI', icon: Target, roles: ['employee', 'manager'], selfFlow: true },
  { href: '/evaluation/self', label: '我的評量', icon: ClipboardCheck, roles: ['employee', 'manager'], selfFlow: true },
  { href: '/evaluation/acknowledge', label: '面談確認', icon: CheckSquare, roles: ['employee', 'manager'], selfFlow: true },
  { href: '/reports/personal', label: '個人歷史', icon: User, roles: ['employee', 'manager'], selfFlow: true },
  // 主管流程（CEO 也要核可 / 評分自己的部屬）
  { href: '/kpi/review', label: '核可 KPI', icon: CheckSquare, roles: ['manager', 'ceo'] },
  { href: '/evaluation/manager', label: '評分與面談', icon: Activity, roles: ['manager', 'ceo'] },
  { href: '/reports/department', label: '部門報表', icon: BarChart3, roles: ['manager', 'hr'] },
  // HR
  { href: '/admin/cycles', label: '評量週期', icon: CalendarRange, roles: ['hr'] },
  { href: '/admin/templates', label: 'KPI 範本', icon: FileText, roles: ['employee', 'manager', 'hr', 'ceo'] },
  { href: '/admin/departments', label: '部門組織', icon: Network, roles: ['hr'] },
  { href: '/admin/employees', label: '員工管理', icon: Users, roles: ['hr'] },
  // CEO
  { href: '/reports/company', label: '全公司報表', icon: Building2, roles: ['hr', 'ceo'] },
];

export default function Sidebar({
  role,
  employeeStatus,
}: {
  role: Role;
  employeeStatus: EmployeeStatus;
}) {
  const pathname = usePathname();
  const items = navItems.filter((i) => {
    if (!i.roles.includes(role)) return false;
    if (i.selfFlow && employeeStatus === 'exempted') return false;
    return true;
  });

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
            <Target size={18} />
          </div>
          <div>
            <div className="text-sm font-semibold text-slate-800">愛生育績效</div>
            <div className="text-[10px] text-slate-400">Performance System</div>
          </div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto p-3">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`mb-0.5 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${active
                ? 'bg-brand-50 font-medium text-brand-700'
                : 'text-slate-600 hover:bg-slate-50'
                }`}
            >
              <Icon size={16} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
