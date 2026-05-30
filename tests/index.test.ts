// Unified Test Orchestrator
// Runs all test suites sequentially to prevent database connection pool or server port collisions.

import './unit/auth.test.js';
import './unit/modules.test.js';
import './unit/dashboardStore.test.js';
import './unit/doctorDashboard.test.js';
import './unit/encounterService.test.js';
import './patient/patientFlow.test.js';
import './doctor/doctorFlow.test.js';
import './integration/site.test.js';
import './integration/server.test.js';
import './integration/bookingApi.test.js';
