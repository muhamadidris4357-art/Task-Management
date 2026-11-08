import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db/pool';
import { signToken } from '../utils/jwt';
import { logAudit } from '../utils/auditLog';
import { generateResetToken, consumeResetToken } from '../utils/passwordReset';
import { generateCompanyCode, validateCompanyCode } from '../utils/companyCode';
import { z } from 'zod';

const router = Router();

/* ---------- Register Company (new platform tenant) ---------- */
const registerCompanySchema = z.object({
  adminName: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(8),
  companyName: z.string().min(1).max(255),
});

router.post('/register-company', async (req, res) => {
  try {
    const parsed = registerCompanySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Data pendaftaran tidak valid.' });
    }
    const { adminName, email, password, companyName } = parsed.data;

    const hash = await bcrypt.hash(password, 12);
    const code = generateCompanyCode();

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const companyResult = await client.query(
        `INSERT INTO companies (name, code, status, accepting_members)
         VALUES ($1, $2, 'ACTIVE', true) RETURNING id, code`,
        [companyName, code]
      );
      const companyId = companyResult.rows[0].id;

      const username = email.split('@')[0];
      const userResult = await client.query(
        `INSERT INTO users (name, username, email, password_hash, role, company_id)
         VALUES ($1, $2, $3, $4, 'COMPANY_ADMIN', $5) RETURNING id`,
        [adminName, username, email, hash, companyId]
      );
      const userId = userResult.rows[0].id;

      await client.query('COMMIT');

      await logAudit({
        userId,
        companyId,
        action: 'company.created',
        resourceType: 'company',
        resourceId: companyId.toString(),
        details: { companyName, adminEmail: email },
      });

      const token = signToken({ id: userId, username, role: 'COMPANY_ADMIN', companyId });
      return res.status(201).json({
        user: { id: userId, name: adminName, username, email, role: 'COMPANY_ADMIN', createdAt: new Date().toISOString() },
        token,
        company: { id: companyId, name: companyName, code },
      });
    } catch (e: any) {
      await client.query('ROLLBACK');
      if (e?.code === '23505') {
        const msg = e.constraint_name?.includes('email') ? 'Email sudah terdaftar.'
                  : e.constraint_name?.includes('username') ? 'Username sudah terdaftar.'
                  : e.constraint_name?.includes('code') ? 'Kode perusahaan sudah digunakan.'
                  : 'Data sudah ada.';
        return res.status(409).json({ message: msg });
      }
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Terjadi kesalahan server.' });
  }
});

/* ---------- Register Employee (join via company code) ---------- */
const registerEmployeeSchema = z.object({
  companyCode: z.string().min(1),
  name: z.string().min(1).max(120),
  email: z.string().email(),
  password: z.string().min(8),
});

// Pre-check: validate company code and show company info
router.post('/validate-company-code', async (req, res) => {
  const { companyCode } = z.object({ companyCode: z.string().min(1) }).safeParse(req.body).data || {};
  if (!companyCode) return res.status(400).json({ message: 'Kode perusahaan wajib diisi.' });

  const { rows } = await pool.query(
    'SELECT id, name, status, accepting_members FROM companies WHERE code=$1',
    [companyCode.toUpperCase()]
  );

  if (rows.length === 0) {
    return res.status(404).json({ message: 'Kode perusahaan tidak ditemukan.' });
  }

  const c = rows[0];
  if (c.status !== 'ACTIVE') {
    return res.status(403).json({ message: 'Perusahaan tidak dapat dilihat.' });
  }
  if (!c.accepting_members) {
    return res.status(403).json({ message: 'Perusahaan tidak sedang menerima anggota baru.' });
  }

  return res.json({ companyId: c.id, companyName: c.name });
});

router.post('/register-employee', async (req, res) => {
  try {
    const parsed = registerEmployeeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Data pendaftaran tidak valid.' });
    }
    const { companyCode, name, email, password } = parsed.data;

    const codeCheck = await pool.query(
      'SELECT id, name, code FROM companies WHERE code=$1 AND status=$2 AND accepting_members=true',
      [companyCode.toUpperCase(), 'ACTIVE']
    );
    if (codeCheck.rowCount === 0) {
      return res.status(403).json({ message: 'Kode perusahaan tidak valid atau perusahaan tidak menerima anggota.' });
    }

    const companyId = codeCheck.rows[0].id;
    const companyName = codeCheck.rows[0].name;
    const companyCodeValue = codeCheck.rows[0].code;
    const hash = await bcrypt.hash(password, 12);
    const username = email.split('@')[0];

    let userId: string;
    try {
      const result = await pool.query(
        `INSERT INTO users (name, username, email, password_hash, role, company_id)
         VALUES ($1, $2, $3, $4, 'EMPLOYEE', $5) RETURNING id`,
        [name, username, email, hash, companyId]
      );
      userId = result.rows[0].id;
    } catch (e: any) {
      if (e?.code === '23505') {
        const msg = e.constraint_name?.includes('email') ? 'Email sudah terdaftar.'
                  : 'Username sudah terdaftar.';
        return res.status(409).json({ message: msg });
      }
      throw e;
    }

    await logAudit({
      userId,
      companyId,
      action: 'user.created',
      resourceType: 'user',
      resourceId: userId,
      details: { email, role: 'EMPLOYEE' },
    });

    const token = signToken({ id: userId, username, role: 'EMPLOYEE', companyId });
    return res.status(201).json({
      user: { id: userId, name, username, email, role: 'EMPLOYEE', createdAt: new Date().toISOString() },
      token,
      company: { id: companyId, name: companyName, code: companyCodeValue },
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Terjadi kesalaman server.' });
  }
});

/* ---------- Login ---------- */
const loginSchema = z.object({
  identifier: z.string().min(1),
  password: z.string().min(1),
});

router.post('/login', async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Username/Email dan password wajib diisi.' });
    }
    const { identifier, password } = parsed.data;

    const isEmail = identifier.includes('@');
    const query = isEmail
      ? `SELECT id, name, username, email, password_hash, role, company_id, is_active, created_at FROM users WHERE email=$1`
      : `SELECT id, name, username, email, password_hash, role, company_id, is_active, created_at FROM users WHERE username=$1`;
    const { rows } = await pool.query(query, [identifier]);

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Username/Email atau password salah.' });
    }
    const u = rows[0];
    if (!u.is_active) {
      return res.status(403).json({ message: 'Akun Anda tidak aktif. Hubungi admin.' });
    }

    const ok = await bcrypt.compare(password, u.password_hash);
    if (!ok) {
      return res.status(401).json({ message: 'Username/Email atau password salah.' });
    }

    const token = signToken({
      id: u.id,
      username: u.username,
      role: u.role,
      companyId: u.company_id,
    });

    // Fetch company info
    let company: { id: string; name: string; code?: string } | null = null;
    if (u.company_id) {
      const cResult = await pool.query('SELECT id, name, code FROM companies WHERE id=$1', [u.company_id]);
      if (cResult.rows.length > 0) {
        company = { id: cResult.rows[0].id, name: cResult.rows[0].name, code: cResult.rows[0].code };
      }
    }

    return res.json({
      user: { id: u.id, name: u.name, username: u.username, email: u.email, role: u.role, createdAt: u.created_at },
      token,
      company,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Terjadi kesalahan server.' });
  }
});

/* ---------- Logout ---------- */
router.post('/logout', (_req, res) => {
  return res.json({ message: 'Logout berhasil.' });
});

/* ---------- Forgot Password ---------- */
const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

router.post('/forgot-password', async (req, res) => {
  try {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Email wajib diisi.' });
    }
    const { email } = parsed.data;

    const { rows } = await pool.query('SELECT id FROM users WHERE email=$1 AND is_active=true', [email]);

    if (rows.length > 0) {
      const token = await generateResetToken(rows[0].id);
      // Token selalu dibuat tapi TIDAK dikembalikan ke klien (mencegah info disclosure)
      // Email service harus dikonfigurasi untuk mengirim link reset
      // Untuk pengembangan lokal, token disimpan di database tapi tidak diekspos
    }

    return res.json({ message: 'Jika email terdaftar, tautan reset telah dikirim.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Terjadi kesalahan server.' });
  }
});

/* ---------- Reset Password ---------- */
const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

router.post('/reset-password', async (req, res) => {
  try {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Token dan password baru wajib diisi.' });
    }
    const { token, password } = parsed.data;

    const userId = await consumeResetToken(token);
    if (!userId) {
      return res.status(400).json({ message: 'Token tidak valid atau kedaluwarsa.' });
    }

    const hash = await bcrypt.hash(password, 12);
    await pool.query('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, userId]);

    await logAudit({
      userId,
      action: 'user.updated',
      resourceType: 'user',
      resourceId: userId,
      details: { passwordReset: true },
    });

    return res.json({ message: 'Password berhasil direset.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Terjadi kesalahan server.' });
  }
});

export default router;
