import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api, { getErrorMessage } from '../api/client.js';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('stylehub_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('stylehub_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('stylehub_token')));

  const persistSession = useCallback((newToken, newUser) => {
    setToken(newToken);
    setUser(newUser);
    if (newToken) localStorage.setItem('stylehub_token', newToken);
    else localStorage.removeItem('stylehub_token');
    if (newUser) localStorage.setItem('stylehub_user', JSON.stringify(newUser));
    else localStorage.removeItem('stylehub_user');
  }, []);

  useEffect(() => {
    let active = true;
    const initialToken = localStorage.getItem('stylehub_token');
    const hydrate = async () => {
      if (!initialToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        if (active) persistSession(initialToken, data.user);
      } catch {
        if (active) persistSession(null, null);
      } finally {
        if (active) setLoading(false);
      }
    };
    hydrate();
    return () => {
      active = false;
    };
  }, [persistSession]);

  const register = async (payload) => {
    try {
      const { data } = await api.post('/auth/register', payload);
      persistSession(data.token, data.user);
      return data;
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const login = async (payload) => {
    try {
      const { data } = await api.post('/auth/login', payload);
      persistSession(data.token, data.user);
      return data;
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const loginWithPhone = async (payload) => {
    try {
      const { data } = await api.post('/auth/login/phone', payload);
      persistSession(data.token, data.user);
      return data;
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  };

  const logout = () => {
    persistSession(null, null);
  };

  const updateUserLocal = (updatedUser) => {
    persistSession(token, updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        isAdmin: user?.role === 'admin',
        register,
        login,
        loginWithPhone,
        logout,
        persistSession,
        updateUserLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
