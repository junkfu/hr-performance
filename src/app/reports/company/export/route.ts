import ExcelJS from 'exceljs';
import { auth } from '@/auth';
import { getCurrentCycle, getCycleById } from '@/lib/queries';
import { getCompanyReportData } from '@/lib/reports';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const session = await auth();
  if (session?.user.role !== 'ceo' && session?.user.role !== 'hr') {
    return new Response('Forbidden', { status: 403 });
  }

  const cycleParam = new URL(request.url).searchParams.get('cycle');
  const cycle = cycleParam ? await getCycleById(Number(cycleParam)) : await getCurrentCycle();
  if (!cycle) return new Response('找不到指定的評量週期', { status: 404 });

  const phaseLabel = cycle.phase === 'yearend' ? '年終' : '期中';
  const { rows } = await getCompanyReportData(cycle);

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('全公司分數');
  ws.columns = [
    { header: '排名', key: 'rank', width: 8 },
    { header: '工號', key: 'employeeNo', width: 12 },
    { header: '姓名', key: 'name', width: 16 },
    { header: '部門', key: 'department', width: 24 },
    { header: '職稱', key: 'jobTitle', width: 24 },
    { header: '評分主管', key: 'managerName', width: 16 },
    { header: '期中分數', key: 'midyearScore', width: 12 },
    { header: '主管調整分數', key: 'midyearAdjustment', width: 14 },
    { header: '年底分數', key: 'yearendScore', width: 12 },
  ];
  ws.getRow(1).font = { bold: true };

  rows.forEach((r, i) => {
    ws.addRow({
      rank: i + 1,
      employeeNo: r.employeeNo ?? '',
      name: r.name,
      department: r.departmentName,
      jobTitle: r.jobTitle,
      managerName: r.managerName,
      midyearScore: r.midyearScore ?? '',
      midyearAdjustment: r.midyearAdjustment,
      yearendScore: r.yearendScore ?? '',
    });
  });

  const buffer = await wb.xlsx.writeBuffer();

  const baseName = `${cycle.name}_${phaseLabel}_全公司報表`;
  const asciiName = 'company-report.xlsx';

  return new Response(buffer, {
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(
        `${baseName}.xlsx`,
      )}`,
    },
  });
}
