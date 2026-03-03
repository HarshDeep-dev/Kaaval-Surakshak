// ─────────────────────────────────────────────────────────────
//  KAAVAL — Auth Callback Route
//  Exchanges the auth code from Magic Link for a session.
// ─────────────────────────────────────────────────────────────

import { NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
    const { searchParams, origin } = new URL(request.url);
    const code = searchParams.get('code');
    const next = searchParams.get('next') ?? '/';

    if (code) {
        const supabase = await createSupabaseServerClient();
        if (!supabase) {
            return NextResponse.redirect(`${origin}/login?error=supabase_unavailable`);
        }
        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (!error) {
            return NextResponse.redirect(`${origin}${next}`);
        }
    }

    // Auth failed — redirect to login with error
    return NextResponse.redirect(`${origin}/login?error=auth_failed`);
}
