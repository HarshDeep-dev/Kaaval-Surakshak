// ─────────────────────────────────────────────────────────────
//  KAAVAL — Media Blob Storage (Phase 9)
//  Separate localforage instance for persisting evidence media
//  (images, videos) in IndexedDB without bloating the state store.
// ─────────────────────────────────────────────────────────────

import localforage from 'localforage';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

/**
 * Dedicated localforage instance for media blobs.
 * Stored separately from main state in the 'kaaval-media' database.
 */
const mediaDB = localforage.createInstance({
    name: 'kaaval-media',
    storeName: 'evidence_blobs',
    driver: localforage.INDEXEDDB,
    description: 'KAAVAL media evidence storage (images, videos)',
});

/**
 * Save a media file to IndexedDB.
 * @returns The media key used to retrieve the blob later, or null if rejected.
 */
export async function saveMedia(file: File): Promise<{ key: string; fileName: string } | null> {
    if (file.size > MAX_FILE_SIZE) {
        console.warn(`[KAAVAL Media] ❌ File "${file.name}" exceeds 10MB limit (${(file.size / 1024 / 1024).toFixed(1)}MB).`);
        return null;
    }

    const key = `media-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    try {
        await mediaDB.setItem(key, file);
        console.info(`[KAAVAL Media] ✅ Saved "${file.name}" (${(file.size / 1024).toFixed(1)} KB) → key: ${key}`);
        return { key, fileName: file.name };
    } catch (error) {
        console.error('[KAAVAL Media] Failed to save media:', error);
        return null;
    }
}

/**
 * Retrieve a media blob and create a temporary object URL for display.
 * Caller should revoke the URL when done via URL.revokeObjectURL().
 */
export async function getMediaUrl(key: string): Promise<string | null> {
    try {
        const blob = await mediaDB.getItem<Blob>(key);
        if (!blob) return null;
        return URL.createObjectURL(blob);
    } catch (error) {
        console.error('[KAAVAL Media] Failed to retrieve media:', error);
        return null;
    }
}

/** Max file size constant for UI validation messages. */
export const MAX_FILE_SIZE_MB = MAX_FILE_SIZE / 1024 / 1024;
