'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useStore } from '@/components/Store';

export default function Home() {
  const { status, start } = useStore();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'ready' || status === 'asleep') router.replace('/dashboard');
  }, [status, router]);

  const onStart = async () => {
    setBusy(true);
    setError('');
    const message = await start();
    if (message) { setError(message); setBusy(false); }
  };

  return (
    <main className="start">
      <h1>SPMS</h1>
      <p className="subtitle">Spare Parts Management System</p>
      <button type="button" className="primary" onClick={onStart} disabled={busy || status !== 'signedout'}>
        {busy ? 'Starting...' : 'Start demo'}
      </button>
      {error && <p className="error" role="alert">{error}</p>}
      <p>No email or password. You get a private copy of sample data that is deleted after 24 hours.</p>
    </main>
  );
}
