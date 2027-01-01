# VeriHire — Fake Job & Recruitment Scam Detection Platform

VeriHire is a full-stack web application designed to protect students, freshers, and job seekers from recruitment fraud. Users can search company records before applying, review previous recruitment scam complaints and payment requests, submit suspicious job offers with supporting evidence, and track review outcomes through an administrator-verified workflow.

> **Tagline:** "Verify Before You Apply. Stay Safe from Recruitment Scams."

## Core Features

- **Check Company Trust:** Search companies by partial name, industry, or location. View verification status (`Verified`, `Under Review`, `Reported`), verification dates, review explanations, total complaints, and payment-related reports. Unknown companies are never automatically labeled fraudulent, and zero reports never implies guaranteed safety.
- **Report Recruitment Scams:** Authenticated users can submit suspicious offers with company name, role, offer source (WhatsApp, Telegram, Email, Website, LinkedIn, Other), recruiter contact, URL, payment details, scam description, and up to **4 supporting evidence files** (`JPG`, `JPEG`, `PNG`, `PDF`, max 5 MB each).
- **User Dashboard & My Reports:** View summary statistics, edit profile details, inspect uploaded evidence privately, view admin feedback, track status (`Pending`, `Under Review`, `Verified`, `Rejected`), and delete your own pending reports.
- **Protected Administrator Console:** First-run secure admin claim form (locks permanently once claimed) or environment-managed credentials. Admins review reports, inspect evidence securely, approve/reject with mandatory written reasons, add/edit companies, update company verification status (requiring notes stating what was checked), view registered users, and audit every status change.
- **Safety Tips Guide:** Covers eight common recruitment scam patterns and six core verification recommendations.

## Technology Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router DOM, Axios, Lucide Icons
- **Backend:** Node.js, Express.js, REST APIs, JWT (`jsonwebtoken`), `bcryptjs`, Multer (memory storage + MIME/extension/magic-byte verification), `express-rate-limit`, CORS
- **Database:** Embedded persistent SQLite via Node.js `node:sqlite` (`data/verihire.sqlite`) with parameterized queries, relational foreign keys, and indexes so the app runs cleanly out of the box with zero external database setup. When moving to an external MongoDB deployment, configure `MONGODB_URI` in your environment.

## Folder Structure

```text
/
├── server/
│   ├── config/
│   │   ├── database.ts       # Schema, indexes, and labeled sample records
│   │   └── env.ts            # Environment config & runtime secret fallback
│   ├── middleware/
│   │   ├── auth.ts           # JWT Bearer verification & role guards
│   │   ├── rateLimit.ts      # Rate limiting for auth, reports, and API
│   │   └── upload.ts         # Multer upload + magic-byte validation
│   ├── routes/
│   │   ├── adminRoutes.ts    # Admin setup, login, review & audit APIs
│   │   ├── authRoutes.ts     # Register, login, profile APIs
│   │   ├── companyRoutes.ts  # Search, details & company management APIs
│   │   └── reportRoutes.ts   # Submission, evidence download & ownership APIs
│   └── utils/
│       ├── reportId.ts       # Unique VH-YYYY-XXXXXX ID generator
│       └── validation.ts     # Email, mobile, password & URL validation
├── src/
│   ├── components/           # Logo, status indicators, route guards, modal
│   ├── context/              # In-memory AuthContext & ToastContext
│   ├── layouts/              # MainLayout with responsive navigation & footer
│   ├── pages/                # Home, Auth, Company, Report, User & Admin pages
│   ├── services/             # Axios API client & formatting helpers
│   ├── types/                # Shared TypeScript interfaces
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── server.ts                 # Express server entry mounting Vite middleware
├── .env.example
└── package.json
```

## API Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PUT /api/auth/profile`
- **Companies:** `GET /api/companies`, `GET /api/companies/search?name=`, `GET /api/companies/:id`, `POST /api/companies` (admin), `PUT /api/companies/:id` (admin)
- **Reports:** `POST /api/reports`, `GET /api/reports` (sanitized reviewed summaries), `GET /api/reports/my-reports`, `GET /api/reports/:id` (owner/admin), `GET /api/reports/:id/evidence/:fileId` (owner/admin), `PUT /api/reports/:id` (owner pending only), `DELETE /api/reports/:id` (owner pending only)
- **Admin:** `GET /api/admin/status`, `POST /api/admin/setup`, `POST /api/admin/login`, `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/reports`, `PUT /api/admin/reports/:id/status`, `PUT /api/admin/companies/:id/verification`, `GET /api/admin/audit-logs`

## Environment Variables

Copy `.env.example` to `.env` for local deployments:

- `JWT_SECRET` — Strong random string for signing JWT tokens (uses an ephemeral in-memory random key if unset in preview).
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — Optional server-side administrator credentials. If unset, navigate to `/admin/login` once to claim the administrator account securely.
- `APP_URL` — Public origin URL for CORS allowlisting.
- `MONGODB_URI` — Optional external MongoDB connection string for production migration.

## Security Safeguards

- Passwords hashed with `bcryptjs`; JWT tokens held strictly in React memory (`Authorization: Bearer`) rather than `localStorage` or `sessionStorage`.
- All database queries are parameterized to block injection.
- Uploaded evidence files are validated by MIME type, extension, and binary magic bytes, stored outside public directories under random UUID filenames, served with `X-Content-Type-Options: nosniff`, and restricted to the report owner and administrators.
- Rate limiting protects authentication and report submission endpoints.
- Dynamic URLs are validated to allow only `http:` and `https:` schemes.

## Sample Data Notice

On first boot with an empty database, VeriHire inserts **5 clearly labeled sample companies** (including `ABC Technologies`, `XYZ Solutions`, and `Bright Future Consultancy`), **5 sample reviewed reports**, and **2 sample audit log entries** for demonstration. All new accounts, companies, reports, evidence files, and admin decisions are persisted directly to the database.

## Running Locally

```bash
npm install
npm run dev
```

For production builds:

```bash
npm run build
npm start
```
