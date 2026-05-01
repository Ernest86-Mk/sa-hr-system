require('dotenv').config();
const { query } = require('./index');

async function migrate() {
  console.log('🔄 Running migrations...');

  await query(`
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

    -- ─── USERS & AUTH ──────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS users (
      id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      email         VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      role          VARCHAR(50) NOT NULL DEFAULT 'employee'
                    CHECK (role IN ('super_admin','hr_admin','hr_manager','manager','employee')),
      employee_id   UUID,
      is_active     BOOLEAN DEFAULT true,
      last_login    TIMESTAMPTZ,
      created_at    TIMESTAMPTZ DEFAULT NOW(),
      updated_at    TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── DEPARTMENTS ───────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS departments (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name        VARCHAR(100) UNIQUE NOT NULL,
      code        VARCHAR(20) UNIQUE NOT NULL,
      manager_id  UUID,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── EMPLOYEES ─────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS employees (
      id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      employee_number   VARCHAR(20) UNIQUE NOT NULL,
      first_name        VARCHAR(100) NOT NULL,
      last_name         VARCHAR(100) NOT NULL,
      id_number         VARCHAR(13) UNIQUE,
      date_of_birth     DATE,
      gender            VARCHAR(20) CHECK (gender IN ('Male','Female','Non-binary','Prefer not to say')),
      race_group        VARCHAR(30) CHECK (race_group IN ('Black African','Coloured','Indian/Asian','White','Foreign National')),
      disability        BOOLEAN DEFAULT false,
      disability_desc   VARCHAR(255),
      email             VARCHAR(255) UNIQUE NOT NULL,
      phone             VARCHAR(20),
      address           TEXT,
      province          VARCHAR(50),
      department_id     UUID REFERENCES departments(id),
      job_title         VARCHAR(150) NOT NULL,
      job_level         VARCHAR(50),
      employment_type   VARCHAR(30) DEFAULT 'Permanent'
                        CHECK (employment_type IN ('Permanent','Fixed-Term','Part-Time','Casual','Intern')),
      start_date        DATE NOT NULL,
      end_date          DATE,
      status            VARCHAR(20) DEFAULT 'Active'
                        CHECK (status IN ('Active','Inactive','Suspended','Terminated','On Leave')),
      manager_id        UUID REFERENCES employees(id),
      basic_salary      NUMERIC(12,2) NOT NULL DEFAULT 0,
      pay_frequency     VARCHAR(20) DEFAULT 'Monthly',
      bank_name         VARCHAR(100),
      bank_account      VARCHAR(30),
      bank_branch_code  VARCHAR(10),
      tax_number        VARCHAR(20),
      uif_number        VARCHAR(20),
      created_at        TIMESTAMPTZ DEFAULT NOW(),
      updated_at        TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── LEAVE TYPES ───────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS leave_types (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name            VARCHAR(100) NOT NULL,
      days_per_cycle  NUMERIC(5,1) NOT NULL,
      cycle_months    INT DEFAULT 12,
      paid            BOOLEAN DEFAULT true,
      bcea_reference  VARCHAR(50),
      requires_cert   BOOLEAN DEFAULT false,
      active          BOOLEAN DEFAULT true
    );

    -- ─── LEAVE BALANCES ────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS leave_balances (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      employee_id     UUID REFERENCES employees(id) ON DELETE CASCADE,
      leave_type_id   UUID REFERENCES leave_types(id),
      balance_days    NUMERIC(5,1) DEFAULT 0,
      used_days       NUMERIC(5,1) DEFAULT 0,
      year            INT DEFAULT EXTRACT(YEAR FROM NOW()),
      UNIQUE(employee_id, leave_type_id, year)
    );

    -- ─── LEAVE REQUESTS ────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS leave_requests (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      employee_id     UUID REFERENCES employees(id) ON DELETE CASCADE,
      leave_type_id   UUID REFERENCES leave_types(id),
      from_date       DATE NOT NULL,
      to_date         DATE NOT NULL,
      days_requested  NUMERIC(5,1) NOT NULL,
      reason          TEXT,
      status          VARCHAR(20) DEFAULT 'Pending'
                      CHECK (status IN ('Pending','Approved','Rejected','Cancelled')),
      approved_by     UUID REFERENCES users(id),
      approved_at     TIMESTAMPTZ,
      rejection_reason TEXT,
      certificate_url TEXT,
      created_at      TIMESTAMPTZ DEFAULT NOW(),
      updated_at      TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── PAYROLL RUNS ──────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS payroll_runs (
      id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      period_month  INT NOT NULL,
      period_year   INT NOT NULL,
      status        VARCHAR(20) DEFAULT 'Draft'
                    CHECK (status IN ('Draft','Processing','Completed','Paid')),
      run_by        UUID REFERENCES users(id),
      run_at        TIMESTAMPTZ,
      paid_at       TIMESTAMPTZ,
      total_gross   NUMERIC(14,2) DEFAULT 0,
      total_paye    NUMERIC(14,2) DEFAULT 0,
      total_uif     NUMERIC(14,2) DEFAULT 0,
      total_sdl     NUMERIC(14,2) DEFAULT 0,
      total_net     NUMERIC(14,2) DEFAULT 0,
      created_at    TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(period_month, period_year)
    );

    -- ─── PAYSLIPS ──────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS payslips (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      payroll_run_id  UUID REFERENCES payroll_runs(id),
      employee_id     UUID REFERENCES employees(id),
      gross_salary    NUMERIC(12,2) NOT NULL,
      paye            NUMERIC(12,2) NOT NULL DEFAULT 0,
      uif_employee    NUMERIC(12,2) NOT NULL DEFAULT 0,
      uif_employer    NUMERIC(12,2) NOT NULL DEFAULT 0,
      sdl             NUMERIC(12,2) NOT NULL DEFAULT 0,
      other_deductions NUMERIC(12,2) DEFAULT 0,
      other_additions  NUMERIC(12,2) DEFAULT 0,
      net_pay         NUMERIC(12,2) NOT NULL,
      tax_year        VARCHAR(9),
      notes           TEXT,
      created_at      TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── PERFORMANCE REVIEWS ───────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS performance_reviews (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      employee_id     UUID REFERENCES employees(id) ON DELETE CASCADE,
      reviewer_id     UUID REFERENCES employees(id),
      review_period   VARCHAR(50),
      review_date     DATE,
      overall_rating  VARCHAR(30)
                      CHECK (overall_rating IN ('Exceptional','Exceeds Expectations','Meets Expectations','Developing','Unsatisfactory')),
      kpi_score       NUMERIC(5,2),
      comments        TEXT,
      employee_comments TEXT,
      pip_required    BOOLEAN DEFAULT false,
      status          VARCHAR(20) DEFAULT 'Draft'
                      CHECK (status IN ('Draft','Submitted','Acknowledged','Final')),
      created_at      TIMESTAMPTZ DEFAULT NOW(),
      updated_at      TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── RECRUITMENT ───────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS job_postings (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      title           VARCHAR(200) NOT NULL,
      department_id   UUID REFERENCES departments(id),
      location        VARCHAR(100),
      employment_type VARCHAR(30),
      salary_min      NUMERIC(12,2),
      salary_max      NUMERIC(12,2),
      description     TEXT,
      requirements    TEXT,
      ee_targeted     BOOLEAN DEFAULT false,
      ee_target_group VARCHAR(50),
      status          VARCHAR(20) DEFAULT 'Draft'
                      CHECK (status IN ('Draft','Active','Interviewing','Offer Stage','Filled','Cancelled')),
      posted_by       UUID REFERENCES users(id),
      posted_at       DATE,
      closing_date    DATE,
      created_at      TIMESTAMPTZ DEFAULT NOW(),
      updated_at      TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS job_applications (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      job_posting_id  UUID REFERENCES job_postings(id) ON DELETE CASCADE,
      applicant_name  VARCHAR(200) NOT NULL,
      email           VARCHAR(255) NOT NULL,
      phone           VARCHAR(20),
      cv_url          TEXT,
      race_group      VARCHAR(30),
      gender          VARCHAR(20),
      disability      BOOLEAN DEFAULT false,
      status          VARCHAR(30) DEFAULT 'Applied'
                      CHECK (status IN ('Applied','Screening','Interview','Assessment','Offer','Hired','Rejected','Withdrawn')),
      notes           TEXT,
      created_at      TIMESTAMPTZ DEFAULT NOW(),
      updated_at      TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── DISCIPLINARY ──────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS disciplinary_cases (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      employee_id     UUID REFERENCES employees(id) ON DELETE CASCADE,
      case_type       VARCHAR(30) NOT NULL
                      CHECK (case_type IN ('Misconduct','Poor Performance','Grievance','Incapacity')),
      charge          TEXT NOT NULL,
      severity        VARCHAR(20) CHECK (severity IN ('Minor','Moderate','Serious','Gross Misconduct')),
      lra_reference   VARCHAR(50),
      stage           VARCHAR(50) DEFAULT 'Charge Sheet Issued'
                      CHECK (stage IN ('Charge Sheet Issued','Notice of Hearing','Hearing Held','Finding Issued','Appeal','CCMA','Closed')),
      outcome         VARCHAR(100),
      sanction        VARCHAR(100),
      hearing_date    DATE,
      initiated_by    UUID REFERENCES users(id),
      notes           TEXT,
      created_at      TIMESTAMPTZ DEFAULT NOW(),
      updated_at      TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── TRAINING ──────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS training_programs (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      name            VARCHAR(200) NOT NULL,
      provider        VARCHAR(200),
      seta            VARCHAR(100),
      nqf_level       INT,
      us_code         VARCHAR(50),
      duration_days   INT,
      cost_per_head   NUMERIC(10,2),
      deadline        DATE,
      status          VARCHAR(20) DEFAULT 'Planned'
                      CHECK (status IN ('Planned','In Progress','Complete','Cancelled')),
      wsap_included   BOOLEAN DEFAULT true,
      created_at      TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS employee_training (
      id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      employee_id         UUID REFERENCES employees(id) ON DELETE CASCADE,
      training_program_id UUID REFERENCES training_programs(id),
      enrolled_date       DATE,
      completion_date     DATE,
      completion_pct      INT DEFAULT 0,
      certificate_url     TEXT,
      status              VARCHAR(20) DEFAULT 'Enrolled'
                          CHECK (status IN ('Enrolled','In Progress','Complete','Failed','Cancelled')),
      created_at          TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── INCIDENTS (OHSA) ──────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS safety_incidents (
      id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      incident_date   DATE NOT NULL,
      incident_type   VARCHAR(50)
                      CHECK (incident_type IN ('Near Miss','First Aid','Medical Treatment','Lost Time Injury','Fatality','Property Damage','Environmental')),
      location        VARCHAR(200),
      description     TEXT NOT NULL,
      severity        VARCHAR(20) CHECK (severity IN ('Low','Moderate','Serious','Critical','Fatal')),
      employees_involved TEXT,
      reported_by     UUID REFERENCES users(id),
      investigation_notes TEXT,
      corrective_action   TEXT,
      status          VARCHAR(20) DEFAULT 'Open'
                      CHECK (status IN ('Open','Under Investigation','Closed')),
      iol_reported    BOOLEAN DEFAULT false,
      created_at      TIMESTAMPTZ DEFAULT NOW(),
      updated_at      TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── ENGAGEMENT SURVEYS ────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS surveys (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      title       VARCHAR(200) NOT NULL,
      type        VARCHAR(50) DEFAULT 'Pulse'
                  CHECK (type IN ('Pulse','Annual','Exit','Onboarding','360')),
      status      VARCHAR(20) DEFAULT 'Draft'
                  CHECK (status IN ('Draft','Active','Closed')),
      start_date  DATE,
      end_date    DATE,
      created_by  UUID REFERENCES users(id),
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS survey_responses (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      survey_id   UUID REFERENCES surveys(id) ON DELETE CASCADE,
      employee_id UUID REFERENCES employees(id),
      nps_score   INT CHECK (nps_score BETWEEN 0 AND 10),
      responses   JSONB,
      submitted_at TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── AUDIT LOG ─────────────────────────────────────────────────────────
    CREATE TABLE IF NOT EXISTS audit_log (
      id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      user_id     UUID REFERENCES users(id),
      action      VARCHAR(100) NOT NULL,
      table_name  VARCHAR(100),
      record_id   UUID,
      old_values  JSONB,
      new_values  JSONB,
      ip_address  INET,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    -- ─── INDEXES ───────────────────────────────────────────────────────────
    CREATE INDEX IF NOT EXISTS idx_employees_dept    ON employees(department_id);
    CREATE INDEX IF NOT EXISTS idx_employees_status  ON employees(status);
    CREATE INDEX IF NOT EXISTS idx_leave_employee    ON leave_requests(employee_id);
    CREATE INDEX IF NOT EXISTS idx_leave_status      ON leave_requests(status);
    CREATE INDEX IF NOT EXISTS idx_payslips_employee ON payslips(employee_id);
    CREATE INDEX IF NOT EXISTS idx_disciplinary_emp  ON disciplinary_cases(employee_id);
    CREATE INDEX IF NOT EXISTS idx_audit_user        ON audit_log(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_created     ON audit_log(created_at);
  `);

  console.log('✅ Migrations complete.');
  process.exit(0);
}

migrate().catch(err => {
  console.error('❌ Migration failed:', err);
  process.exit(1);
});
