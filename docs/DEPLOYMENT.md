# 部署到 AWS ECS

## 架構

```
Internet
   ↓
Route53 (performance.icryobank.com)
   ↓
ALB (HTTPS 443 → 80 internal) — TLS by ACM
   ↓
ECS Service (Fargate, 1+ tasks)
   ↓
RDS MySQL (private subnet)
```

- CI/CD：GitLab → ECR → ECS
- Secrets：AWS Secrets Manager

---

## 1. AWS 前置（你手動建）

### 1.1 ECR
```bash
aws ecr create-repository --repository-name icryo-performance
```

### 1.2 Secrets Manager（三筆）
```bash
aws secretsmanager create-secret --name icryo-performance/DATABASE_URL --secret-string 'mysql://<user>:<pwd>@<rds-host>:3306/icryo_performance'
aws secretsmanager create-secret --name icryo-performance/AUTH_SECRET --secret-string "$(openssl rand -base64 32)"
aws secretsmanager create-secret --name icryo-performance/AUTH_GOOGLE_SECRET --secret-string '<google-oauth-client-secret>'
```

### 1.3 IAM Roles

**`ecsTaskExecutionRole`** — ECS 用來拉 image / 讀 secret
- AWS Managed Policy: `AmazonECSTaskExecutionRolePolicy`
- 額外 inline policy：允許讀上面三筆 secret
  ```json
  {
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:*:*:secret:icryo-performance/*"
    }]
  }
  ```

**`ecsTaskRole-icryo-performance`** — container runtime 用（這個專案目前不需要 AWS API，可以留空 policy；之後若加 S3 之類再補）

### 1.4 RDS MySQL
- VPC 與 ECS 同一個
- Security Group：允許 ECS Service 的 SG 從 3306 進來
- 建 DB `icryo_performance`
- 把連線字串存進 Secrets Manager

### 1.5 ALB + Target Group
- Target Group type: **IP**（Fargate 要求）
- Protocol: HTTP, Port: 3000
- **Health check path: `/api/health`**
- Threshold: healthy 2 / unhealthy 3 / timeout 5s / interval 30s

### 1.6 Route53 + ACM
- ACM 證書（us-east-1 若用 CloudFront / 同 region 若直 ALB）：`performance.icryobank.com`
- ALB Listener 443：HTTPS，attach ACM 證書，forward to target group
- Route53 A record（alias）→ ALB

### 1.7 ECS Cluster + Service
```bash
# 建 cluster
aws ecs create-cluster --cluster-name icryo-cluster

# 註冊 task definition
# 先把 infra/task-definition.app.json 內的 ACCOUNT_ID / AWS_REGION 替換
aws ecs register-task-definition --cli-input-json file://infra/task-definition.app.json

# 註冊 migration task definition
aws ecs register-task-definition --cli-input-json file://infra/task-definition.migrate.json

# 建 service
aws ecs create-service \
  --cluster icryo-cluster \
  --service-name icryo-performance \
  --task-definition icryo-performance \
  --launch-type FARGATE \
  --desired-count 1 \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-aaa,subnet-bbb],securityGroups=[sg-xxxx],assignPublicIp=DISABLED}" \
  --load-balancers "targetGroupArn=arn:aws:elasticloadbalancing:...,containerName=app,containerPort=3000"
```

---

## 2. Google OAuth Production Redirect

到 [Google Cloud Console > Credentials](https://console.cloud.google.com/apis/credentials)，編輯 OAuth Client：
- Authorized redirect URIs 加 **`https://performance.icryobank.com/api/auth/callback/google`**

---

## 3. GitLab CI/CD Variables

GitLab → Project → Settings → CI/CD → Variables 設定：

| 變數 | 範例 | Protected | Masked |
|---|---|---|---|
| `AWS_ACCESS_KEY_ID` | `AKIA...` | ✓ | ✓ |
| `AWS_SECRET_ACCESS_KEY` | `xxx` | ✓ | ✓ |
| `AWS_DEFAULT_REGION` | `ap-east-2` | ✓ | |
| `ECR_REGISTRY` | `123456789.dkr.ecr.ap-northeast-1.amazonaws.com` | ✓ | |
| `ECR_REPO` | `icryo-performance` | ✓ | |
| `ECS_CLUSTER` | `icryo-cluster` | ✓ | |
| `ECS_SERVICE` | `icryo-performance` | ✓ | |
| `ECS_MIGRATE_TASK` | `icryo-performance-migrate` | ✓ | |
| `ECS_SUBNETS` | `subnet-aaa,subnet-bbb` | ✓ | |
| `ECS_SECURITY_GROUPS` | `sg-xxxxx` | ✓ | |

IAM user 給 GitLab 用，policy 至少含：
- `ecr:GetAuthorizationToken / BatchCheckLayer / Put* / Initiate* / Complete*`
- `ecs:UpdateService / RunTask / DescribeServices / DescribeTasks`
- `iam:PassRole`（for ECS task role）

---

## 4. 首次部署

1. push 到 main branch → 觸發 GitLab pipeline
2. `build` job 自動跑：build 兩份 image 並 push ECR
3. **首次** 手動執行 `db-migrate` job（建表）
4. `deploy` job 跑 `aws ecs update-service --force-new-deployment`
5. 等 `services-stable` 後訪問 `https://performance.icryobank.com`

---

## 5. 首次登入後加員工

ECS 內沒有自動 seed。第一個使用者要手動 insert 進 `employees` 表才能登入（auth.ts 的 signIn callback 會拒絕表中不存在的 email）。

用 RDS bastion / Session Manager 或臨時跑一次性 task：

```sql
INSERT INTO employees (name, email, job_title, role)
VALUES ('Fu Chang', 'fu.chang@icryobank.com', 'IT Manager', 'hr');
```

後續員工開通流程：
1. HR 接收新員工資訊
2. 在 RDS 加一筆 employees row（含 department / manager 關聯）
3. 員工首次點 Google 登入即可進入

> 未來會加 `/admin/employees` 的「新增員工」UI，這步驟可省。

---

## 6. 日常操作

| 動作 | 做法 |
|---|---|
| 更新 app code | push to `main` → 自動 build + deploy |
| 改 schema | (1) push to main 等 build 完 (2) 手動點 `db-migrate` job (3) deploy 才生效 |
| 看 log | CloudWatch Logs → `/ecs/icryo-performance` |
| 緊急 rollback | `aws ecs update-service --task-definition icryo-performance:N`（N = 上一版本號）|
| Scale | `aws ecs update-service --desired-count 2`（多 task）|
| 連 RDS | Session Manager / bastion，不要把 RDS 開到公網 |

---

## 7. 監控建議

- CloudWatch Alarm：ECS service CPU > 80% / Memory > 80%
- CloudWatch Alarm：ALB 5xx > 0
- CloudWatch Alarm：RDS CPU > 70% / FreeStorageSpace < 5GB
- AWS Budget：月預算上限通知

## 8. 注意事項

- **AUTH_TRUST_HOST** 必須 `true`，否則 ALB 轉發後 NextAuth 不會信任 host header
- **AUTH_URL** 必須是 production URL（不是 ALB DNS）
- **NEXTAUTH_URL** 只在 dev 用；production 設了會被忽略（但建議不設避免混淆）
- **Health check timeout**：不要查 DB，避免 RDS 暫斷時 ALB 把所有 task 殺光
