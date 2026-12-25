import { expect, menu, nav, once, sheet, start, test } from './fixtures.mjs';

once();

const lines = (locator) => locator.evaluate((el) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
});

test.describe(() => {
  test.use({ allow: /404/ });
  test('an unknown address gets a page with a way back', async ({ page }) => {
    await page.goto('/nothing-here');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to the start page' }).click();
    await expect(page.getByRole('button', { name: 'Start demo' })).toBeVisible();
  });
});

test('long numbers stay on one line, and suppliers keep their email on one line', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Alternator', exact: true }).click();
  await sheet(page).getByLabel('Price').fill('99999999.99');
  await sheet(page).getByLabel('Stock').fill('1000000');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toBeHidden();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await lines(page.locator('main tr', { hasText: 'Alternator' }).locator('.stock .count')), `stock at ${width}`).toBe(1);
  }
  await nav(page, 'Overview').click();
  for (const width of [320, 768, 1024]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await lines(page.locator('.panel .big').last()), `stock value at ${width}`).toBe(1);
  }
  await nav(page, 'Suppliers').click();
  await page.getByRole('button', { name: 'Add supplier' }).click();
  await sheet(page).getByLabel('Name').fill('L'.repeat(80));
  await sheet(page).getByLabel('Location').fill('Q'.repeat(80));
  await sheet(page).getByLabel('Email').fill(`${'x'.repeat(100)}@example.com`);
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toBeHidden();
  // The filter for that supplier stays one line high.
  await page.locator('main tr', { hasText: 'LLLL' }).locator('.col-count a').click();
  for (const width of [320, 768]) {
    await page.setViewportSize({ width, height: 900 });
    expect((await page.getByRole('button', { name: /^Supplier: L/ }).boundingBox()).height, `filter at ${width}`).toBeLessThanOrEqual(48);
  }
  await nav(page, 'Suppliers').click();
  // Also in Inter, which visitors without the Apple font get. It is wider.
  await page.addStyleTag({ content: ':root { --font: var(--font-inter) !important; }' });
  for (const width of [768, 1024]) {
    await page.setViewportSize({ width, height: 1024 });
    await expect.poll(() => lines(page.getByRole('link', { name: 'info@chenab-bearings.example' })), `email at ${width}`).toBe(1);
  }
});

test.describe(() => {
  test.use({ allow: /500/ });
  test('the supplier sort buttons share one line at 320, and "Try again" fills its own line', async ({ page, db }) => {
    await start(page, '/suppliers');
    await page.setViewportSize({ width: 320, height: 640 });
    const tops = await page.locator('main .data th button:visible').evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)));
    expect(new Set(tops).size).toBe(1);
    const boxes = await page.locator('main .data th button:visible').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().toJSON()));
    boxes.slice(1).forEach((b, i) => expect(b.left - boxes[i].right, 'room between sort buttons').toBeGreaterThanOrEqual(8));
    await page.getByRole('button', { name: 'Chenab Bearings' }).click();
    const rows = await sheet(page).locator('.sheet-actions .btn').evaluateAll((all) => all.map((b) => Math.round(b.getBoundingClientRect().top)));
    expect(new Set(rows).size, 'Delete, Cancel and Save share a line').toBe(1);
    await page.keyboard.press('Escape');
    db.fail(/rest/, 500);
    await menu(page, 'Reset demo data');
    await sheet(page).getByRole('button', { name: 'Reset' }).click();
    await expect(page.locator('.note')).toBeAttached();
    await page.keyboard.press('Escape');
    const [note, button] = await Promise.all([page.locator('.note'), page.locator('.note .btn')].map((l) => l.boundingBox()));
    expect(button.width).toBeGreaterThanOrEqual(note.width - 40);
  });
});

// GitHub's machines and many phones have no Apple font; Verdana is about the widest stand-in.
test('the filter labels fit their thirds at 320 in a wide font', async ({ page }) => {
  await start(page);
  await page.addStyleTag({ content: '* { font-family: Verdana, sans-serif !important }' });
  await page.setViewportSize({ width: 320, height: 640 });
  const spills = await page.locator('main .segmented button').evaluateAll((all) => all.filter((b) => b.scrollWidth > b.clientWidth).map((b) => b.textContent));
  expect(spills).toEqual([]);
});
