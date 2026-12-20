"use client";

/**
 * M12 — two chats side by side (Mike OSS 27b9ed90, adapted). The second
 * chat is chosen with ?side=<chatId>; a drag handle resizes the split. On
 * small screens one chat shows at a time, with a switcher.
 */

import { SharedPanelProvider } from "./sharedPanel";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Columns2, X } from "lucide-react";
import { useAssistantChat } from "@/app/hooks/useAssistantChat";
import { useChatHistoryContext } from "@/app/contexts/ChatHistoryContext";
import { ChatView } from "@/app/components/assistant/ChatView";
import { getChat } from "@/app/lib/roseApi";

export function SideChat({ chatId, projectId }: { chatId: string; projectId?: string }) {
    const { messages, isResponseLoading, handleChat, setMessages, cancel } =
        useAssistantChat({ initialMessages: [], chatId, projectId });
    const [missing, setMissing] = useState(false);
    useEffect(() => {
        let live = true;
        getChat(chatId)
            .then(({ messages: loaded }) => { if (live) setMessages(loaded); })
            .catch(() => { if (live) setMissing(true); });
        return () => { live = false; };
    }, [chatId]); // eslint-disable-line react-hooks/exhaustive-deps
    if (missing) return <p className="p-6 text-sm text-gray-500">That chat could not be opened.</p>;
    return (
        <ChatView
            chatId={chatId}
            messages={messages}
            isResponseLoading={isResponseLoading}
            handleChat={handleChat}
            cancel={cancel}
            panelRole="guest"
            projectId={projectId}
        />
    );
}

/** F3 — the "Side by side" / "Load chat" button and chat list. */
export function SideChatPicker({
    chats,
    sideId,
    onPick,
    className = "",
}: {
    chats: { id: string; title?: string | null }[];
    sideId: string | null;
    onPick: (id: string) => void;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    return (
        <div className={`relative ${className}`}>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                title={sideId ? "Change the second chat" : "Open a second chat side by side"}
                className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-white/90 px-2 py-1 text-xs text-gray-700 shadow-sm hover:bg-gray-50"
            >
                <Columns2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{sideId ? "Load chat" : "Side by side"}</span>
            </button>
            {open && (
                <div className="absolute right-0 z-50 mt-1 max-h-80 w-72 overflow-y-auto rounded-lg border border-gray-200 bg-white p-1 shadow-lg">
                    {chats.length === 0 && <p className="px-2 py-1.5 text-xs text-gray-500">No other chats yet.</p>}
                    {chats.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => { onPick(c.id); setOpen(false); }}
                            className="block w-full truncate rounded px-2 py-1.5 text-left text-xs text-gray-700 hover:bg-gray-100"
                        >
                            {c.title || "Untitled chat"}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export function SideBySideChats({ mainChatId, main }: { mainChatId: string; main: ReactNode }) {
    const router = useRouter();
    const search = useSearchParams();
    const sideId = search.get("side");
    const { chats } = useChatHistoryContext();
    const [split, setSplit] = useState(50);
    const [mobileShowSide, setMobileShowSide] = useState(false);
    const box = useRef<HTMLDivElement | null>(null);

    const setSide = (id: string | null) => {
        const url = id ? `/assistant/chat/${mainChatId}?side=${id}` : `/assistant/chat/${mainChatId}`;
        router.replace(url);
    };

    const startDrag = (e: React.PointerEvent) => {
        e.preventDefault();
        const move = (ev: PointerEvent) => {
            const r = box.current?.getBoundingClientRect();
            if (!r) return;
            setSplit(Math.min(75, Math.max(25, ((ev.clientX - r.left) / r.width) * 100)));
        };
        const up = () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", up);
        };
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", up);
    };

    const others = (chats ?? []).filter((c) => c.id !== mainChatId && c.id !== sideId && !c.project_id).slice(0, 30);
    const picker = (
        <SideChatPicker
            className="absolute right-3 top-3 z-50"
            chats={others}
            sideId={sideId}
            onPick={(id) => setSide(id)}
        />
    );

    if (!sideId) {
        return (
            <div className="relative h-full w-full">
                {picker}
                {main}
            </div>
        );
    }

    return (
        <SharedPanelProvider>
        <div ref={box} className="relative flex h-full w-full">
            {picker}
            <div className="absolute left-3 top-3 z-50 flex gap-1 md:hidden">
                <button type="button" onClick={() => setMobileShowSide(false)} className={`rounded px-2 py-1 text-xs ${!mobileShowSide ? "bg-gray-900 text-white" : "bg-white text-gray-700 border border-gray-200"}`}>Chat 1</button>
                <button type="button" onClick={() => setMobileShowSide(true)} className={`rounded px-2 py-1 text-xs ${mobileShowSide ? "bg-gray-900 text-white" : "bg-white text-gray-700 border border-gray-200"}`}>Chat 2</button>
            </div>
            <div className={`${mobileShowSide ? "hidden" : "block"} h-full min-w-0 md:block`} style={{ flexBasis: `${split}%` }}>
                {main}
            </div>
            <div
                role="separator"
                aria-orientation="vertical"
                onPointerDown={startDrag}
                className="hidden w-1.5 shrink-0 cursor-col-resize bg-gray-100 hover:bg-gray-300 md:block"
            />
            <div className={`${mobileShowSide ? "block" : "hidden"} relative h-full min-w-0 flex-1 md:block`}>
                <button
                    type="button"
                    onClick={() => setSide(null)}
                    title="Close the second chat"
                    className="absolute right-3 top-12 z-50 rounded-md border border-gray-200 bg-white/90 p-1 text-gray-500 hover:text-gray-900"
                >
                    <X className="h-3.5 w-3.5" />
                </button>
                <SideChat key={sideId} chatId={sideId} />
            </div>
        </div>
        </SharedPanelProvider>
    );
}
