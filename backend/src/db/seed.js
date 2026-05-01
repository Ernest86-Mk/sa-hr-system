require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query } = require('./index');

async function seed() {
  console.log('Seeding database...');

  // Departments
  const depts = await query(`
    INSERT INTO departments (name, code) VALUES
      ('Engineering',           'ENG'),
      ('Human Resources',       'HR'),
      ('Finance',               'FIN'),
      ('Operations',            'OPS'),
      ('Health Safety Env',     'HSE'),
      ('Information Technology','IT'),
      ('Sales & Marketing',     'SAL')
    ON CONFLICT (code) DO NOTHING
    RETURNING id, code
  `);

  // Leave Types (BCEA)
  await query(`
    INSERT INTO leave_types (name, days_per_cycle, cycle_months, paid, bcea_reference, requires_cert) VALUES
      ('Annual Leave',          15,  12, true,  'BCEA s20',      false),
      ('Sick Leave',            30,  36, true,  'BCEA s22',      true),
      ('Family Responsibility',  3,  12, true,  'BCEA s27',      false),
      ('Maternity Leave',       120, 12, false, 'BCEA s25',      false),
      ('Paternity Leave',         3, 12, true,  'BCEA s25A',     false),
      ('Study Leave',             5, 12, true,  'Company Policy',false),
      ('Unpaid Leave',            0, 12, false, 'BCEA s20(9)',   false)
    ON CONFLICT DO NOTHING
  `);

  // Create Ernest Mukanga (Super Admin) and Martha Mukanga (HR Manager)
  const ernestHash = await bcrypt.hash('Ernest@HR2025!', 12);
  const marthaHash = await bcrypt.hash('Martha@HR2025!', 12);

  await query(`
    INSERT INTO users (email, password_hash, role, is_active) VALUES
      ('emukanga86@gmail.com', $1, 'super_admin', true),
      ('marthaaic@gmail.com',  $2, 'hr_manager',  true)
    ON CONFLICT (email) DO UPDATE
      SET password_hash = EXCLUDED.password_hash,
          role = EXCLUDED.role,
          is_active = EXCLUDED.is_active
  `, [ernestHash, marthaHash]);

  console.log('');
  console.log('=========================================');
  console.log('  SA HR System ready.');
  console.log('');
  console.log('  Super Admin:  emukanga86@gmail.com');
  console.log('  Password:     Ernest@HR2025!');
  console.log('');
  console.log('  HR Manager:   marthaaic@gmail.com');
  console.log('  Password:     Martha@HR2025!');
  console.log('=========================================');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
