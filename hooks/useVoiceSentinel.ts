// ─────────────────────────────────────────────────────────────
//  KAAVAL — Voice Sentinel Hook (The Ears)
//  Web Speech API wrapper for real-time speech-to-text capture.
//  Graceful degradation when mic is denied or API unavailable.
// ─────────────────────────────────────────────────────────────

'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

// ─── SpeechRecognition type augmentation for webkit ─────────

interface SpeechRecognitionEvent {
    results: SpeechRecognitionResultList;
    resultIndex: number;
}

interface SpeechRecognitionErrorEvent {
    error: string;
    message?: string;
}

interface SpeechRecognitionInstance extends EventTarget {
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    start: () => void;
    stop: () => void;
    abort: () => void;
    onresult: ((event: SpeechRecognitionEvent) => void) | null;
    onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
    onend: (() => void) | null;
    onstart: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
    if (typeof window === 'undefined') return null;

    const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionConstructor;
        webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };

    return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

// ─── Hook Return Type ───────────────────────────────────────

export interface VoiceSentinelState {
    /** Whether the microphone is currently recording. */
    isListening: boolean;
    /** The accumulated transcript from speech recognition. */
    transcript: string;
    /** The in-progress interim transcript (not yet finalized). */
    interimTranscript: string;
    /** Error message if speech recognition fails. */
    error: string | null;
    /** Whether the browser supports the Web Speech API. */
    isSupported: boolean;
    /** Start listening for speech input. */
    startListening: () => void;
    /** Stop listening and finalize the transcript. */
    stopListening: () => void;
    /** Clear the current transcript and error state. */
    resetTranscript: () => void;
}

// ─── Hook Implementation ────────────────────────────────────

export function useVoiceSentinel(): VoiceSentinelState {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [interimTranscript, setInterimTranscript] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isSupported, setIsSupported] = useState(false);

    const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
    const finalTranscriptRef = useRef('');

    // Check support on mount
    useEffect(() => {
        setIsSupported(getSpeechRecognition() !== null);
    }, []);

    const startListening = useCallback(() => {
        const SpeechRecognitionClass = getSpeechRecognition();

        if (!SpeechRecognitionClass) {
            setError('Speech recognition is not supported in this browser. Please use Chrome or Edge, or type your message manually.');
            return;
        }

        // Cleanup any existing instance
        if (recognitionRef.current) {
            try {
                recognitionRef.current.abort();
            } catch {
                // Ignore abort errors
            }
        }

        setError(null);
        finalTranscriptRef.current = '';
        setTranscript('');
        setInterimTranscript('');

        const recognition = new SpeechRecognitionClass();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-IN'; // English (India) for Mumbai context

        recognition.onstart = () => {
            setIsListening(true);
            console.info('[KAAVAL Voice] 🎙️ Listening...');
        };

        recognition.onresult = (event: SpeechRecognitionEvent) => {
            let finalText = '';
            let interimText = '';

            for (let i = 0; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    finalText += result[0].transcript;
                } else {
                    interimText += result[0].transcript;
                }
            }

            if (finalText) {
                finalTranscriptRef.current = finalText;
                setTranscript(finalText);
            }
            setInterimTranscript(interimText);
        };

        recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
            const errorMessages: Record<string, string> = {
                'not-allowed': '🎤 Microphone permission denied. Please enable it in browser settings, or type your message below.',
                'no-speech': 'No speech detected. Please try again or type your message.',
                'audio-capture': 'No microphone found. Please connect a microphone or type your message.',
                'network': 'Network error during speech recognition. Please check your connection.',
                'aborted': '', // Intentional abort, no error to show
            };

            const message = errorMessages[event.error] ?? `Speech recognition error: ${event.error}`;
            if (message) {
                setError(message);
                console.warn(`[KAAVAL Voice] Error: ${event.error}`);
            }
            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);
            setInterimTranscript('');
            // Ensure final transcript is captured
            if (finalTranscriptRef.current) {
                setTranscript(finalTranscriptRef.current);
            }
            console.info('[KAAVAL Voice] 🔇 Stopped listening.');
        };

        recognitionRef.current = recognition;

        try {
            recognition.start();
        } catch (err) {
            const msg = err instanceof Error ? err.message : 'Failed to start speech recognition';
            setError(msg);
            setIsListening(false);
        }
    }, []);

    const stopListening = useCallback(() => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.stop();
            } catch {
                // Ignore stop errors
            }
        }
        setIsListening(false);
    }, []);

    const resetTranscript = useCallback(() => {
        setTranscript('');
        setInterimTranscript('');
        setError(null);
        finalTranscriptRef.current = '';
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (recognitionRef.current) {
                try {
                    recognitionRef.current.abort();
                } catch {
                    // Ignore
                }
            }
        };
    }, []);

    return {
        isListening,
        transcript,
        interimTranscript,
        error,
        isSupported,
        startListening,
        stopListening,
        resetTranscript,
    };
}
