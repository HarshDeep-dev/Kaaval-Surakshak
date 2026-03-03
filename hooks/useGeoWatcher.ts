// ─────────────────────────────────────────────────────────────
//  KAAVAL — Geolocation Watcher Hook
//  Continuous GPS tracking via navigator.geolocation.watchPosition.
//  Updates the Zustand store with live coordinates.
// ─────────────────────────────────────────────────────────────

'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { useKaavalStore } from '@/lib/useKaavalStore';
import type { GeoLocation } from '@/lib/types';

export interface GeoWatcherState {
    isTracking: boolean;
    error: string | null;
    location: GeoLocation | null;
}

/**
 * Continuously watches the device position and pushes updates
 * to the Zustand store via `setUserLocation()`.
 */
export function useGeoWatcher(): GeoWatcherState {
    const setUserLocation = useKaavalStore((s) => s.setUserLocation);
    const [isTracking, setIsTracking] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [location, setLocation] = useState<GeoLocation | null>(null);
    const watchIdRef = useRef<number | null>(null);

    const stopWatching = useCallback(() => {
        if (watchIdRef.current !== null) {
            navigator.geolocation.clearWatch(watchIdRef.current);
            watchIdRef.current = null;
        }
        setIsTracking(false);
    }, []);

    useEffect(() => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            setError('Geolocation API is not available in this browser.');
            return;
        }

        const watchId = navigator.geolocation.watchPosition(
            // ✅ Success
            (position) => {
                const loc: GeoLocation = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                };
                setLocation(loc);
                setUserLocation(loc);
                setIsTracking(true);
                setError(null);
            },
            // ❌ Error
            (err) => {
                const messages: Record<number, string> = {
                    [GeolocationPositionError.PERMISSION_DENIED]:
                        'Location access denied. Enable it in browser settings to view the mesh map.',
                    [GeolocationPositionError.POSITION_UNAVAILABLE]:
                        'Location unavailable. Please try again.',
                    [GeolocationPositionError.TIMEOUT]:
                        'Location request timed out. Retrying...',
                };
                setError(messages[err.code] ?? `Geolocation error: ${err.message}`);
                setIsTracking(false);
            },
            // ⚙️ Options
            {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 5000,
            }
        );

        watchIdRef.current = watchId;

        return () => {
            navigator.geolocation.clearWatch(watchId);
            watchIdRef.current = null;
        };
    }, [setUserLocation]);

    return { isTracking, error, location };
}
