'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { nextSort, parseView, viewUrl } from './view';

// pushState keeps Back working; Next.js keeps useSearchParams in step with it.
export function useView() {
  const pathname = usePathname();
  const view = parseView(useSearchParams());
  const change = (changes) => window.history.pushState(null, '', viewUrl(pathname, window.location.search, changes));
  return { view, change, sortBy: (column) => change(nextSort(view, column)) };
}
