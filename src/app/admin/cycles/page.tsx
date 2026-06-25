import { auth } from '@/auth';
import { getAllCycles } from '@/lib/queries';
import CyclesAdminClient from './CyclesAdminClient';

export default async function CyclesAdminPage() {
  const session = await auth();
  if (session?.user.role !== 'hr') {
    return <div className="card p-6 text-slate-500">此頁僅 HR 角色可使用。</div>;
  }

  const cycles = await getAllCycles();
  return <CyclesAdminClient cycles={cycles} />;
}
