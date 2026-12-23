'use client';

import { LayoutDashboard, LogOut, Package, RotateCcw, Truck } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Confirm } from '@/components/Modal';
import { useStore } from '@/components/Store';

const links = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/products', 'Products', Package],
  ['/suppliers', 'Suppliers', Truck],
];

export default function AppLayout({ children }) {
  const { status, write, end, retry } = useStore();
  const pathname = usePathname();
  const router = useRouter();
  const [resetting, setResetting] = useState(false);
  const [retrying, setRetrying] = useState(false);

  const onRetry = async () => {
    setRetrying(true);
    // The button goes away on success, so move focus to the heading.
    if (await retry() === 'ready') document.querySelector('h1')?.focus();
    setRetrying(false);
  };

  useEffect(() => {
    if (status === 'signedout') router.replace('/');
  }, [status, router]);

  return (
    <div className="shell">
      <header className="sidebar">
        <span className="logo">SPMS</span>
        <nav aria-label="Main">
          {links.map(([href, label, Icon]) => (
            <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}>
              <Icon size={18} aria-hidden="true" /> {label}
            </Link>
          ))}
        </nav>
        <div className="session">
          <button type="button" onClick={() => setResetting(true)} disabled={status !== 'ready'}>
            <RotateCcw size={18} aria-hidden="true" /> Reset demo data
          </button>
          <button type="button" onClick={end} disabled={status === 'loading'}>
            <LogOut size={18} aria-hidden="true" /> End demo
          </button>
        </div>
      </header>
      <main>
        {status === 'asleep' && (
          <div className="note" role="status">
            <p>The live database is asleep, so this is sample data and changes are off.</p>
            <button type="button" onClick={onRetry} disabled={retrying}>{retrying ? 'Trying...' : 'Try again'}</button>
          </div>
        )}
        {status === 'ready' || status === 'asleep' ? children : <p role="status">Loading...</p>}
      </main>
      {resetting && (
        <Confirm
          title="Reset demo data?"
          text="Your changes are removed and the sample data comes back."
          action="Reset"
          onClose={() => setResetting(false)}
          onConfirm={() => write((db) => db.rpc('reset_demo'), 'Could not reset the data. Try again.')}
        />
      )}
    </div>
  );
}
