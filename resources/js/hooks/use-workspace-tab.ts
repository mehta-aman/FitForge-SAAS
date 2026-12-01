import { useState, useEffect, useCallback } from 'react';

export interface UseWorkspaceTabOptions {
    defaultTab?: string;
    validTabs?: string[];
    role?: string;
}

/**
 * Universal hook for route-based and query-parameter tab state in FitForge workspaces.
 * Complies with Section 8 of the Unified Dashboard Redesign Blueprint:
 * - Reads tab from conventional URL query parameter (?tab=members)
 * - Supports legacy/direct hash links (#members) as backward-compatible fallback
 * - Updates URL query parameter without full-page reloads using history.pushState
 * - Preserves existing query parameters (search, filter, pagination, gym context)
 * - Restores state accurately on browser Back / Forward (popstate & hashchange)
 * - Safely falls back to defaultTab on invalid or missing tab values
 */
export function useWorkspaceTab({
    defaultTab = 'overview',
    validTabs = [],
    role,
}: UseWorkspaceTabOptions = {}) {
    const resolveInitialTab = useCallback((): string => {
        if (typeof window === 'undefined') return defaultTab;

        // 1. Check conventional query parameter: ?tab=xyz
        const params = new URLSearchParams(window.location.search);
        const queryTab = params.get('tab');
        if (queryTab) {
            if (validTabs.length === 0 || validTabs.includes(queryTab)) {
                return queryTab;
            }
        }

        // 2. Backward compatibility: check hash: #xyz
        const hash = window.location.hash.replace(/^#/, '');
        if (hash) {
            // Strip any accidental sub-query attached to hash
            const [cleanHash] = hash.split('?');
            if (cleanHash) {
                if (validTabs.length === 0 || validTabs.includes(cleanHash)) {
                    return cleanHash;
                }
            }
        }

        return defaultTab;
    }, [defaultTab, validTabs]);

    const [activeTab, setActiveTabState] = useState<string>(resolveInitialTab);

    // Synchronize tab change with browser URL
    const setActiveTab = useCallback(
        (tabId: string, subtab?: string) => {
            const targetTab = validTabs.length === 0 || validTabs.includes(tabId) ? tabId : defaultTab;
            setActiveTabState(targetTab);

            if (typeof window !== 'undefined') {
                const url = new URL(window.location.href);

                // Set conventional query parameter
                url.searchParams.set('tab', targetTab);

                if (subtab) {
                    url.searchParams.set('subtab', subtab);
                } else if (!subtab && url.searchParams.has('subtab')) {
                    url.searchParams.delete('subtab');
                }

                // If a hash exists matching this tab or another, clear or align it cleanly
                if (url.hash) {
                    url.hash = targetTab;
                }

                // Push history state so Back / Forward navigates through tab history
                if (window.location.search !== url.search || window.location.hash !== url.hash) {
                    window.history.pushState({ tab: targetTab, subtab }, '', url.toString());
                }

                // Dispatch custom event for cross-component synchrony (sidebar, bottom nav, page header)
                window.dispatchEvent(
                    new CustomEvent('fitforge:nav', {
                        detail: { tab: targetTab, subtab, role },
                    })
                );
            }
        },
        [defaultTab, validTabs, role]
    );

    // Listen to browser history events (Back / Forward buttons) and cross-component custom events
    useEffect(() => {
        const handleHistoryChange = () => {
            const currentTab = resolveInitialTab();
            setActiveTabState(currentTab);
        };

        const handleCustomNav = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (typeof detail === 'string') {
                if (validTabs.length === 0 || validTabs.includes(detail)) {
                    setActiveTabState(detail);
                }
            } else if (detail && typeof detail.tab === 'string') {
                if (validTabs.length === 0 || validTabs.includes(detail.tab)) {
                    setActiveTabState(detail.tab);
                }
            }
        };

        window.addEventListener('popstate', handleHistoryChange);
        window.addEventListener('hashchange', handleHistoryChange);
        window.addEventListener('fitforge:nav', handleCustomNav);

        return () => {
            window.removeEventListener('popstate', handleHistoryChange);
            window.removeEventListener('hashchange', handleHistoryChange);
            window.removeEventListener('fitforge:nav', handleCustomNav);
        };
    }, [resolveInitialTab, validTabs]);

    return {
        activeTab,
        setActiveTab,
    };
}
