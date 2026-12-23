import { expectLinks } from '../checks.mjs';
import { expect, once, start, test } from './fixtures.mjs';

once();

test('app pages without a session go to the start page', async ({ page }) => {
  for (const path of ['/dashboard', '/products', '/suppliers']) {
    await page.goto(path);
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('button', { name: 'Start demo' })).toBeEnabled();
  }
});

test('the demo notices are stated', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.banner')).toHaveText('Portfolio demo with made-up data.');
  await expect(page.getByText('No email or password. You get a private copy of sample data that is deleted after 24 hours.')).toBeVisible();
});

test('links answer on every page', async ({ page, request }) => {
  await start(page);
  for (const path of ['/products', '/suppliers', '/dashboard']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expectLinks(page, request);
  }
});
