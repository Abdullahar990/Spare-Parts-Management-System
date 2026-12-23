'use client';

import { useState } from 'react';
import { Confirm, Field, FormDialog } from '@/components/Modal';
import { useStore } from '@/components/Store';
import { search, validateSupplier } from '@/lib/inventory';

export default function Suppliers() {
  const { status, products, suppliers, write } = useStore();
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(null); // {} for a new supplier
  const [deleting, setDeleting] = useState(null);
  const readOnly = status !== 'ready';
  const shown = search(suppliers.map((s) => ({ ...s, description: s.location })), query);
  const productCount = (supplier) =>
    products.filter((p) => p.product_supplier.some((link) => link.supplier_id === supplier.id)).length;

  const save = (values) => write(async (db) => {
    const table = db.from('suppliers');
    const result = await (editing.id ? table.update(values).eq('id', editing.id) : table.insert(values)).select('id');
    if (result.error || result.data.length) return result;
    return { error: { code: 'P0001', message: 'This supplier no longer exists.' } };
  }, 'Could not save the supplier. Check the values and try again.');

  return (
    <>
      <div className="heading">
        <h1 tabIndex={-1}>Suppliers</h1>
        <button type="button" className="primary" onClick={() => setEditing({})} disabled={readOnly}>Add supplier</button>
      </div>
      <Field label="Search by name or location" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!suppliers.length ? <p>No suppliers yet. Add one to get started.</p>
        : !shown.length ? <p role="status">No suppliers match your search.</p> : (
          <table>
            <thead>
              <tr><th>Name</th><th>Location</th><th>Email</th><th>Products</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {shown.map((s) => (
                <tr key={s.id}>
                  <td data-label="Name">{s.name}</td>
                  <td data-label="Location">{s.location}</td>
                  <td data-label="Email">{s.email}</td>
                  <td data-label="Products">{productCount(s)}</td>
                  <td className="actions">
                    <button type="button" onClick={() => setEditing(s)} disabled={readOnly} aria-label={`Edit ${s.name}`}>Edit</button>
                    <button type="button" onClick={() => setDeleting(s)} disabled={readOnly} aria-label={`Delete ${s.name}`}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

      {editing && (
        <FormDialog
          title={editing.id ? 'Edit supplier' : 'Add supplier'}
          onClose={() => setEditing(null)}
          validate={(data) => validateSupplier(Object.fromEntries(data))}
          onSave={save}
        >
          {(errors) => (
            <>
              <Field label="Name" name="name" defaultValue={editing.name} error={errors.name} />
              <Field label="Location" name="location" defaultValue={editing.location} error={errors.location} />
              <Field label="Email" name="email" type="email" defaultValue={editing.email} error={errors.email} />
            </>
          )}
        </FormDialog>
      )}
      {deleting && (
        <Confirm
          title="Delete supplier?"
          text={`"${deleting.name}" will be deleted and removed from its products.`}
          action="Delete"
          onClose={() => setDeleting(null)}
          onConfirm={() => write((db) => db.from('suppliers').delete().eq('id', deleting.id), 'Could not delete the supplier.')}
        />
      )}
    </>
  );
}
