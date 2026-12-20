"use client";

/**
 * Deploy-target note: DocxView, PdfView, and SpreadsheetView each pull in a
 * heavy client-only rendering library (docx-preview, pdfjs-dist,
 * @fortune-sheet/react + luckyexcel respectively). Those libraries already
 * lazy-load themselves at runtime (inside useEffect), but on Cloudflare
 * Workers (via OpenNext) the whole app is bundled into a single worker
 * script with no on-demand chunk loading — so anything reachable from a
 * component that's part of the SSR render tree gets inlined into that one
 * file, blowing well past the Workers size limit (3 MiB free / 10 MiB paid).
 *
 * next/dynamic with `ssr: false` is a build-time signal Next.js understands:
 * it excludes the component (and everything it imports) from the SSR/server
 * bundle entirely, loading it purely client-side instead. Import these
 * wrappers instead of the view components directly wherever they're used.
 */

import dynamic from "next/dynamic";
import type { ComponentProps, ComponentType } from "react";

/** M15 — document canvases stay light in dark mode (documents print white). */
function keepLight<P extends object>(Inner: ComponentType<P>) {
    function KeepLight(props: P) {
        return (
            <div data-keep-light="" className="contents">
                <Inner {...props} />
            </div>
        );
    }
    return KeepLight;
}

// F5 — the Word engine viewer is the default; it falls back to the
// docx-preview viewer (./DocxView) on its own when a file won't open.
const DocxViewLazy = dynamic(
    () => import("./DocxEngineView").then((m) => m.DocxEngineView),
    { ssr: false },
);

const PdfViewLazy = dynamic(
    () => import("./PdfView").then((m) => m.PdfView),
    { ssr: false },
);

const SpreadsheetViewLazy = dynamic(
    () => import("./SpreadsheetView").then((m) => m.SpreadsheetView),
    { ssr: false },
);

const PptxViewLazy = dynamic(
    () => import("./PptxView").then((m) => m.PptxView),
    { ssr: false },
);

export const DocxView = keepLight(DocxViewLazy as ComponentType<ComponentProps<typeof DocxViewLazy>>);
export const PdfView = keepLight(PdfViewLazy as ComponentType<ComponentProps<typeof PdfViewLazy>>);
export const SpreadsheetView = keepLight(SpreadsheetViewLazy as ComponentType<ComponentProps<typeof SpreadsheetViewLazy>>);
export const PptxView = keepLight(PptxViewLazy as ComponentType<ComponentProps<typeof PptxViewLazy>>);

export { LegacyOfficeNotice } from "./LegacyOfficeNotice";
