'use client';

import { Check } from 'lucide-react';
import { EditSheet, Field } from '@/components/Sheet';
import { useStore } from '@/components/Store';
import { validateProduct, validateSupplier } from '@/lib/inventory';

export function ProductSheet({ record, onClose }) {
  const { status, suppliers, write } = useStore();
  const linked = record.product_supplier?.map((link) => link.supplier_id) ?? [];
  return (
    <EditSheet
      title={record.id ? 'Edit product' : 'Add product'}
      readOnly={status !== 'ready'}
      onClose={onClose}
      validate={(data) => {
        const result = validateProduct(Object.fromEntries(data));
        result.values.suppliers = data.getAll('suppliers').map(Number);
        return result;
      }}
      onSave={(v) => write((db) => db.rpc('save_product', {
        p_id: record.id ?? null, p_name: v.name, p_description: v.description,
        p_price: v.price, p_stock: v.stock, p_suppliers: v.suppliers,
      }), 'Could not save the product. Check the values and try again.')}
      remove={record.id ? {
        title: 'Delete product?',
        text: `"${record.name}" will be deleted.`,
        run: () => write((db) => db.from('products').delete().eq('id', record.id), 'Could not delete the product.'),
      } : null}
    >
      {(errors) => (
        <>
          <Field label="Name" name="name" defaultValue={record.name} error={errors.name} />
          <Field label="Description" name="description" as="textarea" rows={2} defaultValue={record.description} error={errors.description} />
          <div className="pair">
            <Field label="Price" name="price" inputMode="decimal" defaultValue={record.price} error={errors.price} />
            <Field label="Stock" name="stock" inputMode="numeric" defaultValue={record.stock} error={errors.stock} />
          </div>
          <fieldset>
            <legend>Suppliers</legend>
            {suppliers.length ? (
              <div className="chips">
                {suppliers.map((s) => (
                  <label key={s.id} className="chip">
                    <input type="checkbox" name="suppliers" value={s.id} defaultChecked={linked.includes(s.id)} />
                    <Check className="icon" aria-hidden="true" />{s.name}
                  </label>
                ))}
              </div>
            ) : <p>Add a supplier first to link one.</p>}
          </fieldset>
        </>
      )}
    </EditSheet>
  );
}

export function SupplierSheet({ record, onClose }) {
  const { status, write } = useStore();
  const save = (values) => write(async (db) => {
    const table = db.from('suppliers');
    const result = await (record.id ? table.update(values).eq('id', record.id) : table.insert(values)).select('id');
    if (result.error || result.data.length) return result;
    return { error: { code: 'P0001', message: 'This supplier no longer exists.' } };
  }, 'Could not save the supplier. Check the values and try again.');
  return (
    <EditSheet
      title={record.id ? 'Edit supplier' : 'Add supplier'}
      readOnly={status !== 'ready'}
      onClose={onClose}
      validate={(data) => validateSupplier(Object.fromEntries(data))}
      onSave={save}
      remove={record.id ? {
        title: 'Delete supplier?',
        text: `"${record.name}" will be deleted and removed from its products.`,
        run: () => write((db) => db.from('suppliers').delete().eq('id', record.id), 'Could not delete the supplier.'),
      } : null}
    >
      {(errors) => (
        <>
          <Field label="Name" name="name" defaultValue={record.name} error={errors.name} />
          <Field label="Location" name="location" defaultValue={record.location} error={errors.location} />
          <Field label="Email" name="email" type="email" defaultValue={record.email} error={errors.email} />
        </>
      )}
    </EditSheet>
  );
}
