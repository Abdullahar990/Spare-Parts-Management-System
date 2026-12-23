import { expect, menu, sheet, start, test } from './fixtures.mjs';

// Fixed day and fixed data, so only a change to the interface changes a picture.
const NOW = new Date('2027-01-15T12:00:00Z');

async function shot(page, name) {
  await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(`${name}.png`);
}

for (const colorScheme of ['light', 'dark']) {
  test(`@screens ${colorScheme}`, async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Start demo' })).toBeEnabled();
    await shot(page, `start-${colorScheme}`);
    await start(page);
    await page.mouse.move(0, 0);
    await shot(page, `products-${colorScheme}`);
    await page.evaluate(() => scrollTo({ top: 300, behavior: 'instant' }));
    await shot(page, `products-scrolled-${colorScheme}`);
    await menu(page);
    await shot(page, `menu-${colorScheme}`);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Alternator' }).click();
    await expect(sheet(page)).toBeVisible();
    await shot(page, `sheet-${colorScheme}`);
    for (const [path, name] of [['/suppliers', 'suppliers'], ['/dashboard', 'overview']]) {
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      await page.mouse.move(0, 0);
      await shot(page, `${name}-${colorScheme}`);
    }
  });
}
