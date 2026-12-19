import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

for (const page of ['index.html', 'tools.html']) {
  test(`${page} loads prebuilt local utilities without a runtime compiler`, async () => {
    const html = await readFile(new URL(`../${page}`, import.meta.url), 'utf8');
    assert.ok(!html.includes('cdn.tailwindcss.com'), 'Tailwind CDN still required');
    assert.ok(html.includes('href="css/utilities.css"'));
    const css = await readFile(new URL('../css/utilities.css', import.meta.url), 'utf8');
    assert.ok(css.includes('.hidden{display:none}'));
    assert.ok(css.includes('.grid{display:grid}'));
  });
}
