# The Common Room

> **Life around home, handled.**

A full-stack society maintenance management platform for residential communities. Built with an architectural aesthetic, interactive 3D infographics (Three.js), and zero boilerplate feel.

---

## 🌐 Live Cloud Deployment

| Component | Platform | Live URL / Status |
|---|---|---|
| **Frontend Web App** | **Vercel** | [https://the-common-room-eight.vercel.app](https://the-common-room-eight.vercel.app) |
| **Backend REST API** | **Render** | Node.js Express Cloud Web Service |
| **Database** | **Neon Cloud** | PostgreSQL (AWS `ap-southeast-1`) |

### 🔑 Instant Demo Credentials

| Role | Email | Password | Details |
|---|---|---|---|
| **Society Admin** | `admin@thecommonroom.in` | `admin123` | Full access to 3D Operations, Triage, Notices & Analytics |
| **Resident** | `ananya.iyer@resident.in` | `resident123` | Apt 4B - Submit complaints, view 3D floor plan & notices |
| **Resident** | `vikram.mehta@resident.in` | `resident123` | Apt 2A - Active overdue complaint records |

---

## 🏛️ Overview

**The Common Room** creates a transparent, auditable maintenance workflow between:
* **Residents** who report issues, attach supporting photographs, track complaint lifecycle, and stay informed via society notices.
* **Society Administrators** who triage requests, assign priorities, manage resolution workflows, monitor overdue items, and analyze community trends.

---

## 🌟 Key Features

### 1. Resident Portal
* **One-Click Issue Filing:** Multi-category selector (*Plumbing*, *Electrical*, *Water Supply*, *Elevator*, *Security*, *Parking*, etc.) with description validation and live character count.
* **Photo Attachment & Preview:** Client-side type & size validation with full-size interactive modal viewer.
* **Real-time Status Tracking:** Dynamic status pills (`OPEN`, `IN_PROGRESS`, `RESOLVED`), priority badges, and age calculation.
* **Immutable Audit Timeline:** Complete history records for every transition with timestamps, actor roles, and admin notes.
* **Interactive 3D Floor Plan:** Dynamic 3D apartment floor layout reflecting active vs. resolved maintenance cells.
* **Society Notice Board:** Pinned announcements and urgent society broadcasts.

### 2. Admin Operations Center
* **Live KPI Dashboard:** Real-time counters for Open, In Progress, Resolved, and Overdue complaints with animated number tickers.
* **Interactive 3D Campus Inspector:** 3D residential tower model with clickable maintenance zones (*Water Tank*, *Elevator Core*, *Electrical Room*, *Security Gate*, *Parking Bay*).
* **3D Category Speed Pillars:** Interactive 3D column infographic visualizer comparing category turnaround times.
* **Smart Operational Triage:** Live debounced search across apartments/residents/descriptions, multi-field filtering, and operational sort orders.
* **Strict State Machine:** Transactional transitions (`OPEN → IN_PROGRESS → RESOLVED`) wrapped in database `$transaction` blocks.
* **Dynamic Overdue Threshold:** Configurable overdue duration (e.g. 3 days). Overdue status is computed dynamically at query time—never stored as a stale flag.
* **Notice Management:** Full CRUD with background asynchronous email notifications to all residents.
* **Light / Dark Mode:** Native theme switcher with warm linen `#f5f1eb` light mode and deep charcoal `#121110` dark mode.

---

## 💻 Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, Vite | Single-page application with lazy routing |
| **Styling** | Vanilla CSS & Design Tokens | DM Sans font, architectural warm linen & dark palettes, zero-shadow borders |
| **3D Engine** | Three.js | Interactive 3D building, 3D floor plans, 3D resolution pillars |
| **Charts** | Recharts | Resolution time distribution and monthly complaint trends |
| **Backend** | Node.js, Express | Modular REST API with role-based middleware |
| **ORM & Database** | Prisma ORM, PostgreSQL | Relational modeling with transactional updates |
| **Authentication** | JWT (Stateless) | Role-based access control (`RESIDENT` vs `ADMIN`) |
| **Validation** | Zod | Strict schema validation for all API payloads |
| **File Upload** | Multer | Type-checked multipart photo uploads |
| **Testing** | Jest, Supertest | Full integration and unit test suite |

---

## 🚀 Step-by-Step Installation & Run Guide

### Prerequisites
* **Node.js** 18.x or higher
* **npm** 9.x or higher
* **PostgreSQL Database** (Local or free cloud instance like [Neon.tech](https://neon.tech) or [Supabase](https://supabase.com))

---

### Step 1: Clone the Repository
```bash
git clone https://github.com/wolfRAM606/the-common-room.git
cd the-common-room
```

---

### Step 2: Setup & Start the Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   Open `backend/.env` and ensure `DATABASE_URL` contains your PostgreSQL connection string:
   ```env
   DATABASE_URL="postgresql://user:password@ep-xxxx.neon.tech/neondb?sslmode=require"
   JWT_SECRET="super-secret-jwt-key-minimum-32-characters"
   PORT=4000
   ```

4. Push schema models to database and seed demo data:
   ```bash
   npx prisma db push
   node prisma/seed.js
   ```

5. Start the backend development server:
   ```bash
   npm run dev
   ```
   * Backend runs at: **`http://localhost:4000`**
   * Health check endpoint: **`http://localhost:4000/api/health`**

---

### Step 3: Setup & Start the Frontend

Open a **new terminal tab/window**:

1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   ```bash
   cp .env.example .env
   ```
   *(Default: `VITE_API_URL=http://localhost:4000`)*

4. Start the frontend development server:
   ```bash
   npm run dev
   ```
   * Frontend opens at: **`http://localhost:5173`**

---

## 🔑 Demo Credentials

The database is pre-seeded with realistic residential data, historical complaints, audit history, and notices:

| Role | Name | Email | Password | Apartment |
|---|---|---|---|---|
| **Admin** | Priya Sharma | `admin@thecommonroom.in` | `admin123` | Office / Committee |
| **Admin** | Karthik Menon | `ops@thecommonroom.in` | `admin123` | Facility Desk |
| **Resident** | Ananya Iyer | `ananya.iyer@resident.in` | `resident123` | 4B |
| **Resident** | Rahul Verma | `rahul.verma@resident.in` | `resident123` | 2A |
| **Resident** | Deepa Nair | `deepa.nair@resident.in` | `resident123` | 6C |
| **Resident** | Arjun Kapoor | `arjun.kapoor@resident.in` | `resident123` | 1D |
| **Resident** | Meera Pillai | `meera.pillai@resident.in` | `resident123` | 3A |

---

## 🧪 Running Automated Tests

Run the complete Jest & Supertest automated backend test suite:

```bash
cd backend
npm test
```

### Test Coverage Includes:
* Resident registration & role enforcement (prevents self-assigning admin role)
* JWT login & token validation
* Multi-part complaint creation with ID prefix verification (`TCR-XXXX`)
* Role-based access control (Residents cannot view/edit other residents' private complaints)
* Complaint status transition state machine validation
* Query-time overdue detection calculations
* Notice CRUD & priority pinning authorization

---

## 📁 Repository Structure

```
the-common-room/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # PostgreSQL relational schema
│   │   └── seed.js                # Database seed data
│   ├── src/
│   │   ├── controllers/           # Business logic (Auth, Complaints, Notices, Admin)
│   │   ├── middleware/            # JWT Auth, Multer upload, Error handler
│   │   ├── routes/                # Express route endpoints
│   │   ├── services/              # Email & Overdue calculation logic
│   │   └── index.js               # Express application entry
│   └── __tests__/                 # Jest & Supertest test suite
├── frontend/
│   ├── public/                    # Architectural SVG favicons & icons
│   └── src/
│       ├── components/
│       │   ├── common/            # AnimatedCounter
│       │   ├── layout/            # AppShell & Navigation
│       │   └── three/             # 3D Building, 3D FloorPlan, 3D Pillars, 3D Inspector
│       ├── context/               # AuthContext, ThemeContext, ToastContext
│       ├── pages/
│       │   ├── admin/             # Operations, Complaints, Notices, Analytics, Settings
│       │   ├── auth/              # Login, Register
│       │   └── resident/          # Overview, My Complaints, New Complaint, Detail, Notices, Profile
│       ├── services/              # Axios API service layer
│       ├── utils/                 # Helpers & formatters
│       ├── App.jsx                # Router & Provider tree
│       └── index.css              # Design system & Light/Dark tokens
├── .gitignore                     # Hackathon submission compliant gitignore
└── README.md                      # Comprehensive documentation
```

---

## 📄 Hackathon Guidelines Compliance

* **Public Repository:** Hosted on `https://github.com/wolfRAM606/the-common-room`
* **Default Branch:** `main`
* **Clean Codebase:** Excludes `node_modules`, `.env`, build artifacts (`dist/`), and user upload folders.
* **Production Build:** Verified with zero build warnings via `npm run build`.

---

## ⚖️ License

MIT License &middot; Built for the Unthinkable Hackathon.
