// ─────────────────────────────────────────────────────────────
//  KAAVAL — Supabase Browser Client (Phase 10 — Hardened)
//  Singleton for 'use client' components.
//  Never crashes — returns null if env vars are missing.
// ─────────────────────────────────────────────────────────────

import { createBrowserClient } from '@supabase/ssr';

let client: ReturnType<typeof createBrowserClient> | null = null;

export function createSupabaseBrowserClient(): ReturnType<typeof createBrowserClient> | null {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
        console.warn('[KAAVAL Supabase] Browser client: missing env vars, running in local-only mode.');
        return null;
    }

    if (client) return client;

    try {
        client = createBrowserClient(url, key);
    } catch (error) {
        console.error('[KAAVAL Supabase] Browser client init failed:', error);
        return null;
    }

    return client;
}
