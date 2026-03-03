/* ─────────────────────────────────────────────────────────────
   KAAVAL — Critical SOS Component (Phase 8 Tier 3)
   Full-width danger button with confirmation modal.
   Broadcasts to EVERYONE + records 10s audio.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from './CriticalSOS.module.css';

export default function CriticalSOS() {
    const triggerEscalation = useKaavalStore((s) => s.triggerEscalation);
    const audioRecording = useKaavalStore((s) => s.audioRecording);
    const escalationTier = useKaavalStore((s) => s.escalationTier);

    const [showModal, setShowModal] = useState(false);
    const [isActivating, setIsActivating] = useState(false);

    const handleOpen = useCallback(() => {
        setShowModal(true);
    }, []);

    const handleCancel = useCallback(() => {
        setShowModal(false);
    }, []);

    const handleConfirm = useCallback(async () => {
        setIsActivating(true);
        setShowModal(false);
        try {
            await triggerEscalation('CRITICAL_SOS');
        } finally {
            setIsActivating(false);
        }
    }, [triggerEscalation]);

    const isCriticalActive = escalationTier === 'CRITICAL_SOS';

    return (
        <>
            {/* ── Critical SOS Button ── */}
            <button
                id="btn-critical-sos"
                className={`${styles.criticalBtn} ${isCriticalActive ? styles.active : ''}`}
                onClick={handleOpen}
                disabled={isActivating}
            >
                {isActivating ? (
                    <span className={styles.spinner} />
                ) : (
                    <>
                        <span className={styles.icon}>🆘</span>
                        <span className={styles.label}>CRITICAL SOS</span>
                        <span className={styles.sublabel}>Last Resort — Alert Everyone</span>
                    </>
                )}
            </button>

            {/* ── Recording indicator ── */}
            <AnimatePresence>
                {audioRecording && (
                    <motion.div
                        className={styles.recordingBadge}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.span
                            className={styles.recordDot}
                            animate={{ opacity: [1, 0.3, 1] }}
                            transition={{ duration: 1, repeat: Infinity }}
                        />
                        Recording 10s audio evidence...
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Confirmation Modal ── */}
            <AnimatePresence>
                {showModal && (
                    <motion.div
                        className={styles.modalBackdrop}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleCancel}
                    >
                        <motion.div
                            className={styles.modal}
                            initial={{ scale: 0.85, opacity: 0, y: 30 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.9, opacity: 0, y: 20 }}
                            transition={{ type: 'spring', damping: 20 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className={styles.modalIcon}>⚠️</div>
                            <h2 className={styles.modalTitle}>Confirm Critical Emergency?</h2>
                            <p className={styles.modalText}>
                                This will alert <strong>Police</strong>, <strong>Parents</strong>,
                                and <strong>all nearby Peers</strong>. A 10-second audio recording
                                will begin immediately.
                            </p>
                            <div className={styles.modalActions}>
                                <button
                                    className={styles.cancelBtn}
                                    onClick={handleCancel}
                                >
                                    Cancel
                                </button>
                                <button
                                    id="btn-critical-confirm"
                                    className={styles.confirmBtn}
                                    onClick={handleConfirm}
                                >
                                    Yes, Send Alert
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
}
