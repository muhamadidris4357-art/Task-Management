import crypto from 'crypto';
import { pool } from '../db/pool';
import { logAudit } from './auditLog';

const RESET_TOKEN_EXPIRY_MINUTES = 30;

export async function generateResetToken(userId: string): Promise<string> {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + RESET_TOKEN_EXPIRY_MINUTES * 60 * 1000);

  await pool.query(
    'INSERT INTO password_reset_tokens (token, user_id, expires_at) VALUES ($1, $2, $3)',
    [token, userId, expiresAt]
  );

  return token;
}

export async function consumeResetToken(token: string): Promise<string | null> {
  const result = await pool.query(
    `SELECT user_id FROM password_reset_tokens
     WHERE token = $1 AND expires_at > NOW() AND used_at IS NULL`,
    [token]
  );

  if (result.rowCount === 0) return null;

  const userId = result.rows[0].user_id;

  await pool.query(
    'UPDATE password_reset_tokens SET used_at = NOW() WHERE token = $1',
    [token]
  );

  return userId;
}
