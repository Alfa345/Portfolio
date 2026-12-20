import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { join } from 'node:path';

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
try {
  for (const width of [1280, 390, 768]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack));
    // No API calls or third-party assets: the layout must work on its own.
    const base = process.env.LIVE ? 'https://ruben-healthtech.vercel.app/' : new URL('../index.html', import.meta.url).href;
    await page.route(/^https?:/, route => process.env.LIVE && route.request().url().startsWith(base) ? route.continue() : route.abort());
    await page.goto(base + '#notes');
    const notes = await page.evaluate(() => PORTFOLIO_DATA.notes);
    const categories = await page.locator('[data-note-cat]').evaluateAll(nodes => nodes.map(n => n.dataset.noteCat));
    assert.deepEqual(new Set(categories), new Set(['All', ...notes.map(n => n.category)]));
    const links = page.locator('#notes-list a');
    assert.equal(await links.count(), notes.length);
    if (process.env.SHOTS) await page.screenshot({ path: join(process.env.SHOTS, `notes-${width}.png`) });
    const other = notes.find(n => n.category !== 'Languages');
    const language = notes.find(n => n.category === 'Languages');
    await page.locator('[data-note-cat="Languages"]').click();
    assert.equal(await links.count(), notes.filter(n => n.category === 'Languages').length);
    const search = page.locator('#note-search');
    await search.fill(language.title.toUpperCase());
    assert.equal(await links.count(), 1);
    await links.first().click();
    await page.waitForURL(`**#notes/${language.id}`);
    await page.waitForSelector('#note-reader:focus');
    assert.equal(await page.locator('#note-reader h2').textContent(), language.title);
    if (width < 768) assert.ok((await page.locator('#note-reader').boundingBox()).y < 900);
    await search.fill('no-matching-note-12345');
    assert.equal(await links.count(), 0);
    assert.equal(new URL(page.url()).hash, '#notes');
    await page.locator('#note-clear').click();
    assert.equal(await links.count(), notes.length);
    await page.locator('[data-note-cat="Languages"]').click();
    await page.evaluate(id => { location.hash = `notes/${id}`; }, other.id);
    await page.waitForFunction(title => document.querySelector('#note-reader h2')?.textContent === title, other.title);
    assert.equal(await page.locator('[data-note-cat][aria-pressed=true]').textContent(), 'All');
    for (const route of ['home', 'market', 'beliefs', 'memos', 'sourcing', 'notes', 'cv', 'coffee']) {
      await page.evaluate(hash => { location.hash = hash; }, route);
      await page.waitForSelector(`#view-${route}.active`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${route} overflows at ${width}px`);
    }
    await page.evaluate(() => { location.hash = 'market'; });
    await page.waitForFunction(() => window.MarketDashboard && document.querySelector('#mkt-panel-briefing').textContent.trim());
    const brief = page.locator('#research-brief');
    await brief.getByRole('heading', { name: /France-first/ }).waitFor();
    assert.ok(await brief.locator('a[href^="https://"]').count() >= 5);
    await brief.getByRole('link', { name: 'Owkin financial diligence' }).click();
    await page.waitForURL('**#memos/owkin');
    await page.getByRole('heading', { name: 'Owkin', exact: true }).waitFor();
    assert.match(await page.locator('#memo-content').textContent(), /Not disclosed/);
    const cases = await page.evaluate(() => Object.entries(HEALTH_RESEARCH.memos).map(([id, m]) => [id, m.name]));
    assert.deepEqual(cases.map(([id]) => id), ['owkin', 'waiv', 'nabla', 'resilience']);
    for (const [id, name] of cases) {
      await page.locator(`[data-memo-tab="${id}"]`).click();
      await page.locator('#memo-content').getByRole('heading', { name, exact: true }).waitFor();
      assert.equal(await page.locator('#memo-tabs [aria-current="page"]').textContent(), name);
      assert.ok(await page.locator('#memo-content tbody tr').count() >= 2);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} overflows at ${width}px`);
      assert.match(await page.locator('#memo-content').innerText(), /What would change my mind/);
    }
    await page.getByRole('link', { name: 'Sourcing watchlist' }).click();
    await page.locator('#sourcing-list').getByRole('link', { name: 'Owkin financial diligence' }).waitFor();
    for (const [selector, expected] of [['#research-brief', 8], ['#sourcing-list', 10], ['#market-map-grid', 8]]) {
      assert.equal(await page.locator(`${selector} article`).count(), expected, selector);
    }
    await page.goto(new URL('tools.html', base).href);
    await page.locator('#val-pre').fill('12');
    assert.equal(await page.locator('#out-val-post').textContent(), '€14.00M');
    assert.deepEqual(errors, []);
    console.log(`${width}px: Notes, portfolio routes and calculator passed`);
    await page.close();
  }
} finally {
  await browser.close();
}
