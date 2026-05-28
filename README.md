# Nyota Health: Clinical Intelligence Platform

Nyota Health is a mobile-responsive, production-grade Clinical Intelligence Platform designed specifically for patients and licensed medical practitioners in Kenya. The platform integrates patient-facing scheduling features with a powerful doctor-facing workspace that audits medical encounters against the **Kenya Standard Treatment Guidelines 2025 (KSTG)**.

---

## Technical Stack & Architecture

- **Frontend:** Single-Page Application (SPA) built with **React**, **React Router v7**, **Tailwind CSS**, and **TypeScript**.
- **State Management:** Decoupled **Zustand** stores (`useDashboardStore` and `useDoctorStore`) with local-storage persistence (`localStorage`) and a resilient, offline-first mutation queuing mechanism.
- **Backend:** **Express.js** API production server serving built static assets and REST API endpoints.
- **Database Layer:** **MongoDB** with **Mongoose** modeling. Implements 8 complete schemas (Users, Doctors, Patients, Bookings, Encounters, Analytics, Earnings, and Geospatial Alerts) with full indexes, hooks, and virtual properties.
- **Database Resilience:** Features a **fault-tolerant fast-fail connection timeout (5 seconds)**. If MongoDB Atlas is offline or blocked by IP firewalls, the server seamlessly switches to a **dynamic in-memory state-fallback**, allowing 100% feature and test operation out-of-the-box.
- **Authentication:** Decoupled **Firebase Auth** session observer with background user role resolution and race-condition guards.

---

## Directory Structure

```text
nyotahealth/
├── documents/                  # Detailed design and specifications
│   ├── architecture.md         # Data schemas, boundaries, and state machines
│   └── user_flows.md           # Step-by-step Patient and Doctor journeys
├── scripts/
│   ├── build.ts                # Custom compilation runner with Termux ARM64 patches
│   └── verify-schemas.ts       # Mongoose in-memory validator test harness
├── src/
│   ├── components/
│   │   └── dashboard/          # Decoupled component-level dashboard views
│   │       ├── DoctorDashboard.tsx
│   │       └── PatientDashboard.tsx
│   ├── context/
│   │   └── AuthContext.tsx     # Unified Firebase Auth state-provider
│   ├── hooks/
│   │   ├── useAuth.ts          # Auth hooks
│   │   ├── useDashboardStore.ts# Zustand Patient Store with localStorage persistence
│   │   └── useDoctorStore.ts   # Zustand Doctor Store with offline queue replays
│   ├── models/
│   │   └── doctor/             # Production-grade Mongoose models
│   ├── server/
│   │   ├── api.ts              # Patient REST API router with fallback handlers
│   │   ├── db.ts               # Mongoose database connector & seeding engine
│   │   └── doctorApi.ts        # Doctor REST API router with boundary controls
│   ├── pages/                  # SPA Page routers (Sign In, Sign Up, Home)
│   └── main.tsx                # StrictMode app mount orchestrator
├── tests/                      # Unified Test runner suite (20 tests passed)
├── server.ts                   # Production Express server entry point
├── tailwind.config.js          # Theme extending medical 'brand' teal palette
├── tsconfig.json               # Modular ESM & ES2022 compile options
└── pnpm-workspace.yaml         # Pnpm settings
```

---

## Quickstart & Commands

### 1. Prerequisites
Create a `.env` file in the root directory specifying your Firebase credentials and MongoDB Atlas connection strings:
```env
HOST=127.0.0.1
PORT=3000
MONGODB_URI=your_mongodb_atlas_connection_string
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_DATABASE_URL=your_firebase_database_url
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

### 2. Install Dependencies
```bash
pnpm install
```

### 3. Run Static Typecheck
Verify type safety using the TypeScript compiler:
```bash
npm run typecheck
```

### 4. Run Verification and Tests
Nyota Health has a comprehensive, 100% green test runner with **20 unit and integration tests** executing in under 30 seconds:
```bash
# Run full unit & integration suite
npm run test

# Run isolated in-memory Mongoose schema check
node --import tsx scripts/verify-schemas.ts
```

### 5. Build for Production
Compiles client SPA bundles via Vite and compiles the Express Node.js server via tsc:
```bash
npm run build
```

### 6. Start Production Server
Launch the production Express server serving client bundles and API endpoints on `http://127.0.0.1:3000`:
```bash
npm start
```
*Note: If MongoDB Atlas connection fails or times out, the server logs a warning and proceeds instantly with the mock fallback database state.*

---

## Verification Logs

### Schema Validations
All 8 models compile, validate, and invoke pre-save hooks successfully:
```text
=== NYOTA HEALTH: MONGOOSE SCHEMAS VERIFICATION ===

1. Verifying Doctor Schema...
[PASS] Doctor catches missing persistentId
[PASS] Doctor catches missing fullName
[PASS] Doctor catches missing licenceNumber
[PASS] Compliant Doctor passes validation successfully
[PASS] Doctor fullName virtual resolved correctly

2. Verifying Patient Schema & Lifecycle Hooks...
[PASS] Compliant Patient passes validation successfully
[PASS] Patient age virtual resolved correctly (Value: 30)
[PASS] Patient pre-validate hook auto-generated unique Token: PT-20260528-780

3. Verifying Booking Schema...
[PASS] Compliant Booking passes validation successfully

4. Verifying Encounter Schema...
[PASS] Compliant Encounter passes validation successfully

5. Verifying OverrideEvent Schema...
[PASS] Compliant OverrideEvent passes validation successfully

6. Verifying DoctorAnalytics Schema...
[PASS] Compliant DoctorAnalytics passes validation successfully

7. Verify DoctorEarnings Schema...
[PASS] Compliant DoctorEarnings passes validation successfully

8. Verify GeospatialAlert Schema...
[PASS] Compliant GeospatialAlert passes validation successfully

====================================================
🎉 SCHEMA VERIFICATION SUCCESS: All Mongoose MongoDB Schemas work correctly!
```

### Full Test Runner
```text
✔ Express server (11220.952231ms)
✔ Nyota Health build (131.563077ms)
✔ sign-in delegates to Firebase Auth (16.253308ms)
✔ sign-up stores the selected role in Firebase Database (7.315077ms)
✔ observeSession loads the stored user role (4.809846ms)
✔ reset password and logout use Firebase Auth (2.328076ms)
✔ Patient Dashboard Zustand Store (43.689769ms)
✔ Doctor Dashboard Zustand Store (17.575615ms)
✔ Doctor Dashboard Zustand Store & API Alignment (118.523154ms)
✔ firebase config is available to the frontend (9.576846ms)
✔ environment values are loaded from .env (0.747154ms)
✔ getCurrentYear returns the year from a date (4.044538ms)
✔ renderCurrentYear updates the target node (366.421154ms)
✔ setupMobileNavigation toggles the collapsed state (80.650846ms)
ℹ tests 20
ℹ suites 5
ℹ pass 20
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 25473.047694
```
