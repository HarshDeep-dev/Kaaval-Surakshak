// ─────────────────────────────────────────────────────────────
//  KAAVAL — Sentinel API Route (The Brain's Endpoint)
//  Secure serverless Gemini-powered threat triage.
//
//  POST /api/sentinel
//  Body: { transcript: string }
//  Returns: SentinelResponse JSON
// ─────────────────────────────────────────────────────────────

import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

// ─── Types (mirrored from client for independence) ──────────

interface SentinelResponse {
    threatLevel: 'SAFE' | 'ELEVATED' | 'CRITICAL';
    category: string;
    actionPlan: string[];
    confidenceScore: number;
}

// ─── System Prompt ──────────────────────────────────────────

const SYSTEM_PROMPT = `You are KAAVAL SENTINEL — an elite AI emergency dispatcher protecting college students navigating Mumbai, India (areas like Churchgate, Dadar, Andheri, and local train stations).

Your mission: Evaluate a text transcript of a student's distress message and return a structured threat assessment.

EVALUATION CRITERIA:
- STALKING: Someone following, repeated unwanted contact, surveillance
- HARASSMENT: Verbal abuse, sexual harassment, catcalling, threats
- MEDICAL EMERGENCY: Injury, feeling faint, chest pain, breathing difficulty
- ACCIDENT: Road accident, fall, collision
- SAFE: General conversation, no threat detected

THREAT LEVELS:
- "SAFE" — No immediate danger. Confidence must be > 70 to mark safe.
- "ELEVATED" — Potential risk detected. Advise caution and awareness.
- "CRITICAL" — Immediate danger. Auto-dispatch emergency protocols.

RULES:
1. Always err on the side of caution — when in doubt, escalate.
2. Your actionPlan must have EXACTLY 3 short, actionable bullet points.
3. confidenceScore is 0-100 indicating how confident you are in your assessment.
4. If the transcript is unclear or too short, set threatLevel to "ELEVATED" and advise the student to provide more context.
5. NEVER downplay a potential threat. Student safety is paramount.

You MUST respond ONLY with valid JSON in this exact format:
{
  "threatLevel": "SAFE" | "ELEVATED" | "CRITICAL",
  "category": "string describing the threat category",
  "actionPlan": ["step 1", "step 2", "step 3"],
  "confidenceScore": number
}`;

// ─── Fallback response when AI fails ────────────────────────

const FALLBACK_RESPONSE: SentinelResponse = {
    threatLevel: 'CRITICAL',
    category: 'System Fallback — AI Unavailable',
    actionPlan: [
        'Standard SOS has been triggered automatically.',
        'Move to the nearest safe location with people around.',
        'Call local emergency services: 112 or nearest police station.',
    ],
    confidenceScore: 0,
};

// ─── Validate & parse AI response ───────────────────────────

function parseSentinelResponse(text: string): SentinelResponse {
    try {
        // Strip markdown code fences if present
        const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const parsed = JSON.parse(cleaned);

        // Validate required fields
        const validLevels = ['SAFE', 'ELEVATED', 'CRITICAL'];
        if (!validLevels.includes(parsed.threatLevel)) {
            throw new Error(`Invalid threatLevel: ${parsed.threatLevel}`);
        }

        if (!Array.isArray(parsed.actionPlan) || parsed.actionPlan.length === 0) {
            throw new Error('Missing or empty actionPlan');
        }

        return {
            threatLevel: parsed.threatLevel,
            category: typeof parsed.category === 'string' ? parsed.category : 'Unknown',
            actionPlan: parsed.actionPlan.slice(0, 3).map(String),
            confidenceScore: Math.min(100, Math.max(0, Number(parsed.confidenceScore) || 50)),
        };
    } catch (error) {
        console.error('[KAAVAL Sentinel] Failed to parse AI response:', error);
        console.error('[KAAVAL Sentinel] Raw text:', text);
        return FALLBACK_RESPONSE;
    }
}

// ─── Route Handler ──────────────────────────────────────────

export async function POST(request: NextRequest) {
    try {
        // 1. Validate API key
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === 'your_gemini_api_key_here') {
            console.error('[KAAVAL Sentinel] GEMINI_API_KEY is not configured.');
            return NextResponse.json(
                {
                    ...FALLBACK_RESPONSE,
                    category: 'Configuration Error — API key not set',
                },
                { status: 200 } // Still 200 so client handles it as a result
            );
        }

        // 2. Parse request body
        let body: { transcript?: string };
        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: 'Invalid request body' },
                { status: 400 }
            );
        }

        const { transcript } = body;

        if (!transcript || typeof transcript !== 'string' || transcript.trim().length === 0) {
            return NextResponse.json(
                { error: 'Transcript is required and must be a non-empty string.' },
                { status: 400 }
            );
        }

        // 3. Initialize Gemini
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: 'gemini-2.0-flash',
            generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.3, // Low creativity — we want consistent, cautious assessments
                maxOutputTokens: 512,
            },
            systemInstruction: SYSTEM_PROMPT,
        });

        // 4. Call Gemini with 8-second timeout
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 8000);

        let responseText: string;

        try {
            const result = await model.generateContent(
                {
                    contents: [
                        {
                            role: 'user',
                            parts: [{ text: `Evaluate this distress transcript:\n\n"${transcript.trim()}"` }],
                        },
                    ],
                },
                { signal: controller.signal }
            );

            clearTimeout(timeoutId);
            responseText = result.response.text();
        } catch (error: unknown) {
            clearTimeout(timeoutId);

            const errorMessage = error instanceof Error ? error.message : String(error);

            if (errorMessage.includes('abort') || errorMessage.includes('AbortError')) {
                console.error('[KAAVAL Sentinel] Gemini request timed out (8s limit).');
                return NextResponse.json({
                    ...FALLBACK_RESPONSE,
                    category: 'Timeout — AI analysis took too long',
                });
            }

            if (errorMessage.includes('429') || errorMessage.includes('quota')) {
                console.error('[KAAVAL Sentinel] Gemini API quota exceeded.');
                return NextResponse.json({
                    ...FALLBACK_RESPONSE,
                    category: 'Quota Exceeded — defaulting to emergency protocol',
                });
            }

            console.error('[KAAVAL Sentinel] Gemini API error:', errorMessage);
            return NextResponse.json({
                ...FALLBACK_RESPONSE,
                category: 'AI Error — emergency protocol activated',
            });
        }

        // 5. Parse and validate
        const sentinelResponse = parseSentinelResponse(responseText);

        console.info(
            `[KAAVAL Sentinel] Threat: ${sentinelResponse.threatLevel} | ${sentinelResponse.category} | Confidence: ${sentinelResponse.confidenceScore}%`
        );

        return NextResponse.json(sentinelResponse);
    } catch (error) {
        console.error('[KAAVAL Sentinel] Unexpected error:', error);
        return NextResponse.json(FALLBACK_RESPONSE);
    }
}
