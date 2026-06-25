import 'dotenv/config';
import mysql from 'mysql2/promise';
import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from './schema';

declare global {
  // eslint-disable-next-line no-var
  var __pool: mysql.Pool | undefined;
}

function createPool(): mysql.Pool {
  const url = process.env.DATABASE_URL ?? '';
  if (url.startsWith('mysql://')) {
    return mysql.createPool({ uri: url, connectionLimit: 10 });
  }
  // 支援 ECS task definition 拆開設定的格式：
  // DATABASE_URL = 裸 hostname，DB_MASTER_USER + DB_MASTER_PASS 另設
  // 用 connection options 而非 URI，避免 build time 因 env 為空而 ERR_INVALID_URL
  return mysql.createPool({
    host: url || '127.0.0.1',
    port: 3306,
    user: process.env.DB_MASTER_USER,
    password: process.env.DB_MASTER_PASS,
    database: 'icryo_performance',
    connectionLimit: 10,
  });
}

const pool = global.__pool ?? createPool();
if (process.env.NODE_ENV !== 'production') global.__pool = pool;

export const db = drizzle(pool, { schema, mode: 'default' });
export { schema };
