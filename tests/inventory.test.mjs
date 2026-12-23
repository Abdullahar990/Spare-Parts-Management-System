import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isDown, lowStock, search, stockValue, validateProduct, validateSupplier } from '../src/lib/inventory.js';
import { products, suppliers } from '../src/data/sample.js';

const list = [
  { name: 'Oil filter', description: 'Spin-on', price: 6.9, stock: 180 },
  { name: 'Timing belt', description: '113 teeth', price: 27, stock: 4 },
  { name: 'Air filter', description: 'Panel type', price: 8.4, stock: 0 },
  { name: 'Fuse', description: '', price: 0.1, stock: 5 },
];

test('stock value adds price times stock without float drift', () => {
  assert.equal(stockValue(list), 1350.5);
  assert.equal(stockValue([{ price: 0.1, stock: 1 }, { price: 0.2, stock: 1 }]), 0.3);
  assert.equal(stockValue([]), 0);
});

test('low stock is below 5, listed by name', () => {
  assert.deepEqual(lowStock(list).map((p) => p.name), ['Air filter', 'Timing belt']);
});

test('search matches name or description, ignoring case and outer spaces', () => {
  assert.equal(search(list, '').length, 4);
  assert.deepEqual(search(list, ' FILTER ').map((p) => p.name), ['Oil filter', 'Air filter']);
  assert.deepEqual(search(list, 'teeth').map((p) => p.name), ['Timing belt']);
  assert.deepEqual(search(list, 'zzz'), []);
});

const product = { name: ' Fuse ', description: '', price: '1.50', stock: '3' };

test('a good product is trimmed and converted to numbers', () => {
  assert.deepEqual(validateProduct(product), { errors: {}, values: { name: 'Fuse', description: '', price: 1.5, stock: 3 } });
  for (const edge of [{ price: '0', stock: '0' }, { price: '99999999.99', stock: '1000000' }]) {
    assert.deepEqual(validateProduct({ ...product, ...edge }).errors, {});
  }
});

test('bad product values match the database checks', () => {
  const bad = {
    name: [' a ', 'x'.repeat(81)], description: ['x'.repeat(501)],
    price: ['', '-1', 'abc', '1.005', '100000000'], stock: ['', '-1', '1.5', '1000001'],
  };
  for (const [field, values] of Object.entries(bad)) {
    for (const value of values) {
      assert.ok(validateProduct({ ...product, [field]: value }).errors[field], `${field}=${value.slice(0, 20)}`);
    }
  }
});

test('supplier validation matches the database checks', () => {
  const good = { name: 'Acme', location: 'Lahore', email: ' a@b.example ' };
  assert.deepEqual(validateSupplier(good), { errors: {}, values: { ...good, email: 'a@b.example' } });
  const bad = { name: ['a'], location: [' ', 'x'.repeat(81)], email: ['', 'nope', 'a@b', 'a b@c.de', `${'x'.repeat(120)}@b.co`] };
  for (const [field, values] of Object.entries(bad)) {
    for (const value of values) {
      assert.ok(validateSupplier({ ...good, [field]: value }).errors[field], `${field}=${value.slice(0, 20)}`);
    }
  }
});

test('network and server failures count as the database being down', () => {
  assert.ok(isDown({}, 0));
  assert.ok(isDown({}, 540));
  assert.ok(isDown({ name: 'AuthRetryableFetchError' }));
  assert.ok(!isDown({ status: 429 }));
  assert.ok(!isDown({ code: '23514' }, 400));
});

test('bundled sample rows are the rows reset_demo inserts', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261223000002_spareparts.sql', import.meta.url), 'utf8');
  for (const s of suppliers) assert.ok(sql.includes(`(v_me, '${s.name}', '${s.location}', '${s.email}')`), s.name);
  for (const p of products) {
    assert.ok(sql.includes(`(v_me, '${p.name}', '${p.description}', ${p.price.toFixed(2)}, ${p.stock})`), p.name);
    for (const { supplier_id } of p.product_supplier) {
      assert.ok(sql.includes(`('${p.name}', '${suppliers.find((s) => s.id === supplier_id).name}')`), p.name);
    }
  }
  assert.equal(products.length, 8);
  assert.equal(suppliers.length, 4);
  assert.equal(products.flatMap((p) => p.product_supplier).length, 8);
});
