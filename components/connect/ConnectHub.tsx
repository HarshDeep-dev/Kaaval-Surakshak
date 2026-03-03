/* ─────────────────────────────────────────────────────────────
   KAAVAL — Connect Hub (Phase 9)
   Community Discovery view — college grid with Join buttons.
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { useConnectStore, MUMBAI_COLLEGES } from '@/lib/useConnectStore';
import styles from './ConnectHub.module.css';

export default function ConnectHub() {
    const joinedCommunities = useConnectStore((s) => s.joinedCommunities);
    const joinCommunity = useConnectStore((s) => s.joinCommunity);
    const leaveCommunity = useConnectStore((s) => s.leaveCommunity);
    const setActiveCommunity = useConnectStore((s) => s.setActiveCommunity);
    const activeCommunityId = useConnectStore((s) => s.activeCommunityId);
    const userRole = useConnectStore((s) => s.userRole);
    const setUserRole = useConnectStore((s) => s.setUserRole);

    // If a community is active, we don't render the hub
    if (activeCommunityId) return null;

    return (
        <div className={styles.hub}>
            {/* Header */}
            <div className={styles.header}>
                <span className={styles.headerIcon}>🏛️</span>
                <div>
                    <h3 className={styles.title}>Connect</h3>
                    <p className={styles.subtitle}>Join your college community</p>
                </div>
            </div>

            {/* Role Selector */}
            <div className={styles.roleRow}>
                <span className={styles.roleLabel}>Your role:</span>
                <div className={styles.roleChips}>
                    {(['Student', 'Faculty/Admin', 'Anti-Ragging Cell'] as const).map((role) => (
                        <button
                            key={role}
                            className={`${styles.roleChip} ${userRole === role ? styles.roleChipActive : ''}`}
                            onClick={() => setUserRole(role)}
                        >
                            {role}
                        </button>
                    ))}
                </div>
            </div>

            {/* College Cards */}
            <div className={styles.grid}>
                {MUMBAI_COLLEGES.map((college, i) => {
                    const isJoined = joinedCommunities.includes(college.id);
                    return (
                        <motion.div
                            key={college.id}
                            className={`${styles.card} ${isJoined ? styles.cardJoined : ''}`}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05, type: 'spring', damping: 20 }}
                        >
                            <div className={styles.cardTop}>
                                <span className={styles.logo}>{college.logoEmoji}</span>
                                <div className={styles.cardInfo}>
                                    <span className={styles.collegeName}>{college.shortName}</span>
                                    <span className={styles.memberCount}>
                                        👥 {college.memberCount.toLocaleString()} members
                                    </span>
                                </div>
                            </div>

                            <div className={styles.cardActions}>
                                {isJoined ? (
                                    <>
                                        <button
                                            className={styles.openBtn}
                                            onClick={() => setActiveCommunity(college.id)}
                                        >
                                            Open Feed →
                                        </button>
                                        <button
                                            className={styles.leaveBtn}
                                            onClick={() => leaveCommunity(college.id)}
                                        >
                                            Leave
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        className={styles.joinBtn}
                                        onClick={() => joinCommunity(college.id)}
                                    >
                                        Join Community
                                    </button>
                                )}
                            </div>
                        </motion.div>
                    );
                })}
            </div>
        </div>
    );
}
