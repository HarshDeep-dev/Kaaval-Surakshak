// ─────────────────────────────────────────────────────────────
//  KAAVAL — localforage Storage Adapter for Zustand Persist
//  Bridges Zustand's persist middleware → IndexedDB via localforage.
// ─────────────────────────────────────────────────────────────

import localforage from 'localforage';
import type { StateStorage } from 'zustand/middleware';

/**
 * Named localforage instance targeting IndexedDB.
 * All KAAVAL data persists inside the "kaaval-vault" database.
 */
const kaavalDB = localforage.createInstance({
    name: 'kaaval-vault',
    storeName: 'kaaval_state',
    driver: localforage.INDEXEDDB,
    description: 'KAAVAL offline-first state persistence layer',
});

/**
 * Zustand-compatible StateStorage adapter.
 * Implements the getItem / setItem / removeItem contract required by
 * Zustand's `createJSONStorage()` helper.
 *
 * All operations are async (returns Promises), which Zustand handles
 * natively when using `createJSONStorage`.
 */
export const localforageStorage: StateStorage = {
    getItem: async (name: string): Promise<string | null> => {
        try {
            const value = await kaavalDB.getItem<string>(name);
            return value;
        } catch (error) {
            console.error('[KAAVAL Storage] Read failed:', error);
            return null;
        }
    },

    setItem: async (name: string, value: string): Promise<void> => {
        try {
            await kaavalDB.setItem(name, value);
        } catch (error) {
            console.error('[KAAVAL Storage] Write failed:', error);
        }
    },

    removeItem: async (name: string): Promise<void> => {
        try {
            await kaavalDB.removeItem(name);
        } catch (error) {
            console.error('[KAAVAL Storage] Delete failed:', error);
        }
    },
};

/** Direct access to the localforage instance for advanced operations. */
export { kaavalDB };
