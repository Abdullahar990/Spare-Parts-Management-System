'use client';

import { useState } from 'react';
import { Confirm, Field, FormDialog } from '@/components/Modal';
import { useStore } from '@/components/Store';
import { search, validateProduct } from '@/lib/inventory';

export default function Products() {
  const { status, products, suppliers, write } = useStore();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // {} for a new product
  const [deleting, setDeleting] = useState(null);
  const readOnly = status !== 'ready';
  const shown = search(products, query);
  const linked = (product) => product.product_supplier.map((link) => link.supplier_id);
  const supplierNames = (product) =>
    suppliers.filter((s) => linked(product).includes(s.id)).map((s) => s.name).join(', ') || 'None';

  return (
    <>
      <div className="heading">
        <h1 tabIndex={-1}>Products</h1>
        <button type="button" className="primary" onClick={() => setEditing({})} disabled={readOnly}>Add product</button>
      </div>
      <Field label="Search by name or description" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!products.length ? <p>No products yet. Add one to get started.</p>
        : !shown.length ? <p role="status">No products match your search.</p> : (
          <table>
            <thead>
              <tr><th>Name</th><th>Description</th><th>Suppliers</th><th>Price</th><th>Stock</th><th>Updated</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id}>
                  <td data-label="Name">{p.name}</td>
                  <td data-label="Description">{p.description || '-'}</td>
                  <td data-label="Suppliers">{supplierNames(p)}</td>
                  <td data-label="Price">{p.price.toFixed(2)}</td>
                  <td data-label="Stock">{p.stock}</td>
                  <td data-label="Updated">{p.updated_at ? new Date(p.updated_at).toLocaleDateString() : '-'}</td>
                  <td className="actions">
                    <button type="button" onClick={() => setEditing(p)} disabled={readOnly} aria-label={`Edit ${p.name}`}>Edit</button>
                    <button type="button" onClick={() => setDeleting(p)} disabled={readOnly} aria-label={`Delete ${p.name}`}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

      {editing && (
        <FormDialog
          title={editing.id ? 'Edit product' : 'Add product'}
          onClose={() => setEditing(null)}
          validate={(data) => {
            const result = validateProduct(Object.fromEntries(data));
            result.values.suppliers = data.getAll('suppliers').map(Number);
            return result;
          }}
          onSave={(v) => write((db) => db.rpc('save_product', {
            p_id: editing.id ?? null, p_name: v.name, p_description: v.description,
            p_price: v.price, p_stock: v.stock, p_suppliers: v.suppliers,
          }), 'Could not save the product. Check the values and try again.')}
        >
          {(errors) => (
            <>
              <Field label="Name" name="name" defaultValue={editing.name} error={errors.name} />
              <Field label="Description" name="description" as="textarea" rows={3} defaultValue={editing.description} error={errors.description} />
              <Field label="Price" name="price" inputMode="decimal" defaultValue={editing.price} error={errors.price} />
              <Field label="Stock" name="stock" inputMode="numeric" defaultValue={editing.stock} error={errors.stock} />
              <fieldset>
                <legend>Suppliers</legend>
                {suppliers.length ? suppliers.map((s) => (
                  <label key={s.id} className="check">
                    <input type="checkbox" name="suppliers" value={s.id} defaultChecked={editing.id && linked(editing).includes(s.id)} />
                    {s.name}
                  </label>
                )) : <p>Add a supplier first to link one.</p>}
              </fieldset>
            </>
          )}
        </FormDialog>
      )}
      {deleting && (
        <Confirm
          title="Delete product?"
          text={`"${deleting.name}" will be deleted.`}
          action="Delete"
          onClose={() => setDeleting(null)}
          onConfirm={() => write((db) => db.from('products').delete().eq('id', deleting.id), 'Could not delete the product.')}
        />
      )}
    </>
  );
}
