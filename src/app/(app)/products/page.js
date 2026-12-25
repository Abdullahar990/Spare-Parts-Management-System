'use client';

import { X } from 'lucide-react';
import { ProductTable } from '@/components/Tables';
import { useStore } from '@/components/Store';
import { useView } from '@/lib/useView';
import { productRows } from '@/lib/view';
import { useEditor } from '../layout';

const FILTERS = [['all', 'All'], ['low', 'Low stock'], ['out', 'Out of stock']];

export default function Products() {
  const { products, suppliers } = useStore();
  const { view, change, sortBy } = useView();
  const open = useEditor();
  const rows = productRows(products, suppliers, view);
  const supplier = suppliers.find((s) => s.id === view.supplier);
  const max = Math.max(1, ...products.map((p) => p.stock));
  const thumb = FILTERS.findIndex(([key]) => key === view.filter);

  return (
    <>
      <div className="heading">
        <h1 tabIndex={-1}>Products</h1>
        <div className="segmented" role="group" aria-label="Stock filter">
          <span className="thumb" style={{ '--w': 'calc((100% - 8px) / 3)', '--x': `calc(4px + ${thumb * 100}%)` }} aria-hidden="true" />
          {FILTERS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={view.filter === key} onClick={() => change({ filter: key })}>{label}</button>
          ))}
        </div>
      </div>
      {view.supplier > 0 && (
        <button type="button" className="btn btn-plain clear" onClick={() => change({ supplier: 0 })}>
          <span className="clear-name">Supplier: {supplier?.name ?? 'not found'}</span><X className="icon" aria-hidden="true" /><span className="sr-only">, show all suppliers</span>
        </button>
      )}
      <p className="sr-only" role="status">{rows.length} of {products.length} products shown</p>
      {rows.length ? <ProductTable rows={rows} max={max} view={view} onSort={sortBy} onOpen={open} /> : (
        <p className="empty">
          {!products.length ? 'No products yet. Add one to get started.'
            : view.q ? 'No products match your search.' : 'No products match this filter.'}
        </p>
      )}
    </>
  );
}
