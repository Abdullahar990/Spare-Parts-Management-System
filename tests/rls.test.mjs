// Security tests against the real demo database, with the public key only. Run: npm run test:rls
import assert from 'node:assert/strict';
import { test, before } from 'node:test';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

async function call(token, method, path, body) {
  const res = await fetch(`${url}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: key, ...(token && { Authorization: `Bearer ${token}` }),
      'Content-Type': 'application/json', 'Accept-Profile': 'spareparts',
      'Content-Profile': 'spareparts', Prefer: 'return=representation',
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}

async function visitor() {
  const res = await fetch(`${url}/auth/v1/signup`, {
    method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: '{}',
  });
  const { access_token: token, user } = await res.json();
  assert.ok(token, `anonymous sign-in failed: ${res.status}`);
  assert.equal((await call(token, 'POST', 'rpc/start_demo')).status, 204);
  return { token, id: user.id };
}
const save = (who, p) => call(who.token, 'POST', 'rpc/save_product', {
  p_id: null, p_name: 'Fuse', p_description: '', p_price: 1, p_stock: 1, p_suppliers: [], ...p });

let a, b, aProducts, bProducts, bSuppliers;
before(async () => {
  [a, b] = await Promise.all([visitor(), visitor()]);
  aProducts = (await call(a.token, 'GET', 'products?order=id')).data;
  bProducts = (await call(b.token, 'GET', 'products?order=id')).data;
  bSuppliers = (await call(b.token, 'GET', 'suppliers?order=id')).data;
});

test('without an account nothing is readable or callable', async () => {
  for (const t of ['products', 'suppliers', 'product_supplier']) {
    assert.ok([401, 403].includes((await call(null, 'GET', t)).status), t);
  }
  assert.ok([401, 403].includes((await call(null, 'POST', 'rpc/reset_demo')).status));
});

test('each visitor sees only their own copy', () => {
  assert.equal(aProducts.length, 8);
  assert.equal(bProducts.length, 8);
  assert.ok(aProducts.every((p) => p.owner_id === a.id) && bProducts.every((p) => p.owner_id === b.id));
});

test('another visitor cannot read, change, delete or link my records', async () => {
  const id = bProducts[0].id;
  assert.deepEqual((await call(a.token, 'GET', `products?id=eq.${id}`)).data, []);
  assert.deepEqual((await call(a.token, 'PATCH', `products?id=eq.${id}`, { price: 0 })).data, []);
  assert.deepEqual((await call(a.token, 'DELETE', `products?id=eq.${id}`)).data, []);
  assert.equal((await save(a, { p_id: id })).status, 400);
  assert.ok((await save(a, { p_suppliers: [bSuppliers[0].id] })).status >= 400);
  assert.equal((await call(a.token, 'GET', 'products?name=eq.Fuse')).data.length, 0, 'failed save left no product');
  assert.equal((await call(a.token, 'POST', 'products', { name: 'Fuse', price: 1, stock: 1, owner_id: b.id })).status, 403);
  assert.equal((await call(b.token, 'GET', `products?id=eq.${id}`)).data[0].price, bProducts[0].price);
});

test('bad values are rejected by the database', async () => {
  for (const bad of [{ p_price: -1 }, { p_price: 'NaN' }, { p_stock: -1 }, { p_name: ' ' }, { p_description: 'x'.repeat(501) }]) {
    assert.equal((await save(a, bad)).status, 400, JSON.stringify(bad).slice(0, 40));
  }
  assert.equal((await call(a.token, 'POST', 'suppliers', { name: 'Acme', location: 'Here', email: 'nope' })).status, 400);
});

test('create, edit, search and delete work, and reset affects only the caller', async () => {
  const mine = (await call(a.token, 'GET', 'suppliers?order=id')).data;
  const id = (await save(a, { p_name: "Bobby'); drop table products;--", p_suppliers: [mine[0].id, mine[1].id, mine[0].id] })).data;
  assert.equal((await call(a.token, 'GET', `product_supplier?product_id=eq.${id}`)).data.length, 2);
  assert.equal((await save(a, { p_id: id, p_name: 'Fuse box', p_suppliers: [mine[2].id] })).data, id);
  assert.equal((await call(a.token, 'GET', 'products?name=ilike.*fuse*')).data.length, 1);
  assert.equal((await call(a.token, 'DELETE', `suppliers?id=eq.${mine[2].id}`)).status, 200);
  assert.equal((await call(a.token, 'GET', `product_supplier?product_id=eq.${id}`)).data.length, 0);
  assert.equal((await call(a.token, 'DELETE', `products?id=eq.${id}`)).data.length, 1);
  await call(a.token, 'POST', 'rpc/reset_demo');
  assert.equal((await call(a.token, 'GET', 'suppliers')).data.length, 4);
  assert.equal((await call(b.token, 'GET', `products?id=eq.${bProducts[0].id}`)).data.length, 1);
});

test('starting again never brings back deleted data', async () => {
  await call(b.token, 'DELETE', 'products?id=gt.0');
  assert.equal((await call(b.token, 'POST', 'rpc/start_demo')).status, 204);
  assert.deepEqual((await call(b.token, 'GET', 'products')).data, []);
  assert.ok([401, 403].includes((await call(b.token, 'GET', 'started')).status));
});
