import dotenv from 'dotenv';
dotenv.config();
import { pool } from './pool';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const schema = `
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) NOT NULL UNIQUE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE','SUSPENDED','INACTIVE')) DEFAULT 'ACTIVE',
  accepting_members BOOLEAN NOT NULL DEFAULT true,
  timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Jakarta',
  settings JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS task_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status VARCHAR(20) NOT NULL CHECK (status IN ('TODO','IN_PROGRESS','COMPLETED')),
  progress INTEGER NOT NULL DEFAULT 0,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,
  company_id UUID REFERENCES companies(id) ON DELETE SET NULL,
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token VARCHAR(255) PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

const indexSchema = `
CREATE INDEX IF NOT EXISTS idx_tasks_company ON tasks(company_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_task ON task_assignments(task_id);
CREATE INDEX IF NOT EXISTS idx_task_assignments_user ON task_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_company ON reports(company_id);
CREATE INDEX IF NOT EXISTS idx_reminders_company ON reminders(company_id);
CREATE INDEX IF NOT EXISTS idx_audit_company ON audit_logs(company_id);
`;

async function main() {
  const hasUsers = await pool.query(`SELECT to_regclass('users') AS t`);
  if (!hasUsers.rows[0].t) {
    const sql = fs.readFileSync(path.join(process.cwd(), 'src/db/schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Fresh schema created from schema.sql.');
  }
  await pool.query('SET search_path TO public');
  await pool.query(schema);
  console.log('New tables created/verified.');

  // --- Migrate users table ---
  // Drop old CHECK constraint on role
  const roleConstraint = await pool.query(`
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'users'::regclass AND contype = 'c' AND conname LIKE '%role%'
  `);
  if (roleConstraint.rowCount && roleConstraint.rowCount > 0) {
    await pool.query(`ALTER TABLE users DROP CONSTRAINT "${roleConstraint.rows[0].conname}"`);
    console.log(`Dropped constraint: ${roleConstraint.rows[0].conname}`);
  }

  // Migrate legacy roles BEFORE adding new CHECK constraint
  const roleCheck = await pool.query(`
    SELECT DISTINCT role FROM users WHERE role IN ('OWNER','USER')
  `);
  if (roleCheck.rowCount && roleCheck.rowCount > 0) {
    await pool.query(`UPDATE users SET role='COMPANY_ADMIN' WHERE role='OWNER'`);
    await pool.query(`UPDATE users SET role='EMPLOYEE' WHERE role='USER'`);
    console.log('Migrated legacy roles: OWNER->COMPANY_ADMIN, USER->EMPLOYEE');
  }

  // Add new role CHECK constraint
  await pool.query(`ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('PLATFORM_OWNER','COMPANY_ADMIN','EMPLOYEE'))`);
  console.log('Updated users role constraint.');

  // Add company_id column if it doesn't exist
  const hasCompanyId = await pool.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_name='users' AND column_name='company_id'
  `);
  if (hasCompanyId.rowCount === 0) {
    await pool.query(`ALTER TABLE users ADD COLUMN company_id UUID REFERENCES companies(id) ON DELETE SET NULL`);
    console.log('Added company_id column to users.');
  }

  // Add is_active column if it doesn't exist
  const hasIsActive = await pool.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_name='users' AND column_name='is_active'
  `);
  if (hasIsActive.rowCount === 0) {
    await pool.query(`ALTER TABLE users ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true`);
    console.log('Added is_active column to users.');
  }

  // Ensure username column exists (backwards compat)
  const hasUsername = await pool.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_name='users' AND column_name='username'
  `);
  if (hasUsername.rowCount === 0) {
    await pool.query(`ALTER TABLE users ADD COLUMN username VARCHAR(120) UNIQUE`);
    await pool.query(`UPDATE users SET username = split_part(email, '@', 1) WHERE username IS NULL`);
    await pool.query(`ALTER TABLE users ALTER COLUMN username SET NOT NULL`);
    console.log('Added username column and backfilled from email.');
  }

  // --- Migrate tasks table ---
  const hasTaskCompany = await pool.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name='tasks' AND column_name='company_id'
  `);
  if (hasTaskCompany.rowCount === 0) {
    await pool.query(`ALTER TABLE tasks ADD COLUMN company_id UUID REFERENCES companies(id) ON DELETE CASCADE`);
    console.log('Added company_id column to tasks.');
  }
  const hasTaskUpdated = await pool.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name='tasks' AND column_name='updated_at'
  `);
  if (hasTaskUpdated.rowCount === 0) {
    await pool.query(`ALTER TABLE tasks ADD COLUMN updated_at TIMESTAMPTZ`);
    console.log('Added updated_at column to tasks.');
  }

  // --- Migrate reports table ---
  const hasReportCompany = await pool.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name='reports' AND column_name='company_id'
  `);
  if (hasReportCompany.rowCount === 0) {
    await pool.query(`ALTER TABLE reports ADD COLUMN company_id UUID REFERENCES companies(id) ON DELETE CASCADE`);
    console.log('Added company_id column to reports.');
  }
  // Ensure file columns exist (backwards compat)
  const hasFileColumns = await pool.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name='reports' AND column_name='file_name'
  `);
  if (hasFileColumns.rowCount === 0) {
    await pool.query(`ALTER TABLE reports ADD COLUMN file_name VARCHAR(255)`);
    await pool.query(`ALTER TABLE reports ADD COLUMN file_path VARCHAR(255)`);
    console.log('Added file_name and file_path columns to reports.');
  }

  // --- Migrate reminders table ---
  const hasReminderCompany = await pool.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name='reminders' AND column_name='company_id'
  `);
  if (hasReminderCompany.rowCount === 0) {
    await pool.query(`ALTER TABLE reminders ADD COLUMN company_id UUID REFERENCES companies(id) ON DELETE CASCADE`);
    console.log('Added company_id column to reminders.');
  }
  const hasReminderCreatedBy = await pool.query(`
    SELECT column_name FROM information_schema.columns WHERE table_name='reminders' AND column_name='created_by'
  `);
  if (hasReminderCreatedBy.rowCount === 0) {
    await pool.query(`ALTER TABLE reminders ADD COLUMN created_by UUID REFERENCES users(id) ON DELETE SET NULL`);
    console.log('Added created_by column to reminders.');
  }

  // --- Create indexes AFTER all columns are added ---
  await pool.query(indexSchema);
  console.log('Indexes created/verified.');

  // --- Create bootstrap company for existing users without one ---
  const usersWithoutCompany = await pool.query(
    `SELECT id FROM users WHERE company_id IS NULL AND role='COMPANY_ADMIN' LIMIT 1`
  );
  if (usersWithoutCompany.rowCount && usersWithoutCompany.rowCount > 0) {
    const code = 'INIT-' + crypto.randomBytes(4).toString('hex').toUpperCase();
    const result = await pool.query(
      'INSERT INTO companies (name, code, status, accepting_members) VALUES ($1, $2, $3, $4) RETURNING id',
      ['Initial Company', code, 'ACTIVE', false]
    );
    const newCompanyId = result.rows[0].id;
    await pool.query(
      'UPDATE users SET company_id=$1 WHERE company_id IS NULL AND role=$2',
      [newCompanyId, 'COMPANY_ADMIN']
    );
    console.log(`Created bootstrap company (code: ${code}).`);
  }

  // --- Seed ---
  // Check if there are no users at all — create bootstrap platform owner
  const userCount = await pool.query('SELECT COUNT(*)::int AS c FROM users');
  if (userCount.rows[0].c === 0) {
    const adminPass = process.env.SEED_ADMIN_PASSWORD || 'admin123';
    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
    const adminHash = await bcrypt.hash(adminPass, 12);
    const code = crypto.randomBytes(4).toString('hex').toUpperCase();
    const companyResult = await pool.query(
      'INSERT INTO companies (name, code, status, accepting_members) VALUES ($1, $2, $3, $4) RETURNING id',
      ['Acme Corp', code, 'ACTIVE', true]
    );
    await pool.query(
      'INSERT INTO users (name, username, email, password_hash, role, company_id) VALUES ($1, $2, $3, $4, $5, $6)',
      ['Platform Owner', 'admin', adminEmail, adminHash, 'PLATFORM_OWNER', companyResult.rows[0].id]
    );
    console.log(`Created bootstrap platform owner (email: ${adminEmail}, pass: ${adminPass}).`);
  }

  // Seed demo company + admin + employee if no employees exist
  const empCount = await pool.query('SELECT COUNT(*)::int AS c FROM users WHERE role=$1', ['EMPLOYEE']);
  if (empCount.rows[0].c === 0) {
    // Find an existing COMPANY_ADMIN to attach demo company
    const adminUser = await pool.query(
      'SELECT id, company_id FROM users WHERE role=$1 LIMIT 1', ['COMPANY_ADMIN']
    );
    let companyId: string;
    if (adminUser.rows.length > 0 && adminUser.rows[0].company_id) {
      companyId = adminUser.rows[0].company_id;
    } else {
      // Create a new demo company
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      const result = await pool.query(
        'INSERT INTO companies (name, code, status, accepting_members) VALUES ($1, $2, $3, $4) RETURNING id',
        ['Demo Company', code, 'ACTIVE', true]
      );
      companyId = result.rows[0].id;

      if (adminUser.rows.length > 0) {
        await pool.query('UPDATE users SET company_id=$1 WHERE id=$2', [companyId, adminUser.rows[0].id]);
      } else {
        // No admin at all — create one
        const adminHash = await bcrypt.hash('admin123', 12);
        await pool.query(
          'INSERT INTO users (name, username, email, password_hash, role, company_id) VALUES ($1, $2, $3, $4, $5, $6)',
          ['Admin Demo', 'admin_demo', 'admin@demo.com', adminHash, 'COMPANY_ADMIN', companyId]
        );
      }
      console.log(`Created demo company (code: ${code}) with admin.`);
    }

    // Create demo employee
    const empHash = await bcrypt.hash('employee123', 12);
    await pool.query(
      'INSERT INTO users (name, username, email, password_hash, role, company_id) VALUES ($1, $2, $3, $4, $5, $6)',
      ['John Doe', 'employee', 'employee@demo.com', empHash, 'EMPLOYEE', companyId]
    );

    // Create demo task
    const taskResult = await pool.query(
      'INSERT INTO tasks (title, description, deadline, status, priority, company_id, created_by) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
      ['buat web landing page', 'Kembangkan halaman web landing page untuk klien', '2025-12-31', 'IN_PROGRESS', 'HIGH', companyId, null]
    );
    const taskId = taskResult.rows[0].id;

    const empResult = await pool.query('SELECT id FROM users WHERE username=$1 AND company_id=$2', ['employee', companyId]);
    if (empResult.rowCount && empResult.rowCount > 0) {
      const empId = empResult.rows[0].id;
      await pool.query(
        'INSERT INTO task_assignments (task_id, user_id, status, progress) VALUES ($1, $2, $3, $4)',
        [taskId, empId, 'IN_PROGRESS', 50]
      );
    }
    console.log('Seeded demo employee with assigned task.');
  } else {
    console.log('Employees already exist; skipping seed.');
  }

  await pool.end();
}

main().catch((e) => { console.error(e); process.exit(1); });
