import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
const base = process.env.LIVE ? 'https://ruben-healthtech.vercel.app/' : new URL('../index.html', import.meta.url).href;
try {
  for (const width of [1280, 390, 768, 320]) {
    const page = await browser.newPage({viewport: {width, height: 850}});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https?:/, r => r.request().url().startsWith(base) ? r.continue() : r.abort());
    await page.goto(base + '#cv');
    const cv = page.locator('#view-cv');
    assert.doesNotMatch(await cv.innerText(), /LinkedIn Profile|Print PDF|international upbringing|Île-de-France|Open to VC/i);
    assert.equal(await cv.locator('h2').first().innerText(), 'Experience');
    assert.equal(await cv.locator('img').evaluateAll(imgs => imgs.every(i => i.naturalWidth && i.src.includes('/assets/cv/'))), true);
    assert.equal(await cv.locator('#cv-activities img').count(), 1);
    assert.equal(await cv.evaluate(el => el.scrollWidth <= el.clientWidth), true);
    if (process.env.SHOTS) await page.screenshot({path: `${process.env.SHOTS}/cv-${width}.png`, fullPage:true});
    for (const id of ['education', 'awards', 'activities', 'media', 'experience']) {
      await cv.locator(`a[href="#cv/${id}"]`).click();
      await page.waitForFunction(id => document.activeElement.id === `cv-${id}`, id);
      assert.ok((await page.locator(`#cv-${id}`).boundingBox()).y >= 0);
    }
    assert.deepEqual(errors, []);
    console.log(width, 'CV passed');
    await page.close();
  }
} finally { await browser.close(); }
