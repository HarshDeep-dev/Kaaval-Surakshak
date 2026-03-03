// ─────────────────────────────────────────────────────────────
//  KAAVAL — System Health Check API (Phase 10)
//  Quick init probe: verifies env vars and service connectivity.
//
//  GET /api/health
//  Returns: { status, gemini, supabase, errors[] }
// ─────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';

interface HealthResult {
    status: 'OK' | 'DEGRADED' | 'ERROR';
    gemini: boolean;
    supabase: boolean;
    errors: string[];
    timestamp: string;
}

export async function GET() {
    const errors: string[] = [];

    // ── Check Gemini API Key ──
    const geminiKey = process.env.GEMINI_API_KEY;
    const geminiOk = !!(geminiKey && geminiKey !== 'your_gemini_api_key_here' && geminiKey.length > 10);
    if (!geminiOk) {
        errors.push('GEMINI_API_KEY is missing or invalid.');
    }

    // ── Check Supabase Env Vars ──
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    let supabaseOk = false;

    if (!supabaseUrl || !supabaseKey) {
        errors.push('Supabase credentials (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY) are missing.');
    } else {
        // Quick connectivity probe — HEAD request to the Supabase REST endpoint
        try {
            const resp = await fetch(`${supabaseUrl}/rest/v1/`, {
                method: 'HEAD',
                headers: {
                    apikey: supabaseKey,
                    Authorization: `Bearer ${supabaseKey}`,
                },
                signal: AbortSignal.timeout(5000),
            });
            supabaseOk = resp.ok || resp.status === 400; // 400 = "no table specified" = connected
        } catch (err) {
            const msg = err instanceof Error ? err.message : String(err);
            errors.push(`Supabase connection failed: ${msg}`);
        }
    }

    // ── Overall Status ──
    let status: HealthResult['status'] = 'OK';
    if (errors.length > 0 && (geminiOk || supabaseOk)) status = 'DEGRADED';
    if (!geminiOk && !supabaseOk) status = 'ERROR';

    const result: HealthResult = {
        status,
        gemini: geminiOk,
        supabase: supabaseOk,
        errors,
        timestamp: new Date().toISOString(),
    };

    console.info(`[KAAVAL Health] ${status} | Gemini: ${geminiOk} | Supabase: ${supabaseOk}`);

    return NextResponse.json(result, {
        status: status === 'ERROR' ? 503 : 200,
    });
}
