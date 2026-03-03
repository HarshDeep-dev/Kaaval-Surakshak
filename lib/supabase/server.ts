// ─────────────────────────────────────────────────────────────
//  KAAVAL — Supabase Server Client (Phase 10 — Hardened)
//  For Server Components, Route Handlers, and Server Actions.
//  Never crashes — returns null if env vars are missing.
// ─────────────────────────────────────────────────────────────

import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createSupabaseServerClient() {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!url || !key) {
        console.warn('[KAAVAL Supabase] Server client: missing env vars, running in local-only mode.');
        return null;
    }

    try {
        const cookieStore = await cookies();

        return createServerClient(url, key, {
            cookies: {
                getAll() {
                    return cookieStore.getAll();
                },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) =>
                            cookieStore.set(name, value, options)
                        );
                    } catch {
                        // Called from Server Component — cookies are read-only.
                        // This is expected; the middleware will handle refresh.
                    }
                },
            },
        });
    } catch (error) {
        console.error('[KAAVAL Supabase] Server client init failed:', error);
        return null;
    }
}
