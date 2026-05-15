import { afterEach, describe, test } from 'node:test';
import { JSDOM } from 'jsdom';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

/** @type {JSDOM | undefined} */
let dom;

async function loadSite() {
  const html = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
  dom = new JSDOM(html, { url: 'http://localhost/' });

  Object.defineProperty(globalThis, 'window', { value: dom.window, configurable: true });
  Object.defineProperty(globalThis, 'document', { value: dom.window.document, configurable: true });
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
  Object.defineProperty(globalThis, 'HTMLElement', { value: dom.window.HTMLElement, configurable: true });
  Object.defineProperty(globalThis, 'Node', { value: dom.window.Node, configurable: true });
  Object.defineProperty(globalThis, 'getComputedStyle', {
    value: dom.window.getComputedStyle.bind(dom.window),
    configurable: true
  });

  await import(`../../main.js?test=${Date.now()}`);

  return dom.window.document;
}

afterEach(() => {
  if (dom) {
    dom.window.close();
    dom = undefined;
  }
});

describe('Nyota Health landing page', () => {
  test('renders the core content', async () => {
    const document = await loadSite();

    assert.match(document.querySelector('h1')?.textContent ?? '', /coordinate care with clarity/i);
    assert.match(document.querySelector('.hero-actions [href="#contact"]')?.textContent ?? '', /book a demo/i);
    assert.match(document.querySelector('#platform')?.textContent ?? '', /unified coordination/i);
    assert.equal(document.querySelector('[data-year]')?.textContent, String(new Date().getFullYear()));
  });

  test('mobile menu toggles from the button', async () => {
    const document = await loadSite();
    const currentDom = dom;
    const button = document.querySelector('[data-nav-toggle]');
    const nav = document.querySelector('#primary-navigation');

    assert.ok(currentDom);

    assert.equal(button?.getAttribute('aria-expanded'), 'false');
    assert.equal(nav?.getAttribute('data-collapsed'), 'true');

    button?.dispatchEvent(new currentDom.window.MouseEvent('click', { bubbles: true }));

    assert.equal(button?.getAttribute('aria-expanded'), 'true');
    assert.equal(nav?.getAttribute('data-collapsed'), 'false');

    button?.dispatchEvent(new currentDom.window.MouseEvent('click', { bubbles: true }));

    assert.equal(button?.getAttribute('aria-expanded'), 'false');
    assert.equal(nav?.getAttribute('data-collapsed'), 'true');
  });
});
