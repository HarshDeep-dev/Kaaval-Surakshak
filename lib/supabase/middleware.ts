// ─────────────────────────────────────────────────────────────
//  KAAVAL — Supabase Middleware Client (Phase 10 Emergency Fix)
//  Refreshes auth tokens with a TIMEOUT to prevent app freeze.
//  SAFE: Passes through gracefully when Supabase is not configured
//  or when the getUser() call takes too long.
// ─────────────────────────────────────────────────────────────

import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

const SUPABASE_AUTH_TIMEOUT_MS = 4000; // 4 seconds max

/** Check if a string is a valid HTTP/HTTPS URL. */
function isValidUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

export async function updateSession(request: NextRequest) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

    // ── BYPASS: static assets, public files, and API routes should NEVER be blocked ──
    const { pathname } = request.nextUrl;
    const bypassPaths = [
        '/kaaval-logo.png',
        '/manifest.json',
        '/sw.js',
        '/icons/',
        '/api/',
        '/_next/',
        '/favicon.ico',
    ];
    if (bypassPaths.some((p) => pathname.startsWith(p) || pathname === p)) {
        return NextResponse.next({ request });
    }

    // Guard: if Supabase is not configured, pass-through all requests (Offline Demo Mode)
    if (!isValidUrl(supabaseUrl) || !supabaseAnonKey || supabaseUrl.includes('your_supabase')) {
        console.warn('[KAAVAL Middleware] Supabase not configured — Offline Demo Mode.');
        return NextResponse.next({ request });
    }

    let supabaseResponse = NextResponse.next({ request });

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet) {
                cookiesToSet.forEach(({ name, value }) =>
                    request.cookies.set(name, value)
                );
                supabaseResponse = NextResponse.next({ request });
                cookiesToSet.forEach(({ name, value, options }) =>
                    supabaseResponse.cookies.set(name, value, options)
                );
            },
        },
    });

    // ── Refresh session WITH TIMEOUT — never let this freeze the app ──
    let user = null;
    try {
        const userPromise = supabase.auth.getUser();
        const timeoutPromise = new Promise<null>((resolve) =>
            setTimeout(() => resolve(null), SUPABASE_AUTH_TIMEOUT_MS)
        );

        const result = await Promise.race([userPromise, timeoutPromise]);
        if (result && 'data' in result) {
            user = result.data.user;
        } else {
            console.warn('[KAAVAL Middleware] Supabase auth timed out after 4s — passing through.');
        }
    } catch (error) {
        console.error('[KAAVAL Middleware] Supabase auth error:', error);
        // Don't block the app — pass through
    }

    // Public routes that don't require auth
    const publicPaths = ['/login', '/signup', '/auth/callback'];
    const isPublic = publicPaths.some((p) => pathname.startsWith(p));
    const isStaticAsset = pathname.includes('.'); // files like manifest.json, favicon.ico

    // Redirect unauthenticated users to login
    if (!user && !isPublic && !isStaticAsset) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = '/login';
        return NextResponse.redirect(loginUrl);
    }

    // Redirect authenticated users away from login
    if (user && pathname === '/login') {
        const homeUrl = request.nextUrl.clone();
        homeUrl.pathname = '/';
        return NextResponse.redirect(homeUrl);
    }

    return supabaseResponse;
}
