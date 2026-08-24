# The Common Room

> **Life around home, handled.**

A full-stack society maintenance management platform for residential communities. Built for the Unthinkable Hackathon.

---

## Overview

The Common Room provides a transparent maintenance workflow between residents and society administrators.

**Residents** can register, raise complaints, attach photos, track progress in real-time, and read society notices.

**Admins** can triage all complaints, manage status lifecycle, detect overdue issues, publish notices, and view operational analytics.

---

## Stack

| Layer    | Technology |
|----------|------------|
| Frontend | React 18, Vite, Three.js, Recharts |
| Backend  | Node.js, Express |
| Database | PostgreSQL via Prisma ORM |
| Auth     | JWT (stateless, role-based) |
| Email    | Nodemailer / Resend |
| Upload   | Multer (local disk, Cloudinary-ready) |
| Test     | Jest + Supertest |

---

## Project Structure

```
the-common-room/
├── backend/                Express API
│   ├── prisma/
│   │   ├── schema.prisma   Database schema
│   │   └── seed.js         Demo data
│   ├── src/
│   │   ├── controllers/    Business logic
│   │   ├── middleware/      Auth, upload, error
│   │   ├── routes/          Route definitions
│   │   └── services/        Email, overdue logic
│   └── __tests__/           Jest test suite
└── frontend/               React SPA
    └── src/
        ├── components/      Three.js scenes, layout
        ├── context/          Auth, Toast providers
        ├── pages/            All page components
        ├── services/         API clients
        └── utils/            Helpers
```

---

## Local Setup

### Prerequisites

- Node.js 18+
- PostgreSQL database
- (Optional) SMTP credentials for email

### Backend

```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env: set DATABASE_URL, JWT_SECRET, etc.

# Push schema and seed demo data
npx prisma db push
node prisma/seed.js

# Start development server
npm run dev
```

Backend runs on `http://localhost:4000`.

### Frontend

```bash
cd frontend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Set VITE_API_URL=http://localhost:4000

# Start development server
npm run dev
```

Frontend runs on `http://localhost:5173`.

---

## Demo Credentials

| Role     | Email                         | Password     |
|----------|-------------------------------|--------------|
| Admin    | admin@thecommonroom.in        | admin123     |
| Admin    | ops@thecommonroom.in          | admin123     |
| Resident | ananya.iyer@resident.in       | resident123  |
| Resident | rahul.verma@resident.in       | resident123  |
| Resident | deepa.nair@resident.in        | resident123  |
| Resident | arjun.kapoor@resident.in      | resident123  |
| Resident | meera.pillai@resident.in      | resident123  |

---

## API Reference

All endpoints prefixed with `/api`.

### Authentication
| Method | Endpoint         | Auth | Description |
|--------|-----------------|------|-------------|
| POST   | /auth/register  | No   | Register as resident |
| POST   | /auth/login     | No   | Sign in |
| GET    | /auth/me        | Yes  | Get current user |
| POST   | /auth/logout    | Yes  | Invalidate session |

### Complaints
| Method | Endpoint                    | Auth            | Description |
|--------|-----------------------------|-----------------|-------------|
| GET    | /complaints                 | Any             | List (resident: own, admin: all) |
| POST   | /complaints                 | Resident        | Create with optional photo |
| GET    | /complaints/:id             | Any (scoped)    | Get single complaint |
| GET    | /complaints/:id/history     | Any (scoped)    | Get audit trail |
| POST   | /complaints/:id/status      | Admin           | Update status |
| PATCH  | /complaints/:id             | Admin           | Update priority |

### Notices
| Method | Endpoint         | Auth     | Description |
|--------|-----------------|----------|-------------|
| GET    | /notices        | Any      | List all notices |
| POST   | /notices        | Admin    | Create notice |
| PATCH  | /notices/:id    | Admin    | Update notice |
| DELETE | /notices/:id    | Admin    | Delete notice |

### Admin
| Method | Endpoint              | Auth  | Description |
|--------|-----------------------|-------|-------------|
| GET    | /admin/dashboard      | Admin | Operations metrics |
| GET    | /admin/analytics      | Admin | Resolution analytics |
| GET    | /admin/settings       | Admin | Society settings |
| PATCH  | /admin/settings       | Admin | Update settings |

---

## Complaint ID Format

All complaints are assigned IDs in the format `TCR-XXXX` (e.g. `TCR-0001`).

## Overdue Logic

Overdue status is computed at query time — not stored. A complaint is overdue if:
- Status is `OPEN` or `IN_PROGRESS`
- Age (from `createdAt`) exceeds the configured `overdueThresholdDays` (default: 3 days)

Resolved complaints are never overdue.

## Status Lifecycle

```
OPEN → IN_PROGRESS → RESOLVED
```

Backward transitions are not permitted. Each transition creates an immutable audit record in `ComplaintHistory`.

---

## Tests

```bash
cd backend

# Run full test suite
npm test
```

Covers: registration, login, RBAC, complaint lifecycle, status transitions, overdue detection, notices.

---

## Design

- **Font**: DM Sans (Google Fonts)
- **Palette**: Warm linen `#f5f1eb` · Terracotta `#b5503a` · Charcoal nav `#1e1c1a`
- **3D**: Three.js architectural building + floor plan scenes (lazy-loaded, graceful degradation)
- **No shadows** — border-based structure throughout
