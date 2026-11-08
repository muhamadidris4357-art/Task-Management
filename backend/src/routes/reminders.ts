import { Router } from 'express';
import { sanitizeHtml } from "./utils/sanitize";
import { pool } from '../db/pool';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { logAudit } from '../utils/auditLog';
import { z } from 'zod';

const router = Router();
router.use(authenticate);

function companyFilter(req: AuthRequest) {
  if (req.user!.role === 'PLATFORM_OWNER') {
    return { where: '', params: [] as any[] };
  }
  return { where: 'WHERE company_id=$1', params: [req.user!.companyId!] as any[] };
}

function mapRow(r: any) {
  return {
    id: r.id,
    title: r.title,
    message: r.message || '',
    remindAt: r.remind_at ? (r.remind_at.toISOString ? r.remind_at.toISOString() : r.remind_at) : '',
    isRead: r.is_read || false,
    status: r.status || 'PENDING',
    taskTitle: r.task_title || '',
    createdAt: r.created_at,
  };
}

const reminderSchema = z.object({
  title: z.string().min(1),
  message: z.string().optional().default(''),
  remindAt: z.string(),
  isRead: z.boolean().optional().default(false),
  status: z.enum(['PENDING', 'DONE']).optional().default('PENDING'),
  taskTitle: z.string().optional().default(''),
});


/* ---------- List (company-scoped) ---------- */
router.get('/', async (req: AuthRequest, res) => {
  try {
    const f = companyFilter(req);
    const { rows } = await pool.query(
      `SELECT * FROM reminders ${f.where} ORDER BY remind_at ASC`,
      f.params
    );
    return res.json(rows.map(mapRow));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat pengingat.' }); }
});

/* ---------- Get single (company-scoped) ---------- */
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const f = companyFilter(req);
    const { rows } = await pool.query(
      `SELECT * FROM reminders ${f.where} AND id=$${f.params.length + 1}`,
      [...f.params, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Pengingat tidak ditemukan.' });
    return res.json(mapRow(rows[0]));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat pengingat.' }); }
});

/* ---------- Create ---------- */
router.post('/', async (req: AuthRequest, res) => {
  try {
    const parsed = reminderSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data pengingat tidak valid.' });
    const d = parsed.data;
    const companyId = req.user!.companyId;
    const sanitizedTitle = sanitizeHtml(d.title);
    const sanitizedMessage = sanitizeHtml(d.message || '');
    const sanitizedTaskTitle = sanitizeHtml(d.taskTitle || '');

    const { rows } = await pool.query(
      `INSERT INTO reminders (title, message, remind_at, is_read, status, task_title, company_id, created_by)
       VALUES ($1, $2, $3::timestamptz, $4, $5, $6, $7, $8) RETURNING *`,
      [sanitizedTitle, sanitizedMessage, d.remindAt, d.isRead, d.status, sanitizedTaskTitle, companyId, req.user!.id]
    );

    await logAudit({
      userId: req.user!.id,
      companyId,
      action: 'reminder.created',
      resourceType: 'reminder',
      resourceId: rows[0].id,
      details: { title: d.title },
    });

    return res.status(201).json(mapRow(rows[0]));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal membuat pengingat.' }); }
});

/* ---------- Update ---------- */
router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const parsed = reminderSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data pengingat tidak valid.' });
    const d = parsed.data;

    const fields: string[] = [];
    const vals: any[] = [];
    let i = 1;
    if (d.title !== undefined) { fields.push(`title=$${i++}`); vals.push(sanitizeHtml(d.title)); }
    if (d.message !== undefined) { fields.push(`message=$${i++}`); vals.push(sanitizeHtml(d.message || '')); }
    if (d.remindAt !== undefined) { fields.push(`remind_at=$${i++}::timestamptz`); vals.push(d.remindAt); }
    if (d.isRead !== undefined) { fields.push(`is_read=$${i++}`); vals.push(d.isRead); }
    if (d.status !== undefined) { fields.push(`status=$${i++}`); vals.push(d.status); }
    if (d.taskTitle !== undefined) { fields.push(`task_title=$${i++}`); vals.push(sanitizeHtml(d.taskTitle || '')); }
    if (fields.length === 0) return res.status(400).json({ message: 'Tidak ada data yang diubah.' });

    const companyId = req.user!.companyId;
    let result;
    if (req.user!.role === 'PLATFORM_OWNER') {
      result = await pool.query(
        `UPDATE reminders SET ${fields.join(',')} WHERE id=$${i} RETURNING *`,
        [...vals, req.params.id]
      );
    } else {
      result = await pool.query(
        `UPDATE reminders SET ${fields.join(',')} WHERE id=$${i} AND company_id=$${i + 1} RETURNING *`,
        [...vals, req.params.id, companyId]
      );
    }
    if (result.rows.length === 0) return res.status(404).json({ message: 'Pengingat tidak ditemukan.' });

    await logAudit({
      userId: req.user!.id,
      companyId,
      action: 'reminder.updated',
      resourceType: 'reminder',
      resourceId: req.params.id,
    });

    return res.json(mapRow(result.rows[0]));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memperbarui pengingat.' }); }
});

/* ---------- Delete ---------- */
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const companyId = req.user!.companyId;
    let result;
    if (req.user!.role === 'PLATFORM_OWNER') {
      result = await pool.query('DELETE FROM reminders WHERE id=$1 RETURNING id', [req.params.id]);
    } else {
      result = await pool.query('DELETE FROM reminders WHERE id=$1 AND company_id=$2 RETURNING id', [req.params.id, companyId]);
    }
    if (result.rowCount === 0) return res.status(404).json({ message: 'Pengingat tidak ditemukan.' });

    await logAudit({
      userId: req.user!.id,
      companyId,
      action: 'reminder.deleted',
      resourceType: 'reminder',
      resourceId: req.params.id,
    });

    return res.json({ message: 'Pengingat dihapus.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal menghapus pengingat.' }); }
});

export default router;
