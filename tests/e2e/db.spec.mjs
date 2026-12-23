// The real journey against the Supabase that CI starts from supabase/migrations. Never the live one.
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { watch } from '../checks.mjs';

const env = existsSync('.env.local') ? readFileSync('.env.local', 'utf8') : '';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.match(/^NEXT_PUBLIC_SUPABASE_URL=["']?([^"'\n]*)/m)?.[1] ?? '';
const LOCAL = /^https?:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/;

// One anonymous sign-in on each of two viewports: two per CI job, under the limit of 30 an hour.
test.describe('@db', () => {
  test.skip(!LOCAL.test(url), 'needs a local Supabase');

  test('start, add, edit, delete and reset against the database', async ({ page }) => {
    // A second guard: a build pointing anywhere else cannot send a request.
    await page.route(/\/(rest|auth)\/v1\//, (route) => (LOCAL.test(route.request().url()) ? route.continue() : route.abort()));
    const healthy = watch(page);
    const sheet = page.locator('dialog.sheet');
    const rows = page.locator('main .data tbody tr');
    await page.goto('/');
    await page.getByRole('button', { name: 'Start demo' }).click();
    await expect(page).toHaveURL('/products');
    await expect(rows).toHaveCount(8);
    await page.getByRole('button', { name: 'Add product' }).click();
    await sheet.getByLabel('Name').fill('CI Fuse');
    await sheet.getByLabel('Price').fill('1.50');
    await sheet.getByLabel('Stock').fill('2');
    await sheet.getByText('Chenab Bearings').click();
    await sheet.getByRole('button', { name: 'Save' }).click();
    const mine = rows.filter({ hasText: 'CI Fuse' });
    await expect(mine).toContainText('Low');
    await page.getByRole('button', { name: 'CI Fuse' }).click();
    await sheet.getByLabel('Stock').fill('0');
    await sheet.getByRole('button', { name: 'Save' }).click();
    await expect(mine).toContainText('Out');
    await page.getByRole('button', { name: 'CI Fuse' }).click();
    await sheet.getByRole('button', { name: 'Delete' }).click();
    await sheet.getByRole('button', { name: 'Delete' }).click();
    await expect(mine).toHaveCount(0);
    await page.getByRole('button', { name: 'Display options' }).click();
    await page.getByRole('button', { name: 'Reset demo data' }).click();
    await sheet.getByRole('button', { name: 'Reset' }).click();
    await expect(rows).toHaveCount(8);
    healthy();
  });
});
