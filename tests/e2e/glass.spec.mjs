import { expectGlassContrast, expectSheetKeyboard, expectTouchTargets, withoutBackdropFilter } from '../checks.mjs';
import { expect, menu, sheet, start, test } from './fixtures.mjs';

for (const colorScheme of ['light', 'dark']) {
  test(`${colorScheme}: text keeps its contrast on the bars, menu, sheets and start panel`, async ({ page, viewport }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await page.goto('/');
    await expectGlassContrast(page, '.welcome');
    await start(page);
    await expectGlassContrast(page, 'header.top');
    if (viewport.width < 700) await expectGlassContrast(page, 'nav.tabs');
    await menu(page);
    await expectGlassContrast(page, '.menu');
    await page.keyboard.press('Escape');
    for (const name of ['Add product', 'Alternator']) {
      await page.getByRole('button', { name, exact: true }).click();
      await expectGlassContrast(page, 'dialog.sheet');
      await page.keyboard.press('Escape');
    }
  });
}

test('keyboard: sheets hold focus and Esc returns it', async ({ page }) => {
  await start(page);
  for (const name of ['Add product', 'Alternator']) {
    await expectSheetKeyboard(page, page.getByRole('button', { name, exact: true }), sheet(page));
  }
});

test('a row click opens the sheet, and focus comes back to the name', async ({ page }) => {
  await start(page);
  await page.locator('main .data tbody tr').first().locator('.col-stock').click();
  await expect(sheet(page).getByRole('heading', { name: 'Edit product' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Air filter' })).toBeFocused();
});

test('keyboard: the menu takes focus and Esc gives it back', async ({ page }) => {
  await start(page);
  const button = page.getByRole('button', { name: 'Display options' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('switch', { name: 'Dark appearance' })).toBeFocused();
  await expectTouchTargets(page);
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(page.getByRole('switch')).toBeHidden();
});

test('the theme switch is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await start(page);
  await menu(page);
  await page.getByRole('switch', { name: 'Dark appearance' }).check();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

// One edit from start to end, with a preference switched on.
async function edit(page) {
  await start(page);
  await page.getByRole('button', { name: 'Alternator' }).click();
  await sheet(page).getByLabel('Stock').fill('30');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toBeHidden();
  await expect(page.locator('main tr', { hasText: 'Alternator' })).toContainText('30');
}
const solid = (page) => page.getByRole('banner').evaluate((el) => {
  const s = getComputedStyle(el);
  return s.backdropFilter === 'none' || s.webkitBackdropFilter === 'none';
});

test('reduced motion: nothing animates and editing works', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await edit(page);
  expect(await page.getByRole('banner').evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration))).toBeLessThan(0.01);
});

test('more contrast: solid bars and editing works', async ({ page }) => {
  await page.emulateMedia({ contrast: 'more' });
  await edit(page);
  expect(await solid(page)).toBe(true);
});

test('forced colours: editing works', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await edit(page);
});

test('reduced transparency: solid bars, no lens', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can emulate this preference');
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  await edit(page);
  expect(await solid(page)).toBe(true);
  await expect(page.locator('body > svg filter')).toHaveCount(0);
});

test('no backdrop-filter: solid bars and editing works', async ({ page }) => {
  await withoutBackdropFilter(page);
  await edit(page);
  expect(await solid(page)).toBe(true);
});
