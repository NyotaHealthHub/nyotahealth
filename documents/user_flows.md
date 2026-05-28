# Nyota Health: Detailed User Flows

This document details the step-by-step user journeys and functional workflows implemented in Nyota Health for both **Patients** and **Doctors**.

---

## 1. Patient User Flows

The patient is the primary user who seeks care, tracks their active medical history, and schedules visits across Nyota Health's Kenya-based clinical facilities.

### 1.1 Overview Surface (Landing Screen)
Upon logging in, the patient lands on the **Overview** dashboard. The layout is optimized for mobile screen constraints, presenting all vital summaries without scrolling:
- **Patient Identity Block:** Anchors the top of the viewport. Displays the patient's full name, unique generated ID (`NYT-XXXXX`), age, blood type, and last visit date. This anchors the sense of "this is my record."
- **Latest Consultation Card (Safety Badges):** Displays the outcome of the patient's most recent clinical encounter.
  - Features the type of consultation (e.g. "Post-consultation Review") and attending doctor.
  - Shows a **prominent clinical safety status badge** with a high-contrast visual indicator:
    - **`STABLE`:** Green border & dot. Represents no immediate concern.
    - **`MONITOR`:** Yellow border & dot. Watch for symptom changes and follow instructions closely.
    - **`HIGH RISK`:** Orange border & dot. Take immediate action and contact the provider.
    - **`CRITICAL`:** Red border & pulsing dot. Emergency, seek care immediately.
  - Displays a plain-language patient summary (1–2 sentences written in layperson terms rather than complex medical jargon).
  - Provides a **"View SOAP Note"** action. Tapping it opens a modal overlay displaying read-only sections: Subjective (reported symptoms), Objective (findings), Assessment (diagnosis), and Plan (treatment pathways).
- **Current Vitals:** Displays a 4-card grid showing Temperature (°C), Blood Pressure (mmHg), Pulse Rate (bpm), and SpO₂ (%). Any readings outside normal ranges (e.g., temperature $>37.2^\circ\text{C}$ or pulse rate $>100\,\text{bpm}$) are visually flagged with a rose-pink background and an "Outside Normal" tag.
- **Next Appointment:** Displays details of the nearest upcoming appointment. If none exists, it displays a dashed card prompt with a shortcut to book a visit. If booked, it provides inline actions to **Reschedule** or **Cancel** the appointment.
- **Quick Book Entry Point:** A persistent "Initiate Booking Flow" CTA that is always visible (even if an upcoming appointment is already booked) to allow booking secondary or specialist care.
- **Active Medications:** Lists current prescriptions. If any course has $\le 2$ days remaining, a rose-pink blinking **"Refill Soon ⚠️"** alert is displayed to prompt a pharmacist follow-up.

### 1.2 History Surface
The patient clicks the "History" tab to view a chronological index of all past clinical consultations:
- Each log entry displays the final diagnosis, date, attending doctor, and safety status badge at the time of that encounter.
- Provides a one-tap **"View SOAP Note"** action to load the immutable clinical record in a read-only modal overlay.

### 1.3 Schedule Surface & Stepped Booking Flow
The patient clicks the "Schedule" tab to review their upcoming visits, cancel/reschedule active ones, or book new visits.
- ** Stepped Booking Flow (4 Steps):**
  - **Trigger:** Click "Book Appointment" on the Schedule tab, "Initiate Booking Flow" on the Overview card, or "Book Visit Now" on the empty-state prompt.
  - **Step 1 — Select Doctor:** Displays a searchable directory of available licensed doctors with their titles, specialties, primary facilities, and counties.
  - **Step 2 — Select Date:** Displays available dates for the selected doctor. Weekends and non-working days are visually disabled.
  - **Step 3 — Select Time Slot:** Displays morning and afternoon booking slots. Selecting a slot progresses the user.
  - **Step 4 — Confirm Booking:** Displays a summary of the doctor, facility, date, and selected slot. Defaults to "General Consultation" but allows the user to select "Follow Up," "Lab Review," or "Specialist."
  - **Conflict Prevention:** When "Confirm Visit" is clicked, the system runs an API double-booking check. If another patient booked the slot in the interim, it prompts an error and returns the patient to Step 3.
  - **Offline/Connectivity Resilience:** If a network drop occurs mid-flow, the Zustand store caches the selections and displays a "Retry Sync" banner without losing the patient's selected doctor or date.

### 1.4 Reschedule Flow
Triggered by clicking "Reschedule" on any active appointment card:
- Reuses Steps 2 and 3 of the Booking Flow (date and time selection) for the same doctor already assigned to that appointment.
- On the confirmation screen, it displays the original schedule alongside the new proposed date/time so the patient can compare what is changing.
- Confirming updates the local store state and refreshes the database.

### 1.5 Cancellation Flow
Triggered by clicking "Cancel" on any active appointment card:
- Opens a modal showing the doctor, date, and time being cancelled.
- Displays a clear warning: *"Warning: Your selected slot will be released back to the facility's pool."*
- Prompts an optional cancellation reason.
- User must explicitly confirm the cancellation. Accidental one-tap cancellations are blocked.

---

## 2. Doctor User Flows

A doctor is a verified practitioner. Their session, earnings, and metrics are completely separate from patients. Patient names or identities are hidden from the doctor, utilizing a `patientToken` (`PT-YYYYMMDD-XXX`) to protect privacy.

### 2.1 Onboarding & Verification
- The doctor registers with their full name, license number, county, and specialty.
- The account is initialized in a `pending` verification state.
- The doctor can log in but **cannot receive booking requests or open encounters** until an administrator verifies their license credentials and updates their status to `verified`.

### 2.2 Day-to-Day Dashboard Workspace
Upon login, the verified doctor's workspace displays active clinical metrics, incoming requests, and epidemiological warnings:
- **Header Panel:** Displays their name, persistent NPR ID (`NPR-XXXXX`), date/time in `Africa/Nairobi`, county, and verification status. Includes a "Go Offline" toggle.
- **Geospatial Alert Banner:** Warns the doctor of active disease outbreaks (e.g. Malaria, Typhoid spike) matching their county and sub-county. The banner is dismissible for the active session.
- **Booking Requests Panel:** Shows incoming patient booking requests. Shows patient token, complaint, requested slot, and a **"Returning Patient"** label if a prior finalized encounter exists with that token. No other history is shown before accepting.
  - **Accept Action:** Transitions booking status to `accepted` and automatically creates an `Encounter` record in the `awaiting` state.
  - **Decline Action:** Sets status to `declined` and prompts a decline reason. This is a terminal state.
- **Today's Encounter Queue:** Lists today's confirmed and awaiting consultations, showing patient token, complant, scheduled time, and safety status.
  - **Open Action:** Sets the encounter to `in_progress` and launches the active **Encounter Workspace**.
  - **Cancel Action:** Cancels the encounter, requiring a reason, and releases the booking slot.

### 2.3 Encounter Workspace
This is the core clinical environment, visible only to the owning doctor:
- **Patient Submission Panel:** Read-only summary of the chief complaint, patient notes, and vitals captured at booking. Any vital out of normal range is highlighted in rose-pink.
- **Triple-Agent Audit Panel:** Displays the results of the automated KSTG-2025 clinical audit debate across three collapsible cards:
  - **1. Proposer Card:** The proposed diagnosis and management plan (e.g., Artemether-Lumefantrine for Malaria) with a high-confidence indicator and page-level KSTG landmark references.
  - **2. Adversary Card:** Raises critical red flags, diagnostic reasoning gaps, or missing tests (e.g. warning that Malaria shouldn't be diagnosed without an mRDT test).
  - **3. Socratic Mediator Card:** Synthesizes the debate, outputs the mediated safety status (STABLE, MONITOR, HIGH RISK, CRITICAL), and compiles the recommended SOAP note draft.
- **Clinical Override Action:** If the doctor disagrees with the AI safety status or treatment, they click "Initiate Clinical Override." They must input their chosen treatment and a **mandatory detailed rationale**. This saves a permanent `OverrideEvent` for audit logs and sets the encounter's `hasOverride` flag to `true`.
- **SOAP Note Panel:** Displays the auto-generated SOAP note. The doctor can edit any section (Subjective, Objective, Assessment, Plan). If edited:
  - The system automatically backs up the original AI note into `originalNote` and sets `editedByDoctor` to `true`.
- **Modify vs. Finalise:**
  - **Modify:** Saves a working draft, keeping the encounter status as `in_progress`.
  - **Finalise and Lock:** Permanently seals the record.
    - Transitions encounter status to `finalised` (terminal). No further writes or edits are allowed.
    - Creates a `doctor_earnings` record (KES 10,000 billing entry).
    - Updates `doctor_analytics` (decreases KSTG adherence rate if an override was used, updates condition frequencies).
    - Sets the booking status to `completed`.

### 2.4 Performance Analytics & Earnings (Private)
- **Performance Analytics Tab:** Strictly private to the doctor. Displays total encounters, KSTG adherence rate (percentage of encounters without overrides), override rates, and average consultation duration. Renders custom responsive inline SVG charts of 30-day encounter trends and condition ratios.
- **Earnings and Billing Tab:** Displays billing logs with payment status (Pending, Paid, Disputed, Refunded). Summarizes earned this month, pending, and cumulative all-time billing totals in KES. The export button is locked with a tooltip explaining that official export requires KMPDC financial year audit clearance.
- **Override Audit Tab:** Summarizes the chronological list of all overrides logged by this doctor (showing what was recommended, what was chosen, and the doctor's rationale) for supervisor review.

---

## 3. Offline & Synchronization Sync State Machine

Intermittent network connectivity in remote Kenyan facilities is handled gracefully:
- **Go Offline Toggle:** When checked, the Zustand store switches `syncStatus` to `"Offline"`.
- **Queued Actions:** While offline, all write actions (accepting/declining bookings, saving SOAP drafts, finalising, logging overrides) bypass fetch commands. The store automatically appends the operation (endpoint and payload) to a local `offlineQueue` array in `localStorage` and optimistically updates the local UI lists (e.g. moving a booking to the queue list, marking an encounter finalised).
- **Persistent Footer:** The indicator footer displays `"Offline"` and shows the count of unsynced operations.
- **Replay Sync:** When "Go Offline" is unchecked, the store triggers `syncOfflineQueue()`. It transitions the footer state to `"Syncing"` with animation, replays each queued operation sequentially to the server REST API, clears the queue, and updates the state to `"Synced"` with a new timestamp. If a network error occurs mid-sync, it gracefully fails, halts the loop, and reverts to `"Error"` state, safely preserving the remaining unsynced queue locally.
