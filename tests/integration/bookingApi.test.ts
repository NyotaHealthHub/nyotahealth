import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { type Server } from 'node:http';
import mongoose from 'mongoose';

import { startServer } from '../../server.js';

let server: Server | undefined;
let baseUrl = '';

void describe('ExpressJS Bookings REST API Integration Suite', () => {
  before(async () => {
    // Start the production Express server on a random free port
    const handle = await startServer({
      port: 0,
      appRoot: resolve(process.cwd(), 'dist')
    });
    server = handle.server;
    baseUrl = handle.url;
  });

  after(async () => {
    // Teardown HTTP server
    if (server) {
      const currentServer = server;
      await new Promise<void>((resolvePromise) => currentServer.close(() => resolvePromise()));
      server = undefined;
    }
    // Disconnect Mongoose pool to exit loop instantly
    await mongoose.disconnect();
  });

  void test('Booking lifecycle - successful booking, double-booking prevention, accept & decline workflows', async () => {
    const headers = {
      'Content-Type': 'application/json',
      'x-user-email': 'patient-integration-test@nyotahealth.com'
    };

    // 1. GET /api/patient/me (Hydrates patient profile)
    const patResponse = await fetch(`${baseUrl}/api/patient/me`, { headers });
    const patData = await patResponse.json();
    assert.equal(patResponse.status, 200);
    assert.equal(patData.success, true);
    assert.ok(patData.patient);
    const patientId = patData.patient._id;

    // 2. GET /api/doctors (Fetches available practitioners)
    const docResponse = await fetch(`${baseUrl}/api/doctors`, { headers });
    const docData = await docResponse.json();
    assert.equal(docResponse.status, 200);
    assert.equal(docData.success, true);
    assert.ok(docData.doctors.length > 0);

    const doctor = docData.doctors[0];
    const doctorId = doctor._id;
    const facilityId = doctor.facilities[0]?._id || doctor.facilities[0];

    // Define a unique scheduled time slot that won't collide with past test runs
    const randomDays = 2 + Math.floor(Math.random() * 1000); // 2 to 1002 days in the future
    const randomHour = 8 + Math.floor(Math.random() * 10); // 8:00 to 18:00
    const randomMinute = Math.floor(Math.random() * 2) * 30; // 0 or 30
    const scheduledAt = new Date();
    scheduledAt.setDate(scheduledAt.getDate() + randomDays);
    scheduledAt.setHours(randomHour, randomMinute, 0, 0);

    // 3. POST /api/patient/appointments (Book New Appointment)
    const bookingPayload = {
      doctorId,
      facilityId,
      appointmentType: 'general_consultation',
      scheduledAt: scheduledAt.toISOString()
    };

    const firstBookingResponse = await fetch(`${baseUrl}/api/patient/appointments`, {
      method: 'POST',
      headers,
      body: JSON.stringify(bookingPayload)
    });
    const firstBookingData = await firstBookingResponse.json();

    assert.equal(firstBookingResponse.status, 200);
    assert.equal(firstBookingData.success, true);
    assert.ok(firstBookingData.appointment);
    assert.equal(firstBookingData.appointment.status, 'pending');

    // 4. Double-Booking Conflict Guard (Attempt same slot again)
    const duplicateBookingResponse = await fetch(`${baseUrl}/api/patient/appointments`, {
      method: 'POST',
      headers,
      body: JSON.stringify(bookingPayload)
    });
    const duplicateBookingData = await duplicateBookingResponse.json();

    assert.equal(duplicateBookingResponse.status, 409); // 409 Conflict
    assert.equal(duplicateBookingData.success, undefined);
    assert.ok(duplicateBookingData.error.includes('already booked'));

    // 5. GET /api/doctor/bookings (Doctor reads pending requests)
    const docHeaders = {
      'Content-Type': 'application/json',
      'x-doctor-id': 'NPR-20261'
    };
    const bookingsResponse = await fetch(`${baseUrl}/api/doctor/bookings`, { headers: docHeaders });
    const bookingsData = await bookingsResponse.json();

    assert.equal(bookingsResponse.status, 200);
    assert.equal(bookingsData.success, true);
    assert.ok(bookingsData.bookings.length > 0);

    // Find our newly booked pending request
    const pendingBooking = bookingsData.bookings.find(
      (b: any) => b.patientToken === patData.patient.patientToken || b.chiefComplaint === 'Severe shivering and fever'
    ) || bookingsData.bookings[0];

    assert.ok(pendingBooking);

    // 6. POST /api/doctor/bookings/:id/accept (Accept Workflow)
    const acceptResponse = await fetch(`${baseUrl}/api/doctor/bookings/${pendingBooking._id}/accept`, {
      method: 'POST',
      headers: docHeaders
    });
    const acceptData = await acceptResponse.json();

    assert.equal(acceptResponse.status, 200);
    assert.equal(acceptData.success, true);
    assert.equal(acceptData.booking.status, 'accepted');
    assert.ok(acceptData.encounter);
    assert.equal(acceptData.encounter.status, 'awaiting');

    // 7. POST /api/doctor/bookings/:id/decline (Decline Workflow)
    // Create another randomized quick booking to test decline without slot conflicts
    const randomDaysDecline = 5 + Math.floor(Math.random() * 1000);
    const randomHourDecline = 8 + Math.floor(Math.random() * 10);
    const randomMinuteDecline = Math.floor(Math.random() * 2) * 30;
    const quickSlot = new Date();
    quickSlot.setDate(quickSlot.getDate() + randomDaysDecline);
    quickSlot.setHours(randomHourDecline, randomMinuteDecline, 0, 0);

    const declineBookingResponse = await fetch(`${baseUrl}/api/patient/appointments`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        doctorId,
        facilityId,
        appointmentType: 'follow_up',
        scheduledAt: quickSlot.toISOString()
      })
    });
    const declineBookingData = await declineBookingResponse.json();

    const bookingsForDeclineResponse = await fetch(`${baseUrl}/api/doctor/bookings`, { headers: docHeaders });
    const bookingsForDeclineData = await bookingsForDeclineResponse.json();
    const pendingForDecline = bookingsForDeclineData.bookings.find(
      (b: any) => b.bookingRef === declineBookingData.appointment.bookingRef
    ) || bookingsForDeclineData.bookings[0];

    // Decline request with reason
    const declineResponse = await fetch(`${baseUrl}/api/doctor/bookings/${pendingForDecline._id}/decline`, {
      method: 'POST',
      headers: docHeaders,
      body: JSON.stringify({ reason: 'Practitioner capacity limit reached' })
    });
    const declineData = await declineResponse.json();

    assert.equal(declineResponse.status, 200);
    assert.equal(declineData.success, true);
    assert.equal(declineData.booking.status, 'declined');
    assert.equal(declineData.booking.declineReason, 'Practitioner capacity limit reached');
  });
});
