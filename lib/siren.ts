// ─────────────────────────────────────────────────────────────
//  KAAVAL — Emergency Siren (Web Audio API)
//  Frequency-sweeping oscillator that sounds like an emergency alarm.
//  No external audio files needed — runs entirely in-browser.
// ─────────────────────────────────────────────────────────────

let audioCtx: AudioContext | null = null;
let oscillator: OscillatorNode | null = null;
let gainNode: GainNode | null = null;
let sweepInterval: ReturnType<typeof setInterval> | null = null;

/**
 * Start the emergency siren. Creates an oscillating tone that sweeps
 * between 600Hz and 1200Hz, mimicking a standard emergency alarm.
 */
export function startSiren(): void {
    if (typeof window === 'undefined') return;
    if (oscillator) return; // Already playing

    audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    oscillator = audioCtx.createOscillator();
    gainNode = audioCtx.createGain();

    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.35, audioCtx.currentTime);

    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();

    // Sweep frequency between 600Hz → 1200Hz in a loop
    let rising = true;
    sweepInterval = setInterval(() => {
        if (!oscillator || !audioCtx) return;
        const target = rising ? 1200 : 600;
        oscillator.frequency.exponentialRampToValueAtTime(target, audioCtx.currentTime + 0.5);
        rising = !rising;
    }, 500);
}

/**
 * Stop the emergency siren and clean up all audio nodes.
 */
export function stopSiren(): void {
    if (sweepInterval) {
        clearInterval(sweepInterval);
        sweepInterval = null;
    }
    if (oscillator) {
        try { oscillator.stop(); } catch { /* already stopped */ }
        oscillator.disconnect();
        oscillator = null;
    }
    if (gainNode) {
        gainNode.disconnect();
        gainNode = null;
    }
    if (audioCtx) {
        audioCtx.close();
        audioCtx = null;
    }
}
