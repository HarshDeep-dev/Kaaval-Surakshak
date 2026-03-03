/* ─────────────────────────────────────────────────────────────
   KAAVAL — Mock Alert Ticker (Phase 8)
   Simulated "Incoming Help" messages from peers for demo.
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from './MockAlertTicker.module.css';

export default function MockAlertTicker() {
    const mockAlerts = useKaavalStore((s) => s.mockAlerts);
    const clearMockAlerts = useKaavalStore((s) => s.clearMockAlerts);

    if (mockAlerts.length === 0) return null;

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span className={styles.headerIcon}>📡</span>
                <span className={styles.headerText}>Incoming Help</span>
                <button className={styles.clearBtn} onClick={clearMockAlerts}>
                    Clear
                </button>
            </div>

            <div className={styles.tickerList}>
                <AnimatePresence>
                    {mockAlerts.map((alert, i) => (
                        <motion.div
                            key={alert.id}
                            className={styles.tickerItem}
                            initial={{ opacity: 0, x: -20, height: 0 }}
                            animate={{ opacity: 1, x: 0, height: 'auto' }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ delay: i * 0.1, type: 'spring', damping: 20 }}
                        >
                            <motion.span
                                className={styles.dot}
                                animate={{ opacity: [1, 0.3, 1] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                            />
                            <span className={styles.tickerText}>{alert.message}</span>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </div>
    );
}
