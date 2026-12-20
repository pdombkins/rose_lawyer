"use client";

import { Component, useCallback, useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Download, Loader2 } from "lucide-react";
import { useFetchDocxBytes } from "@/app/hooks/useFetchDocxBytes";

const PptxRenderer = dynamic(() => import("./EigenpalPptxRenderer"), { ssr: false });

const PPTX_TYPE = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

class RenderBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() {
        this.props.onError();
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

interface Props {
    documentId: string;
    versionId?: string | null;
    filename?: string;
}

/**
 * Read-only PowerPoint viewer. The deck is rendered in the browser from its
 * own bytes; no PDF rendition and no LibreOffice are involved.
 */
export function PptxView(props: Props) {
    return <PptxViewContent key={`${props.documentId}:${props.versionId ?? ""}`} {...props} />;
}

function PptxViewContent({ documentId, versionId, filename }: Props) {
    const { bytes, loading, error } = useFetchDocxBytes(documentId, versionId);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);
    const onReady = useCallback(() => setReady(true), []);
    const onFailed = useCallback(() => setFailed(true), []);

    const download = () => {
        if (!bytes) return;
        const name = filename && /\.pptx$/i.test(filename) ? filename : `${filename || "presentation"}.pptx`;
        const url = URL.createObjectURL(new Blob([bytes], { type: PPTX_TYPE }));
        const a = document.createElement("a");
        a.href = url;
        a.download = name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    const message = error ? "Failed to load presentation." : failed ? "This presentation can't be displayed here." : null;
    const pending = !message && (loading || !bytes || !ready);

    return (
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg bg-white" data-document-id={documentId}>
            {pending && (
                <div role="status" aria-label="Loading presentation" className="absolute inset-0 z-10 flex items-center justify-center bg-white">
                    <Loader2 aria-hidden="true" className="h-7 w-7 animate-spin text-gray-400" />
                </div>
            )}
            {message && (
                <div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-5 text-sm text-gray-600">
                    <p>{message}</p>
                    {bytes && (
                        <button type="button" onClick={download} className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-gray-700 hover:bg-gray-50">
                            <Download className="h-4 w-4" /> Download to open in PowerPoint
                        </button>
                    )}
                </div>
            )}
            <div className="min-h-0 flex-1" hidden={!!message}>
                {bytes && (
                    <RenderBoundary onError={onFailed}>
                        <PptxRenderer bytes={bytes} onReady={onReady} onRefused={onFailed} />
                    </RenderBoundary>
                )}
            </div>
        </div>
    );
}
