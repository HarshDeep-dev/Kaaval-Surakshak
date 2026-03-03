/* ─────────────────────────────────────────────────────────────
   KAAVAL — Login Page (Phase 10 — Emergency Fix)
   Username/Password auth with 5-second session-check timeout.
   Never freezes — always shows the login form.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { login, persistSession, getStoredSession } from '@/lib/auth';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from './login.module.css';

const SESSION_CHECK_TIMEOUT_MS = 3000; // 3-second max for session check

export default function LoginPage() {
    const router = useRouter();
    const setAuth = useKaavalStore((s) => s.setAuthenticated);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [checking, setChecking] = useState(true);

    // Auto-login if session exists in IndexedDB — WITH TIMEOUT
    useEffect(() => {
        let done = false;

        const sessionCheck = getStoredSession()
            .then((user) => {
                if (done) return;
                done = true;
                if (user) {
                    setAuth(true, user.username);
                    router.push('/');
                } else {
                    setChecking(false);
                }
            })
            .catch(() => {
                if (!done) {
                    done = true;
                    setChecking(false);
                }
            });

        // Timeout: if session check hangs, show login form anyway
        const timer = setTimeout(() => {
            if (!done) {
                done = true;
                console.warn('[KAAVAL Auth] Session check timed out — showing login form.');
                setChecking(false);
            }
        }, SESSION_CHECK_TIMEOUT_MS);

        return () => {
            clearTimeout(timer);
            // Mark done to ignore stale promise resolution
            void sessionCheck;
        };
    }, [setAuth, router]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!username.trim() || !password) return;

        setLoading(true);
        setError('');

        try {
            const user = await login(username, password);
            if (!user) {
                setError('Invalid username or password.');
                setLoading(false);
                return;
            }
            await persistSession(user);
            setAuth(true, user.username);
            router.push('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Login failed.');
            setLoading(false);
        }
    };

    if (checking) {
        return (
            <main className={styles.main}>
                <div className={styles.card}>
                    <div className={styles.logoSection}>
                        <span className={styles.shield}>🛡️</span>
                        <h1 className={styles.appName}>KAAVAL</h1>
                        <p className={styles.tagline}>Checking session...</p>
                    </div>
                </div>
            </main>
        );
    }

    return (
        <main className={styles.main}>
            <div className={styles.card}>
                {/* Logo */}
                <div className={styles.logoSection}>
                    <span className={styles.shield}>🛡️</span>
                    <h1 className={styles.appName}>KAAVAL</h1>
                    <p className={styles.tagline}>Student Safety Network</p>
                </div>

                <h2 className={styles.heading}>Sign in to continue</h2>
                <p className={styles.subheading}>
                    Enter your username and password to access your safety dashboard.
                </p>

                <form onSubmit={handleSubmit} className={styles.form}>
                    <label htmlFor="username" className={styles.label}>USERNAME</label>
                    <input
                        id="username"
                        type="text"
                        placeholder="Your username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={styles.input}
                        required
                        autoFocus
                        disabled={loading}
                    />

                    <label htmlFor="password" className={styles.label}>PASSWORD</label>
                    <input
                        id="password"
                        type="password"
                        placeholder="Your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={styles.input}
                        required
                        disabled={loading}
                    />

                    {error && <p className={styles.error}>⚠️ {error}</p>}

                    <button type="submit" className={styles.submitBtn} disabled={loading || !username.trim()}>
                        {loading ? <span className={styles.spinner} /> : 'Sign In'}
                    </button>
                </form>

                <p className={styles.footer}>
                    Don&apos;t have an account?{' '}
                    <a href="/signup" style={{ color: '#64ffda', textDecoration: 'none' }}>Create one</a>
                </p>
            </div>
            <div className={styles.bgGlow} />
        </main>
    );
}
