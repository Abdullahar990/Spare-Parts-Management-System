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
  // Seeds an account once, so it also finishes a start that was cut off.
  const opened = await supabase.rpc('start_demo');
  if (opened.error) return recover(opened);
  const [products, suppliers] = await Promise.all([
    supabase.from('products').select('*, product_supplier(supplier_id)').order('name'),
    supabase.from('suppliers').select('*').order('name'),
  ]);
  const failed = [products, suppliers].find((result) => result.error);
  if (failed) return recover(failed);
  return { status: 'ready', products: products.data, suppliers: suppliers.data };
}

// A deleted account keeps a valid token for a while, so ask who we are before blaming the database.
async function recover({ error, status }) {
  if (status === 401) return signOut();
  if (isDown(error, status)) return asleep;
  const { error: userError } = await supabase.auth.getUser();
  return userError && !isDown(userError) ? signOut() : asleep;
}

export const read = () => timed(fetchAll()).catch(() => asleep);

// Returns { state } to show, or { error } for the start page.
export async function start() {
  try {
    const { data: { session } } = await timed(supabase.auth.getSession());
    if (!session) {
      const { error } = await timed(supabase.auth.signInAnonymously());
      if (error && !isDown(error)) {
        return {
          error: error.status === 429
            ? 'Too many new demos from this network. Try again in an hour.'
            : 'Could not start the demo. Try again.',
        };
      }
      if (error) return { state: asleep };
    }
    return { state: await read() };
  } catch {
    return { state: asleep };
  }
}
