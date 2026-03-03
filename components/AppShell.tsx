/* ─────────────────────────────────────────────────────────────
   KAAVAL — App Shell (Phase 10)
   Client wrapper: splash screen + network status + sidebar + bottom nav.
   ───────────────────────────────────────────────────────────── */

'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';
import { useKaavalStore } from '@/lib/useKaavalStore';
import BottomNav from '@/components/BottomNav';
import Sidebar from '@/components/Sidebar';
import SplashScreen from '@/components/SplashScreen';

interface AppShellProps {
    children: React.ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
    useNetworkStatus();
    const pathname = usePathname();

    const sidebarOpen = useKaavalStore((s) => s.sidebarOpen);
    const closeSidebar = useKaavalStore((s) => s.closeSidebar);

    // Splash screen state — show on initial load of main pages only
    const [showSplash, setShowSplash] = useState(false);
    const [splashDismissed, setSplashDismissed] = useState(false);

    useEffect(() => {
        // Only show splash on the dashboard (home page)
        if (pathname === '/' && !splashDismissed) {
            setShowSplash(true);
        }
    }, [pathname, splashDismissed]);

    const handleSplashEnter = () => {
        setShowSplash(false);
        setSplashDismissed(true);
    };

    // Don't show sidebar/nav on login/signup or during splash
    const showSidebar = pathname !== '/login' && pathname !== '/signup';
    const showNav = !showSplash;

    return (
        <>
            {/* ── Splash Screen Gate ── */}
            <AnimatePresence>
                {showSplash && (
                    <SplashScreen onEnter={handleSplashEnter} />
                )}
            </AnimatePresence>

            {/* ── Main Content ── */}
            {!showSplash && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.1 }}
                >
                    {children}
                </motion.div>
            )}

            {showSidebar && !showSplash && (
                <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />
            )}
            {showNav && <BottomNav />}
        </>
    );
}
