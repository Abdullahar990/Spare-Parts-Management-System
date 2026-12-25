// Pictures of every screen and state, for a person to look at. Run: TOUR=/some/folder npx playwright test tour --project=chromium-1440
import { expect, menu, rows, sheet, start, test } from './fixtures.mjs';

const OUT = process.env.TOUR;
test.skip(!OUT, 'set TOUR to a folder');
test.skip(({ viewport }) => viewport.width < 700, 'sets its own widths');
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] }, dbOptions: { long: false }, allow: /Failed to load resource|ERR_FAILED|404|500|400|429/ });

const SIZES = [[320, 640], [390, 844], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];
const down = (page, y = 1e6) => page.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y);
const end = (page) => page.evaluate(() => { for (const el of document.querySelectorAll('dialog[open], dialog[open] *')) el.scrollTop = el.scrollHeight; });
const at = (path) => (page) => start(page, path);
const button = (page, name) => page.getByRole('button', { name, exact: true }).first().click();
const press = (path, name) => async (page) => { await start(page, path); await button(page, name); await expect(sheet(page)).toBeVisible(); };
const ended = (open) => async (page, db) => { await open(page, db); await end(page); };
const submit = async (page) => sheet(page).locator('button.btn-primary').click();
const fill = async (page, values) => { for (const [label, value] of Object.entries(values)) await sheet(page).getByLabel(label).fill(value); };
const invalid = async (page) => { await press('/products', 'Add product')(page); await submit(page); };
const del = (path, name) => async (page) => { await press(path, name)(page); await button(sheet(page), 'Delete'); };
const failSave = async (page, db) => { await press('/products', 'Alternator')(page); db.fail(/save_product/, 400); await submit(page); await expect(sheet(page).locator('.error')).toBeVisible(); };
const added = async (page) => {
  await press('/suppliers', 'Add supplier')(page);
  await fill(page, { Name: 'L'.repeat(80), Location: 'Q'.repeat(80), Email: `${'x'.repeat(100)}@example.com` });
  await submit(page);
  await expect(sheet(page)).toBeHidden();
};
const long = (path) => async (page) => {
  await press('/products', 'Add product')(page);
  await fill(page, { Name: 'L'.repeat(80), Description: 'A very long description of a part. '.repeat(14), Price: '99999999.99', Stock: '1000000' });
  for (const box of await sheet(page).getByRole('checkbox').all()) await box.check();
  await submit(page);
  await expect(sheet(page)).toBeHidden();
  if (path !== '/products') await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: path === '/suppliers' ? 'Suppliers' : 'Overview' }).filter({ visible: true }).click();
};
const emptied = (path) => async (page, db) => {
  db.fail(/GET rest\/(products|suppliers)/, 200);
  await page.route(/\/rest\/v1\/(products|suppliers)/, (r) => r.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, json: [] }));
  await page.goto('/');
  await page.getByRole('button', { name: 'Start demo' }).click();
  await expect(page).toHaveURL(/products/);
  if (path !== '/products') await page.goto(path);
  await expect(page.locator('h1')).toBeVisible();
};

const STATES = {
  start: (page) => page.goto('/'),
  'start-error': async (page, db) => { db.fail(/auth\/signup/, 429); await page.goto('/'); await button(page, 'Start demo'); await expect(page.getByRole('alert').first()).toBeVisible(); },
  'start-busy': async (page) => { await page.route(/auth\/v1\/signup/, () => {}); await page.goto('/'); await button(page, 'Start demo'); },
  products: at('/products'),
  'products-scrolled': async (page) => { await start(page); await down(page, 300); },
  'products-bottom': async (page) => { await start(page); await down(page); },
  'products-low': at('/products?filter=low'),
  'products-out': at('/products?filter=out&sort=stock&dir=desc'),
  'products-search-none': async (page) => { await start(page, `/products?q=${'z'.repeat(60)}`); },
  'products-supplier': at('/products?supplier=1'),
  'products-supplier-gone': at('/products?supplier=999'),
  'products-supplier-long': async (page) => { await added(page); await page.locator('main tr', { hasText: 'LLLL' }).locator('.col-count a').click(); await expect(page).toHaveURL(/supplier=/); await expect(page.locator('h1')).toHaveText('Products'); },
  'products-long': long('/products'),
  'products-empty': emptied('/products'),
  suppliers: at('/suppliers'),
  'suppliers-bottom': async (page) => { await start(page, '/suppliers'); await down(page); },
  'suppliers-search-none': at('/suppliers?q=zzzz'),
  'suppliers-long': added,
  'suppliers-empty': emptied('/suppliers'),
  overview: at('/dashboard'),
  'overview-bottom': async (page) => { await start(page, '/dashboard'); await down(page); },
  'overview-long': long('/dashboard'),
  'overview-empty': emptied('/dashboard'),
  menu: async (page) => { await start(page); await menu(page); },
  'menu-suppliers': async (page) => { await start(page, '/suppliers'); await menu(page); },
  'search-focused': async (page) => { await start(page); await page.getByRole('searchbox').click(); },
  add: press('/products', 'Add product'),
  'add-end': ended(press('/products', 'Add product')),
  'add-invalid': invalid,
  'add-invalid-end': ended(invalid),
  edit: press('/products', 'Alternator'),
  'edit-end': ended(press('/products', 'Alternator')),
  'edit-error': ended(failSave),
  'delete-step': del('/products', 'Alternator'),
  'add-supplier': press('/suppliers', 'Add supplier'),
  'add-supplier-invalid': async (page) => { await press('/suppliers', 'Add supplier')(page); await submit(page); },
  'edit-supplier': press('/suppliers', 'Chenab Bearings'),
  'edit-supplier-end': ended(press('/suppliers', 'Chenab Bearings')),
  'delete-supplier': del('/suppliers', 'Chenab Bearings'),
  reset: async (page) => { await start(page); await menu(page, 'Reset demo data'); },
  'reset-error': async (page, db) => { await start(page); db.fail(/reset_demo/, 400); await menu(page, 'Reset demo data'); await button(sheet(page), 'Reset'); },
  loading: async (page) => { await start(page); await page.route(/rest\/v1/, () => {}); await page.reload(); await page.waitForTimeout(300); },
  asleep: async (page, db) => { await start(page); db.fail(/rest/, 500); await page.reload(); await expect(rows(page).first()).toBeVisible(); },
  'asleep-suppliers': async (page, db) => { await start(page, '/suppliers'); db.fail(/rest/, 500); await page.reload(); await expect(rows(page).first()).toBeVisible(); },
  'asleep-sheet': async (page, db) => { await start(page); db.fail(/rest/, 500); await page.reload(); await expect(page.locator('.note')).toBeVisible(); await button(page, 'Alternator'); },
  'not-found': (page) => page.goto('/nothing-here'),
};

test('tour', async ({ browser, baseURL }) => {
  test.setTimeout(1_500_000);
  const { fakeSupabase } = await import('./fake-supabase.mjs');
  for (const colorScheme of ['light', 'dark']) {
    for (const [width, height] of SIZES) {
      for (const [name, open] of Object.entries(STATES)) {
        const context = await browser.newContext({ baseURL, viewport: { width, height }, colorScheme, reducedMotion: 'reduce' });
        const page = await context.newPage();
        const db = fakeSupabase();
        await db.install(page);
        try {
          await open(page, db);
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(150);
          await page.screenshot({ path: `${OUT}/${name}__${width}-${colorScheme}.png` });
        } catch (e) {
          console.log(name, width, colorScheme, String(e).split('\n').slice(0, 3).join(' '));
        }
        await context.close();
      }
    }
  }
});
