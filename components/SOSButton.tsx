/* ─────────────────────────────────────────────────────────────
   KAAVAL — SOS Button Component
   Animated panic button with offline queue + broadcast feedback.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useCallback } from 'react';
import { useKaavalStore } from '@/lib/useKaavalStore';
import type { SOSEventType } from '@/lib/types';
import styles from './SOSButton.module.css';

export default function SOSButton() {
    const triggerSOS = useKaavalStore((s) => s.triggerSOS);
    const lastSOSResult = useKaavalStore((s) => s.lastSOSResult);
    const clearSOSResult = useKaavalStore((s) => s.clearSOSResult);
    const isOffline = useKaavalStore((s) => s.isOffline);
    const queueCount = useKaavalStore((s) => s.sosQueue.length);

    const [isActivating, setIsActivating] = useState(false);
    const [selectedType, setSelectedType] = useState<SOSEventType>('PANIC');

    const handleSOS = useCallback(async () => {
        if (isActivating) return;
        setIsActivating(true);

        try {
            await triggerSOS(selectedType);
        } finally {
            setIsActivating(false);
            // Auto-clear result after 5 seconds
            setTimeout(() => clearSOSResult(), 5000);
        }
    }, [triggerSOS, selectedType, isActivating, clearSOSResult]);

    return (
        <div className={styles.container}>
            {/* ── Type Selector ── */}
            <div className={styles.typeSelector}>
                {(['PANIC', 'MEDICAL', 'ACCIDENT', 'HARASSMENT'] as SOSEventType[]).map(
                    (type) => (
                        <button
                            key={type}
                            className={`${styles.typeChip} ${selectedType === type ? styles.typeChipActive : ''}`}
                            onClick={() => setSelectedType(type)}
                        >
                            {type === 'PANIC' && '🚨'}
                            {type === 'MEDICAL' && '🏥'}
                            {type === 'ACCIDENT' && '💥'}
                            {type === 'HARASSMENT' && '🛡️'}
                            <span>{type}</span>
                        </button>
                    )
                )}
            </div>

            {/* ── The Button ── */}
            <button
                id="btn-sos"
                className={`${styles.sosButton} ${isActivating ? styles.activating : ''}`}
                onClick={handleSOS}
                disabled={isActivating}
                aria-label="Trigger SOS Alert"
            >
                <span className={styles.pulseRing} />
                <span className={styles.pulseRing} style={{ animationDelay: '0.5s' }} />
                <span className={styles.buttonInner}>
                    {isActivating ? (
                        <span className={styles.spinner} />
                    ) : (
                        <>
                            <span className={styles.sosText}>SOS</span>
                            <span className={styles.sosSubtext}>
                                {isOffline ? 'QUEUE OFFLINE' : 'BROADCAST'}
                            </span>
                        </>
                    )}
                </span>
            </button>

            {/* ── Status Feedback ── */}
            {lastSOSResult && (
                <div
                    className={`${styles.feedback} ${lastSOSResult.success ? styles.feedbackSuccess : styles.feedbackWarning}`}
                >
                    {lastSOSResult.message}
                </div>
            )}

            {/* ── Queue Counter ── */}
            {queueCount > 0 && (
                <div className={styles.queueBadge}>
                    {queueCount} alert{queueCount !== 1 ? 's' : ''} queued offline
                </div>
            )}
        </div>
    );
}
