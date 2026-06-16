import { headersFromArray } from "./normalize.js";
export class GmailProvider {
    accessToken;
    constructor(accessToken) {
        this.accessToken = accessToken;
    }
    async poll() {
        const list = await this.request("/gmail/v1/users/me/messages?q=newer_than:1d&maxResults=10");
        const ids = list.messages?.map((message) => message.id) ?? [];
        const messages = await Promise.all(ids.map((id) => this.fetchMessage(id)));
        return messages;
    }
    async fetchMessage(id) {
        const message = await this.request(`/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`);
        const headers = headersFromArray(message.payload?.headers ?? []);
        return {
            provider: "gmail",
            id: message.id,
            subject: first(headers.subject),
            recipient: first(headers.to),
            htmlBody: findPart(message.payload?.parts ?? [], "text/html") ?? decode(message.payload?.body?.data),
            textBody: findPart(message.payload?.parts ?? [], "text/plain"),
            headers,
        };
    }
    async request(path) {
        const response = await fetch(`https://gmail.googleapis.com${path}`, {
            headers: { Authorization: `Bearer ${this.accessToken}` },
        });
        if (!response.ok) {
            throw new Error(`Gmail API failed: ${response.status} ${await response.text()}`);
        }
        return response.json();
    }
}
function findPart(parts, mimeType) {
    for (const part of parts) {
        if (part.mimeType === mimeType && part.body?.data)
            return decode(part.body.data);
        const nested = findPart(part.parts ?? [], mimeType);
        if (nested)
            return nested;
    }
    return undefined;
}
function decode(value) {
    if (!value)
        return undefined;
    return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}
function first(values) {
    return values?.[0];
}
