import { Pool } from 'pg';
import dotenv from 'dotenv';
dotenv.config();

const isLocal = !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('localhost') || process.env.DATABASE_URL.includes('127.0.0.1');

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 10,
  connectionTimeoutMillis: 5000,
  idleTimeoutMillis: 10000,
  maxUses: 7500,
});

export async function query(text: string, params?: any[]) {
  const res = await pool.query(text, params);
  return res;
}
