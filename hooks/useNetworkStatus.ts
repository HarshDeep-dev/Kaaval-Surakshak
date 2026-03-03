// ─────────────────────────────────────────────────────────────
//  KAAVAL — Network Status Hook
//  Listens for connectivity changes and auto-flushes the SOS
//  queue when the device comes back online.
// ─────────────────────────────────────────────────────────────

'use client';

import { useEffect, useRef } from 'react';
import { useKaavalStore } from '@/lib/useKaavalStore';

/**
 * Custom hook that synchronizes browser network state with the Zustand store.
 *
 * Behavior:
 * 1. On mount: reads `navigator.onLine` and sets `isOffline` accordingly.
 * 2. Listens for `online` / `offline` window events.
 * 3. On reconnect (offline → online): automatically calls `flushSOSQueue()`
 *    to drain any SOS events that were queued while disconnected.
 * 4. Cleans up all listeners on unmount.
 *
 * Usage: Mount once at the app root (e.g., inside `<AppShell />`).
 */
export function useNetworkStatus(): void {
    const setOffline = useKaavalStore((s) => s.setOffline);
    const flushSOSQueue = useKaavalStore((s) => s.flushSOSQueue);
    const wasOfflineRef = useRef<boolean>(false);

    useEffect(() => {
        // Guard against SSR — window is only available in the browser
        if (typeof window === 'undefined') return;

        // ── Set initial state ──
        const initialOffline = !navigator.onLine;
        setOffline(initialOffline);
        wasOfflineRef.current = initialOffline;

        // ── Handler: device came online ──
        const handleOnline = () => {
            setOffline(false);

            // Flush queued SOS events only when transitioning FROM offline
            if (wasOfflineRef.current) {
                console.info('[KAAVAL Network] 🟢 Back online — flushing SOS queue...');
                flushSOSQueue();

                // Sync offline data to Supabase cloud
                const syncOfflineData = useKaavalStore.getState().syncOfflineData;
                syncOfflineData();
            }

            wasOfflineRef.current = false;
        };

        // ── Handler: device went offline ──
        const handleOffline = () => {
            setOffline(true);
            wasOfflineRef.current = true;
            console.warn('[KAAVAL Network] 🔴 Device is offline.');
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        // ── Cleanup ──
        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [setOffline, flushSOSQueue]);
}
