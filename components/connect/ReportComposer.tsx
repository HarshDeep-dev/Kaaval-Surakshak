/* ─────────────────────────────────────────────────────────────
   KAAVAL — Report Composer (Phase 9)
   Input area with Formal Mode toggle, media attachment, and POST.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useConnectStore } from '@/lib/useConnectStore';
import { saveMedia, MAX_FILE_SIZE_MB } from '@/lib/mediaStorage';
import styles from './ReportComposer.module.css';

interface ReportComposerProps {
    communityId: string;
}

const ACCEPTED_TYPES = 'image/jpeg,image/png,video/mp4';

export default function ReportComposer({ communityId }: ReportComposerProps) {
    const addReport = useConnectStore((s) => s.addReport);
    const userRole = useConnectStore((s) => s.userRole);

    const [formalMode, setFormalMode] = useState(false);
    const [freeText, setFreeText] = useState('');
    const [whatHappened, setWhatHappened] = useState('');
    const [where, setWhere] = useState('');
    const [whoInvolved, setWhoInvolved] = useState('');
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [mediaError, setMediaError] = useState<string | null>(null);
    const [isPosting, setIsPosting] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    // Build description based on mode
    const buildDescription = useCallback((): string => {
        if (formalMode) {
            const parts: string[] = [];
            if (whatHappened.trim()) parts.push(`What happened: ${whatHappened.trim()}`);
            if (where.trim()) parts.push(`Location: ${where.trim()}`);
            if (whoInvolved.trim()) parts.push(`Persons involved: ${whoInvolved.trim()}`);
            return parts.join('\n');
        }
        return freeText.trim();
    }, [formalMode, freeText, whatHappened, where, whoInvolved]);

    const handleMediaSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        setMediaError(null);
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
            setMediaError(`File exceeds ${MAX_FILE_SIZE_MB}MB limit.`);
            setMediaFile(null);
            return;
        }

        const validTypes = ['image/jpeg', 'image/png', 'video/mp4'];
        if (!validTypes.includes(file.type)) {
            setMediaError('Only JPG, PNG, or MP4 files accepted.');
            setMediaFile(null);
            return;
        }

        setMediaFile(file);
    }, []);

    const handleRemoveMedia = useCallback(() => {
        setMediaFile(null);
        setMediaError(null);
        if (fileInputRef.current) fileInputRef.current.value = '';
    }, []);

    const handlePost = useCallback(async () => {
        const description = buildDescription();
        if (!description) return;

        setIsPosting(true);
        try {
            let mediaUrl: string | null = null;
            let mediaFileName: string | null = null;

            if (mediaFile) {
                const result = await saveMedia(mediaFile);
                if (result) {
                    mediaUrl = result.key;
                    mediaFileName = result.fileName;
                }
            }

            addReport(communityId, {
                authorName: 'You',
                userRole,
                incidentDescription: description,
                mediaUrl,
                mediaFileName,
            });

            // Reset
            setFreeText('');
            setWhatHappened('');
            setWhere('');
            setWhoInvolved('');
            setMediaFile(null);
            setMediaError(null);
            if (fileInputRef.current) fileInputRef.current.value = '';
        } finally {
            setIsPosting(false);
        }
    }, [buildDescription, mediaFile, addReport, communityId, userRole]);

    const hasContent = formalMode
        ? (whatHappened.trim() || where.trim() || whoInvolved.trim())
        : freeText.trim();

    return (
        <div className={styles.composer}>
            {/* Formal Mode Toggle */}
            <div className={styles.modeRow}>
                <button
                    className={`${styles.modeToggle} ${formalMode ? styles.modeActive : ''}`}
                    onClick={() => setFormalMode(!formalMode)}
                >
                    <span className={styles.modeIcon}>{formalMode ? '📋' : '✏️'}</span>
                    {formalMode ? 'Formal Mode' : 'Free Text'}
                </button>
                <span className={styles.modeHint}>
                    {formalMode ? 'Structured reporting' : 'Write freely'}
                </span>
            </div>

            {/* Input Area */}
            <AnimatePresence mode="wait">
                {formalMode ? (
                    <motion.div
                        key="formal"
                        className={styles.formalFields}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                    >
                        <div className={styles.field}>
                            <label className={styles.label}>What happened?</label>
                            <textarea
                                className={styles.input}
                                value={whatHappened}
                                onChange={(e) => setWhatHappened(e.target.value)}
                                placeholder="Describe the incident..."
                                rows={2}
                            />
                        </div>
                        <div className={styles.field}>
                            <label className={styles.label}>Where?</label>
                            <input
                                type="text"
                                className={styles.inputSingle}
                                value={where}
                                onChange={(e) => setWhere(e.target.value)}
                                placeholder="Location on campus or nearby area"
                            />
                        </div>
                        <div className={styles.field}>
                            <label className={styles.label}>Who was involved?</label>
                            <input
                                type="text"
                                className={styles.inputSingle}
                                value={whoInvolved}
                                onChange={(e) => setWhoInvolved(e.target.value)}
                                placeholder="Names, descriptions, or 'Unknown'"
                            />
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="free"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.2 }}
                    >
                        <textarea
                            className={styles.input}
                            value={freeText}
                            onChange={(e) => setFreeText(e.target.value)}
                            placeholder="Describe the incident (location, time, nature of threat)..."
                            rows={3}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Media Attachment */}
            <div className={styles.attachRow}>
                <input
                    ref={fileInputRef}
                    type="file"
                    accept={ACCEPTED_TYPES}
                    onChange={handleMediaSelect}
                    className={styles.fileInput}
                    id="media-upload"
                />
                <button className={styles.attachBtn} onClick={() => fileInputRef.current?.click()}>
                    ＋ Attach Evidence
                </button>

                {mediaFile && (
                    <div className={styles.mediaBadge}>
                        <span className={styles.mediaName}>📎 {mediaFile.name}</span>
                        <button className={styles.mediaRemove} onClick={handleRemoveMedia}>✕</button>
                    </div>
                )}

                {mediaError && (
                    <span className={styles.mediaErrorText}>{mediaError}</span>
                )}
            </div>

            {/* Post Button */}
            <button
                className={styles.postBtn}
                onClick={handlePost}
                disabled={!hasContent || isPosting}
            >
                {isPosting ? 'Posting...' : '📤 Post Report'}
            </button>
        </div>
    );
}
