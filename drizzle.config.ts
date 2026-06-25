import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

function buildDatabaseUrl(): string {
  const url = process.env.DATABASE_URL ?? '';
  if (url.startsWith('mysql://')) return url;
  const user = encodeURIComponent(process.env.DB_MASTER_USER ?? '');
  const pass = encodeURIComponent(process.env.DB_MASTER_PASS ?? '');
  return `mysql://${user}:${pass}@${url}:3306/icryo_performance`;
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'mysql',
  dbCredentials: {
    url: buildDatabaseUrl(),
  },
  verbose: true,
  strict: true,
});
