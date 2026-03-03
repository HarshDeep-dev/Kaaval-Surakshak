/* ─────────────────────────────────────────────────────────────
   KAAVAL — Offline Banner Component
   Visible only when isOffline === true; shows queued SOS count.
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from './OfflineBanner.module.css';

export default function OfflineBanner() {
    const isOffline = useKaavalStore((s) => s.isOffline);
    const queueCount = useKaavalStore((s) => s.sosQueue.length);

    if (!isOffline) return null;

    return (
        <div className={styles.banner} role="alert" aria-live="assertive">
            <div className={styles.indicator} />
            <div className={styles.content}>
                <span className={styles.title}>📡 You are offline</span>
                <span className={styles.subtitle}>
                    {queueCount > 0
                        ? `${queueCount} SOS alert${queueCount !== 1 ? 's' : ''} queued — will auto-send on reconnect`
                        : 'All features continue to work locally'}
                </span>
            </div>
        </div>
    );
}
