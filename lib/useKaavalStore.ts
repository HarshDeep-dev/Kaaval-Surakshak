// ─────────────────────────────────────────────────────────────
//  KAAVAL — Centralized Zustand Store
//  Global state management with automatic IndexedDB persistence.
//
//  Architecture:
//  ┌────────────┐    persist     ┌──────────────┐
//  │  Zustand   │ ◄──────────►  │  IndexedDB   │
//  │   Store    │  (localforage) │ (kaaval-vault)│
//  └────────────┘               └──────────────┘
// ─────────────────────────────────────────────────────────────

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { localforageStorage } from './storage';
import { getCurrentLocation } from './geolocation';
import { startSiren, stopSiren } from './siren';
import type {
    UserProfile,
    SOSEvent,
    SOSEventType,
    SOSTier,
    SOSDispatchResult,
    PeerNode,
    EmergencyContact,
    EscalationAlert,
    GeoLocation,
    SentinelResponse,
    ActiveSOS,
    RouteInfo,
} from './types';

// ─────────────────────────────────────────────────────────────
//  Store Interface
// ─────────────────────────────────────────────────────────────

interface KaavalState {
    // ── State Slices ──
    userProfile: UserProfile;
    isOffline: boolean;
    sosQueue: SOSEvent[];
    peerMeshCache: PeerNode[];
    lastSOSResult: SOSDispatchResult | null;

    // ── Sentinel AI State ──
    sentinelResult: SentinelResponse | null;
    isAnalyzing: boolean;
    sentinelError: string | null;

    // ── Shield Mesh State ──
    userLocation: GeoLocation | null;
    activeVictims: ActiveSOS[];
    routeInfo: RouteInfo | null;

    // ── Escalation Engine State (Phase 8) ──
    escalationTier: SOSTier | null;
    sirenActive: boolean;
    mockAlerts: EscalationAlert[];
    audioRecording: boolean;

    // ── Auth State ──
    isAuthenticated: boolean;
    currentUsername: string | null;

    // ── UI State (Phase 8) ──
    sidebarOpen: boolean;

    // ── Profile Actions ──
    updateProfile: (partial: Partial<Omit<UserProfile, 'id' | 'emergencyContacts'>>) => void;
    addEmergencyContact: (contact: Omit<EmergencyContact, 'id'>) => void;
    removeEmergencyContact: (contactId: string) => void;

    // ── Network Actions ──
    setOffline: (offline: boolean) => void;

    // ── SOS Actions ──
    triggerSOS: (type: SOSEventType, tier?: SOSTier) => Promise<SOSDispatchResult>;
    flushSOSQueue: () => Promise<void>;
    syncOfflineData: () => Promise<void>;
    clearSOSResult: () => void;

    // ── Escalation Engine Actions (Phase 8) ──
    triggerEscalation: (tier: SOSTier) => Promise<void>;
    activateSiren: () => void;
    deactivateSiren: () => void;
    addMockAlert: (alert: EscalationAlert) => void;
    clearMockAlerts: () => void;
    startAudioRecording: () => void;

    // ── UI Actions (Phase 8) ──
    openSidebar: () => void;
    closeSidebar: () => void;

    // ── Sentinel Actions ──
    analyzeThreat: (transcript: string) => Promise<void>;
    clearSentinel: () => void;

    // ── Shield Mesh Actions ──
    setUserLocation: (location: GeoLocation) => void;
    addActiveVictim: (victim: ActiveSOS) => void;
    removeActiveVictim: (id: string) => void;
    clearActiveVictims: () => void;
    setRouteInfo: (info: RouteInfo | null) => void;

    // ── Mesh Actions ──
    updatePeerMesh: (peers: PeerNode[]) => void;

    // ── Auth Actions ──
    setAuthenticated: (auth: boolean, username?: string) => void;
}

// ─────────────────────────────────────────────────────────────
//  Default State
// ─────────────────────────────────────────────────────────────

const generateId = (): string => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    // Fallback for older environments
    return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
};

const DEFAULT_PROFILE: UserProfile = {
    id: '', // Will be initialized on first hydration
    name: '',
    college: '',
    phone: '',
    emergencyContacts: [],
};

/** Pre-seeded simulated peers for offline radar demo. */
const SEED_PEERS: PeerNode[] = [
    { id: 'peer-1', name: 'Arjun K.', distance: 45, status: 'NEARBY' },
    { id: 'peer-2', name: 'Priya S.', distance: 120, status: 'CONNECTED' },
    { id: 'peer-3', name: 'Rahul M.', distance: 300, status: 'NEARBY' },
    { id: 'peer-4', name: 'Sneha D.', distance: 780, status: 'OUT_OF_RANGE' },
    { id: 'peer-5', name: 'Vikram P.', distance: 210, status: 'CONNECTED' },
];

// ─────────────────────────────────────────────────────────────
//  Helpers
// ─────────────────────────────────────────────────────────────

/** Trigger device vibration pattern for SOS alert. No-op if unavailable. */
function triggerHapticSOS(): void {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        // Pattern: buzz-pause-buzz-pause-long buzz
        navigator.vibrate([200, 100, 200, 100, 500]);
    }
}

/** Simulate a cloud API call to broadcast an SOS event. */
async function simulateCloudBroadcast(event: SOSEvent): Promise<boolean> {
    return new Promise((resolve) => {
        // Simulate 800ms network latency
        setTimeout(() => {
            // 95% success rate simulation
            const success = Math.random() > 0.05;
            if (success) {
                console.info(`[KAAVAL Cloud] ✅ SOS ${event.id} broadcasted successfully.`);
            } else {
                console.warn(`[KAAVAL Cloud] ❌ SOS ${event.id} broadcast failed — will retry.`);
            }
            resolve(success);
        }, 800);
    });
}

// ─────────────────────────────────────────────────────────────
//  Store Definition
// ─────────────────────────────────────────────────────────────

export const useKaavalStore = create<KaavalState>()(
    persist(
        (set, get) => ({
            // ── Initial State ──
            userProfile: { ...DEFAULT_PROFILE, id: generateId() },
            isOffline: false, // Will be corrected by useNetworkStatus hook on mount
            sosQueue: [],
            peerMeshCache: [...SEED_PEERS],
            lastSOSResult: null,

            // ── Sentinel AI State ──
            sentinelResult: null,
            isAnalyzing: false,
            sentinelError: null,

            // ── Shield Mesh State ──
            userLocation: null,
            activeVictims: [],
            routeInfo: null,

            // ── Escalation Engine State (Phase 8) ──
            escalationTier: null,
            sirenActive: false,
            mockAlerts: [],
            audioRecording: false,

            // ── Auth State ──
            isAuthenticated: false,
            currentUsername: null,

            // ── UI State (Phase 8) ──
            sidebarOpen: false,

            // ──────────────────────────────────────────────────────
            //  Profile Actions
            // ──────────────────────────────────────────────────────

            updateProfile: (partial) => {
                set((state) => ({
                    userProfile: { ...state.userProfile, ...partial },
                }));
            },

            addEmergencyContact: (contactData) => {
                const newContact: EmergencyContact = {
                    id: generateId(),
                    ...contactData,
                };
                set((state) => ({
                    userProfile: {
                        ...state.userProfile,
                        emergencyContacts: [...state.userProfile.emergencyContacts, newContact],
                    },
                }));
            },

            removeEmergencyContact: (contactId) => {
                set((state) => ({
                    userProfile: {
                        ...state.userProfile,
                        emergencyContacts: state.userProfile.emergencyContacts.filter(
                            (c) => c.id !== contactId
                        ),
                    },
                }));
            },

            // ──────────────────────────────────────────────────────
            //  Network Actions
            // ──────────────────────────────────────────────────────

            setOffline: (offline) => {
                set({ isOffline: offline });
            },

            // ──────────────────────────────────────────────────────
            //  SOS Dispatcher — The Core Engine
            // ──────────────────────────────────────────────────────

            triggerSOS: async (type: SOSEventType, tier: SOSTier = 'SOFT_ALERT'): Promise<SOSDispatchResult> => {
                const id = generateId();
                const timestamp = Date.now();

                // 1. Grab location (3s timeout, graceful fallback)
                let location: GeoLocation;
                try {
                    location = await getCurrentLocation(3000);
                } catch {
                    location = { latitude: 19.076, longitude: 72.8777 };
                }

                const { isOffline } = get();

                // 2. OFFLINE path — queue locally + haptic alert
                if (isOffline) {
                    const event: SOSEvent = {
                        id,
                        timestamp,
                        location,
                        type,
                        tier,
                        status: 'QUEUED',
                        retryCount: 0,
                    };

                    set((state) => ({
                        sosQueue: [...state.sosQueue, event],
                        lastSOSResult: {
                            success: true,
                            event,
                            message: '🔴 SOS queued offline — will auto-send when connected.',
                        },
                    }));

                    triggerHapticSOS();

                    return {
                        success: true,
                        event,
                        message: '🔴 SOS queued offline — will auto-send when connected.',
                    };
                }

                // 3. ONLINE path — broadcast to cloud
                const event: SOSEvent = {
                    id,
                    timestamp,
                    location,
                    type,
                    tier,
                    status: 'SENDING',
                    retryCount: 0,
                };

                // Optimistic UI update
                set({ lastSOSResult: { success: true, event, message: '📡 Sending alert...' } });

                const cloudSuccess = await simulateCloudBroadcast(event);

                if (cloudSuccess) {
                    const sentEvent: SOSEvent = { ...event, status: 'SENT' };
                    const result: SOSDispatchResult = {
                        success: true,
                        event: sentEvent,
                        message: '✅ Alert Broadcasted — help is on the way.',
                    };
                    set({ lastSOSResult: result });
                    return result;
                }

                // Cloud failed — fall back to queue
                const failedEvent: SOSEvent = { ...event, status: 'QUEUED', retryCount: 1 };
                set((state) => ({
                    sosQueue: [...state.sosQueue, failedEvent],
                    lastSOSResult: {
                        success: false,
                        event: failedEvent,
                        message: '⚠️ Broadcast failed — queued for retry.',
                    },
                }));

                triggerHapticSOS();

                return {
                    success: false,
                    event: failedEvent,
                    message: '⚠️ Broadcast failed — queued for retry.',
                };
            },

            // ──────────────────────────────────────────────────────
            //  Queue Flush — Triggered on reconnect
            // ──────────────────────────────────────────────────────

            flushSOSQueue: async () => {
                const { sosQueue } = get();
                if (sosQueue.length === 0) return;

                console.info(`[KAAVAL Sync] Flushing ${sosQueue.length} queued SOS events...`);

                const remainingEvents: SOSEvent[] = [];

                for (const event of sosQueue) {
                    const updatedEvent: SOSEvent = { ...event, status: 'SENDING' };
                    const success = await simulateCloudBroadcast(updatedEvent);

                    if (!success) {
                        remainingEvents.push({
                            ...event,
                            retryCount: event.retryCount + 1,
                            status: event.retryCount >= 2 ? 'FAILED' : 'QUEUED',
                        });
                    } else {
                        console.info(`[KAAVAL Sync] ✅ Flushed SOS ${event.id}`);
                    }
                }

                set({ sosQueue: remainingEvents });

                if (remainingEvents.length === 0) {
                    console.info('[KAAVAL Sync] ✅ All queued SOS events flushed successfully.');
                } else {
                    console.warn(
                        `[KAAVAL Sync] ⚠️ ${remainingEvents.length} events remain in queue after flush.`
                    );
                }
            },

            clearSOSResult: () => {
                set({ lastSOSResult: null });
            },

            // ──────────────────────────────────────────────────────
            //  Escalation Engine (Phase 8)
            // ──────────────────────────────────────────────────────

            triggerEscalation: async (tier: SOSTier) => {
                set({ escalationTier: tier });

                const { triggerSOS: dispatch, peerMeshCache } = get();

                // Dispatch SOS through existing pipeline with tier tag
                await dispatch('PANIC', tier);

                // Tier-specific side effects
                if (tier === 'HIGH_ALERT') {
                    get().activateSiren();
                }

                if (tier === 'CRITICAL_SOS') {
                    get().activateSiren();
                    get().startAudioRecording();
                }

                // Spawn mock incoming-help alerts for Tier 2 & 3
                if (tier !== 'SOFT_ALERT') {
                    const nearbyPeers = peerMeshCache.filter((p) => p.distance <= 300);
                    nearbyPeers.forEach((peer, i) => {
                        setTimeout(() => {
                            const mockDist = Math.max(50, peer.distance - 30 * (i + 1));
                            get().addMockAlert({
                                id: generateId(),
                                peerName: peer.name || `Peer ${peer.id}`,
                                distance: mockDist,
                                message: `Peer ${peer.name || peer.id} is ${mockDist}m away and moving toward you.`,
                                timestamp: Date.now(),
                            });
                        }, 2000 + i * 3000); // Stagger alerts
                    });
                }

                // Auto-clear escalation after 30s
                setTimeout(() => {
                    set({ escalationTier: null });
                }, 30000);
            },

            activateSiren: () => {
                startSiren();
                set({ sirenActive: true });
            },

            deactivateSiren: () => {
                stopSiren();
                set({ sirenActive: false });
            },

            addMockAlert: (alert: EscalationAlert) => {
                set((state) => ({
                    mockAlerts: [...state.mockAlerts, alert],
                }));
            },

            clearMockAlerts: () => {
                set({ mockAlerts: [] });
            },

            startAudioRecording: () => {
                set({ audioRecording: true });
                console.info('[KAAVAL] 🎙️ Recording 10s of high-quality audio...');
                // Simulated 10s recording
                setTimeout(() => {
                    set({ audioRecording: false });
                    console.info('[KAAVAL] ✅ Audio recording saved (simulated).');
                }, 10000);
            },

            // ──────────────────────────────────────────────────────
            //  UI Actions (Phase 8)
            // ──────────────────────────────────────────────────────

            openSidebar: () => {
                set({ sidebarOpen: true });
            },

            closeSidebar: () => {
                set({ sidebarOpen: false });
            },

            // ──────────────────────────────────────────────────────
            //  Sentinel AI — Threat Analysis Engine
            // ──────────────────────────────────────────────────────

            analyzeThreat: async (transcript: string) => {
                set({ isAnalyzing: true, sentinelError: null, sentinelResult: null });

                try {
                    const response = await fetch('/api/sentinel', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ transcript }),
                    });

                    if (!response.ok) {
                        throw new Error(`Sentinel API returned ${response.status}`);
                    }

                    const result: SentinelResponse = await response.json();
                    set({ sentinelResult: result, isAnalyzing: false });

                    // AUTO-DISPATCH SOS on CRITICAL threat
                    if (result.threatLevel === 'CRITICAL') {
                        console.warn('[KAAVAL Sentinel] 🚨 CRITICAL threat — auto-dispatching SOS.');
                        await get().triggerSOS('PANIC');
                    }
                } catch (error) {
                    const message = error instanceof Error ? error.message : 'AI analysis failed';
                    console.error('[KAAVAL Sentinel] Error:', message);
                    set({
                        isAnalyzing: false,
                        sentinelError: message,
                        sentinelResult: null,
                    });

                    // FALLBACK: If AI fails entirely, trigger standard SOS
                    console.warn('[KAAVAL Sentinel] ⚠️ AI failed — falling back to standard SOS.');
                    await get().triggerSOS('PANIC');
                }
            },

            clearSentinel: () => {
                set({ sentinelResult: null, sentinelError: null, isAnalyzing: false });
            },

            // ──────────────────────────────────────────────────────
            //  Shield Mesh Actions
            // ──────────────────────────────────────────────────────

            setUserLocation: (location) => {
                set({ userLocation: location });
            },

            addActiveVictim: (victim) => {
                set((state) => {
                    // Avoid duplicates by ID
                    const exists = state.activeVictims.some((v) => v.id === victim.id);
                    if (exists) return state;
                    return { activeVictims: [...state.activeVictims, victim] };
                });
            },

            removeActiveVictim: (id) => {
                set((state) => ({
                    activeVictims: state.activeVictims.filter((v) => v.id !== id),
                }));
            },

            clearActiveVictims: () => {
                set({ activeVictims: [], routeInfo: null });
            },

            setRouteInfo: (info) => {
                set({ routeInfo: info });
            },

            // ──────────────────────────────────────────────────────
            //  Offline → Online Sync
            // ──────────────────────────────────────────────────────

            syncOfflineData: async () => {
                const { sosQueue } = get();
                if (sosQueue.length === 0) return;

                console.info(`[KAAVAL Sync] 📤 Syncing ${sosQueue.length} queued events to Supabase...`);

                // Dynamic import to avoid pulling Supabase into the initial bundle
                const { getSupabaseClient } = await import('./supabase');
                const supabase = getSupabaseClient();

                if (!supabase) {
                    console.warn('[KAAVAL Sync] Supabase not configured — skipping cloud sync.');
                    return;
                }

                const synced: string[] = [];

                for (const event of sosQueue) {
                    try {
                        const { error } = await supabase.from('sos_logs').insert({
                            sos_type: event.type,
                            threat_level: 'CRITICAL',
                            location_lat: event.location.latitude,
                            location_lng: event.location.longitude,
                            timestamp: new Date(event.timestamp).toISOString(),
                        });

                        if (error) {
                            console.warn(`[KAAVAL Sync] Failed to sync event ${event.id}:`, error.message);
                        } else {
                            synced.push(event.id);
                        }
                    } catch (err) {
                        console.warn(`[KAAVAL Sync] Network error syncing ${event.id}:`, err);
                    }
                }

                if (synced.length > 0) {
                    set((state) => ({
                        sosQueue: state.sosQueue.filter((e) => !synced.includes(e.id)),
                    }));
                    console.info(`[KAAVAL Sync] ✅ ${synced.length}/${sosQueue.length} events synced to cloud.`);
                }
            },

            // ──────────────────────────────────────────────────────
            //  Mesh Actions
            // ──────────────────────────────────────────────────────

            updatePeerMesh: (peers) => {
                set({ peerMeshCache: peers });
            },

            // ──────────────────────────────────────────────────────
            //  Auth Actions
            // ──────────────────────────────────────────────────────

            setAuthenticated: (auth, username) => {
                set({ isAuthenticated: auth, currentUsername: username ?? null });
            },
        }),

        // ────────────────────────────────────────────────────────
        //  Persist Configuration
        // ────────────────────────────────────────────────────────
        {
            name: 'kaaval-persist',
            storage: createJSONStorage(() => localforageStorage),

            /**
             * Only persist durable state. Exclude runtime-only values:
             * - `isOffline` is derived from live network listeners
             * - `lastSOSResult` is ephemeral UI feedback
             */
            partialize: (state) => ({
                userProfile: state.userProfile,
                sosQueue: state.sosQueue,
                peerMeshCache: state.peerMeshCache,
                // Sentinel + Shield Mesh state excluded — ephemeral, runtime-only
            }),

            /**
             * Called when hydration from IndexedDB completes.
             * Ensures `isOffline` reflects the actual navigator state.
             */
            onRehydrateStorage: () => {
                return (state, error) => {
                    if (error) {
                        console.error('[KAAVAL Store] Hydration from IndexedDB failed:', error);
                    }
                    if (state) {
                        // Correct network status after hydration
                        state.setOffline(
                            typeof navigator !== 'undefined' ? !navigator.onLine : false
                        );
                        console.info('[KAAVAL Store] ✅ State hydrated from IndexedDB.');
                    }
                };
            },
        }
    )
);
