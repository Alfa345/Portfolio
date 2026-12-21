// Visuals Test: Verify chart interactivity and data integrity
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  await page.goto('http://localhost:8000/#market');
  await page.emulateMedia({ colorScheme: 'dark' });
  
  // Test StockChart integration
  const chart = page.locator('#index-report-chart');
  await chart.locator('svg').waitFor();
  assert.notEqual(await chart.locator('text').first().evaluate(n => getComputedStyle(n).fill), 'rgb(0, 0, 0)');
  const frame = chart.locator('.rv-frame');
  await frame.focus();
  await frame.press('ArrowDown');
  assert.match(await chart.locator('[role=tooltip]').innerText(), /Germany/);
  await frame.press('Escape');
  assert.ok(await chart.locator('[role=tooltip]').isHidden());
  await chart.getByRole('button', { name: 'Companies' }).click();
  assert.ok(await chart.getByText('Resilience Care', {exact:true}).isVisible());
  assert.ok(await chart.locator('svg').count() > 0, 'StockChart SVG not rendered');
  
  await page.setViewportSize({width:390, height:844});
  const menu = page.getByRole('button', {name:'Toggle Menu'});
  assert.ok(await menu.isVisible(), 'mobile navigation missing');
  await menu.click();
  await page.locator('[data-nav=home]').click();
  await page.waitForSelector('#view-home.active');
  assert.equal(await menu.getAttribute('aria-expanded'), 'false');

  // Test Tooling Chart (Unit Economics)
  await page.goto('http://localhost:8000/tools.html');
  const ueChart = page.locator('#ue-visual-chart');
  await ueChart.waitFor();
  
  // Interactivity: Update values and check if chart reacts
  const arrInput = page.locator('#ue-arr');
  const growthInput = page.locator('#ue-growth');
  
  const initialData = await ueChart.evaluate(el => el.innerHTML);
  await arrInput.fill('800000');
  await growthInput.fill('12');
  
  const updatedData = await ueChart.evaluate(el => el.innerHTML);
  assert.notEqual(initialData, updatedData, 'Tooling chart did not update on input change');
  
  console.log('Visuals tests passed: Charts rendered and reactive');
} finally {
  await browser.close();
}
