/* ─────────────────────────────────────────────────────────────
   KAAVAL — Peer Radar Component
   Visual representation of the peerMeshCache — simulated
   nearby device radar with animated distance rings.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useMemo } from 'react';
import { useKaavalStore } from '@/lib/useKaavalStore';
import type { PeerNode } from '@/lib/types';
import styles from './PeerRadar.module.css';

/** Map peer distance to a ring zone (1 = closest, 3 = farthest). */
function getZone(distance: number): number {
    if (distance <= 100) return 1;
    if (distance <= 400) return 2;
    return 3;
}

/** Map peer status to a display color class. */
function getStatusClass(status: string): string {
    switch (status) {
        case 'CONNECTED':
            return styles.connected;
        case 'NEARBY':
            return styles.nearby;
        case 'OUT_OF_RANGE':
            return styles.outOfRange;
        default:
            return styles.nearby;
    }
}

/** Validate that an object is a valid PeerNode. */
function isValidPeer(p: unknown): p is PeerNode {
    if (!p || typeof p !== 'object') return false;
    const obj = p as Record<string, unknown>;
    return (
        typeof obj.id === 'string' &&
        typeof obj.distance === 'number' &&
        typeof obj.status === 'string'
    );
}

export default function PeerRadar() {
    const rawPeers = useKaavalStore((s) => s.peerMeshCache);
    const isOffline = useKaavalStore((s) => s.isOffline);

    // Robust filter: validate every entry to handle corrupt IndexedDB data
    const peers = useMemo(() => {
        if (!Array.isArray(rawPeers)) return [];
        return rawPeers.filter(isValidPeer);
    }, [rawPeers]);

    // Precompute positions with fixed precision to avoid hydration mismatch
    const peerPositions = useMemo(() => {
        return peers.map((peer, index) => {
            const zone = getZone(peer.distance);
            const angle = (index / Math.max(peers.length, 1)) * 360;
            const radius = zone * 28;
            return {
                left: `${(50 + radius * Math.cos((angle * Math.PI) / 180)).toFixed(2)}%`,
                top: `${(50 + radius * Math.sin((angle * Math.PI) / 180)).toFixed(2)}%`,
            };
        });
    }, [peers]);

    return (
        <div className={styles.radarContainer}>
            <div className={styles.header}>
                <h3 className={styles.title}>📡 Mesh Radar</h3>
                <span className={`${styles.statusDot} ${isOffline ? styles.offline : styles.online}`} />
            </div>

            <div className={styles.radar}>
                {/* Radar rings */}
                <div className={`${styles.ring} ${styles.ring1}`} />
                <div className={`${styles.ring} ${styles.ring2}`} />
                <div className={`${styles.ring} ${styles.ring3}`} />

                {/* Center point (you) */}
                <div className={styles.centerDot}>
                    <span>YOU</span>
                </div>

                {/* Peer nodes */}
                {peers.map((peer, index) => (
                    <div
                        key={peer.id}
                        className={`${styles.peerDot} ${getStatusClass(peer.status)}`}
                        style={peerPositions[index]}
                        title={`${peer.name || peer.id} — ${peer.distance}m — ${peer.status}`}
                    >
                        <span className={styles.peerPulse} />
                    </div>
                ))}
            </div>

            {/* Peer List */}
            <div className={styles.peerList}>
                {peers.map((peer) => (
                    <div key={peer.id} className={styles.peerRow}>
                        <span className={`${styles.dot} ${getStatusClass(peer.status)}`} />
                        <span className={styles.peerName}>{peer.name || peer.id}</span>
                        <span className={styles.peerDistance}>{peer.distance}m</span>
                        <span className={`${styles.peerStatus} ${getStatusClass(peer.status)}`}>
                            {peer.status.replace('_', ' ')}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
}
