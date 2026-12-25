import { expect, menu, names, nav, rows, sheet, start, test } from './fixtures.mjs';

test('find what is running out, restock it, and see it leave the list', async ({ page }) => {
  await start(page, '/dashboard');
  await expect(page.locator('#low ~ .big')).toHaveText('3 items');
  await page.getByRole('link', { name: 'Show these products' }).click();
  await expect(page).toHaveURL('/products?filter=low');
  await expect(names(page)).toHaveText(['Air filter', 'Alternator', 'Timing belt']);
  await page.getByRole('button', { name: 'Out of stock' }).click();
  await expect(names(page)).toHaveText(['Air filter']);
  await expect(rows(page).first()).toContainText('Out');
  await page.goBack();
  await expect(names(page)).toHaveCount(3);
  await rows(page).filter({ hasText: 'Air filter' }).click();
  await sheet(page).getByLabel('Stock').fill('12');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toBeHidden();
  await expect(names(page)).toHaveText(['Alternator', 'Timing belt']);
});

test('add a product with suppliers, search for it, then delete it', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Add product' }).click();
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toContainText('Enter a name of 2 to 80 characters.');
  await expect(sheet(page)).toContainText('Enter a price from 0 to 99,999,999.99, with at most 2 decimals.');
  await sheet(page).getByLabel('Name').fill('Fuse box');
  await sheet(page).getByLabel('Price').fill('100000000');
  await sheet(page).getByLabel('Stock').fill('3');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page).getByLabel('Price')).toHaveAttribute('aria-invalid', 'true');
  await sheet(page).getByLabel('Price').fill('4.50');
  await sheet(page).getByText('Chenab Bearings').click();
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toBeHidden();
  await page.getByRole('searchbox').fill('fuse');
  await expect(page).toHaveURL('/products?q=fuse');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page)).toContainText('Low');
  await page.getByRole('button', { name: 'Fuse box' }).press('Enter');
  await expect(sheet(page).getByLabel('Chenab Bearings')).toBeChecked();
  await sheet(page).getByRole('button', { name: 'Delete' }).click();
  await expect(sheet(page)).toContainText('"Fuse box" will be deleted.');
  await sheet(page).getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.empty')).toHaveText('No products match your search.');
});

test('sorting by click and keyboard is kept in the URL, and Back undoes it', async ({ page }) => {
  await start(page);
  const header = (name) => page.getByRole('columnheader', { name });
  await expect(header('Name')).toHaveAttribute('aria-sort', 'ascending');
  await header('Price').getByRole('button').click();
  await expect(page).toHaveURL('/products?sort=price');
  await expect(names(page).first()).toHaveText('Headlight bulb');
  await header('Price').getByRole('button').press('Enter');
  await expect(page).toHaveURL('/products?sort=price&dir=desc');
  await expect(header('Price')).toHaveAttribute('aria-sort', 'descending');
  await expect(names(page).first()).toHaveText('Alternator');
  await page.goBack();
  await expect(header('Price')).toHaveAttribute('aria-sort', 'ascending');
});

test('search from Overview opens the products, and Back clears a search', async ({ page }) => {
  await start(page, '/dashboard');
  await page.getByRole('searchbox').pressSequentially('filter', { delay: 60 });
  await expect(page).toHaveURL('/products?q=filter');
  await expect(names(page)).toHaveText(['Air filter', 'Oil filter']);
  await expect(page.getByRole('searchbox')).toHaveValue('filter');
  await nav(page, 'Suppliers').click();
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await page.getByRole('searchbox').pressSequentially('lahore', { delay: 30 });
  await expect(names(page)).toHaveText(['Ravi Auto Traders']);
  await page.goBack();
  await expect(page).toHaveURL('/suppliers');
  await expect(rows(page)).toHaveCount(4);
  await expect(page.getByRole('searchbox')).toHaveValue('');
});

test('suppliers: email link, product count, add, edit and delete', async ({ page }) => {
  await start(page, '/suppliers');
  await expect(page.getByRole('link', { name: 'sales@ravi-auto.example' })).toHaveAttribute('href', 'mailto:sales@ravi-auto.example');
  await page.getByRole('link', { name: '3 products from Ravi Auto Traders' }).click();
  await expect(rows(page)).toHaveCount(3);
  await page.getByRole('button', { name: /show all suppliers/ }).click();
  await expect(rows(page)).toHaveCount(8);
  await nav(page, 'Suppliers').click();
  await page.getByRole('button', { name: 'Add supplier' }).click();
  await sheet(page).getByLabel('Name').fill('Indus Parts');
  await sheet(page).getByLabel('Location').fill('Sukkur');
  await sheet(page).getByLabel('Email').fill('nope');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(sheet(page)).toContainText('Enter an email address, up to 120 characters.');
  await sheet(page).getByLabel('Email').fill('hi@indus.example');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await page.getByRole('button', { name: 'Indus Parts', exact: true }).click();
  await sheet(page).getByLabel('Location').fill('Multan');
  await sheet(page).getByRole('button', { name: 'Save' }).click();
  await expect(rows(page).filter({ hasText: 'Indus Parts' })).toContainText('Multan');
  await page.getByRole('button', { name: 'Indus Parts', exact: true }).click();
  await sheet(page).getByRole('button', { name: 'Delete' }).click();
  await sheet(page).getByRole('button', { name: 'Delete' }).click();
  await expect(rows(page)).toHaveCount(4);
});

test('cancelling the delete step keeps what was typed', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Alternator' }).click();
  await sheet(page).getByLabel('Stock').fill('77');
  await sheet(page).getByRole('button', { name: 'Delete' }).click();
  await sheet(page).getByRole('button', { name: 'Cancel' }).click();
  await expect(sheet(page).getByLabel('Stock')).toHaveValue('77');
});

test('reset brings the sample data back, and end demo returns to the start', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Alternator' }).click();
  await sheet(page).getByRole('button', { name: 'Delete' }).click();
  await sheet(page).getByRole('button', { name: 'Delete' }).click();
  await expect(rows(page)).toHaveCount(7);
  await menu(page, 'Reset demo data');
  await sheet(page).getByRole('button', { name: 'Reset' }).click();
  await expect(rows(page)).toHaveCount(8);
  await menu(page, 'End demo');
  await expect(page).toHaveURL('/');
});

test('a shared view opens after Start demo', async ({ page }) => {
  await page.goto('/products?filter=out');
  await page.getByRole('button', { name: 'Start demo' }).click();
  await expect(page).toHaveURL('/products?filter=out');
  await expect(names(page)).toHaveText(['Air filter']);
});

test('Back with a sheet open keeps it a sheet for the same kind of record', async ({ page }) => {
  await start(page);
  await nav(page, 'Suppliers').click();
  await page.getByRole('button', { name: 'Chenab Bearings' }).click();
  await page.goBack();
  await expect(page).toHaveURL('/products');
  await expect(sheet(page).getByRole('heading', { name: 'Edit supplier' })).toBeVisible();
});

test('pressing the filter that is already on adds no step for Back', async ({ page }) => {
  await start(page);
  await page.goto('/products');
  await page.getByRole('button', { name: 'Low stock' }).click();
  const steps = await page.evaluate(() => history.length);
  await page.getByRole('button', { name: 'Low stock' }).click();
  expect(await page.evaluate(() => history.length)).toBe(steps);
});
