/* ─────────────────────────────────────────────────────────────
   KAAVAL — Bottom Navigation Component
   Floating glassmorphic nav docked to the bottom.
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import styles from './BottomNav.module.css';

const NAV_ITEMS = [
    { href: '/', icon: '🏠', label: 'Dashboard' },
    { href: '/mesh', icon: '🗺️', label: 'Tactical Map' },
];

export default function BottomNav() {
    const pathname = usePathname();

    // Don't show on login/signup pages
    if (pathname === '/login' || pathname === '/signup') return null;

    return (
        <nav className={styles.nav}>
            {NAV_ITEMS.map((item) => {
                const isActive = pathname === item.href;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        className={`${styles.item} ${isActive ? styles.active : ''}`}
                    >
                        <span className={styles.icon}>{item.icon}</span>
                        <span className={styles.label}>{item.label}</span>
                        {isActive && <span className={styles.indicator} />}
                    </Link>
                );
            })}
        </nav>
    );
}
