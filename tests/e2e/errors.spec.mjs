import { expect, rows, sheet, start, test } from './fixtures.mjs';

// The browser logs the requests these tests break on purpose.
test.use({ allow: /Failed to load resource|Cross-Origin Request Blocked|access control checks|net::ERR|\b(429|500|503) http/ });

test('a paused database shows read-only sample data, and Try again brings the live data', async ({ page, db }) => {
  await start(page);
  db.fail(/rpc\/start_demo/, 503);
  await page.reload();
  await expect(page.locator('.note')).toContainText('The live database is asleep');
  await expect(rows(page)).toHaveCount(8);
  await expect(page.getByRole('button', { name: 'Add product' })).toBeDisabled();
  await page.getByRole('button', { name: 'Alternator' }).click();
  await expect(sheet(page).getByLabel('Name')).toBeDisabled();
  await expect(sheet(page).getByRole('button', { name: 'Save' })).toBeDisabled();
  await sheet(page).getByRole('button', { name: 'Close' }).click();
  db.heal();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.note')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add product' })).toBeEnabled();
});

test('a failed save keeps the sheet and says why', async ({ page, db }) => {
  await start(page);
  await page.getByRole('button', { name: 'Alternator' }).click();
  db.fail(/rpc\/save_product/, 'abort', 1);
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page).getByRole('alert')).toHaveText('Could not reach the database. Try again.');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toBeHidden();
});

test('too many new demos is explained on the start page', async ({ page, db }) => {
  db.fail(/auth\/signup/, 429);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start demo' }).click();
  await expect(page.locator('.welcome [role=alert]')).toHaveText('Too many new demos from this network. Try again in an hour.');
});
