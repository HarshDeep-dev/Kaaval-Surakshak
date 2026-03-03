/* ─────────────────────────────────────────────────────────────
   KAAVAL — Sidebar Menu (Phase 9)
   Sliding drawer with Profile, Tactical Map, Connect, Helplines, Settings.
   Framer Motion AnimatePresence for smooth enter/exit.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import ProfileForm from '@/components/ProfileForm';
import HelplineVault from '@/components/HelplineVault';
import SettingsPanel from '@/components/SettingsPanel';
import ConnectHub from '@/components/connect/ConnectHub';
import CommunityFeed from '@/components/connect/CommunityFeed';
import { useConnectStore } from '@/lib/useConnectStore';
import styles from './Sidebar.module.css';

type SidebarSection = 'PROFILE' | 'MAP' | 'CONNECT' | 'HELPLINES' | 'SETTINGS' | null;

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

const MENU_ITEMS: { key: SidebarSection; icon: string; label: string }[] = [
    { key: 'PROFILE', icon: '👤', label: 'Profile' },
    { key: 'MAP', icon: '🗺️', label: 'Tactical Map' },
    { key: 'CONNECT', icon: '🏛️', label: 'Connect' },
    { key: 'HELPLINES', icon: '📞', label: 'Helpline Vault' },
    { key: 'SETTINGS', icon: '⚙️', label: 'Settings' },
];

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
    const [activeSection, setActiveSection] = useState<SidebarSection>(null);
    const activeCommunityId = useConnectStore((s) => s.activeCommunityId);

    const handleItemClick = (key: SidebarSection) => {
        if (key === 'MAP') {
            onClose();
            // Navigation handled by Link
            return;
        }
        setActiveSection(activeSection === key ? null : key);
    };

    const handleClose = () => {
        setActiveSection(null);
        onClose();
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <>
                    {/* ── Backdrop ── */}
                    <motion.div
                        className={styles.backdrop}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={handleClose}
                    />

                    {/* ── Drawer ── */}
                    <motion.nav
                        className={styles.drawer}
                        initial={{ x: '-100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                    >
                        {/* Header */}
                        <div className={styles.drawerHeader}>
                            <div className={styles.brandRow}>
                                <span className={styles.brandIcon}>🛡️</span>
                                <div>
                                    <h2 className={styles.brandName}>KAAVAL</h2>
                                    <p className={styles.brandTag}>Student Safety Network</p>
                                </div>
                            </div>
                            <button className={styles.closeBtn} onClick={handleClose}>
                                ✕
                            </button>
                        </div>

                        {/* Menu Items */}
                        <div className={styles.menuList}>
                            {MENU_ITEMS.map((item) => (
                                <div key={item.key}>
                                    {item.key === 'MAP' ? (
                                        <Link
                                            href="/mesh"
                                            className={styles.menuItem}
                                            onClick={() => handleItemClick(item.key)}
                                        >
                                            <span className={styles.menuIcon}>{item.icon}</span>
                                            <span className={styles.menuLabel}>{item.label}</span>
                                            <span className={styles.menuArrow}>→</span>
                                        </Link>
                                    ) : (
                                        <button
                                            className={`${styles.menuItem} ${activeSection === item.key ? styles.menuItemActive : ''}`}
                                            onClick={() => handleItemClick(item.key)}
                                        >
                                            <span className={styles.menuIcon}>{item.icon}</span>
                                            <span className={styles.menuLabel}>{item.label}</span>
                                            <motion.span
                                                className={styles.menuChevron}
                                                animate={{ rotate: activeSection === item.key ? 90 : 0 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                ›
                                            </motion.span>
                                        </button>
                                    )}

                                    {/* Expandable content */}
                                    <AnimatePresence>
                                        {activeSection === item.key && item.key !== 'MAP' && (
                                            <motion.div
                                                className={styles.sectionContent}
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.25 }}
                                            >
                                                <div className={styles.sectionInner}>
                                                    {item.key === 'PROFILE' && <ProfileForm />}
                                                    {item.key === 'CONNECT' && (
                                                        <>
                                                            <ConnectHub />
                                                            {activeCommunityId && <CommunityFeed />}
                                                        </>
                                                    )}
                                                    {item.key === 'HELPLINES' && <HelplineVault />}
                                                    {item.key === 'SETTINGS' && <SettingsPanel />}
                                                </div>
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            ))}
                        </div>

                        {/* Footer */}
                        <div className={styles.drawerFooter}>
                            <p className={styles.versionText}>KAAVAL v0.9.0 — Phase 9</p>
                        </div>
                    </motion.nav>
                </>
            )}
        </AnimatePresence>
    );
}
