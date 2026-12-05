'use client';

import { useEffect, useMemo, useState } from 'react';
import { debounce } from '@/lib/debounce';

/** `value`, but only after it has stopped changing for `ms` milliseconds (the first value at once). */
export function useDebouncedValue<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  const debounced = useMemo(() => debounce<T>(setSettled, ms), [ms]);
  useEffect(() => {
    debounced.call(value);
    return debounced.cancel;
  }, [value, debounced]);
  return settled;
}
