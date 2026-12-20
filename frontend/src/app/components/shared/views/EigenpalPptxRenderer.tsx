"use client";

import { useEffect, useMemo } from "react";
import { PptxEditor, useEditorState, useOpenFailure } from "@pptx-editor.dev/react";
import "@pptx-editor.dev/core/styles/editor.css";

export interface PptxRendererProps {
    bytes: ArrayBuffer;
    onReady: () => void;
    onRefused: () => void;
}

/** Reports when the deck itself has loaded, or the editor refused it. */
function DeckStatusReporter({ onReady, onRefused }: { onReady: () => void; onRefused: () => void }) {
    const loaded = useEditorState((snapshot) => snapshot.status === "ready");
    const failed = useEditorState((snapshot) => snapshot.status === "error");
    const { failure } = useOpenFailure();
    useEffect(() => {
        if (loaded) onReady();
    }, [loaded, onReady]);
    useEffect(() => {
        if (failure || failed) onRefused();
    }, [failure, failed, onRefused]);
    return null;
}

/**
 * EigenPal's PPTX editor in viewing mode (no toolbar, context menu or slide
 * actions). The deck's own bytes are rendered in the browser — no server-side
 * conversion and no network request. Ported from Mike OSS 44068a52.
 */
export default function PptxRenderer({ bytes, onReady, onRefused }: PptxRendererProps) {
    const document = useMemo(() => new Uint8Array(bytes), [bytes]);
    return (
        <div className="flex h-full min-h-0 flex-col" data-pptx-renderer="eigenpal">
            <PptxEditor
                document={document}
                mode="view"
                toolbar={false}
                contextMenu={false}
                openFailure={false}
                className="h-full min-h-0"
            >
                <DeckStatusReporter onReady={onReady} onRefused={onRefused} />
            </PptxEditor>
        </div>
    );
}
