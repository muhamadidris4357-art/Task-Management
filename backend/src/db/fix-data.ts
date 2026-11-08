import { pool } from './pool';

async function main() {
  const companyId = '305aac46-d21b-43aa-b8f9-b5580f4f4a2c';
  await pool.query('UPDATE users SET company_id=$1 WHERE company_id IS NULL AND role=$2', [companyId, 'EMPLOYEE']);
  await pool.query('UPDATE tasks SET company_id=$1 WHERE company_id IS NULL', [companyId]);
  await pool.query('UPDATE tasks SET updated_at=created_at WHERE updated_at IS NULL');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_reports_company ON reports(company_id)');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_reminders_company ON reminders(company_id)');

  const users = await pool.query('SELECT id, username, role, company_id FROM users');
  console.log('users:', JSON.stringify(users.rows));
  const tasks = await pool.query('SELECT id, title, company_id, company_id IS NOT NULL as has_company FROM tasks');
  console.log('tasks:', JSON.stringify(tasks.rows));
  const cols = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name='reports' ORDER BY ordinal_position");
  console.log('reports cols:', cols.rows.map(r => r.column_name).join(', '));

  await pool.end();
}
main().catch(e => { console.error(e); process.exit(1); });
