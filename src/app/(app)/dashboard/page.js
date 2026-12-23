'use client';

import { useStore } from '@/components/Store';
import { LOW_STOCK, lowStock, stockValue } from '@/lib/inventory';

const money = (value) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Dashboard() {
  const { products, suppliers } = useStore();
  const low = lowStock(products);
  const max = Math.max(1, ...products.map((p) => p.stock));
  return (
    <>
      <h1 tabIndex={-1}>Dashboard</h1>
      <dl className="stats">
        <div><dt>Products</dt><dd>{products.length}</dd></div>
        <div><dt>Suppliers</dt><dd>{suppliers.length}</dd></div>
        <div><dt>Total stock value</dt><dd>{money(stockValue(products))}</dd></div>
      </dl>
      <section className="card">
        <h2>Low stock (below {LOW_STOCK})</h2>
        {low.length ? (
          <ul>{low.map((p) => <li key={p.id}>{p.name}: {p.stock} left</li>)}</ul>
        ) : <p>Nothing is running low.</p>}
      </section>
      <section className="card chart">
        <h2 id="chart">Stock per product</h2>
        {products.length ? (
          <ul aria-labelledby="chart">
            {products.map((p) => (
              <li key={p.id}>
                <span>{p.name}</span>
                <span className="track" aria-hidden="true"><span style={{ width: `${(p.stock / max) * 100}%` }} /></span>
                <span>{p.stock}</span>
              </li>
            ))}
          </ul>
        ) : <p>No products yet.</p>}
      </section>
    </>
  );
}
