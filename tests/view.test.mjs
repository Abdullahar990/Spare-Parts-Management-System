import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nextSort, parseView, productRows, stockLevel, supplierRows, viewUrl } from '../src/lib/view.js';

const suppliers = [{ id: 1, name: 'Ravi', location: 'Lahore' }, { id: 2, name: 'Chenab', location: 'Faisalabad' }];
const row = (name, price, stock, updated_at, ...ids) =>
  ({ name, description: '', price, stock, updated_at, product_supplier: ids.map((supplier_id) => ({ supplier_id })) });
const products = [
  row('Oil filter', 6.9, 180, '2026-03-02', 1),
  row('Air filter', 8.4, 0, '2026-01-01', 2, 1),
  row('Timing belt', 27, 4, '2026-02-01'),
  row('Fuse', 0.1, 5, undefined, 2),
];
const view = (query) => parseView(new URLSearchParams(query));
const names = (query) => productRows(products, suppliers, view(query)).map((p) => p.name);

test('stock level: out at 0, low below 5', () => {
  assert.deepEqual([0, 1, 4, 5].map(stockLevel), ['Out', 'Low', 'Low', '']);
});

test('the view is read from the URL, and junk falls back to the defaults', () => {
  assert.deepEqual(view(''), { q: '', filter: 'all', supplier: 0, sort: 'name', dir: 'asc' });
  assert.deepEqual(view('q=oil&filter=out&supplier=2&sort=price&dir=desc'), { q: 'oil', filter: 'out', supplier: 2, sort: 'price', dir: 'desc' });
  assert.deepEqual(view('filter=x&supplier=abc&sort=owner_id&dir=up'), view(''));
});

test('a changed view makes a URL without the defaults', () => {
  assert.equal(viewUrl('/products', 'q=oil&filter=low', { filter: 'all' }), '/products?q=oil');
  assert.equal(viewUrl('/products', '', { sort: 'name', dir: 'asc', q: '' }), '/products');
  assert.equal(viewUrl('/products', 'q=a', { sort: 'stock', dir: 'desc' }), '/products?q=a&sort=stock&dir=desc');
});

test('sorting a column again turns it round', () => {
  assert.deepEqual(nextSort(view(''), 'name'), { sort: 'name', dir: 'desc' });
  assert.deepEqual(nextSort(view('sort=name&dir=desc'), 'name'), { sort: 'name', dir: 'asc' });
  assert.deepEqual(nextSort(view('sort=name&dir=desc'), 'price'), { sort: 'price', dir: 'asc' });
});

test('products are filtered, searched and sorted', () => {
  assert.deepEqual(names(''), ['Air filter', 'Fuse', 'Oil filter', 'Timing belt']);
  assert.deepEqual(names('filter=low'), ['Air filter', 'Timing belt']);
  assert.deepEqual(names('filter=out'), ['Air filter']);
  assert.deepEqual(names('supplier=2'), ['Air filter', 'Fuse']);
  assert.deepEqual(names('q=FILTER&sort=stock&dir=desc'), ['Oil filter', 'Air filter']);
  assert.deepEqual(names('sort=price'), ['Fuse', 'Oil filter', 'Air filter', 'Timing belt']);
  assert.deepEqual(names('sort=updated'), ['Fuse', 'Air filter', 'Timing belt', 'Oil filter']);
  assert.deepEqual(names('sort=suppliers'), ['Timing belt', 'Fuse', 'Air filter', 'Oil filter']);
  assert.equal(productRows(products, suppliers, view(''))[0].suppliers, 'Chenab, Ravi');
});

test('suppliers carry their product count, and search name or location', () => {
  const rows = (query) => supplierRows(suppliers, products, view(query)).map((s) => [s.name, s.count]);
  assert.deepEqual(rows(''), [['Chenab', 2], ['Ravi', 2]]);
  assert.deepEqual(rows('q=lahore'), [['Ravi', 2]]);
  assert.deepEqual(rows('sort=location&dir=desc'), [['Ravi', 2], ['Chenab', 2]]);
});
