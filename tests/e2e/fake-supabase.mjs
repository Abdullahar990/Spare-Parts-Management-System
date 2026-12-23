// A small in-memory Supabase that answers the calls this app makes, for tests without a server.
import { products, suppliers } from '../../src/data/sample.js';

export const LONG = 'LlanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogochBrakeAssemblyKit'.padEnd(80, 'x').slice(0, 80);

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const problem = (message) => ({ status: 400, body: { code: 'P0001', message } });
const UPDATED = '2027-01-10T12:00:00Z';

export function fakeSupabase({ long = false } = {}) {
  let next = 100;
  const db = {};
  const seed = () => {
    db.suppliers = structuredClone(suppliers).map((s) => ({ ...s, updated_at: UPDATED }));
    db.products = structuredClone(products).map((p) => ({ ...p, updated_at: UPDATED }));
    if (long) {
      db.suppliers.push({ id: next++, name: LONG, location: LONG, email: `${'x'.repeat(60)}@example.com`, updated_at: UPDATED });
      db.products.push({ id: next++, name: LONG, description: LONG, price: 99999999.99, stock: 1000000, updated_at: UPDATED,
        product_supplier: db.suppliers.map((s) => ({ supplier_id: s.id })) });
    }
  };
  seed();

  const session = () => {
    const id = `00000000-0000-4000-8000-${String(next++).padStart(12, '0')}`;
    const exp = Math.floor(Date.now() / 1000) + 10 * 365 * 86400;
    const user = { id, aud: 'authenticated', role: 'authenticated', is_anonymous: true, app_metadata: {}, user_metadata: {}, created_at: UPDATED };
    return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, exp, role: 'authenticated' })}.sig`,
      token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'fake', user };
  };

  const idOf = (params) => Number(params.get('id').slice(3));
  const rpc = {
    start_demo: () => ({ status: 204 }),
    reset_demo: () => { seed(); return { status: 204 }; },
    save_product(body) {
      let row = db.products.find((p) => p.id === body.p_id);
      if (body.p_id && !row) return problem('This product no longer exists.');
      if (!row) db.products.push(row = { id: next++ });
      Object.assign(row, { name: body.p_name, description: body.p_description, price: body.p_price, stock: body.p_stock,
        updated_at: UPDATED, product_supplier: body.p_suppliers.map((supplier_id) => ({ supplier_id })) });
      return { body: row.id };
    },
  };

  const byName = (rows) => ({ body: [...rows].sort((a, b) => a.name.localeCompare(b.name)) });
  const tables = {
    products(method, params) {
      if (method === 'GET') return byName(db.products);
      db.products = db.products.filter((p) => p.id !== idOf(params));
      return { status: 204 };
    },
    suppliers(method, params, body) {
      if (method === 'GET') return byName(db.suppliers);
      if (method === 'POST') {
        const row = { ...body, id: next++, updated_at: UPDATED };
        db.suppliers.push(row);
        return { status: 201, body: [{ id: row.id }] };
      }
      const id = idOf(params);
      if (method === 'PATCH') {
        const row = db.suppliers.find((s) => s.id === id);
        if (row) Object.assign(row, body);
        return { body: row ? [{ id }] : [] };
      }
      db.suppliers = db.suppliers.filter((s) => s.id !== id);
      db.products.forEach((p) => { p.product_supplier = p.product_supplier.filter((l) => l.supplier_id !== id); });
      return { status: 204 };
    },
  };

  // Rules that make matching requests fail: { match: /path/, how: 'abort' | status, times }
  const faults = [];
  db.fail = (match, how, times = Infinity) => faults.push({ match, how, times });
  db.heal = () => faults.splice(0);

  db.install = (page) => page.route(/\/(rest|auth)\/v1\//, async (route) => {
    const request = route.request();
    const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    const url = new URL(request.url());
    const path = url.pathname.replace(/^.*\/(rest|auth)\/v1\//, '$1/');
    const fault = faults.find((f) => f.times > 0 && f.match.test(`${request.method()} ${path}`));
    if (fault) {
      fault.times--;
      if (fault.how === 'abort') return route.abort();
      return route.fulfill({ status: fault.how, headers: cors, json: { message: 'broken' } });
    }
    const body = request.postData() ? JSON.parse(request.postData()) : {};
    let reply;
    if (path === 'auth/signup') reply = { body: session() };
    else if (path.startsWith('auth/')) reply = { status: 204 };
    else if (path.startsWith('rest/rpc/')) reply = rpc[path.slice(9)](body);
    else reply = tables[path.slice(5)](request.method(), url.searchParams, body);
    const { status = 200, body: json } = reply;
    return route.fulfill({ status, headers: cors, ...(json !== undefined && { json }) });
  });

  return db;
}
