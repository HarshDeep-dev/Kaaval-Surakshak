/* ─────────────────────────────────────────────────────────────
   KAAVAL — Incident Card (Phase 9)
   Structured report card with role badge, evidence indicator,
   and status pill. Used in the CommunityFeed.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { getMediaUrl } from '@/lib/mediaStorage';
import type { IncidentReport } from '@/lib/types';
import styles from './IncidentCard.module.css';

interface IncidentCardProps {
    report: IncidentReport;
    index: number;
}

const ROLE_CONFIG: Record<string, { badge: string; color: string }> = {
    'Student': { badge: '🎒 Student', color: '#64ffda' },
    'Faculty/Admin': { badge: '👨‍🏫 Faculty', color: '#ffa726' },
    'Anti-Ragging Cell': { badge: '🛡️ ARC', color: '#ef5350' },
};

function formatTimestamp(ts: string): string {
    try {
        const date = new Date(ts);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));

        if (diffHrs < 1) return 'Just now';
        if (diffHrs < 24) return `${diffHrs}h ago`;
        const diffDays = Math.floor(diffHrs / 24);
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    } catch {
        return ts;
    }
}

export default function IncidentCard({ report, index }: IncidentCardProps) {
    const roleConfig = ROLE_CONFIG[report.userRole] || ROLE_CONFIG['Student'];
    const [mediaObjUrl, setMediaObjUrl] = useState<string | null>(null);

    useEffect(() => {
        if (report.mediaUrl) {
            getMediaUrl(report.mediaUrl).then((url) => {
                if (url) setMediaObjUrl(url);
            });
        }
        return () => {
            if (mediaObjUrl) URL.revokeObjectURL(mediaObjUrl);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [report.mediaUrl]);

    return (
        <motion.div
            className={styles.card}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.06, type: 'spring', damping: 20 }}
        >
            {/* Header row: author + role + time */}
            <div className={styles.cardHeader}>
                <div className={styles.authorRow}>
                    <span className={styles.authorName}>{report.authorName}</span>
                    <span className={styles.roleBadge} style={{ borderColor: roleConfig.color, color: roleConfig.color }}>
                        {roleConfig.badge}
                    </span>
                </div>
                <span className={styles.timestamp}>{formatTimestamp(report.timestamp)}</span>
            </div>

            {/* Description */}
            <p className={styles.description}>{report.incidentDescription}</p>

            {/* Media preview */}
            {mediaObjUrl && (
                <div className={styles.mediaPreview}>
                    <img src={mediaObjUrl} alt="Evidence" className={styles.mediaImage} />
                </div>
            )}

            {/* Footer: evidence badge + status */}
            <div className={styles.cardFooter}>
                {(report.mediaUrl || report.mediaFileName) && (
                    <span className={styles.evidenceBadge}>
                        📎 Evidence Attached
                    </span>
                )}
                <span className={`${styles.statusPill} ${report.status === 'Addressed' ? styles.statusAddressed : styles.statusPending}`}>
                    {report.status}
                </span>
            </div>
        </motion.div>
    );
}
