// ─────────────────────────────────────────────────────────────
//  KAAVAL — Core Type Definitions
//  All domain types for the offline-first data layer.
// ─────────────────────────────────────────────────────────────

/** A single emergency contact entry in the user's safety circle. */
export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relationship: string;
}

/** The user's persistent profile stored in IndexedDB. */
export interface UserProfile {
  id: string;
  name: string;
  college: string;
  phone: string;
  emergencyContacts: EmergencyContact[];
}

/** Geolocation coordinates with optional accuracy. */
export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
}

/** The category of an SOS distress signal. */
export type SOSEventType = 'PANIC' | 'MEDICAL' | 'ACCIDENT' | 'HARASSMENT';

/** Escalation tier for multi-level SOS. */
export type SOSTier = 'SOFT_ALERT' | 'HIGH_ALERT' | 'CRITICAL_SOS';

/** Lifecycle status of a queued SOS event. */
export type SOSEventStatus = 'QUEUED' | 'SENDING' | 'SENT' | 'FAILED';

/** A single SOS distress event, queued locally or sent to the cloud. */
export interface SOSEvent {
  id: string;
  timestamp: number;
  location: GeoLocation;
  type: SOSEventType;
  tier: SOSTier;
  status: SOSEventStatus;
  retryCount: number;
}

/** Peer connectivity status in the mesh radar. */
export type PeerStatus = 'NEARBY' | 'CONNECTED' | 'OUT_OF_RANGE';

/** A node in the peer mesh network (simulated nearby device). */
export interface PeerNode {
  id: string;
  name?: string;
  distance: number; // meters
  status: PeerStatus;
}

// ─────────────────────────────────────────────────────────────
//  Store Shape — used by the Zustand store definition
// ─────────────────────────────────────────────────────────────

/** Result of the SOS dispatch — returned to the UI for feedback. */
export interface SOSDispatchResult {
  success: boolean;
  event: SOSEvent;
  message: string;
}

// ─────────────────────────────────────────────────────────────
//  Phase 3 — Sentinel AI Types
// ─────────────────────────────────────────────────────────────

/** AI-assessed threat severity level. */
export type ThreatLevel = 'SAFE' | 'ELEVATED' | 'CRITICAL';

/** Structured response from the Sentinel AI triage API. */
export interface SentinelResponse {
  threatLevel: ThreatLevel;
  category: string;
  actionPlan: string[];
  confidenceScore: number;
}

// ─────────────────────────────────────────────────────────────
//  Phase 4 — Shield Mesh (Live Map) Types
// ─────────────────────────────────────────────────────────────

/** An active SOS broadcast received from a peer on the mesh network. */
export interface ActiveSOS {
  id: string;
  userId: string;
  userName?: string;
  location: GeoLocation;
  threatLevel: ThreatLevel;
  timestamp: number;
  type: SOSEventType;
}

/** Route info calculated by leaflet-routing-machine. */
export interface RouteInfo {
  distance: string;  // e.g., "1.2 km"
  eta: string;       // e.g., "14 min"
}

// ─────────────────────────────────────────────────────────────
//  Phase 8 — Escalation Engine Types
// ─────────────────────────────────────────────────────────────

/** A simulated incoming-help alert for the mock ticker. */
export interface EscalationAlert {
  id: string;
  peerName: string;
  distance: number;           // meters
  message: string;
  timestamp: number;
}

// ─────────────────────────────────────────────────────────────
//  Phase 9 — Connect Institutional Network Types
// ─────────────────────────────────────────────────────────────

/** User role within a Connect community. */
export type ConnectUserRole = 'Student' | 'Faculty/Admin' | 'Anti-Ragging Cell';

/** Lifecycle status of an incident report. */
export type ReportStatus = 'Pending Review' | 'Addressed';

/** A college community in the Connect network. */
export interface ConnectCommunity {
  id: string;
  name: string;
  shortName: string;
  memberCount: number;
  logoEmoji: string;
}

/** A structured incident report posted to a community feed. */
export interface IncidentReport {
  id: string;
  timestamp: string;
  communityId: string;
  authorName: string;
  userRole: ConnectUserRole;
  incidentDescription: string;
  mediaUrl: string | null;
  mediaFileName: string | null;
  status: ReportStatus;
}
