import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

import { environment } from '../../src/config/env.js';
import { createFirebaseConfig } from '../../src/config/firebase.js';
import { setupMobileNavigation } from '../../src/modules/navigation.js';
import { getCurrentYear, renderCurrentYear } from '../../src/modules/year.js';

void test('firebase config is available to the frontend', () => {
  const config = createFirebaseConfig({
    VITE_FIREBASE_API_KEY: 'AIzaSyAWgmT81-QermQIjUG-THGbmkvig18ui4w',
    VITE_FIREBASE_AUTH_DOMAIN: 'nyota-health-hub-476206.firebaseapp.com',
    VITE_FIREBASE_DATABASE_URL: 'https://nyota-health-hub-476206-default-rtdb.firebaseio.com',
    VITE_FIREBASE_PROJECT_ID: 'nyota-health-hub-476206',
    VITE_FIREBASE_STORAGE_BUCKET: 'nyota-health-hub-476206.firebasestorage.app',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '43346736304',
    VITE_FIREBASE_APP_ID: '1:43346736304:web:da6afbd3ed74e978433775',
    VITE_FIREBASE_MEASUREMENT_ID: 'G-LRNLGPLZP8'
  });

  assert.equal(config.apiKey, 'AIzaSyAWgmT81-QermQIjUG-THGbmkvig18ui4w');
  assert.equal(config.projectId, 'nyota-health-hub-476206');
});

void test('environment values are loaded from .env', () => {
  assert.equal(environment.host, '127.0.0.1');
  assert.equal(environment.port, 3000);
});

void test('getCurrentYear returns the year from a date', () => {
  assert.equal(getCurrentYear(new Date('2026-05-15T00:00:00Z')), 2026);
});

void test('renderCurrentYear updates the target node', () => {
  const dom = new JSDOM('<span data-year></span>');

  renderCurrentYear(dom.window.document, new Date('2025-01-01T00:00:00Z'));

  assert.equal(dom.window.document.querySelector('[data-year]')?.textContent, '2025');
});

void test('setupMobileNavigation toggles the collapsed state', () => {
  const dom = new JSDOM(`
    <button type="button" data-nav-toggle aria-expanded="false"></button>
    <nav id="primary-navigation" data-collapsed="true"></nav>
  `);

  setupMobileNavigation(dom.window.document);

  const button = dom.window.document.querySelector('[data-nav-toggle]');
  const nav = dom.window.document.querySelector('#primary-navigation');

  assert.equal(button?.getAttribute('aria-expanded'), 'false');
  assert.equal(nav?.getAttribute('data-collapsed'), 'true');

  button?.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));

  assert.equal(button?.getAttribute('aria-expanded'), 'true');
  assert.equal(nav?.getAttribute('data-collapsed'), 'false');
});
