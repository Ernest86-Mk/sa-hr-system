# SA Comprehensive HR System
## Full Stack Setup & Deployment Guide

---

## Stack Overview

| Layer      | Technology                        |
|------------|-----------------------------------|
| Frontend   | React 18 + Vite + React Router    |
| Backend    | Node.js + Express 4               |
| Database   | PostgreSQL 16                     |
| Auth       | JWT (JSON Web Tokens) + bcrypt    |
| Deploy     | Railway (recommended) or Docker   |

---

## Quick Start (Docker — Fastest)

### Prerequisites
- Docker Desktop installed: https://www.docker.com/products/docker-desktop/

### Run everything with one command:

```bash
# 1. Clone/unzip the project
cd sa-hr-system

# 2. Start all services (DB + API + Frontend)
docker compose up --build

# 3. Open in browser
open http://localhost:5173
```

That's it. Docker handles PostgreSQL, migrations, seeding, API, and frontend automatically.

---

## Local Development (Without Docker)

### Prerequisites
- Node.js 20+: https://nodejs.org
- PostgreSQL 16: https://www.postgresql.org/download/

### Step 1 — Create PostgreSQL Database

```sql
CREATE USER hr_user WITH PASSWORD 'hr_password';
CREATE DATABASE sa_hr_db OWNER hr_user;
GRANT ALL PRIVILEGES ON DATABASE sa_hr_db TO hr_user;
```

### Step 2 — Backend Setup

```bash
cd backend

# Copy and configure environment
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT_SECRET

# Install dependencies
npm install

# Run database migrations (creates all tables)
npm run migrate

# Seed with sample data
npm run seed

# Start development server
npm run dev
# API runs at http://localhost:4000
```

### Step 3 — Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
# App runs at http://localhost:5173
```

---

## Deploy to Railway (Recommended Production)

Railway is the recommended deployment target — free tier supports this stack.

### Step 1 — Create Railway account
https://railway.app (sign up with GitHub)

### Step 2 — Deploy Backend

```bash
cd backend

# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Create new project
railway new

# Add PostgreSQL database
railway add postgresql

# Set environment variables in Railway dashboard:
# JWT_SECRET = (generate: node -e "console.log(require('crypto').randomBytes(64).toString('hex'))")
# NODE_ENV = production
# FRONTEND_URL = https://your-frontend.vercel.app

# Deploy
railway up
```

After deploying, Railway gives you a URL like: `https://sa-hr-backend.up.railway.app`

### Step 3 — Deploy Frontend to Vercel

```bash
cd frontend

# Install Vercel CLI
npm install -g vercel

# Set API URL in .env
echo "VITE_API_URL=https://sa-hr-backend.up.railway.app/api" > .env.production

# Build and deploy
vercel --prod
```

---

## Demo Login Credentials

After seeding, use these to log in:

| Role        | Email                              | Password       |
|-------------|-------------------------------------|----------------|
| Super Admin | admin@company.co.za                | Admin@HR2025!  |
| HR Manager  | priya.naidoo@company.co.za         | Password123!   |
| Manager     | johan.vdberg@company.co.za         | Password123!   |
| Employee    | nomvula.dlamini@company.co.za      | Password123!   |
| Employee    | sipho.khumalo@company.co.za        | Password123!   |

---

## Role Permissions

| Feature               | Employee | Manager | HR Manager | Super Admin |
|-----------------------|----------|---------|------------|-------------|
| View own profile      | ✓        | ✓       | ✓          | ✓           |
| Submit leave request  | ✓        | ✓       | ✓          | ✓           |
| Approve/reject leave  | ✗        | ✗       | ✓          | ✓           |
| View all employees    | ✗        | ✗       | ✓          | ✓           |
| Add/edit employees    | ✗        | ✗       | ✓          | ✓           |
| Run payroll           | ✗        | ✗       | ✓          | ✓           |
| Disciplinary cases    | ✗        | ✗       | ✓          | ✓           |
| EEA reports           | ✗        | ✗       | ✓          | ✓           |
| All modules           | ✗        | ✗       | ✓          | ✓           |

---

## API Endpoints Reference

### Auth
```
POST /api/auth/login          Login
GET  /api/auth/me             Current user
PUT  /api/auth/change-password Change password
```

### Employees
```
GET  /api/employees           List (paginated, filterable)
GET  /api/employees/stats     EEA workforce stats
GET  /api/employees/:id       Single employee
POST /api/employees           Create employee
PUT  /api/employees/:id       Update employee
POST /api/employees/:id/terminate Terminate
```

### Payroll
```
GET  /api/payroll/runs        Payroll run history
POST /api/payroll/run         Run monthly payroll
GET  /api/payroll/calculate/:id  Preview payslip
GET  /api/payroll/payslips/:empId Employee payslips
```

### Leave
```
GET  /api/leave/types         BCEA leave types
GET  /api/leave/requests      Leave requests
POST /api/leave/requests      Submit leave request
PUT  /api/leave/requests/:id/decision  Approve/reject
GET  /api/leave/balances      Own leave balances
```

### Modules
```
GET  /api/dashboard           Dashboard summary
GET  /api/performance         Performance reviews
POST /api/performance         Create review
GET  /api/jobs                Job postings
POST /api/jobs                Create posting
GET  /api/disciplinary        Disciplinary cases
POST /api/disciplinary        Open case
GET  /api/training            Training programmes
GET  /api/equity/report       EEA2 workforce data
GET  /api/incidents           OHSA incident register
POST /api/incidents           Report incident
GET  /api/surveys             Engagement surveys
GET  /api/departments         Departments list
```

---

## Legal Compliance References

| Legislation                    | Coverage in System                    |
|-------------------------------|---------------------------------------|
| BCEA (Basic Conditions of Employment Act) | Leave entitlements, pay frequency |
| LRA (Labour Relations Act)    | Disciplinary process, CCMA tracking   |
| EEA (Employment Equity Act)   | Race/gender/disability workforce data  |
| OHSA (Act 85 of 1993)         | Incident register, IOL reporting       |
| PAYE (Income Tax Act)         | SARS 2024/25 tax tables, rebates       |
| UIF (UIF Act)                 | 1% employee + 1% employer contribution |
| SDL (Skills Development Levy Act) | 1% payroll levy, SETA tracking    |
| POPIA                         | Data stored in own PostgreSQL DB       |

---

## Security Notes for Production

1. **Change JWT_SECRET** — generate minimum 64 random bytes
2. **Change database password** — never use defaults in production
3. **Enable SSL** on PostgreSQL (automatic on Railway)
4. **Set CORS** to your actual frontend domain only
5. **Enable HTTPS** (automatic on Railway/Vercel)
6. **Regular backups** — Railway provides automated PostgreSQL backups

---

## Project Structure

```
sa-hr-system/
├── backend/
│   ├── src/
│   │   ├── controllers/     # Business logic
│   │   │   ├── auth.js      # JWT auth
│   │   │   ├── employees.js # Employee CRUD
│   │   │   ├── payroll.js   # SARS tax engine
│   │   │   └── leave.js     # BCEA leave logic
│   │   ├── routes/          # Express routes
│   │   ├── middleware/       # Auth + role checks
│   │   ├── db/
│   │   │   ├── index.js     # pg connection pool
│   │   │   ├── migrate.js   # All table schemas
│   │   │   └── seed.js      # Demo data
│   │   └── index.js         # Express app
│   ├── Dockerfile
│   ├── railway.toml
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── api/client.js    # Central API layer
│   │   ├── contexts/        # Auth context
│   │   ├── hooks/           # useApi data fetching
│   │   ├── components/      # Shared UI components
│   │   └── pages/           # All 11 HR modules
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
│
├── docker-compose.yml        # One-command local run
└── SETUP.md                  # This file
```
