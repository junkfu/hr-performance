import type { Role, EvalStatus, CyclePhase, Phase } from './types';

// mock-data 用 string id 作 seed 的自然鍵（與 DB 的 int auto-increment 不同）。
// seed.ts 會在 insert 時建立 string→number map。
interface Department {
  id: string;
  name: string;
  managerId: string;
}
interface Employee {
  id: string;
  employeeNo: string;
  name: string;
  email: string;
  departmentId: string;
  managerId: string | null;
  role: Role;
  jobTitle: string;
}
interface Cycle {
  id: string;
  name: string;
  year: number;
  phase: CyclePhase;
  startDate: string;
  endDate: string;
  midDeadline: string;
  yearDeadline: string;
}
interface KPIItem {
  id: string;
  cycleId: string;
  employeeId: string;
  title: string;
  description: string;
  weight: number;
  unit: string;
  midTargetValue: number;
  midActual?: number;
  midSelfComment?: string;
  yearTargetValue: number;
  yearActual?: number;
  yearSelfComment?: string;
}
interface Evaluation {
  id: string;
  cycleId: string;
  employeeId: string;
  status: EvalStatus;
  selfOverallComment?: string;
  submittedAt?: string;
  lockedAt?: string;
  midSelfSubmittedAt?: string;
  midManagerSubmittedAt?: string;
  midAcknowledgedAt?: string;
  yearSelfSubmittedAt?: string;
  yearManagerSubmittedAt?: string;
  yearAcknowledgedAt?: string;
}
interface InterviewRecord {
  id: string;
  evaluationId: string;
  phase: Phase;
  managerNotes: string;
  strengthsNotes: string;
  improvementNotes: string;
  developmentPlan: string;
  createdAt: string;
  acknowledgedAt?: string;
  employeeResponse?: string;
}
interface KPITemplate {
  id: string;
  title: string;
  description: string;
  suggestedWeight: number;
  unit: string;
  category: string;
}

export const departments: Department[] = [
  { id: 'd-lab', name: '實驗室', managerId: 'e-alice' },
  { id: 'd-cs', name: '客服', managerId: 'e-eric' },
  { id: 'd-mkt', name: '行銷', managerId: 'e-joy' },
];

export const employees: Employee[] = [
  // 高階
  { id: 'e-tom', employeeNo: 'B100101', name: 'Tom Chen', email: 'tom@icryobank.com', departmentId: 'd-lab', managerId: null, role: 'ceo', jobTitle: 'CEO' },
  { id: 'e-helen', employeeNo: 'B120301', name: 'Helen Wang', email: 'helen@icryobank.com', departmentId: 'd-lab', managerId: 'e-tom', role: 'hr', jobTitle: 'HR Manager' },
  // 主管
  { id: 'e-alice', employeeNo: 'B150601', name: 'Alice Liu', email: 'alice@icryobank.com', departmentId: 'd-lab', managerId: 'e-tom', role: 'manager', jobTitle: '實驗室主任' },
  { id: 'e-eric', employeeNo: 'B160815', name: 'Eric Wu', email: 'eric@icryobank.com', departmentId: 'd-cs', managerId: 'e-tom', role: 'manager', jobTitle: '客服主管' },
  { id: 'e-joy', employeeNo: 'B170920', name: 'Joy Lin', email: 'joy@icryobank.com', departmentId: 'd-mkt', managerId: 'e-tom', role: 'manager', jobTitle: '行銷主管' },
  // 實驗室員工
  { id: 'e-bob', employeeNo: 'B180101', name: 'Bob Hsu', email: 'bob@icryobank.com', departmentId: 'd-lab', managerId: 'e-alice', role: 'employee', jobTitle: '胚胎師' },
  { id: 'e-carol', employeeNo: 'B181210', name: 'Carol Yeh', email: 'carol@icryobank.com', departmentId: 'd-lab', managerId: 'e-alice', role: 'employee', jobTitle: '胚胎師' },
  { id: 'e-david', employeeNo: 'B190405', name: 'David Tsai', email: 'david@icryobank.com', departmentId: 'd-lab', managerId: 'e-alice', role: 'employee', jobTitle: '實驗室技術員' },
  // 客服員工
  { id: 'e-fanny', employeeNo: 'B190620', name: 'Fanny Lai', email: 'fanny@icryobank.com', departmentId: 'd-cs', managerId: 'e-eric', role: 'employee', jobTitle: '客服專員' },
  { id: 'e-grace', employeeNo: 'B200115', name: 'Grace Lee', email: 'grace@icryobank.com', departmentId: 'd-cs', managerId: 'e-eric', role: 'employee', jobTitle: '客服專員' },
  { id: 'e-henry', employeeNo: 'B200708', name: 'Henry Pan', email: 'henry@icryobank.com', departmentId: 'd-cs', managerId: 'e-eric', role: 'employee', jobTitle: '客服專員' },
  { id: 'e-ian', employeeNo: 'B210202', name: 'Ian Kuo', email: 'ian@icryobank.com', departmentId: 'd-cs', managerId: 'e-eric', role: 'employee', jobTitle: '客服專員' },
  // 行銷員工
  { id: 'e-kevin', employeeNo: 'B210310', name: 'Kevin Su', email: 'kevin@icryobank.com', departmentId: 'd-mkt', managerId: 'e-joy', role: 'employee', jobTitle: '行銷企劃' },
  { id: 'e-linda', employeeNo: 'B210418', name: 'Linda Chou', email: 'linda@icryobank.com', departmentId: 'd-mkt', managerId: 'e-joy', role: 'employee', jobTitle: '社群編輯' },
  { id: 'e-mike', employeeNo: 'B220523', name: 'Mike Chang', email: 'mike@icryobank.com', departmentId: 'd-mkt', managerId: 'e-joy', role: 'employee', jobTitle: '行銷企劃' },
  { id: 'e-nina', employeeNo: 'B220915', name: 'Nina Ho', email: 'nina@icryobank.com', departmentId: 'd-mkt', managerId: 'e-joy', role: 'employee', jobTitle: '設計師' },
  { id: 'e-oscar', employeeNo: 'B231101', name: 'Oscar Hung', email: 'oscar@icryobank.com', departmentId: 'd-mkt', managerId: 'e-joy', role: 'employee', jobTitle: '內容行銷' },
];

export const cycles: Cycle[] = [
  {
    id: 'c-2026h1',
    name: '2026 上半年',
    year: 2026,
    phase: 'midyear',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    midDeadline: '2026-06-30',
    yearDeadline: '2026-12-31',
  },
];

export const kpiTemplates: KPITemplate[] = [
  { id: 't-1', title: '胚胎培養成功率', description: '送培胚胎發育至 D5 之比例', suggestedWeight: 30, unit: '%', category: '實驗室' },
  { id: 't-2', title: 'SOP 遵守率', description: '抽查 SOP 落實情形', suggestedWeight: 20, unit: '%', category: '實驗室' },
  { id: 't-4', title: '客訴回應時間', description: '平均首次回應分鐘數', suggestedWeight: 25, unit: '分鐘', category: '客服' },
  { id: 't-5', title: '客戶滿意度', description: 'NPS 或滿意度問卷分數', suggestedWeight: 30, unit: '分', category: '客服' },
  { id: 't-6', title: '行銷 ROI', description: '活動投入產出比', suggestedWeight: 35, unit: '倍', category: '行銷' },
  { id: 't-7', title: '社群成長', description: 'IG / FB 追蹤者增加數', suggestedWeight: 25, unit: '人', category: '行銷' },
];

const c = 'c-2026h1';

export const kpiItems: KPIItem[] = [
  // Bob — draft
  { id: 'k-bob-1', cycleId: c, employeeId: 'e-bob', title: '胚胎培養成功率', description: 'D5 發育率', weight: 60, unit: '%', midTargetValue: 58, yearTargetValue: 60 },
  { id: 'k-bob-2', cycleId: c, employeeId: 'e-bob', title: 'SOP 遵守率', description: '抽查無違失', weight: 40, unit: '%', midTargetValue: 100, yearTargetValue: 100 },

  // Carol — pending_review
  { id: 'k-carol-1', cycleId: c, employeeId: 'e-carol', title: '胚胎培養成功率', description: 'D5 發育率', weight: 40, unit: '%', midTargetValue: 62, yearTargetValue: 65 },
  { id: 'k-carol-2', cycleId: c, employeeId: 'e-carol', title: '新技術導入', description: '玻璃化冷凍技術精熟', weight: 30, unit: '%', midTargetValue: 90, yearTargetValue: 95 },
  { id: 'k-carol-3', cycleId: c, employeeId: 'e-carol', title: 'SOP 遵守率', description: '抽查無違失', weight: 30, unit: '%', midTargetValue: 100, yearTargetValue: 100 },

  // David — locked
  { id: 'k-david-1', cycleId: c, employeeId: 'e-david', title: 'SOP 遵守率', description: '無違失紀錄', weight: 60, unit: '%', midTargetValue: 100, yearTargetValue: 100 },
  { id: 'k-david-2', cycleId: c, employeeId: 'e-david', title: '設備維護', description: '保養完成度', weight: 40, unit: '%', midTargetValue: 100, yearTargetValue: 100 },

  // Fanny — locked
  { id: 'k-fanny-1', cycleId: c, employeeId: 'e-fanny', title: '客訴回應時間', description: '首次回應 ≤ 10 分鐘', weight: 30, unit: '分鐘', midTargetValue: 10, yearTargetValue: 10 },
  { id: 'k-fanny-2', cycleId: c, employeeId: 'e-fanny', title: '客戶滿意度', description: 'NPS', weight: 40, unit: '分', midTargetValue: 90, yearTargetValue: 90 },
  { id: 'k-fanny-3', cycleId: c, employeeId: 'e-fanny', title: '案件處理量', description: '月均處理件數', weight: 30, unit: '件', midTargetValue: 200, yearTargetValue: 200 },

  // Grace — self_submitted
  { id: 'k-grace-1', cycleId: c, employeeId: 'e-grace', title: '客訴回應時間', description: '首次回應分鐘數', weight: 40, unit: '分鐘', midTargetValue: 10, yearTargetValue: 10, midActual: 12, midSelfComment: '上半年略高於目標，主要是有兩週人力短缺，已調整排班。' },
  { id: 'k-grace-2', cycleId: c, employeeId: 'e-grace', title: '客戶滿意度', description: 'NPS', weight: 60, unit: '分', midTargetValue: 90, yearTargetValue: 90, midActual: 92, midSelfComment: '上半年達 92 分，超標 2 分。重點在主動關心病患情況。' },

  // Henry — manager_done
  { id: 'k-henry-1', cycleId: c, employeeId: 'e-henry', title: '客訴回應時間', description: '平均首次回應', weight: 40, unit: '分鐘', midTargetValue: 10, yearTargetValue: 10, midActual: 8, midSelfComment: '達標' },
  { id: 'k-henry-2', cycleId: c, employeeId: 'e-henry', title: '客戶滿意度', description: 'NPS', weight: 60, unit: '分', midTargetValue: 90, yearTargetValue: 90, midActual: 88, midSelfComment: '略低於目標' },

  // Ian — acknowledged
  { id: 'k-ian-1', cycleId: c, employeeId: 'e-ian', title: '客訴回應時間', description: '平均首次回應', weight: 40, unit: '分鐘', midTargetValue: 10, yearTargetValue: 10, midActual: 7, midSelfComment: '優於目標' },
  { id: 'k-ian-2', cycleId: c, employeeId: 'e-ian', title: '客戶滿意度', description: 'NPS', weight: 60, unit: '分', midTargetValue: 90, yearTargetValue: 90, midActual: 95, midSelfComment: '超標' },

  // Kevin — locked
  { id: 'k-kevin-1', cycleId: c, employeeId: 'e-kevin', title: '行銷 ROI', description: '活動 ROI', weight: 55, unit: '倍', midTargetValue: 5, yearTargetValue: 5 },
  { id: 'k-kevin-2', cycleId: c, employeeId: 'e-kevin', title: '潛在客戶', description: '新增 leads（累計）', weight: 45, unit: '人', midTargetValue: 250, yearTargetValue: 500 },

  // Linda — self_submitted
  { id: 'k-linda-1', cycleId: c, employeeId: 'e-linda', title: '社群成長', description: 'IG/FB 追蹤者（累計）', weight: 50, unit: '人', midTargetValue: 1500, yearTargetValue: 3000, midActual: 2800, midSelfComment: '上半年新增 2800 人，超出期中目標，主要是衛教內容反應好。' },
  { id: 'k-linda-2', cycleId: c, employeeId: 'e-linda', title: '互動率', description: '貼文平均互動率', weight: 50, unit: '%', midTargetValue: 5, yearTargetValue: 5, midActual: 6.2, midSelfComment: '高於目標，主要因衛教內容反應好。' },

  // Mike — manager_done
  { id: 'k-mike-1', cycleId: c, employeeId: 'e-mike', title: '行銷 ROI', description: 'ROI 倍數', weight: 55, unit: '倍', midTargetValue: 5, yearTargetValue: 5, midActual: 4.2, midSelfComment: '受平台演算法影響' },
  { id: 'k-mike-2', cycleId: c, employeeId: 'e-mike', title: '潛在客戶', description: 'leads（累計）', weight: 45, unit: '人', midTargetValue: 250, yearTargetValue: 500, midActual: 520, midSelfComment: '達標' },

  // Nina — acknowledged
  { id: 'k-nina-1', cycleId: c, employeeId: 'e-nina', title: '設計產出', description: '完成設計件數（累計）', weight: 50, unit: '件', midTargetValue: 30, yearTargetValue: 60, midActual: 72, midSelfComment: '超額完成' },
  { id: 'k-nina-2', cycleId: c, employeeId: 'e-nina', title: '品質滿意度', description: '內部評分', weight: 50, unit: '分', midTargetValue: 90, yearTargetValue: 90, midActual: 93, midSelfComment: '優於目標' },

  // Oscar — acknowledged
  { id: 'k-oscar-1', cycleId: c, employeeId: 'e-oscar', title: '部落格產出', description: '專業文章數（累計）', weight: 55, unit: '篇', midTargetValue: 12, yearTargetValue: 24, midActual: 26, midSelfComment: '超標' },
  { id: 'k-oscar-2', cycleId: c, employeeId: 'e-oscar', title: 'SEO 流量', description: 'organic 流量成長', weight: 45, unit: '%', midTargetValue: 15, yearTargetValue: 30, midActual: 25, midSelfComment: '超標，繼續加大關鍵字佈局' },
];

export const evaluations: Evaluation[] = [
  { id: 'ev-bob', cycleId: c, employeeId: 'e-bob', status: 'draft' },
  { id: 'ev-carol', cycleId: c, employeeId: 'e-carol', status: 'pending_review', submittedAt: '2026-01-15' },
  { id: 'ev-david', cycleId: c, employeeId: 'e-david', status: 'locked', submittedAt: '2026-01-12', lockedAt: '2026-01-20' },
  { id: 'ev-fanny', cycleId: c, employeeId: 'e-fanny', status: 'locked', submittedAt: '2026-01-10', lockedAt: '2026-01-18' },
  {
    id: 'ev-grace',
    cycleId: c,
    employeeId: 'e-grace',
    status: 'self_submitted',
    submittedAt: '2026-01-11',
    lockedAt: '2026-01-19',
    midSelfSubmittedAt: '2026-06-25',
    selfOverallComment: '上半年面臨人力短缺，仍維持高滿意度，希望下半年能改善回應速度。',
  },
  {
    id: 'ev-henry',
    cycleId: c,
    employeeId: 'e-henry',
    status: 'manager_done',
    submittedAt: '2026-01-09',
    lockedAt: '2026-01-17',
    midSelfSubmittedAt: '2026-06-20',
    midManagerSubmittedAt: '2026-06-28',
    selfOverallComment: '滿意度未達標，原因主要為兩件客訴升級，已檢討流程。',
  },
  {
    id: 'ev-ian',
    cycleId: c,
    employeeId: 'e-ian',
    status: 'acknowledged',
    submittedAt: '2026-01-08',
    lockedAt: '2026-01-16',
    midSelfSubmittedAt: '2026-06-18',
    midManagerSubmittedAt: '2026-06-26',
    midAcknowledgedAt: '2026-07-02',
    selfOverallComment: '上半年各項目表現穩定，特別在跨部門溝通有所突破。',
  },
  { id: 'ev-kevin', cycleId: c, employeeId: 'e-kevin', status: 'locked', submittedAt: '2026-01-13', lockedAt: '2026-01-21' },
  {
    id: 'ev-linda',
    cycleId: c,
    employeeId: 'e-linda',
    status: 'self_submitted',
    submittedAt: '2026-01-14',
    lockedAt: '2026-01-22',
    midSelfSubmittedAt: '2026-06-24',
    selfOverallComment: '社群成長略低於目標，但互動率優於預期，下半年將加強廣告投放與內容深度。',
  },
  {
    id: 'ev-mike',
    cycleId: c,
    employeeId: 'e-mike',
    status: 'manager_done',
    submittedAt: '2026-01-13',
    lockedAt: '2026-01-21',
    midSelfSubmittedAt: '2026-06-22',
    midManagerSubmittedAt: '2026-06-29',
    selfOverallComment: 'ROI 受外部演算法影響略低，已調整預算策略。',
  },
  {
    id: 'ev-nina',
    cycleId: c,
    employeeId: 'e-nina',
    status: 'acknowledged',
    submittedAt: '2026-01-12',
    lockedAt: '2026-01-20',
    midSelfSubmittedAt: '2026-06-19',
    midManagerSubmittedAt: '2026-06-27',
    midAcknowledgedAt: '2026-07-01',
    selfOverallComment: '上半年產量與品質皆超標，並嘗試新的品牌設計方向。',
  },
  {
    id: 'ev-oscar',
    cycleId: c,
    employeeId: 'e-oscar',
    status: 'acknowledged',
    submittedAt: '2026-01-11',
    lockedAt: '2026-01-19',
    midSelfSubmittedAt: '2026-06-21',
    midManagerSubmittedAt: '2026-06-28',
    midAcknowledgedAt: '2026-07-03',
    selfOverallComment: '內容產出穩定，SEO 流量略需努力。',
  },
];

export const interviewRecords: InterviewRecord[] = [
  {
    id: 'ir-henry',
    evaluationId: 'ev-henry',
    phase: 'midyear',
    managerNotes: '上半年整體達標，回應速度進步顯著（8 分鐘 vs 目標 10 分鐘）。',
    strengthsNotes: '反應快速、學習主動，能將進修內容應用在工作。',
    improvementNotes: '兩件客訴案件處理上稍有情緒，需強化同理心溝通與壓力管理。',
    developmentPlan: '建議報名「客戶情緒管理工作坊」，並安排與資深同仁 Ian 一對一 mentoring。',
    createdAt: '2026-06-28',
  },
  {
    id: 'ir-ian',
    evaluationId: 'ev-ian',
    phase: 'midyear',
    managerNotes: '上半年表現極為優異，是團隊典範。NPS 95 分創單人紀錄。',
    strengthsNotes: '對病患同理心強，主動串連跨部門資訊，能在壓力下保持穩定。',
    improvementNotes: '可嘗試承擔更多 leadership 角色，例如 onboarding 新人。',
    developmentPlan: '下半年擔任新人 Mentor，並參與一個內部流程改善專案。',
    createdAt: '2026-06-26',
    acknowledgedAt: '2026-07-02',
    employeeResponse: '感謝主管的肯定，會在下半年積極協助新人融入。',
  },
  {
    id: 'ir-mike',
    evaluationId: 'ev-mike',
    phase: 'midyear',
    managerNotes: 'ROI 4.2 略低於目標 5，但 lead 量達標。需要更深入的歸因分析。',
    strengthsNotes: '對外協作能力佳，與業務團隊合作良好。',
    improvementNotes: '預算分配與媒體選擇可更精準，建議加強 attribution model 訓練。',
    developmentPlan: '參加 Google Attribution 訓練、每月與業務主管 review lead qualification。',
    createdAt: '2026-06-29',
  },
  {
    id: 'ir-nina',
    evaluationId: 'ev-nina',
    phase: 'midyear',
    managerNotes: '設計件數 72 件（目標 60），品質滿意度 93 分，創意突出。',
    strengthsNotes: '視覺感優異，能在時程壓力下產出高品質作品。',
    improvementNotes: '可開始累積帶人經驗。',
    developmentPlan: '下半年擔任實習設計師 mentor，並負責一次品牌系統的小型改版。',
    createdAt: '2026-06-27',
    acknowledgedAt: '2026-07-01',
    employeeResponse: '謝謝主管的鼓勵，會努力學習帶人。',
  },
  {
    id: 'ir-oscar',
    evaluationId: 'ev-oscar',
    phase: 'midyear',
    managerNotes: '內容產出穩定，SEO 流量成長 25%（目標 30%）。',
    strengthsNotes: '與醫師合作能力佳，內容專業度高，是團隊重要資產。',
    improvementNotes: 'SEO 技術需深化，包含關鍵字佈局與 internal linking 策略。',
    developmentPlan: '下半年與 SEO 顧問每月 review、每週產出檢討。',
    createdAt: '2026-06-28',
    acknowledgedAt: '2026-07-03',
    employeeResponse: '同意改善方向，已開始參加 SEO 課程。',
  },
];
