export const LOW_STOCK = 5;

export const byName = (a, b) => a.name.localeCompare(b.name);

// Summed in cents so 0.1 + 0.2 stays 0.3.
export const stockValue = (products) =>
  products.reduce((sum, p) => sum + Math.round(p.price * 100) * p.stock, 0) / 100;

export const lowStock = (products) => products.filter((p) => p.stock < LOW_STOCK).sort(byName);

export function search(products, query) {
  const q = query.trim().toLowerCase();
  return products.filter((p) => `${p.name}\n${p.description}`.toLowerCase().includes(q));
}

// Lengths are counted in characters, as Postgres char_length does.
const length = (text) => [...text].length;
const between = (text, min, max) => length(text) >= min && length(text) <= max;

export function validateProduct(form) {
  const name = form.name.trim();
  const { description } = form;
  const price = form.price.trim();
  const stock = form.stock.trim();
  const errors = {};
  if (!between(name, 2, 80)) errors.name = 'Enter a name of 2 to 80 characters.';
  if (length(description) > 500) errors.description = 'Keep the description to 500 characters.';
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(price)) errors.price = 'Enter a price from 0 to 99,999,999.99, with at most 2 decimals.';
  if (!/^\d+$/.test(stock) || Number(stock) > 1000000) errors.stock = 'Enter a whole number from 0 to 1,000,000.';
  return { errors, values: { name, description, price: Number(price), stock: Number(stock) } };
}

export function validateSupplier(form) {
  const name = form.name.trim();
  const location = form.location.trim();
  const email = form.email.trim();
  const errors = {};
  if (!between(name, 2, 80)) errors.name = 'Enter a name of 2 to 80 characters.';
  if (!between(location, 2, 80)) errors.location = 'Enter a location of 2 to 80 characters.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || length(email) > 120) errors.email = 'Enter an email address, up to 120 characters.';
  return { errors, values: { name, location, email } };
}

export const isDown = (error, status = error?.status) =>
  status === 0 || status >= 500 || ['AuthRetryableFetchError', 'TimeoutError', 'AbortError'].includes(error?.name);

export const money = (value) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
