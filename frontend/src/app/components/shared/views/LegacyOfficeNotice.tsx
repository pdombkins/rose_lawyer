"use client";

import { FileWarning } from "lucide-react";

/**
 * Old binary Word (.doc) and PowerPoint (.ppt) files are not previewed:
 * the browser viewers read only the current formats, and Rose does not run
 * LibreOffice on uploaded files (see backend/src/lib/convert.ts). The file
 * itself is unaffected and can still be downloaded, searched and reviewed.
 */
export function LegacyOfficeNotice({ filename }: { filename?: string }) {
    const isPpt = /\.ppt$/i.test(filename ?? "");
    return (
        <div className="flex h-full flex-col items-center justify-center gap-2 rounded-lg bg-white p-6 text-center text-sm text-gray-600">
            <FileWarning className="h-8 w-8 text-gray-400" aria-hidden="true" />
            <p className="font-medium text-gray-700">No preview for older {isPpt ? "PowerPoint (.ppt)" : "Word (.doc)"} files</p>
            <p className="max-w-sm">
                Download the file to open it, or save it as {isPpt ? ".pptx" : ".docx"} and upload that version to preview it here.
            </p>
        </div>
    );
}
