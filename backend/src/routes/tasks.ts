import { Router } from 'express';
import { sanitizeHtml } from "./utils/sanitize";
import { pool } from '../db/pool';
import { authenticate, requireRole, AuthRequest } from '../middleware/auth';
import { logAudit } from '../utils/auditLog';
import { z } from 'zod';

const router = Router();
router.use(authenticate);

/* ---------- Company-scoped query helper ---------- */
function companyScope(req: AuthRequest) {
  // PLATFORM_OWNER bypasses company filter; all others are scoped
  if (req.user!.role === 'PLATFORM_OWNER') {
    return { where: '', params: [] as any[] };
  }
  return { where: 'WHERE t.company_id=$1', params: [req.user!.companyId!] as any[] };
}


function mapTaskRow(r: any) {
  return {
    id: r.id,
    title: r.title,
    description: r.description || '',
    deadline: r.deadline ? (r.deadline.toISOString ? r.deadline.toISOString().slice(0, 10) : r.deadline) : '',
    status: r.status,
    priority: r.priority,
    companyId: r.company_id,
    createdBy: r.created_by,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
    assignments: [] as any[],
  };
}

/* ---------- List tasks ---------- */
router.get('/', async (req: AuthRequest, res) => {
  try {
    const scope = companyScope(req);
    const { rows } = await pool.query(
      `SELECT t.* FROM tasks t ${scope.where} ORDER BY t.created_at DESC`,
      scope.params
    );
    return res.json({ data: rows.map(mapTaskRow), total: rows.length, page: 1, limit: 20 });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Gagal memuat tugas.' });
  }
});

/* ---------- Get single task ---------- */
router.get('/:id', async (req: AuthRequest, res) => {
  try {
    const scope = companyScope(req);
    const { rows } = await pool.query(
      `SELECT t.* FROM tasks t ${scope.where} AND t.id=$${scope.params.length + 1}`,
      [...scope.params, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });

    const task = mapTaskRow(rows[0]);

    // Fetch assignments
    const taResult = await pool.query(
      `SELECT ta.id, ta.user_id, ta.status, ta.progress, ta.assigned_at, ta.completed_at,
              u.name, u.email FROM task_assignments ta
       JOIN users u ON u.id = ta.user_id WHERE ta.task_id=$1`,
      [req.params.id]
    );
    task.assignments = taResult.rows.map(a => ({
      id: a.id,
      userId: a.user_id,
      name: a.name,
      email: a.email,
      status: a.status,
      progress: a.progress,
      assignedAt: a.assigned_at,
      completedAt: a.completed_at,
    }));

    return res.json(task);
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Gagal memuat tugas.' });
  }
});


const taskSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional().nullable(),
  deadline: z.string().optional().nullable(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).default('TODO'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
  assignedToAll: z.boolean().optional(),
  assignees: z.array(z.string()).optional(),
});

const assignmentSchema = z.object({
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional(),
  progress: z.number().min(0).max(100).optional(),
});

/* ---------- Create task (with assignment) ---------- */
router.post('/', requireRole('PLATFORM_OWNER', 'COMPANY_ADMIN'), async (req: AuthRequest, res) => {
  try {
    const parsed = taskSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Data tugas tidak valid.' });
    }
    const d = parsed.data;

    // Sanitize user input to prevent XSS
    const sanitizedTitle = sanitizeHtml(d.title);
    const sanitizedDescription = sanitizeHtml(d.description || '');
    const companyId = req.user!.companyId;

    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const { rows } = await client.query(
        `INSERT INTO tasks (title, description, deadline, status, priority, company_id, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [sanitizedTitle, sanitizedDescription, d.deadline || null, d.status, d.priority, companyId, req.user!.id]
      );
      const task = mapTaskRow(rows[0]);

      // Assignment logic
      let assigneeIds: string[] = [];

      if (d.assignedToAll) {
        // Assign to all active employees in company
        const empResult = await client.query(
          "SELECT id FROM users WHERE company_id=$1 AND role='EMPLOYEE' AND is_active=true",
          [companyId]
        );
        assigneeIds = empResult.rows.map(r => r.id);
      } else if (d.assignees && d.assignees.length > 0) {
        // Validate assignees belong to same company
        const validResult = await client.query(
          'SELECT id FROM users WHERE id=ANY($1) AND company_id=$2 AND is_active=true',
          [d.assignees, companyId]
        );
        assigneeIds = validResult.rows.map(r => r.id);
      }

      for (const uid of assigneeIds) {
        await client.query(
          `INSERT INTO task_assignments (task_id, user_id, status, progress) VALUES ($1, $2, 'TODO', 0)`,
          [task.id, uid]
        );
      }

      await client.query('COMMIT');

      await logAudit({
        userId: req.user!.id,
        companyId,
        action: 'task.created',
        resourceType: 'task',
        resourceId: task.id,
        details: { title: d.title, assigneeCount: assigneeIds.length },
      });

      const taResult = await pool.query(
        `SELECT ta.id, ta.user_id, ta.status, ta.progress, ta.assigned_at, ta.completed_at,
                u.name, u.email FROM task_assignments ta
           JOIN users u ON u.id = ta.user_id WHERE ta.task_id=$1`,
        [task.id]
      );
      task.assignments = taResult.rows.map(a => ({
        id: a.id, userId: a.user_id, name: a.name, email: a.email,
        status: a.status, progress: a.progress, assignedAt: a.assigned_at, completedAt: a.completed_at,
      }));

      return res.status(201).json(task);
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Gagal membuat tugas.' });
  }
});

/* ---------- Update task (admin/owner can change, employee only sees) ---------- */
router.put('/:id', async (req: AuthRequest, res) => {
  try {
    const scope = companyScope(req);
    const existing = await pool.query(
      `SELECT id, title, assigned_to FROM tasks t ${scope.where} AND t.id=$${scope.params.length + 1}`,
      [...scope.params, req.params.id]
    );
    if (existing.rows.length === 0) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });

    // Only admins/owner can update task fields
    if (req.user!.role !== 'PLATFORM_OWNER' && req.user!.role !== 'COMPANY_ADMIN') {
      return res.status(403).json({ message: 'Hanya admin yang dapat mengubah tugas.' });
    }

    const d = z.object({
      title: z.string().min(1).max(255).optional(),
      description: z.string().optional(),
      deadline: z.string().optional().nullable(),
      status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    }).safeParse(req.body);

    if (!d.success) return res.status(400).json({ message: 'Data tugas tidak valid.' });
    const fields: string[] = [];
    const vals: any[] = [];
    let i = 1;
    const v = d.data;
    const sanitizedTitle = v.title !== undefined ? sanitizeHtml(v.title) : undefined;
    const sanitizedDesc = v.description !== undefined ? sanitizeHtml(v.description) : undefined;
    if (sanitizedTitle !== undefined) { fields.push(`title=$${i++}`); vals.push(sanitizedTitle); }
    if (sanitizedDesc !== undefined) { fields.push(`description=$${i++}`); vals.push(sanitizedDesc); }
    if (v.deadline !== undefined) { fields.push(`deadline=$${i++}`); vals.push(v.deadline || null); }
    if (v.status !== undefined) { fields.push(`status=$${i++}`); vals.push(v.status); }
    if (v.priority !== undefined) { fields.push(`priority=$${i++}`); vals.push(v.priority); }
    if (fields.length === 0) return res.status(400).json({ message: 'Tidak ada data yang diubah.' });

    vals.push(req.params.id);
    const { rows } = await pool.query(
      `UPDATE tasks SET ${fields.join(',')}, updated_at=NOW() WHERE id=$${i} RETURNING *`,
      vals
    );

    await logAudit({
      userId: req.user!.id,
      companyId: req.user!.companyId,
      action: 'task.updated',
      resourceId: req.params.id,
      resourceType: 'task',
      details: { fields: Object.keys(v) },
    });

    return res.json(mapTaskRow(rows[0]));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memperbarui tugas.' }); }
});

/* ---------- Update personal assignment status/progress (employee) ---------- */
router.put('/:taskId/assignments/:assignmentId', async (req: AuthRequest, res) => {
  try {
    const parsed = assignmentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data tidak valid.' });
    const d = parsed.data;

    // Verify the assignment belongs to this user or user is admin
    const { rows } = await pool.query(
      `SELECT ta.*, t.company_id FROM task_assignments ta JOIN tasks t ON t.id=ta.task_id WHERE ta.id=$1`,
      [req.params.assignmentId]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Penugasan tidak ditemukan.' });

    const assignment = rows[0];
    const companyId = assignment.company_id;

    // Company isolation check
    if (req.user!.role === 'PLATFORM_OWNER') {
      // ok
    } else if (req.user!.companyId === companyId) {
      if (req.user!.role === 'EMPLOYEE' && assignment.user_id !== req.user!.id) {
        return res.status(403).json({ message: 'Anda tidak dapat mengubah penugasan orang lain.' });
      }
    } else {
      return res.status(403).json({ message: 'Akses ditolak.' });
    }

    const fields: string[] = [];
    const vals: any[] = [];
    let i = 1;
    if (d.status !== undefined) { fields.push(`status=$${i++}`); vals.push(d.status); }
    if (d.progress !== undefined) { fields.push(`progress=$${i++}`); vals.push(d.progress); }
    if (fields.length === 0) return res.status(400).json({ message: 'Tidak ada data yang diubah.' });
    if (d.status === 'COMPLETED') { fields.push(`completed_at=NOW()`); }

    vals.push(req.params.assignmentId);
    const result = await pool.query(
      `UPDATE task_assignments SET ${fields.join(',')}, updated_at=NOW() WHERE id=$${i} RETURNING *`,
      vals
    );

    await logAudit({
      userId: req.user!.id,
      companyId,
      action: 'assignment.updated',
      resourceType: 'task_assignment',
      resourceId: req.params.assignmentId,
      details: { ...d },
    });

    return res.json({
      id: result.rows[0].id,
      taskId: result.rows[0].task_id,
      userId: result.rows[0].user_id,
      status: result.rows[0].status,
      progress: result.rows[0].progress,
      assignedAt: result.rows[0].assigned_at,
      completedAt: result.rows[0].completed_at,
    });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memperbarui penugasan.' }); }
});

/* ---------- Reassign task (admin only) ---------- */
router.put('/:taskId/assignees', requireRole('PLATFORM_OWNER', 'COMPANY_ADMIN'), async (req: AuthRequest, res) => {
  try {
    const scope = companyScope(req);
    const taskCheck = await pool.query(
      `SELECT id FROM tasks t ${scope.where} AND t.id=$${scope.params.length + 1}`,
      [...scope.params, req.params.taskId]
    );
    if (taskCheck.rows.length === 0) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });

    const parsed = z.object({
      assignees: z.array(z.string()).optional().default([]),
      assignedToAll: z.boolean().optional().default(false),
    }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: 'Data tidak valid.' });
    const { assignees: assigneeIds, assignedToAll: all } = parsed.data;

    const companyId = req.user!.companyId;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Clear existing assignments
      await client.query('DELETE FROM task_assignments WHERE task_id=$1', [req.params.taskId]);

      let finalIds: string[] = [];
      if (all) {
        const empResult = await client.query(
          "SELECT id FROM users WHERE company_id=$1 AND role='EMPLOYEE' AND is_active=true",
          [companyId]
        );
        finalIds = empResult.rows.map(r => r.id);
      } else if (assigneeIds.length > 0) {
        const validResult = await client.query(
          'SELECT id FROM users WHERE id=ANY($1) AND company_id=$2 AND is_active=true',
          [assigneeIds, companyId]
        );
        finalIds = validResult.rows.map(r => r.id);
      }

      for (const uid of finalIds) {
        await client.query(
          `INSERT INTO task_assignments (task_id, user_id, status, progress) VALUES ($1, $2, 'TODO', 0)`,
          [req.params.taskId, uid]
        );
      }

      await client.query('COMMIT');

      await logAudit({
        userId: req.user!.id,
        companyId,
        action: 'task.assigned',
        resourceType: 'task',
        resourceId: req.params.taskId,
        details: { assigneeIds: finalIds, assignedToAll: all },
      });

      const taResult = await pool.query(
        `SELECT ta.id, ta.user_id, ta.status, ta.progress, ta.assigned_at, ta.completed_at,
                u.name, u.email FROM task_assignments ta
           JOIN users u ON u.id = ta.user_id WHERE ta.task_id=$1`,
        [req.params.taskId]
      );

      return res.json({
        message: 'Penugasan diperbarui.',
        assignments: taResult.rows.map(a => ({
          id: a.id, userId: a.user_id, name: a.name, email: a.email,
          status: a.status, progress: a.progress, assignedAt: a.assigned_at, completedAt: a.completed_at,
        })),
      });
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal mengubah penugasan.' }); }
});

/* ---------- Delete task (admin only) ---------- */
router.delete('/:id', requireRole('PLATFORM_OWNER', 'COMPANY_ADMIN'), async (req: AuthRequest, res) => {
  try {
    const companyId = req.user!.companyId;
    let result;
    if (req.user!.role === 'PLATFORM_OWNER') {
      result = await pool.query('DELETE FROM tasks WHERE id=$1 RETURNING *', [req.params.id]);
    } else {
      result = await pool.query('DELETE FROM tasks WHERE id=$1 AND company_id=$2 RETURNING *', [req.params.id, companyId]);
    }
    if (result.rowCount === 0) return res.status(404).json({ message: 'Tugas tidak ditemukan.' });

    await logAudit({
      userId: req.user!.id,
      companyId: companyId,
      action: 'task.deleted',
      resourceType: 'task',
      resourceId: req.params.id,
      details: { title: result.rows[0].title },
    });

    return res.json({ message: 'Tugas dihapus.' });
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal menghapus tugas.' }); }
});

/* ---------- Get current user's tasks (employee view) ---------- */
router.get('/mine/assignments', authenticate, async (req: AuthRequest, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT ta.id AS assignment_id, ta.status, ta.progress, ta.assigned_at, ta.completed_at, ta.updated_at,
              t.id AS task_id, t.title, t.description, t.deadline, t.status AS task_status, t.priority, t.created_at AS task_created_at,
              c.name AS company_name
       FROM task_assignments ta
       JOIN tasks t ON t.id = ta.task_id
       JOIN companies c ON c.id = t.company_id
       WHERE ta.user_id = $1 AND c.id = $2
       ORDER BY t.created_at DESC`,
      [req.user!.id, req.user!.companyId!]
    );
    return res.json(rows.map(r => ({
      id: r.assignment_id,
      taskId: r.task_id,
      title: r.title,
      description: r.description || '',
      deadline: r.deadline ? r.deadline.toISOString().slice(0, 10) : '',
      taskStatus: r.task_status,
      status: r.status,
      priority: r.priority,
      progress: r.progress,
      assignedAt: r.assigned_at,
      completedAt: r.completed_at,
      updatedAt: r.updated_at,
      companyName: r.company_name,
    })));
  } catch (e) { console.error(e); return res.status(500).json({ message: 'Gagal memuat tugas saya.' }); }
});

export default router;
