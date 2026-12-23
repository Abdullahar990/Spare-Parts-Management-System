'use client';

import { SupplierTable } from '@/components/Tables';
import { useStore } from '@/components/Store';
import { useView } from '@/lib/useView';
import { supplierRows } from '@/lib/view';
import { useEditor } from '../layout';

export default function Suppliers() {
  const { products, suppliers } = useStore();
  const { view, sortBy } = useView();
  const open = useEditor();
  const rows = supplierRows(suppliers, products, view);

  return (
    <>
      <div className="heading"><h1 tabIndex={-1}>Suppliers</h1></div>
      <p className="sr-only" role="status">{rows.length} of {suppliers.length} suppliers shown</p>
      {rows.length ? <SupplierTable rows={rows} view={view} onSort={sortBy} onOpen={open} /> : (
        <p className="empty">{suppliers.length ? 'No suppliers match your search.' : 'No suppliers yet. Add one to get started.'}</p>
      )}
    </>
  );
}
