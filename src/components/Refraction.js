'use client';

import { useEffect } from 'react';
import { initRefraction } from '@/kit/glass';

export default function Refraction() {
  useEffect(() => initRefraction(), []);
  return null;
}
