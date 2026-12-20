"use client";

/**
 * F3 — one document panel for two chats side by side. The host (the main
 * chat, or the project page) owns the panel; a guest chat sends its
 * citation, document and edit opens to the host instead of opening a panel
 * of its own.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, type ReactNode } from "react";
import type { AssistantSidePanelTab } from "./AssistantSidePanel";

export type PanelOpen = (tab: AssistantSidePanelTab) => void;

type SharedPanel = {
    open: PanelOpen;
    register: (fn: PanelOpen | null) => void;
};

const SharedPanelContext = createContext<SharedPanel | null>(null);

export function SharedPanelProvider({ children, hostOpen }: { children: ReactNode; hostOpen?: PanelOpen }) {
    const hostRef = useRef<PanelOpen | null>(null);
    const hostOpenRef = useRef(hostOpen);
    useEffect(() => {
        hostOpenRef.current = hostOpen;
    }, [hostOpen]);
    const open = useCallback<PanelOpen>((tab) => {
        (hostOpenRef.current ?? hostRef.current)?.(tab);
    }, []);
    const register = useCallback((fn: PanelOpen | null) => {
        hostRef.current = fn;
    }, []);
    const value = useMemo(() => ({ open, register }), [open, register]);
    return <SharedPanelContext.Provider value={value}>{children}</SharedPanelContext.Provider>;
}

export function useSharedPanel() {
    return useContext(SharedPanelContext);
}
