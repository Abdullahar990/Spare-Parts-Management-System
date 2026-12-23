import { expectAccessible, expectLayout, expectTouchTargets, WIDTHS } from '../checks.mjs';
import { expect, menu, once, rows, sheet, start, test } from './fixtures.mjs';

once();
test.use({ dbOptions: { long: true } });

const at = (path) => (page) => start(page, path);
const press = (path, name) => async (page) => {
  await start(page, path);
  await page.getByRole('button', { name, exact: true }).first().click();
  await expect(sheet(page)).toBeVisible();
};

// Every screen and open sheet: how to get there.
const SCREENS = {
  start: async (page) => { await page.goto('/'); await expect(page.getByRole('button', { name: 'Start demo' })).toBeEnabled(); },
  products: at('/products'),
  'no matches': async (page) => { await start(page, '/products?q=zzz'); },
  'supplier filter': async (page) => { await start(page, '/products?supplier=100'); await expect(rows(page)).toHaveCount(1); },
  suppliers: at('/suppliers'),
  overview: at('/dashboard'),
  menu: async (page) => { await start(page); await menu(page); },
  'add product': press('/products', 'Add product'),
  'edit product': press('/products', 'Alternator'),
  'edit supplier': press('/suppliers', 'Chenab Bearings'),
  'delete step': async (page) => { await press('/products', 'Alternator')(page); await sheet(page).getByRole('button', { name: 'Delete' }).click(); },
};

for (const [name, open] of Object.entries(SCREENS)) {
  test(`${name}: layout at every width and touch targets`, async ({ page }) => {
    await open(page);
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      // The preview on the start page is a picture of the app, not controls.
      await expectLayout(page, { ignore: '.preview' });
      if (name !== 'start') await expectTouchTargets(page);
    }
  });

  test(`${name}: axe in light and dark`, async ({ page }) => {
    await open(page);
    for (const colorScheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await expectAccessible(page);
    }
  });
}

test('the table header stays under the toolbar when scrolled', async ({ page }) => {
  await start(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 500 });
    await page.evaluate(() => scrollTo({ top: document.querySelector('main .data').offsetTop + 60, behavior: 'instant' }));
    const bar = await page.getByRole('banner').boundingBox();
    const head = await page.locator('main .data thead tr').evaluate((el) => (el.offsetHeight ? el.firstElementChild : el).getBoundingClientRect().y);
    expect(head - (bar.y + bar.height), `${width}px`).toBeGreaterThanOrEqual(10);
    expect(head - (bar.y + bar.height), `${width}px`).toBeLessThanOrEqual(12);
  }
});
