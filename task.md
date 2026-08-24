# The Common Room — Build Tasks

## Phase 1: Backend Architecture & Implementation
- [x] Create project directory structure
- [x] Initialize backend Node.js project
- [x] Install backend dependencies
- [x] Create Prisma schema with PostgreSQL models
- [x] Create .env.example configuration
- [x] Auth middleware (JWT + role-based access control)
- [x] Auth routes (register, login, logout, me)
- [x] Complaints routes + controller (transactional lifecycle)
- [x] Complaint history audit log & tracking
- [x] Status update state machine (OPEN -> IN_PROGRESS -> RESOLVED)
- [x] Priority update endpoint
- [x] Query-time overdue detection service
- [x] Notice routes + controller (CRUD + important pinning)
- [x] Admin dashboard route (aggregates, overdue stats, recurring issues)
- [x] Admin analytics route (resolution times & 6-month trends)
- [x] Admin settings route (configurable overdue threshold)
- [x] Photo upload middleware (Multer with type/size validation)
- [x] Email notification service (HTML templates for status & notices)
- [x] Notification log model & persistence
- [x] Comprehensive database seed data with realistic complaints & users
- [x] Backend automated test suite (Jest + Supertest)

## Phase 2: Frontend Implementation
- [x] Initialize React + Vite project
- [x] Install frontend dependencies (Three.js, Recharts, Axios, date-fns)
- [x] Global CSS design system (DM Sans, warm linen palette, zero-shadows)
- [x] AuthContext + role-based protected routing
- [x] API service layer with Axios interceptors
- [x] Login page (with Three.js architectural building visualization)
- [x] Register page (resident registration)
- [x] App shell + sidebar navigation with SVG architectural logo
- [x] Resident: Overview dashboard with 3D floor plan
- [x] Resident: My Complaints list with status & category filters
- [x] Resident: New Complaint form with photo preview
- [x] Resident: Complaint detail + audit history timeline + image viewer
- [x] Resident: Notice board with pinned announcements
- [x] Resident: Profile page
- [x] Admin: Operations dashboard with Recharts & overdue alerts
- [x] Admin: Complaints list (live debounced search, filters, operational sorting)
- [x] Admin: Complaint detail (status transition modal + priority switcher)
- [x] Admin: Notices management (create, edit, delete, pin modal)
- [x] Admin: Analytics page (resolution time charts & monthly volume)
- [x] Admin: Settings page (dynamic overdue threshold adjustment)
- [x] Toast notification system
- [x] Restrained empty, loading, and error states
- [x] Responsive layout for desktop, tablet, and mobile

## Phase 3: Documentation & Git Workflow
- [x] Comprehensive README.md with setup, API docs, seed credentials
- [x] .gitignore compliant with hackathon submission guidelines
- [x] Organized, semantic, conventional git commit history (11 modular commits)
- [x] Remote repository configuration on `wolfRAM606/the-common-room`

## Phase 4: Verification & Handover
- [x] All backend routes and business logic tested
- [x] Frontend routes, Three.js scenes, and components verified
- [ ] Push to GitHub remote `origin main`
