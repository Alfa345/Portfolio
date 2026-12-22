import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const names = ['global','anthropic','openai','deepmind','timeline'];
test('Research is linked from Notes and CV without shipping source collections', () => {
  const page = read('index.html');
  for (const name of names) assert.ok(page.split('id="view-notes"')[1].split('id="view-cv"')[0].includes(`reports/${name}.html`), name);
  assert.ok(page.split('id="view-cv"')[1].includes('reports/anthropic.html'));
  for(const name of ['notes','notes2','notes3']) assert.ok(read('.vercelignore').split(/\r?\n/).includes(name+'/'));
});
for(const name of names) test(`${name}: citations resolve and sections are navigable`, () => {
  const html = read(`reports/${name}.html`);
  assert.ok(html.includes('id="references"'));
  const ids = [...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id),id);
  assert.ok(!/file:|notes[23]?\/|\.citations|localhost:/.test(html));
  if(name==='timeline') {
    const dates = [...html.matchAll(/data-date="([0-9-]+)"/g)].map(m=>m[1]);
    assert.equal(dates.length,62); assert.deepEqual(dates,[...dates].sort());
  }
});
