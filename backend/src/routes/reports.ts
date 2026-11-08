import { Router } from 'express';
import { sanitizeHtml } from "./utils/sanitize";
import { pool } from '../db/pool';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { logAudit } from '../utils/auditLog';
import { z } from 'zod';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
const upload = multer({ dest: 'uploads/' });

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
    content: r.content || '',
    deadline: r.deadline ? (r.deadline.toISOString ? r.deadline.toISOString().slice(0, 10) : r.deadline) : '',
    status: r.status,
    taskId: r.task_id || '',
    taskTitle: r.task_title || '',
    createdBy: r.created_by,
    createdAt: r.created_at,
    fileAttachment: r.file_name ? { name: r.file_name, url: '/api/reports/download/' + r.file_path } : null,
  };
}

const reportSchema = z.object({
  title: z.string().min(1),
  content: z.string().optional().default(''),
  deadline: z.string().optional().nullable(),
  status: z.enum(['DRAFT', 'SUBMITTED', 'APPROVED']).default('DRAFT'),
  taskId: z.string().optional().nullable(),
  taskTitle: z.string().optional().default(''),
});


/* ---------- List (company-scoped) ---------- */
router.get('/', async (req: AuthRequest, res) => {
  try {
    const f = companyFilter(req);
    const { rows } = await pool.query(
      `SELECT * FROM reports ${f.where} ORDER BY created_at DESC`,
      f.params
    );
    return res.json(rows.map(mapRow));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat laporan.' }); }
});

/* ---------- Get single (company-scoped) ---------- */
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const f = companyFilter(req);
    const { rows } = await pool.query(
      `SELECT * FROM reports ${f.where} AND id=$${f.params.length + 1}`,
      [...f.params, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });
    return res.json(mapRow(rows[0]));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat laporan.' }); }
});

/* ---------- Create (with file upload) ---------- */
router.post('/', upload.single('file'), async (req: AuthRequest, res) => {
  try {
    const parsed = reportSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data laporan tidak valid.' });
    const d = parsed.data;
    const companyId = req.user!.companyId;
    const sanitizedTitle = sanitizeHtml(d.title);
    const sanitizedContent = sanitizeHtml(d.content || '');
    const sanitizedTaskTitle = sanitizeHtml(d.taskTitle || '');

    let file_name: string | null = null;
    let file_path: string | null = null;

    if (req.file) {
      // File Upload Security: Allowlist extension + MIME type validation
      const allowedExtensions = ['.pdf', '.png', '.jpg', '.jpeg', '.gif', '.doc', '.docx', '.txt'];
      const allowedMimeTypes = [
        'application/pdf', 'image/png', 'image/jpeg', 'image/gif',
        'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'text/plain'
      ];
      const ext = path.extname(req.file.originalname).toLowerCase();
      const mimeType = req.file.mimetype || '';

      if (!allowedExtensions.includes(ext)) {
        return res.status(400).json({ message: 'Jenis file tidak diizinkan. Hanya PDF, PNG, JPG, GIF, DOC, DOCX, TXT.' });
      }
      if (!allowedMimeTypes.includes(mimeType) && mimeType !== '') {
        return res.status(400).json({ message: 'Tipe MIME file tidak diizinkan.' });
      }

      const storedName = `${crypto.randomUUID()}${ext}`;
      const destPath = path.join(process.cwd(), 'uploads', storedName);
      fs.writeFileSync(destPath, req.file.buffer);
      file_name = req.file.originalname;
      file_path = storedName;
    }

    const { rows } = await pool.query(
      `INSERT INTO reports (title, content, deadline, status, task_id, task_title, file_name, file_path, company_id, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [sanitizedTitle, sanitizedContent, d.deadline || null, d.status, d.taskId || null, sanitizedTaskTitle, file_name, file_path, companyId, req.user!.id]
    );

    await logAudit({
      userId: req.user!.id,
      companyId,
      action: 'report.created',
      resourceType: 'report',
      resourceId: rows[0].id,
      details: { title: d.title, hasFile: !!req.file },
    });

    return res.status(201).json(mapRow(rows[0]));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal membuat laporan.' }); }
});

/* ---------- Update ---------- */
router.put('/:id', upload.single('file'), async (req: AuthRequest, res) => {
  try {
    const f = companyFilter(req);
    // Verify ownership within company
    const existing = await pool.query(
      `SELECT * FROM reports ${f.where} AND id=$${f.params.length + 1}`,
      [...f.params, req.params.id]
    );
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });

    // Employees can only edit their own reports; admins can edit any in company
    if (req.user!.role === 'EMPLOYEE' && existing.rows[0].created_by !== req.user!.id) {
      return res.status(403).json({ message: 'Anda tidak dapat mengedit laporan ini.' });
    }

    const parsed = reportSchema.partial().safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data laporan tidak valid.' });
    const d = parsed.data;

    const fields: string[] = [];
    const vals: any[] = [];
    let i = 1;

    if (d.title !== undefined) { fields.push(`title=$${i++}`); vals.push(sanitizeHtml(d.title)); }
    if (d.content !== undefined) { fields.push(`content=$${i++}`); vals.push(sanitizeHtml(d.content || '')); }
    if (d.deadline !== undefined) { fields.push(`deadline=$${i++}`); vals.push(d.deadline || null); }
    if (d.status !== undefined) { fields.push(`status=$${i++}`); vals.push(d.status); }
    if (d.taskId !== undefined) { fields.push(`task_id=$${i++}`); vals.push(d.taskId || null); }
    if (d.taskTitle !== undefined) { fields.push(`task_title=$${i++}`); vals.push(sanitizeHtml(d.taskTitle || '')); }

    // Handle new file upload
    if (req.file) {
      const oldFilePath = existing.rows[0].file_path;
      if (oldFilePath) {
        const oldDest = path.join(process.cwd(), 'uploads', oldFilePath);
        if (fs.existsSync(oldDest)) fs.unlinkSync(oldDest);
      }

      const ext = path.extname(req.file.originalname);
      const storedName = `${crypto.randomUUID()}${ext}`;
      const destPath = path.join(process.cwd(), 'uploads', storedName);
      fs.writeFileSync(destPath, req.file.buffer);
      fields.push(`file_name=$${i++}`); vals.push(req.file.originalname);
      fields.push(`file_path=$${i++}`); vals.push(storedName);
    }

    if (fields.length === 0) return res.status(400).json({ message: 'Tidak ada data yang diubah.' });

    vals.push(req.params.id);
    const { rows } = await pool.query(
      `UPDATE reports SET ${fields.join(',')} WHERE id=$${i} RETURNING *`,
      vals
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });

    await logAudit({
      userId: req.user!.id,
      companyId: req.user!.companyId,
      action: 'report.updated',
      resourceType: 'report',
      resourceId: req.params.id,
      details: { hasFile: !!req.file },
    });

    return res.json(mapRow(rows[0]));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memperbarui laporan.' }); }
});

/* ---------- Delete ---------- */
router.delete('/:id', async (req: AuthRequest, res) => {
  try {
    const f = companyFilter(req);
    const existing = await pool.query(
      `SELECT file_path FROM reports ${f.where} AND id=$${f.params.length + 1}`,
      [...f.params, req.params.id]
    );
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Laporan tidak ditemukan.' });

    // Employees can only delete their own reports
    if (req.user!.role === 'EMPLOYEE') {
      const ownerCheck = await pool.query('SELECT created_by FROM reports WHERE id=$1', [req.params.id]);
      if (ownerCheck.rows[0].created_by !== req.user!.id) {
        return res.status(403).json({ message: 'Anda tidak dapat menghapus laporan ini.' });
      }
    }

    const filePath = existing.rows[0].file_path;
    if (filePath) {
      const fullPath = path.join(process.cwd(), 'uploads', filePath);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    }

    await pool.query('DELETE FROM reports WHERE id=$1', [req.params.id]);

    await logAudit({
      userId: req.user!.id,
      companyId: req.user!.companyId ?? f.params[0],
      action: 'report.deleted',
      resourceType: 'report',
      resourceId: req.params.id,
    });

    return res.json({ message: 'Laporan dihapus.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal menghapus laporan.' }); }
});

export default router;
