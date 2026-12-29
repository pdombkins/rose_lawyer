"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Image as ImageIcon, Mic, Trash2, Upload, Save } from "lucide-react";
import {
    scorecardWeeks,
    scorecardMyWeek,
    scorecardUploadEvidence,
    scorecardDeleteEvidence,
    type ScorecardWeek,
    type ScorecardMyWeek,
    RoseApiError,
} from "@/app/lib/roseApi";

const CASE = "ostrel";

/* ---- in-browser, free transcription (Whisper via transformers.js CDN) ---- */
async function decodeTo16kMono(file: File): Promise<Float32Array> {
    const buf = await file.arrayBuffer();
    const AC: typeof AudioContext =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const audio = await ctx.decodeAudioData(buf);
    const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(audio.duration * 16000)), 16000);
    const src = offline.createBufferSource();
    src.buffer = audio;
    src.connect(offline.destination);
    src.start();
    const rendered = await offline.startRendering();
    void ctx.close();
    return rendered.getChannelData(0);
}

async function transcribeAudio(file: File, onStatus: (s: string) => void): Promise<string> {
    onStatus("Loading transcriber (first use downloads ~40 MB)…");
    // new Function avoids the bundler trying to resolve the CDN URL at build time.
    const dynImport = new Function("u", "return import(u)") as (u: string) => Promise<Record<string, unknown>>;
    const t = (await dynImport("https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2")) as {
        env: { allowLocalModels: boolean };
        pipeline: (task: string, model: string) => Promise<(input: Float32Array, opts: unknown) => Promise<{ text?: string }>>;
    };
    t.env.allowLocalModels = false;
    onStatus("Decoding audio…");
    const audio = await decodeTo16kMono(file);
    onStatus("Transcribing (this runs on your device)…");
    const asr = await t.pipeline("automatic-speech-recognition", "Xenova/whisper-tiny.en");
    const out = await asr(audio, { chunk_length_s: 30, stride_length_s: 5 });
    return (out?.text ?? "").trim();
}

export default function GroupScorecardPage() {
    const [weeks, setWeeks] = useState<ScorecardWeek[]>([]);
    const [week, setWeek] = useState<number | null>(null);
    const [data, setData] = useState<ScorecardMyWeek | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        scorecardWeeks(CASE)
            .then((r) => {
                setWeeks(r.weeks);
                if (r.weeks.length) setWeek(r.weeks[0].week);
            })
            .catch((e) => setError(e instanceof RoseApiError ? e.message : "Could not load"));
    }, []);

    const load = useCallback(async (w: number) => {
        setLoading(true);
        setError(null);
        try {
            setData(await scorecardMyWeek(CASE, w));
        } catch (e) {
            setError(e instanceof RoseApiError ? e.message : "Could not load this week");
            setData(null);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (week) void load(week);
    }, [week, load]);

    return (
        <div className="mx-auto max-w-3xl p-6">
            <h1 className="text-xl font-semibold text-gray-900">Your group&rsquo;s evidence — Ostrel AI</h1>
            <p className="mb-4 text-sm text-gray-500">
                Upload a photo of paper work (diagrams, maps) or a transcript of a group discussion. Your tutor and the AI grade
                it against the activity. Audio is transcribed on your device and is not uploaded.
            </p>

            <div className="mb-4 flex flex-wrap gap-1.5">
                {weeks.map((w) => (
                    <button
                        key={w.week}
                        onClick={() => setWeek(w.week)}
                        className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                            week === w.week ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                    >
                        {w.label ?? `Week ${w.week}`}
                    </button>
                ))}
            </div>

            {error && <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-700">{error}</div>}

            {loading || !data ? (
                <div className="flex h-40 items-center justify-center text-gray-400">
                    <RefreshCw className="h-5 w-5 animate-spin" />
                </div>
            ) : (
                <div className="space-y-4">
                    {data.activities.length === 0 && (
                        <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center text-gray-400">
                            No evidence to upload for this week.
                        </div>
                    )}
                    {data.activities.map((a) => (
                        <ActivityCard
                            key={a.activity_key}
                            activityKey={a.activity_key}
                            label={a.label}
                            criteria={a.criteria}
                            week={data.week}
                            groupId={data.group_id}
                            evidence={data.evidence.filter((e) => e.activity_key === a.activity_key)}
                            onChanged={() => week && load(week)}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

function ActivityCard({
    activityKey,
    label,
    criteria,
    week,
    groupId,
    evidence,
    onChanged,
}: {
    activityKey: string;
    label: string;
    criteria: string | null;
    week: number;
    groupId: string;
    evidence: ScorecardMyWeek["evidence"];
    onChanged: () => void;
}) {
    const [transcript, setTranscript] = useState("");
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState<string | null>(null);
    const photoRef = useRef<HTMLInputElement>(null);
    const audioRef = useRef<HTMLInputElement>(null);

    const form = (extra: Record<string, string>, file?: File) => {
        const fd = new FormData();
        fd.set("case_id", CASE);
        fd.set("group_id", groupId);
        fd.set("week", String(week));
        fd.set("activity_key", activityKey);
        for (const [k, v] of Object.entries(extra)) fd.set(k, v);
        if (file) fd.set("file", file);
        return fd;
    };

    const uploadPhoto = async (file: File) => {
        setBusy(true);
        setStatus("Uploading photo…");
        try {
            await scorecardUploadEvidence(form({}, file));
            setStatus(null);
            onChanged();
        } catch (e) {
            setStatus(e instanceof RoseApiError ? e.message : "Upload failed");
        } finally {
            setBusy(false);
        }
    };
    const saveTranscript = async () => {
        if (!transcript.trim()) return;
        setBusy(true);
        setStatus("Saving transcript…");
        try {
            await scorecardUploadEvidence(form({ transcript_text: transcript.trim(), kind: "transcript" }));
            setTranscript("");
            setStatus(null);
            onChanged();
        } catch (e) {
            setStatus(e instanceof RoseApiError ? e.message : "Save failed");
        } finally {
            setBusy(false);
        }
    };
    const onAudio = async (file: File) => {
        setBusy(true);
        try {
            const text = await transcribeAudio(file, setStatus);
            setTranscript((prev) => (prev ? prev + "\n" : "") + text);
            setStatus(text ? "Transcribed — review and Save." : "No speech detected.");
        } catch {
            setStatus("Transcription isn't available on this browser — type or paste the transcript instead.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="rounded-lg border border-gray-200 p-4">
            <h3 className="font-medium text-gray-900">{label}</h3>
            {criteria && <p className="mt-1 text-xs text-gray-500">{criteria}</p>}

            {evidence.length > 0 && (
                <ul className="mt-3 space-y-1">
                    {evidence.map((e) => (
                        <li key={e.id} className="flex items-center justify-between rounded border border-gray-100 bg-gray-50 px-2 py-1 text-sm">
                            <span className="truncate text-gray-700">
                                {e.kind === "photo" ? "🖼 " : "📝 "}
                                {e.file_name ?? (e.transcript_text ? e.transcript_text.slice(0, 90) + "…" : e.kind)}
                            </span>
                            <button
                                onClick={async () => {
                                    await scorecardDeleteEvidence(e.id);
                                    onChanged();
                                }}
                                className="ml-2 rounded p-1 text-gray-400 hover:bg-gray-200 hover:text-red-600"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </li>
                    ))}
                </ul>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                    ref={photoRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && uploadPhoto(e.target.files[0])}
                />
                <button
                    onClick={() => photoRef.current?.click()}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                    <ImageIcon className="h-4 w-4" /> Photo
                </button>
                <input
                    ref={audioRef}
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => e.target.files?.[0] && onAudio(e.target.files[0])}
                />
                <button
                    onClick={() => audioRef.current?.click()}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                    <Mic className="h-4 w-4" /> Transcribe audio
                </button>
            </div>

            <textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Type or paste a transcript, or use Transcribe audio…"
                rows={3}
                className="mt-2 w-full rounded-md border border-gray-300 px-2 py-1.5 text-sm"
            />
            <div className="mt-2 flex items-center justify-between">
                <span className="text-xs text-gray-500">{status}</span>
                <button
                    onClick={saveTranscript}
                    disabled={busy || !transcript.trim()}
                    className="inline-flex items-center gap-1.5 rounded-md bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                >
                    {busy ? <Upload className="h-4 w-4 animate-pulse" /> : <Save className="h-4 w-4" />} Save transcript
                </button>
            </div>
        </div>
    );
}
