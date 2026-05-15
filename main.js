// @ts-check

import { setupMobileNavigation } from './src/modules/navigation.js';
import { renderCurrentYear } from './src/modules/year.js';

renderCurrentYear(document);
setupMobileNavigation(document);
