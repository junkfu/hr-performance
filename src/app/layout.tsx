import './globals.css';
import type { Metadata } from 'next';
import { auth } from '@/auth';
import { db } from '@/db';
import { cycles } from '@/db/schema';
import { desc } from 'drizzle-orm';
import Sidebar from '@/components/Sidebar';
import UserMenu from '@/components/UserMenu';
import CycleSelector from '@/components/CycleSelector';

export const metadata: Metadata = {
  title: '愛生育績效評量',
  description: 'BIOLOVE Performance Evaluation System',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  // 未登入 → 不渲染 sidebar/header（login page 用）
  if (!session?.user || !session.user.role) {
    return (
      <html lang="zh-Hant" suppressHydrationWarning>
        <body suppressHydrationWarning>{children}</body>
      </html>
    );
  }

  const [currentCycle] = await db.select().from(cycles).orderBy(desc(cycles.year)).limit(1);

  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <div className="flex h-screen overflow-hidden">
          <Sidebar role={session.user.role} employeeStatus={session.user.employeeStatus ?? 'active'} />
          <div className="flex flex-1 flex-col overflow-hidden">
            <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
              {currentCycle ? (
                <CycleSelector name={currentCycle.name} phase={currentCycle.phase} />
              ) : (
                <div />
              )}
              <UserMenu
                name={session.user.name}
                email={session.user.email}
                image={session.user.image}
                role={session.user.role}
                jobTitle={session.user.jobTitle}
              />
            </header>
            <main className="flex-1 overflow-y-auto p-6">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
