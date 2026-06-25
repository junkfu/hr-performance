import {
  mysqlTable,
  varchar,
  int,
  timestamp,
  text,
  mysqlEnum,
  primaryKey,
  decimal,
  date,
  index,
  foreignKey,
} from 'drizzle-orm/mysql-core';

// ---------- NextAuth.js tables（必須維持 UUID，adapter 強制）----------

export const users = mysqlTable('users', {
  id: varchar('id', { length: 36 })
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  name: varchar('name', { length: 255 }),
  email: varchar('email', { length: 255 }).notNull().unique(),
  emailVerified: timestamp('email_verified', { mode: 'date', fsp: 3 }),
  image: varchar('image', { length: 500 }),
});

export const accounts = mysqlTable(
  'accounts',
  {
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 50 }).notNull(),
    provider: varchar('provider', { length: 100 }).notNull(),
    providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(),
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: int('expires_at'),
    token_type: varchar('token_type', { length: 50 }),
    scope: varchar('scope', { length: 255 }),
    id_token: text('id_token'),
    session_state: varchar('session_state', { length: 255 }),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.provider, table.providerAccountId] }),
  }),
);

export const sessions = mysqlTable('sessions', {
  sessionToken: varchar('session_token', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 36 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { mode: 'date' }).notNull(),
});

export const verificationTokens = mysqlTable(
  'verification_tokens',
  {
    identifier: varchar('identifier', { length: 255 }).notNull(),
    token: varchar('token', { length: 255 }).notNull(),
    expires: timestamp('expires', { mode: 'date' }).notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.identifier, table.token] }),
  }),
);

// ---------- 業務 tables（int auto increment）----------

export const roleEnum = ['employee', 'manager', 'hr', 'ceo'] as const;
export const employeeStatusEnum = ['active', 'on_leave', 'terminated', 'exempted'] as const;
export const evalStatusEnum = [
  'draft',
  'pending_review',
  'locked',
  'self_submitted',
  'manager_done',
  'acknowledged',
] as const;
export const cyclePhaseEnum = ['setup', 'midyear', 'yearend', 'closed'] as const;
export const phaseEnum = ['midyear', 'yearend'] as const;
export const careCodeEnum = ['C', 'A', 'R', 'E'] as const;

export const departments = mysqlTable('departments', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 100 }).notNull(),
  parentDepartmentId: int('parent_department_id'),
  managerEmployeeId: int('manager_employee_id'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
  deletedAt: timestamp('deleted_at'),
});

export const employees = mysqlTable(
  'employees',
  {
    id: int('id').primaryKey().autoincrement(),
    userId: varchar('user_id', { length: 36 }).references(() => users.id, { onDelete: 'set null' }),
    employeeNo: varchar('employee_no', { length: 20 }).unique(),
    name: varchar('name', { length: 255 }).notNull(),
    enName: varchar('en_name', { length: 100 }),
    email: varchar('email', { length: 255 }).notNull().unique(),
    jobTitle: varchar('job_title', { length: 100 }).notNull().default(''),
    departmentId: int('department_id'),
    managerId: int('manager_id'),
    role: mysqlEnum('role', roleEnum).notNull().default('employee'),
    status: mysqlEnum('status', employeeStatusEnum).notNull().default('active'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    emailIdx: index('email_idx').on(table.email),
    managerIdx: index('manager_idx').on(table.managerId),
    deptIdx: index('dept_idx').on(table.departmentId),
  }),
);

export const cycles = mysqlTable('cycles', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 100 }).notNull(),
  year: int('year').notNull(),
  phase: mysqlEnum('phase', cyclePhaseEnum).notNull().default('setup'),
  startDate: date('start_date', { mode: 'string' }).notNull(),
  endDate: date('end_date', { mode: 'string' }).notNull(),
  midDeadline: date('mid_deadline', { mode: 'string' }).notNull(),
  yearDeadline: date('year_deadline', { mode: 'string' }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
  deletedAt: timestamp('deleted_at'),
});

export const kpiItems = mysqlTable(
  'kpi_items',
  {
    id: int('id').primaryKey().autoincrement(),
    cycleId: int('cycle_id')
      .notNull()
      .references(() => cycles.id, { onDelete: 'cascade' }),
    employeeId: int('employee_id')
      .notNull()
      .references(() => employees.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 200 }).notNull(),
    description: text('description'),
    weight: int('weight').notNull(),
    unit: varchar('unit', { length: 50 }),
    midTargetValue: decimal('mid_target_value', { precision: 14, scale: 4 }),
    midActual: decimal('mid_actual', { precision: 14, scale: 4 }),
    midSelfComment: text('mid_self_comment'),
    yearTargetValue: decimal('year_target_value', { precision: 14, scale: 4 }),
    yearActual: decimal('year_actual', { precision: 14, scale: 4 }),
    yearSelfComment: text('year_self_comment'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    empCycleIdx: index('emp_cycle_idx').on(table.employeeId, table.cycleId),
  }),
);

export const evaluations = mysqlTable(
  'evaluations',
  {
    id: int('id').primaryKey().autoincrement(),
    cycleId: int('cycle_id')
      .notNull()
      .references(() => cycles.id, { onDelete: 'cascade' }),
    employeeId: int('employee_id')
      .notNull()
      .references(() => employees.id, { onDelete: 'cascade' }),
    status: mysqlEnum('status', evalStatusEnum).notNull().default('draft'),
    selfOverallComment: text('self_overall_comment'),
    midyearScoreAdjustment: int('midyear_score_adjustment').notNull().default(0),
    submittedAt: date('submitted_at', { mode: 'string' }),
    lockedAt: date('locked_at', { mode: 'string' }),
    midSelfSubmittedAt: date('mid_self_submitted_at', { mode: 'string' }),
    midManagerSubmittedAt: date('mid_manager_submitted_at', { mode: 'string' }),
    midAcknowledgedAt: date('mid_acknowledged_at', { mode: 'string' }),
    yearSelfSubmittedAt: date('year_self_submitted_at', { mode: 'string' }),
    yearManagerSubmittedAt: date('year_manager_submitted_at', { mode: 'string' }),
    yearAcknowledgedAt: date('year_acknowledged_at', { mode: 'string' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    empCycleIdx: index('eval_emp_cycle_idx').on(table.employeeId, table.cycleId),
  }),
);

export const interviewRecords = mysqlTable('interview_records', {
  id: int('id').primaryKey().autoincrement(),
  evaluationId: int('evaluation_id')
    .notNull()
    .references(() => evaluations.id, { onDelete: 'cascade' }),
  phase: mysqlEnum('phase', phaseEnum).notNull(),
  managerNotes: text('manager_notes'),
  strengthsNotes: text('strengths_notes'),
  improvementNotes: text('improvement_notes'),
  developmentPlan: text('development_plan'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  acknowledgedAt: date('acknowledged_at', { mode: 'string' }),
  employeeResponse: text('employee_response'),
  updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
  deletedAt: timestamp('deleted_at'),
});

export const kpiTemplates = mysqlTable('kpi_templates', {
  id: int('id').primaryKey().autoincrement(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  suggestedWeight: int('suggested_weight').notNull(),
  unit: varchar('unit', { length: 50 }),
  category: varchar('category', { length: 100 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
  deletedAt: timestamp('deleted_at'),
});

// ---------- 工作職能 / CARE 核心價值 ----------

/**
 * 工作職能「細項」（行為指標）。共 20 筆。
 * - name: 單一行為指標（短句）
 * - category: 所屬大類（4 大類其一）
 * - categoryDefinition: 大類定義（同 category 的 5 筆會重複，方便 picker 直接顯示）
 */
export const competencyTemplates = mysqlTable('competency_templates', {
  id: int('id').primaryKey().autoincrement(),
  name: varchar('name', { length: 200 }).notNull().unique(),
  category: varchar('category', { length: 100 }).notNull(),
  categoryDefinition: text('category_definition').notNull(),
  displayOrder: int('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
  deletedAt: timestamp('deleted_at'),
});

export const careTemplates = mysqlTable('care_templates', {
  id: int('id').primaryKey().autoincrement(),
  code: mysqlEnum('code', careCodeEnum).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  definition: text('definition').notNull(),
  displayOrder: int('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
  deletedAt: timestamp('deleted_at'),
});

export const evaluationCompetencies = mysqlTable(
  'evaluation_competencies',
  {
    id: int('id').primaryKey().autoincrement(),
    evaluationId: int('evaluation_id').notNull(),
    competencyTemplateId: int('competency_template_id').notNull(),
    selfScore: int('self_score'),
    managerScore: int('manager_score'),
    selfComment: text('self_comment'),
    managerComment: text('manager_comment'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    evalIdx: index('eval_competency_idx').on(table.evaluationId),
    fkEval: foreignKey({
      name: 'fk_eval_comp_eval',
      columns: [table.evaluationId],
      foreignColumns: [evaluations.id],
    }).onDelete('cascade'),
    fkTemplate: foreignKey({
      name: 'fk_eval_comp_template',
      columns: [table.competencyTemplateId],
      foreignColumns: [competencyTemplates.id],
    }),
  }),
);

export const evaluationCareScores = mysqlTable(
  'evaluation_care_scores',
  {
    id: int('id').primaryKey().autoincrement(),
    evaluationId: int('evaluation_id').notNull(),
    careTemplateId: int('care_template_id').notNull(),
    selfScore: int('self_score'),
    managerScore: int('manager_score'),
    selfComment: text('self_comment'),
    managerComment: text('manager_comment'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull().onUpdateNow(),
    deletedAt: timestamp('deleted_at'),
  },
  (table) => ({
    evalIdx: index('eval_care_idx').on(table.evaluationId),
    fkEval: foreignKey({
      name: 'fk_eval_care_eval',
      columns: [table.evaluationId],
      foreignColumns: [evaluations.id],
    }).onDelete('cascade'),
    fkTemplate: foreignKey({
      name: 'fk_eval_care_template',
      columns: [table.careTemplateId],
      foreignColumns: [careTemplates.id],
    }),
  }),
);

// Inferred types
export type User = typeof users.$inferSelect;
export type Department = typeof departments.$inferSelect;
export type Employee = typeof employees.$inferSelect;
export type Cycle = typeof cycles.$inferSelect;
export type KPIItem = typeof kpiItems.$inferSelect;
export type Evaluation = typeof evaluations.$inferSelect;
export type InterviewRecord = typeof interviewRecords.$inferSelect;
export type KPITemplate = typeof kpiTemplates.$inferSelect;
export type CompetencyTemplate = typeof competencyTemplates.$inferSelect;
export type CareTemplate = typeof careTemplates.$inferSelect;
export type EvaluationCompetency = typeof evaluationCompetencies.$inferSelect;
export type EvaluationCareScore = typeof evaluationCareScores.$inferSelect;
