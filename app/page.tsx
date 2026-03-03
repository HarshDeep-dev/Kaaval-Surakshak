/* ─────────────────────────────────────────────────────────────
   KAAVAL — Dashboard Page (Phase 8)
   Hierarchical layout: Header → SOS Shield → Sentinel → Ticker → Critical SOS
   ───────────────────────────────────────────────────────────── */

'use client';

import React from 'react';
import SOSShield from '@/components/SOSShield';
import OfflineBanner from '@/components/OfflineBanner';
import VoiceSentinel from '@/components/VoiceSentinel';
import MockAlertTicker from '@/components/MockAlertTicker';
import CriticalSOS from '@/components/CriticalSOS';
import EmergencyStatus from '@/components/EmergencyStatus';
import { useKaavalStore } from '@/lib/useKaavalStore';
import styles from './page.module.css';

export default function DashboardPage() {
  const audioRecording = useKaavalStore((s) => s.audioRecording);
  const openSidebar = useKaavalStore((s) => s.openSidebar);

  return (
    <main className={styles.main}>
      {/* ── Header with Hamburger ── */}
      <header className={styles.header}>
        <button
          id="btn-hamburger"
          className={styles.hamburger}
          onClick={openSidebar}
          aria-label="Open menu"
        >
          <span className={styles.hamburgerLine} />
          <span className={styles.hamburgerLine} />
          <span className={styles.hamburgerLine} />
        </button>

        <div className={styles.logo}>
          <span className={styles.logoIcon}>🛡️</span>
          <div>
            <h1 className={styles.appName}>KAAVAL</h1>
            <p className={styles.tagline}>Student Safety Network</p>
          </div>
        </div>

        {/* Spacer for centering */}
        <div className={styles.headerSpacer} />
      </header>

      {/* ── Offline Banner ── */}
      <OfflineBanner />

      {/* ── CENTER: Primary SOS Shield (Tier 1 & 2) ── */}
      <section className={styles.shieldSection}>
        <SOSShield />
      </section>

      {/* ── BELOW SHIELD: AI Sentinel Waveform ── */}
      <section className={styles.section}>
        <VoiceSentinel />
      </section>

      {/* ── Mock Alert Ticker (appears after Tier 2/3) ── */}
      <section className={styles.section}>
        <MockAlertTicker />
      </section>

      {/* ── Audio Recording Indicator ── */}
      {audioRecording && (
        <div className={styles.recordingBar}>
          🎙️ Recording emergency audio evidence...
        </div>
      )}

      {/* ── Emergency Status Bar ── */}
      <section className={styles.statusSection}>
        <EmergencyStatus />
      </section>

      {/* ── BOTTOM: Critical SOS Button (Tier 3) ── */}
      <section className={styles.criticalSection}>
        <CriticalSOS />
      </section>

      {/* Spacer for bottom nav */}
      <div className={styles.navSpacer} />
    </main>
  );
}
