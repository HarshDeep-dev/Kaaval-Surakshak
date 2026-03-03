// ─────────────────────────────────────────────────────────────
//  KAAVAL — Debounce Utility
//  Delays function execution until input stops for `delay` ms.
// ─────────────────────────────────────────────────────────────

import { useRef, useCallback } from 'react';

/**
 * Returns a debounced version of the callback.
 * The callback will only fire after `delay` ms of inactivity.
 *
 * @param callback - The function to debounce.
 * @param delay - Debounce window in milliseconds (default: 300).
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useDebouncedCallback<T extends (...args: any[]) => void>(
    callback: T,
    delay: number = 300
): (...args: Parameters<T>) => void {
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const debounced = useCallback(
        (...args: Parameters<T>) => {
            if (timerRef.current) clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => {
                callback(...args);
            }, delay);
        },
        [callback, delay]
    );

    return debounced;
}
