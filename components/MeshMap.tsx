/* ─────────────────────────────────────────────────────────────
   KAAVAL — Shield Mesh Tactical Map Component
   Phase 6: Enhanced with POI auto-filters (Police, Hospital,
   Pharmacy), 300m peer radius, and heading-aware user marker.

   IMPORTANT: Must be dynamically imported with ssr: false.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useEffect, useRef, useMemo, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useKaavalStore } from '@/lib/useKaavalStore';
import { useGeoWatcher } from '@/hooks/useGeoWatcher';
import { usePeerMesh } from '@/hooks/usePeerMesh';
import styles from './MeshMap.module.css';

// ─── Constants ──────────────────────────────────────────────

const MUMBAI_CENTER: [number, number] = [18.932, 72.826];
const DEFAULT_ZOOM = 15;
const PEER_RADIUS_M = 300;

// ─── POI Data (Simulated for offline — Mumbai/Churchgate area) ──

interface POI {
    id: string;
    name: string;
    type: 'police' | 'hospital' | 'pharmacy';
    lat: number;
    lng: number;
    phone: string;
}

const NEARBY_POIS: POI[] = [
    { id: 'p1', name: 'Azad Maidan Police Station', type: 'police', lat: 18.9388, lng: 72.8310, phone: '022-22620826' },
    { id: 'p2', name: 'MRA Marg Police Station', type: 'police', lat: 18.9445, lng: 72.8343, phone: '022-23082230' },
    { id: 'p3', name: 'Cuffe Parade Police Station', type: 'police', lat: 18.9180, lng: 72.8265, phone: '022-22180637' },
    { id: 'h1', name: 'GT Hospital', type: 'hospital', lat: 18.9420, lng: 72.8350, phone: '022-22621986' },
    { id: 'h2', name: 'Bombay Hospital', type: 'hospital', lat: 18.9350, lng: 72.8270, phone: '022-22067676' },
    { id: 'h3', name: 'Sir JJ Hospital', type: 'hospital', lat: 18.9620, lng: 72.8330, phone: '022-23735555' },
    { id: 'm1', name: 'Wellness Forever', type: 'pharmacy', lat: 18.9300, lng: 72.8270, phone: '1800-267-9899' },
    { id: 'm2', name: 'Apollo Pharmacy Churchgate', type: 'pharmacy', lat: 18.9340, lng: 72.8280, phone: '1860-500-0101' },
    { id: 'm3', name: 'MedPlus CST', type: 'pharmacy', lat: 18.9400, lng: 72.8360, phone: '040-67006700' },
];

// ─── Custom Icons ───────────────────────────────────────────

const createUserIcon = () =>
    L.divIcon({
        className: styles.userMarker,
        html: `
      <div class="${styles.radarPulse}"></div>
      <div class="${styles.radarPulse} ${styles.radarPulseDelay}"></div>
      <div class="${styles.userDot}">▲</div>
    `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
    });

const createVictimIcon = () =>
    L.divIcon({
        className: styles.victimMarker,
        html: `
      <div class="${styles.victimPulse}"></div>
      <div class="${styles.victimDot}">🚨</div>
    `,
        iconSize: [44, 44],
        iconAnchor: [22, 22],
    });

const POI_ICONS: Record<POI['type'], L.DivIcon> = {
    police: L.divIcon({
        className: styles.poiMarker,
        html: `<div class="${styles.poiDot}" style="background:rgba(60,130,255,0.9)">🛡️</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    }),
    hospital: L.divIcon({
        className: styles.poiMarker,
        html: `<div class="${styles.poiDot}" style="background:rgba(255,75,75,0.9)">🏥</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    }),
    pharmacy: L.divIcon({
        className: styles.poiMarker,
        html: `<div class="${styles.poiDot}" style="background:rgba(0,200,100,0.9)">💊</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    }),
};

// ─── Utility ────────────────────────────────────────────────

/** Haversine distance in meters between two lat/lng points */
function haversineM(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Route Engine Sub-Component ─────────────────────────────

interface RouteEngineProps {
    from: [number, number];
    to: [number, number];
}

function RouteEngine({ from, to }: RouteEngineProps) {
    const map = useMap();
    const routingControlRef = useRef<L.Routing.Control | null>(null);
    const setRouteInfo = useKaavalStore((s) => s.setRouteInfo);

    useEffect(() => {
        if (!map) return;

        import('leaflet-routing-machine').then(() => {
            if (routingControlRef.current) {
                try { map.removeControl(routingControlRef.current); } catch { /* ignore */ }
            }

            const control = L.Routing.control({
                waypoints: [L.latLng(from[0], from[1]), L.latLng(to[0], to[1])],
                routeWhileDragging: false,
                addWaypoints: false,
                show: false,
                fitSelectedRoutes: true,
                lineOptions: {
                    styles: [
                        { color: '#ff4b4b', weight: 4, opacity: 0.8 },
                        { color: '#ff8888', weight: 8, opacity: 0.3 },
                    ],
                    extendToWaypoints: true,
                    missingRouteTolerance: 100,
                },
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
            } as any);

            control.on('routesfound', (e: L.Routing.RoutingResultEvent) => {
                const route = e.routes[0];
                if (route?.summary) {
                    const distKm = (route.summary.totalDistance / 1000).toFixed(1);
                    const etaMin = Math.ceil(route.summary.totalTime / 60);
                    setRouteInfo({ distance: `${distKm} km`, eta: `${etaMin} min` });
                }
            });

            control.addTo(map);
            routingControlRef.current = control;
        });

        return () => {
            if (routingControlRef.current) {
                try { map.removeControl(routingControlRef.current); } catch { /* ignore */ }
                routingControlRef.current = null;
            }
        };
    }, [map, from, to, setRouteInfo]);

    return null;
}

// ─── Map Auto-Center ────────────────────────────────────────

function MapAutoCenter({ position }: { position: [number, number] }) {
    const map = useMap();
    const hasInitialCentered = useRef(false);

    useEffect(() => {
        if (!hasInitialCentered.current && position) {
            map.setView(position, DEFAULT_ZOOM);
            hasInitialCentered.current = true;
        }
    }, [map, position]);

    return null;
}

// ─── Filter Toggle Button ───────────────────────────────────

interface FilterBtnProps {
    icon: string;
    label: string;
    active: boolean;
    onClick: () => void;
}

function FilterBtn({ icon, label, active, onClick }: FilterBtnProps) {
    return (
        <button
            className={`${styles.filterBtn} ${active ? styles.filterActive : ''}`}
            onClick={onClick}
        >
            <span>{icon}</span>
            <span>{label}</span>
        </button>
    );
}

// ─── Main Map Component ─────────────────────────────────────

interface MeshMapProps {
    fullscreen?: boolean;
}

export default function MeshMap({ fullscreen = false }: MeshMapProps) {
    const { isTracking, error: geoError } = useGeoWatcher();
    usePeerMesh();

    const userLocation = useKaavalStore((s) => s.userLocation);
    const activeVictims = useKaavalStore((s) => s.activeVictims);
    const routeInfo = useKaavalStore((s) => s.routeInfo);

    const [showPolice, setShowPolice] = useState(true);
    const [showHospitals, setShowHospitals] = useState(true);
    const [showPharmacy, setShowPharmacy] = useState(true);

    const userIcon = useMemo(() => createUserIcon(), []);
    const victimIcon = useMemo(() => createVictimIcon(), []);

    const userPos: [number, number] = userLocation
        ? [userLocation.latitude, userLocation.longitude]
        : MUMBAI_CENTER;

    const firstVictim = activeVictims[0] ?? null;
    const victimPos: [number, number] | null = firstVictim
        ? [firstVictim.location.latitude, firstVictim.location.longitude]
        : null;

    // Filter POIs by type and active toggles
    const visiblePOIs = NEARBY_POIS.filter((poi) => {
        if (poi.type === 'police' && !showPolice) return false;
        if (poi.type === 'hospital' && !showHospitals) return false;
        if (poi.type === 'pharmacy' && !showPharmacy) return false;
        return true;
    });

    return (
        <div className={`${styles.container} ${fullscreen ? styles.fullscreen : ''}`}>
            {/* Header (only in non-fullscreen mode) */}
            {!fullscreen && (
                <div className={styles.header}>
                    <span className={styles.headerIcon}>🗺️</span>
                    <div>
                        <h2 className={styles.title}>Shield Mesh</h2>
                        <p className={styles.subtitle}>Live satellite view · Real-time peer network</p>
                    </div>
                    <div className={styles.statusBadge}>
                        <span className={`${styles.statusDot} ${isTracking ? styles.tracking : styles.noTracking}`} />
                        <span>{isTracking ? 'GPS Active' : 'No GPS'}</span>
                    </div>
                </div>
            )}

            {/* Geo Error */}
            {geoError && (
                <div className={styles.geoError}>📍 {geoError}</div>
            )}

            {/* Filter Bar */}
            <div className={`${styles.filterBar} ${fullscreen ? styles.filterBarFullscreen : ''}`}>
                <FilterBtn icon="🛡️" label="Police" active={showPolice} onClick={() => setShowPolice(!showPolice)} />
                <FilterBtn icon="🏥" label="Hospital" active={showHospitals} onClick={() => setShowHospitals(!showHospitals)} />
                <FilterBtn icon="💊" label="Pharmacy" active={showPharmacy} onClick={() => setShowPharmacy(!showPharmacy)} />
                <div className={styles.filterBadge}>
                    <span className={`${styles.statusDot} ${isTracking ? styles.tracking : styles.noTracking}`} />
                    {isTracking ? 'Live' : 'Off'}
                </div>
            </div>

            {/* Map */}
            <div className={`${styles.mapWrapper} ${fullscreen ? styles.mapFullscreen : ''}`}>
                <MapContainer
                    center={userPos}
                    zoom={DEFAULT_ZOOM}
                    className={styles.map}
                    zoomControl={false}
                    attributionControl={false}
                >
                    {/* Esri Satellite Tiles */}
                    <TileLayer
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                        maxZoom={19}
                    />
                    {/* Labels overlay */}
                    <TileLayer
                        url="https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}{r}.png"
                        maxZoom={19}
                    />

                    <MapAutoCenter position={userPos} />

                    {/* 300m Peer Shield Radius */}
                    {userLocation && (
                        <CircleMarker
                            center={userPos}
                            radius={50}
                            pathOptions={{
                                color: 'rgba(100,255,218,0.3)',
                                fillColor: 'rgba(100,255,218,0.06)',
                                fillOpacity: 1,
                                weight: 1,
                            }}
                        />
                    )}

                    {/* User Marker (Blue dot with heading) */}
                    {userLocation && (
                        <Marker position={userPos} icon={userIcon}>
                            <Popup>
                                <strong>📍 Your Position</strong><br />
                                {userLocation.latitude.toFixed(5)}, {userLocation.longitude.toFixed(5)}
                                {userLocation.accuracy && <><br />Accuracy: {Math.round(userLocation.accuracy)}m</>}
                            </Popup>
                        </Marker>
                    )}

                    {/* POI Markers */}
                    {visiblePOIs.map((poi) => (
                        <Marker key={poi.id} position={[poi.lat, poi.lng]} icon={POI_ICONS[poi.type]}>
                            <Popup>
                                <div style={{ minWidth: 160, fontFamily: 'system-ui', fontSize: 13 }}>
                                    <strong style={{ fontSize: 14 }}>{poi.name}</strong><br />
                                    <span style={{ color: '#888' }}>
                                        {poi.type === 'police' && '👮 Police Station'}
                                        {poi.type === 'hospital' && '🏥 Hospital'}
                                        {poi.type === 'pharmacy' && '💊 Pharmacy'}
                                    </span>
                                    {userLocation && (
                                        <><br /><span style={{ fontSize: 12, color: '#666' }}>
                                            📏 {(haversineM(userLocation.latitude, userLocation.longitude, poi.lat, poi.lng) / 1000).toFixed(1)} km away
                                        </span></>
                                    )}
                                    <br />
                                    <a
                                        href={`tel:${poi.phone}`}
                                        style={{
                                            display: 'inline-block', marginTop: 6, padding: '6px 14px',
                                            background: '#ff4b4b', color: '#fff', borderRadius: 8,
                                            fontSize: 12, fontWeight: 700, textDecoration: 'none',
                                            textAlign: 'center', width: '100%',
                                        }}
                                    >
                                        📞 Call {poi.phone}
                                    </a>
                                </div>
                            </Popup>
                        </Marker>
                    ))}

                    {/* Victim SOS Markers (filtered to 300m radius) */}
                    {activeVictims
                        .filter((v) => {
                            if (!userLocation) return true;
                            return haversineM(
                                userLocation.latitude, userLocation.longitude,
                                v.location.latitude, v.location.longitude
                            ) <= PEER_RADIUS_M;
                        })
                        .map((victim) => (
                            <Marker
                                key={victim.id}
                                position={[victim.location.latitude, victim.location.longitude]}
                                icon={victimIcon}
                            >
                                <Popup>
                                    <strong>🚨 SOS — {victim.threatLevel}</strong><br />
                                    {victim.userName ?? 'Unknown Peer'}<br />
                                    {new Date(victim.timestamp).toLocaleTimeString()}
                                </Popup>
                            </Marker>
                        ))}

                    {/* Route to first victim */}
                    {userLocation && victimPos && (
                        <RouteEngine from={userPos} to={victimPos} />
                    )}
                </MapContainer>

                {/* Route Info Overlay */}
                {routeInfo && firstVictim && (
                    <div className={styles.routePanel}>
                        <div className={styles.routeHeader}>
                            <span className={styles.routeIcon}>🚨</span>
                            <span className={styles.routeTitle}>Navigating to Peer</span>
                        </div>
                        <div className={styles.routeStats}>
                            <div className={styles.routeStat}>
                                <span className={styles.routeValue}>{routeInfo.distance}</span>
                                <span className={styles.routeLabel}>Distance</span>
                            </div>
                            <div className={styles.routeDivider} />
                            <div className={styles.routeStat}>
                                <span className={styles.routeValue}>{routeInfo.eta}</span>
                                <span className={styles.routeLabel}>ETA (walk)</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Active count badge */}
                {activeVictims.length > 0 && (
                    <div className={styles.victimCountBadge}>
                        {activeVictims.length} active SOS
                    </div>
                )}
            </div>
        </div>
    );
}
