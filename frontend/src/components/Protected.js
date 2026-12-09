'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth';
export default function Protected({ children, role }) {
    const { user, loading } = useAuth();
    const router = useRouter();
    useEffect(() => { if (!loading && (!user || (role && user.role !== role)))
        router.replace(user ? '/dashboard' : '/login'); }, [loading, user, role, router]);
    if (loading || !user || (role && user.role !== role))
        return <main className="loading-page"><div className="spinner"/>Checking your session…</main>;
    return <>{children}</>;
}
