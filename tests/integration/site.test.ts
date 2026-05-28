import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

void describe('Nyota Health build', () => {
  void test('emits a React mount point and Vite entry script', async () => {
    const html = await readFile(new URL('../../dist/index.html', import.meta.url), 'utf8');

    assert.match(html, /<div id="root"><\/div>/);
    assert.match(html, /<script type="module" (?:crossorigin )?src="(?:\/src\/main\.tsx|\/assets\/index-[A-Za-z0-9_-]+\.js)"><\/script>/);
  });

  void test('keeps the landing shell minimal for client rendering', async () => {
    const html = await readFile(new URL('../../dist/index.html', import.meta.url), 'utf8');

    assert.doesNotMatch(html, /coordinate care with clarity/i);
    assert.doesNotMatch(html, /sign in to your account/i);
  });
});
