/* ─────────────────────────────────────────────────────────────
   KAAVAL — Splash Screen (Phase 10 — Emergency Fix)
   Full-viewport brand entry gate with health check.
   5-second timeout: shows "Proceed to Dashboard" if stuck.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './SplashScreen.module.css';

interface SplashScreenProps {
    onEnter: () => void;
}

interface HealthStatus {
    status: 'OK' | 'DEGRADED' | 'ERROR';
    gemini: boolean;
    supabase: boolean;
    errors: string[];
}

const HEALTH_CHECK_TIMEOUT_MS = 5000; // 5 seconds max before bypass

export default function SplashScreen({ onEnter }: SplashScreenProps) {
    const [exiting, setExiting] = useState(false);
    const [logoLoaded, setLogoLoaded] = useState(false);
    const [health, setHealth] = useState<HealthStatus | null>(null);
    const [healthChecked, setHealthChecked] = useState(false);
    const [showBypass, setShowBypass] = useState(false);

    // Preload logo
    useEffect(() => {
        const img = new Image();
        img.src = '/kaaval-logo.png';
        img.onload = () => setLogoLoaded(true);
        img.onerror = () => setLogoLoaded(true); // Show anyway
    }, []);

    // System health check with HARD TIMEOUT
    useEffect(() => {
        let done = false;

        const healthCheck = async () => {
            try {
                const resp = await fetch('/api/health', {
                    signal: AbortSignal.timeout(4000),
                });
                const data: HealthStatus = await resp.json();
                if (!done) {
                    done = true;
                    setHealth(data);
                    setHealthChecked(true);
                }
            } catch (err) {
                console.warn('[KAAVAL Splash] Health check failed:', err);
                if (!done) {
                    done = true;
                    setHealth({
                        status: 'DEGRADED',
                        gemini: false,
                        supabase: false,
                        errors: ['Health check unreachable — running in Offline Demo Mode.'],
                    });
                    setHealthChecked(true);
                }
            }
        };

        healthCheck();

        // BYPASS TIMER: if health check or anything else takes > 5s, show bypass button
        const bypassTimer = setTimeout(() => {
            if (!done) {
                done = true;
                setHealth({
                    status: 'DEGRADED',
                    gemini: false,
                    supabase: false,
                    errors: ['Connection timed out — Offline Demo Mode available.'],
                });
                setHealthChecked(true);
            }
            setShowBypass(true);
        }, HEALTH_CHECK_TIMEOUT_MS);

        return () => clearTimeout(bypassTimer);
    }, []);

    const handleTap = useCallback(() => {
        if (exiting) return;
        setExiting(true);
        setTimeout(onEnter, 700);
    }, [exiting, onEnter]);

    // Force bypass — skip all checks and enter dashboard
    const handleBypass = useCallback(() => {
        setExiting(true);
        setTimeout(onEnter, 400);
    }, [onEnter]);

    return (
        <AnimatePresence>
            {!exiting ? (
                <motion.div
                    className={styles.splash}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: 'easeInOut' }}
                >
                    {/* Background pulse rings */}
                    <div className={styles.pulseRing} />
                    <div className={styles.pulseRing2} />

                    {/* Logo */}
                    <motion.div
                        className={styles.logoContainer}
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={logoLoaded ? { scale: 1, opacity: 1 } : {}}
                        transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.2 }}
                        whileTap={{ scale: 0.92 }}
                        onClick={handleTap}
                    >
                        <img
                            id="kaaval-logo-main"
                            src="/kaaval-logo.png"
                            alt="KAAVAL Logo"
                            className={styles.logo}
                            draggable={false}
                        />
                        <div className={styles.glowRing} />
                    </motion.div>

                    {/* Brand text */}
                    <motion.div
                        className={styles.brandText}
                        initial={{ opacity: 0, y: 16 }}
                        animate={logoLoaded ? { opacity: 1, y: 0 } : {}}
                        transition={{ delay: 0.5, duration: 0.5 }}
                    >
                        <h1 className={styles.appName}>KAAVAL</h1>
                        <p className={styles.tagline}>Student Safety Network</p>
                    </motion.div>

                    {/* Warning banner for degraded mode */}
                    {healthChecked && health?.status === 'DEGRADED' && (
                        <motion.div
                            className={styles.warnPanel}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.3, duration: 0.4 }}
                        >
                            <span className={styles.warnIcon}>⚡</span>
                            <p className={styles.warnText}>
                                {health.errors[0] || 'Some services unavailable — Offline Demo Mode.'}
                            </p>
                        </motion.div>
                    )}

                    {/* Service status indicators */}
                    {healthChecked && health?.status === 'OK' && (
                        <motion.div
                            className={styles.statusRow}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.8, duration: 0.5 }}
                        >
                            <span className={`${styles.statusDot} ${health.gemini ? styles.statusOk : styles.statusFail}`} />
                            <span className={styles.statusLabel}>Gemini AI</span>
                            <span className={`${styles.statusDot} ${health.supabase ? styles.statusOk : styles.statusFail}`} />
                            <span className={styles.statusLabel}>Supabase</span>
                        </motion.div>
                    )}

                    {/* Tap prompt */}
                    <motion.p
                        className={styles.tapHint}
                        initial={{ opacity: 0 }}
                        animate={logoLoaded ? { opacity: 1 } : {}}
                        transition={{ delay: 1.0, duration: 0.6 }}
                    >
                        {healthChecked ? 'Tap the shield to enter' : 'Initializing systems...'}
                    </motion.p>

                    {/* BYPASS BUTTON — appears after 5 seconds if stuck */}
                    {showBypass && (
                        <motion.button
                            className={styles.bypassBtn}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.4 }}
                            onClick={handleBypass}
                        >
                            Proceed to Dashboard →
                        </motion.button>
                    )}
                </motion.div>
            ) : (
                <motion.div
                    className={styles.splash}
                    initial={{ opacity: 1, scale: 1 }}
                    animate={{ opacity: 0, scale: 1.15 }}
                    transition={{ duration: 0.65, ease: [0.4, 0, 0.2, 1] }}
                >
                    <motion.div className={styles.logoContainer}>
                        <img
                            src="/kaaval-logo.png"
                            alt="KAAVAL Logo"
                            className={styles.logo}
                            draggable={false}
                        />
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
