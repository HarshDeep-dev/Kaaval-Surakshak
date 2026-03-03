/* ─────────────────────────────────────────────────────────────
   KAAVAL — Settings Panel (Phase 8)
   Dummy toggles for demo: Notifications + Battery Optimization.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState } from 'react';
import styles from './SettingsPanel.module.css';

export default function SettingsPanel() {
    const [notifications, setNotifications] = useState(true);
    const [batteryOptimization, setBatteryOptimization] = useState(false);

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span className={styles.headerIcon}>⚙️</span>
                <h3 className={styles.title}>Settings</h3>
            </div>

            <div className={styles.settingsList}>
                {/* Enable Notifications */}
                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <span className={styles.settingLabel}>Enable Notifications</span>
                        <span className={styles.settingDesc}>
                            Receive alerts from nearby peers and emergency services
                        </span>
                    </div>
                    <button
                        className={`${styles.toggle} ${notifications ? styles.toggleOn : ''}`}
                        onClick={() => setNotifications(!notifications)}
                        role="switch"
                        aria-checked={notifications}
                    >
                        <span className={styles.toggleThumb} />
                    </button>
                </div>

                {/* Battery Optimization */}
                <div className={styles.settingItem}>
                    <div className={styles.settingInfo}>
                        <span className={styles.settingLabel}>Battery Optimization</span>
                        <span className={styles.settingDesc}>
                            Reduce background GPS polling to conserve battery
                        </span>
                    </div>
                    <button
                        className={`${styles.toggle} ${batteryOptimization ? styles.toggleOn : ''}`}
                        onClick={() => setBatteryOptimization(!batteryOptimization)}
                        role="switch"
                        aria-checked={batteryOptimization}
                    >
                        <span className={styles.toggleThumb} />
                    </button>
                </div>
            </div>

            <p className={styles.note}>
                Settings are stored locally on your device.
            </p>
        </div>
    );
}
