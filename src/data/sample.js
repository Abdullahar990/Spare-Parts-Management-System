// The same rows reset_demo() inserts. Shown read-only when the database does not answer.
export const suppliers = [
  { id: 1, name: 'Ravi Auto Traders', location: 'Lahore', email: 'sales@ravi-auto.example' },
  { id: 2, name: 'Clifton Motor Parts', location: 'Karachi', email: 'orders@clifton-motor.example' },
  { id: 3, name: 'Margalla Spares', location: 'Islamabad', email: 'hello@margalla-spares.example' },
  { id: 4, name: 'Chenab Bearings', location: 'Faisalabad', email: 'info@chenab-bearings.example' },
];

const product = (id, name, description, price, stock, ...supplierIds) =>
  ({ id, name, description, price, stock, product_supplier: supplierIds.map((supplier_id) => ({ supplier_id })) });

export const products = [
  product(1, 'Brake pad set', 'Front axle, ceramic', 34.5, 42, 1, 2),
  product(2, 'Oil filter', 'Spin-on, 3/4-16 thread', 6.9, 180, 1),
  product(3, 'Spark plug', 'Iridium, 14 mm', 9.25, 96, 2),
  product(4, 'Timing belt', '113 teeth', 27, 4, 3),
  product(5, 'Alternator', '12 V, 90 A, remanufactured', 118, 3, 3),
  product(6, 'Wheel bearing', 'Front hub, sealed', 22.75, 25, 4),
  product(7, 'Air filter', 'Panel type', 8.4, 0, 1),
  product(8, 'Headlight bulb', 'H4, 60/55 W', 5.1, 210),
];
