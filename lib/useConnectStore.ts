// ─────────────────────────────────────────────────────────────
//  KAAVAL — Connect Store (Phase 9)
//  Dedicated Zustand store for the institutional community module.
//  Persisted independently in IndexedDB via localforage.
// ─────────────────────────────────────────────────────────────

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { localforageStorage } from './storage';
import type {
    ConnectCommunity,
    ConnectUserRole,
    IncidentReport,
    ReportStatus,
} from './types';

// ─────────────────────────────────────────────────────────────
//  Pre-seeded Mumbai Colleges
// ─────────────────────────────────────────────────────────────

export const MUMBAI_COLLEGES: ConnectCommunity[] = [
    { id: 'hr-college', name: 'H.R. College of Commerce & Economics', shortName: 'H.R. College', memberCount: 1240, logoEmoji: '🏛️' },
    { id: 'iit-bombay', name: 'Indian Institute of Technology Bombay', shortName: 'IIT Bombay', memberCount: 3850, logoEmoji: '🔬' },
    { id: 'nmims', name: 'NMIMS University', shortName: 'NMIMS', memberCount: 2100, logoEmoji: '📚' },
    { id: 'jai-hind', name: 'Jai Hind College', shortName: 'Jai Hind College', memberCount: 980, logoEmoji: '🎓' },
    { id: 'kj-somaiya', name: 'KJ Somaiya College of Engineering', shortName: 'KJ Somaiya', memberCount: 1560, logoEmoji: '⚙️' },
];

// ─────────────────────────────────────────────────────────────
//  Seed Incident Reports (Demo Data)
// ─────────────────────────────────────────────────────────────

const SEED_REPORTS: Record<string, IncidentReport[]> = {
    'hr-college': [
        {
            id: 'rpt-hr-1',
            timestamp: '2026-03-02T14:30:00+05:30',
            communityId: 'hr-college',
            authorName: 'Ananya Mehta',
            userRole: 'Student',
            incidentDescription: 'Suspicious person loitering near the west gate after 6 PM. He was asking students for personal details. Security was notified but he left before they arrived.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Pending Review',
        },
        {
            id: 'rpt-hr-2',
            timestamp: '2026-03-01T09:15:00+05:30',
            communityId: 'hr-college',
            authorName: 'Prof. Deshmukh',
            userRole: 'Faculty/Admin',
            incidentDescription: 'Verbal harassment reported in the canteen area. Two senior students were intimidating a first-year student. The matter has been escalated to the disciplinary committee.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Addressed',
        },
    ],
    'iit-bombay': [
        {
            id: 'rpt-iit-1',
            timestamp: '2026-03-02T22:00:00+05:30',
            communityId: 'iit-bombay',
            authorName: 'Rohan Kulkarni',
            userRole: 'Student',
            incidentDescription: 'Broken streetlight on the path between Hostel 4 and the Main Gate. The area is very dark after 9 PM, creating a safety hazard for students walking alone.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Pending Review',
        },
        {
            id: 'rpt-iit-2',
            timestamp: '2026-02-28T16:45:00+05:30',
            communityId: 'iit-bombay',
            authorName: 'Anti-Ragging Committee',
            userRole: 'Anti-Ragging Cell',
            incidentDescription: 'Awareness session conducted in all hostels. Students are reminded that ragging in any form is a criminal offense under UGC regulations. Report confidentially via this platform.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Addressed',
        },
    ],
    'nmims': [
        {
            id: 'rpt-nmims-1',
            timestamp: '2026-03-03T11:20:00+05:30',
            communityId: 'nmims',
            authorName: 'Priya Sharma',
            userRole: 'Student',
            incidentDescription: 'Auto-rickshaw driver near Vile Parle station refused to go by meter and was aggressive when confronted. Vehicle number noted: MH-02-XX-1234.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Pending Review',
        },
    ],
    'jai-hind': [
        {
            id: 'rpt-jh-1',
            timestamp: '2026-03-02T08:30:00+05:30',
            communityId: 'jai-hind',
            authorName: 'Vikram Patel',
            userRole: 'Student',
            incidentDescription: 'Unverified person entered campus claiming to be from an NGO and collected student contact details. No ID was checked at the gate. Alerting everyone to be cautious.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Pending Review',
        },
    ],
    'kj-somaiya': [
        {
            id: 'rpt-kjs-1',
            timestamp: '2026-03-01T19:00:00+05:30',
            communityId: 'kj-somaiya',
            authorName: 'Dr. Iyer',
            userRole: 'Faculty/Admin',
            incidentDescription: 'Fire safety equipment on the 3rd floor of Block B found expired during routine inspection. Replacement has been requested. Students should avoid using the stairwell C in emergencies until resolved.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Addressed',
        },
        {
            id: 'rpt-kjs-2',
            timestamp: '2026-03-02T20:15:00+05:30',
            communityId: 'kj-somaiya',
            authorName: 'Sneha Desai',
            userRole: 'Student',
            incidentDescription: 'A group of individuals on motorcycles were seen following female students near the Vidyavihar station exit around 8 PM. Multiple witnesses present.',
            mediaUrl: null,
            mediaFileName: null,
            status: 'Pending Review',
        },
    ],
};

// ─────────────────────────────────────────────────────────────
//  Store Interface
// ─────────────────────────────────────────────────────────────

const generateId = (): string => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
    return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
};

interface ConnectState {
    // State
    joinedCommunities: string[];
    activeCommunityId: string | null;
    reports: Record<string, IncidentReport[]>;
    userRole: ConnectUserRole;

    // Actions
    joinCommunity: (id: string) => void;
    leaveCommunity: (id: string) => void;
    setActiveCommunity: (id: string | null) => void;
    addReport: (communityId: string, report: Omit<IncidentReport, 'id' | 'timestamp' | 'communityId' | 'status'>) => void;
    updateReportStatus: (communityId: string, reportId: string, status: ReportStatus) => void;
    setUserRole: (role: ConnectUserRole) => void;
}

// ─────────────────────────────────────────────────────────────
//  Store Definition
// ─────────────────────────────────────────────────────────────

export const useConnectStore = create<ConnectState>()(
    persist(
        (set) => ({
            // Initial state
            joinedCommunities: [],
            activeCommunityId: null,
            reports: { ...SEED_REPORTS },
            userRole: 'Student',

            joinCommunity: (id: string) => {
                set((state) => ({
                    joinedCommunities: state.joinedCommunities.includes(id)
                        ? state.joinedCommunities
                        : [...state.joinedCommunities, id],
                }));
            },

            leaveCommunity: (id: string) => {
                set((state) => ({
                    joinedCommunities: state.joinedCommunities.filter((c) => c !== id),
                    activeCommunityId: state.activeCommunityId === id ? null : state.activeCommunityId,
                }));
            },

            setActiveCommunity: (id: string | null) => {
                set({ activeCommunityId: id });
            },

            addReport: (communityId, reportData) => {
                const newReport: IncidentReport = {
                    id: generateId(),
                    timestamp: new Date().toISOString(),
                    communityId,
                    ...reportData,
                    status: 'Pending Review',
                };

                set((state) => ({
                    reports: {
                        ...state.reports,
                        [communityId]: [...(state.reports[communityId] || []), newReport],
                    },
                }));

                console.info(`[KAAVAL Connect] ✅ Report ${newReport.id} posted to ${communityId}`);
            },

            updateReportStatus: (communityId, reportId, status) => {
                set((state) => ({
                    reports: {
                        ...state.reports,
                        [communityId]: (state.reports[communityId] || []).map((r) =>
                            r.id === reportId ? { ...r, status } : r
                        ),
                    },
                }));
            },

            setUserRole: (role: ConnectUserRole) => {
                set({ userRole: role });
            },
        }),
        {
            name: 'kaaval-connect',
            storage: createJSONStorage(() => localforageStorage),
            partialize: (state) => ({
                joinedCommunities: state.joinedCommunities,
                reports: state.reports,
                userRole: state.userRole,
            }),
        }
    )
);
