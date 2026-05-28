import { setupMobileNavigation } from './modules/navigation.js';
import { renderCurrentYear } from './modules/year.js';
import { createFirebaseConfig } from './config/firebase.js';
import { initializeFirebaseClient } from './services/firebase.js';
import { setupTenantAuthPanel } from './modules/auth.js';

export function bootstrapApp(root: Document = document): void {
  renderCurrentYear(root);
  setupMobileNavigation(root);
}

const firebaseClient = initializeFirebaseClient(createFirebaseConfig(import.meta.env));
bootstrapApp(document);
setupTenantAuthPanel(firebaseClient, document);
