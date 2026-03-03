/* ─────────────────────────────────────────────────────────────
   KAAVAL — Helpline Vault Component
   Official emergency helpline numbers + college security.
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import styles from './HelplineVault.module.css';

interface HelplineEntry {
    label: string;
    number: string;
    icon: string;
    color: string;
}

const HELPLINES: HelplineEntry[] = [
    { label: 'Police', number: '100', icon: '🚔', color: '#3c82ff' },
    { label: 'Ambulance', number: '102', icon: '🚑', color: '#ff4b4b' },
    { label: 'Ambulance (EMRI)', number: '108', icon: '🏥', color: '#ff4b4b' },
    { label: "Women's Helpline", number: '1091', icon: '🛡️', color: '#c77dff' },
    { label: 'Fire Brigade', number: '101', icon: '🚒', color: '#ff8800' },
    { label: 'Disaster Mgmt', number: '1078', icon: '⚠️', color: '#ffa000' },
];

const COLLEGE_CONTACTS: HelplineEntry[] = [
    { label: 'College Security Desk', number: '+919876543210', icon: '🏫', color: '#64ffda' },
    { label: 'Campus Emergency', number: '+919876543211', icon: '📞', color: '#64ffda' },
];

function callNumber(number: string) {
    window.open(`tel:${number}`, '_self');
}

export default function HelplineVault() {
    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span className={styles.headerIcon}>📞</span>
                <div>
                    <h3 className={styles.title}>Emergency Helplines</h3>
                    <p className={styles.subtitle}>Tap to call instantly</p>
                </div>
            </div>

            {/* Official Helplines */}
            <div className={styles.section}>
                <p className={styles.sectionLabel}>OFFICIAL NUMBERS</p>
                <div className={styles.list}>
                    {HELPLINES.map((h) => (
                        <button
                            key={h.number}
                            className={styles.entry}
                            onClick={() => callNumber(h.number)}
                        >
                            <span className={styles.entryIcon} style={{ background: `${h.color}20` }}>{h.icon}</span>
                            <div className={styles.entryInfo}>
                                <span className={styles.entryLabel}>{h.label}</span>
                                <span className={styles.entryNumber} style={{ color: h.color }}>{h.number}</span>
                            </div>
                            <span className={styles.callIcon}>📱</span>
                        </button>
                    ))}
                </div>
            </div>

            {/* College Contacts */}
            <div className={styles.section}>
                <p className={styles.sectionLabel}>COLLEGE SECURITY (DEMO)</p>
                <div className={styles.list}>
                    {COLLEGE_CONTACTS.map((c) => (
                        <button
                            key={c.number}
                            className={styles.entry}
                            onClick={() => callNumber(c.number)}
                        >
                            <span className={styles.entryIcon} style={{ background: `${c.color}20` }}>{c.icon}</span>
                            <div className={styles.entryInfo}>
                                <span className={styles.entryLabel}>{c.label}</span>
                                <span className={styles.entryNumber} style={{ color: c.color }}>{c.number}</span>
                            </div>
                            <span className={styles.callIcon}>📱</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
