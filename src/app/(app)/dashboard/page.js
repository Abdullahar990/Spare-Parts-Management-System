'use client';

import Link from 'next/link';
import { Stock } from '@/components/Tables';
import { useStore } from '@/components/Store';
import { lowStock, money, stockValue } from '@/lib/inventory';
import { supplierRows, parseView } from '@/lib/view';

export default function Overview() {
  const { products, suppliers } = useStore();
  const low = lowStock(products).sort((a, b) => a.stock - b.stock);
  const max = Math.max(1, ...products.map((p) => p.stock));
  const value = money(stockValue(products));
  const bySupplier = supplierRows(suppliers, products, { ...parseView(new URLSearchParams()), sort: 'count', dir: 'desc' });

  return (
    <>
      <div className="heading"><h1 tabIndex={-1}>Overview</h1></div>
      <div className="answers">
        <section className="panel" aria-labelledby="low">
          <h2 id="low">Out of stock or low</h2>
          {low.length ? (
            <>
              <p className="big">{low.length} {low.length === 1 ? 'item' : 'items'}</p>
              <ul className="lines">{low.map((p) => <li key={p.id}><span>{p.name}</span><Stock stock={p.stock} max={max} /></li>)}</ul>
              <Link className="btn btn-primary" href="/products?filter=low">Show these products</Link>
            </>
          ) : <p>Nothing is running low.</p>}
        </section>
        <section className="panel" aria-labelledby="value">
          <h2 id="value">Total stock value</h2>
          <p className="big" style={{ '--len': value.length }}>{value}</p>
          <p className="muted">{products.length} {products.length === 1 ? 'product' : 'products'}, price times stock</p>
        </section>
        <section className="panel" aria-labelledby="per">
          <h2 id="per">Products per supplier</h2>
          {bySupplier.length ? (
            <ul className="lines links">
              {bySupplier.map((s) => <li key={s.id}><Link href={`/products?supplier=${s.id}`}><span>{s.name}</span><span className="count">{s.count}</span></Link></li>)}
            </ul>
          ) : <p>No suppliers yet.</p>}
        </section>
      </div>
      <section className="panel chart" aria-labelledby="chart">
        <h2 id="chart">Stock per product</h2>
        {products.length ? (
          <ul aria-labelledby="chart">
            {products.map((p) => <li key={p.id}><span>{p.name}</span><Stock stock={p.stock} max={max} /></li>)}
          </ul>
        ) : <p>No products yet.</p>}
      </section>
    </>
  );
}
