// What the URL says is shown: search, filter and sort.
import { LOW_STOCK, search } from './inventory.js';

const DEFAULTS = { q: '', filter: 'all', supplier: 0, sort: 'name', dir: 'asc' };
const COLUMNS = ['name', 'suppliers', 'price', 'stock', 'updated', 'location', 'email', 'count'];

export const stockLevel = (stock) => (stock === 0 ? 'Out' : stock < LOW_STOCK ? 'Low' : '');

export function parseView(params) {
  const filter = params.get('filter');
  const sort = params.get('sort');
  return {
    q: params.get('q') ?? '',
    filter: ['low', 'out'].includes(filter) ? filter : 'all',
    supplier: Number(params.get('supplier')) || 0,
    sort: COLUMNS.includes(sort) ? sort : 'name',
    dir: params.get('dir') === 'desc' ? 'desc' : 'asc',
  };
}

export function viewUrl(pathname, query, changes) {
  const params = new URLSearchParams(query);
  for (const [key, value] of Object.entries(changes)) {
    if (value === DEFAULTS[key]) params.delete(key);
    else params.set(key, value);
  }
  return params.size ? `${pathname}?${params}` : pathname;
}

export const nextSort = (view, column) =>
  ({ sort: column, dir: view.sort === column && view.dir === 'asc' ? 'desc' : 'asc' });

function sorted(rows, { sort, dir }) {
  const key = sort === 'updated' ? 'updated_at' : sort;
  const sign = dir === 'desc' ? -1 : 1;
  const compare = (a, b) => (typeof a[key] === 'number' ? a[key] - b[key] : String(a[key] ?? '').localeCompare(String(b[key] ?? '')));
  return [...rows].sort((a, b) => sign * compare(a, b) || a.name.localeCompare(b.name));
}

const linked = (product, id) => product.product_supplier.some((link) => link.supplier_id === id);

export function productRows(products, suppliers, view) {
  const rows = search(products, view.q)
    .filter((p) => view.filter === 'all' || (view.filter === 'out' ? p.stock === 0 : p.stock < LOW_STOCK))
    .filter((p) => !view.supplier || linked(p, view.supplier))
    .map((p) => ({
      ...p,
      record: p,
      suppliers: suppliers.filter((s) => linked(p, s.id)).map((s) => s.name).sort((a, b) => a.localeCompare(b)).join(', '),
    }));
  return sorted(rows, view);
}

export function supplierRows(suppliers, products, view) {
  const found = search(suppliers.map((s) => ({ ...s, record: s, description: s.location })), view.q);
  return sorted(found.map((s) => ({ ...s, count: products.filter((p) => linked(p, s.id)).length })), view);
}
