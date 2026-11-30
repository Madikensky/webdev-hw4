import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, getToken, onUnauthorized, setToken, TOKEN_STORAGE_KEY } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // 'checking' while a stored token is being verified with GET /auth/me
  const [status, setStatus] = useState(getToken() ? 'checking' : 'anonymous');
  const [notice, setNotice] = useState(null);

  const clearSession = useCallback(() => {
    setToken(null);
    setUser(null);
    setStatus('anonymous');
  }, []);

  const startSession = useCallback(({ token, user: nextUser }) => {
    setToken(token);
    setUser(nextUser);
    setStatus('authenticated');
    setNotice(null);
  }, []);

  // verify a token left over from a previous visit
  useEffect(() => {
    if (!getToken()) return;
    api('/auth/me')
      .then((me) => {
        setUser(me);
        setStatus('authenticated');
      })
      .catch((err) => {
        if (err.status === 401) clearSession();
        else {
          setStatus('anonymous');
          setNotice(`Could not restore your session: ${err.message}`);
        }
      });
  }, [clearSession]);

  // any API call rejected with 401 means the token is expired or revoked
  useEffect(() => {
    onUnauthorized(() => {
      clearSession();
      setNotice('Your session has expired. Please log in again.');
    });
    return () => onUnauthorized(null);
  }, [clearSession]);

  // logging out (or in) in another tab applies here too
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key !== TOKEN_STORAGE_KEY) return;
      if (!e.newValue) clearSession();
      else api('/auth/me').then((me) => { setUser(me); setStatus('authenticated'); }).catch(() => {});
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [clearSession]);

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated',
      notice,
      clearNotice: () => setNotice(null),
      async login(username, password) {
        startSession(await api('/auth/login', { method: 'POST', body: { username, password } }));
      },
      async signup(body) {
        startSession(await api('/auth/signup', { method: 'POST', body }));
      },
      logout() {
        clearSession();
      },
      /** after PATCH /auth/me */
      setUser,
      /** after a password change the server issues a new token */
      startSession,
    }),
    [user, status, notice, startSession, clearSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
