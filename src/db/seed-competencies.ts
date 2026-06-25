/**
 * Seed 工作職能行為指標 (competency_templates, 20 筆細項) 與 CARE 核心價值 (care_templates, 4 筆)。
 * Idempotent — 已存在的 name / code 會跳過。
 *
 * 用法：npx tsx src/db/seed-competencies.ts
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';

interface IndicatorData {
  name: string;
  category: string;
  categoryDefinition: string;
  displayOrder: number;
}

interface CareData {
  code: 'C' | 'A' | 'R' | 'E';
  name: string;
  definition: string;
  displayOrder: number;
}

const CATEGORIES: { name: string; definition: string; indicators: string[] }[] = [
  {
    name: '建立合作關係與團隊合作',
    definition:
      '發展並維護和諧且具策略性的合作關係，積極參與團隊互動，透過協調與合作共同推動目標達成。',
    indicators: [
      '與同事及合作夥伴建立互信並維持長期合作。',
      '尊重並整合多元觀點以促進共識。',
      '主動分享資訊與資源支援他人。',
      '積極參與決策並共同承擔成果。',
      '在合作過程中展現支援與正向態度。',
    ],
  },
  {
    name: '整合溝通與協調能力',
    definition:
      '能清楚、專業且有影響力地進行溝通，無論在組織內部或外部，皆能促進理解、協調需求與資源，並推動合作與目標達成。',
    indicators: [
      '清楚且結構化地傳達想法與需求。',
      '根據不同對象調整溝通方式以提升效果。',
      '積極傾聽並確認理解以避免誤解。',
      '促進跨部門與外部合作中的資訊共享與協調。',
      '在溝通與協調中兼顧各方利益並推動共識。',
    ],
  },
  {
    name: '以客戶為中心',
    definition: '理解並回應客戶需求，持續提供價值並提升滿意度。',
    indicators: [
      '主動洞察並理解客戶需求與期望。',
      '提供具體可行的解決方案以創造價值。',
      '及時回應並有效處理客戶問題。',
      '維護並深化長期合作關係。',
      '持續改善產品或服務以提升客戶體驗。',
    ],
  },
  {
    name: '問題及危機處理能力',
    definition:
      '在壓力與突發狀況下，能快速判斷問題核心，提出解決方案並妥善處理危機，以降低影響並維護組織運作。',
    indicators: [
      '能在短時間內釐清問題根源。',
      '在高壓環境下保持冷靜與理性。',
      '制定應變計畫並有效執行。',
      '協調相關資源解決危機。',
      '從事件中檢討並提出預防措施。',
    ],
  },
];

const indicators: IndicatorData[] = CATEGORIES.flatMap((cat, catIdx) =>
  cat.indicators.map((name, indIdx) => ({
    name,
    category: cat.name,
    categoryDefinition: cat.definition,
    displayOrder: (catIdx + 1) * 100 + indIdx + 1,
  })),
);

const careValues: CareData[] = [
  {
    code: 'C',
    name: 'Customer First（客戶至上）',
    definition: '以客戶需求為核心，幫助客戶成功就是我們的成功。',
    displayOrder: 1,
  },
  {
    code: 'A',
    name: 'Accountability（勇於當責）',
    definition: '主動承擔責任，說到做到，勇於面對挑戰並交出最好成果。',
    displayOrder: 2,
  },
  {
    code: 'R',
    name: 'Reliability through Integrity（誠信可靠）',
    definition: '堅守正直誠信，信守每一承諾，成為客戶與夥伴可靠的依靠。',
    displayOrder: 3,
  },
  {
    code: 'E',
    name: 'Excellence through Innovation（創新卓越）',
    definition: '勇於突破現狀，持續學習創新，追求卓越並引領未來發展。',
    displayOrder: 4,
  },
];

async function main() {
  const url = process.env.DATABASE_URL ?? '';
  const conn = url.startsWith('mysql://')
    ? await mysql.createConnection(url)
    : await mysql.createConnection({
        host: url || '127.0.0.1',
        port: 3306,
        user: process.env.DB_MASTER_USER,
        password: process.env.DB_MASTER_PASS,
        database: 'icryo_performance',
      });

  await conn.query('SET NAMES utf8mb4');

  // ---- competencies (20 indicators) ----
  const [compRows] = await conn.execute<mysql.RowDataPacket[]>(
    'SELECT name FROM competency_templates',
  );
  const existing = new Set(compRows.map((r) => r.name as string));
  const toInsert = indicators.filter((c) => !existing.has(c.name));

  if (toInsert.length > 0) {
    const values = toInsert.map((c) => [
      c.name,
      c.category,
      c.categoryDefinition,
      c.displayOrder,
    ]);
    await conn.query(
      'INSERT INTO competency_templates (name, category, category_definition, display_order) VALUES ?',
      [values],
    );
    console.log(`✅ 已插入 ${toInsert.length} 個工作職能行為指標`);
    for (const c of CATEGORIES) {
      const added = toInsert.filter((x) => x.category === c.name).length;
      if (added > 0) console.log(`   · ${c.name}: ${added} 項`);
    }
  } else {
    console.log('✅ 工作職能指標已存在，無須插入');
  }
  if (existing.size > 0) {
    console.log(`   （略過 ${existing.size} 筆已存在）`);
  }

  // ---- CARE ----
  const [careRows] = await conn.execute<mysql.RowDataPacket[]>(
    'SELECT code FROM care_templates',
  );
  const existingCodes = new Set(careRows.map((r) => r.code as string));
  const careToInsert = careValues.filter((c) => !existingCodes.has(c.code));

  if (careToInsert.length > 0) {
    const values = careToInsert.map((c) => [c.code, c.name, c.definition, c.displayOrder]);
    await conn.query(
      'INSERT INTO care_templates (code, name, definition, display_order) VALUES ?',
      [values],
    );
    console.log(`✅ 已插入 ${careToInsert.length} 個 CARE：${careToInsert.map((c) => c.code).join('、')}`);
  } else {
    console.log('✅ CARE 已存在，無須插入');
  }
  if (existingCodes.size > 0) {
    console.log(`   （略過 ${existingCodes.size} 筆已存在：${[...existingCodes].join('、')}）`);
  }

  await conn.end();
}

main().catch((err) => {
  console.error('❌ Seed competencies 失敗:', err);
  process.exit(1);
});
