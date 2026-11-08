import { pool } from '../db/pool';

export type AuditAction =
  | 'company.created'
  | 'company.updated'
  | 'company.suspended'
  | 'company.code.changed'
  | 'user.created'
  | 'user.updated'
  | 'user.activated'
  | 'user.deactivated'
  | 'user.deleted'
  | 'task.created'
  | 'task.updated'
  | 'task.deleted'
  | 'task.assigned'
  | 'task.unassigned'
  | 'assignment.updated'
  | 'report.created'
  | 'report.updated'
  | 'report.deleted'
  | 'reminder.created'
  | 'reminder.updated'
  | 'reminder.deleted';

export async function logAudit(params: {
  userId?: string | null;
  companyId?: string | null;
  action: AuditAction;
  resourceType?: string | null;
  resourceId?: string | null | any;
  details?: Record<string, unknown> | null;
}) {
  try {
    await pool.query(
      'INSERT INTO audit_logs (user_id, company_id, action, resource_type, resource_id, details) VALUES ($1, $2, $3, $4, $5, $6)',
      [
        params.userId ?? null,
        params.companyId ?? null,
        params.action,
        params.resourceType ?? null,
        params.resourceId ? String(params.resourceId) : null,
        params.details ? JSON.stringify(params.details) : null,
      ]
    );
  } catch (e) {
    console.error('Failed to write audit log:', e);
  }
}
