/* ─────────────────────────────────────────────────────────────
   KAAVAL — Quick Evidence Component
   Horizontal-scroll media capture: Photo, Video, Upload.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useRef } from 'react';
import styles from './QuickEvidence.module.css';

export default function QuickEvidence() {
    const photoRef = useRef<HTMLInputElement>(null);
    const videoRef = useRef<HTMLInputElement>(null);
    const uploadRef = useRef<HTMLInputElement>(null);

    const capturePhoto = () => {
        photoRef.current?.click();
    };

    const captureVideo = () => {
        videoRef.current?.click();
    };

    const uploadFile = () => {
        uploadRef.current?.click();
    };

    const handleFile = (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
        const file = e.target.files?.[0];
        if (file) {
            console.info(`[KAAVAL Evidence] ${type} captured: ${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
            // In production: would upload to Supabase Storage or IndexedDB
        }
    };

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <span className={styles.headerIcon}>📎</span>
                <div>
                    <h3 className={styles.title}>Quick Evidence</h3>
                    <p className={styles.subtitle}>Capture and preserve evidence instantly</p>
                </div>
            </div>

            <div className={styles.grid}>
                {/* Photo Capture */}
                <button className={styles.card} onClick={capturePhoto}>
                    <div className={`${styles.iconCircle} ${styles.photo}`}>📸</div>
                    <span className={styles.cardLabel}>Photo</span>
                    <input
                        ref={photoRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        hidden
                        onChange={(e) => handleFile(e, 'Photo')}
                    />
                </button>

                {/* Video Record */}
                <button className={styles.card} onClick={captureVideo}>
                    <div className={`${styles.iconCircle} ${styles.video}`}>🎥</div>
                    <span className={styles.cardLabel}>Video</span>
                    <input
                        ref={videoRef}
                        type="file"
                        accept="video/*"
                        capture="environment"
                        hidden
                        onChange={(e) => handleFile(e, 'Video')}
                    />
                </button>

                {/* Upload */}
                <button className={styles.card} onClick={uploadFile}>
                    <div className={`${styles.iconCircle} ${styles.upload}`}>📁</div>
                    <span className={styles.cardLabel}>Upload</span>
                    <input
                        ref={uploadRef}
                        type="file"
                        accept="image/*,video/*,audio/*"
                        hidden
                        onChange={(e) => handleFile(e, 'Upload')}
                    />
                </button>
            </div>
        </div>
    );
}
