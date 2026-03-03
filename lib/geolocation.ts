// ─────────────────────────────────────────────────────────────
//  KAAVAL — Geolocation Utility
//  Promise-based wrapper around the Geolocation API with
//  fast timeout + graceful fallback to Mumbai coordinates.
// ─────────────────────────────────────────────────────────────

import type { GeoLocation } from './types';

/** Fallback coordinates — central Mumbai, India. */
const FALLBACK_LOCATION: GeoLocation = {
    latitude: 19.076,
    longitude: 72.8777,
    accuracy: undefined,
};

/** Default geolocation request timeout in milliseconds. */
const DEFAULT_TIMEOUT_MS = 3000;

/**
 * Attempts to retrieve the device's current GPS position.
 *
 * Behavior:
 * - Resolves with accurate coordinates if the user grants permission and
 *   the device responds within `timeoutMs` (default 3 seconds).
 * - Falls back to `FALLBACK_LOCATION` if:
 *   - The user denies location permission.
 *   - The request times out.
 *   - The Geolocation API is unavailable (SSR or unsupported browser).
 *
 * @param timeoutMs - Maximum wait time before fallback (default: 3000ms).
 * @returns A promise resolving to `GeoLocation`.
 */
export function getCurrentLocation(
    timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<GeoLocation> {
    return new Promise<GeoLocation>((resolve) => {
        // SSR guard — navigator is not available on the server
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
            console.warn('[KAAVAL Geo] Geolocation API unavailable, using fallback.');
            resolve(FALLBACK_LOCATION);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            // ✅ Success
            (position) => {
                resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                });
            },
            // ❌ Error (permission denied, timeout, unavailable)
            (error) => {
                const reasons: Record<number, string> = {
                    [GeolocationPositionError.PERMISSION_DENIED]: 'Permission denied',
                    [GeolocationPositionError.POSITION_UNAVAILABLE]: 'Position unavailable',
                    [GeolocationPositionError.TIMEOUT]: 'Request timed out',
                };
                console.warn(
                    `[KAAVAL Geo] ${reasons[error.code] ?? 'Unknown error'} — using fallback coordinates.`
                );
                resolve(FALLBACK_LOCATION);
            },
            // ⚙️ Options
            {
                enableHighAccuracy: true,
                timeout: timeoutMs,
                maximumAge: 10000, // Accept cached position up to 10s old
            }
        );
    });
}

export { FALLBACK_LOCATION };
