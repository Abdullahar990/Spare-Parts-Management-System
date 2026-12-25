'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { nextSort, parseView, viewUrl } from './view';

// pushState keeps Back working; Next.js keeps useSearchParams in step with it.
export function useView() {
  const pathname = usePathname();
  const view = parseView(useSearchParams());
  const change = (changes) => {
    const url = viewUrl(pathname, window.location.search, changes);
    // Pressing the filter that is already on would add a step that Back seems to ignore.
    if (url !== window.location.pathname + window.location.search) window.history.pushState(null, '', url);
  };
  return { view, change, sortBy: (column) => change(nextSort(view, column)) };
}
