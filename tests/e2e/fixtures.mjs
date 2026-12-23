import { expect, test as base } from '@playwright/test';
import { watch } from '../checks.mjs';
import { fakeSupabase } from './fake-supabase.mjs';

export { expect };

// Every test gets the fake database, so none can reach a real one, and fails on console errors.
export const test = base.extend({
  dbOptions: [{}, { option: true }],
  allow: [null, { option: true }], // one pattern for console errors a test causes on purpose
  db: [async ({ page, dbOptions }, provide) => {
    const db = fakeSupabase(dbOptions);
    await db.install(page);
    await provide(db);
  }, { auto: true }],
  healthy: [async ({ page, allow }, provide) => {
    const check = watch(page, { allow: allow ? [allow] : [] });
    await provide();
    check();
  }, { auto: true }],
});

// Checks that set their own window size run once, in the desktop project.
export const once = () => test.skip(({ viewport }) => viewport.width < 700, 'sets its own widths');

export const sheet = (page) => page.locator('dialog.sheet');
export const rows = (page) => page.locator('main .data tbody tr');
export const names = (page) => page.locator('main .data tbody .name');
export const nav = (page, name) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name, exact: true }).filter({ visible: true });
export const menu = async (page, item) => {
  await page.getByRole('button', { name: 'Display options' }).click();
  if (item) await page.getByRole('button', { name: item }).click();
};

export async function start(page, path) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start demo' }).click();
  // The start page has a preview table too, so wait to have left it.
  await expect(page).toHaveURL(/\/products/);
  await expect(rows(page).first()).toBeVisible();
  if (path) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
  }
}
