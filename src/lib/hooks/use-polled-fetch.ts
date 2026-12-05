'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Options = {
  fetchOnMount?: boolean;
};

type PolledState<T> = { data: T; updatedAt: number | null };

/**
 * Like `usePolledFetch`, plus the time of the last successful fetch (null until one succeeds) and a
 * `refresh` that fetches right away, outside the interval.
 */
export function usePolledFetchState<T>(
  url: string,
  initialData: T,
  intervalMs: number,
  { fetchOnMount = false }: Options = {},
): PolledState<T> & { refresh: () => Promise<void> } {
  const [state, setState] = useState<PolledState<T>>({ data: initialData, updatedAt: null });
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const json = (await res.json()) as T;
      if (mounted.current) setState({ data: json, updatedAt: Date.now() });
    } catch {
      // keep last known good state on transient errors
    }
  }, [url]);

  useEffect(() => {
    if (fetchOnMount) refresh();
    const id = setInterval(refresh, intervalMs);
    return () => clearInterval(id);
  }, [refresh, intervalMs, fetchOnMount]);

  return { ...state, refresh };
}

export function usePolledFetch<T>(
  url: string,
  initialData: T,
  intervalMs: number,
  options?: Options,
): T {
  return usePolledFetchState(url, initialData, intervalMs, options).data;
}
