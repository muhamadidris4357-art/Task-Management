import { Router } from 'express';
import { sanitizeHtml } from "./utils/sanitize";
import { pool } from '../db/pool';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { logAudit } from '../utils/auditLog';
import { generateCompanyCode, validateCompanyCode } from '../utils/companyCode';
import { z } from 'zod';

const router = Router();
router.use(authenticate);

const updateCompanySchema = z.object({
  name: z.string().min(1).max(255).optional(),
  acceptingMembers: z.boolean().optional(),
  timezone: z.string().optional(),
});

/* ---------- Platform Owner: list all companies ---------- */
router.get('/', requireRole('PLATFORM_OWNER'), async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.*, 
        (SELECT COUNT(*) FROM users WHERE company_id=c.id AND role='EMPLOYEE') AS employee_count,
        (SELECT COUNT(*) FROM tasks WHERE company_id=c.id) AS task_count
      FROM companies c ORDER BY c.created_at DESC
    `);
    return res.json(rows.map(c => ({
      id: c.id,
      name: c.name,
      code: c.code,
      status: c.status,
      acceptingMembers: c.accepting_members,
      timezone: c.timezone,
      employeeCount: parseInt(c.employee_count),
      taskCount: parseInt(c.task_count),
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    })));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat perusahaan.' }); }
});

/* ---------- Platform Owner: get company detail ---------- */
router.get('/:id', requireRole('PLATFORM_OWNER'), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT c.*, 
        (SELECT COUNT(*) FROM users WHERE company_id=c.id) AS user_count,
        (SELECT COUNT(*) FROM tasks WHERE company_id=c.id) AS task_count,
        (SELECT COUNT(*) FROM reports WHERE company_id=c.id) AS report_count,
        (SELECT COUNT(*) FROM reminders WHERE company_id=c.id) AS reminder_count
      FROM companies c WHERE c.id=$1
    `, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Perusahaan tidak ditemukan.' });
    const c = rows[0];
    return res.json({
      id: c.id,
      name: c.name,
      code: c.code,
      status: c.status,
      acceptingMembers: c.accepting_members,
      timezone: c.timezone,
      settings: c.settings,
      stats: {
        userCount: parseInt(c.user_count),
        taskCount: parseInt(c.task_count),
        reportCount: parseInt(c.report_count),
        reminderCount: parseInt(c.reminder_count),
      },
      createdAt: c.created_at,
      updatedAt: c.updated_at,
    });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat perusahaan.' }); }
});

/* ---------- Update company (admin own company or platform owner) ---------- */
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const parsed = updateCompanySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data tidak valid.' });
    const d = parsed.data;

    // Authorization: platform owner can update any; company admin can only update own
    if (req.user!.role === 'PLATFORM_OWNER') {
      // allowed
    } else if (req.user!.role === 'COMPANY_ADMIN' && req.user!.companyId === req.params.id) {
      // allowed to update own company
    } else {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const fields: string[] = [];
    const vals: any[] = [];
    let i = 1;
    if (d.name !== undefined) { fields.push(`name=$${i++}`); vals.push(d.name); }
    if (d.acceptingMembers !== undefined) { fields.push(`accepting_members=$${i++}`); vals.push(d.acceptingMembers); }
    if (d.timezone !== undefined) { fields.push(`timezone=$${i++}`); vals.push(d.timezone); }
    fields.push(`updated_at=NOW()`);
    if (fields.length <= 1) return res.status(400).json({ message: 'Tidak ada data yang diubah.' });
    vals.push(req.params.id);

    await pool.query(`UPDATE companies SET ${fields.join(',')} WHERE id=$${i}`, vals);

    await logAudit({
      userId: req.user!.id,
      companyId: req.user!.companyId ?? (req.params.id as any),
      action: 'company.updated',
      resourceType: 'company',
      resourceId: req.params.id,
      details: { fields: Object.keys(d) },
    });

    return res.json({ message: 'Perusahaan diperbarui.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memperbarui perusahaan.' }); }
});

/* ---------- Platform Owner: change company status ---------- */
const statusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']),
});

router.put('/:id/status', requireRole('PLATFORM_OWNER'), async (req, res) => {
  try {
    const parsed = statusSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Status tidak valid.' });
    const { status } = parsed.data;

    const result = await pool.query('UPDATE companies SET status=$1 WHERE id=$2 RETURNING *', [status, req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ message: 'Perusahaan tidak ditemukan.' });

    await logAudit({
      userId: (req as AuthRequest).user!.id,
      companyId: req.params.id as any,
      action: 'company.suspended',
      resourceType: 'company',
      resourceId: req.params.id,
      details: { newStatus: status },
    });

    return res.json({ message: `Status perusahaan diubah menjadi ${status}.` });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal mengubah status.' }); }
});

/* ---------- Company Admin: change company code ---------- */
router.put('/:id/code', authenticate, async (req: AuthRequest, res) => {
  if (req.user!.role !== 'COMPANY_ADMIN' || req.user!.companyId !== req.params.id) {
    return res.status(403).json({ message: 'Hanya admin perusahaan yang dapat mengganti kode.' });
  }

  const { newCode } = z.object({ newCode: z.string().min(6).max(20) }).safeParse(req.body).data || {};
  if (!newCode) return res.status(400).json({ message: 'Kode baru wajib diisi.' });
  if (!validateCompanyCode(newCode)) {
    return res.status(400).json({ message: 'Format kode tidak valid (6-20 huruf/angka, uppercase).' });
  }

  try {
    const upper = newCode.toUpperCase();
    const existing = await pool.query('SELECT id FROM companies WHERE code=$1 AND id!=$2', [upper, req.params.id]);
    if ((existing.rowCount ?? 0) > 0) {
      return res.status(409).json({ message: 'Kode perusahaan sudah dipakai.' });
    }

    const oldCode = (await pool.query('SELECT code FROM companies WHERE id=$1', [req.params.id])).rows[0]?.code;
    await pool.query('UPDATE companies SET code=$1 WHERE id=$2', [upper, req.params.id]);

    await logAudit({
      userId: req.user!.id,
      companyId: req.params.id,
      action: 'company.code.changed',
      resourceType: 'company',
      resourceId: req.params.id,
      details: { oldCode, newCode: upper },
    });

    return res.json({ message: 'Kode perusahaan berhasil diganti.', newCode: upper });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal mengganti kode.' }); }
});

/* ---------- Company Admin: get own company detail ---------- */
router.get('/:id/members', authenticate, async (req: AuthRequest, res) => {
  const companyId = req.params.id as string;
  if (req.user!.role === 'PLATFORM_OWNER') {
    // platform owner can see any company's members
  } else if (req.user!.role === 'COMPANY_ADMIN' && req.user!.companyId === req.params.id) {
    // allowed
  } else {
    return res.status(403).json({ message: 'Akses ditolak.' });
  }

  try {
    const { rows } = await pool.query(
      'SELECT id, name, username, email, role, is_active, created_at FROM users WHERE company_id=$1 ORDER BY created_at DESC',
      [req.params.id]
    );
    return res.json(rows.map(u => ({
      id: u.id, name: u.name, username: u.username, email: u.email,
      role: u.role, isActive: u.is_active, createdAt: u.created_at,
    })));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat anggota.' }); }
});

export default router;
