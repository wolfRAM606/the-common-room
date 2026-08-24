import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { getMe } from '../services/auth';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('tcr_user');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  // Validate token on mount
  useEffect(() => {
    const token = localStorage.getItem('tcr_token');
    if (!token) {
      setLoading(false);
      return;
    }
    getMe()
      .then((u) => { setUser(u); localStorage.setItem('tcr_user', JSON.stringify(u)); })
      .catch(() => {
        localStorage.removeItem('tcr_token');
        localStorage.removeItem('tcr_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const signIn = useCallback((token, userData) => {
    localStorage.setItem('tcr_token', token);
    localStorage.setItem('tcr_user', JSON.stringify(userData));
    setUser(userData);
  }, []);

  const signOut = useCallback(() => {
    localStorage.removeItem('tcr_token');
    localStorage.removeItem('tcr_user');
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
