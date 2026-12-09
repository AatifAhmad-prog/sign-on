'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '@/lib/api';
const Context = createContext(null);
export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    useEffect(() => {
        if (!getToken()) {
            setLoading(false);
            return;
        }
        api('/api/auth/me').then(v => setUser(v.user)).catch(() => clearToken()).finally(() => setLoading(false));
    }, []);
    const login = useCallback(async (email, password) => {
        const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
        setToken(data.token);
        setUser(data.user);
    }, []);
    const register = useCallback(async (data) => {
        const result = await api('/api/auth/register', { method: 'POST', body: JSON.stringify(data) });
        setToken(result.token);
        setUser(result.user);
    }, []);
    const logout = useCallback(() => { clearToken(); setUser(null); }, []);
    return <Context.Provider value={{ user, loading, login, register, logout }}>{children}</Context.Provider>;
}
export function useAuth() { const context = useContext(Context); if (!context)
    throw new Error('Wrap the page in AuthProvider'); return context; }
