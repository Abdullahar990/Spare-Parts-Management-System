import { createClient } from '@supabase/supabase-js';
import { byName, isDown } from './inventory';
import * as sample from '@/data/sample';

const TIMEOUT = 8000;

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  {
    db: { schema: 'spareparts', retry: false },
    global: { fetch: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT) }) },
  },
);

const signedOut = { status: 'signedout', products: [], suppliers: [] };
const asleep = {
  status: 'asleep',
  products: [...sample.products].sort(byName),
  suppliers: [...sample.suppliers].sort(byName),
};

// auth-js retries a token refresh for longer than TIMEOUT, so the whole call is raced too.
const timed = (promise) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), TIMEOUT)),
]);

export async function signOut() {
  await timed(supabase.auth.signOut({ scope: 'local' })).catch(() => {});
  return signedOut;
}

async function fetchAll() {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (!session) return isDown(sessionError) ? asleep : signedOut;
  const [products, suppliers] = await Promise.all([
    supabase.from('products').select('*, product_supplier(supplier_id)').order('name'),
    supabase.from('suppliers').select('*').order('name'),
  ]);
  const failed = [products, suppliers].find((result) => result.error);
  if (failed) return failed.status === 401 ? signOut() : asleep;
  // A deleted account keeps a valid token for a while and simply sees no rows.
  if (!products.data.length && !suppliers.data.length) {
    const { error } = await supabase.auth.getUser();
    if (error) return isDown(error) ? asleep : signOut();
  }
  return { status: 'ready', products: products.data, suppliers: suppliers.data };
}

export const read = () => timed(fetchAll()).catch(() => asleep);

// Returns { state } to show, or { error } for the start page.
export async function start() {
  const failed = (error, status) => {
    if (isDown(error, status)) return { state: asleep };
    return {
      error: (status ?? error.status) === 429
        ? 'Too many new demos from this network. Try again in an hour.'
        : 'Could not start the demo. Try again.',
    };
  };
  try {
    const { data: { session } } = await timed(supabase.auth.getSession());
    if (!session) {
      const { error } = await timed(supabase.auth.signInAnonymously());
      if (error) return failed(error);
    }
    const counts = await timed(Promise.all(['suppliers', 'products'].map(
      (table) => supabase.from(table).select('id', { count: 'exact', head: true }),
    )));
    const bad = counts.find((result) => result.error);
    if (bad) return failed(bad.error, bad.status);
    if (counts.every((result) => result.count === 0)) {
      const { error, status } = await timed(supabase.rpc('reset_demo'));
      if (error) return failed(error, status);
    }
    return { state: await read() };
  } catch {
    return { state: asleep };
  }
}
