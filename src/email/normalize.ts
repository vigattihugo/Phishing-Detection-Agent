import type { EmailForAnalysis, HeaderMap, RawEmailMessage } from "../types.js";

export function normalizeEmail(raw: RawEmailMessage): EmailForAnalysis {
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

export function normalizeHeaders(headers: HeaderMap | undefined): HeaderMap {
  if (!headers) return {};

  return Object.entries(headers).reduce<HeaderMap>((acc, [key, values]) => {
    const normalizedKey = key.toLowerCase();
    acc[normalizedKey] = [...(acc[normalizedKey] ?? []), ...values.filter(Boolean)];
    return acc;
  }, {});
}

export function headersFromArray(headers: Array<{ name?: string; value?: string }>): HeaderMap {
  return headers.reduce<HeaderMap>((acc, header) => {
    if (!header.name || !header.value) return acc;
    const name = header.name.toLowerCase();
    acc[name] = [...(acc[name] ?? []), header.value];
    return acc;
  }, {});
}

function clean(value: string | undefined): string {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function textToHtml(text: string): string {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<pre>${escaped}</pre>`;
}
