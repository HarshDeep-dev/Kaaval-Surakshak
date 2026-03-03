// ─────────────────────────────────────────────────────────────
//  KAAVAL — Peer Mesh Hook (Supabase Realtime PubSub)
//  Broadcasts SOS events and subscribes to incoming peer alerts
//  on the `college_mesh_hr` channel.
// ─────────────────────────────────────────────────────────────

'use client';

import { useEffect, useCallback, useRef } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import { useKaavalStore } from '@/lib/useKaavalStore';
import type { GeoLocation, ThreatLevel, SOSEventType } from '@/lib/types';
import type { RealtimeChannel } from '@supabase/supabase-js';

const CHANNEL_NAME = 'college_mesh_hr';

/** Payload shape for SOS broadcast messages. */
interface SOSBroadcastPayload {
    id: string;
    userId: string;
    userName?: string;
    location: GeoLocation;
    threatLevel: ThreatLevel;
    timestamp: number;
    type: SOSEventType;
}

export interface PeerMeshState {
    broadcastSOS: (location: GeoLocation, threatLevel: ThreatLevel, type?: SOSEventType) => void;
    isConnected: boolean;
}

/**
 * Subscribes to the Supabase Realtime channel for SOS broadcasts.
 * When an SOS is received from a peer, it's stored as an activeVictim
 * in the Zustand store, which triggers the map to show a marker + route.
 */
export function usePeerMesh(): PeerMeshState {
    const addActiveVictim = useKaavalStore((s) => s.addActiveVictim);
    const userProfile = useKaavalStore((s) => s.userProfile);
    const channelRef = useRef<RealtimeChannel | null>(null);
    const isConnectedRef = useRef(false);

    useEffect(() => {
        const supabase = getSupabaseClient();
        if (!supabase) {
            console.warn('[KAAVAL Mesh] Supabase not configured — running in local-only mode.');
            return;
        }

        const channel = supabase.channel(CHANNEL_NAME, {
            config: { broadcast: { self: false } }, // Don't receive own broadcasts
        });

        channel
            .on('broadcast', { event: 'sos_alert' }, (payload) => {
                const data = payload.payload as SOSBroadcastPayload;
                console.info(
                    `[KAAVAL Mesh] 🚨 SOS received from ${data.userName ?? data.userId} — ${data.threatLevel}`
                );

                addActiveVictim({
                    id: data.id,
                    userId: data.userId,
                    userName: data.userName,
                    location: data.location,
                    threatLevel: data.threatLevel,
                    timestamp: data.timestamp,
                    type: data.type,
                });
            })
            .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                    isConnectedRef.current = true;
                    console.info('[KAAVAL Mesh] ✅ Connected to college_mesh_hr channel.');
                } else {
                    isConnectedRef.current = false;
                }
            });

        channelRef.current = channel;

        return () => {
            supabase.removeChannel(channel);
            channelRef.current = null;
            isConnectedRef.current = false;
        };
    }, [addActiveVictim]);

    const broadcastSOS = useCallback(
        (location: GeoLocation, threatLevel: ThreatLevel, type: SOSEventType = 'PANIC') => {
            const channel = channelRef.current;
            if (!channel) {
                console.warn('[KAAVAL Mesh] Cannot broadcast — channel not connected.');
                return;
            }

            const payload: SOSBroadcastPayload = {
                id: crypto.randomUUID?.() ?? `${Date.now()}`,
                userId: userProfile.id,
                userName: userProfile.name || undefined,
                location,
                threatLevel,
                timestamp: Date.now(),
                type,
            };

            channel.send({
                type: 'broadcast',
                event: 'sos_alert',
                payload,
            });

            console.info('[KAAVAL Mesh] 📡 SOS broadcasted to mesh network.');
        },
        [userProfile.id, userProfile.name]
    );

    return {
        broadcastSOS,
        isConnected: isConnectedRef.current,
    };
}
