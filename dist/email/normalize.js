export function normalizeEmail(raw) {
    return {
        provider: raw.provider,
        id: raw.id,
        subject: clean(raw.subject) || "(no subject)",
        recipient: clean(raw.recipient) || "unknown",
        htmlBody: raw.htmlBody || textToHtml(raw.textBody || ""),
        textBody: raw.textBody || stripHtml(raw.htmlBody || ""),
        headers: normalizeHeaders(raw.headers),
    };
}
export function normalizeHeaders(headers) {
    if (!headers)
        return {};
    return Object.entries(headers).reduce((acc, [key, values]) => {
        const normalizedKey = key.toLowerCase();
        acc[normalizedKey] = [...(acc[normalizedKey] ?? []), ...values.filter(Boolean)];
        return acc;
    }, {});
}
export function headersFromArray(headers) {
    return headers.reduce((acc, header) => {
        if (!header.name || !header.value)
            return acc;
        const name = header.name.toLowerCase();
        acc[name] = [...(acc[name] ?? []), header.value];
        return acc;
    }, {});
}
function clean(value) {
    return value?.replace(/\s+/g, " ").trim() ?? "";
}
function stripHtml(html) {
    return html
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<[^>]+>/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
function textToHtml(text) {
    const escaped = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
    return `<pre>${escaped}</pre>`;
}
