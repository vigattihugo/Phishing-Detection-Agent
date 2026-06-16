import type { EmailProvider, RawEmailMessage } from "../types.js";
import { headersFromArray } from "./normalize.js";

interface GmailListResponse {
  messages?: Array<{ id: string }>;
}

interface GmailMessageResponse {
  id: string;
  payload?: {
    headers?: Array<{ name: string; value: string }>;
    body?: { data?: string };
    parts?: GmailPart[];
  };
}

interface GmailPart {
  mimeType?: string;
  body?: { data?: string };
  parts?: GmailPart[];
}

export class GmailProvider implements EmailProvider {
  constructor(private readonly accessToken: string) {}

  async poll(): Promise<RawEmailMessage[]> {
    const list = await this.request<GmailListResponse>(
      "/gmail/v1/users/me/messages?q=newer_than:1d&maxResults=10",
    );
    const ids = list.messages?.map((message) => message.id) ?? [];
    const messages = await Promise.all(ids.map((id) => this.fetchMessage(id)));
    return messages;
  }

  private async fetchMessage(id: string): Promise<RawEmailMessage> {
    const message = await this.request<GmailMessageResponse>(
      `/gmail/v1/users/me/messages/${encodeURIComponent(id)}?format=full`,
    );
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

  private async request<T>(path: string): Promise<T> {
    const response = await fetch(`https://gmail.googleapis.com${path}`, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });

    if (!response.ok) {
      throw new Error(`Gmail API failed: ${response.status} ${await response.text()}`);
    }

    return response.json() as Promise<T>;
  }
}

function findPart(parts: GmailPart[], mimeType: string): string | undefined {
  for (const part of parts) {
    if (part.mimeType === mimeType && part.body?.data) return decode(part.body.data);
    const nested = findPart(part.parts ?? [], mimeType);
    if (nested) return nested;
  }
  return undefined;
}

function decode(value: string | undefined): string | undefined {
  if (!value) return undefined;
  return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8");
}

function first(values: string[] | undefined): string | undefined {
  return values?.[0];
}
