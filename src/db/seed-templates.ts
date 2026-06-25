/**
 * 只灌入 KPI 範本（idempotent — 已存在的 title 會跳過）。
 * 用途：fresh DB / 想補範本但不想清掉其他業務資料時。
 *
 * 用法：npm run db:seed-templates
 */
import 'dotenv/config';
import mysql from 'mysql2/promise';
import * as mock from '../lib/mock-data';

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

  // 確保 connection 走 utf8mb4，避免 SELECT 中文變亂碼
  await conn.query('SET NAMES utf8mb4');

  const [rows] = await conn.execute<mysql.RowDataPacket[]>(
    'SELECT title FROM kpi_templates',
  );
  const existingTitles = new Set(rows.map((r) => r.title as string));

  const toInsert = mock.kpiTemplates.filter((t) => !existingTitles.has(t.title));

  if (toInsert.length === 0) {
    console.log('✅ 所有範本已存在，無須插入');
  } else {
    const values = toInsert.map((t) => [
      t.title,
      t.description,
      t.suggestedWeight,
      t.unit,
      t.category,
    ]);
    await conn.query(
      'INSERT INTO kpi_templates (title, description, suggested_weight, unit, category) VALUES ?',
      [values],
    );
    console.log(`✅ 已插入 ${toInsert.length} 筆範本：${toInsert.map((t) => t.title).join('、')}`);
  }

  if (existingTitles.size > 0) {
    console.log(`   （略過 ${existingTitles.size} 筆已存在：${[...existingTitles].join('、')}）`);
  }

  await conn.end();
}

main().catch((err) => {
  console.error('❌ Seed templates 失敗:', err);
  process.exit(1);
});
