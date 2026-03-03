/* ─────────────────────────────────────────────────────────────
   KAAVAL — SOS Shield Component (Phase 8 Tier 1 + Tier 2)
   Multi-gesture panic shield: single-tap → Soft Alert,
   triple-tap (1.5s) OR long-press (5s) → High Alert.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from './SOSShield.module.css';

export default function SOSShield() {
    const triggerEscalation = useKaavalStore((s) => s.triggerEscalation);
    const deactivateSiren = useKaavalStore((s) => s.deactivateSiren);
    const escalationTier = useKaavalStore((s) => s.escalationTier);
    const sirenActive = useKaavalStore((s) => s.sirenActive);
    const isOffline = useKaavalStore((s) => s.isOffline);
    const lastSOSResult = useKaavalStore((s) => s.lastSOSResult);
    const clearSOSResult = useKaavalStore((s) => s.clearSOSResult);
    const queueCount = useKaavalStore((s) => s.sosQueue.length);

    // ── Gesture state ──
    const [isActivating, setIsActivating] = useState(false);
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [showOverlay, setShowOverlay] = useState(false);

    // Tap counter for triple-tap
    const tapCountRef = useRef(0);
    const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Long-press timer
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const longPressFiredRef = useRef(false);

    // ── Toast helper ──
    const showToast = useCallback((msg: string, duration = 4000) => {
        setToastMessage(msg);
        setTimeout(() => setToastMessage(null), duration);
    }, []);

    // ── Tier 1: Soft Alert (single tap) ──
    const handleSoftAlert = useCallback(async () => {
        if (isActivating) return;
        setIsActivating(true);
        try {
            await triggerEscalation('SOFT_ALERT');
            showToast('Alertness signal sent. Peers nearby are now monitoring your location.');
        } finally {
            setIsActivating(false);
            setTimeout(() => clearSOSResult(), 5000);
        }
    }, [triggerEscalation, isActivating, showToast, clearSOSResult]);

    // ── Tier 2: High Alert (triple-tap or long-press) ──
    const handleHighAlert = useCallback(async () => {
        if (isActivating) return;
        setIsActivating(true);
        try {
            await triggerEscalation('HIGH_ALERT');
            setShowOverlay(true);
        } finally {
            setIsActivating(false);
            setTimeout(() => clearSOSResult(), 5000);
        }
    }, [triggerEscalation, isActivating, clearSOSResult]);

    // ── Tap handler with triple-tap detection ──
    const handleTap = useCallback(() => {
        if (longPressFiredRef.current) return; // Long press already fired

        tapCountRef.current += 1;

        if (tapCountRef.current >= 3) {
            // Triple-tap detected!
            tapCountRef.current = 0;
            if (tapTimerRef.current) {
                clearTimeout(tapTimerRef.current);
                tapTimerRef.current = null;
            }
            handleHighAlert();
            return;
        }

        // Start/reset the 1.5s window
        if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
        tapTimerRef.current = setTimeout(() => {
            if (tapCountRef.current === 1) {
                handleSoftAlert(); // Single tap
            }
            // 2 taps = ignore (incomplete triple-tap)
            tapCountRef.current = 0;
            tapTimerRef.current = null;
        }, 1500);
    }, [handleSoftAlert, handleHighAlert]);

    // ── Long-press (5s) detection ──
    const handlePointerDown = useCallback(() => {
        longPressFiredRef.current = false;
        longPressTimerRef.current = setTimeout(() => {
            longPressFiredRef.current = true;
            tapCountRef.current = 0;
            if (tapTimerRef.current) {
                clearTimeout(tapTimerRef.current);
                tapTimerRef.current = null;
            }
            handleHighAlert();
        }, 5000);
    }, [handleHighAlert]);

    const handlePointerUp = useCallback(() => {
        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
    }, []);

    // ── Dismiss overlay ──
    const dismissOverlay = useCallback(() => {
        setShowOverlay(false);
        deactivateSiren();
    }, [deactivateSiren]);

    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            if (tapTimerRef.current) clearTimeout(tapTimerRef.current);
            if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
        };
    }, []);

    return (
        <div className={styles.container}>
            {/* ── The Shield Button ── */}
            <motion.button
                id="btn-sos-shield"
                className={`${styles.shield} ${isActivating ? styles.activating : ''} ${escalationTier === 'HIGH_ALERT' ? styles.highAlert : ''}`}
                onClick={handleTap}
                onPointerDown={handlePointerDown}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                disabled={isActivating}
                whileTap={{ scale: 0.93 }}
                aria-label="SOS Shield — Tap for soft alert, triple-tap or long-press for emergency"
            >
                <span className={styles.pulseRing} />
                <span className={styles.pulseRing} style={{ animationDelay: '0.5s' }} />
                <span className={styles.pulseRing} style={{ animationDelay: '1s' }} />
                <span className={styles.buttonInner}>
                    {isActivating ? (
                        <span className={styles.spinner} />
                    ) : (
                        <>
                            <span className={styles.sosText}>SOS</span>
                            <span className={styles.sosSubtext}>
                                {isOffline ? 'QUEUE OFFLINE' : 'TAP FOR ALERT'}
                            </span>
                            <span className={styles.gestureHint}>
                                3× tap or hold 5s for Emergency
                            </span>
                        </>
                    )}
                </span>
            </motion.button>

            {/* ── Toast (Tier 1) ── */}
            <AnimatePresence>
                {toastMessage && (
                    <motion.div
                        className={styles.toast}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ type: 'spring', damping: 20 }}
                    >
                        🟢 {toastMessage}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Status Feedback ── */}
            {lastSOSResult && (
                <div className={`${styles.feedback} ${lastSOSResult.success ? styles.feedbackSuccess : styles.feedbackWarning}`}>
                    {lastSOSResult.message}
                </div>
            )}

            {/* ── Queue Counter ── */}
            {queueCount > 0 && (
                <div className={styles.queueBadge}>
                    {queueCount} alert{queueCount !== 1 ? 's' : ''} queued offline
                </div>
            )}

            {/* ── High Alert Overlay (Tier 2) ── */}
            <AnimatePresence>
                {showOverlay && (
                    <motion.div
                        className={styles.overlay}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={dismissOverlay}
                    >
                        <motion.div
                            className={styles.overlayContent}
                            initial={{ scale: 0.8, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.9, opacity: 0 }}
                            transition={{ type: 'spring', damping: 18 }}
                            onClick={(e) => e.stopPropagation()}
                        >
                            <motion.div
                                className={styles.sirenIcon}
                                animate={{ scale: [1, 1.2, 1], opacity: [1, 0.7, 1] }}
                                transition={{ duration: 0.8, repeat: Infinity }}
                            >
                                🚨
                            </motion.div>
                            <h2 className={styles.overlayTitle}>Emergency Siren Active</h2>
                            <p className={styles.overlayText}>
                                Peers are reaching you soon. Keep calm and stay safe.
                            </p>
                            {sirenActive && (
                                <div className={styles.sirenBar}>
                                    <motion.div
                                        className={styles.sirenWave}
                                        animate={{ scaleX: [1, 1.5, 1], opacity: [0.5, 1, 0.5] }}
                                        transition={{ duration: 0.6, repeat: Infinity }}
                                    />
                                </div>
                            )}
                            <button className={styles.dismissBtn} onClick={dismissOverlay}>
                                Dismiss & Stop Siren
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
