import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react';
import Link from 'next/link';
import { money } from '@/lib/inventory';
import { stockLevel } from '@/lib/view';

export function Stock({ stock, max }) {
  const level = stockLevel(stock);
  return (
    <span className={`stock ${level.toLowerCase()}`}>
      <span className="count">{stock}</span>
      {level && <b>{level}</b>}
      <span className="level" aria-hidden="true"><span style={{ width: `${(stock / Math.max(1, max)) * 100}%` }} /></span>
    </span>
  );
}

function Head({ columns, view, onSort }) {
  return (
    <thead role="rowgroup">
      <tr role="row">
        {columns.map(([key, label]) => {
          const active = view.sort === key;
          const Icon = !active ? ChevronsUpDown : view.dir === 'asc' ? ArrowUp : ArrowDown;
          return (
            <th key={key} role="columnheader" scope="col" className={`col-${key}`}
              aria-sort={active ? (view.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
              <button type="button" onClick={() => onSort?.(key)}>{label}<Icon className="icon" aria-hidden="true" /></button>
            </th>
          );
        })}
      </tr>
    </thead>
  );
}

// The whole row opens the sheet; the name is the button that the keyboard and screen readers use.
const openRow = (record, onOpen) => (e) => {
  if (e.target.closest('a, button')) return;
  e.currentTarget.querySelector('button').focus();
  onOpen?.(record);
};

const day = (value) => (value
  ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
  : '-');

const PRODUCT_COLUMNS = [['name', 'Name'], ['suppliers', 'Suppliers'], ['price', 'Price'], ['stock', 'Stock'], ['updated', 'Updated']];

export function ProductTable({ rows, max, view, onSort, onOpen }) {
  return (
    <table className="data products" role="table" aria-label="Products">
      <Head columns={PRODUCT_COLUMNS} view={view} onSort={onSort} />
      <tbody role="rowgroup">
        {rows.map((p) => (
          <tr key={p.id} role="row" onClick={openRow(p.record, onOpen)}>
            <td role="cell" className="col-name">
              <button type="button" className="name" onClick={() => onOpen?.(p.record)}>{p.name}</button>
              {p.description && <span className="sub">{p.description}</span>}
            </td>
            <td role="cell" className="col-suppliers">{p.suppliers || 'None'}</td>
            <td role="cell" className="col-price">{money(p.price)}</td>
            <td role="cell" className="col-stock"><Stock stock={p.stock} max={max} /></td>
            <td role="cell" className="col-updated">{day(p.updated_at)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const SUPPLIER_COLUMNS = [['name', 'Name'], ['location', 'Location'], ['email', 'Email'], ['count', 'Products']];

export function SupplierTable({ rows, view, onSort, onOpen }) {
  return (
    <table className="data suppliers" role="table" aria-label="Suppliers">
      <Head columns={SUPPLIER_COLUMNS} view={view} onSort={onSort} />
      <tbody role="rowgroup">
        {rows.map((s) => (
          <tr key={s.id} role="row" onClick={openRow(s.record, onOpen)}>
            <td role="cell" className="col-name"><button type="button" className="name" onClick={() => onOpen(s.record)}>{s.name}</button></td>
            <td role="cell" className="col-location">{s.location}</td>
            <td role="cell" className="col-email"><a href={`mailto:${s.email}`}>{s.email}</a></td>
            <td role="cell" className="col-count">
              <Link href={`/products?supplier=${s.id}`} aria-label={`${s.count} ${s.count === 1 ? 'product' : 'products'} from ${s.name}`}>{s.count}</Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
