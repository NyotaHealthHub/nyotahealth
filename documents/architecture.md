# Nyota Health: System Architecture Specification

This document details the system design, data boundaries, Mongoose database schemas, and state-machine transitions of Nyota Health.

---

## 1. System Components & Separation of Concerns (SoC)

Nyota Health separates responsibilities cleanly to satisfy the **Single Responsibility Principle (SRP)** and SOLID design guidelines:

```text
       ┌────────────────────────────────────────────────────────┐
       │                       App Router                       │
       │                   (React / App.tsx)                    │
       └───────────────────────────┬────────────────────────────┘
                                   │ (Authentication check)
                                   ▼
       ┌────────────────────────────────────────────────────────┐
       │                     Dashboard Page                     │
       │               (src/pages/DashboardPage.tsx)            │
       └──────┬──────────────────────────────────────────┬──────┘
              │ (If Patient)                             │ (If Doctor)
              ▼                                          ▼
┌───────────────────────────────┐          ┌───────────────────────────────┐
│       Patient Dashboard       │          │       Doctor Dashboard        │
│ (PatientDashboard.tsx)        │          │ (DoctorDashboard.tsx)         │
└─────────────┬─────────────────┘          └─────────────┬─────────────────┘
              │                                          │
              ▼                                          ▼
┌───────────────────────────────┐          ┌───────────────────────────────┐
│     Patient Zustand Store     │          │     Doctor Zustand Store      │
│   (useDashboardStore.ts)      │          │      (useDoctorStore.ts)      │
└─────────────┬─────────────────┘          └─────────────┬─────────────────┘
              │                                          │ (localStorage cache)
              ▼                                          ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                             REST API Router                              │
│                   (Express / src/server/db.ts, api.ts)                   │
└─────────────────────────────────────┬────────────────────────────────────┘
                                      │ (Mongoose connection pool)
                                      ▼
┌──────────────────────────────────────────────────────────────────────────┐
│                            Mongoose Database                             │
│                      (Mongoose / MongoDB Atlas)                          │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Absolute Data Boundary Rules

These constraints are strictly enforced at the data layer, API schema layers, and inside all query logic:
1. **Practioner Separation:** A doctor can access their own profile in full. A doctor can never access any other doctor's profile.
2. **Patient Separation:** A patient can never access a doctor's private profile (full name, phone, email, license number). A patient can only view public details (specialty, facility, county, verification status) after booking acceptance. License numbers are never returned under any circumstances.
3. **Identity Anonymity:** A doctor can never see a patient's real identity (name, phone, email). The only patient identifier allowed across the entire system is the unique non-PII `patientToken` (`PT-YYYYMMDD-XXX`).
4. **Data Isolation:** A doctor can only access encounter records they are part of. A patient can only access encounter records they are part of.
5. **Private Earnings:** A doctor's earnings, billing ledgers, and performance analytics are strictly private to that doctor and never accessible to patients or other practitioners.
6. **Clinical Overrides:** A doctor's clinical override log is private to that doctor, auditable only by authorized administrators/supervisors, and never visible to patients.
7. **Prior Encounter Constraint:** Before a doctor is allowed to read a patient's medical history or files, the API service runs a database query on the `encounters` collection to verify that an active or prior finalized encounter exists between `doctorId` and `patientToken` with status `in_progress` or `finalised`. If this check fails, the API blocks access entirely and restricts the view strictly to the chief complaint and triage vitals submitted in the current booking.

---

## 3. MongoDB Mongoose Schema Specifications

Mongoose is used for all model definitions. All schemas define `timestamps: true` (creating `createdAt` and `updatedAt` automatically) and explicit index rules to optimize clinical queries:

### 3.1 Model: Doctor (`DocDashboardDoctor`)
Maps verified and pending licensed Kenyan medical practitioners.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `persistentId`: unique String (Format: `NPR-XXXXX`, required)
  - `fullName`: String (Required, encrypted at rest using custom getters/setters)
  - `licenceNumber`: unique String (Required, encrypted at rest, unique)
  - `specialisation`: String (Required)
  - `facility`: String (Required)
  - `county`: String (Required)
  - `subCounty`: String (Required)
  - `verificationStatus`: String (Enum: `pending`, `verified`, `suspended`, default: `pending`)
  - `verifiedAt`: Date (Optional)
  - `isOnline`: Boolean (Required, default: `false`)
  - `lastSeenAt`: Date (Optional)
- **Indexes:**
  - `persistentId` (Unique)
  - `licenceNumber` (Unique)
  - `verificationStatus` (Single)
  - `{ county: 1, subCounty: 1 }` (Compound)

### 3.2 Model: Patient (`DocDashboardPatient`)
Manages anonymous patient tokens and geospatial residence.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `patientToken`: unique String (Format: `PT-YYYYMMDD-XXX`, required)
  - `dateOfBirth`: Mixed (Stored as encrypted String in MongoDB, decrypted and cast to Date on read)
  - `sex`: String (Enum: `male`, `female`, `other`, `prefer_not_to_say`, required)
  - `county`: String (Optional)
  - `subCounty`: String (Optional)
- **Virtuals:**
  - `age`: Number (Computed dynamically from decrypted `dateOfBirth`)
- **Pre-Validate Hooks:**
  - Auto-generates a unique `patientToken` in format `PT-YYYYMMDD-XXX` if it is omitted on creation.
- **Indexes:**
  - `patientToken` (Unique)
  - `{ county: 1, subCounty: 1 }` (Compound)

### 3.3 Model: Booking (`DocDashboardBooking`)
Tracks clinical visit requests and triage vitals.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `bookingRef`: unique String (Format: `BK-YYYYMMDD-XXXXX`, required)
  - `patientToken`: String (References `patients.patientToken`, required)
  - `doctorId`: String (References `doctors.persistentId`, required)
  - `requestedAt`: Date (Required)
  - `scheduledFor`: Date (Required)
  - `chiefComplaint`: String (Required)
  - `urgencyLevel`: String (Enum: `routine`, `urgent`, `emergency`, required)
  - `submittedVitals`: Object (temperatureCelsius, bloodPressureSystolic, bloodPressureDiastolic, pulseRate, weightKg)
  - `patientNotes`: String (Optional)
  - `status`: String (Enum: `pending`, `accepted`, `declined`, `cancelled`, `completed`, default: `pending`)
  - `declineReason`: String (Optional)
  - `cancelReason`: String (Optional)
  - `cancelledBy`: String (Enum: `doctor`, `patient`, optional)
  - `respondedAt`: Date (Optional)
- **Indexes:**
  - `bookingRef` (Unique)
  - `patientToken` (Single)
  - `doctorId` (Single)
  - `status` (Single)
  - `scheduledFor` (Single)
  - `{ doctorId: 1, status: 1 }` (Compound)
  - `{ patientToken: 1, doctorId: 1 }` (Compound)

### 3.4 Model: Encounter (`DocDashboardEncounter`)
Orchestrates consultation states, SOAP edits, and audit results.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `encounterId`: unique String (Format: `ENC-YYYYMMDD-XXXXX`, required)
  - `bookingRef`: String (References `bookings.bookingRef`, required)
  - `patientToken`: String (References `patients.patientToken`, required)
  - `doctorId`: String (References `doctors.persistentId`, required)
  - `startedAt`: Date (Optional)
  - `finalisedAt`: Date (Optional)
  - `status`: String (Enum: `awaiting`, `in_progress`, `finalised`, `cancelled`, default: `awaiting`)
  - `safetyStatus`: String (Enum: `STABLE`, `MONITOR`, `HIGH_RISK`, `CRITICAL`, optional)
  - `submittedVitals`: Object (Vitals captured at booking)
  - `chiefComplaint`: String (Optional)
  - `soapNote`: Object (subjective, objective, assessment, plan, `editedByDoctor` boolean defaulting to `false`, and `originalNote` backup object populated only when `editedByDoctor` is `true`)
  - `auditSummary`: Object (kstgLandmark, proposerFinding, adversaryFinding, mediatorFinding, and `finalConfidence` number)
  - `hasOverride`: Boolean (Required, default: `false`)
- **Indexes:**
  - `encounterId` (Unique)
  - `patientToken` (Single)
  - `doctorId` (Single)
  - `{ doctorId: 1, status: 1 }` (Compound)
  - `{ patientToken: 1, doctorId: 1 }` (Compound)
  - `finalisedAt` (Single)

### 3.5 Model: OverrideEvent (`DocDashboardOverrideEvent`)
Audit logs for practitioner deviations from KSTG-2025 guidelines.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `encounterId`: String (References `encounters.encounterId`, required)
  - `doctorId`: String (References `doctors.persistentId`, required)
  - `timestamp`: Date (Required, default: `Date.now`)
  - `aiRecommendation`: String (Required)
  - `kstgReference`: String (Required)
  - `doctorDecision`: String (Required)
  - `rationale`: String (Required, validated to $\ge 10$ characters)
  - `safetyStatusAtOverride`: String (Enum: `STABLE`, `MONITOR`, `HIGH_RISK`, `CRITICAL`, required)
- **Timestamps:**
  - Creates `createdAt` automatically (no `updatedAt` is generated, as overrides are immutable).
- **Indexes:**
  - `doctorId` (Single)
  - `encounterId` (Single)
  - `{ doctorId: 1, encounterId: 1 }` (Compound)
  - `timestamp` (Single)

### 3.6 Model: DoctorAnalytics (`DocDashboardDoctorAnalytics`)
Performance, adherence, and presenting condition aggregations.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `doctorId`: String (References `doctors.persistentId`, required)
  - `period`: String (Enum: `daily`, `weekly`, `monthly`, required)
  - `periodStart`: Date (Required)
  - `totalEncounters`: Number (Required, default: `0`)
  - `finalisedEncounters`: Number (Required, default: `0`)
  - `cancelledEncounters`: Number (Required, default: `0`)
  - `kstgAdherenceRate`: Number (Required, between 0 and 1, default: `1.0`)
  - `overrideCount`: Number (Required, default: `0`)
  - `averageEncounterDurationMins`: Number (Optional, default: `0`)
  - `safetyStatusBreakdown`: Object (stable: Number, monitor: Number, highRisk: Number, critical: Number)
  - `topConditions`: Array (objects each with a `condition` String and `count` Number)
- **Indexes:**
  - `doctorId` (Single)
  - `{ doctorId: 1, period: 1, periodStart: 1 }` (Compound and Unique)

### 3.7 Model: DoctorEarnings (`DocDashboardDoctorEarnings`)
Practitioner ledger invoices and payment statuses.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `doctorId`: String (References `doctors.persistentId`, required)
  - `encounterId`: String (References `encounters.encounterId`, required, unique)
  - `patientToken`: String (Required)
  - `serviceDate`: Date (Required)
  - `amountDue`: Number (Required)
  - `currency`: String (Required, default: `'KES'`)
  - `paymentStatus`: String (Enum: `pending`, `paid`, `disputed`, `refunded`, default: `pending`)
  - `paidAt`: Date (Optional)
  - `notes`: String (Optional)
- **Indexes:**
  - `doctorId` (Single)
  - `encounterId` (Unique)
  - `paymentStatus` (Single)
  - `serviceDate` (Single)

### 3.8 Model: GeospatialAlert (`DocDashboardGeospatialAlert`)
Active regional warnings issued by epidemiological monitoring.
- **Fields:**
  - `_id`: ObjectId (Auto)
  - `alertId`: unique String (Required)
  - `condition`: String (Required, e.g. `'Malaria'`)
  - `county`: String (Required)
  - `subCounty`: String (Required)
  - `caseTrend`: String (Enum: `spike`, `stable`, `declining`, required)
  - `caseCount`: Number (Required)
  - `isActive`: Boolean (Required, default: `true`)
  - `issuedAt`: Date (Required)
  - `expiresAt`: Date (Required)
- **Indexes:**
  - `alertId` (Unique)
  - `{ county: 1, subCounty: 1 }` (Compound)
  - `isActive` (Single)
  - `expiresAt` (Single)

---

## 4. Encounter Lifecycle State Machine

Transitions are locked. Operations violating this schema are rejected by Mongoose hooks and service layers:

```text
               ┌───────────────────────┐
               │    Booking Pending    │
               └───────────┬───────────┘
                           │
             ┌─────────────┴─────────────┐
             ▼                           ▼
      Decline Booking              Accept Booking
     (Terminal Status)       (Spawns Awaiting Encounter)
             │                           │
             ▼                           ▼
  ┌─────────────────────┐     ┌─────────────────────┐
  │  Booking Declined   │     │ Encounter Awaiting  │
  └─────────────────────┘     └──────────┬──────────┘
                                         │
                           ┌─────────────┴─────────────┐
                           ▼                           ▼
                     Cancel Encounter            Open Encounter
                    (Terminal Status)          (Sets in_progress)
                           │                           │
                           ▼                           ▼
                ┌─────────────────────┐     ┌─────────────────────┐
                │ Encounter Cancelled │     │     In Progress     │
                └─────────────────────┘     └──────────┬──────────┘
                                                       │
                                         ┌─────────────┴─────────────┐
                                         ▼                           ▼
                                      Modify                    Finalise/Lock
                               (Remains in_progress)          (Seals Encounter,
                                                            Billing and Analytics)
                                                                     │
                                                                     ▼
                                                          ┌─────────────────────┐
                                                          │ Encounter Finalised │
                                                          │ (Sealed/Lock Perm)  │
                                                          └─────────────────────┘
```

---

## 5. Cross-Collection Query Constraints

- **Doctor Profile:** `doctors` where `persistentId` equals the requesting doctor's ID.
- **Pending Bookings:** `bookings` where `doctorId` equals requesting doctor and `status === 'pending'`.
- **Encounter Read:** `encounters` where `encounterId` and `doctorId` equal the requesting doctor's ID.
- **Patient Background File Read:** Run **Prior Encounter Boundary constraint** first. Query `encounters` where `doctorId` and `patientToken` equal requesting doctor, and `status` is either `in_progress` or `finalised`. If none, throw `403 Access Denied`.
- **Analytics Read:** `doctor_analytics` where `doctorId` equals requesting doctor.
- **Earnings Read:** `doctor_earnings` where `doctorId` equals requesting doctor.
- **Patient Encounter Read:** `encounters` where `encounterId` and `patientToken` equal the requesting patient's token. Returns patient-safe fields only.
- **Patient Doctor-Profile Read:** Returns *only* specialization, facility, county, and verificationStatus. Never returns `fullName` before booking acceptance, and never returns `licenceNumber`.
- **Admin Overrides Auditing:** `override_events` queried by `doctorId`. Never made accessible to patients.
