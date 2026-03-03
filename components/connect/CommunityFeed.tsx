/* ─────────────────────────────────────────────────────────────
   KAAVAL — Community Feed (Phase 9)
   WhatsApp-style incident report feed for a selected college.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useConnectStore, MUMBAI_COLLEGES } from '@/lib/useConnectStore';
import IncidentCard from '@/components/connect/IncidentCard';
import ReportComposer from '@/components/connect/ReportComposer';
import styles from './CommunityFeed.module.css';

export default function CommunityFeed() {
    const activeCommunityId = useConnectStore((s) => s.activeCommunityId);
    const reports = useConnectStore((s) => s.reports);
    const setActiveCommunity = useConnectStore((s) => s.setActiveCommunity);

    const feedRef = useRef<HTMLDivElement>(null);

    // Find the active community meta
    const community = MUMBAI_COLLEGES.find((c) => c.id === activeCommunityId);
    const communityReports = activeCommunityId ? (reports[activeCommunityId] || []) : [];

    // Sort reports newest-first
    const sortedReports = [...communityReports].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    // Scroll to top when new reports added
    useEffect(() => {
        if (feedRef.current) {
            feedRef.current.scrollTop = 0;
        }
    }, [communityReports.length]);

    if (!activeCommunityId || !community) return null;

    return (
        <motion.div
            className={styles.feedContainer}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ type: 'spring', damping: 25 }}
        >
            {/* Feed Header */}
            <div className={styles.feedHeader}>
                <button
                    className={styles.backBtn}
                    onClick={() => setActiveCommunity(null)}
                >
                    ← Back
                </button>
                <div className={styles.headerInfo}>
                    <span className={styles.communityEmoji}>{community.logoEmoji}</span>
                    <div>
                        <h3 className={styles.communityName}>{community.shortName} Connect</h3>
                        <span className={styles.memberTag}>
                            ✅ {community.memberCount.toLocaleString()} Verified Members
                        </span>
                    </div>
                </div>
            </div>

            {/* Report Feed */}
            <div className={styles.feed} ref={feedRef}>
                {sortedReports.length === 0 ? (
                    <div className={styles.emptyState}>
                        <span className={styles.emptyIcon}>📝</span>
                        <p className={styles.emptyText}>No reports yet. Be the first to post.</p>
                    </div>
                ) : (
                    sortedReports.map((report, i) => (
                        <IncidentCard key={report.id} report={report} index={i} />
                    ))
                )}
            </div>

            {/* Report Composer */}
            <ReportComposer communityId={activeCommunityId} />
        </motion.div>
    );
}
