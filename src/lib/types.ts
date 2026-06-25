export type Role = 'employee' | 'manager' | 'hr' | 'ceo';

export type EmployeeStatus = 'active' | 'on_leave' | 'terminated' | 'exempted';

export type EvalStatus =
  | 'draft'
  | 'pending_review'
  | 'locked'
  | 'self_submitted'
  | 'manager_done'
  | 'acknowledged';

export type CyclePhase = 'setup' | 'midyear' | 'yearend' | 'closed';

export type Phase = 'midyear' | 'yearend';

export interface Department {
  id: number;
  name: string;
  managerId: number | null;
}

export interface Employee {
  id: number;
  employeeNo: string | null;
  name: string;
  email: string;
  departmentId: number | null;
  managerId: number | null;
  role: Role;
  status: EmployeeStatus;
  jobTitle: string;
}

export interface Cycle {
  id: number;
  name: string;
  year: number;
  phase: CyclePhase;
  startDate: string;
  endDate: string;
  midDeadline: string;
  yearDeadline: string;
}

export interface KPIItem {
  id: number;
  cycleId: number;
  employeeId: number;
  title: string;
  description: string;
  weight: number;
  unit?: string;
  midTargetValue?: number;
  midActual?: number;
  midSelfComment?: string;
  yearTargetValue?: number;
  yearActual?: number;
  yearSelfComment?: string;
}

export interface Evaluation {
  id: number;
  cycleId: number;
  employeeId: number;
  status: EvalStatus;
  selfOverallComment?: string;
  midyearScoreAdjustment: number;
  submittedAt?: string;
  lockedAt?: string;
  midSelfSubmittedAt?: string;
  midManagerSubmittedAt?: string;
  midAcknowledgedAt?: string;
  yearSelfSubmittedAt?: string;
  yearManagerSubmittedAt?: string;
  yearAcknowledgedAt?: string;
}

export interface InterviewRecord {
  id: number;
  evaluationId: number;
  phase: Phase;
  managerNotes: string;
  strengthsNotes: string;
  improvementNotes: string;
  developmentPlan: string;
  createdAt: string;
  acknowledgedAt?: string;
  employeeResponse?: string;
}

export interface KPITemplate {
  id: number;
  title: string;
  description: string;
  suggestedWeight: number;
  unit?: string;
  category: string;
}

export type CareCode = 'C' | 'A' | 'R' | 'E';

export interface CompetencyTemplate {
  id: number;
  /** 單一行為指標 */
  name: string;
  /** 所屬大類名稱 */
  category: string;
  /** 大類定義（同 category 的多筆會重複） */
  categoryDefinition: string;
  displayOrder: number;
}

export interface CareTemplate {
  id: number;
  code: CareCode;
  name: string;
  definition: string;
  displayOrder: number;
}

export interface EvaluationCompetency {
  id: number;
  evaluationId: number;
  competencyTemplateId: number;
  selfScore?: number;
  managerScore?: number;
  selfComment?: string;
  managerComment?: string;
}

export interface EvaluationCareScore {
  id: number;
  evaluationId: number;
  careTemplateId: number;
  selfScore?: number;
  managerScore?: number;
  selfComment?: string;
  managerComment?: string;
}
