import assert from 'node:assert/strict';
import { test } from 'node:test';
import { JSDOM } from 'jsdom';

import { setupMobileNavigation } from '../../src/modules/navigation.js';
import { getCurrentYear, renderCurrentYear } from '../../src/modules/year.js';

test('getCurrentYear returns the year from a date', () => {
  assert.equal(getCurrentYear(new Date('2026-05-15T00:00:00Z')), 2026);
});

test('renderCurrentYear updates the target node', () => {
  const dom = new JSDOM('<span data-year></span>');

  renderCurrentYear(dom.window.document, new Date('2025-01-01T00:00:00Z'));

  assert.equal(dom.window.document.querySelector('[data-year]')?.textContent, '2025');
});

test('setupMobileNavigation toggles the collapsed state', () => {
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
