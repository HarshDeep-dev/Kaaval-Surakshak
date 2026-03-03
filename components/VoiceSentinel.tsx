/* ─────────────────────────────────────────────────────────────
   KAAVAL — Voice Sentinel Component (The Triage Dispatcher)
   Connects the Web Speech API (ears) → Gemini API (brain) →
   Zustand SOS dispatcher (action). Features Framer Motion
   animations for the analysis state.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useVoiceSentinel } from '@/hooks/useVoiceSentinel';
import { useKaavalStore } from '@/lib/useKaavalStore';
import type { ThreatLevel } from '@/lib/types';
import styles from './VoiceSentinel.module.css';

// ─── Threat level config ────────────────────────────────────

const THREAT_CONFIG: Record<ThreatLevel, { color: string; label: string; icon: string }> = {
    SAFE: { color: '#00e096', label: 'All Clear', icon: '✅' },
    ELEVATED: { color: '#ffb347', label: 'Caution', icon: '⚠️' },
    CRITICAL: { color: '#ff4444', label: 'CRITICAL', icon: '🚨' },
};

export default function VoiceSentinel() {
    const {
        isListening,
        transcript,
        interimTranscript,
        error: voiceError,
        isSupported,
        startListening,
        stopListening,
        resetTranscript,
    } = useVoiceSentinel();

    const analyzeThreat = useKaavalStore((s) => s.analyzeThreat);
    const clearSentinel = useKaavalStore((s) => s.clearSentinel);
    const sentinelResult = useKaavalStore((s) => s.sentinelResult);
    const isAnalyzing = useKaavalStore((s) => s.isAnalyzing);
    const sentinelError = useKaavalStore((s) => s.sentinelError);

    // Manual text input fallback
    const [manualInput, setManualInput] = useState('');
    const [showManual, setShowManual] = useState(false);

    // ── Start / Stop toggle ──
    const handleMicToggle = useCallback(() => {
        if (isListening) {
            stopListening();
        } else {
            clearSentinel();
            startListening();
        }
    }, [isListening, stopListening, startListening, clearSentinel]);

    // ── Send transcript to Sentinel ──
    const handleAnalyze = useCallback(async () => {
        const text = transcript || manualInput;
        if (!text.trim()) return;

        await analyzeThreat(text.trim());
        setManualInput('');
    }, [transcript, manualInput, analyzeThreat]);

    // ── Manual text submit ──
    const handleManualSubmit = useCallback(
        async (e: React.FormEvent) => {
            e.preventDefault();
            if (!manualInput.trim()) return;
            await analyzeThreat(manualInput.trim());
            setManualInput('');
        },
        [manualInput, analyzeThreat]
    );

    // ── Reset everything ──
    const handleReset = useCallback(() => {
        resetTranscript();
        clearSentinel();
        setManualInput('');
    }, [resetTranscript, clearSentinel]);

    const threatConfig = sentinelResult ? THREAT_CONFIG[sentinelResult.threatLevel] : null;

    return (
        <div className={styles.container}>
            {/* ── Header ── */}
            <div className={styles.header}>
                <span className={styles.headerIcon}>🧠</span>
                <div>
                    <h2 className={styles.title}>AI Sentinel</h2>
                    <p className={styles.subtitle}>Voice-activated threat analysis</p>
                </div>
            </div>

            {/* ── Mic Button ── */}
            <div className={styles.micSection}>
                <motion.button
                    id="btn-mic"
                    className={`${styles.micButton} ${isListening ? styles.micActive : ''}`}
                    onClick={handleMicToggle}
                    whileTap={{ scale: 0.9 }}
                    animate={isListening ? { boxShadow: ['0 0 20px rgba(120,90,255,0.4)', '0 0 50px rgba(120,90,255,0.7)', '0 0 20px rgba(120,90,255,0.4)'] } : {}}
                    transition={isListening ? { duration: 1.2, repeat: Infinity } : {}}
                    disabled={isAnalyzing}
                    aria-label={isListening ? 'Stop recording' : 'Start recording'}
                >
                    {isListening ? (
                        <motion.div
                            className={styles.waveform}
                            animate={{ scaleY: [1, 1.5, 0.8, 1.3, 1] }}
                            transition={{ duration: 0.8, repeat: Infinity }}
                        >
                            <span /><span /><span /><span /><span />
                        </motion.div>
                    ) : (
                        <span className={styles.micIcon}>🎤</span>
                    )}
                </motion.button>

                <p className={styles.micLabel}>
                    {isListening ? 'Listening... tap to stop' : isSupported ? 'Tap to speak' : 'Speech not supported'}
                </p>

                {/* Toggle manual input */}
                <button
                    className={styles.manualToggle}
                    onClick={() => setShowManual(!showManual)}
                >
                    {showManual ? 'Hide keyboard' : '⌨️ Type instead'}
                </button>
            </div>

            {/* ── Manual Input Fallback ── */}
            <AnimatePresence>
                {showManual && (
                    <motion.form
                        className={styles.manualForm}
                        onSubmit={handleManualSubmit}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    >
                        <textarea
                            id="sentinel-manual-input"
                            className={styles.textArea}
                            value={manualInput}
                            onChange={(e) => setManualInput(e.target.value)}
                            placeholder="Describe your situation..."
                            rows={3}
                        />
                        <button
                            id="btn-analyze-manual"
                            type="submit"
                            className={styles.analyzeBtn}
                            disabled={isAnalyzing || !manualInput.trim()}
                        >
                            Analyze Threat
                        </button>
                    </motion.form>
                )}
            </AnimatePresence>

            {/* ── Voice Error ── */}
            {voiceError && (
                <motion.div
                    className={styles.voiceError}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                >
                    {voiceError}
                </motion.div>
            )}

            {/* ── Live Transcript ── */}
            <AnimatePresence>
                {(transcript || interimTranscript) && (
                    <motion.div
                        className={styles.transcriptBox}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                    >
                        <p className={styles.transcriptLabel}>Transcript</p>
                        <p className={styles.transcriptText}>
                            {transcript}
                            {interimTranscript && (
                                <span className={styles.interim}>{interimTranscript}</span>
                            )}
                        </p>
                        {!isListening && transcript && !isAnalyzing && !sentinelResult && (
                            <div className={styles.transcriptActions}>
                                <button className={styles.analyzeBtn} onClick={handleAnalyze}>
                                    🧠 Analyze with AI
                                </button>
                                <button className={styles.resetBtn} onClick={handleReset}>
                                    Clear
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── AI Analyzing State ── */}
            <AnimatePresence>
                {isAnalyzing && (
                    <motion.div
                        className={styles.analyzingState}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                    >
                        <motion.div
                            className={styles.brainPulse}
                            animate={{
                                scale: [1, 1.15, 1],
                                opacity: [0.7, 1, 0.7],
                            }}
                            transition={{ duration: 1.5, repeat: Infinity }}
                        >
                            🧠
                        </motion.div>
                        <p className={styles.analyzingText}>AI Analyzing Threat...</p>
                        <div className={styles.progressBar}>
                            <motion.div
                                className={styles.progressFill}
                                initial={{ width: '0%' }}
                                animate={{ width: '100%' }}
                                transition={{ duration: 6, ease: 'linear' }}
                            />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Sentinel Error ── */}
            {sentinelError && (
                <motion.div
                    className={styles.errorBox}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    <p>⚠️ AI analysis failed — standard SOS dispatched automatically.</p>
                    <p className={styles.errorDetail}>{sentinelError}</p>
                </motion.div>
            )}

            {/* ── AI Result ── */}
            <AnimatePresence>
                {sentinelResult && threatConfig && (
                    <motion.div
                        className={styles.resultCard}
                        initial={{ opacity: 0, y: 20, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ type: 'spring', damping: 20 }}
                    >
                        {/* Threat Badge */}
                        <div
                            className={styles.threatBadge}
                            style={{
                                background: `${threatConfig.color}18`,
                                borderColor: `${threatConfig.color}40`,
                            }}
                        >
                            <span className={styles.threatIcon}>{threatConfig.icon}</span>
                            <div>
                                <span
                                    className={styles.threatLevel}
                                    style={{ color: threatConfig.color }}
                                >
                                    {sentinelResult.threatLevel}
                                </span>
                                <span className={styles.threatCategory}>
                                    {sentinelResult.category}
                                </span>
                            </div>
                            <div className={styles.confidenceBadge}>
                                <span>{sentinelResult.confidenceScore}%</span>
                                <span className={styles.confidenceLabel}>confidence</span>
                            </div>
                        </div>

                        {/* Action Plan */}
                        <div className={styles.actionPlan}>
                            <h4 className={styles.actionTitle}>Action Plan</h4>
                            <ol className={styles.actionList}>
                                {sentinelResult.actionPlan.map((step, i) => (
                                    <motion.li
                                        key={i}
                                        className={styles.actionItem}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: 0.1 * (i + 1) }}
                                    >
                                        {step}
                                    </motion.li>
                                ))}
                            </ol>
                        </div>

                        {/* Auto-SOS notice */}
                        {sentinelResult.threatLevel === 'CRITICAL' && (
                            <motion.div
                                className={styles.autoSOSNotice}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.5 }}
                            >
                                🚨 SOS auto-dispatched to mesh network & emergency contacts
                            </motion.div>
                        )}

                        <button className={styles.resetBtn} onClick={handleReset}>
                            Dismiss
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
