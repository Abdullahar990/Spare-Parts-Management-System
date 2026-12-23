'use client';

import { Moon } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, Suspense, useContext, useEffect, useRef, useState } from 'react';
import Chrome from '@/components/Chrome';
import { ProductSheet, SupplierSheet } from '@/components/Records';
import { ConfirmStep, Sheet } from '@/components/Sheet';
import { useStore } from '@/components/Store';

const Editor = createContext(null);
// open(record) shows that product's or supplier's sheet, by the page it is called from.
export const useEditor = () => useContext(Editor);

function Shell({ children }) {
  const { status, write, end, retry } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [editing, setEditing] = useState(null); // the record ({} for a new one) and its sheet
  const [resetting, setResetting] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const hadSession = useRef(false);
  const open = status === 'ready' || status === 'asleep';
  // The sheet is chosen when it opens: Back can change the page under it.
  const edit = (record) => setEditing({ record, RecordSheet: pathname === '/suppliers' ? SupplierSheet : ProductSheet });

  const onRetry = async () => {
    setRetrying(true);
    // The button goes away on success, so move focus to the heading.
    if (await retry() === 'ready') document.querySelector('h1')?.focus();
    setRetrying(false);
  };

  useEffect(() => {
    if (open) hadSession.current = true;
    if (status !== 'signedout') return;
    // A shared view is kept, so "Start demo" can open it.
    if (!hadSession.current && window.location.search) sessionStorage.setItem('next', window.location.pathname + window.location.search);
    router.replace('/');
  }, [status, open, router]);

  return (
    <Editor.Provider value={edit}>
      <Chrome
        onAdd={() => edit({})}
        addDisabled={status !== 'ready'}
        actions={[['Reset demo data', () => setResetting(true), status !== 'ready'], ['End demo', end, status === 'loading']]}
      />
      <main className="page">
        {status === 'asleep' && (
          <div className="note" role="status">
            <Moon className="icon" aria-hidden="true" />
            <p>The live database is asleep, so this is sample data and changes are off.</p>
            <button type="button" className="btn btn-plain" onClick={onRetry} disabled={retrying}>{retrying ? 'Trying...' : 'Try again'}</button>
          </div>
        )}
        {open ? children : (
          <div role="status"><span className="sr-only">Loading...</span><div className="skeleton" aria-hidden="true" /></div>
        )}
      </main>
      {editing && <editing.RecordSheet record={editing.record} onClose={() => setEditing(null)} />}
      {resetting && (
        <Sheet title="Reset demo data?" onClose={() => setResetting(false)}>
          <ConfirmStep
            text="Your changes are removed and the sample data comes back."
            action="Reset"
            onConfirm={() => write((db) => db.rpc('reset_demo'), 'Could not reset the data. Try again.')}
            onCancel={() => setResetting(false)}
            onDone={() => setResetting(false)}
          />
        </Sheet>
      )}
    </Editor.Provider>
  );
}

// The search field and the lists read the URL, so they need a Suspense boundary.
export default function AppLayout({ children }) {
  return <Suspense><Shell>{children}</Shell></Suspense>;
}
