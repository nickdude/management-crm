"use client";
import { createContext, useContext, useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import api from '@/lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();
    const pathname = usePathname();

    useEffect(() => {
        checkAuth();
    }, []);

    async function checkAuth() {
        const token = sessionStorage.getItem('accessToken');
        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const res = await api.get('/auth/me');
            const userData = res.data?.user || res.user;
            const tenantIdFromUser = userData?.tenantId || userData?.tenant?.id;
            if (tenantIdFromUser) {
                sessionStorage.setItem('tenantId', tenantIdFromUser);
            }
            setUser(userData);
        } catch (err) {
            console.error('Auth check failed:', err.message);
            sessionStorage.removeItem('accessToken');
            sessionStorage.removeItem('tenantId');
            setUser(null);
        } finally {
            setLoading(false);
        }
    }

    async function login(email, password) {
        try {
            const res = await api.post('/auth/login', { email, password });
            const accessToken = res.data?.accessToken;
            const userData = res.data?.user;
            const tenantIdFromUser = userData?.tenantId || userData?.tenant?.id;

            if (accessToken) {
                sessionStorage.setItem('accessToken', accessToken);
                if (tenantIdFromUser) {
                    sessionStorage.setItem('tenantId', tenantIdFromUser);
                }
                // Small delay to ensure token is set before fetching
                await new Promise(resolve => setTimeout(resolve, 100));
            }

            if (userData) {
                setUser(userData);
            } else if (accessToken) {
                // If user data not in response, fetch it
                try {
                    const meRes = await api.get('/auth/me');
                    const meUser = meRes.data.user;
                    const meTenantId = meUser?.tenantId || meUser?.tenant?.id;
                    if (meTenantId) {
                        sessionStorage.setItem('tenantId', meTenantId);
                    }
                    setUser(meUser);
                } catch (err) {
                    console.error('Failed to fetch user:', err);
                }
            }

            return res;
        } catch (err) {
            console.error('Login failed:', err);
            throw err;
        }
    }

    async function logout() {
        try {
            await api.post('/auth/logout', {});
        } catch (e) {
            console.error('Logout error:', e);
        }
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('tenantId');
        setUser(null);
        router.push('/login');
    }

    const value = { user, loading, login, logout, refetch: checkAuth };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
}

export function ProtectedRoute({ children }) {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
        }
    }, [user, loading, router]);

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    return <>{children}</>;
}
