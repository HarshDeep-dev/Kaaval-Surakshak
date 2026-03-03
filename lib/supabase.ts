// ─────────────────────────────────────────────────────────────
//  KAAVAL — Supabase Client
//  Singleton client for Realtime PubSub on the Shield Mesh.
//  Requires NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.
//
//  SAFE: Returns null if credentials are missing or invalid.
//  Never throws — the app degrades gracefully to local-only mode.
// ─────────────────────────────────────────────────────────────

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

let supabase: SupabaseClient | null = null;

/** Check if a string is a valid HTTP/HTTPS URL. */
function isValidUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

/**
 * Returns the singleton Supabase client, or null if credentials are missing/invalid.
 * NEVER THROWS — the app degrades gracefully to local-only mode.
 */
export function getSupabaseClient(): SupabaseClient | null {
    // Guard: reject empty, placeholder, or invalid URLs
    if (
        !supabaseUrl ||
        !supabaseAnonKey ||
        !isValidUrl(supabaseUrl) ||
        supabaseUrl.includes('your_supabase')
    ) {
        return null;
    }

    if (!supabase) {
        try {
            supabase = createClient(supabaseUrl, supabaseAnonKey, {
                realtime: {
                    params: { eventsPerSecond: 10 },
                },
            });
        } catch (error) {
            console.warn('[KAAVAL Supabase] Failed to initialize client:', error);
            return null;
        }
    }

    return supabase;
}
