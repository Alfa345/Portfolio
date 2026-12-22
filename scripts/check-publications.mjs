import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const width of [390, 768, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, route => route.abort());
    for (const name of ['global', 'openai', 'deepmind', 'anthropic', 'timeline']) {
      await page.goto(new URL(`../reports/${name}.html`, import.meta.url).href);
      assert.equal(await page.locator('h1').count(), 1);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} overflows at ${width}px`);
    }
    assert.equal(await page.locator('.milestone:visible').count(), 62);
    await page.locator('[data-lab=OpenAI]').click();
    assert.equal(await page.locator('.gdm.milestone:visible').count(), 0);
    await page.locator('#reset').click();
    await page.getByRole('searchbox').fill('CryoAnalysisBench');
    assert.equal(await page.locator('.milestone:visible').count(), 1);
    await page.locator('.milestone:visible summary').click();
    await page.locator('.milestone:visible .citation').first().click();
    assert.match(new URL(page.url()).hash, /^#ref-/);
    assert.deepEqual(errors, []);
    console.log(`${width}px: five report pages, organisation filter, search and citation navigation passed`);
    await page.close();
  }
} finally { await browser.close(); }
