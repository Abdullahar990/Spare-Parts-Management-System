'use client';

import { Wrench } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Problem } from '@/components/Sheet';
import { useStore } from '@/components/Store';
import { ProductTable } from '@/components/Tables';
import { products, suppliers } from '@/data/sample';
import { parseView, productRows } from '@/lib/view';

const view = parseView(new URLSearchParams());
const rows = productRows(products, suppliers, view);
const max = Math.max(...products.map((p) => p.stock));

export default function Home() {
  const { status, start } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status !== 'ready' && status !== 'asleep') return;
    const next = sessionStorage.getItem('next');
    sessionStorage.removeItem('next');
    router.replace(next ?? '/products');
  }, [status, router]);

  const onStart = async () => {
    setBusy(true);
    setError('');
    const message = await start();
    if (message) { setError(message); setBusy(false); }
  };

  return (
    <main className="start">
      {/* A real piece of the app behind the glass. Not for reading or using. */}
      <div className="preview" aria-hidden="true" inert>
        <ProductTable rows={rows} max={max} view={view} />
      </div>
      <div className="welcome glass" data-refract>
        <Wrench className="icon" aria-hidden="true" />
        <h1>Spare Parts</h1>
        <p>An inventory for car spare parts: see what is running out, what is in stock and who supplies it.</p>
        <button type="button" className="btn btn-primary" onClick={onStart} disabled={busy || status !== 'signedout'}>
          {busy ? 'Starting...' : 'Start demo'}
        </button>
        {error && <Problem>{error}</Problem>}
        <p className="fine">No email or password. You get a private copy of sample data that is deleted after 24 hours.</p>
      </div>
    </main>
  );
}
