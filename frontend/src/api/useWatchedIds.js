import { useCallback, useMemo } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useFetch } from './useFetch';

/** The ids of sites on the current user's watchlist (empty when logged out). */
export function useWatchedIds() {
  const { isAuthenticated } = useAuth();
  const { data, setData } = useFetch(isAuthenticated ? '/me/watchlist' : null);

  const ids = useMemo(() => new Set((data?.data || []).map((s) => s.id)), [data]);

  const setWatching = useCallback(
    (siteId, watching) =>
      setData((d) => {
        const rest = (d?.data || []).filter((s) => s.id !== siteId);
        return { data: watching ? [...rest, { id: siteId }] : rest };
      }),
    [setData]
  );

  // `ready` is false until the watchlist has loaded, so buttons never show a wrong state
  return { ids, setWatching, ready: data !== null };
}
