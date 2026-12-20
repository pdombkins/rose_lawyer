/**
 * M13 — quote and annotate (Mike OSS #623). A quoted excerpt travels as a
 * leading Markdown blockquote in the user's message text, so nothing about
 * storage or the wire changes. An optional note is the block's last line,
 * "> Note: …".
 */

export type QuotedExcerpt = { text: string; note?: string };

export function buildQuotedMessage(quotes: QuotedExcerpt[], body: string): string {
    if (!quotes.length) return body;
    const blocks = quotes.map((q) => {
        const lines = q.text.trim().split(/\r?\n/).map((l) => `> ${l}`.trimEnd());
        if (q.note?.trim()) lines.push(`> Note: ${q.note.trim().replace(/\s*\n\s*/g, " ")}`);
        return lines.join("\n");
    });
    return `${blocks.join("\n\n")}\n\n${body}`.trimEnd();
}

export function parseQuotedMessage(content: string): { quotes: QuotedExcerpt[]; body: string } {
    const lines = content.split(/\r?\n/);
    const quotes: QuotedExcerpt[] = [];
    let block: string[] = [];
    let i = 0;
    const flush = () => {
        if (!block.length) return;
        let note: string | undefined;
        const last = block[block.length - 1];
        if (/^Note: /.test(last)) {
            note = last.slice(6);
            block = block.slice(0, -1);
        }
        quotes.push({ text: block.join("\n"), note });
        block = [];
    };
    for (; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith(">")) {
            block.push(line.replace(/^> ?/, ""));
        } else if (line.trim() === "" && block.length) {
            flush();
        } else if (line.trim() === "" && !block.length && quotes.length) {
            continue;
        } else {
            break;
        }
    }
    flush();
    if (!quotes.length) return { quotes: [], body: content };
    return { quotes, body: lines.slice(i).join("\n").trim() };
}
