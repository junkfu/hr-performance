# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 專案定位

愛生育（BIOLOVE）內部年中／年終 KPI 績效評量系統。Next.js 15 App Router + Server Actions，沒有獨立 API 層；前端直接 import server actions。詳細登入流程、評量階段表請見 `README.md`。

## 常用指令

```bash
npm run dev              # dev server (port 3000)
npm run build            # production build
npm run lint             # next lint

# DB（drizzle-kit）
npm run db:push          # 直接 sync schema → MySQL，dev 用，不產 migration
npm run db:generate      # 產 migration 檔到 src/db/migrations/
npm run db:migrate       # 跑 migration
npm run db:seed          # 跑 src/db/seed.ts，會先清空所有業務 table 再灌 mock-data.ts
npm run db:seed-templates # 只 seed 評量範本（src/db/seed-templates.ts），不動其它資料
npm run db:studio        # Drizzle Studio GUI

docker-compose up -d     # 起本機 MySQL 8（root/password, db: icryo_performance, port 3306）
```

沒有測試框架（package.json 無 test script、無 jest/vitest）。

## 架構要點

### Auth 拆兩份檔（Edge ↔ Node）

NextAuth v5 規定 middleware 必須能跑在 Edge runtime，但 mysql2 driver 不能。所以 auth 設定刻意分兩個檔：

- `src/auth.config.ts` — Edge-safe，只放 providers 與 `authorized` callback；`middleware.ts` 用這份保護路由。
- `src/auth.ts` — Node-only，含 DrizzleAdapter、`signIn`/`jwt`/`session` callbacks、`events.signIn`。Server Components 與 Server Actions 從這份 import `auth`。

改 auth 邏輯時要先判斷新邏輯能不能在 Edge 跑（不能 import DB）；不行的話就只能放 `auth.ts`，不要動 `auth.config.ts`。

### Session 攜帶 employee 資料

走 `session.strategy: 'jwt'`。第一次 sign in 時 `jwt` callback 從 `employees` 表撈 `employeeId / role / departmentId / managerId / jobTitle` 寫進 token；之後 `session` callback 把它鋪到 `session.user`。型別擴充在 `src/types/next-auth.d.ts`。

意義：所有 server action / page 不需要再 query `employees`，直接從 `session.user.employeeId` 拿。但這也代表 employee 資料變動（換主管、換部門）不會即時反映到既有 session，要重新登入。

登入時若 email 不在 `employees` 表會被擋（`signIn` callback return false），所以人員必須先 seed 進 DB。

### 權限：requireSession / requireRole + 業務層歸屬檢查

`src/lib/auth-helpers.ts` 只做兩層通用檢查：登入、角色。**主管只能改自己部屬**這類業務權限不在這裡，每個 server action 自行 query `employees.managerId === session.user.employeeId` 驗證（範例見 `src/app/actions/kpi.ts` 的 `approveKpi`、`updateKpiItem`，以及 `evaluation.ts` 的 `submitManagerEvaluation`）。新增 server action 時記得補這層，否則任何 manager 都能改任何人。

### Server Actions = 寫入路徑

所有 mutation 都在 `src/app/actions/{kpi,evaluation,cycle}.ts`，標記 `'use server'`，結尾呼叫 `revalidatePath` 重整相關頁。讀取則用 `src/lib/queries.ts` 的共用 query（標 `'server-only'`，page 直接 `await` 呼叫）。不要在 client component 直接打 DB。

### Drizzle Schema 雙 ID 慣例

`src/db/schema.ts` 裡：

- **NextAuth tables**（`users / accounts / sessions / verification_tokens`）必須用 UUID `varchar(36)`，DrizzleAdapter 強制。
- **業務 tables**（`employees / cycles / kpi_items / evaluations / ...`）一律 `int autoincrement`。
- `employees.userId` → `users.id` 是兩邊的橋。`events.signIn` 會在登入時把 `users.id` 補進對應 `employees` row。

### Decimal 跨層轉型

`kpi_items.targetValue / midActual / yearActual` 在 MySQL 是 `DECIMAL(14,4)`，drizzle 回傳 `string`。送到 client 前要過 `queries.ts` 的 `normalizeKpiItem` 轉成 `number`，順便把 `null` 轉成 `undefined` 對齊 `src/lib/types.ts` 的型別。新增 decimal 欄位時記得同步改這支。

### Evaluation 狀態機

`evalStatusEnum`：`draft → pending_review → locked → self_submitted → manager_done → acknowledged`。轉換散在各 server action：

- `submitKpiForReview` → `pending_review`（同時驗權重總和 = 100）
- `approveKpi` → `locked`
- `submitSelfEvaluation` → `self_submitted`（驗 actual 欄位都填了）
- `submitManagerEvaluation` → `manager_done`（同時 upsert `interview_records`）
- `acknowledgeInterview` → `acknowledged`

`midyear` / `yearend` 兩階段共用同一筆 `evaluations`，靠不同的 `mid*` / `year*` 時間欄位區分。Phase 參數要顯式傳。

### 計分

`src/lib/score.ts`：量化採 `min(actual/target, 1) * weight`（上限 100%）；質化由 UI 收主管／員工評分後另算。最終分數採主管評分（README 有寫，code 裡看 page 怎麼組）。總分一律四捨五入取整（`finalScore` 內），再對照等第；grade A+/A/B/C/D 門檻在 `gradeFromScore`（A+ ≥90｜A 80-89｜B 70-79｜C 60-69｜D <60）。

### Path alias

`@/*` → `src/*`（見 `tsconfig.json`）。

### Next.js standalone build

`Dockerfile` 的 `runner` 階段只 copy `.next/standalone` + `.next/static` + `public`，所以 `next.config.ts` 必須保留 `output: 'standalone'`。拿掉會讓 production image 起不來。

## 部署：GitLab CI → AWS ECS Fargate

完整步驟見 `docs/DEPLOYMENT.md`。要點：

- **Dockerfile 多階段**：`runner`（standalone production app）與 `migrate`（含 `drizzle-kit` + source）是兩個獨立 target，build 出兩份 image 推 ECR。
- **CI 三階段**（`.gitlab-ci.yml`）：`build`（推兩份 image）→ `migrate`（手動觸發，`aws ecs run-task` 跑 `drizzle-kit migrate`）→ `deploy`（`update-service --force-new-deployment`）。**改 schema 一定要手動點 `db-migrate` job 才會生效**，否則 deploy 上去會炸。
- **Task definitions**：`infra/task-definition.app.json`（長駐 service）與 `infra/task-definition.migrate.json`（一次性）。Secrets 從 Secrets Manager / SSM Parameter Store 注入。
- **ALB health check** 走 `/api/health`，這支**不要查 DB**，否則 RDS 暫斷會把所有 task kill 光。
- Production 環境變數三個重點：`AUTH_TRUST_HOST=true`、`AUTH_URL=https://performance.icryobank.com`、不要設 `NEXTAUTH_URL`。

## 環境變數

`.env.example` 是樣板。`ALLOWED_EMAIL_DOMAINS` 預設只允許 `icryobank.com`；本機測試要加自己的 domain 並把 email 加進 `employees`（改 seed 或手動 insert）。
