import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { pool } from '../db/pool';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { logAudit } from '../utils/auditLog';
import { z } from 'zod';

const router = Router();
router.use(authenticate);

const userUpdateSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  email: z.string().email().optional(),
  username: z.string().min(1).max(120).optional(),
  password: z.string().min(8).optional(),
  role: z.enum(['PLATFORM_OWNER','COMPANY_ADMIN','EMPLOYEE']).optional(),
});

function mapRow(r: any) {
  return {
    id: r.id,
    name: r.name,
    username: r.username,
    email: r.email,
    role: r.role,
    isActive: r.is_active,
    companyId: r.company_id,
    companyName: r.company_name,
    createdAt: r.created_at,
  };
}

/* ---------- List users ---------- */
router.get('/', async (req: AuthRequest, res) => {
  try {
    let query = `SELECT u.id, u.name, u.username, u.email, u.role, u.is_active, u.company_id, u.created_at, c.name AS company_name FROM users u LEFT JOIN companies c ON u.company_id=c.id`;
    let params: any[] = [];

    if (req.user!.role === 'PLATFORM_OWNER') {
      query += ` ORDER BY u.created_at DESC`;
    } else if (req.user!.role === 'COMPANY_ADMIN') {
      query += ` WHERE u.company_id=$1 ORDER BY u.created_at DESC`;
      params = [req.user!.companyId];
    } else {
      query += ` WHERE u.company_id=$1 AND u.role!='PLATFORM_OWNER' ORDER BY u.created_at DESC`;
      params = [req.user!.companyId];
    }

    const { rows } = await pool.query(query, params);
    return res.json(rows.map(mapRow));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat pengguna.' }); }
});

/* ---------- Get single user ---------- */
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.name, u.username, u.email, u.role, u.is_active, u.company_id, u.created_at, c.name AS company_name FROM users u LEFT JOIN companies c ON u.company_id=c.id WHERE u.id=$1`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    const user = rows[0];

    // Company isolation: non-owners can only see users in their company
    // Platform owner can see anyone
    // Employee can see teammates in same company, but not platform owner details
    if (req.user!.role !== 'PLATFORM_OWNER') {
      if (user.company_id !== req.user!.companyId) {
        return res.status(403).json({ message: 'Akses ditolak.' });
      }
      if (user.role === 'PLATFORM_OWNER') {
        return res.status(403).json({ message: 'Akses ditolak.' });
      }
    }

    return res.json(mapRow(user));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat pengguna.' }); }
});

/* ---------- Update user (own profile, or admin) ---------- */
router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const parsed = userUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data tidak valid.' });
    const d = parsed.data;

    const { rows: existingRows } = await pool.query(
      `SELECT id, company_id, role FROM users WHERE id=$1`,
      [req.params.id]
    );
    if (existingRows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    const target = existingRows[0];

    // Authorization
    if (req.user!.role === 'PLATFORM_OWNER') {
      // can update anyone, including role
    } else if (req.user!.role === 'COMPANY_ADMIN' && target.company_id === req.user!.companyId) {
      if (target.role === 'PLATFORM_OWNER') {
        return res.status(403).json({ message: 'Tidak dapat mengubah akun platform owner.' });
      }
      // Company admins cannot change roles
      if (d.role !== undefined) {
        return res.status(403).json({ message: 'Hanya platform owner yang dapat mengubah peran.' });
      }
    } else if (req.user!.role === 'EMPLOYEE' && target.id === req.user!.id) {
      // employees can only update their own basic info (not role/company)
      if (d.role !== undefined) {
        return res.status(403).json({ message: 'Tidak dapat mengubah peran.' });
      }
    } else {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    // Only platform owner can change role or company_id
    if (d.role !== undefined && req.user!.role !== 'PLATFORM_OWNER') {
      return res.status(403).json({ message: 'Hanya platform owner yang dapat mengubah peran.' });
    }

    const fields: string[] = [];
    const vals: any[] = [];
    let i = 1;
    if (d.name !== undefined) { fields.push(`name=$${i++}`); vals.push(d.name); }
    if (d.email !== undefined) { fields.push(`email=$${i++}`); vals.push(d.email); }
    if (d.username !== undefined) { fields.push(`username=$${i++}`); vals.push(d.username); }
    if (d.role !== undefined) { fields.push(`role=$${i++}`); vals.push(d.role); }
    if (d.password !== undefined) {
      const hash = await bcrypt.hash(d.password, 12);
      fields.push(`password_hash=$${i++}`); vals.push(hash);
      await logAudit({
        userId: req.user!.id,
        companyId: target.company_id,
        action: 'user.updated',
        resourceType: 'user',
        resourceId: req.params.id,
        details: { passwordChanged: true },
      });
    }
    if (fields.length === 0) return res.status(400).json({ message: 'Tidak ada data yang diubah.' });

    vals.push(req.params.id);
    const { rows } = await pool.query(
      `UPDATE users SET ${fields.join(',')} WHERE id=$${i} RETURNING id, name, username, email, role, is_active, company_id, created_at`,
      vals
    );

    await logAudit({
      userId: req.user!.id,
      companyId: target.company_id,
      action: 'user.updated',
      resourceType: 'user',
      resourceId: req.params.id,
      details: { fields: Object.keys(d).filter(k => k !== 'password') },
    });

    return res.json(mapRow(rows[0]));
  } catch (e: any) {
    if (e?.code === '23505') {
      const msg = e.constraint_name?.includes('username') ? 'Username sudah terdaftar.'
                : e.constraint_name?.includes('email') ? 'Email sudah terdaftar.'
                : 'Data sudah ada.';
      return res.status(409).json({ message: msg });
    }
    console.error(e);
    return res.status(500).json({ message: 'Gagal memperbarui pengguna.' });
  }
});

/* ---------- Deactivate user (admin only) ---------- */
router.put('/:id/deactivate', requireRole('PLATFORM_OWNER', 'COMPANY_ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { rows: existingRows } = await pool.query(
      `SELECT id, role, company_id FROM users WHERE id=$1`,
      [req.params.id]
    );
    if (existingRows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    const target = existingRows[0];

    // Cannot deactivate platform owner
    if (target.role === 'PLATFORM_OWNER') {
      return res.status(403).json({ message: 'Tidak dapat menonaktifkan akun platform owner.' });
    }

    // Company isolation: admin can only deactivate users in their company
    if (req.user!.role === 'COMPANY_ADMIN' && target.company_id !== req.user!.companyId) {
      return res.status(403).json({ message: 'Anda hanya dapat mengelola anggota perusahaan Anda.' });
    }

    await pool.query('UPDATE users SET is_active=false WHERE id=$1', [req.params.id]);

    await logAudit({
      userId: req.user!.id,
      companyId: target.company_id,
      action: 'user.deactivated',
      resourceType: 'user',
      resourceId: req.params.id,
    });

    return res.json({ message: 'Pengguna dinonaktifkan.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal menonaktifkan pengguna.' }); }
});

/* ---------- Reactivate user (admin only) ---------- */
router.put('/:id/activate', requireRole('PLATFORM_OWNER', 'COMPANY_ADMIN'), async (req: AuthRequest, res) => {
  try {
    const { rows: existingRows } = await pool.query(
      `SELECT id, role, company_id FROM users WHERE id=$1`,
      [req.params.id]
    );
    if (existingRows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    const target = existingRows[0];

    if (target.role === 'PLATFORM_OWNER') {
      return res.status(403).json({ message: 'Tidak dapat mengubah status platform owner.' });
    }

    if (req.user!.role === 'COMPANY_ADMIN' && target.company_id !== req.user!.companyId) {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    await pool.query('UPDATE users SET is_active=true WHERE id=$1', [req.params.id]);

    await logAudit({
      userId: req.user!.id,
      companyId: target.company_id,
      action: 'user.activated',
      resourceType: 'user',
      resourceId: req.params.id,
    });

    return res.json({ message: 'Pengguna Diaktifkan kembali.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal mengaktifkan pengguna.' }); }
});

/* ---------- Change password (own account) ---------- */
router.put('/:id/password', async (req: AuthRequest, res) => {
  try {
    const parsed = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Password saat ini dan password baru (min 8 karakter) wajib diisi.' });
    const { currentPassword, newPassword } = parsed.data;

    // Can only change own password (unless admin)
    if (req.user!.role === 'EMPLOYEE' && req.params.id !== req.user!.id) {
      return res.status(403).json({ message: 'Anda hanya dapat mengganti password sendiri.' });
    }

    const { rows } = await pool.query('SELECT password_hash FROM users WHERE id=$1', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });

    const ok = await bcrypt.compare(currentPassword, rows[0].password_hash);
    if (!ok) return res.status(400).json({ message: 'Password saat ini salah.' });

    const hash = await bcrypt.hash(newPassword, 12);
    await pool.query('UPDATE users SET password_hash=$1 WHERE id=$2', [hash, req.params.id]);

    await logAudit({
      userId: req.user!.id,
      action: 'user.updated',
      resourceType: 'user',
      resourceId: req.params.id,
      details: { passwordChanged: true },
    });

    return res.json({ message: 'Password berhasil diganti.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal mengganti password.' }); }
});

/* ---------- Delete user (admin only) ---------- */
router.delete('/:id', requireRole('PLATFORM_OWNER', 'COMPANY_ADMIN'), async (req: AuthRequest, res) => {
  try {
    if (req.params.id === req.user!.id) {
      return res.status(400).json({ message: 'Tidak dapat menghapus akun sendiri.' });
    }

    const { rows: existingRows } = await pool.query(
      `SELECT id, role, company_id FROM users WHERE id=$1`,
      [req.params.id]
    );
    if (existingRows.length === 0) return res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
    const target = existingRows[0];

    if (target.role === 'PLATFORM_OWNER') {
      return res.status(403).json({ message: 'Tidak dapat menghapus akun platform owner.' });
    }

    if (req.user!.role === 'COMPANY_ADMIN' && target.company_id !== req.user!.companyId) {
      return res.status(403).json({ message: 'Hanya dapat menghapus anggota perusahaan Anda.' });
    }

    await pool.query('DELETE FROM users WHERE id=$1', [req.params.id]);

    await logAudit({
      userId: req.user!.id,
      companyId: target.company_id,
      action: 'user.deleted',
      resourceType: 'user',
      resourceId: req.params.id,
    });

    return res.json({ message: 'Pengguna dihapus.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal menghapus pengguna.' }); }
});

export default router;
