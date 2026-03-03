/* ─────────────────────────────────────────────────────────────
   KAAVAL — Emergency Status Bar
   Live status indicators: Online/Offline, GPS Precision, Peer Count
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from './EmergencyStatus.module.css';

export default function EmergencyStatus() {
    const isOffline = useKaavalStore((s) => s.isOffline);
    const userLocation = useKaavalStore((s) => s.userLocation);
    const activeVictims = useKaavalStore((s) => s.activeVictims);

    const gpsAccuracy = userLocation?.accuracy
        ? `±${Math.round(userLocation.accuracy)}m`
        : 'No Fix';

    const peerCount = activeVictims.length;

    return (
        <div className={styles.bar}>
            {/* Network Status */}
            <div className={styles.item}>
                <span className={`${styles.dot} ${isOffline ? styles.offline : styles.online}`} />
                <span className={styles.label}>{isOffline ? 'Offline' : 'Online'}</span>
            </div>

            <div className={styles.divider} />

            {/* GPS Precision */}
            <div className={styles.item}>
                <span className={styles.icon}>📍</span>
                <span className={styles.label}>{gpsAccuracy}</span>
            </div>

            <div className={styles.divider} />

            {/* Peer Shield Count */}
            <div className={styles.item}>
                <span className={styles.icon}>🛡️</span>
                <span className={styles.label}>
                    {peerCount} {peerCount === 1 ? 'Alert' : 'Alerts'}
                </span>
            </div>
        </div>
    );
}
