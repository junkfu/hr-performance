import 'server-only';
import {
  getAllEmployees,
  getAllDepartments,
  getCycleEvaluations,
  getCycleKpiItems,
  getCycleScoreContext,
  normalizeKpiItem,
} from '@/lib/queries';
import { finalScore } from '@/lib/score';

export interface CompanyScoreRow {
  employeeId: number;
  /** 員工工號 */
  employeeNo: string | null;
  name: string;
  jobTitle: string;
  departmentId: number | null;
  departmentName: string;
  /** 直屬主管（評分主管）姓名 */
  managerName: string;
  /** 當前評量階段的最終分數（報表頁圖表用） */
  score: number;
  /** 期中最終分數（含主管調整）；期中尚未由主管送出則為 null */
  midyearScore: number | null;
  /** 年終最終分數（KPI 70% + 職能/CARE 混合 30%）；年終尚未由主管送出則為 null */
  yearendScore: number | null;
  /** 期中主管調整分數（±20） */
  midyearAdjustment: number;
}

export interface CompanyReportData {
  /** 已完成評量（manager_done / acknowledged）的員工分數，依分數由高到低排序 */
  rows: CompanyScoreRow[];
  /** 在職的 employee / manager 總人數 */
  totalEmployees: number;
  /** 已確認簽核（acknowledged）的評量筆數 */
  acknowledgedCount: number;
}

/**
 * 全公司報表的核心資料：每位員工的最終分數。
 * 全公司報表頁與 Excel 匯出共用這支，確保計分與篩選規則一致。
 */
export async function getCompanyReportData(cycle: {
  id: number;
  phase: string;
}): Promise<CompanyReportData> {
  const [employees, departments, evaluations, allItems] = await Promise.all([
    getAllEmployees(),
    getAllDepartments(),
    getCycleEvaluations(cycle.id),
    getCycleKpiItems(cycle.id),
  ]);

  const phase = cycle.phase === 'yearend' ? 'yearend' : 'midyear';
  // 要同時輸出期中與年終分數，年終計分需職能／CARE context，故一律撈取
  const scoreCtx = await getCycleScoreContext(cycle.id);
  const deptName = new Map(departments.map((d) => [d.id, d.name]));
  const empName = new Map(employees.map((e) => [e.id, e.name]));

  const empList = employees.filter(
    (e) => (e.role === 'employee' || e.role === 'manager') && e.status === 'active',
  );

  const rows = empList
    .map((emp): CompanyScoreRow | null => {
      const items = allItems.filter((k) => k.employeeId === emp.id).map(normalizeKpiItem);
      const ev = evaluations.find((e) => e.employeeId === emp.id);
      if (!ev || !['manager_done', 'acknowledged'].includes(ev.status)) return null;
      const ctx = scoreCtx.get(emp.id);
      const yearOpts = {
        competencies: ctx?.competencies ?? [],
        careScores: ctx?.careScores ?? [],
      };
      const adjustment = ev.midyearScoreAdjustment ?? 0;
      return {
        employeeId: emp.id,
        employeeNo: emp.employeeNo,
        name: emp.name,
        jobTitle: emp.jobTitle,
        departmentId: emp.departmentId,
        departmentName: emp.departmentId != null ? deptName.get(emp.departmentId) ?? '—' : '—',
        managerName: emp.managerId != null ? empName.get(emp.managerId) ?? '—' : '—',
        score: finalScore(items, phase, adjustment, yearOpts),
        // 各階段分數僅在該階段已由主管送出時才有意義，否則留 null（避免顯示未評的 0 分）
        midyearScore: ev.midManagerSubmittedAt ? finalScore(items, 'midyear', adjustment) : null,
        yearendScore: ev.yearManagerSubmittedAt ? finalScore(items, 'yearend', 0, yearOpts) : null,
        midyearAdjustment: adjustment,
      };
    })
    .filter((x): x is CompanyScoreRow => x !== null)
    .sort((a, b) => b.score - a.score);

  return {
    rows,
    totalEmployees: empList.length,
    acknowledgedCount: evaluations.filter((e) => e.status === 'acknowledged').length,
  };
}
