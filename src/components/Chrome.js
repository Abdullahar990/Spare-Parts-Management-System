'use client';

import { ChartColumn, Package, Plus, Search, SlidersHorizontal, Truck, Wrench } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { setTheme, watchTheme } from '@/lib/theme';
import { viewUrl } from '@/lib/view';

const SECTIONS = [['/products', 'Products', Package], ['/suppliers', 'Suppliers', Truck], ['/dashboard', 'Overview', ChartColumn]];

function DisplayMenu({ buttonRef, onClose, open, actions }) {
  const ref = useRef(null);
  const dark = useSyncExternalStore(watchTheme, () => document.documentElement.dataset.theme === 'dark', () => false);

  useEffect(() => {
    if (!open) return;
    ref.current.querySelector('input').focus();
    const outside = (e) => { if (!ref.current.contains(e.target) && !buttonRef.current.contains(e.target)) onClose(); };
    const escape = (e) => {
      if (e.key !== 'Escape') return;
      onClose();
      buttonRef.current.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open, onClose, buttonRef]);

  return (
    <div ref={ref} id="display-menu" className="menu glass" data-refract hidden={!open}>
      <label className="row">Dark appearance
        <input className="switch" type="checkbox" role="switch" checked={dark} onChange={(e) => setTheme(e.target.checked)} />
      </label>
      {actions.map(([label, run, disabled]) => (
        <button key={label} type="button" className="row" disabled={disabled} onClick={() => { onClose(); buttonRef.current.focus(); run(); }}>
          {label}
        </button>
      ))}
    </div>
  );
}

// The search field filters the list on screen. From Overview, it opens the product list.
function SearchField() {
  const pathname = usePathname();
  const router = useRouter();
  const q = useSearchParams().get('q') ?? '';
  const input = useRef(null);
  const onSuppliers = pathname === '/suppliers';
  const list = onSuppliers ? '/suppliers' : '/products';

  // Not controlled: the URL lags a keystroke behind, which would move the caret.
  useEffect(() => {
    if (document.activeElement !== input.current) input.current.value = q;
  }, [q, pathname]);
  useEffect(() => {
    const back = () => { input.current.value = new URLSearchParams(window.location.search).get('q') ?? ''; };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);

  const onChange = (e) => {
    const value = e.target.value;
    if (pathname !== list) { router.push(viewUrl(list, '', { q: value })); return; }
    // One history entry for a search, not one for each letter.
    const before = new URLSearchParams(window.location.search).get('q');
    window.history[before ? 'replaceState' : 'pushState'](null, '', viewUrl(list, window.location.search, { q: value }));
  };

  return (
    <label className="search">
      <Search className="icon" aria-hidden="true" />
      <input ref={input} type="search" aria-label={onSuppliers ? 'Search suppliers by name or location' : 'Search products by name or description'} defaultValue={q} placeholder={onSuppliers ? 'Search suppliers' : 'Search products'} onChange={onChange} />
    </label>
  );
}

// The floating toolbar, its menu (a sibling, so glass is never inside glass) and the phone tab bar.
export default function Chrome({ onAdd, addDisabled, actions }) {
  const pathname = usePathname();
  const [menu, setMenu] = useState(false);
  const [seenPath, setSeenPath] = useState(pathname);
  const button = useRef(null);
  const closeMenu = useState(() => () => setMenu(false))[0];
  const add = pathname === '/suppliers' ? 'Add supplier' : 'Add product';
  const links = SECTIONS.map(([href, label, Icon]) => ({ href, label, Icon, current: pathname === href ? 'page' : undefined }));

  if (seenPath !== pathname) {
    setSeenPath(pathname);
    setMenu(false);
  }

  return (
    <>
      <div className="top-wrap">
        <header className="top glass" data-refract>
          <Link href="/products" className="brand" aria-label="Spare Parts"><Wrench className="icon" aria-hidden="true" /><span>Spare Parts</span></Link>
          <nav className="top-links" aria-label="Main">
            {links.map(({ href, label, current }) => <Link key={href} className="btn btn-bar" href={href} aria-current={current}>{label}</Link>)}
          </nav>
          <SearchField />
          <button type="button" className="btn btn-primary add" aria-label={add} onClick={onAdd} disabled={addDisabled}>
            <Plus className="icon" aria-hidden="true" /><span>{add}</span>
          </button>
          <button ref={button} type="button" className="icon-btn" aria-label="Display options" aria-expanded={menu} aria-controls="display-menu" onClick={() => setMenu((open) => !open)}>
            <SlidersHorizontal className="icon" aria-hidden="true" />
          </button>
        </header>
        <DisplayMenu buttonRef={button} open={menu} onClose={closeMenu} actions={actions} />
      </div>
      <nav className="tabs glass" data-refract aria-label="Main">
        {links.map(({ href, label, Icon, current }) => <Link key={href} href={href} aria-current={current}><Icon className="icon" aria-hidden="true" />{label}</Link>)}
      </nav>
    </>
  );
}
