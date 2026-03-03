/* ─────────────────────────────────────────────────────────────
   KAAVAL — Tactical Map Page (/mesh)
   Full-screen satellite map with POI filters and peer radar.
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import styles from './mesh.module.css';

const MeshMap = dynamic(() => import('@/components/MeshMap'), {
    ssr: false,
    loading: () => (
        <div className={styles.loading}>
            <div className={styles.spinner} />
            <p>Loading Tactical Map...</p>
        </div>
    ),
});

export default function MeshPage() {
    return (
        <main className={styles.main}>
            <MeshMap fullscreen />
        </main>
    );
}
