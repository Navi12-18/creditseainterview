# Loan Management System (LMS)

A full-stack lending platform where borrowers apply for loans and internal executives manage those loans through their lifecycle.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router) + TypeScript + Tailwind CSS |
| Backend | Node.js + Express.js + TypeScript |
| Database | PostgreSQL via Supabase (Prisma ORM) |
| Auth | JWT + bcrypt |

## Project Structure

```
creditseainterview/
├── backend/
│   ├── prisma/schema.prisma      # DB schema (User, BorrowerProfile, LoanApplication, Payment)
│   ├── src/
│   │   ├── config/db.ts          # Prisma client + connect
│   │   ├── controllers/
│   │   │   ├── authController.ts
│   │   │   ├── borrowerController.ts
│   │   │   └── dashboardController.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts           # JWT authenticate + role authorize
│   │   │   └── upload.ts         # multer (5MB, PDF/JPG/PNG)
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── borrower.ts
│   │   │   └── dashboard.ts
│   │   ├── scripts/seed.ts       # Pre-seeds one account per role
│   │   ├── services/bre.ts       # Business Rule Engine
│   │   └── utils/loanCalculator.ts
│   └── uploads/                  # Uploaded salary slips
└── frontend/
    └── src/app/
        ├── (auth)/               # Login, Signup
        ├── (borrower)/           # Apply flow, Loan status
        └── (dashboard)/          # Sales, Sanction, Disbursement, Collection
```

## Setup Instructions

### Prerequisites
- Node.js 18+
- A PostgreSQL database (Supabase free tier works)

### Backend

```bash
cd backend
npm install

# Copy and fill in env
cp .env.example .env
# Set DATABASE_URL to your PostgreSQL connection string
# Set JWT_SECRET to a random string

# Push schema to DB and generate Prisma client
npx prisma db push
npx prisma generate

# Seed all role accounts
npm run seed

# Start dev server
npm run dev
```

The backend runs on **http://localhost:5000**.

### Frontend

```bash
cd frontend
npm install

# Copy env
cp .env.example .env.local
# NEXT_PUBLIC_API_URL=http://localhost:5000 (default, no change needed)

npm run dev
```

The frontend runs on **http://localhost:3000**.

## Login Credentials

All accounts are created by the seed script (`npx ts-node src/scripts/seed.ts`):

| Role | Email | Password |
|---|---|---|
| Admin | admin@lms.com | Admin@123 |
| Sales | sales@lms.com | Sales@123 |
| Sanction | sanction@lms.com | Sanction@123 |
| Disbursement | disbursement@lms.com | Disbursement@123 |
| Collection | collection@lms.com | Collection@123 |
| Borrower | borrower@lms.com | Borrower@123 |

## API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/signup | Register a borrower |
| POST | /api/auth/login | Login any role |
| GET | /api/auth/me | Get current user |

### Borrower (role: Borrower)
| Method | Endpoint | Description |
|---|---|---|
| POST | /api/borrower/personal-details | Save details + run BRE |
| POST | /api/borrower/upload-salary-slip | Upload file (multipart) |
| POST | /api/borrower/apply | Submit loan application |
| GET | /api/borrower/loans | Get my loans + profile |

### Dashboard
| Method | Endpoint | Roles |
|---|---|---|
| GET | /api/dashboard/sales | Admin, Sales |
| GET | /api/dashboard/sanction | Admin, Sanction |
| PUT | /api/dashboard/sanction/:id | Admin, Sanction |
| GET | /api/dashboard/disbursement | Admin, Disbursement |
| PUT | /api/dashboard/disbursement/:id | Admin, Disbursement |
| GET | /api/dashboard/collection | Admin, Collection |
| POST | /api/dashboard/collection/:id/payment | Admin, Collection |

## Business Rule Engine (BRE)

Runs server-side on personal details submission. Rejects if:

| Rule | Condition |
|---|---|
| Age | Not between 23 and 50 |
| Monthly Salary | Below ₹25,000 |
| PAN | Does not match `^[A-Z]{5}[0-9]{4}[A-Z]{1}$` |
| Employment | Applicant is Unemployed |

All rules are checked together — every failure reason is returned.

## Loan Calculation

Simple Interest formula:

```
SI = (P × R × T) / (365 × 100)
```

- P = Principal (₹50,000 – ₹5,00,000)
- R = 12% p.a. (fixed)
- T = Tenure in days (30 – 365)
- Total Repayment = P + SI

## Loan Status Flow

```
APPLIED → SANCTIONED → DISBURSED → CLOSED
       ↘ REJECTED
```

- **APPLIED** — borrower submits application
- **SANCTIONED** — Sanction executive approves
- **REJECTED** — Sanction executive rejects (with reason)
- **DISBURSED** — Disbursement executive marks funds released
- **CLOSED** — auto-set when total payments ≥ total repayment

## Role-Based Access

- **Borrower** — apply portal only, blocked from dashboard
- **Sales** — Sales module only
- **Sanction** — Sanction module only
- **Disbursement** — Disbursement module only
- **Collection** — Collection module only
- **Admin** — all 4 dashboard modules

Access is enforced on both frontend (route guards + nav filtering) and backend (`authorize` middleware returns 403 for wrong roles).
