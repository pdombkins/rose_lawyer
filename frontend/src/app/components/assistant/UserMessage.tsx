"use client";

import { Library } from "lucide-react";
import { FileTypeIcon } from "../shared/FileTypeIcon";
import { parseQuotedMessage } from "@/app/lib/quoteMessage";
import { QuotePill } from "./QuoteSelectionMenu";

interface Props {
    content: string;
    files?: { filename: string; document_id?: string }[];
    workflow?: { id: string; title: string };
}

export function UserMessage({ content, files, workflow }: Props) {
    const hasFiles = files && files.length > 0;
    const { quotes, body } = parseQuotedMessage(content);

    return (
        <div className="w-full flex justify-end">
            <div className="max-w-[80%] bg-gray-100 rounded-xl px-4 py-3">
                {quotes.length > 0 && (
                    <div className="mb-2 flex flex-col gap-1.5">
                        {quotes.map((q, i) => <QuotePill key={i} text={q.text} note={q.note} />)}
                    </div>
                )}
                {body && <p className="text-sm text-gray-900 whitespace-pre-wrap">{body}</p>}
                {(workflow || hasFiles) && (
                    <div className="flex flex-wrap justify-end gap-1.5 mt-3">
                        {workflow && (
                            <div className="inline-flex items-center gap-1 pl-2 pr-2.5 py-0.5 rounded-full text-xs bg-blue-600 text-white shadow border border-blue-600">
                                <Library className="h-2.5 w-2.5 shrink-0" />
                                <span className="max-w-[140px] truncate">{workflow.title}</span>
                            </div>
                        )}
                        {hasFiles && files.map((f, i) => (
                            <div
                                key={i}
                                className="inline-flex items-center gap-1 rounded-[10px] border border-white/70 bg-white py-0.5 pl-2 pr-2.5 text-xs text-gray-800 shadow-[0_2px_6px_rgba(15,23,42,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl"
                            >
                                <FileTypeIcon fileType={f.filename} className="h-2.5 w-2.5" />
                                <span className="max-w-[140px] truncate">{f.filename}</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
