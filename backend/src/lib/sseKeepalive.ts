/**
 * Keep-alive for every server-sent-events stream (21 Dec 2026). The API is
 * reached through Cloudflare (api.rose.lawyer), which drops a proxied
 * connection that sends nothing for 100 s; a slow tool call or document
 * extraction can be silent that long. Every 20 s with nothing written, send
 * an SSE comment line, which every Rose stream reader skips.
 */

import type { NextFunction, Request, Response } from "express";

const INTERVAL_MS = 20_000;

export function sseKeepalive(_req: Request, res: Response, next: NextFunction) {
    let timer: NodeJS.Timeout | null = null;
    let lastWrite = Date.now();
    const stop = () => {
        if (timer) clearInterval(timer);
        timer = null;
    };
    const start = () => {
        if (timer) return;
        const type = String(res.getHeader("Content-Type") ?? "");
        if (!type.includes("text/event-stream")) return;
        timer = setInterval(() => {
            if (res.writableEnded || res.destroyed) return stop();
            if (Date.now() - lastWrite >= INTERVAL_MS - 50) {
                res.write(": keepalive\n\n");
                lastWrite = Date.now();
            }
        }, INTERVAL_MS);
    };
    const originalFlush = res.flushHeaders.bind(res);
    res.flushHeaders = () => {
        originalFlush();
        start();
    };
    const originalWrite = res.write.bind(res) as (...args: unknown[]) => boolean;
    (res as unknown as { write: (...args: unknown[]) => boolean }).write = (...args: unknown[]) => {
        lastWrite = Date.now();
        const ok = originalWrite(...args);
        start();
        return ok;
    };
    res.on("finish", stop);
    res.on("close", stop);
    next();
}
