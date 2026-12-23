'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import * as db from '@/lib/db';
import { isDown } from '@/lib/inventory';

const Store = createContext(null);
export const useStore = () => useContext(Store);

export default function StoreProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', products: [], suppliers: [] });
  const load = useCallback(() => db.read().then((next) => {
    setState(next);
    return next.status;
  }), []);
  useEffect(() => { load(); }, [load]);

  const start = async () => {
    const { state: next, error } = await db.start();
    if (next) setState(next);
    return error;
  };

  // Runs a change, reloads, and returns the message to show ('' on success).
  const write = async (run, fallback) => {
    const { error, status } = await run(db.supabase);
    // Reloading after a failure also notices a deleted account or a sleeping database.
    await load();
    if (!error) return '';
    if (error.code === 'P0001') return error.message;
    return isDown(error, status) ? 'Could not reach the database. Try again.' : fallback;
  };

  const end = async () => setState(await db.signOut());

  return <Store.Provider value={{ ...state, start, write, end, retry: load }}>{children}</Store.Provider>;
}
