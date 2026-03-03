/* ─────────────────────────────────────────────────────────────
   KAAVAL — Signup Page
   Local-first registration with all required fields.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signup, persistSession, type SignupData, type BloodGroup, type Gender } from '@/lib/auth';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from '../login/login.module.css';

const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS: Gender[] = ['Male', 'Female', 'Other'];

export default function SignupPage() {
    const router = useRouter();
    const setAuth = useKaavalStore((s) => s.setAuthenticated);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const [form, setForm] = useState<SignupData & { confirmPassword: string }>({
        firstName: '', middleName: '', lastName: '',
        mobile: '', username: '', password: '', confirmPassword: '',
        bloodGroup: 'O+', gender: 'Male', collegeName: '',
    });

    const update = (field: string, value: string) =>
        setForm((prev) => ({ ...prev, [field]: value }));

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (form.password.length < 6) {
            setError('Password must be at least 6 characters.');
            return;
        }
        if (form.password !== form.confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        if (!form.firstName || !form.username || !form.mobile || !form.collegeName) {
            setError('Please fill all required fields.');
            return;
        }

        setLoading(true);
        try {
            const user = await signup(form);
            await persistSession(user);
            setAuth(true, user.username);
            router.push('/');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Registration failed.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className={styles.main}>
            <div className={styles.card} style={{ maxWidth: 480 }}>
                <div className={styles.logoSection}>
                    <span className={styles.shield}>🛡️</span>
                    <h1 className={styles.appName}>KAAVAL</h1>
                    <p className={styles.tagline}>Create Your Safety Profile</p>
                </div>

                <form onSubmit={handleSubmit} className={styles.form}>
                    {/* Name Row */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                        <div>
                            <label className={styles.label}>FIRST NAME *</label>
                            <input className={styles.input} placeholder="First" value={form.firstName}
                                onChange={(e) => update('firstName', e.target.value)} required />
                        </div>
                        <div>
                            <label className={styles.label}>MIDDLE</label>
                            <input className={styles.input} placeholder="Middle" value={form.middleName}
                                onChange={(e) => update('middleName', e.target.value)} />
                        </div>
                        <div>
                            <label className={styles.label}>LAST NAME *</label>
                            <input className={styles.input} placeholder="Last" value={form.lastName}
                                onChange={(e) => update('lastName', e.target.value)} required />
                        </div>
                    </div>

                    {/* Mobile */}
                    <label className={styles.label}>MOBILE NUMBER *</label>
                    <input className={styles.input} type="tel" placeholder="+91 98765 43210"
                        value={form.mobile} onChange={(e) => update('mobile', e.target.value)} required />

                    {/* Username */}
                    <label className={styles.label}>USERNAME *</label>
                    <input className={styles.input} placeholder="Choose a unique username"
                        value={form.username} onChange={(e) => update('username', e.target.value)} required />

                    {/* Password */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div>
                            <label className={styles.label}>PASSWORD *</label>
                            <input className={styles.input} type="password" placeholder="Min 6 chars"
                                value={form.password} onChange={(e) => update('password', e.target.value)} required />
                        </div>
                        <div>
                            <label className={styles.label}>CONFIRM *</label>
                            <input className={styles.input} type="password" placeholder="Re-enter"
                                value={form.confirmPassword} onChange={(e) => update('confirmPassword', e.target.value)} required />
                        </div>
                    </div>

                    {/* Blood Group & Gender */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                        <div>
                            <label className={styles.label}>BLOOD GROUP</label>
                            <select className={styles.input} value={form.bloodGroup}
                                onChange={(e) => update('bloodGroup', e.target.value)}>
                                {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className={styles.label}>GENDER</label>
                            <select className={styles.input} value={form.gender}
                                onChange={(e) => update('gender', e.target.value)}>
                                {GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}
                            </select>
                        </div>
                    </div>

                    {/* College */}
                    <label className={styles.label}>COLLEGE NAME *</label>
                    <input className={styles.input} placeholder="e.g. H.R. College of Commerce"
                        value={form.collegeName} onChange={(e) => update('collegeName', e.target.value)} required />

                    {error && <p className={styles.error}>⚠️ {error}</p>}

                    <button type="submit" className={styles.submitBtn} disabled={loading}>
                        {loading ? <span className={styles.spinner} /> : 'Create Account'}
                    </button>
                </form>

                <p className={styles.footer}>
                    Already have an account?{' '}
                    <a href="/login" style={{ color: '#64ffda', textDecoration: 'none' }}>Sign in</a>
                </p>
            </div>
            <div className={styles.bgGlow} />
        </main>
    );
}
