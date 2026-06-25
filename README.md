# icryo-performance

愛生育 (BIOLOVE) 期中/年終 KPI 績效評量系統

## 技術棧

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **NextAuth.js v5** + Google OAuth（限 @icryobank.com domain）
- **Drizzle ORM** + **MySQL 8**
- **Tailwind CSS** + Lucide React + Recharts

## 第一次啟動步驟

### 1. 安裝套件

```bash
npm install
```

### 2. 建立 Google OAuth Client

1. 進 [Google Cloud Console > Credentials](https://console.cloud.google.com/apis/credentials)
2. 建 OAuth 2.0 Client ID（Web application）
3. Authorized redirect URIs 加入：`http://localhost:3000/api/auth/callback/google`
4. 記下 Client ID 與 Client Secret

### 3. 設定環境變數

```bash
cp .env.example .env
# 編輯 .env：
# - DATABASE_URL（預設用 docker-compose 起的 MySQL 即可）
# - AUTH_SECRET（執行 `openssl rand -base64 32` 取得）
# - AUTH_GOOGLE_ID / AUTH_GOOGLE_SECRET（步驟 2 拿到的）
# - ALLOWED_EMAIL_DOMAINS（預設 icryobank.com，可逗號分隔多個）
```

### 4. 啟動 MySQL

```bash
docker-compose up -d
```

### 5. 建立資料表 + 灌入 mock 資料

```bash
npm run db:push   # 建表（直接同步 schema，不用 migration）
npm run db:seed   # 把 mock employees/cycles/kpi/evaluation 灌進 DB
```

> 之後 schema 有變動時可改用 `npm run db:generate` + `npm run db:migrate` 走正式 migration 流程。

### 6. 啟動 dev server

```bash
npm run dev
```

打開 http://localhost:3000 → 會自動導向 /login → 用 @icryobank.com 的 Google 帳號登入。

## 登入規則

- Email domain 必須在 `ALLOWED_EMAIL_DOMAINS` 內（預設 `icryobank.com`）
- Email 必須已存在於 `employees` 表（由 HR 預先建立 / seed 灌入）

> 想用個人 Gmail 測試？把 `ALLOWED_EMAIL_DOMAINS=icryobank.com,gmail.com` 然後手動把你的 email 加進 employees 表（或修改 seed.ts 加一筆）。

## 完整評量流程

| 階段 | 角色 | 頁面 | 動作 |
|---|---|---|---|
| 1 | 員工 | `/kpi/setup` | 建立今年度 KPI、權重 = 100% → 送主管核可 |
| 2 | 主管 | `/kpi/review` | 審視 KPI → 核可並鎖定 |
| 3 | 員工 | `/evaluation/self` | 填實際達成值（量化）/ 自評分數（質化）+ 自評評論 |
| 4 | 主管 | `/evaluation/manager` | 評分（質化）+ 寫面談記錄 → 提交 |
| 5 | 員工 | `/evaluation/acknowledge` | 看面談內容 → 點「已確認」 |
| 6 | HR / CEO | `/reports/company`、`/reports/department` | 看全公司／部門報表 |

## 計分

- **量化**：達成率 × 權重（上限 100%）
- **質化**：員工自評分數 × 權重 / 100 （員工） 或 主管評分 × 權重 / 100（主管）
- **最終分數**：採主管評分

## 常用指令

```bash
npm run dev              # 開發 server
npm run build            # 正式 build
npm run db:push          # 直接 sync schema（dev 用）
npm run db:generate      # 產生 migration
npm run db:migrate       # 執行 migration
npm run db:seed          # 重新灌 mock 資料（會清空既有資料）
npm run db:studio        # 開 Drizzle Studio GUI
```

## 目錄結構

```
src/
├── app/
│   ├── login/                       # /login
│   ├── dashboard/                   # /dashboard
│   ├── kpi/{setup,review}/          # 員工 KPI 設定 / 主管核可
│   ├── evaluation/{self,manager,acknowledge}/
│   ├── admin/{cycles,templates,employees}/   # HR
│   ├── reports/{company,department,personal}/
│   ├── actions/                     # Server Actions
│   │   ├── kpi.ts
│   │   ├── evaluation.ts
│   │   └── cycle.ts
│   └── api/auth/[...nextauth]/route.ts
├── components/                      # 共用 UI
├── db/
│   ├── schema.ts                    # Drizzle schema
│   ├── index.ts                     # DB client
│   ├── seed.ts                      # seed script
│   └── migrations/                  # 自動生成
├── lib/
│   ├── auth-helpers.ts              # requireSession / requireRole
│   ├── queries.ts                   # 共用 DB query
│   ├── score.ts                     # 計分邏輯
│   ├── types.ts                     # 共用型別
│   └── mock-data.ts                 # seed 來源
├── auth.ts                          # NextAuth 設定
├── middleware.ts                    # 保護路由
└── types/next-auth.d.ts             # 擴充 Session.user
```

## 後續工作

- [ ] icryo-hr 員工資料同步（cron 或 API）
- [ ] 通知（email / Slack 提醒主管核可、員工填寫）
- [ ] 部署設定（Dockerfile, AWS ECS, Secrets Manager）
- [ ] E2E 測試
- [ ] 多週期歷史趨勢報表
